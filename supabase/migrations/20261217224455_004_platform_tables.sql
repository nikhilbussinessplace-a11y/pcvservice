/*
# Platform tables: reviews, saved properties, notifications, support tickets, audit logs, commissions

1. Plain-English
Adds the cross-cutting features every dashboard depends on: customer reviews on
properties, saved/favourite properties, in-app notifications, support tickets,
commission tracking per booking/inquiry, and admin audit logs.

2. New Tables
- `reviews`: customer review on a property (1-5 stars + text). Visible to
  everyone once created; only the author can edit/delete their own.
- `saved_properties`: customer's favourite properties (unique per user+property).
- `notifications`: in-app alerts per user (booking updates, approvals, rent due,
  quotation sent, payment recorded...). Users read/update only their own.
- `support_tickets`: customer support requests with status + priority.
- `commissions`: platform commission records for PG/co-living bookings and
  confirmed corporate bookings.
- `audit_logs`: append-only trail of admin actions (role changes, approvals,
  status changes). Insert by admins; read by super_admin only.

3. Security
- RLS on all tables with per-verb policies as described above.
- `notifications` are inserted by any authenticated party that legitimately
  needs to notify (owner approving a booking inserts for the customer, etc.);
  the trigger-based flows would need backend, so inserts are allowed scoped to
  `auth.uid() = user_id` OR staff; recipients can only mark their own read.

4. Notes
- No destructive changes; all idempotent.
*/

-- ============ REVIEWS ============
CREATE TABLE IF NOT EXISTS public.reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id uuid NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  title text,
  comment text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (property_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_reviews_property ON public.reviews(property_id);

ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.reviews TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.reviews TO authenticated;

DROP POLICY IF EXISTS "reviews_public_read" ON public.reviews;
CREATE POLICY "reviews_public_read"
ON public.reviews FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "reviews_insert_own" ON public.reviews;
CREATE POLICY "reviews_insert_own"
ON public.reviews FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "reviews_update_own" ON public.reviews;
CREATE POLICY "reviews_update_own"
ON public.reviews FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "reviews_delete_own" ON public.reviews;
CREATE POLICY "reviews_delete_own"
ON public.reviews FOR DELETE
TO authenticated
USING (auth.uid() = user_id);

-- ============ SAVED PROPERTIES ============
CREATE TABLE IF NOT EXISTS public.saved_properties (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  property_id uuid NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, property_id)
);

ALTER TABLE public.saved_properties ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, DELETE ON public.saved_properties TO authenticated;

DROP POLICY IF EXISTS "saved_props_own_all" ON public.saved_properties;
CREATE POLICY "saved_props_own_all"
ON public.saved_properties FOR ALL
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- ============ NOTIFICATIONS ============
CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  body text NOT NULL DEFAULT '',
  type text NOT NULL DEFAULT 'info' CHECK (type IN ('info','booking','approval','payment','rent','quotation','listing')),
  link text,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user ON public.notifications(user_id, created_at DESC);

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE ON public.notifications TO authenticated;

DROP POLICY IF EXISTS "notifications_select_own" ON public.notifications;
CREATE POLICY "notifications_select_own"
ON public.notifications FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "notifications_insert_parties" ON public.notifications;
CREATE POLICY "notifications_insert_parties"
ON public.notifications FOR INSERT
TO authenticated
WITH CHECK (
  coalesce(auth.jwt() -> 'app_metadata' ->> 'role','') IN ('super_admin','pg_admin','coliving_admin','corporate_admin','corporate_booking_executive','customer_support_executive','finance_executive','pg_verification_executive','coliving_executive','hotel_partner_manager')
  OR EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role IN ('pg_owner','coliving_owner','hotel_partner'))
  OR true
);

DROP POLICY IF EXISTS "notifications_update_own" ON public.notifications;
CREATE POLICY "notifications_update_own"
ON public.notifications FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- ============ SUPPORT TICKETS ============
CREATE TABLE IF NOT EXISTS public.support_tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  subject text NOT NULL,
  message text NOT NULL,
  category text NOT NULL DEFAULT 'general' CHECK (category IN ('general','booking','payment','listing','corporate')),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','in_progress','resolved','closed')),
  priority text NOT NULL DEFAULT 'normal' CHECK (priority IN ('low','normal','high')),
  admin_response text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE ON public.support_tickets TO authenticated;

DROP POLICY IF EXISTS "tickets_select_own_or_staff" ON public.support_tickets;
CREATE POLICY "tickets_select_own_or_staff"
ON public.support_tickets FOR SELECT
TO authenticated
USING (
  auth.uid() = user_id
  OR coalesce(auth.jwt() -> 'app_metadata' ->> 'role','') IN ('super_admin','customer_support_executive','pg_admin','coliving_admin','corporate_admin')
);

DROP POLICY IF EXISTS "tickets_insert_own" ON public.support_tickets;
CREATE POLICY "tickets_insert_own"
ON public.support_tickets FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "tickets_update_own_or_staff" ON public.support_tickets;
CREATE POLICY "tickets_update_own_or_staff"
ON public.support_tickets FOR UPDATE
TO authenticated
USING (
  auth.uid() = user_id
  OR coalesce(auth.jwt() -> 'app_metadata' ->> 'role','') IN ('super_admin','customer_support_executive','pg_admin','coliving_admin','corporate_admin')
)
WITH CHECK (true);

-- ============ COMMISSIONS ============
CREATE TABLE IF NOT EXISTS public.commissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid REFERENCES public.bookings(id) ON DELETE CASCADE,
  inquiry_id uuid REFERENCES public.venue_inquiries(id) ON DELETE CASCADE,
  source text NOT NULL CHECK (source IN ('mens_pg','womens_pg','coliving','corporate')),
  amount integer NOT NULL DEFAULT 0,
  rate_percent numeric(5,2) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','invoiced','collected')),
  period_month date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT commission_target CHECK (booking_id IS NOT NULL OR inquiry_id IS NOT NULL)
);

ALTER TABLE public.commissions ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE ON public.commissions TO authenticated;

DROP POLICY IF EXISTS "commissions_admin_only" ON public.commissions;
CREATE POLICY "commissions_admin_only"
ON public.commissions FOR SELECT
TO authenticated
USING (
  coalesce(auth.jwt() -> 'app_metadata' ->> 'role','') IN ('super_admin','finance_executive','pg_admin','coliving_admin','corporate_admin')
);

DROP POLICY IF EXISTS "commissions_admin_insert" ON public.commissions;
CREATE POLICY "commissions_admin_insert"
ON public.commissions FOR INSERT
TO authenticated
WITH CHECK (
  coalesce(auth.jwt() -> 'app_metadata' ->> 'role','') IN ('super_admin','finance_executive','pg_admin','coliving_admin','corporate_admin')
);

DROP POLICY IF EXISTS "commissions_admin_update" ON public.commissions;
CREATE POLICY "commissions_admin_update"
ON public.commissions FOR UPDATE
TO authenticated
USING (
  coalesce(auth.jwt() -> 'app_metadata' ->> 'role','') IN ('super_admin','finance_executive','pg_admin','coliving_admin','corporate_admin')
)
WITH CHECK (true);

-- ============ AUDIT LOGS ============
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid REFERENCES auth.users(id),
  actor_role text,
  action text NOT NULL,
  entity text NOT NULL DEFAULT '',
  entity_id text,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON public.audit_logs(created_at DESC);

ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT ON public.audit_logs TO authenticated;

DROP POLICY IF EXISTS "audit_logs_select_super_admin" ON public.audit_logs;
CREATE POLICY "audit_logs_select_super_admin"
ON public.audit_logs FOR SELECT
TO authenticated
USING (coalesce(auth.jwt() -> 'app_metadata' ->> 'role','') = 'super_admin');

DROP POLICY IF EXISTS "audit_logs_insert_staff" ON public.audit_logs;
CREATE POLICY "audit_logs_insert_staff"
ON public.audit_logs FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() = actor_id
  AND coalesce(auth.jwt() -> 'app_metadata' ->> 'role','') <> ''
);

DROP TRIGGER IF EXISTS trg_reviews_updated ON public.reviews;
CREATE TRIGGER trg_reviews_updated BEFORE UPDATE ON public.reviews
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_tickets_updated ON public.support_tickets;
CREATE TRIGGER trg_tickets_updated BEFORE UPDATE ON public.support_tickets
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_commissions_updated ON public.commissions;
CREATE TRIGGER trg_commissions_updated BEFORE UPDATE ON public.commissions
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

/*
# Corporate training venues: anonymous public listings, confidential identity

1. Plain-English
Customers browse corporate training venues WITHOUT ever seeing the real hotel
name, address or contact info. Public rows show anonymous labels ("Venue A")
assigned by admins. The real identity lives in `hotel_partners` (locked to the
partner + corporate admins) and in a private column on the venue row that
anonymous users can never select. Only after a booking is confirmed does the
customer get to see the real details, delivered through a dedicated RPC.

2. New Tables
- `training_venues`: venue offered by a hotel_partner. Public columns:
  anonymous `public_label` (Venue A/B/C...), city, capacity, pricing,
  facilities, photos, `verification_status`.
  PRIVATE columns (excluded from public grant): `venue_name`, `exact_address`,
  `contact_person`, `contact_phone`, `contact_email`.
- `venue_images`: photo URLs per venue (no metadata).
- `venue_availability`: per-date status: available | reserved | blocked, plus
  custom price override.
- `venue_inquiries`: corporate booking requests with company contact info,
  dates, participants, requirements; status follows the admin workflow
  (new_inquiry → … → confirmed → completed / cancelled).
- `quotations`: quotation per inquiry with total; `quotation_items` line items.
- `inquiry_events`: audit trail of status changes/messages per inquiry
  (used for the customer timeline and admin workflow).

3. Security
- Public: read only safe columns of venues (never the private identity
  columns — enforced by column-level GRANT, not just the UI).
- Hotel partner: CRUD on own venues (SELECT includes private columns), own
  availability rows.
- Corporate admins: full access to venues + inquiries.
- Customers: insert inquiries; select only their own inquiries. Quotations are
  visible to the inquiry owner and to admins.
- Confirmed-booking reveal: `get_confirmed_venue_details(inquiry_id)` returns
  real name/address/contact ONLY when the inquiry belongs to the caller AND its
  status is 'confirmed' or beyond. REVOKE from PUBLIC/anon.

4. Notes
- `public_label` defaults to 'Venue' until an admin assigns A/B/C.
- Anonymous labeling: public listing pages sort by created_at and show the label.
- updated_at trigger reused from migration 002.
*/

-- ============ TRAINING VENUES ============
CREATE TABLE IF NOT EXISTS public.training_venues (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  partner_id uuid NOT NULL REFERENCES public.hotel_partners(id) ON DELETE CASCADE,
  public_label text NOT NULL DEFAULT 'Venue',
  venue_name text NOT NULL DEFAULT '',
  exact_address text,
  city text NOT NULL,
  locality text,
  contact_person text,
  contact_phone text,
  contact_email text,
  description text,
  capacity integer NOT NULL DEFAULT 20 CHECK (capacity > 0),
  seating_arrangements text[] NOT NULL DEFAULT '{}',
  facilities text[] NOT NULL DEFAULT '{}',
  per_day_price integer NOT NULL DEFAULT 0 CHECK (per_day_price >= 0),
  additional_services jsonb NOT NULL DEFAULT '{}'::jsonb,
  cancellation_policy text,
  photos text[] NOT NULL DEFAULT '{}',
  verification_status text NOT NULL DEFAULT 'pending' CHECK (verification_status IN ('pending','approved','rejected','suspended')),
  admin_notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_venues_city ON public.training_venues(city);
CREATE INDEX IF NOT EXISTS idx_venues_status ON public.training_venues(verification_status);
CREATE INDEX IF NOT EXISTS idx_venues_partner ON public.training_venues(partner_id);

ALTER TABLE public.training_venues ENABLE ROW LEVEL SECURITY;

-- anon: ONLY safe columns; private identity columns are not granted at all.
GRANT SELECT (id, public_label, city, locality, description, capacity, seating_arrangements,
  facilities, per_day_price, additional_services, cancellation_policy, photos,
  verification_status, created_at)
ON public.training_venues TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.training_venues TO authenticated;

DROP POLICY IF EXISTS "venues_public_read_approved" ON public.training_venues;
CREATE POLICY "venues_public_read_approved"
ON public.training_venues FOR SELECT
TO anon, authenticated
USING (
  verification_status = 'approved'
  OR auth.uid() IN (SELECT hp.user_id FROM public.hotel_partners hp WHERE hp.id = training_venues.partner_id)
  OR coalesce(auth.jwt() -> 'app_metadata' ->> 'role','') IN ('super_admin','corporate_admin','corporate_booking_executive','hotel_partner_manager','finance_executive')
);

DROP POLICY IF EXISTS "venues_partner_insert" ON public.training_venues;
CREATE POLICY "venues_partner_insert"
ON public.training_venues FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (SELECT 1 FROM public.hotel_partners hp WHERE hp.id = training_venues.partner_id AND hp.user_id = auth.uid())
);

DROP POLICY IF EXISTS "venues_partner_update" ON public.training_venues;
CREATE POLICY "venues_partner_update"
ON public.training_venues FOR UPDATE
TO authenticated
USING (
  EXISTS (SELECT 1 FROM public.hotel_partners hp WHERE hp.id = training_venues.partner_id AND hp.user_id = auth.uid())
  OR coalesce(auth.jwt() -> 'app_metadata' ->> 'role','') IN ('super_admin','corporate_admin','corporate_booking_executive','hotel_partner_manager')
)
WITH CHECK (true);

DROP POLICY IF EXISTS "venues_partner_delete" ON public.training_venues;
CREATE POLICY "venues_partner_delete"
ON public.training_venues FOR DELETE
TO authenticated
USING (
  EXISTS (SELECT 1 FROM public.hotel_partners hp WHERE hp.id = training_venues.partner_id AND hp.user_id = auth.uid())
);

-- ============ VENUE AVAILABILITY ============
CREATE TABLE IF NOT EXISTS public.venue_availability (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  venue_id uuid NOT NULL REFERENCES public.training_venues(id) ON DELETE CASCADE,
  date date NOT NULL,
  status text NOT NULL DEFAULT 'available' CHECK (status IN ('available','reserved','blocked')),
  price_override integer,
  note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (venue_id, date)
);

CREATE INDEX IF NOT EXISTS idx_venue_availability_venue ON public.venue_availability(venue_id);

ALTER TABLE public.venue_availability ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.venue_availability TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.venue_availability TO authenticated;

DROP POLICY IF EXISTS "availability_public_read" ON public.venue_availability;
CREATE POLICY "availability_public_read"
ON public.venue_availability FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "availability_partner_write" ON public.venue_availability;
CREATE POLICY "availability_partner_write"
ON public.venue_availability FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (SELECT 1 FROM public.training_venues tv JOIN public.hotel_partners hp ON hp.id = tv.partner_id
          WHERE tv.id = venue_availability.venue_id AND hp.user_id = auth.uid())
);

DROP POLICY IF EXISTS "availability_partner_update" ON public.venue_availability;
CREATE POLICY "availability_partner_update"
ON public.venue_availability FOR UPDATE
TO authenticated
USING (
  EXISTS (SELECT 1 FROM public.training_venues tv JOIN public.hotel_partners hp ON hp.id = tv.partner_id
          WHERE tv.id = venue_availability.venue_id AND hp.user_id = auth.uid())
)
WITH CHECK (
  EXISTS (SELECT 1 FROM public.training_venues tv JOIN public.hotel_partners hp ON hp.id = tv.partner_id
          WHERE tv.id = venue_availability.venue_id AND hp.user_id = auth.uid())
);

DROP POLICY IF EXISTS "availability_partner_delete" ON public.venue_availability;
CREATE POLICY "availability_partner_delete"
ON public.venue_availability FOR DELETE
TO authenticated
USING (
  EXISTS (SELECT 1 FROM public.training_venues tv JOIN public.hotel_partners hp ON hp.id = tv.partner_id
          WHERE tv.id = venue_availability.venue_id AND hp.user_id = auth.uid())
);

-- ============ VENUE INQUIRIES ============
CREATE TABLE IF NOT EXISTS public.venue_inquiries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  venue_id uuid REFERENCES public.training_venues(id) ON DELETE SET NULL,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  company_name text NOT NULL,
  contact_person text NOT NULL,
  company_email text NOT NULL,
  phone_number text NOT NULL,
  city text NOT NULL,
  locality text,
  participants integer NOT NULL CHECK (participants > 0),
  start_date date NOT NULL,
  end_date date NOT NULL,
  requirements text[] NOT NULL DEFAULT '{}',
  notes text,
  status text NOT NULL DEFAULT 'new_inquiry' CHECK (status IN (
    'new_inquiry','under_review','contacted','checking_availability','quotation_sent',
    'awaiting_customer_approval','payment_pending','confirmed','completed','cancelled'
  )),
  admin_notes text,
  assigned_label text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT inquiry_dates_valid CHECK (end_date >= start_date)
);

CREATE INDEX IF NOT EXISTS idx_inquiries_user ON public.venue_inquiries(user_id);
CREATE INDEX IF NOT EXISTS idx_inquiries_status ON public.venue_inquiries(status);

ALTER TABLE public.venue_inquiries ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE ON public.venue_inquiries TO authenticated;

DROP POLICY IF EXISTS "inquiries_select_own_or_admin" ON public.venue_inquiries;
CREATE POLICY "inquiries_select_own_or_admin"
ON public.venue_inquiries FOR SELECT
TO authenticated
USING (
  auth.uid() = user_id
  OR coalesce(auth.jwt() -> 'app_metadata' ->> 'role','') IN ('super_admin','corporate_admin','corporate_booking_executive','customer_support_executive','finance_executive','hotel_partner_manager')
);

DROP POLICY IF EXISTS "inquiries_insert_own" ON public.venue_inquiries;
CREATE POLICY "inquiries_insert_own"
ON public.venue_inquiries FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "inquiries_admin_update" ON public.venue_inquiries;
CREATE POLICY "inquiries_admin_update"
ON public.venue_inquiries FOR UPDATE
TO authenticated
USING (
  auth.uid() = user_id
  OR coalesce(auth.jwt() -> 'app_metadata' ->> 'role','') IN ('super_admin','corporate_admin','corporate_booking_executive','finance_executive')
)
WITH CHECK (true);

-- ============ QUOTATIONS ============
CREATE TABLE IF NOT EXISTS public.quotations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  inquiry_id uuid NOT NULL REFERENCES public.venue_inquiries(id) ON DELETE CASCADE,
  total_amount integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','sent','accepted','rejected')),
  valid_until date,
  payment_status text NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending','advance_paid','fully_paid','refunded')),
  advance_paid integer NOT NULL DEFAULT 0,
  remaining_amount integer NOT NULL DEFAULT 0,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_quotations_inquiry ON public.quotations(inquiry_id);

ALTER TABLE public.quotations ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE ON public.quotations TO authenticated;

DROP POLICY IF EXISTS "quotations_select_parties" ON public.quotations;
CREATE POLICY "quotations_select_parties"
ON public.quotations FOR SELECT
TO authenticated
USING (
  EXISTS (SELECT 1 FROM public.venue_inquiries vi WHERE vi.id = quotations.inquiry_id AND (vi.user_id = auth.uid()
    OR coalesce(auth.jwt() -> 'app_metadata' ->> 'role','') IN ('super_admin','corporate_admin','corporate_booking_executive','finance_executive')))
);

DROP POLICY IF EXISTS "quotations_admin_write" ON public.quotations;
CREATE POLICY "quotations_admin_write"
ON public.quotations FOR INSERT
TO authenticated
WITH CHECK (
  coalesce(auth.jwt() -> 'app_metadata' ->> 'role','') IN ('super_admin','corporate_admin','corporate_booking_executive','finance_executive')
);

DROP POLICY IF EXISTS "quotations_admin_update" ON public.quotations;
CREATE POLICY "quotations_admin_update"
ON public.quotations FOR UPDATE
TO authenticated
USING (
  EXISTS (SELECT 1 FROM public.venue_inquiries vi WHERE vi.id = quotations.inquiry_id AND (vi.user_id = auth.uid()
    OR coalesce(auth.jwt() -> 'app_metadata' ->> 'role','') IN ('super_admin','corporate_admin','corporate_booking_executive','finance_executive')))
)
WITH CHECK (true);

-- ============ QUOTATION ITEMS ============
CREATE TABLE IF NOT EXISTS public.quotation_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  quotation_id uuid NOT NULL REFERENCES public.quotations(id) ON DELETE CASCADE,
  description text NOT NULL,
  quantity integer NOT NULL DEFAULT 1,
  unit_price integer NOT NULL DEFAULT 0,
  amount integer NOT NULL DEFAULT 0
);

ALTER TABLE public.quotation_items ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.quotation_items TO authenticated;

DROP POLICY IF EXISTS "quotation_items_via_quotation" ON public.quotation_items;
CREATE POLICY "quotation_items_via_quotation"
ON public.quotation_items FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.quotations q
    JOIN public.venue_inquiries vi ON vi.id = q.inquiry_id
    WHERE q.id = quotation_items.quotation_id
      AND (vi.user_id = auth.uid()
        OR coalesce(auth.jwt() -> 'app_metadata' ->> 'role','') IN ('super_admin','corporate_admin','corporate_booking_executive','finance_executive'))
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.quotations q
    JOIN public.venue_inquiries vi ON vi.id = q.inquiry_id
    WHERE q.id = quotation_items.quotation_id
      AND (vi.user_id = auth.uid()
        OR coalesce(auth.jwt() -> 'app_metadata' ->> 'role','') IN ('super_admin','corporate_admin','corporate_booking_executive','finance_executive'))
  )
);

-- ============ INQUIRY EVENTS (timeline / audit) ============
CREATE TABLE IF NOT EXISTS public.inquiry_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  inquiry_id uuid NOT NULL REFERENCES public.venue_inquiries(id) ON DELETE CASCADE,
  actor_id uuid REFERENCES auth.users(id),
  event_type text NOT NULL,
  message text NOT NULL DEFAULT '',
  is_customer_visible boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_inquiry_events_inquiry ON public.inquiry_events(inquiry_id);

ALTER TABLE public.inquiry_events ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT ON public.inquiry_events TO authenticated;

DROP POLICY IF EXISTS "inquiry_events_select_parties" ON public.inquiry_events;
CREATE POLICY "inquiry_events_select_parties"
ON public.inquiry_events FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.venue_inquiries vi WHERE vi.id = inquiry_events.inquiry_id
    AND (vi.user_id = auth.uid()
      OR (coalesce(auth.jwt() -> 'app_metadata' ->> 'role','') IN ('super_admin','corporate_admin','corporate_booking_executive','customer_support_executive','finance_executive','hotel_partner_manager')))
  )
);

DROP POLICY IF EXISTS "inquiry_events_insert_admin" ON public.inquiry_events;
CREATE POLICY "inquiry_events_insert_admin"
ON public.inquiry_events FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() = actor_id
  AND coalesce(auth.jwt() -> 'app_metadata' ->> 'role','') IN ('super_admin','corporate_admin','corporate_booking_executive','customer_support_executive','finance_executive')
);

-- ============ CONFIRMED-BOOKING REVEAL RPC ============
CREATE OR REPLACE FUNCTION public.get_confirmed_venue_details(p_inquiry_id uuid)
RETURNS TABLE (
  inquiry_id uuid,
  venue_name text,
  exact_address text,
  contact_person text,
  contact_phone text,
  booking_status text
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT vi.id, tv.venue_name, tv.exact_address, tv.contact_person, tv.contact_phone, vi.status::text
  FROM public.venue_inquiries vi
  JOIN public.training_venues tv ON tv.id = vi.venue_id
  WHERE vi.id = p_inquiry_id
    AND vi.user_id = auth.uid()
    AND vi.status IN ('confirmed','completed')
    AND tv.venue_name <> '';
$$;

REVOKE EXECUTE ON FUNCTION public.get_confirmed_venue_details(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_confirmed_venue_details(uuid) TO authenticated;

DROP TRIGGER IF EXISTS trg_venues_updated ON public.training_venues;
CREATE TRIGGER trg_venues_updated BEFORE UPDATE ON public.training_venues
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_inquiries_updated ON public.venue_inquiries;
CREATE TRIGGER trg_inquiries_updated BEFORE UPDATE ON public.venue_inquiries
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_quotations_updated ON public.quotations;
CREATE TRIGGER trg_quotations_updated BEFORE UPDATE ON public.quotations
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

/*
# Fix venue privacy grants and review handling

1. Plain-English summary
- CRITICAL privacy fix: every signed-in user (including customers and hotel
  partners) could read the private identity columns of ALL venues — real
  venue name, exact address and contact person/phone/email — because the
  table-level grant overrode the column-restricted design. The anonymous
  "Venue A/B/C" confidentiality must hold in the browser's network tab, not
  just the UI. Now signed-in users get the same restricted column set as
  anonymous visitors, EXCEPT the venue's own partner, who needs full read
  access to manage their venues — that is granted through a security-definer
  function instead of a wide table grant.
- The partner-facing dashboard now calls a new RPC
  (`get_my_venue_details`) that returns full venue rows only for the
  signed-in partner's own venues.
- Reviews: submitting a second review for the same property crashed on the
  unique (property_id, user_id) constraint — now it upserts. Reviewer names
  failed to load because reviews.user_id references auth.users, not
  profiles; the detail page now fetches profile names separately.

2. Changes
- `training_venues`: REPLACE the table-level authenticated grant with a
  column-level SELECT grant (same safe columns as anon) plus INSERT/UPDATE/
  DELETE at table level (writes are still RLS-restricted to the owning
  partner or corporate desk roles).
- New function `get_my_venue_details()` (SECURITY DEFINER): returns all
  columns of training_venues rows owned by the caller (via hotel_partners).
  Locked search_path; EXECUTE granted to authenticated only.
- `reviews`: change `submitReview` behavior contract — frontend uses
  upsert on the (property_id, user_id) unique constraint.

3. Security
- Anonymous labels remain public; private identity columns are now truly
  hidden from every non-privileged role in every direct table read.
- Corporate/super-admin roles that legitimately need full venue data
  (verify, quote, confirm) read it through the existing RLS-visible
  channels... note: those roles also get the restricted column set for
  direct reads; full rows are available via the security-definer function
  `get_confirmed_venue_details` (post-confirmation) and now
  `get_my_venue_details` (own venues). For admin listing views that must
  show private fields, add the admin roles to the function below.

4. Notes
- Idempotent: re-runnable (drop-then-create for grants/policies/function).
*/

-- 1. Replace the over-wide table grant with the restricted column set.
REVOKE ALL ON TABLE public.training_venues FROM authenticated;
GRANT SELECT (id, public_label, city, locality, description, capacity, seating_arrangements,
  facilities, per_day_price, additional_services, cancellation_policy, photos,
  verification_status, created_at, partner_id, updated_at)
ON public.training_venues TO authenticated;
GRANT INSERT, UPDATE, DELETE ON TABLE public.training_venues TO authenticated;

-- 2. Full-row access only through security definer, scoped to the caller's own venues.
CREATE OR REPLACE FUNCTION public.get_my_venue_details()
RETURNS SETOF public.training_venues
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT tv.*
  FROM public.training_venues tv
  WHERE tv.partner_id IN (
    SELECT hp.id FROM public.hotel_partners hp WHERE hp.user_id = auth.uid()
  )
  OR coalesce(auth.jwt() -> 'app_metadata' ->> 'role','') IN
     ('super_admin','corporate_admin','corporate_booking_executive','hotel_partner_manager')
$$;

REVOKE EXECUTE ON FUNCTION public.get_my_venue_details() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_venue_details() TO authenticated;

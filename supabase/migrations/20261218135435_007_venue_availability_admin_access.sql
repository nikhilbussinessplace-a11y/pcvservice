/*
# Allow corporate desk staff to manage venue availability

1. Plain-English summary
- When the Corporate Admin confirms a training booking, StayNest marks the
  venue's calendar days as "reserved" so the hotel partner sees them as
  booked. That action currently fails: the database only lets the venue's
  own partner (hotel) change availability days. Admin staff therefore could
  not complete a booking confirmation.

2. Changes
- `venue_availability`: add INSERT and UPDATE policies permitting super admin
  and corporate-desk roles (corporate_admin, corporate_booking_executive,
  hotel_partner_manager) to create/change availability days for any venue.

3. Security
- Roles are checked from the immutable JWT app_metadata, matching every other
  admin policy. Partners keep their existing ownership-scoped access.
- No anon/public access is added; the public read policy is unchanged.

4. Notes
- Idempotent: drops policies before creating them.
*/

DROP POLICY IF EXISTS "availability_admin_manage" ON public.venue_availability;
CREATE POLICY "availability_admin_manage"
ON public.venue_availability FOR INSERT
TO authenticated
WITH CHECK (
  coalesce(auth.jwt() -> 'app_metadata' ->> 'role','') IN
  ('super_admin','corporate_admin','corporate_booking_executive','hotel_partner_manager')
  OR EXISTS (
    SELECT 1 FROM public.training_venues tv
    JOIN public.hotel_partners hp ON hp.id = tv.partner_id
    WHERE tv.id = venue_availability.venue_id AND hp.user_id = auth.uid()
  )
);

DROP POLICY IF EXISTS "availability_admin_update" ON public.venue_availability;
CREATE POLICY "availability_admin_update"
ON public.venue_availability FOR UPDATE
TO authenticated
USING (
  coalesce(auth.jwt() -> 'app_metadata' ->> 'role','') IN
  ('super_admin','corporate_admin','corporate_booking_executive','hotel_partner_manager')
  OR EXISTS (
    SELECT 1 FROM public.training_venues tv
    JOIN public.hotel_partners hp ON hp.id = tv.partner_id
    WHERE tv.id = venue_availability.venue_id AND hp.user_id = auth.uid()
  )
)
WITH CHECK (true);

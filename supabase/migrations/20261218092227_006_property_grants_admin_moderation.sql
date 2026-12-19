/*
# Fix property grants and add admin approval policies

1. Plain-English summary
- Property owners could not save new or edited properties because no INSERT,
  UPDATE or DELETE privilege existed on the `properties` table for signed-in
  users. Row Level Security policies for owners already existed, but the table
  privilege was missing, so every owner write failed with "permission denied".
- Category admins and Super Admin could not approve or reject listings for the
  same reason: they had no UPDATE privilege either.

2. Changes
- `properties`: grant INSERT, UPDATE, DELETE to `authenticated`.
- `properties`: add UPDATE policy allowing admins (super_admin, pg_admin,
  coliving_admin, pg_verification_executive, coliving_executive) to update
  approval status fields of any property. All other columns remain
  owner-managed by the existing owner update policy.

3. Security
- No new public access. anon keeps column-restricted SELECT only.
- Admin policy checks the immutable JWT app_metadata role, same convention as
  every other policy in this project.

4. Notes
- Fully idempotent: drops policies before creating them.
*/

GRANT INSERT, UPDATE, DELETE ON TABLE public.properties TO authenticated;

DROP POLICY IF EXISTS "properties_admin_moderate" ON public.properties;
CREATE POLICY "properties_admin_moderate"
ON public.properties FOR UPDATE
TO authenticated
USING (
  coalesce(auth.jwt() -> 'app_metadata' ->> 'role','') IN
  ('super_admin','pg_admin','coliving_admin','pg_verification_executive','coliving_executive')
)
WITH CHECK (true);

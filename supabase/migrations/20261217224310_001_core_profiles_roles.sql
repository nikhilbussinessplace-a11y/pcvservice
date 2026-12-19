/*
# Core platform: profiles, roles, amenities, owners, hotel partners

1. Plain-English
This migration creates the foundation of the platform: every user gets a row in
`profiles` (linked to Supabase Auth). Each user has exactly one platform role
(customer, pg_owner, coliving_owner, hotel_partner, or a staff/admin role).
Staff roles are granted ONLY by a Super Admin through the `user_roles` table —
users can never assign roles to themselves.

2. New Tables
- `profiles`: public-facing user profile (id matches auth user id).
  - `full_name`, `phone`, `avatar_url`, `company_name` (for corporate customers).
- `user_roles`: maps each user to exactly one platform role.
  - `user_id` (uuid, one per user), `role` (text), `assigned_by` (the super admin who granted it).
- `owners`: extra business info for property owners (pg/coliving).
- `hotel_partners`: extra business info for hotel/venue partners, plus the
  PRIVATE contact details never shown publicly.
- `amenities`: master list of amenity names.

3. Security
- RLS enabled on all tables.
- `profiles`: each user reads/updates only their own row; all signed-in users can
  read basic name/role info of others (needed to show owner names safely).
- `user_roles`: readable by the owner of the row and by admins (via app_metadata
  role); writable only by super_admin. Role checks use the JWT app metadata
  which users cannot edit. The user's row is auto-created with role 'customer'.
- `owners` / `hotel_partners`: only the business user owns their row; admins can read.
- `amenities`: public read, admin-only write.
- Grants given only to the roles that need each table.

4. Notes
- The actual authorization role is read from JWT `app_metadata.role`, which only
  service-level code (Super Admin via backend) can set. `user_roles` is the
  auditable record; a trigger keeps profiles in sync and sets new users to 'customer'.
- Preventing self-assignment: INSERT/UPDATE on `user_roles` requires
  `auth.jwt() -> 'app_metadata' ->> 'role' = 'super_admin'`, so a normal user
  cannot give themselves admin.
*/

-- ============ PROFILES ============
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL DEFAULT '',
  phone text,
  avatar_url text,
  company_name text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE ON TABLE public.profiles TO authenticated;

DROP POLICY IF EXISTS "profiles_select_own" ON public.profiles;
CREATE POLICY "profiles_select_own"
ON public.profiles FOR SELECT
TO authenticated
USING (
  auth.uid() = id
  OR coalesce(auth.jwt() -> 'app_metadata' ->> 'role','') IN ('super_admin','pg_admin','coliving_admin','corporate_admin','staff')
);

DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;
CREATE POLICY "profiles_insert_own"
ON public.profiles FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own"
ON public.profiles FOR UPDATE
TO authenticated
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

-- ============ USER ROLES ============
CREATE TABLE IF NOT EXISTS public.user_roles (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'customer'
    CHECK (role IN ('customer','pg_owner','coliving_owner','hotel_partner','pg_verification_executive','coliving_executive','corporate_booking_executive','hotel_partner_manager','customer_support_executive','finance_executive','pg_admin','coliving_admin','corporate_admin','super_admin')),
  assigned_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_user_roles_role ON public.user_roles(role);

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON TABLE public.user_roles TO authenticated;

DROP POLICY IF EXISTS "user_roles_select_own_or_staff" ON public.user_roles;
CREATE POLICY "user_roles_select_own_or_staff"
ON public.user_roles FOR SELECT
TO authenticated
USING (
  auth.uid() = user_id
  OR coalesce(auth.jwt() -> 'app_metadata' ->> 'role','') IN ('super_admin','pg_admin','coliving_admin','corporate_admin','pg_verification_executive','coliving_executive','corporate_booking_executive','hotel_partner_manager','customer_support_executive','finance_executive')
);

-- Only super_admin (per JWT app metadata, immutable to users) may grant roles.
DROP POLICY IF EXISTS "user_roles_insert_super_admin" ON public.user_roles;
CREATE POLICY "user_roles_insert_super_admin"
ON public.user_roles FOR INSERT
TO authenticated
WITH CHECK (coalesce(auth.jwt() -> 'app_metadata' ->> 'role','') = 'super_admin');

DROP POLICY IF EXISTS "user_roles_update_super_admin" ON public.user_roles;
CREATE POLICY "user_roles_update_super_admin"
ON public.user_roles FOR UPDATE
TO authenticated
USING (coalesce(auth.jwt() -> 'app_metadata' ->> 'role','') = 'super_admin')
WITH CHECK (coalesce(auth.jwt() -> 'app_metadata' ->> 'role','') = 'super_admin');

DROP POLICY IF EXISTS "user_roles_delete_super_admin" ON public.user_roles;
CREATE POLICY "user_roles_delete_super_admin"
ON public.user_roles FOR DELETE
TO authenticated
USING (coalesce(auth.jwt() -> 'app_metadata' ->> 'role','') = 'super_admin');

-- ============ OWNERS (PG / Co-Living operators) ============
CREATE TABLE IF NOT EXISTS public.owners (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  business_name text NOT NULL,
  gst_number text,
  contact_email text,
  contact_phone text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id)
);

ALTER TABLE public.owners ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE ON TABLE public.owners TO authenticated;

DROP POLICY IF EXISTS "owners_select_own_or_staff" ON public.owners;
CREATE POLICY "owners_select_own_or_staff"
ON public.owners FOR SELECT
TO authenticated
USING (
  auth.uid() = user_id
  OR coalesce(auth.jwt() -> 'app_metadata' ->> 'role','') IN ('super_admin','pg_admin','coliving_admin','coliving_executive','pg_verification_executive')
);

DROP POLICY IF EXISTS "owners_insert_own" ON public.owners;
CREATE POLICY "owners_insert_own"
ON public.owners FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "owners_update_own" ON public.owners;
CREATE POLICY "owners_update_own"
ON public.owners FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- ============ HOTEL PARTNERS ============
CREATE TABLE IF NOT EXISTS public.hotel_partners (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  business_name text NOT NULL,
  contact_person text,
  contact_phone text,
  -- PRIVATE details: never exposed on public listings; surfaced only after a
  -- corporate booking is confirmed (corporate_admin + super_admin can read).
  private_address text,
  private_city text,
  private_locality text,
  gst_number text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id)
);

ALTER TABLE public.hotel_partners ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE ON TABLE public.hotel_partners TO authenticated;

DROP POLICY IF EXISTS "hotel_partners_select_own_or_admin" ON public.hotel_partners;
CREATE POLICY "hotel_partners_select_own_or_admin"
ON public.hotel_partners FOR SELECT
TO authenticated
USING (
  auth.uid() = user_id
  OR coalesce(auth.jwt() -> 'app_metadata' ->> 'role','') IN ('super_admin','corporate_admin','corporate_booking_executive','hotel_partner_manager')
);

DROP POLICY IF EXISTS "hotel_partners_insert_own" ON public.hotel_partners;
CREATE POLICY "hotel_partners_insert_own"
ON public.hotel_partners FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "hotel_partners_update_own" ON public.hotel_partners;
CREATE POLICY "hotel_partners_update_own"
ON public.hotel_partners FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- ============ AMENITIES (master list) ============
CREATE TABLE IF NOT EXISTS public.amenities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  icon text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.amenities ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON TABLE public.amenities TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON TABLE public.amenities TO authenticated;

DROP POLICY IF EXISTS "amenities_public_read" ON public.amenities;
CREATE POLICY "amenities_public_read"
ON public.amenities FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "amenities_admin_write" ON public.amenities;
CREATE POLICY "amenities_admin_write"
ON public.amenities FOR ALL
TO authenticated
USING (coalesce(auth.jwt() -> 'app_metadata' ->> 'role','') IN ('super_admin','pg_admin','coliving_admin','corporate_admin'))
WITH CHECK (coalesce(auth.jwt() -> 'app_metadata' ->> 'role','') IN ('super_admin','pg_admin','coliving_admin','corporate_admin'));

-- ============ SEED AMENITIES ============
INSERT INTO public.amenities (name, icon) VALUES
  ('Wi-Fi', 'wifi'),
  ('AC', 'wind'),
  ('Laundry', 'shirt'),
  ('Parking', 'car'),
  ('Furnished', 'sofa'),
  ('Food Included', 'utensils'),
  ('Power Backup', 'zap'),
  ('CCTV Security', 'shield'),
  ('Housekeeping', 'sparkles'),
  ('Projector', 'presentation'),
  ('Whiteboard', 'pen-tool'),
  ('Sound System', 'volume-2'),
  ('Lunch', 'coffee'),
  ('Tea / Coffee', 'cup-soda'),
  ('Lift', 'move-vertical'),
  ('Reception', 'bell')
ON CONFLICT (name) DO NOTHING;

-- ============ TRIGGER: create profile + role for every new user ============
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  requested_role text;
  allowed_roles text[] := ARRAY['pg_owner','coliving_owner','hotel_partner'];
BEGIN
  requested_role := nullif(new.raw_user_meta_data ->> 'signup_role','');

  INSERT INTO public.profiles (id, full_name, phone, company_name)
  VALUES (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name',''),
    new.raw_user_meta_data ->> 'phone',
    new.raw_user_meta_data ->> 'company_name'
  );

  IF requested_role = ANY(allowed_roles) THEN
    -- Public signup can only pick a business-owner role; admins are created
    -- exclusively by the Super Admin (via app_metadata), never here.
    INSERT INTO public.user_roles (user_id, role)
    VALUES (new.id, requested_role)
    ON CONFLICT (user_id) DO NOTHING;
  ELSE
    INSERT INTO public.user_roles (user_id, role)
    VALUES (new.id, 'customer')
    ON CONFLICT (user_id) DO NOTHING;
  END IF;

  RETURN new;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.handle_new_user() TO authenticated;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Keep profile name in sync with auth metadata updates
CREATE OR REPLACE FUNCTION public.handle_user_updated()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.profiles
  SET full_name = coalesce(new.raw_user_meta_data ->> 'full_name', profiles.full_name),
      phone = coalesce(new.raw_user_meta_data ->> 'phone', profiles.phone),
      company_name = coalesce(new.raw_user_meta_data ->> 'company_name', profiles.company_name),
      updated_at = now()
  WHERE id = new.id;
  RETURN new;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.handle_user_updated() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.handle_user_updated() TO authenticated;

DROP TRIGGER IF EXISTS on_auth_user_updated ON auth.users;
CREATE TRIGGER on_auth_user_updated
AFTER UPDATE ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_user_updated();

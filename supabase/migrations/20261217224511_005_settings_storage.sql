/*
# Platform settings, role helper, storage buckets

1. Plain-English
- `platform_settings`: single-row key/value store for global config
  (default commission %, support email, etc.), editable by super admin only.
- `is_platform_admin()` / `has_platform_role(role)`: SQL helpers used by other
  policies to test the caller's role from JWT app metadata (user-immutable).
- Storage buckets: `property-images` and `venue-images` for owner photo
  uploads. Public read (images are marketing photos), owner write.

2. Security
- platform_settings: public read, super_admin write.
- Storage: public read of images; authenticated users can upload into a folder
  named with their own user id; owners can replace/delete their own uploads.
*/

CREATE TABLE IF NOT EXISTS public.platform_settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  default_commission_percent numeric(5,2) NOT NULL DEFAULT 10.00,
  support_email text NOT NULL DEFAULT 'support@staynest.example',
  support_phone text NOT NULL DEFAULT '+91 80000 00000',
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.platform_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.platform_settings TO anon, authenticated;
GRANT UPDATE ON public.platform_settings TO authenticated;

DROP POLICY IF EXISTS "settings_public_read" ON public.platform_settings;
CREATE POLICY "settings_public_read"
ON public.platform_settings FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "settings_super_admin_update" ON public.platform_settings;
CREATE POLICY "settings_super_admin_update"
ON public.platform_settings FOR UPDATE
TO authenticated
USING (coalesce(auth.jwt() -> 'app_metadata' ->> 'role','') = 'super_admin')
WITH CHECK (coalesce(auth.jwt() -> 'app_metadata' ->> 'role','') = 'super_admin');

-- ============ ROLE HELPERS ============
CREATE OR REPLACE FUNCTION public.platform_role()
RETURNS text
LANGUAGE sql
STABLE
AS $$
  SELECT coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '');
$$;

-- ============ STORAGE BUCKETS ============
INSERT INTO storage.buckets (id, name, public)
VALUES ('property-images', 'property-images', true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public)
VALUES ('venue-images', 'venue-images', true)
ON CONFLICT (id) DO NOTHING;

-- Public read of both buckets
DROP POLICY IF EXISTS "property images public read" ON storage.objects;
CREATE POLICY "property images public read"
ON storage.objects FOR SELECT
TO anon, authenticated
USING (bucket_id = 'property-images');

DROP POLICY IF EXISTS "venue images public read" ON storage.objects;
CREATE POLICY "venue images public read"
ON storage.objects FOR SELECT
TO anon, authenticated
USING (bucket_id = 'venue-images');

-- Authenticated users upload into their own folder: <uid>/...
DROP POLICY IF EXISTS "property images own upload" ON storage.objects;
CREATE POLICY "property images own upload"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'property-images' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "venue images own upload" ON storage.objects;
CREATE POLICY "venue images own upload"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'venue-images' AND (storage.foldername(name))[1] = auth.uid()::text);

-- Owners manage their own uploaded files
DROP POLICY IF EXISTS "property images own manage" ON storage.objects;
CREATE POLICY "property images own manage"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'property-images' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "venue images own manage" ON storage.objects;
CREATE POLICY "venue images own manage"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'venue-images' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "property images own delete" ON storage.objects;
CREATE POLICY "property images own delete"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'property-images' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "venue images own delete" ON storage.objects;
CREATE POLICY "venue images own delete"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'venue-images' AND (storage.foldername(name))[1] = auth.uid()::text);

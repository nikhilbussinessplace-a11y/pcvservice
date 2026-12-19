/*
# Properties, images, rooms, beds, tenants, rent records (retry: table order fixed)

1. Plain-English
This migration creates the residential side of the platform (PG + Co-Living):
properties belong to an owner, have rooms, rooms have beds, tenants occupy beds,
and rent payments are tracked per tenant. The public can browse APPROVED
listings; owners manage only their own properties; category admins moderate.

2. New Tables
- `properties`: a PG or co-living building. `category` is 'mens_pg',
  'womens_pg' or 'coliving'. `approval_status` is 'draft' | 'pending' |
  'approved' | 'rejected'. City/area/lat/lng power location search.
- `rooms`: a room inside a property with sharing capacity, bed counts, rent.
  `status`: available | partially_occupied | fully_occupied | maintenance.
- `property_images`: photos per property, optionally per room.
- `beds`: individual beds in a room (for precise occupancy).
- `tenants`: a customer placed in a specific bed, with rent + deposit + due date.
- `rent_records`: one row per month per tenant: amount, status (paid/pending/
  overdue), due date, paid date.
- `bookings`: booking requests from customers for PG/coliving rooms, with
  daily/weekly/monthly type, date range and price, owner approval workflow.

3. Security
- RLS on every table.
- Public: SELECT only approved properties — and only safe columns via a
  column-level grant (no full street address).
- Owners: CRUD on their own properties and everything nested.
- Admins (via JWT app_metadata role): read + moderate all.
- Bookings: customers see/insert their own; owners update for their properties.

4. Notes
- Occupancy counters are refreshed by trigger when beds change.
- Overlapping co-living reservations prevented by a GiST exclusion constraint.
- This retry fixes table creation order (rooms before property_images FK).
  The first attempt failed on the FK to rooms, so nothing else had committed.
*/

CREATE EXTENSION IF NOT EXISTS btree_gist;

-- ============ PROPERTIES ============
CREATE TABLE IF NOT EXISTS public.properties (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES public.owners(id) ON DELETE CASCADE,
  category text NOT NULL CHECK (category IN ('mens_pg','womens_pg','coliving')),
  name text NOT NULL,
  description text,
  property_type text DEFAULT 'PG',
  city text NOT NULL,
  area text,
  locality text,
  pincode text,
  full_address text,
  latitude double precision,
  longitude double precision,
  rules text,
  amenities text[] NOT NULL DEFAULT '{}',
  food_included boolean NOT NULL DEFAULT false,
  target_audience text NOT NULL DEFAULT 'students' CHECK (target_audience IN ('students','professionals','both')),
  min_price integer NOT NULL DEFAULT 0,
  approval_status text NOT NULL DEFAULT 'draft' CHECK (approval_status IN ('draft','pending','approved','rejected')),
  rejection_reason text,
  is_featured boolean NOT NULL DEFAULT false,
  rating numeric(2,1) NOT NULL DEFAULT 0 CHECK (rating >= 0 AND rating <= 5),
  review_count integer NOT NULL DEFAULT 0,
  available_beds integer NOT NULL DEFAULT 0,
  total_beds integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_properties_category ON public.properties(category);
CREATE INDEX IF NOT EXISTS idx_properties_city ON public.properties(city);
CREATE INDEX IF NOT EXISTS idx_properties_status ON public.properties(approval_status);
CREATE INDEX IF NOT EXISTS idx_properties_owner ON public.properties(owner_id);

ALTER TABLE public.properties ENABLE ROW LEVEL SECURITY;

GRANT SELECT (id, owner_id, category, name, description, property_type, city, area, locality, pincode,
  latitude, longitude, rules, amenities, food_included, target_audience, min_price,
  approval_status, is_featured, rating, review_count, available_beds, total_beds, created_at)
ON public.properties TO anon;
GRANT SELECT ON public.properties TO authenticated;

DROP POLICY IF EXISTS "properties_public_read_approved" ON public.properties;
CREATE POLICY "properties_public_read_approved"
ON public.properties FOR SELECT
TO anon, authenticated
USING (
  approval_status = 'approved'
  OR auth.uid() IN (
    SELECT o.user_id FROM public.owners o WHERE o.id = properties.owner_id
  )
  OR coalesce(auth.jwt() -> 'app_metadata' ->> 'role','') IN ('super_admin','pg_admin','coliving_admin','pg_verification_executive','coliving_executive','customer_support_executive','finance_executive')
);

DROP POLICY IF EXISTS "properties_owner_insert" ON public.properties;
CREATE POLICY "properties_owner_insert"
ON public.properties FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (SELECT 1 FROM public.owners o WHERE o.id = properties.owner_id AND o.user_id = auth.uid())
);

DROP POLICY IF EXISTS "properties_owner_update" ON public.properties;
CREATE POLICY "properties_owner_update"
ON public.properties FOR UPDATE
TO authenticated
USING (
  EXISTS (SELECT 1 FROM public.owners o WHERE o.id = properties.owner_id AND o.user_id = auth.uid())
)
WITH CHECK (
  EXISTS (SELECT 1 FROM public.owners o WHERE o.id = properties.owner_id AND o.user_id = auth.uid())
);

DROP POLICY IF EXISTS "properties_owner_delete" ON public.properties;
CREATE POLICY "properties_owner_delete"
ON public.properties FOR DELETE
TO authenticated
USING (
  EXISTS (SELECT 1 FROM public.owners o WHERE o.id = properties.owner_id AND o.user_id = auth.uid())
);

-- ============ ROOMS ============
CREATE TABLE IF NOT EXISTS public.rooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id uuid NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  room_number text NOT NULL,
  room_type text NOT NULL DEFAULT 'single' CHECK (room_type IN ('single','double','triple','quad','shared')),
  sharing_capacity integer NOT NULL DEFAULT 1 CHECK (sharing_capacity >= 1),
  total_beds integer NOT NULL DEFAULT 1 CHECK (total_beds >= 1),
  occupied_beds integer NOT NULL DEFAULT 0 CHECK (occupied_beds >= 0),
  monthly_rent integer NOT NULL DEFAULT 0,
  daily_price integer,
  weekly_price integer,
  has_ac boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'available' CHECK (status IN ('available','partially_occupied','fully_occupied','maintenance')),
  description text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_rooms_property ON public.rooms(property_id);

ALTER TABLE public.rooms ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.rooms TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.rooms TO authenticated;

DROP POLICY IF EXISTS "rooms_public_read" ON public.rooms;
CREATE POLICY "rooms_public_read"
ON public.rooms FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "rooms_owner_write" ON public.rooms;
CREATE POLICY "rooms_owner_write"
ON public.rooms FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (SELECT 1 FROM public.properties p JOIN public.owners o ON o.id = p.owner_id
          WHERE p.id = rooms.property_id AND o.user_id = auth.uid())
);

DROP POLICY IF EXISTS "rooms_owner_update" ON public.rooms;
CREATE POLICY "rooms_owner_update"
ON public.rooms FOR UPDATE
TO authenticated
USING (
  EXISTS (SELECT 1 FROM public.properties p JOIN public.owners o ON o.id = p.owner_id
          WHERE p.id = rooms.property_id AND o.user_id = auth.uid())
)
WITH CHECK (
  EXISTS (SELECT 1 FROM public.properties p JOIN public.owners o ON o.id = p.owner_id
          WHERE p.id = rooms.property_id AND o.user_id = auth.uid())
);

DROP POLICY IF EXISTS "rooms_owner_delete" ON public.rooms;
CREATE POLICY "rooms_owner_delete"
ON public.rooms FOR DELETE
TO authenticated
USING (
  EXISTS (SELECT 1 FROM public.properties p JOIN public.owners o ON o.id = p.owner_id
          WHERE p.id = rooms.property_id AND o.user_id = auth.uid())
);

-- ============ PROPERTY IMAGES ============
CREATE TABLE IF NOT EXISTS public.property_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id uuid NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  room_id uuid REFERENCES public.rooms(id) ON DELETE CASCADE,
  url text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_property_images_property ON public.property_images(property_id);

ALTER TABLE public.property_images ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.property_images TO anon, authenticated;
GRANT INSERT, DELETE ON public.property_images TO authenticated;

DROP POLICY IF EXISTS "images_public_read" ON public.property_images;
CREATE POLICY "images_public_read"
ON public.property_images FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "images_owner_write" ON public.property_images;
CREATE POLICY "images_owner_write"
ON public.property_images FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (SELECT 1 FROM public.properties p JOIN public.owners o ON o.id = p.owner_id
          WHERE p.id = property_images.property_id AND o.user_id = auth.uid())
);

DROP POLICY IF EXISTS "images_owner_delete" ON public.property_images;
CREATE POLICY "images_owner_delete"
ON public.property_images FOR DELETE
TO authenticated
USING (
  EXISTS (SELECT 1 FROM public.properties p JOIN public.owners o ON o.id = p.owner_id
          WHERE p.id = property_images.property_id AND o.user_id = auth.uid())
);

-- ============ BEDS ============
CREATE TABLE IF NOT EXISTS public.beds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  bed_label text NOT NULL,
  is_occupied boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_beds_room ON public.beds(room_id);

ALTER TABLE public.beds ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.beds TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.beds TO authenticated;

DROP POLICY IF EXISTS "beds_public_read" ON public.beds;
CREATE POLICY "beds_public_read"
ON public.beds FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "beds_owner_write" ON public.beds;
CREATE POLICY "beds_owner_write"
ON public.beds FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.rooms r
    JOIN public.properties p ON p.id = r.property_id
    JOIN public.owners o ON o.id = p.owner_id
    WHERE r.id = beds.room_id AND o.user_id = auth.uid()
  )
);

DROP POLICY IF EXISTS "beds_owner_update" ON public.beds;
CREATE POLICY "beds_owner_update"
ON public.beds FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.rooms r
    JOIN public.properties p ON p.id = r.property_id
    JOIN public.owners o ON o.id = p.owner_id
    WHERE r.id = beds.room_id AND o.user_id = auth.uid()
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.rooms r
    JOIN public.properties p ON p.id = r.property_id
    JOIN public.owners o ON o.id = p.owner_id
    WHERE r.id = beds.room_id AND o.user_id = auth.uid()
  )
);

DROP POLICY IF EXISTS "beds_owner_delete" ON public.beds;
CREATE POLICY "beds_owner_delete"
ON public.beds FOR DELETE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.rooms r
    JOIN public.properties p ON p.id = r.property_id
    JOIN public.owners o ON o.id = p.owner_id
    WHERE r.id = beds.room_id AND o.user_id = auth.uid()
  )
);

-- ============ TENANTS ============
CREATE TABLE IF NOT EXISTS public.tenants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id uuid NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  room_id uuid NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  bed_id uuid REFERENCES public.beds(id) ON DELETE SET NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  full_name text NOT NULL,
  phone text NOT NULL,
  email text,
  check_in_date date NOT NULL DEFAULT CURRENT_DATE,
  check_out_date date,
  monthly_rent integer NOT NULL DEFAULT 0,
  security_deposit integer NOT NULL DEFAULT 0,
  next_due_date date,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','checked_out','notice_period')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_tenants_property ON public.tenants(property_id);
CREATE INDEX IF NOT EXISTS idx_tenants_room ON public.tenants(room_id);

ALTER TABLE public.tenants ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE ON public.tenants TO authenticated;

DROP POLICY IF EXISTS "tenants_owner_select" ON public.tenants;
CREATE POLICY "tenants_owner_select"
ON public.tenants FOR SELECT
TO authenticated
USING (
  EXISTS (SELECT 1 FROM public.properties p JOIN public.owners o ON o.id = p.owner_id
          WHERE p.id = tenants.property_id AND o.user_id = auth.uid())
  OR auth.uid() = tenants.user_id
  OR coalesce(auth.jwt() -> 'app_metadata' ->> 'role','') IN ('super_admin','pg_admin','coliving_admin','pg_verification_executive','coliving_executive','finance_executive')
);

DROP POLICY IF EXISTS "tenants_owner_insert" ON public.tenants;
CREATE POLICY "tenants_owner_insert"
ON public.tenants FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (SELECT 1 FROM public.properties p JOIN public.owners o ON o.id = p.owner_id
          WHERE p.id = tenants.property_id AND o.user_id = auth.uid())
);

DROP POLICY IF EXISTS "tenants_owner_update" ON public.tenants;
CREATE POLICY "tenants_owner_update"
ON public.tenants FOR UPDATE
TO authenticated
USING (
  EXISTS (SELECT 1 FROM public.properties p JOIN public.owners o ON o.id = p.owner_id
          WHERE p.id = tenants.property_id AND o.user_id = auth.uid())
)
WITH CHECK (
  EXISTS (SELECT 1 FROM public.properties p JOIN public.owners o ON o.id = p.owner_id
          WHERE p.id = tenants.property_id AND o.user_id = auth.uid())
);

-- ============ RENT RECORDS ============
CREATE TABLE IF NOT EXISTS public.rent_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  property_id uuid NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  amount integer NOT NULL DEFAULT 0,
  due_date date NOT NULL,
  paid_date date,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('paid','pending','overdue')),
  payment_method text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_rent_records_tenant ON public.rent_records(tenant_id);
CREATE INDEX IF NOT EXISTS idx_rent_records_due ON public.rent_records(due_date);

ALTER TABLE public.rent_records ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE ON public.rent_records TO authenticated;

DROP POLICY IF EXISTS "rent_records_owner_select" ON public.rent_records;
CREATE POLICY "rent_records_owner_select"
ON public.rent_records FOR SELECT
TO authenticated
USING (
  EXISTS (SELECT 1 FROM public.properties p JOIN public.owners o ON o.id = p.owner_id
          WHERE p.id = rent_records.property_id AND o.user_id = auth.uid())
  OR coalesce(auth.jwt() -> 'app_metadata' ->> 'role','') IN ('super_admin','pg_admin','coliving_admin','finance_executive')
);

DROP POLICY IF EXISTS "rent_records_owner_insert" ON public.rent_records;
CREATE POLICY "rent_records_owner_insert"
ON public.rent_records FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (SELECT 1 FROM public.properties p JOIN public.owners o ON o.id = p.owner_id
          WHERE p.id = rent_records.property_id AND o.user_id = auth.uid())
);

DROP POLICY IF EXISTS "rent_records_owner_update" ON public.rent_records;
CREATE POLICY "rent_records_owner_update"
ON public.rent_records FOR UPDATE
TO authenticated
USING (
  EXISTS (SELECT 1 FROM public.properties p JOIN public.owners o ON o.id = p.owner_id
          WHERE p.id = rent_records.property_id AND o.user_id = auth.uid())
)
WITH CHECK (
  EXISTS (SELECT 1 FROM public.properties p JOIN public.owners o ON o.id = p.owner_id
          WHERE p.id = rent_records.property_id AND o.user_id = auth.uid())
);

-- ============ BOOKINGS (PG + Co-Living) ============
CREATE TABLE IF NOT EXISTS public.bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id uuid NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  room_id uuid NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  booking_type text NOT NULL DEFAULT 'monthly' CHECK (booking_type IN ('monthly','weekly','daily')),
  check_in_date date NOT NULL,
  check_out_date date,
  guests integer NOT NULL DEFAULT 1 CHECK (guests >= 1),
  total_price integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','cancelled','completed')),
  message text,
  owner_note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_bookings_property ON public.bookings(property_id);
CREATE INDEX IF NOT EXISTS idx_bookings_user ON public.bookings(user_id);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON public.bookings(status);

ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE ON public.bookings TO authenticated;

DROP POLICY IF EXISTS "bookings_select_parties" ON public.bookings;
CREATE POLICY "bookings_select_parties"
ON public.bookings FOR SELECT
TO authenticated
USING (
  auth.uid() = user_id
  OR EXISTS (SELECT 1 FROM public.properties p JOIN public.owners o ON o.id = p.owner_id
             WHERE p.id = bookings.property_id AND o.user_id = auth.uid())
  OR coalesce(auth.jwt() -> 'app_metadata' ->> 'role','') IN ('super_admin','pg_admin','coliving_admin','corporate_admin','pg_verification_executive','coliving_executive','customer_support_executive','finance_executive')
);

DROP POLICY IF EXISTS "bookings_insert_own" ON public.bookings;
CREATE POLICY "bookings_insert_own"
ON public.bookings FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "bookings_owner_update" ON public.bookings;
CREATE POLICY "bookings_owner_update"
ON public.bookings FOR UPDATE
TO authenticated
USING (
  EXISTS (SELECT 1 FROM public.properties p JOIN public.owners o ON o.id = p.owner_id
          WHERE p.id = bookings.property_id AND o.user_id = auth.uid())
  OR coalesce(auth.jwt() -> 'app_metadata' ->> 'role','') IN ('super_admin','pg_admin','coliving_admin','customer_support_executive')
)
WITH CHECK (true);

DROP POLICY IF EXISTS "bookings_user_cancel" ON public.bookings;
CREATE POLICY "bookings_user_cancel"
ON public.bookings FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- ============ updated_at trigger ============
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_properties_updated ON public.properties;
CREATE TRIGGER trg_properties_updated BEFORE UPDATE ON public.properties
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_rooms_updated ON public.rooms;
CREATE TRIGGER trg_rooms_updated BEFORE UPDATE ON public.rooms
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_bookings_updated ON public.bookings;
CREATE TRIGGER trg_bookings_updated BEFORE UPDATE ON public.bookings
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============ Denormalized counters ============
CREATE OR REPLACE FUNCTION public.refresh_room_occupancy()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  free_beds integer;
  total integer;
  prop uuid;
BEGIN
  SELECT count(*) FILTER (WHERE NOT is_occupied), count(*) INTO free_beds, total FROM public.beds WHERE room_id = NEW.room_id;

  UPDATE public.rooms
  SET occupied_beds = total - free_beds,
      status = CASE
        WHEN status = 'maintenance' THEN 'maintenance'
        WHEN free_beds = 0 THEN 'fully_occupied'
        WHEN free_beds < total THEN 'partially_occupied'
        ELSE 'available'
      END
  WHERE id = NEW.room_id;

  SELECT property_id INTO prop FROM public.rooms WHERE id = NEW.room_id;

  UPDATE public.properties p
  SET available_beds = sub.avail, total_beds = sub.tot
  FROM (
    SELECT coalesce(sum(total_beds - occupied_beds),0) AS avail, coalesce(sum(total_beds),0) AS tot
    FROM public.rooms WHERE property_id = prop
  ) AS sub
  WHERE p.id = prop;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_beds_occupancy ON public.beds;
CREATE TRIGGER trg_beds_occupancy AFTER INSERT OR UPDATE OR DELETE ON public.beds
FOR EACH ROW EXECUTE FUNCTION public.refresh_room_occupancy();

-- ============ Overlap prevention for co-living short stays ============
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'bookings_no_overlap'
  ) THEN
    ALTER TABLE public.bookings
      ADD CONSTRAINT bookings_no_overlap
      EXCLUDE USING gist (
        room_id WITH =,
        daterange(check_in_date, coalesce(check_out_date, 'infinity'), '[)') WITH &&
      ) WHERE (status IN ('pending','approved'));
  END IF;
END;
$$;

/*
# SympoBus — core schema, RBAC, and seed data

Builds the SympoBus platform: colleges, symposiums, college buses, and government buses.
Student access is read-only with no sign-in (anon). Three admin roles sign in with
Supabase email/password. Authorization is enforced server-side: a profiles table holds
each user's role + college link, RLS policies read the role via a SECURITY DEFINER
app_role() helper, column-level grants stop admins editing their own role/college, and
every privileged write goes through a SECURITY DEFINER RPC that re-checks the caller.

## Tables
1. colleges — institution records (super_admin managed).
2. profiles — mirror of auth.users: id, email, name, role, college_id.
3. symposiums — events published by a college. created_by is nullable so seed rows
   (inserted outside a session) can have no creator; authenticated inserts auto-fill it.
4. college_buses — buses a college operates (same created_by handling).
5. government_buses — government buses managed by transport admins (same).

## Security
- RLS on every table; public SELECT for anon+authenticated on all content tables.
- profiles: own read/update; super_admin reads all. role + college_id revoked from user.
- All content writes via SECURITY DEFINER RPCs (no direct INSERT/UPDATE/DELETE grants).
- app_role() helper returns the caller's role.

## Notes
Posters are Pexels image URLs for seed data. Admin accounts are created by the
bootstrap edge function using the service role key.
*/

-- =========================================================
-- 1. Tables (functions reference them, so they come first)
-- =========================================================
CREATE TABLE IF NOT EXISTS public.colleges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  location text,
  logo_url text,
  website text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  name text NOT NULL DEFAULT '',
  role text NOT NULL CHECK (role IN ('super_admin','college_admin','transport_admin')),
  college_id uuid REFERENCES public.colleges(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.symposiums (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  poster_url text,
  date date NOT NULL,
  time text NOT NULL DEFAULT '',
  venue text NOT NULL DEFAULT '',
  department text NOT NULL DEFAULT '',
  registration_link text NOT NULL DEFAULT '',
  coordinator_name text NOT NULL DEFAULT '',
  coordinator_phone text NOT NULL DEFAULT '',
  college_id uuid NOT NULL REFERENCES public.colleges(id) ON DELETE CASCADE,
  created_by uuid DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.college_buses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bus_no text NOT NULL,
  route text NOT NULL DEFAULT '',
  stops text[] NOT NULL DEFAULT '{}',
  departure_time text NOT NULL DEFAULT '',
  arrival_time text NOT NULL DEFAULT '',
  driver_name text NOT NULL DEFAULT '',
  driver_phone text NOT NULL DEFAULT '',
  college_id uuid NOT NULL REFERENCES public.colleges(id) ON DELETE CASCADE,
  created_by uuid DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.government_buses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bus_no text NOT NULL,
  route text NOT NULL DEFAULT '',
  stops text[] NOT NULL DEFAULT '{}',
  timing text NOT NULL DEFAULT '',
  mapped_college_id uuid REFERENCES public.colleges(id) ON DELETE SET NULL,
  created_by uuid DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- =========================================================
-- 2. Helper: app_role()
-- =========================================================
CREATE OR REPLACE FUNCTION public.app_role()
RETURNS text
LANGUAGE sql
SECURITY DEFINER SET search_path = public
STABLE
AS $$
  SELECT COALESCE((SELECT role FROM public.profiles WHERE id = auth.uid()), 'anon');
$$;

REVOKE EXECUTE ON FUNCTION public.app_role FROM anon, authenticated;
GRANT EXECUTE ON FUNCTION public.app_role TO anon, authenticated;

-- =========================================================
-- 3. RLS + policies
-- =========================================================
ALTER TABLE public.colleges ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "colleges_public_read" ON public.colleges;
CREATE POLICY "colleges_public_read" ON public.colleges
  FOR SELECT TO anon, authenticated USING (true);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "profiles_select_own_or_admin" ON public.profiles;
CREATE POLICY "profiles_select_own_or_admin" ON public.profiles
  FOR SELECT TO authenticated
  USING (auth.uid() = id OR public.app_role() = 'super_admin');
DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE TO authenticated
  USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
REVOKE UPDATE ON public.profiles FROM authenticated;
GRANT UPDATE (name) ON public.profiles TO authenticated;

ALTER TABLE public.symposiums ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "symposiums_public_read" ON public.symposiums;
CREATE POLICY "symposiums_public_read" ON public.symposiums
  FOR SELECT TO anon, authenticated USING (true);

ALTER TABLE public.college_buses ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "college_buses_public_read" ON public.college_buses;
CREATE POLICY "college_buses_public_read" ON public.college_buses
  FOR SELECT TO anon, authenticated USING (true);

ALTER TABLE public.government_buses ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "government_buses_public_read" ON public.government_buses;
CREATE POLICY "government_buses_public_read" ON public.government_buses
  FOR SELECT TO anon, authenticated USING (true);

-- =========================================================
-- 4. RPC: create_admin_user (super_admin only)
-- =========================================================
CREATE OR REPLACE FUNCTION public.create_admin_user(
  p_email text, p_password text, p_name text, p_role text, p_college_id uuid DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public, auth
AS $$
DECLARE v_id uuid;
BEGIN
  IF public.app_role() <> 'super_admin' THEN RAISE EXCEPTION 'Not authorized'; END IF;
  IF p_role NOT IN ('college_admin','transport_admin','super_admin') THEN RAISE EXCEPTION 'Invalid role'; END IF;
  IF p_role = 'college_admin' AND p_college_id IS NULL THEN RAISE EXCEPTION 'College admin requires a college'; END IF;

  v_id := auth.uuid_in(auth.encode(lower(p_email)));

  INSERT INTO auth.users (
    instance_id, id, aud, role, email, encrypted_password,
    email_confirmed_at, confirmed_at, raw_app_meta_data, raw_user_meta_data,
    created_at, updated_at
  )
  SELECT '00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated',
    lower(p_email), crypt(p_password, gen_salt('bf')), now(), now(),
    jsonb_build_object('role', p_role, 'college_id', p_college_id),
    jsonb_build_object('name', p_name), now(), now()
  WHERE NOT EXISTS (SELECT 1 FROM auth.users WHERE id = v_id);

  INSERT INTO public.profiles (id, email, name, role, college_id)
  VALUES (v_id, lower(p_email), p_name, p_role, p_college_id)
  ON CONFLICT (id) DO UPDATE SET email = EXCLUDED.email, name = EXCLUDED.name,
    role = EXCLUDED.role, college_id = EXCLUDED.college_id;

  RETURN v_id;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.create_admin_user FROM anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_admin_user TO authenticated;

-- =========================================================
-- 5. RPC: delete_admin_user
-- =========================================================
CREATE OR REPLACE FUNCTION public.delete_admin_user(p_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public, auth
AS $$
BEGIN
  IF public.app_role() <> 'super_admin' THEN RAISE EXCEPTION 'Not authorized'; END IF;
  IF p_user_id = auth.uid() THEN RAISE EXCEPTION 'Cannot delete own account'; END IF;
  DELETE FROM public.profiles WHERE id = p_user_id;
  DELETE FROM auth.users WHERE id = p_user_id;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.delete_admin_user FROM anon, authenticated;
GRANT EXECUTE ON FUNCTION public.delete_admin_user TO authenticated;

-- =========================================================
-- 6. RPCs: upsert_college / delete_college
-- =========================================================
CREATE OR REPLACE FUNCTION public.upsert_college(
  p_name text, p_location text DEFAULT '', p_logo_url text DEFAULT '',
  p_website text DEFAULT '', p_id uuid DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE v_id uuid := p_id;
BEGIN
  IF public.app_role() <> 'super_admin' THEN RAISE EXCEPTION 'Not authorized'; END IF;
  IF v_id IS NULL THEN
    INSERT INTO public.colleges (name, location, logo_url, website)
    VALUES (p_name, p_location, p_logo_url, p_website) RETURNING id INTO v_id;
  ELSE
    UPDATE public.colleges SET name = p_name, location = p_location,
      logo_url = p_logo_url, website = p_website WHERE id = v_id;
  END IF;
  RETURN v_id;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.upsert_college FROM anon, authenticated;
GRANT EXECUTE ON FUNCTION public.upsert_college TO authenticated;

CREATE OR REPLACE FUNCTION public.delete_college(p_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF public.app_role() <> 'super_admin' THEN RAISE EXCEPTION 'Not authorized'; END IF;
  DELETE FROM public.colleges WHERE id = p_id;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.delete_college FROM anon, authenticated;
GRANT EXECUTE ON FUNCTION public.delete_college TO authenticated;

-- =========================================================
-- 7. RPCs: save_symposium / delete_symposium
-- =========================================================
CREATE OR REPLACE FUNCTION public.save_symposium(
  p_title text, p_college_id uuid, p_date date,
  p_description text DEFAULT '', p_poster_url text DEFAULT '', p_time text DEFAULT '',
  p_venue text DEFAULT '', p_department text DEFAULT '',
  p_registration_link text DEFAULT '', p_coordinator_name text DEFAULT '',
  p_coordinator_phone text DEFAULT '', p_id uuid DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_id uuid := p_id;
  v_role text := public.app_role();
  v_actor_college uuid;
BEGIN
  IF v_role NOT IN ('college_admin','super_admin') THEN RAISE EXCEPTION 'Not authorized'; END IF;
  IF v_role = 'college_admin' THEN
    SELECT college_id INTO v_actor_college FROM public.profiles WHERE id = auth.uid();
    IF v_actor_college IS NULL OR v_actor_college <> p_college_id THEN
      RAISE EXCEPTION 'Not authorized for this college';
    END IF;
    IF p_id IS NOT NULL AND NOT EXISTS (
      SELECT 1 FROM public.symposiums WHERE id = p_id AND college_id = v_actor_college
    ) THEN RAISE EXCEPTION 'Not authorized for this symposium'; END IF;
  END IF;

  IF p_id IS NULL THEN
    INSERT INTO public.symposiums (title, description, poster_url, date, time, venue,
      department, registration_link, coordinator_name, coordinator_phone, college_id)
    VALUES (p_title, p_description, p_poster_url, p_date, p_time, p_venue, p_department,
      p_registration_link, p_coordinator_name, p_coordinator_phone, p_college_id)
    RETURNING id INTO v_id;
  ELSE
    UPDATE public.symposiums SET title = p_title, description = p_description,
      poster_url = p_poster_url, date = p_date, time = p_time, venue = p_venue,
      department = p_department, registration_link = p_registration_link,
      coordinator_name = p_coordinator_name, coordinator_phone = p_coordinator_phone,
      college_id = p_college_id WHERE id = p_id;
  END IF;
  RETURN v_id;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.save_symposium FROM anon, authenticated;
GRANT EXECUTE ON FUNCTION public.save_symposium TO authenticated;

CREATE OR REPLACE FUNCTION public.delete_symposium(p_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_role text := public.app_role();
  v_actor_college uuid;
BEGIN
  IF v_role NOT IN ('college_admin','super_admin') THEN RAISE EXCEPTION 'Not authorized'; END IF;
  IF v_role = 'college_admin' THEN
    SELECT college_id INTO v_actor_college FROM public.profiles WHERE id = auth.uid();
    IF NOT EXISTS (SELECT 1 FROM public.symposiums WHERE id = p_id AND college_id = v_actor_college) THEN
      RAISE EXCEPTION 'Not authorized for this symposium';
    END IF;
  END IF;
  DELETE FROM public.symposiums WHERE id = p_id;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.delete_symposium FROM anon, authenticated;
GRANT EXECUTE ON FUNCTION public.delete_symposium TO authenticated;

-- =========================================================
-- 8. RPCs: save_college_bus / delete_college_bus
-- =========================================================
CREATE OR REPLACE FUNCTION public.save_college_bus(
  p_bus_no text, p_college_id uuid, p_route text DEFAULT '',
  p_stops text[] DEFAULT '{}', p_departure_time text DEFAULT '',
  p_arrival_time text DEFAULT '', p_driver_name text DEFAULT '',
  p_driver_phone text DEFAULT '', p_id uuid DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_id uuid := p_id;
  v_role text := public.app_role();
  v_actor_college uuid;
BEGIN
  IF v_role NOT IN ('college_admin','super_admin') THEN RAISE EXCEPTION 'Not authorized'; END IF;
  IF v_role = 'college_admin' THEN
    SELECT college_id INTO v_actor_college FROM public.profiles WHERE id = auth.uid();
    IF v_actor_college IS NULL OR v_actor_college <> p_college_id THEN
      RAISE EXCEPTION 'Not authorized for this college';
    END IF;
    IF p_id IS NOT NULL AND NOT EXISTS (
      SELECT 1 FROM public.college_buses WHERE id = p_id AND college_id = v_actor_college
    ) THEN RAISE EXCEPTION 'Not authorized for this bus'; END IF;
  END IF;

  IF p_id IS NULL THEN
    INSERT INTO public.college_buses (bus_no, route, stops, departure_time, arrival_time,
      driver_name, driver_phone, college_id)
    VALUES (p_bus_no, p_route, p_stops, p_departure_time, p_arrival_time,
      p_driver_name, p_driver_phone, p_college_id) RETURNING id INTO v_id;
  ELSE
    UPDATE public.college_buses SET bus_no = p_bus_no, route = p_route, stops = p_stops,
      departure_time = p_departure_time, arrival_time = p_arrival_time,
      driver_name = p_driver_name, driver_phone = p_driver_phone, college_id = p_college_id
    WHERE id = p_id;
  END IF;
  RETURN v_id;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.save_college_bus FROM anon, authenticated;
GRANT EXECUTE ON FUNCTION public.save_college_bus TO authenticated;

CREATE OR REPLACE FUNCTION public.delete_college_bus(p_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_role text := public.app_role();
  v_actor_college uuid;
BEGIN
  IF v_role NOT IN ('college_admin','super_admin') THEN RAISE EXCEPTION 'Not authorized'; END IF;
  IF v_role = 'college_admin' THEN
    SELECT college_id INTO v_actor_college FROM public.profiles WHERE id = auth.uid();
    IF NOT EXISTS (SELECT 1 FROM public.college_buses WHERE id = p_id AND college_id = v_actor_college) THEN
      RAISE EXCEPTION 'Not authorized for this bus';
    END IF;
  END IF;
  DELETE FROM public.college_buses WHERE id = p_id;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.delete_college_bus FROM anon, authenticated;
GRANT EXECUTE ON FUNCTION public.delete_college_bus TO authenticated;

-- =========================================================
-- 9. RPCs: save_government_bus / delete_government_bus
-- =========================================================
CREATE OR REPLACE FUNCTION public.save_government_bus(
  p_bus_no text, p_route text DEFAULT '', p_stops text[] DEFAULT '{}',
  p_timing text DEFAULT '', p_mapped_college_id uuid DEFAULT NULL, p_id uuid DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE v_id uuid := p_id;
BEGIN
  IF public.app_role() NOT IN ('transport_admin','super_admin') THEN RAISE EXCEPTION 'Not authorized'; END IF;
  IF p_id IS NULL THEN
    INSERT INTO public.government_buses (bus_no, route, stops, timing, mapped_college_id)
    VALUES (p_bus_no, p_route, p_stops, p_timing, p_mapped_college_id) RETURNING id INTO v_id;
  ELSE
    UPDATE public.government_buses SET bus_no = p_bus_no, route = p_route, stops = p_stops,
      timing = p_timing, mapped_college_id = p_mapped_college_id WHERE id = p_id;
  END IF;
  RETURN v_id;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.save_government_bus FROM anon, authenticated;
GRANT EXECUTE ON FUNCTION public.save_government_bus TO authenticated;

CREATE OR REPLACE FUNCTION public.delete_government_bus(p_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF public.app_role() NOT IN ('transport_admin','super_admin') THEN RAISE EXCEPTION 'Not authorized'; END IF;
  DELETE FROM public.government_buses WHERE id = p_id;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.delete_government_bus FROM anon, authenticated;
GRANT EXECUTE ON FUNCTION public.delete_government_bus TO authenticated;

-- =========================================================
-- 10. Indexes
-- =========================================================
CREATE INDEX IF NOT EXISTS idx_symposiums_college ON public.symposiums(college_id);
CREATE INDEX IF NOT EXISTS idx_symposiums_date ON public.symposiums(date);
CREATE INDEX IF NOT EXISTS idx_college_buses_college ON public.college_buses(college_id);
CREATE INDEX IF NOT EXISTS idx_gov_buses_college ON public.government_buses(mapped_college_id);
CREATE INDEX IF NOT EXISTS idx_gov_buses_busno ON public.government_buses(bus_no);
CREATE INDEX IF NOT EXISTS idx_college_buses_busno ON public.college_buses(bus_no);

-- =========================================================
-- 11. Seed data
-- =========================================================
INSERT INTO public.colleges (id, name, location, logo_url, website)
VALUES
  ('11111111-1111-1111-1111-111111111101', 'PSG College of Technology', 'Coimbatore, Tamil Nadu', '', 'https://www.psgtech.edu'),
  ('11111111-1111-1111-1111-111111111102', 'Government College of Technology', 'Coimbatore, Tamil Nadu', '', 'https://www.gct.ac.in'),
  ('11111111-1111-1111-1111-111111111103', 'KSR College of Engineering', 'Tiruchengode, Tamil Nadu', '', 'https://ksrce.edu'),
  ('11111111-1111-1111-1111-111111111104', 'Muthayammal Engineering College', 'Rasipuram, Tamil Nadu', '', 'https://muthayammal.org')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.symposiums (id, title, description, poster_url, date, time, venue, department, registration_link, coordinator_name, coordinator_phone, college_id)
VALUES
  ('22222222-2222-2222-2222-222222222201',
   'CyberFest 2026 — National Cybersecurity Symposium',
   'CyberFest 2026 brings together students, researchers, and industry experts for a day of talks, capture-the-flag challenges, and workshops on modern threat landscapes, zero-trust architecture, and secure software development. Cash prizes for the winning CTF team.',
   'https://images.pexels.com/photos/5380607/pexels-photo-5380607.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
   '2026-08-15', '09:00 AM', 'PSG Auditorium, Block C', 'Information Technology',
   'https://example.com/register/cyberfest', 'Dr. Lakshmi Narayanan', '9876543210',
   '11111111-1111-1111-1111-111111111101'),
  ('22222222-2222-2222-2222-222222222202',
   'RoboMech 2026 — Robotics & Mechatronics Expo',
   'RoboMech is the flagship robotics symposium of GCT featuring live robot combat, autonomous navigation challenges, and a paper presentation track on embedded systems and industrial automation. Open to all engineering disciplines.',
   'https://images.pexels.com/photos/9242848/pexels-photo-9242848.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
   '2026-09-05', '10:00 AM', 'GCT Seminar Hall', 'Mechanical Engineering',
   'https://example.com/register/robomech', 'Prof. Suresh Kumar', '9123456780',
   '11111111-1111-1111-1111-111111111102'),
  ('22222222-2222-2222-2222-222222222203',
   'CodeSprint Hackathon 2026',
   'A 24-hour hackathon hosted by KSR College of Engineering. Teams of up to four build solutions around the theme "Sustainable Cities". Mentors from product companies will be present throughout. Top three teams receive internship fast-track offers.',
   'https://images.pexels.com/photos/1181260/pexels-photo-1181260.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
   '2026-08-22', '08:30 AM', 'KSR Innovation Lab', 'Computer Science',
   'https://example.com/register/codesprint', 'Dr. Priya Anand', '9001122334',
   '11111111-1111-1111-1111-111111111103'),
  ('22222222-2222-2222-2222-222222222204',
   'InnovateAI 2026 — Applied AI Symposium',
   'InnovateAI explores applied artificial intelligence across healthcare, agriculture, and education. Includes a poster session, a panel on responsible AI, and a hands-on workshop on deploying ML models to the edge.',
   'https://images.pexels.com/photos/6424590/pexels-photo-6424590.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
   '2026-10-12', '09:30 AM', 'Muthayammal Convention Centre', 'Artificial Intelligence',
   'https://example.com/register/innovateai', 'Dr. Arun Velayudham', '8900567812',
   '11111111-1111-1111-1111-111111111104'),
  ('22222222-2222-2222-2222-222222222205',
   'TechSpark 2026 — Future of Computing',
   'TechSpark is PSG''s national-level technical symposium covering cloud-native architecture, quantum computing primer, and a project showcase. Industry keynote from a leading cloud provider.',
   'https://images.pexels.com/photos/29708258/pexels-photo-29708258.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
   '2026-09-20', '09:00 AM', 'PSG Tech Main Hall', 'Computer Science',
   'https://example.com/register/techspark', 'Dr. Lakshmi Narayanan', '9876543210',
   '11111111-1111-1111-1111-111111111101')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.college_buses (id, bus_no, route, stops, departure_time, arrival_time, driver_name, driver_phone, college_id)
VALUES
  ('33333333-3333-3333-3333-333333333301', 'PSG-01', 'PSG Main Gate -> Avinashi Road -> Auditorium',
   ARRAY['Avinashi Road','Hope College','Peelamedu','PSG Main Gate'], '07:30 AM', '08:45 AM',
   'Ramesh', '9876501234', '11111111-1111-1111-1111-111111111101'),
  ('33333333-3333-3333-3333-333333333302', 'PSG-02', 'Gandhipuram -> PSG Tech',
   ARRAY['Gandhipuram','Sukravar Pettai','RS Puram','PSG Tech'], '07:45 AM', '08:30 AM',
   'Senthil', '9876501235', '11111111-1111-1111-1111-111111111101'),
  ('33333333-3333-3333-3333-333333333303', 'GCT-01', 'Ukkadam -> GCT',
   ARRAY['Ukkadam','Town Hall','Race Course','GCT Main Gate'], '08:00 AM', '08:40 AM',
   'Mani', '9876502234', '11111111-1111-1111-1111-111111111102'),
  ('33333333-3333-3333-3333-333333333304', 'KSR-01', 'Tiruchengode Bus Stand -> KSR Campus',
   ARRAY['Tiruchengode Bus Stand','Mallasamudram','KSR Campus'], '07:15 AM', '08:20 AM',
   'Velu', '9876503234', '11111111-1111-1111-1111-111111111103'),
  ('33333333-3333-3333-3333-333333333305', 'MUTH-01', 'Rasipuram -> Muthayammal Campus',
   ARRAY['Rasipuram','Moolakadai','Muthayammal Campus'], '07:30 AM', '08:10 AM',
   'Dinesh', '9876504234', '11111111-1111-1111-1111-111111111104')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.government_buses (id, bus_no, route, stops, timing, mapped_college_id)
VALUES
  ('44444444-4444-4444-4444-444444444401', 'TN-23 4521', 'Gandhipuram -> Avinashi Road -> PSG Tech',
   ARRAY['Gandhipuram Bus Stand','Crosscut Road','Avinashi Road','PSG Tech'], '07:30 AM, 08:00 AM, 08:30 AM',
   '11111111-1111-1111-1111-111111111101'),
  ('44444444-4444-4444-4444-444444444402', 'TN-23 4522', 'Pollachi -> Ukkadam -> GCT',
   ARRAY['Pollachi','Kinathukadavu','Ukkadam','GCT'], '06:45 AM, 07:15 AM',
   '11111111-1111-1111-1111-111111111102'),
  ('44444444-4444-4444-4444-444444444403', 'TN-37 1180', 'Salem -> Tiruchengode -> KSR',
   ARRAY['Salem New Bus Stand','Sankagiri','Tiruchengode','KSR College'], '06:30 AM, 07:00 AM, 07:30 AM',
   '11111111-1111-1111-1111-111111111103'),
  ('44444444-4444-4444-4444-444444444404', 'TN-32 7788', 'Namakkal -> Rasipuram -> Muthayammal',
   ARRAY['Namakkal','Senthamangalam','Rasipuram','Muthayammal College'], '06:45 AM, 07:15 AM',
   '11111111-1111-1111-1111-111111111104'),
  ('44444444-4444-4444-4444-444444444405', 'TN-23 9001', 'Central -> Avinashi Road (Express)',
   ARRAY['Railway Station','Gandhipuram','Avinashi Road','Peelamedu','PSG Tech'], '07:00 AM, 08:00 AM',
   '11111111-1111-1111-1111-111111111101')
ON CONFLICT (id) DO NOTHING;

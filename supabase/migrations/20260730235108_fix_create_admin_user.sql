/*
# Fix create_admin_user for generated confirmed_at column

## Changes
- Recreate create_admin_user without inserting into the generated `confirmed_at`
  column (this Supabase version rejects non-DEFAULT values there). Only
  email_confirmed_at is set, which is correct and sufficient.
## Security
- Authorization logic unchanged: super_admin-only, role + college_id validated.
*/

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

  v_id := gen_random_uuid();

  INSERT INTO auth.users (
    instance_id, id, aud, role, email, encrypted_password,
    email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
    created_at, updated_at
  )
  SELECT '00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated',
    lower(p_email), crypt(p_password, gen_salt('bf')), now(),
    jsonb_build_object('role', p_role, 'college_id', p_college_id),
    jsonb_build_object('name', p_name), now(), now()
  WHERE NOT EXISTS (SELECT 1 FROM auth.users WHERE email = lower(p_email));

  SELECT id INTO v_id FROM auth.users WHERE email = lower(p_email);

  INSERT INTO public.profiles (id, email, name, role, college_id)
  VALUES (v_id, lower(p_email), p_name, p_role, p_college_id)
  ON CONFLICT (id) DO UPDATE SET email = EXCLUDED.email, name = EXCLUDED.name,
    role = EXCLUDED.role, college_id = EXCLUDED.college_id;

  RETURN v_id;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.create_admin_user FROM anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_admin_user TO authenticated;

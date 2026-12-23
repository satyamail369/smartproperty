-- SmartProperty: allow signed-in users to read their own profile row.
-- Existing RLS policy "profile read own" continues to restrict row visibility.
GRANT SELECT ON TABLE public.profiles TO authenticated;

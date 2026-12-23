-- SmartProperty Phase 2 migration. Run after the existing supabase/schema.sql.
-- Creates the public property photo bucket and safe per-owner upload/delete policies.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('property-images', 'property-images', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = true, file_size_limit = 5242880, allowed_mime_types = array['image/jpeg','image/png','image/webp'];

-- Owners must store photos under: <auth-user-uuid>/<property-uuid>/<filename>
drop policy if exists "Property photos are publicly readable" on storage.objects;
create policy "Property photos are publicly readable" on storage.objects for select to anon, authenticated
using (bucket_id = 'property-images');

drop policy if exists "Owners upload their own property photos" on storage.objects;
create policy "Owners upload their own property photos" on storage.objects for insert to authenticated
with check (bucket_id = 'property-images' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "Owners delete their own property photos" on storage.objects;
create policy "Owners delete their own property photos" on storage.objects for delete to authenticated
using (bucket_id = 'property-images' and (storage.foldername(name))[1] = auth.uid()::text);

-- Admin helper avoids recursive profile RLS checks in property policies.
create or replace function public.is_smartproperty_admin()
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin') $$;
revoke all on function public.is_smartproperty_admin() from public;
grant execute on function public.is_smartproperty_admin() to authenticated;

drop policy if exists "Admins can read all properties" on public.properties;
create policy "Admins can read all properties" on public.properties for select to authenticated
using (public.is_smartproperty_admin());

drop policy if exists "Admins can update listing review status" on public.properties;
create policy "Admins can update listing review status" on public.properties for update to authenticated
using (public.is_smartproperty_admin())
with check (public.is_smartproperty_admin());

drop policy if exists "Admins can read all property images" on public.property_images;
create policy "Admins can read all property images" on public.property_images for select to authenticated
using (public.is_smartproperty_admin());

-- Optional timestamp trigger for property edits.
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$ begin new.updated_at = now(); return new; end; $$;
drop trigger if exists properties_set_updated_at on public.properties;
create trigger properties_set_updated_at before update on public.properties for each row execute function public.set_updated_at();

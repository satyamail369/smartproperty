-- SmartProperty Phase 1 database foundation. Run in Supabase SQL Editor.
create extension if not exists pgcrypto;

do $$ begin create type public.profile_role as enum ('customer','owner','agent','admin'); exception when duplicate_object then null; end $$;
do $$ begin create type public.property_category as enum ('residential','commercial','agricultural'); exception when duplicate_object then null; end $$;
do $$ begin create type public.listing_status as enum ('draft','pending','active','rejected','sold','rented'); exception when duplicate_object then null; end $$;
do $$ begin create type public.listing_type as enum ('sale','rent'); exception when duplicate_object then null; end $$;

create table if not exists public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 full_name text not null default '', phone text, role public.profile_role not null default 'customer',
 avatar_url text, preferred_language text not null default 'en' check(preferred_language in ('en','te')),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

create table if not exists public.locations (
 id uuid primary key default gen_random_uuid(), state text not null, district text, city text not null,
 locality text, postal_code text, latitude double precision, longitude double precision,
 created_at timestamptz not null default now(), unique(state,city,locality,postal_code)
);

create table if not exists public.property_categories (
 id uuid primary key default gen_random_uuid(), name text not null unique, category public.property_category not null,
 is_active boolean not null default true, created_at timestamptz not null default now()
);

create table if not exists public.properties (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null references public.profiles(id) on delete restrict,
 title text not null check(char_length(title) between 8 and 160), description text,
 category public.property_category not null default 'residential', property_type text not null,
 listing_type public.listing_type not null default 'sale', price numeric(14,2) not null check(price >= 0),
 area_value numeric(14,2) not null check(area_value > 0), area_unit text not null check(area_unit in ('sqft','sqyd','acre','cent')),
 state text not null, district text, city text not null, locality text, postal_code text,
 bedrooms integer check(bedrooms is null or bedrooms >= 0), bathrooms integer check(bathrooms is null or bathrooms >= 0),
 facing text, amenities text[] not null default '{}', latitude double precision, longitude double precision,
 status public.listing_status not null default 'pending', is_verified boolean not null default false,
 is_featured boolean not null default false, views_count integer not null default 0 check(views_count >= 0),
 rejection_reason text, approved_by uuid references public.profiles(id), approved_at timestamptz,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

create table if not exists public.property_images (
 id uuid primary key default gen_random_uuid(), property_id uuid not null references public.properties(id) on delete cascade,
 storage_path text not null, alt_text text, sort_order integer not null default 0, is_cover boolean not null default false,
 created_at timestamptz not null default now(), unique(property_id,storage_path)
);

create index if not exists properties_public_search_idx on public.properties(status,listing_type,category,city,price,area_value,created_at desc);
create index if not exists properties_owner_idx on public.properties(owner_id,created_at desc);
create index if not exists properties_location_idx on public.properties(state,city,locality);
create index if not exists property_images_property_idx on public.property_images(property_id,sort_order);

-- Create profile row on registration. Role is always customer at signup; elevated roles are admin-controlled.
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$
begin
 insert into public.profiles(id,full_name,role)
 values(new.id,coalesce(new.raw_user_meta_data->>'full_name',''),'customer')
 on conflict(id) do nothing;
 return new;
end; $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.locations enable row level security;
alter table public.property_categories enable row level security;
alter table public.properties enable row level security;
alter table public.property_images enable row level security;

-- Profiles: users can read/update only their own profile. Admin policy is added in admin phase.
drop policy if exists "profile read own" on public.profiles;
create policy "profile read own" on public.profiles for select to authenticated using(auth.uid()=id);
drop policy if exists "profile update own" on public.profiles;
create policy "profile update own" on public.profiles for update to authenticated using(auth.uid()=id) with check(auth.uid()=id);
-- Prevent users from elevating their own role through the profile update endpoint.
create or replace function public.prevent_profile_role_change() returns trigger language plpgsql as $$
begin
  if new.role is distinct from old.role and coalesce(auth.role(),'') <> 'service_role' then
    raise exception 'Profile role can only be changed by an administrator';
  end if;
  return new;
end; $$;
drop trigger if exists prevent_profile_role_change_trigger on public.profiles;
create trigger prevent_profile_role_change_trigger before update on public.profiles for each row execute function public.prevent_profile_role_change();

-- Locations and categories are public read-only in the marketplace.
drop policy if exists "locations public read" on public.locations;
create policy "locations public read" on public.locations for select to anon,authenticated using(true);
drop policy if exists "categories public read" on public.property_categories;
create policy "categories public read" on public.property_categories for select to anon,authenticated using(is_active=true);

-- Anyone can read active listings. Owners can read their own listings and create/update/delete only their own.
drop policy if exists "active properties public read" on public.properties;
create policy "active properties public read" on public.properties for select to anon,authenticated using(status='active');
drop policy if exists "owner properties read" on public.properties;
create policy "owner properties read" on public.properties for select to authenticated using(owner_id=auth.uid());
drop policy if exists "owner create property" on public.properties;
create policy "owner create property" on public.properties for insert to authenticated with check(owner_id=auth.uid() and status in ('draft','pending') and is_verified=false and is_featured=false);
drop policy if exists "owner update own pending property" on public.properties;
create policy "owner update own pending property" on public.properties for update to authenticated using(owner_id=auth.uid() and status in ('draft','pending','rejected')) with check(owner_id=auth.uid() and status in ('draft','pending') and is_verified=false and is_featured=false);
drop policy if exists "owner delete own draft property" on public.properties;
create policy "owner delete own draft property" on public.properties for delete to authenticated using(owner_id=auth.uid() and status in ('draft','pending','rejected'));

-- Public may read images only for active listings; authenticated owners may manage images for their own property.
drop policy if exists "public read active property images" on public.property_images;
create policy "public read active property images" on public.property_images for select to anon,authenticated using(exists(select 1 from public.properties p where p.id=property_id and p.status='active'));
drop policy if exists "owner read own property images" on public.property_images;
create policy "owner read own property images" on public.property_images for select to authenticated using(exists(select 1 from public.properties p where p.id=property_id and p.owner_id=auth.uid()));
drop policy if exists "owner add own property images" on public.property_images;
create policy "owner add own property images" on public.property_images for insert to authenticated with check(exists(select 1 from public.properties p where p.id=property_id and p.owner_id=auth.uid() and p.status in ('draft','pending')));
drop policy if exists "owner delete own property images" on public.property_images;
create policy "owner delete own property images" on public.property_images for delete to authenticated using(exists(select 1 from public.properties p where p.id=property_id and p.owner_id=auth.uid() and p.status in ('draft','pending','rejected')));

-- Seed supported regional cities as location records. These are location choices, not fake property listings.
insert into public.locations(state,district,city) values
('Telangana','Hyderabad','Hyderabad'),('Andhra Pradesh','West Godavari','Bhimavaram'),
('Andhra Pradesh','Eluru','Eluru'),('Andhra Pradesh','NTR','Vijayawada'),
('Andhra Pradesh','Visakhapatnam','Visakhapatnam'),('Andhra Pradesh','East Godavari','Rajahmundry'),
('Andhra Pradesh','Guntur','Guntur'),('Andhra Pradesh','Kakinada','Kakinada'),
('Telangana','Warangal','Warangal') on conflict do nothing;

-- Storage: create buckets in Supabase Storage UI named `property-images` (public) and `property-documents` (private).
-- Recommended object policies for property-images: public SELECT; authenticated INSERT/DELETE restricted by a
-- server-side upload workflow or storage-path ownership convention. Do not make legal documents public.
-- Phase 4 will add signed upload URLs and per-owner storage authorization for documents and listing media.

-- SmartProperty Phase 3: buyer/seller engagement. Run after schema.sql and phase2-migration.sql.
create table if not exists public.saved_properties (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles(id) on delete cascade,
 property_id uuid not null references public.properties(id) on delete cascade, created_at timestamptz not null default now(), unique(user_id,property_id)
);
create table if not exists public.property_enquiries (
 id uuid primary key default gen_random_uuid(), property_id uuid not null references public.properties(id) on delete cascade,
 buyer_id uuid not null references public.profiles(id) on delete cascade, seller_id uuid not null references public.profiles(id) on delete cascade,
 message text not null check(char_length(message) between 10 and 3000), status text not null default 'open' check(status in ('open','responded','closed')),
 seller_response text, responded_at timestamptz, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.site_visits (
 id uuid primary key default gen_random_uuid(), enquiry_id uuid references public.property_enquiries(id) on delete set null,
 property_id uuid not null references public.properties(id) on delete cascade,
 buyer_id uuid not null references public.profiles(id) on delete cascade, seller_id uuid not null references public.profiles(id) on delete cascade,
 preferred_at timestamptz not null, message text, status text not null default 'pending' check(status in ('pending','accepted','rejected','proposed','cancelled')),
 seller_note text, proposed_at timestamptz, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists saved_properties_user_idx on public.saved_properties(user_id,created_at desc);
create index if not exists enquiries_buyer_idx on public.property_enquiries(buyer_id,created_at desc);
create index if not exists enquiries_seller_idx on public.property_enquiries(seller_id,created_at desc);
create index if not exists site_visits_buyer_idx on public.site_visits(buyer_id,preferred_at);
create index if not exists site_visits_seller_idx on public.site_visits(seller_id,preferred_at);

alter table public.saved_properties enable row level security;
alter table public.property_enquiries enable row level security;
alter table public.site_visits enable row level security;

drop policy if exists "Users manage own saved properties" on public.saved_properties;
create policy "Users manage own saved properties" on public.saved_properties for all to authenticated
 using(user_id=auth.uid()) with check(user_id=auth.uid() and exists(select 1 from public.properties p where p.id=property_id and p.status='active'));

drop policy if exists "Buyers and sellers read enquiries" on public.property_enquiries;
create policy "Buyers and sellers read enquiries" on public.property_enquiries for select to authenticated using(buyer_id=auth.uid() or seller_id=auth.uid());
drop policy if exists "Buyer creates enquiry on active property" on public.property_enquiries;
create policy "Buyer creates enquiry on active property" on public.property_enquiries for insert to authenticated
 with check(buyer_id=auth.uid() and buyer_id<>seller_id and exists(select 1 from public.properties p where p.id=property_id and p.owner_id=seller_id and p.status='active'));
drop policy if exists "Seller responds to own enquiries" on public.property_enquiries;
create policy "Seller responds to own enquiries" on public.property_enquiries for update to authenticated
 using(seller_id=auth.uid()) with check(seller_id=auth.uid() and status in ('open','responded','closed'));

drop policy if exists "Buyers and sellers read site visits" on public.site_visits;
create policy "Buyers and sellers read site visits" on public.site_visits for select to authenticated using(buyer_id=auth.uid() or seller_id=auth.uid());
drop policy if exists "Buyer requests site visit" on public.site_visits;
create policy "Buyer requests site visit" on public.site_visits for insert to authenticated
 with check(buyer_id=auth.uid() and buyer_id<>seller_id and status='pending' and preferred_at>now() and exists(select 1 from public.properties p where p.id=property_id and p.owner_id=seller_id and p.status='active'));
drop policy if exists "Buyer cancels own pending visit" on public.site_visits;
create policy "Buyer cancels own pending visit" on public.site_visits for update to authenticated
 using(buyer_id=auth.uid()) with check(buyer_id=auth.uid() and status='cancelled');
drop policy if exists "Seller manages visit requests" on public.site_visits;
create policy "Seller manages visit requests" on public.site_visits for update to authenticated
 using(seller_id=auth.uid()) with check(seller_id=auth.uid() and status in ('accepted','rejected','proposed','pending'));

-- Allow a signed-in buyer to see only basic seller contact fields through the profile policy? Keep profile RLS private.
-- Seller phone/email are deliberately not exposed in bulk; use enquiry conversation/contact workflow.

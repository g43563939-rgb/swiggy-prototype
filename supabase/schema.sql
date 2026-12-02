-- ============================================================================
--  Swiggy prototype — Supabase schema
--  Run this in Supabase Studio → SQL Editor (or `supabase db push`).
--  Safe to re-run: every object is created with IF NOT EXISTS / OR REPLACE.
-- ============================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
--  Catalogue
-- ---------------------------------------------------------------------------
create table if not exists public.restaurants (
  id            text primary key,
  name          text not null,
  cuisines      text[] not null default '{}',
  category_ids  text[] not null default '{}',
  rating        numeric(2,1) not null default 0,
  rating_count  text not null default '0',
  eta           text not null default '30 mins',
  distance      text default '',
  price_for_two integer not null default 0,
  area          text default '',
  offer         text default '',
  offer_sub     text default '',
  veg           boolean not null default false,
  promoted      boolean not null default false,
  image_path    text default '',
  emoji         text not null default '🍽️',
  is_active     boolean not null default true,
  created_at    timestamptz not null default now()
);

create table if not exists public.menu_items (
  id            text primary key,
  restaurant_id text not null references public.restaurants(id) on delete cascade,
  section       text not null,
  name          text not null,
  description   text default '',
  price         integer not null check (price >= 0),
  veg           boolean not null default true,
  rating        numeric(2,1) not null default 0,
  rating_count  text not null default '0',
  emoji         text not null default '🍽️',
  image_path    text default '',
  bestseller    boolean not null default false,
  is_available  boolean not null default true,
  sort_order    integer not null default 0,
  created_at    timestamptz not null default now()
);

create table if not exists public.instamart_items (
  id         text primary key,
  name       text not null,
  unit       text not null,
  price      integer not null check (price >= 0),
  mrp        integer not null default 0,
  category   text not null default 'staples',
  emoji      text not null default '🛒',
  image_path text default '',
  in_stock   boolean not null default true,
  sort_order integer not null default 0
);

create table if not exists public.dineout_places (
  id           text primary key,
  name         text not null,
  cuisines     text not null default '',
  area         text not null default '',
  rating       numeric(2,1) not null default 0,
  price_for_two integer not null default 0,
  offer        text default '',
  emoji        text not null default '🍽️',
  image_path   text default '',
  slots        text[] not null default '{}',
  is_active    boolean not null default true
);

create table if not exists public.coupons (
  code        text primary key,
  kind        text not null check (kind in ('percent','delivery','flat')),
  value       numeric(6,4) not null default 0,
  max_discount integer not null default 0,
  min_order   integer not null default 0,
  label       text not null default '',
  is_active   boolean not null default true,
  expires_at  timestamptz
);

-- ---------------------------------------------------------------------------
--  Accounts & addresses
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  full_name  text default '',
  phone      text default '',
  created_at timestamptz not null default now()
);

create table if not exists public.addresses (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  label      text not null default 'Home',
  full_name  text not null,
  phone      text not null,
  line1      text not null,
  line2      text default '',
  city       text not null default 'Bengaluru',
  pincode    text not null,
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
--  Orders
-- ---------------------------------------------------------------------------
create table if not exists public.orders (
  id             uuid primary key default gen_random_uuid(),
  code           text not null unique,
  user_id        uuid references auth.users(id) on delete set null,
  status         text not null default 'placed'
                 check (status in ('placed','preparing','on_the_way','delivered','cancelled')),
  payment_method text not null default 'UPI',
  subtotal       integer not null default 0,
  delivery_fee   integer not null default 0,
  platform_fee   integer not null default 0,
  gst            integer not null default 0,
  discount       integer not null default 0,
  total          integer not null default 0,
  coupon_code    text,
  address        jsonb not null default '{}'::jsonb,
  placed_at      timestamptz not null default now(),
  delivered_at   timestamptz
);

create table if not exists public.order_items (
  id         uuid primary key default gen_random_uuid(),
  order_id   uuid not null references public.orders(id) on delete cascade,
  item_id    text,
  name       text not null,
  vertical   text not null default 'food' check (vertical in ('food','instamart')),
  unit_price integer not null default 0,
  quantity   integer not null default 1 check (quantity > 0),
  line_total integer not null default 0
);

create table if not exists public.reservations (
  id            uuid primary key default gen_random_uuid(),
  place_id      text references public.dineout_places(id) on delete set null,
  user_id       uuid references auth.users(id) on delete set null,
  guest_name    text default '',
  phone         text not null,
  guests        integer not null default 2 check (guests between 1 and 30),
  slot          text not null,
  status        text not null default 'requested'
                check (status in ('requested','confirmed','seated','cancelled')),
  created_at    timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
--  Indexes
-- ---------------------------------------------------------------------------
create index if not exists menu_items_restaurant_idx on public.menu_items (restaurant_id, sort_order);
create index if not exists orders_user_idx            on public.orders (user_id, placed_at desc);
create index if not exists orders_code_idx            on public.orders (code);
create index if not exists order_items_order_idx      on public.order_items (order_id);
create index if not exists addresses_user_idx         on public.addresses (user_id);

-- ---------------------------------------------------------------------------
--  Profile bootstrap trigger
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
--  Row Level Security
-- ---------------------------------------------------------------------------
alter table public.restaurants     enable row level security;
alter table public.menu_items      enable row level security;
alter table public.instamart_items enable row level security;
alter table public.dineout_places  enable row level security;
alter table public.coupons         enable row level security;
alter table public.profiles        enable row level security;
alter table public.addresses       enable row level security;
alter table public.orders          enable row level security;
alter table public.order_items     enable row level security;
alter table public.reservations    enable row level security;

-- Catalogue: world-readable, writeable only by the service role.
drop policy if exists "catalogue read" on public.restaurants;
create policy "catalogue read" on public.restaurants for select using (is_active);

drop policy if exists "menu read" on public.menu_items;
create policy "menu read" on public.menu_items for select using (is_available);

drop policy if exists "instamart read" on public.instamart_items;
create policy "instamart read" on public.instamart_items for select using (in_stock);

drop policy if exists "dineout read" on public.dineout_places;
create policy "dineout read" on public.dineout_places for select using (is_active);

drop policy if exists "coupons read" on public.coupons;
create policy "coupons read" on public.coupons for select using (is_active);

-- Profiles: a user can read/update their own row.
drop policy if exists "profile self read" on public.profiles;
create policy "profile self read" on public.profiles for select using (auth.uid() = id);

drop policy if exists "profile self update" on public.profiles;
create policy "profile self update" on public.profiles for update using (auth.uid() = id);

-- Addresses: owner only.
drop policy if exists "address owner" on public.addresses;
create policy "address owner" on public.addresses for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Orders: guests (anon) may create an order with user_id = null.
drop policy if exists "order insert" on public.orders;
create policy "order insert" on public.orders for insert
  with check (user_id is null or auth.uid() = user_id);

drop policy if exists "order read own" on public.orders;
create policy "order read own" on public.orders for select
  using (user_id = auth.uid());

drop policy if exists "order update own" on public.orders;
create policy "order update own" on public.orders for update
  using (user_id = auth.uid());

drop policy if exists "order items insert" on public.order_items;
create policy "order items insert" on public.order_items for insert
  with check (
    exists (
      select 1 from public.orders o
      where o.id = order_id and (o.user_id is null or o.user_id = auth.uid())
    )
  );

drop policy if exists "order items read" on public.order_items;
create policy "order items read" on public.order_items for select
  using (
    exists (
      select 1 from public.orders o
      where o.id = order_id and o.user_id = auth.uid()
    )
  );

-- Reservations: anyone can request a table; the venue confirms server-side.
drop policy if exists "reservation insert" on public.reservations;
create policy "reservation insert" on public.reservations for insert
  with check (user_id is null or auth.uid() = user_id);

drop policy if exists "reservation read own" on public.reservations;
create policy "reservation read own" on public.reservations for select
  using (user_id = auth.uid());

-- ---------------------------------------------------------------------------
--  Storage: public bucket for food photography
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('swiggy-images', 'swiggy-images', true)
on conflict (id) do update set public = true;

drop policy if exists "swiggy images public read" on storage.objects;
create policy "swiggy images public read" on storage.objects for select
  using (bucket_id = 'swiggy-images');

drop policy if exists "swiggy images auth write" on storage.objects;
create policy "swiggy images auth write" on storage.objects for insert
  to authenticated with check (bucket_id = 'swiggy-images');

drop policy if exists "swiggy images auth update" on storage.objects;
create policy "swiggy images auth update" on storage.objects for update
  to authenticated using (bucket_id = 'swiggy-images');

drop policy if exists "swiggy images auth delete" on storage.objects;
create policy "swiggy images auth delete" on storage.objects for delete
  to authenticated using (bucket_id = 'swiggy-images');

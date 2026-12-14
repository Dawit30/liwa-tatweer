-- LIWA core schema: tables, enums, indexes, updated_at + profile + rating triggers.

create type public.order_status   as enum ('pending', 'confirmed', 'ready', 'completed', 'cancelled');
create type public.payment_method as enum ('cash', 'card', 'online');
create type public.payment_status as enum ('unpaid', 'paid', 'refunded');
create type public.booking_status as enum ('pending', 'confirmed', 'cancelled', 'completed');
create type public.recipient_type as enum ('visitor', 'farmer');

create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  avatar_url text,
  phone text,
  preferred_language text not null default 'en' check (preferred_language in ('en', 'ar')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.farmers (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  phone text,
  telegram_chat_id bigint unique,
  telegram_username text,
  link_token text unique,
  is_verified boolean not null default false,
  language text not null default 'ar' check (language in ('en', 'ar')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.farms (
  id uuid primary key default gen_random_uuid(),
  farmer_id uuid not null references public.farmers (id) on delete restrict,
  slug text unique,  -- stable key shared with the app's sample data and URLs
  name text not null,
  description text,
  location_text text,
  latitude double precision check (latitude between -90 and 90),
  longitude double precision check (longitude between -180 and 180),
  cover_image_url text,
  gallery text[] not null default '{}',
  phone text,
  opening_hours jsonb,
  is_active boolean not null default true,
  rating_avg numeric(3, 2) not null default 0,
  rating_count int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  name_ar text,
  icon text,
  slug text not null unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references public.farms (id) on delete cascade,
  category_id uuid references public.categories (id) on delete set null,
  slug text unique,
  name text not null,
  name_ar text,
  description text,
  price numeric(10, 2) not null check (price >= 0),
  unit text not null,
  stock_quantity numeric(10, 2) not null default 0 check (stock_quantity >= 0),
  image_url text,
  is_available boolean not null default true,
  is_organic boolean not null default false,  -- stored only; the app must never display it
  harvest_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  visitor_id uuid not null references public.profiles (id) on delete cascade,
  farm_id uuid not null references public.farms (id) on delete restrict,
  status public.order_status not null default 'pending',
  total_amount numeric(10, 2) not null default 0,
  payment_method public.payment_method not null default 'cash',
  payment_status public.payment_status not null default 'unpaid',
  pickup_time timestamptz,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete restrict,
  quantity numeric(10, 2) not null check (quantity > 0),
  unit_price numeric(10, 2) not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.visit_slots (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references public.farms (id) on delete cascade,
  start_time timestamptz not null,
  end_time timestamptz not null,
  capacity int not null check (capacity > 0),
  price_per_person numeric(10, 2) not null default 0 check (price_per_person >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_time > start_time)
);

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  visitor_id uuid not null references public.profiles (id) on delete cascade,
  slot_id uuid not null references public.visit_slots (id) on delete restrict,
  guests int not null check (guests > 0),
  status public.booking_status not null default 'pending',
  total_amount numeric(10, 2) not null default 0,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  visitor_id uuid not null references public.profiles (id) on delete cascade,
  farm_id uuid not null references public.farms (id) on delete cascade,
  rating int not null check (rating between 1 and 5),
  comment text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (visitor_id, farm_id)
);

create table public.favorites (
  visitor_id uuid not null references public.profiles (id) on delete cascade,
  farm_id uuid not null references public.farms (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (visitor_id, farm_id)
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_type public.recipient_type not null,
  recipient_id uuid not null,
  title text not null,
  body text,
  is_read boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Indexes: every FK (composite/PK/unique indexes cover their leading column) plus hot filters.
create index on public.farms (farmer_id);
create index on public.farms (is_active);
create index on public.products (farm_id, is_available);
create index on public.products (category_id);
create index on public.orders (visitor_id);
create index on public.orders (farm_id);
create index on public.order_items (order_id);
create index on public.order_items (product_id);
create index on public.visit_slots (farm_id);
create index on public.bookings (visitor_id);
create index on public.bookings (slot_id);
create index on public.reviews (farm_id);
create index on public.favorites (farm_id);
create index on public.notifications (recipient_type, recipient_id, is_read);

-- updated_at on every table.
do $$
declare t text;
begin
  foreach t in array array['profiles','farmers','farms','categories','products','orders','order_items',
                           'visit_slots','bookings','reviews','favorites','notifications'] loop
    execute format('create trigger set_updated_at before update on public.%I
                    for each row execute function public.set_updated_at()', t);
  end loop;
end $$;

-- New auth user -> profile row (email sign-up and Google both fill raw_user_meta_data).
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    new.raw_user_meta_data ->> 'avatar_url'
  );
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Keep farms.rating_avg / rating_count in sync with reviews.
create function public.refresh_farm_rating() returns trigger
language plpgsql security definer set search_path = '' as $$
declare fid uuid;
begin
  foreach fid in array array[
    case when tg_op <> 'INSERT' then old.farm_id end,
    case when tg_op <> 'DELETE' then new.farm_id end
  ] loop
    continue when fid is null;
    update public.farms f
       set rating_avg = coalesce(r.avg, 0), rating_count = r.cnt
      from (select round(avg(rating), 2) as avg, count(*)::int as cnt
              from public.reviews where farm_id = fid) r
     where f.id = fid;
  end loop;
  return null;
end $$;

create trigger refresh_farm_rating
  after insert or update of rating, farm_id or delete on public.reviews
  for each row execute function public.refresh_farm_rating();

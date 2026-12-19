-- LIWA Talent: booking requests for local translators and photographers.
-- Additive only. RLS is on with no policies, so only the server (service role)
-- reads and writes: visitors go through /api/talent/*, providers through their
-- secret inbox link.
create table if not exists public.talent_bookings (
  id            text primary key check (id ~ '^TL-[0-9]{4}-[0-9]{4}$'),
  user_id       uuid not null references auth.users (id) on delete cascade,
  provider_id   text not null,
  day           date not null,
  start_time    text not null,
  hours         int  not null check (hours between 1 and 12),
  meet_at       text not null,
  visitor_name  text not null,
  visitor_phone text not null,
  note          text not null default '',
  total         int  not null,
  status        text not null default 'pending'
                check (status in ('pending', 'accepted', 'declined', 'completed', 'cancelled')),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index if not exists talent_bookings_provider_idx on public.talent_bookings (provider_id, created_at desc);
create index if not exists talent_bookings_user_idx on public.talent_bookings (user_id);

alter table public.talent_bookings enable row level security;

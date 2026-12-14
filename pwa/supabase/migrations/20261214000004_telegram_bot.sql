-- Telegram farmer bot: per-chat conversation state + public bucket for listing photos.
-- Only the bot (service role) touches these; visitors get no grants.

create table public.telegram_sessions (
  chat_id bigint primary key,
  farmer_id uuid references public.farmers (id) on delete set null,
  language text check (language in ('en', 'ar')),
  step text not null default 'language',
  draft jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index on public.telegram_sessions (farmer_id);
alter table public.telegram_sessions enable row level security;
revoke all on public.telegram_sessions from anon, authenticated;

create trigger set_updated_at before update on public.telegram_sessions
  for each row execute function public.set_updated_at();

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 10485760, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

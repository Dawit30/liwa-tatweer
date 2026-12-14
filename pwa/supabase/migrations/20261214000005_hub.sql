-- Pickup hub: order references for the QR code, contact details for the desk,
-- hub staff accounts, and the staff actions (mark ready, collect + take payment).

-- `ref` is the visitor-facing order id (LW-…) shown in the QR code. One checkout can
-- create several orders (one per farm), so several rows share a ref.
alter table public.orders
  add column ref text,
  add column contact_name text,
  add column contact_phone text,
  add column collected_at timestamptz;
create index on public.orders (ref);
create index on public.orders (pickup_time);

-- Hub staff are added by hand (SQL editor):
--   insert into public.hub_staff (user_id) select id from auth.users where email = '…';
create table public.hub_staff (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.hub_staff enable row level security;  -- no policies: invisible to the API

create function public.is_hub_staff() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.hub_staff where user_id = (select auth.uid()))
$$;
revoke execute on function public.is_hub_staff from public, anon;
grant execute on function public.is_hub_staff to authenticated;

-- Staff read every order; all their writes go through the functions below.
create policy "hub staff: read orders" on public.orders for select to authenticated
  using ((select public.is_hub_staff()));
create policy "hub staff: read order items" on public.order_items for select to authenticated
  using ((select public.is_hub_staff()));

-- Checkout now also stores the order ref and the contact details typed at checkout.
drop function public.place_order(jsonb, public.payment_method, timestamptz, text);
create function public.place_order(
  p_items jsonb,                        -- [{ "product": "<slug>", "quantity": 2 }, ...]
  p_payment public.payment_method default 'cash',
  p_pickup timestamptz default null,
  p_notes text default null,
  p_ref text default null,
  p_name text default null,
  p_phone text default null
) returns uuid[]
language plpgsql security invoker set search_path = '' as $$
declare
  uid uuid := auth.uid();
  farm uuid;
  new_id uuid;
  ids uuid[] := '{}';
begin
  if uid is null then raise exception 'Sign in to order' using errcode = '42501'; end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Order has no items' using errcode = '22023';
  end if;
  if (select count(*) from jsonb_array_elements(p_items) i
        join public.products pr on pr.slug = i ->> 'product') <> jsonb_array_length(p_items) then
    raise exception 'Unknown product in order' using errcode = '22023';
  end if;

  for farm in
    select distinct pr.farm_id from jsonb_array_elements(p_items) i
      join public.products pr on pr.slug = i ->> 'product'
  loop
    insert into public.orders (visitor_id, farm_id, payment_method, pickup_time, notes, ref, contact_name, contact_phone)
    values (uid, farm, p_payment, p_pickup, p_notes, p_ref, p_name, p_phone)
    returning id into new_id;
    insert into public.order_items (order_id, product_id, quantity)
    select new_id, pr.id, (i ->> 'quantity')::numeric
      from jsonb_array_elements(p_items) i
      join public.products pr on pr.slug = i ->> 'product'
     where pr.farm_id = farm;
    ids := ids || new_id;
  end loop;
  return ids;
end $$;
revoke execute on function public.place_order from public, anon;
grant execute on function public.place_order to authenticated;

-- Staff: the farm's stock reached the hub, so the order is ready for pickup.
create function public.hub_mark_ready(p_order uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_hub_staff() then raise exception 'Hub staff only' using errcode = '42501'; end if;
  update public.orders set status = 'ready'
   where id = p_order and status in ('pending', 'confirmed');
  if not found then raise exception 'Only pending or confirmed orders can be marked ready' using errcode = '22023'; end if;
end $$;

-- Staff: hand over every order behind a QR ref in one step, taking payment for the
-- ones not paid online. Refuses a ref that was already collected (double collection).
create function public.hub_collect(p_ref text, p_method public.payment_method) returns int
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  if not public.is_hub_staff() then raise exception 'Hub staff only' using errcode = '42501'; end if;
  if p_method = 'online' then raise exception 'Choose card or cash' using errcode = '22023'; end if;
  perform 1 from public.orders where ref = p_ref for update;  -- serialises two desks scanning one code
  if exists (select 1 from public.orders where ref = p_ref and status = 'completed') then
    raise exception 'Already collected' using errcode = 'P0001';
  end if;
  update public.orders
     set status = 'completed',
         collected_at = now(),
         payment_status = 'paid',
         payment_method = case when payment_method = 'online' then 'online'::public.payment_method else p_method end
   where ref = p_ref and status <> 'cancelled';
  get diagnostics n = row_count;
  if n = 0 then raise exception 'No open order with this code' using errcode = 'P0002'; end if;
  return n;
end $$;

revoke execute on function public.hub_mark_ready, public.hub_collect from public, anon;
grant execute on function public.hub_mark_ready, public.hub_collect to authenticated;

-- Row Level Security + least-privilege grants.
-- Visitors (authenticated) touch only their own rows; the Telegram bot backend uses the
-- service role, which bypasses RLS, for every catalogue / farmer / status write.

do $$
declare t text;
begin
  foreach t in array array['profiles','farmers','farms','categories','products','orders','order_items',
                           'visit_slots','bookings','reviews','favorites','notifications'] loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- Start from nothing, then grant exactly what the policies allow. Column lists on UPDATE
-- stop visitors from changing totals, prices, payment state or ownership.
revoke all on all tables in schema public from anon, authenticated;

grant select on public.farms, public.products, public.categories, public.visit_slots, public.reviews
  to anon, authenticated;
grant select, update (full_name, avatar_url, phone, preferred_language) on public.profiles to authenticated;
grant select, insert, update (status) on public.orders to authenticated;
grant select, insert, update (quantity) on public.order_items to authenticated;
grant select, insert, update (status) on public.bookings to authenticated;
grant insert, update (rating, comment), delete on public.reviews to authenticated;
grant select, insert, delete on public.favorites to authenticated;
grant select, update (is_read) on public.notifications to authenticated;
-- farmers: no grants at all (phone numbers, Telegram ids, link tokens stay server-side).

-- Public catalogue
create policy "catalogue is public" on public.farms       for select to anon, authenticated using (true);
create policy "catalogue is public" on public.products    for select to anon, authenticated using (true);
create policy "catalogue is public" on public.categories  for select to anon, authenticated using (true);
create policy "catalogue is public" on public.visit_slots for select to anon, authenticated using (true);

-- profiles
create policy "own profile: read"   on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy "own profile: update" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- orders: create as pending/unpaid, read own, and the only allowed change is pending -> cancelled.
create policy "own orders: read" on public.orders for select to authenticated using (visitor_id = (select auth.uid()));
create policy "own orders: create" on public.orders for insert to authenticated
  with check (visitor_id = (select auth.uid()) and status = 'pending' and payment_status = 'unpaid');
create policy "own orders: cancel while pending" on public.orders for update to authenticated
  using (visitor_id = (select auth.uid()) and status = 'pending')
  with check (visitor_id = (select auth.uid()) and status = 'cancelled');

-- order_items: through the parent order; editable only while it is pending.
create policy "own order items: read" on public.order_items for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id and o.visitor_id = (select auth.uid())));
create policy "own order items: add while pending" on public.order_items for insert to authenticated
  with check (exists (select 1 from public.orders o
                      where o.id = order_id and o.visitor_id = (select auth.uid()) and o.status = 'pending'));
create policy "own order items: change qty while pending" on public.order_items for update to authenticated
  using (exists (select 1 from public.orders o
                 where o.id = order_id and o.visitor_id = (select auth.uid()) and o.status = 'pending'))
  with check (exists (select 1 from public.orders o
                      where o.id = order_id and o.visitor_id = (select auth.uid()) and o.status = 'pending'));

-- bookings: same shape as orders.
create policy "own bookings: read" on public.bookings for select to authenticated using (visitor_id = (select auth.uid()));
create policy "own bookings: create" on public.bookings for insert to authenticated
  with check (visitor_id = (select auth.uid()) and status = 'pending');
create policy "own bookings: cancel while pending" on public.bookings for update to authenticated
  using (visitor_id = (select auth.uid()) and status = 'pending')
  with check (visitor_id = (select auth.uid()) and status = 'cancelled');

-- reviews: public to read, own row to write.
create policy "reviews are public" on public.reviews for select to anon, authenticated using (true);
create policy "own review: create" on public.reviews for insert to authenticated with check (visitor_id = (select auth.uid()));
create policy "own review: update" on public.reviews for update to authenticated
  using (visitor_id = (select auth.uid())) with check (visitor_id = (select auth.uid()));
create policy "own review: delete" on public.reviews for delete to authenticated using (visitor_id = (select auth.uid()));

-- favorites
create policy "own favorites: read"   on public.favorites for select to authenticated using (visitor_id = (select auth.uid()));
create policy "own favorites: add"    on public.favorites for insert to authenticated with check (visitor_id = (select auth.uid()));
create policy "own favorites: remove" on public.favorites for delete to authenticated using (visitor_id = (select auth.uid()));

-- notifications: a visitor reads and marks read their own; farmer notifications are bot-only.
create policy "own notifications: read" on public.notifications for select to authenticated
  using (recipient_type = 'visitor' and recipient_id = (select auth.uid()));
create policy "own notifications: mark read" on public.notifications for update to authenticated
  using (recipient_type = 'visitor' and recipient_id = (select auth.uid()))
  with check (recipient_type = 'visitor' and recipient_id = (select auth.uid()));

-- ---------- integrity triggers: the server, not the client, decides money ----------

-- Orders start at 0; totals come from their items.
create function public.order_defaults() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.total_amount := 0;
  return new;
end $$;
create trigger order_defaults before insert on public.orders
  for each row execute function public.order_defaults();

-- Item price comes from the product; product must be on sale at the order's farm.
create function public.order_item_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
declare p record;
begin
  select pr.price, pr.is_available, pr.farm_id = o.farm_id as same_farm
    into p
    from public.products pr, public.orders o
   where pr.id = new.product_id and o.id = new.order_id;
  if not found then raise exception 'Unknown order or product'; end if;
  if not p.same_farm then raise exception 'Product belongs to another farm'; end if;
  if not p.is_available then raise exception 'Product is not available'; end if;
  new.unit_price := p.price;
  return new;
end $$;
create trigger order_item_guard before insert or update of product_id, quantity on public.order_items
  for each row execute function public.order_item_guard();

create function public.refresh_order_total() returns trigger
language plpgsql security definer set search_path = '' as $$
declare oid uuid := coalesce(new.order_id, old.order_id);
begin
  update public.orders
     set total_amount = coalesce((select sum(quantity * unit_price) from public.order_items where order_id = oid), 0)
   where id = oid;
  return null;
end $$;
create trigger refresh_order_total after insert or update or delete on public.order_items
  for each row execute function public.refresh_order_total();

-- Bookings: priced from the slot, slot must be active, upcoming and have room.
create function public.booking_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
declare s record; taken int;
begin
  select * into s from public.visit_slots where id = new.slot_id for update;  -- serialises concurrent bookings
  if not found or not s.is_active or s.start_time < now() then raise exception 'Slot is not bookable'; end if;
  select coalesce(sum(guests), 0) into taken
    from public.bookings where slot_id = new.slot_id and status <> 'cancelled';
  if taken + new.guests > s.capacity then raise exception 'Not enough places left'; end if;
  new.total_amount := new.guests * s.price_per_person;
  return new;
end $$;
create trigger booking_guard before insert on public.bookings
  for each row execute function public.booking_guard();

-- Trigger functions are never meant to be called through the API.
revoke execute on function public.handle_new_user, public.refresh_farm_rating, public.order_item_guard,
  public.refresh_order_total, public.booking_guard, public.order_defaults, public.set_updated_at
  from public, anon, authenticated;

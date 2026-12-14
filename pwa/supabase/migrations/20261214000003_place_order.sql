-- Checkout in one transaction: one order per farm, items priced by the triggers.
-- SECURITY INVOKER, so every insert still passes the caller's RLS policies.
create function public.place_order(
  p_items jsonb,                        -- [{ "product": "<slug>", "quantity": 2 }, ...]
  p_payment public.payment_method default 'cash',
  p_pickup timestamptz default null,
  p_notes text default null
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
    insert into public.orders (visitor_id, farm_id, payment_method, pickup_time, notes)
    values (uid, farm, p_payment, p_pickup, p_notes)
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

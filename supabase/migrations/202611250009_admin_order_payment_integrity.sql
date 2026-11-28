-- Enforce the Admin actor and payment/refund invariants inside the privileged RPCs.
-- This migration only replaces functions; it does not modify or delete order data.

create or replace function public.admin_transition_order_status(
  p_order_id uuid,
  p_next_status public.order_status,
  p_actor_id uuid
)
returns table (previous_status public.order_status, new_status public.order_status, changed boolean)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_current public.order_status;
  v_payment_status public.payment_status;
  v_item record;
begin
  if p_actor_id is null or not exists (
    select 1 from public.user_profiles profile
    where profile.id = p_actor_id and profile.role = 'ADMIN' and profile.is_active
  ) then
    raise exception 'ADMIN_ACTOR_REQUIRED' using errcode = '22023';
  end if;

  select o.status, o.payment_status into v_current, v_payment_status
  from public.orders o where o.id = p_order_id for update;
  if not found then raise exception 'ORDER_NOT_FOUND' using errcode = 'P0002'; end if;

  if v_current = p_next_status then
    return query select v_current, v_current, false;
    return;
  end if;

  if not (
    (v_current = 'PENDING' and p_next_status in ('CONFIRMED', 'CANCELLED')) or
    (v_current = 'CONFIRMED' and p_next_status in ('PREPARING', 'CANCELLED')) or
    (v_current = 'PREPARING' and p_next_status in ('SHIPPING', 'CANCELLED')) or
    (v_current = 'SHIPPING' and p_next_status = 'COMPLETED')
  ) then
    raise exception 'INVALID_ORDER_STATUS_TRANSITION' using errcode = '22023';
  end if;

  if p_next_status = 'CANCELLED' and v_payment_status = 'PAID' then
    raise exception 'PAYMENT_REFUND_REQUIRED' using errcode = '22023';
  end if;

  perform pg_catalog.set_config('app.order_actor_id', p_actor_id::text, true);
  if p_next_status = 'CANCELLED' then
    for v_item in
      select oi.product_id, sum(oi.quantity)::bigint as quantity
      from public.order_items oi
      where oi.order_id = p_order_id
      group by oi.product_id
    loop
      if v_item.product_id is null then
        raise exception 'ORDER_PRODUCT_MISSING_CANNOT_RESTOCK' using errcode = '22023';
      end if;
      update public.products p
      set stock = p.stock + v_item.quantity::integer
      where p.id = v_item.product_id
        and v_item.quantity <= 2147483647
        and p.stock <= 2147483647 - v_item.quantity;
      if not found then
        raise exception 'RESTOCK_FAILED_OR_OVERFLOW' using errcode = '22023';
      end if;
    end loop;
  end if;

  update public.orders o set status = p_next_status where o.id = p_order_id;
  return query select v_current, p_next_status, true;
end;
$$;

create or replace function public.admin_transition_payment_status(
  p_order_id uuid,
  p_next_status public.payment_status,
  p_actor_id uuid
)
returns table (previous_status public.payment_status, new_status public.payment_status, changed boolean)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_current public.payment_status;
  v_order_status public.order_status;
begin
  if p_actor_id is null or not exists (
    select 1 from public.user_profiles profile
    where profile.id = p_actor_id and profile.role = 'ADMIN' and profile.is_active
  ) then
    raise exception 'ADMIN_ACTOR_REQUIRED' using errcode = '22023';
  end if;

  select o.payment_status, o.status into v_current, v_order_status
  from public.orders o where o.id = p_order_id for update;
  if not found then raise exception 'ORDER_NOT_FOUND' using errcode = 'P0002'; end if;

  if v_current = p_next_status then
    return query select v_current, v_current, false;
    return;
  end if;

  if not ((v_current = 'UNPAID' and p_next_status = 'PAID') or (v_current = 'PAID' and p_next_status = 'REFUNDED')) then
    raise exception 'INVALID_PAYMENT_STATUS_TRANSITION' using errcode = '22023';
  end if;
  if v_order_status = 'CANCELLED' and p_next_status = 'PAID' then
    raise exception 'CANCELLED_ORDER_CANNOT_BE_PAID' using errcode = '22023';
  end if;

  perform pg_catalog.set_config('app.order_actor_id', p_actor_id::text, true);
  update public.orders o set payment_status = p_next_status where o.id = p_order_id;
  return query select v_current, p_next_status, true;
end;
$$;

revoke all on function public.admin_transition_order_status(uuid, public.order_status, uuid) from public, anon, authenticated;
revoke all on function public.admin_transition_payment_status(uuid, public.payment_status, uuid) from public, anon, authenticated;
grant execute on function public.admin_transition_order_status(uuid, public.order_status, uuid) to service_role;
grant execute on function public.admin_transition_payment_status(uuid, public.payment_status, uuid) to service_role;
--đã chạy
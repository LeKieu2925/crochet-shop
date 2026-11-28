grant select (id, order_id, event_type, previous_status, new_status, note, created_at)
  on public.order_status_history to authenticated;

create policy order_history_read_own on public.order_status_history
for select to authenticated
using (exists (
  select 1 from public.orders o
  where o.id = order_id and o.user_id = (select auth.uid())
));

create function public.transition_order_status(
  p_order_id uuid,
  p_next_status public.order_status,
  p_actor_id uuid,
  p_as_admin boolean,
  p_reason text
)
returns table (previous_status public.order_status, new_status public.order_status, changed boolean)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order public.orders%rowtype;
  v_item record;
begin
  if not exists (
    select 1 from public.user_profiles profile
    where profile.id = p_actor_id and profile.is_active
      and (not p_as_admin or profile.role = 'ADMIN')
  ) then
    raise exception 'ORDER_ACTOR_REQUIRED' using errcode = '22023';
  end if;

  select o.* into v_order
  from public.orders o
  where o.id = p_order_id and (p_as_admin or o.user_id = p_actor_id)
  for update;
  if not found then raise exception 'ORDER_NOT_FOUND' using errcode = 'P0002'; end if;

  if not p_as_admin and (p_next_status is null or p_next_status not in ('CANCELLED', 'COMPLETED', 'RETURN_REQUESTED')) then
    raise exception 'INVALID_ORDER_STATUS_TRANSITION' using errcode = '22023';
  end if;
  if v_order.status = p_next_status then
    return query select v_order.status, v_order.status, false;
    return;
  end if;

  if p_next_status is null or not (
    (v_order.status = 'PENDING' and p_next_status = 'CANCELLED' and (p_as_admin or v_order.payment_status = 'UNPAID')) or
    (v_order.status = 'SHIPPING' and p_next_status = 'COMPLETED') or
    (v_order.status = 'COMPLETED' and p_next_status = 'RETURN_REQUESTED') or
    (p_as_admin and (
      (v_order.status = 'PENDING' and p_next_status = 'CONFIRMED') or
      (v_order.status = 'CONFIRMED' and p_next_status in ('PREPARING', 'CANCELLED')) or
      (v_order.status = 'PREPARING' and p_next_status in ('SHIPPING', 'CANCELLED')) or
      (v_order.status = 'RETURN_REQUESTED' and p_next_status in ('RETURNED', 'RETURN_REJECTED'))
    ))
  ) then
    raise exception 'INVALID_ORDER_STATUS_TRANSITION' using errcode = '22023';
  end if;

  if p_next_status in ('CANCELLED', 'RETURNED') and v_order.payment_status = 'PAID' then
    raise exception 'PAYMENT_REFUND_REQUIRED' using errcode = '22023';
  end if;
  if not p_as_admin and p_next_status = 'RETURN_REQUESTED'
    and (p_reason is null or pg_catalog.char_length(pg_catalog.btrim(p_reason)) not between 1 and 500) then
    raise exception 'RETURN_REASON_REQUIRED' using errcode = '22023';
  end if;

  if p_next_status = 'CANCELLED' then
    for v_item in
      select oi.product_id, sum(oi.quantity)::bigint as quantity
      from public.order_items oi
      where oi.order_id = p_order_id
      group by oi.product_id
      order by oi.product_id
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

  perform pg_catalog.set_config('app.order_actor_id', p_actor_id::text, true);
  perform pg_catalog.set_config('app.order_reason',
    case when not p_as_admin and p_next_status = 'RETURN_REQUESTED' then pg_catalog.btrim(p_reason) else '' end, true);
  update public.orders o set status = p_next_status where o.id = p_order_id;
  return query select v_order.status, p_next_status, true;
end;
$$;

revoke all on function public.transition_order_status(uuid, public.order_status, uuid, boolean, text)
  from public, anon, authenticated, service_role;

create or replace function public.admin_transition_order_status(
  p_order_id uuid, p_next_status public.order_status, p_actor_id uuid
)
returns table (previous_status public.order_status, new_status public.order_status, changed boolean)
language sql
security definer
set search_path = ''
as $$
  select * from public.transition_order_status(p_order_id, p_next_status, p_actor_id, true, null);
$$;

create function public.customer_transition_order_status(
  p_order_id uuid, p_next_status public.order_status, p_actor_id uuid, p_reason text
)
returns table (previous_status public.order_status, new_status public.order_status, changed boolean)
language sql
security definer
set search_path = ''
as $$
  select * from public.transition_order_status(p_order_id, p_next_status, p_actor_id, false, p_reason);
$$;

revoke all on function public.customer_transition_order_status(uuid, public.order_status, uuid, text)
  from public, anon, authenticated;
grant execute on function public.customer_transition_order_status(uuid, public.order_status, uuid, text)
  to service_role;

create or replace function public.capture_order_status_history()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor_id uuid;
begin
  if tg_op = 'INSERT' then
    insert into public.order_status_history (order_id, event_type, previous_status, new_status, changed_by, note)
    values (new.id, 'ORDER', null, new.status::text, new.user_id, 'Tạo đơn hàng');
    insert into public.order_status_history (order_id, event_type, previous_status, new_status, changed_by, note)
    values (new.id, 'PAYMENT', null, new.payment_status::text, new.user_id, 'Khởi tạo trạng thái thanh toán');
    return new;
  end if;

  begin
    v_actor_id := nullif(pg_catalog.current_setting('app.order_actor_id', true), '')::uuid;
  exception when invalid_text_representation then
    v_actor_id := null;
  end;

  if old.status is distinct from new.status then
    insert into public.order_status_history (order_id, event_type, previous_status, new_status, changed_by, note)
    values (new.id, 'ORDER', old.status::text, new.status::text, v_actor_id,
      case when new.status = 'RETURN_REQUESTED' then nullif(pg_catalog.current_setting('app.order_reason', true), '') end);
  end if;
  if old.payment_status is distinct from new.payment_status then
    insert into public.order_status_history (order_id, event_type, previous_status, new_status, changed_by)
    values (new.id, 'PAYMENT', old.payment_status::text, new.payment_status::text, v_actor_id);
  end if;
  return new;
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
  if v_order_status in ('CANCELLED', 'RETURNED') and p_next_status = 'PAID' then
    raise exception 'CLOSED_ORDER_CANNOT_BE_PAID' using errcode = '22023';
  end if;

  perform pg_catalog.set_config('app.order_actor_id', p_actor_id::text, true);
  update public.orders o set payment_status = p_next_status where o.id = p_order_id;
  return query select v_current, p_next_status, true;
end;
$$;

-- Keep delivered orders in analytics until a return is completed.
create or replace function public.admin_dashboard_analytics(
  p_actor_id uuid,
  p_start_at timestamptz,
  p_end_at timestamptz,
  p_previous_start_at timestamptz,
  p_previous_end_at timestamptz,
  p_bucket text,
  p_top_n integer default 5
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_result jsonb;
begin
  if not exists (
    select 1 from public.user_profiles u
    where u.id = p_actor_id and u.role = 'ADMIN' and u.is_active
  ) then raise exception 'ADMIN_ACTOR_REQUIRED' using errcode = '22023'; end if;

  if p_start_at is null or p_end_at <= p_start_at
    or p_previous_start_at is null or p_previous_end_at <> p_start_at
    or p_previous_end_at <= p_previous_start_at
    or p_bucket not in ('day', 'month') or p_top_n not in (5, 10) then
    raise exception 'INVALID_DASHBOARD_RANGE' using errcode = '22023';
  end if;

  with current_orders as materialized (
    select o.id, o.user_id, o.order_code, o.recipient_name, o.status::text as status,
      o.payment_method::text as payment_method, o.payment_status::text as payment_status,
      o.subtotal, o.discount_amount, o.shipping_fee, o.total_amount, o.created_at
    from public.orders o where o.created_at >= p_start_at and o.created_at < p_end_at
  ), recognized_orders as materialized (
    select o.* from current_orders o where o.status in ('COMPLETED', 'RETURN_REQUESTED', 'RETURN_REJECTED') and o.payment_status = 'PAID'
  ), previous_revenue as (
    select coalesce(sum(o.total_amount), 0) as amount
    from public.orders o
    where o.created_at >= p_previous_start_at and o.created_at < p_previous_end_at
      and o.status in ('COMPLETED', 'RETURN_REQUESTED', 'RETURN_REJECTED') and o.payment_status = 'PAID'
  ), current_revenue as (
    select coalesce(sum(o.total_amount), 0) as amount, count(*)::integer as paid_orders
    from recognized_orders o
  ), item_sales as materialized (
    select oi.product_id, oi.product_name_snapshot as product_name,
      sum(oi.quantity)::bigint as units,
      sum(case when o.subtotal > 0 then oi.subtotal * (o.subtotal - o.discount_amount) / o.subtotal else 0 end)::numeric(14,2) as net_product_revenue
    from recognized_orders o join public.order_items oi on oi.order_id = o.id
    group by oi.product_id, oi.product_name_snapshot
  ), category_sales as (
    select c.id, c.name, sum(s.units)::bigint as units,
      sum(s.net_product_revenue)::numeric(14,2) as revenue
    from item_sales s join public.products p on p.id = s.product_id
      join public.categories c on c.id = p.category_id
    group by c.id, c.name
  ), product_totals as (
    select p.id, p.name, p.stock, p.is_active,
      coalesce(sum(s.units), 0)::bigint as units,
      coalesce(sum(s.net_product_revenue), 0)::numeric(14,2) as revenue
    from public.products p left join item_sales s on s.product_id = p.id
    group by p.id, p.name, p.stock, p.is_active
  ), trend_buckets as (
    select date_trunc(p_bucket, o.created_at at time zone 'Asia/Ho_Chi_Minh') as bucket,
      count(*)::integer as order_count,
      coalesce(sum(o.total_amount) filter (where o.status in ('COMPLETED', 'RETURN_REQUESTED', 'RETURN_REJECTED') and o.payment_status = 'PAID'), 0)::numeric(14,2) as revenue
    from current_orders o
    group by 1
  ), bucket_series as (
    select generate_series(
      date_trunc(p_bucket, p_start_at at time zone 'Asia/Ho_Chi_Minh'),
      date_trunc(p_bucket, (p_end_at - interval '1 microsecond') at time zone 'Asia/Ho_Chi_Minh'),
      case when p_bucket = 'month' then interval '1 month' else interval '1 day' end
    ) as bucket
  ), trend as (
    select case when p_bucket = 'month' then to_char(b.bucket, 'YYYY-MM') else to_char(b.bucket, 'YYYY-MM-DD') end as label,
      coalesce(t.revenue, 0)::numeric(14,2) as revenue,
      coalesce(t.order_count, 0)::integer as order_count
    from bucket_series b left join trend_buckets t on t.bucket = b.bucket
    order by b.bucket
  )
  select jsonb_build_object(
    'summary', jsonb_build_object(
      'revenue', r.amount,
      'orderCount', (select count(*)::integer from current_orders),
      'unitsSold', coalesce((select sum(oi.quantity)::bigint from recognized_orders o join public.order_items oi on oi.order_id = o.id), 0),
      'customerCount', (select count(*)::integer from public.user_profiles u where u.role = 'USER'),
      'averageOrderValue', case when r.paid_orders > 0 then round(r.amount / r.paid_orders, 2) else 0 end,
      'pendingCount', (select count(*)::integer from current_orders o where o.status in ('PENDING', 'CONFIRMED', 'PREPARING')),
      'completedCount', (select count(*)::integer from current_orders o where o.status in ('COMPLETED', 'RETURN_REQUESTED', 'RETURN_REJECTED')),
      'cancelledCount', (select count(*)::integer from current_orders o where o.status = 'CANCELLED'),
      'newCustomerCount', (select count(*)::integer from public.user_profiles u where u.role = 'USER' and u.created_at >= p_start_at and u.created_at < p_end_at),
      'buyingCustomerCount', (select count(distinct o.user_id)::integer from recognized_orders o where o.user_id is not null),
      'previousRevenue', prev.amount,
      'revenueChangePercent', case when prev.amount > 0 then round((r.amount - prev.amount) / prev.amount * 100, 2) else null end,
      'previousOrderCount', (select count(*)::integer from public.orders o where o.created_at >= p_previous_start_at and o.created_at < p_previous_end_at),
      'orderChangePercent', case when (select count(*) from public.orders o where o.created_at >= p_previous_start_at and o.created_at < p_previous_end_at) > 0
        then round(((select count(*)::numeric from current_orders) - (select count(*)::numeric from public.orders o where o.created_at >= p_previous_start_at and o.created_at < p_previous_end_at))
          / (select count(*)::numeric from public.orders o where o.created_at >= p_previous_start_at and o.created_at < p_previous_end_at) * 100, 2)
        else null end
    ),
    'trend', coalesce((select jsonb_agg(to_jsonb(t)) from trend t), '[]'::jsonb),
    'statuses', coalesce((select jsonb_agg(jsonb_build_object('status', s.status, 'count', s.count) order by s.status)
      from (select o.status, count(*)::integer as count from current_orders o group by o.status) s), '[]'::jsonb),
    'payments', coalesce((select jsonb_agg(jsonb_build_object('method', p.method, 'count', p.count) order by p.method)
      from (select o.payment_method as method, count(*)::integer as count from current_orders o group by o.payment_method) p), '[]'::jsonb),
    'categories', coalesce((select jsonb_agg(to_jsonb(c)) from (select id, name, units, revenue from category_sales order by revenue desc, name limit 10) c), '[]'::jsonb),
    'topProducts', coalesce((select jsonb_agg(to_jsonb(p)) from (select id, name, units, revenue from product_totals where units > 0 order by units desc, revenue desc, name limit p_top_n) p), '[]'::jsonb),
    'highestRevenueProduct', (select to_jsonb(p) from (select id, name, units, revenue from product_totals where units > 0 order by revenue desc, units desc, name limit 1) p),
    'slowProducts', coalesce((select jsonb_agg(to_jsonb(p)) from (select id, name, units, revenue from product_totals where is_active and units <= 2 order by units, name limit 10) p), '[]'::jsonb),
    'lowStockProducts', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'stock', p.stock) order by p.stock, p.name)
      from (select id, name, stock from public.products where is_active and stock between 1 and 5 order by stock, name limit 10) p), '[]'::jsonb),
    'outOfStockProducts', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'stock', p.stock) order by p.name)
      from (select id, name, stock from public.products where is_active and stock = 0 order by name limit 10) p), '[]'::jsonb),
    'topCustomers', coalesce((select jsonb_agg(to_jsonb(c)) from (
      select u.id, u.full_name as name, count(*)::integer as order_count, sum(o.total_amount)::numeric(14,2) as spend
      from recognized_orders o join public.user_profiles u on u.id = o.user_id
      group by u.id, u.full_name order by spend desc, order_count desc, u.full_name limit 10
    ) c), '[]'::jsonb),
    'recentOrders', coalesce((select jsonb_agg(to_jsonb(o)) from (
      select id, order_code, recipient_name, status, payment_method, payment_status, total_amount, created_at
      from current_orders order by created_at desc, id desc limit 10
    ) o), '[]'::jsonb)
  ) into v_result
  from current_revenue r cross join previous_revenue prev;

  return v_result;
end;
$$;

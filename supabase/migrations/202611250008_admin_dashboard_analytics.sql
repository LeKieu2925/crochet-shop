-- Dashboard analytics: aggregate from existing commerce tables without copying data.
create index if not exists orders_dashboard_period_idx
  on public.orders (created_at desc, status, payment_status);
create index if not exists order_items_order_id_idx
  on public.order_items (order_id);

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
    select o.* from current_orders o where o.status = 'COMPLETED' and o.payment_status = 'PAID'
  ), previous_revenue as (
    select coalesce(sum(o.total_amount), 0) as amount
    from public.orders o
    where o.created_at >= p_previous_start_at and o.created_at < p_previous_end_at
      and o.status = 'COMPLETED' and o.payment_status = 'PAID'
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
      coalesce(sum(o.total_amount) filter (where o.status = 'COMPLETED' and o.payment_status = 'PAID'), 0)::numeric(14,2) as revenue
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
      'completedCount', (select count(*)::integer from current_orders o where o.status = 'COMPLETED'),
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

revoke all on function public.admin_dashboard_analytics(uuid, timestamptz, timestamptz, timestamptz, timestamptz, text, integer) from public, anon, authenticated;
grant execute on function public.admin_dashboard_analytics(uuid, timestamptz, timestamptz, timestamptz, timestamptz, text, integer) to service_role;

-- Refresh PostgREST's function metadata after this migration is applied.
notify pgrst, 'reload schema';
--đã chạy
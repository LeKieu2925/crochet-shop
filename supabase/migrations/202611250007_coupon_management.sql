-- Reuse promotions as the existing coupon master: orders already reference it.
alter table public.promotions
  add column per_customer_limit integer check (per_customer_limit is null or per_customer_limit > 0),
  add column application_scope text not null default 'ALL'
    check (application_scope in ('ALL', 'CATEGORIES', 'PRODUCTS'));

create table public.promotion_categories (
  promotion_id uuid not null references public.promotions (id) on delete cascade,
  category_id uuid not null references public.categories (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (promotion_id, category_id)
);

create table public.promotion_products (
  promotion_id uuid not null references public.promotions (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (promotion_id, product_id)
);

-- Immutable redemption snapshot; promotion and user may later be removed while order history remains.
create table public.coupon_usages (
  id uuid primary key default gen_random_uuid(),
  promotion_id uuid references public.promotions (id) on delete set null,
  order_id uuid not null unique references public.orders (id) on delete cascade,
  user_id uuid references public.user_profiles (id) on delete set null,
  code_snapshot varchar(40) not null,
  discount_amount numeric(12, 2) not null check (discount_amount >= 0),
  created_at timestamptz not null default now()
);

create index promotion_categories_category_idx on public.promotion_categories (category_id, promotion_id);
create index promotion_products_product_idx on public.promotion_products (product_id, promotion_id);
create index coupon_usages_promotion_user_idx on public.coupon_usages (promotion_id, user_id, created_at desc);
create index coupon_usages_created_idx on public.coupon_usages (created_at desc, id desc);

-- Preserve earlier redemptions already recorded on orders before per-customer limits were added.
insert into public.coupon_usages (promotion_id, order_id, user_id, code_snapshot, discount_amount, created_at)
select o.promotion_id, o.id, o.user_id, coalesce(o.promotion_code_snapshot, p.code), o.discount_amount, o.created_at
from public.orders o join public.promotions p on p.id = o.promotion_id
on conflict (order_id) do nothing;

update public.promotions p set usage_count = greatest(p.usage_count, usage_totals.total)
from (
  select promotion_id, count(*)::integer as total from public.coupon_usages
  where promotion_id is not null group by promotion_id
) usage_totals
where p.id = usage_totals.promotion_id;

alter table public.promotion_categories enable row level security;
alter table public.promotion_products enable row level security;
alter table public.coupon_usages enable row level security;
revoke all on table public.promotion_categories, public.promotion_products, public.coupon_usages from anon, authenticated;
grant all privileges on table public.promotion_categories, public.promotion_products, public.coupon_usages to service_role;

create function public.admin_save_coupon(
  p_coupon_id uuid,
  p_actor_id uuid,
  p_code text,
  p_name text,
  p_description text,
  p_discount_type public.discount_type,
  p_discount_value numeric,
  p_minimum_order_amount numeric,
  p_maximum_discount_amount numeric,
  p_usage_limit integer,
  p_per_customer_limit integer,
  p_application_scope text,
  p_starts_at timestamptz,
  p_ends_at timestamptz,
  p_is_active boolean,
  p_category_ids uuid[],
  p_product_ids uuid[]
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_coupon_id uuid;
  v_usage_count integer := 0;
  v_categories uuid[] := coalesce(p_category_ids, array[]::uuid[]);
  v_products uuid[] := coalesce(p_product_ids, array[]::uuid[]);
begin
  if not exists (
    select 1 from public.user_profiles profile
    where profile.id = p_actor_id and profile.role = 'ADMIN' and profile.is_active
  ) then raise exception 'ADMIN_ACTOR_REQUIRED' using errcode = '22023'; end if;

  if p_code is null or length(trim(p_code)) not between 2 and 40
    or p_name is null or length(trim(p_name)) not between 1 and 150
    or p_discount_value <= 0 or p_minimum_order_amount < 0
    or (p_maximum_discount_amount is not null and p_maximum_discount_amount < 0)
    or (p_usage_limit is not null and p_usage_limit < 0)
    or (p_per_customer_limit is not null and p_per_customer_limit < 1)
    or p_starts_at is null or p_ends_at <= p_starts_at
    or p_application_scope not in ('ALL', 'CATEGORIES', 'PRODUCTS') then
    raise exception 'INVALID_COUPON' using errcode = '22023';
  end if;

  if (p_discount_type = 'PERCENTAGE' and p_discount_value > 100)
    or p_discount_type not in ('PERCENTAGE', 'FIXED_AMOUNT') then
    raise exception 'INVALID_COUPON' using errcode = '22023';
  end if;

  if p_application_scope = 'ALL' and (cardinality(v_categories) > 0 or cardinality(v_products) > 0)
    or p_application_scope = 'CATEGORIES' and (cardinality(v_categories) = 0 or cardinality(v_products) > 0)
    or p_application_scope = 'PRODUCTS' and (cardinality(v_products) = 0 or cardinality(v_categories) > 0) then
    raise exception 'INVALID_COUPON_SCOPE' using errcode = '22023';
  end if;
  if cardinality(v_categories) <> (select count(*) from public.categories c where c.id = any(v_categories))
    or cardinality(v_products) <> (select count(*) from public.products p where p.id = any(v_products)) then
    raise exception 'COUPON_SCOPE_ITEM_NOT_FOUND' using errcode = '22023';
  end if;
  if exists (select 1 from public.promotions p where upper(p.code) = upper(trim(p_code)) and p.id is distinct from p_coupon_id) then
    raise exception 'COUPON_CODE_EXISTS' using errcode = '23505';
  end if;

  if p_coupon_id is null then
    insert into public.promotions (code, name, description, discount_type, discount_value, minimum_order_amount,
      maximum_discount_amount, usage_limit, per_customer_limit, application_scope, starts_at, ends_at, is_active)
    values (upper(trim(p_code)), trim(p_name), nullif(trim(p_description), ''), p_discount_type, p_discount_value,
      p_minimum_order_amount, p_maximum_discount_amount, p_usage_limit, p_per_customer_limit, p_application_scope,
      p_starts_at, p_ends_at, p_is_active)
    returning id into v_coupon_id;
  else
    select p.usage_count into v_usage_count from public.promotions p where p.id = p_coupon_id for update;
    if not found then raise exception 'COUPON_NOT_FOUND' using errcode = 'P0002'; end if;
    if p_usage_limit is not null and p_usage_limit < v_usage_count then
      raise exception 'COUPON_LIMIT_BELOW_USAGE' using errcode = '22023';
    end if;
    update public.promotions set code = upper(trim(p_code)), name = trim(p_name),
      description = nullif(trim(p_description), ''), discount_type = p_discount_type, discount_value = p_discount_value,
      minimum_order_amount = p_minimum_order_amount, maximum_discount_amount = p_maximum_discount_amount,
      usage_limit = p_usage_limit, per_customer_limit = p_per_customer_limit, application_scope = p_application_scope,
      starts_at = p_starts_at, ends_at = p_ends_at, is_active = p_is_active
    where id = p_coupon_id returning id into v_coupon_id;
  end if;

  delete from public.promotion_categories where promotion_id = v_coupon_id;
  delete from public.promotion_products where promotion_id = v_coupon_id;
  insert into public.promotion_categories (promotion_id, category_id)
    select v_coupon_id, category_id from pg_catalog.unnest(v_categories) as selected(category_id);
  insert into public.promotion_products (promotion_id, product_id)
    select v_coupon_id, product_id from pg_catalog.unnest(v_products) as selected(product_id);
  return v_coupon_id;
end;
$$;

create function public.place_cod_order_with_coupon(
  p_user_id uuid,
  p_order_code text,
  p_recipient_name text,
  p_recipient_phone text,
  p_shipping_address text,
  p_note text,
  p_coupon_code text
)
returns table (order_id uuid, order_code text, subtotal numeric, discount_amount numeric, total_amount numeric)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_promotion public.promotions%rowtype;
  v_has_coupon boolean := false;
  v_now timestamptz := now();
  v_cart_count integer;
  v_joined_count integer;
  v_locked_count integer := 0;
  v_cart_ids uuid[] := array[]::uuid[];
  v_subtotal_cents bigint := 0;
  v_eligible_cents bigint := 0;
  v_discount_cents bigint := 0;
  v_coupon_uses integer;
  v_order_id uuid;
  v_line record;
  v_stock record;
begin
  if not exists (select 1 from public.user_profiles u where u.id = p_user_id and u.is_active) then
    raise exception 'CHECKOUT_USER_INACTIVE' using errcode = '22023';
  end if;
  if p_recipient_name is null or length(trim(p_recipient_name)) not between 2 and 100
    or p_recipient_phone is null or length(trim(p_recipient_phone)) not between 8 and 20
    or trim(p_recipient_phone) !~ '^[0-9+() .-]{8,20}$'
    or p_shipping_address is null or length(trim(p_shipping_address)) not between 8 and 500
    or length(coalesce(p_note, '')) > 1000 then
    raise exception 'INVALID_RECIPIENT' using errcode = '22023';
  end if;

  select coalesce(pg_catalog.array_agg(c.id order by c.id), array[]::uuid[])
    into v_cart_ids from public.cart_items c where c.user_id = p_user_id;
  v_cart_count := cardinality(v_cart_ids);
  if v_cart_count = 0 then raise exception 'CART_EMPTY' using errcode = '22023'; end if;
  select count(*) into v_joined_count from public.cart_items c join public.products p on p.id = c.product_id where c.id = any(v_cart_ids);
  if v_joined_count <> v_cart_count then raise exception 'CART_PRODUCT_UNAVAILABLE' using errcode = '22023'; end if;

  -- Lock every cart and product row in a stable order before validating/reserving stock.
  for v_line in
    select c.id as cart_id, c.product_id, c.color, c.quantity, p.name, p.price, p.stock, p.images, p.is_active, p.category_id
    from public.cart_items c join public.products p on p.id = c.product_id
    where c.id = any(v_cart_ids) order by p.id, c.id for update of c, p
  loop
    v_locked_count := v_locked_count + 1;
    if v_line.quantity < 1 or v_line.quantity > 99 or not v_line.is_active or v_line.price < 0 then
      raise exception 'CART_LINE_INVALID' using errcode = '22023';
    end if;
    v_subtotal_cents := v_subtotal_cents + round(v_line.price * 100)::bigint * v_line.quantity;
  end loop;
  if v_locked_count <> v_cart_count then raise exception 'CART_CHANGED' using errcode = '22023'; end if;

  for v_stock in
    select c.product_id, p.stock, sum(c.quantity)::integer as quantity
    from public.cart_items c join public.products p on p.id = c.product_id
    where c.id = any(v_cart_ids) group by c.product_id, p.stock order by c.product_id
  loop
    if v_stock.quantity > v_stock.stock then raise exception 'INVENTORY_CHANGED' using errcode = '22023'; end if;
  end loop;

  if nullif(upper(trim(coalesce(p_coupon_code, ''))), '') is not null then
    select p.* into v_promotion from public.promotions p
    where upper(p.code) = upper(trim(p_coupon_code)) for update;
    if not found then raise exception 'COUPON_INVALID' using errcode = '22023'; end if;
    v_has_coupon := true;
    if not v_promotion.is_active then raise exception 'COUPON_DISABLED' using errcode = '22023'; end if;
    if v_promotion.starts_at > v_now then raise exception 'COUPON_NOT_STARTED' using errcode = '22023'; end if;
    if v_promotion.ends_at <= v_now then raise exception 'COUPON_EXPIRED' using errcode = '22023'; end if;
    if v_promotion.usage_limit is not null and v_promotion.usage_count >= v_promotion.usage_limit then
      raise exception 'COUPON_USAGE_LIMIT' using errcode = '22023';
    end if;
    if v_promotion.per_customer_limit is not null then
      select count(*) into v_coupon_uses from public.coupon_usages u where u.promotion_id = v_promotion.id and u.user_id = p_user_id;
      if v_coupon_uses >= v_promotion.per_customer_limit then raise exception 'COUPON_CUSTOMER_LIMIT' using errcode = '22023'; end if;
    end if;

    if v_promotion.application_scope = 'ALL' then
      v_eligible_cents := v_subtotal_cents;
    else
      select coalesce(sum(round(p.price * 100)::bigint * c.quantity), 0) into v_eligible_cents
      from public.cart_items c join public.products p on p.id = c.product_id
      where c.id = any(v_cart_ids) and (
        (v_promotion.application_scope = 'CATEGORIES' and exists (
          select 1 from public.promotion_categories pc where pc.promotion_id = v_promotion.id and pc.category_id = p.category_id
        )) or
        (v_promotion.application_scope = 'PRODUCTS' and exists (
          select 1 from public.promotion_products pp where pp.promotion_id = v_promotion.id and pp.product_id = p.id
        ))
      );
    end if;
    if v_eligible_cents = 0 then raise exception 'COUPON_NO_ELIGIBLE_ITEMS' using errcode = '22023'; end if;
    if v_eligible_cents < round(v_promotion.minimum_order_amount * 100)::bigint then
      raise exception 'COUPON_MINIMUM_NOT_MET' using errcode = '22023';
    end if;
    if v_promotion.discount_type = 'PERCENTAGE' then
      v_discount_cents := round(v_eligible_cents * v_promotion.discount_value / 100)::bigint;
    else
      v_discount_cents := round(v_promotion.discount_value * 100)::bigint;
    end if;
    if v_promotion.maximum_discount_amount is not null then
      v_discount_cents := least(v_discount_cents, round(v_promotion.maximum_discount_amount * 100)::bigint);
    end if;
    v_discount_cents := least(v_discount_cents, v_eligible_cents, v_subtotal_cents);
    if v_discount_cents <= 0 then raise exception 'COUPON_INVALID_DISCOUNT' using errcode = '22023'; end if;
  end if;

  insert into public.orders (user_id, order_code, recipient_name, recipient_phone, shipping_address, note,
    subtotal, discount_amount, shipping_fee, total_amount, promotion_id, promotion_code_snapshot,
    status, payment_method, payment_status)
  values (p_user_id, p_order_code, trim(p_recipient_name), trim(p_recipient_phone), trim(p_shipping_address), nullif(trim(p_note), ''),
    v_subtotal_cents / 100.0, v_discount_cents / 100.0, 0, (v_subtotal_cents - v_discount_cents) / 100.0,
    case when v_has_coupon then v_promotion.id else null end,
    case when v_has_coupon then v_promotion.code else null end, 'PENDING', 'COD', 'UNPAID')
  returning id into v_order_id;

  insert into public.order_items (order_id, product_id, product_name_snapshot, product_image_snapshot, color, unit_price, quantity, subtotal)
  select v_order_id, p.id, p.name,
    case when jsonb_typeof(p.images) = 'array' then
      case jsonb_typeof(p.images -> 0)
        when 'string' then p.images ->> 0
        when 'object' then p.images -> 0 ->> 'url'
        else null
      end
      else null end,
    c.color, round(p.price * 100) / 100, c.quantity, round(p.price * 100) * c.quantity / 100
  from public.cart_items c join public.products p on p.id = c.product_id where c.id = any(v_cart_ids);

  update public.products p set stock = p.stock - reserved.quantity
  from (
    select c.product_id, sum(c.quantity)::integer as quantity from public.cart_items c
    where c.id = any(v_cart_ids) group by c.product_id
  ) reserved
  where p.id = reserved.product_id and p.stock >= reserved.quantity;
  get diagnostics v_joined_count = row_count;
  if v_joined_count <> (select count(distinct c.product_id) from public.cart_items c where c.id = any(v_cart_ids)) then
    raise exception 'INVENTORY_CHANGED' using errcode = '22023';
  end if;

  if v_has_coupon then
    insert into public.coupon_usages (promotion_id, order_id, user_id, code_snapshot, discount_amount)
    values (v_promotion.id, v_order_id, p_user_id, v_promotion.code, v_discount_cents / 100.0);
    update public.promotions set usage_count = usage_count + 1 where id = v_promotion.id;
  end if;
  delete from public.cart_items where id = any(v_cart_ids);
  return query select v_order_id, p_order_code, v_subtotal_cents / 100.0, v_discount_cents / 100.0, (v_subtotal_cents - v_discount_cents) / 100.0;
end;
$$;

revoke all on function public.admin_save_coupon(uuid, uuid, text, text, text, public.discount_type, numeric, numeric, numeric, integer, integer, text, timestamptz, timestamptz, boolean, uuid[], uuid[]) from public, anon, authenticated;
revoke all on function public.place_cod_order_with_coupon(uuid, text, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.admin_save_coupon(uuid, uuid, text, text, text, public.discount_type, numeric, numeric, numeric, integer, integer, text, timestamptz, timestamptz, boolean, uuid[], uuid[]) to service_role;
grant execute on function public.place_cod_order_with_coupon(uuid, text, text, text, text, text, text) to service_role;
--đã chạy
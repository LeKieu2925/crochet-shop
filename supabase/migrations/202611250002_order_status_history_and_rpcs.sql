  -- Lịch sử thay đổi đơn/thanh toán được ghi trong cùng transaction với cập nhật.
  create table public.order_status_history (
    id uuid primary key default gen_random_uuid(),
    -- Checkout compensates a failed order/items insert by deleting the incomplete order.
    -- No Admin action deletes orders; cascade only lets that rollback remove its audit rows.
    order_id uuid not null references public.orders (id) on delete cascade,
    event_type text not null check (event_type in ('ORDER', 'PAYMENT')),
    previous_status text,
    new_status text not null,
    changed_by uuid references public.user_profiles (id) on delete set null,
    note text,
    created_at timestamptz not null default now()
  );

  create index order_status_history_order_created_idx
    on public.order_status_history (order_id, created_at desc, id desc);

  alter table public.order_status_history enable row level security;
  revoke all on table public.order_status_history from anon, authenticated;
  grant all privileges on table public.order_status_history to service_role;

  create function public.capture_order_status_history()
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
      insert into public.order_status_history (order_id, event_type, previous_status, new_status, changed_by)
      values (new.id, 'ORDER', old.status::text, new.status::text, v_actor_id);
    end if;
    if old.payment_status is distinct from new.payment_status then
      insert into public.order_status_history (order_id, event_type, previous_status, new_status, changed_by)
      values (new.id, 'PAYMENT', old.payment_status::text, new.payment_status::text, v_actor_id);
    end if;
    return new;
  end;
  $$;

  create trigger orders_capture_status_history
    after insert or update of status, payment_status on public.orders
    for each row execute function public.capture_order_status_history();

  create function public.admin_transition_order_status(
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
    v_item record;
  begin
    if p_actor_id is null then raise exception 'ADMIN_ACTOR_REQUIRED' using errcode = '22023'; end if;
    select o.status into v_current from public.orders o where o.id = p_order_id for update;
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

  create function public.admin_transition_payment_status(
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
  begin
    if p_actor_id is null then raise exception 'ADMIN_ACTOR_REQUIRED' using errcode = '22023'; end if;
    select o.payment_status into v_current from public.orders o where o.id = p_order_id for update;
    if not found then raise exception 'ORDER_NOT_FOUND' using errcode = 'P0002'; end if;

    if v_current = p_next_status then
      return query select v_current, v_current, false;
      return;
    end if;

    if not ((v_current = 'UNPAID' and p_next_status = 'PAID') or (v_current = 'PAID' and p_next_status = 'REFUNDED')) then
      raise exception 'INVALID_PAYMENT_STATUS_TRANSITION' using errcode = '22023';
    end if;

    perform pg_catalog.set_config('app.order_actor_id', p_actor_id::text, true);
    update public.orders o set payment_status = p_next_status where o.id = p_order_id;
    return query select v_current, p_next_status, true;
  end;
  $$;

  revoke all on function public.capture_order_status_history() from public, anon, authenticated;
  revoke all on function public.admin_transition_order_status(uuid, public.order_status, uuid) from public, anon, authenticated;
  revoke all on function public.admin_transition_payment_status(uuid, public.payment_status, uuid) from public, anon, authenticated;
  grant execute on function public.admin_transition_order_status(uuid, public.order_status, uuid) to service_role;
  grant execute on function public.admin_transition_payment_status(uuid, public.payment_status, uuid) to service_role;
--đã chạy
alter type public.order_status add value if not exists 'RETURN_REQUESTED';
alter type public.order_status add value if not exists 'RETURNED';
alter type public.order_status add value if not exists 'RETURN_REJECTED';

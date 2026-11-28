-- Bổ sung trạng thái xử lý đơn còn thiếu; không sửa các đơn hiện có.
alter type public.order_status add value if not exists 'PREPARING' before 'SHIPPING';
--đã chạy
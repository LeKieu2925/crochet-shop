-- Lựa chọn nhanh màu sắc/chất liệu cho form quản trị sản phẩm.
-- Dữ liệu sản phẩm hiện hữu không bị sửa; chỉ thêm bảng danh mục lựa chọn.
create table public.product_attribute_options (
  id uuid primary key default gen_random_uuid(),
  option_type text not null check (option_type in ('COLOR', 'MATERIAL')),
  name varchar(80) not null check (length(trim(name)) > 0),
  hex_code varchar(7),
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint product_attribute_options_color_hex_check check (
    (option_type = 'COLOR' and hex_code is not null and hex_code ~ '^#[0-9A-Fa-f]{6}$')
    or (option_type = 'MATERIAL' and hex_code is null)
  )
);

create unique index product_attribute_options_type_name_unique
  on public.product_attribute_options (option_type, lower(name));
create index product_attribute_options_active_sort_idx
  on public.product_attribute_options (option_type, is_active, sort_order, name);

alter table public.product_attribute_options enable row level security;
revoke all on table public.product_attribute_options from anon, authenticated;
grant all privileges on table public.product_attribute_options to service_role;

-- Danh mục ban đầu được lưu trong CSDL, không cần hard-code trong giao diện.
insert into public.product_attribute_options (option_type, name, hex_code, sort_order) values
  ('COLOR', 'Trắng', '#FFFFFF', 10),
  ('COLOR', 'Kem', '#F3EBDD', 20),
  ('COLOR', 'Đen', '#252525', 30),
  ('COLOR', 'Xám', '#9CA3AF', 40),
  ('COLOR', 'Đỏ', '#E5484D', 50),
  ('COLOR', 'Hồng', '#E7A1B1', 60),
  ('COLOR', 'Cam', '#F28C38', 70),
  ('COLOR', 'Vàng', '#F2C94C', 80),
  ('COLOR', 'Xanh lá', '#58A878', 90),
  ('COLOR', 'Xanh dương', '#4C8DCE', 100),
  ('COLOR', 'Tím', '#9B7ACB', 110),
  ('COLOR', 'Nâu', '#8B5E3C', 120),
  ('MATERIAL', 'Cotton', null, 10),
  ('MATERIAL', 'Acrylic', null, 20),
  ('MATERIAL', 'Len lông cừu', null, 30),
  ('MATERIAL', 'Merino', null, 40),
  ('MATERIAL', 'Alpaca', null, 50),
  ('MATERIAL', 'Tre/Bamboo', null, 60),
  ('MATERIAL', 'Polyester', null, 70),
  ('MATERIAL', 'Cotton pha', null, 80)
on conflict do nothing;
--đã chạy
-- Migration khởi tạo schema Crochet Shop trên một Supabase project trống.
-- Chỉ chạy sau khi đã tạo project và kiểm tra đây đúng là database đích.
-- Không dùng file này để ghi đè hoặc thay thế schema đang có.

-- Các enum dùng chung cho các trạng thái có tập giá trị cố định.
create type public.user_role as enum ('USER', 'ADMIN');
create type public.order_status as enum (
  'PENDING', 'CONFIRMED', 'SHIPPING', 'COMPLETED', 'CANCELLED'
);
create type public.payment_method as enum ('COD', 'BANK_TRANSFER');
create type public.payment_status as enum ('UNPAID', 'PAID', 'REFUNDED');
create type public.skill_level as enum ('BEGINNER', 'INTERMEDIATE', 'ADVANCED');
create type public.discount_type as enum ('PERCENTAGE', 'FIXED_AMOUNT');
create type public.chat_role as enum ('USER', 'ASSISTANT');

-- Hồ sơ ứng dụng dùng cùng UUID với Supabase Auth; mật khẩu không lưu ở đây.
create table public.user_profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name varchar(100) not null check (length(trim(full_name)) > 0),
  phone varchar(20),
  avatar_url text,
  role public.user_role not null default 'USER',
  default_address text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name varchar(100) not null check (length(trim(name)) > 0),
  slug varchar(120) not null unique check (length(trim(slug)) > 0),
  description text,
  image_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories (id),
  name varchar(200) not null check (length(trim(name)) > 0),
  slug varchar(220) not null unique check (length(trim(slug)) > 0),
  description text,
  price numeric(12, 2) not null check (price >= 0),
  original_price numeric(12, 2) check (
    original_price is null or original_price >= price
  ),
  colors jsonb not null default '[]'::jsonb,
  images jsonb not null default '[]'::jsonb,
  stock integer not null default 0 check (stock >= 0),
  material varchar(100),
  is_featured boolean not null default false,
  is_new boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.cart_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.user_profiles (id) on delete cascade,
  product_id uuid not null references public.products (id),
  color varchar(50) not null default '',
  quantity integer not null default 1 check (quantity > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, product_id, color)
);

create table public.promotions (
  id uuid primary key default gen_random_uuid(),
  code varchar(40) not null unique check (length(trim(code)) > 0),
  name varchar(150) not null check (length(trim(name)) > 0),
  description text,
  discount_type public.discount_type not null,
  discount_value numeric(12, 2) not null,
  minimum_order_amount numeric(12, 2) not null default 0
    check (minimum_order_amount >= 0),
  maximum_discount_amount numeric(12, 2)
    check (maximum_discount_amount is null or maximum_discount_amount >= 0),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  usage_limit integer check (usage_limit is null or usage_limit >= 0),
  usage_count integer not null default 0 check (usage_count >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at > starts_at),
  check (
    (discount_type = 'PERCENTAGE' and discount_value > 0 and discount_value <= 100)
    or (discount_type = 'FIXED_AMOUNT' and discount_value > 0)
  )
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.user_profiles (id) on delete set null,
  order_code varchar(30) not null unique,
  recipient_name varchar(100) not null,
  recipient_phone varchar(20) not null,
  shipping_address text not null,
  subtotal numeric(12, 2) not null check (subtotal >= 0),
  discount_amount numeric(12, 2) not null default 0,
  shipping_fee numeric(12, 2) not null default 0 check (shipping_fee >= 0),
  total_amount numeric(12, 2) not null,
  promotion_id uuid references public.promotions (id) on delete set null,
  promotion_code_snapshot varchar(40),
  status public.order_status not null default 'PENDING',
  payment_method public.payment_method not null,
  payment_status public.payment_status not null default 'UNPAID',
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (discount_amount >= 0 and discount_amount <= subtotal),
  check (total_amount = subtotal - discount_amount + shipping_fee)
);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid references public.products (id) on delete set null,
  product_name_snapshot varchar(200) not null,
  product_image_snapshot text,
  color varchar(50) not null default '',
  unit_price numeric(12, 2) not null check (unit_price >= 0),
  quantity integer not null check (quantity > 0),
  subtotal numeric(12, 2) not null,
  check (subtotal = unit_price * quantity)
);

create table public.product_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.user_profiles (id) on delete set null,
  product_id uuid not null references public.products (id),
  rating integer not null check (rating between 1 and 5),
  comment text,
  is_visible boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, product_id)
);

create table public.lessons (
  id uuid primary key default gen_random_uuid(),
  title varchar(200) not null check (length(trim(title)) > 0),
  slug varchar(220) not null unique check (length(trim(slug)) > 0),
  description text,
  content text,
  thumbnail_url text,
  video_url text,
  level public.skill_level not null,
  topic varchar(100),
  materials jsonb,
  steps jsonb not null default '[]'::jsonb,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.lesson_comments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.user_profiles (id) on delete set null,
  lesson_id uuid not null references public.lessons (id),
  content text not null check (length(trim(content)) > 0),
  is_visible boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.charts (
  id uuid primary key default gen_random_uuid(),
  title varchar(200) not null check (length(trim(title)) > 0),
  slug varchar(220) not null unique check (length(trim(slug)) > 0),
  description text,
  image_url text not null check (length(trim(image_url)) > 0),
  video_url text,
  theme varchar(100) not null check (length(trim(theme)) > 0),
  level public.skill_level not null,
  symbols jsonb,
  materials jsonb,
  instructions jsonb,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.product_favorites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.user_profiles (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, product_id)
);

create table public.lesson_favorites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.user_profiles (id) on delete cascade,
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, lesson_id)
);

create table public.chart_favorites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.user_profiles (id) on delete cascade,
  chart_id uuid not null references public.charts (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, chart_id)
);

create table public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.user_profiles (id) on delete set null,
  session_id varchar(100) not null check (length(trim(session_id)) > 0),
  role public.chat_role not null,
  content text not null check (length(trim(content)) > 0),
  created_at timestamptz not null default now()
);

-- Index phục vụ các truy vấn thường gặp và FK không được index tự động.
create index products_category_id_idx on public.products (category_id);
create index cart_items_product_id_idx on public.cart_items (product_id);
create index orders_user_created_at_idx on public.orders (user_id, created_at desc);
create index orders_promotion_id_idx on public.orders (promotion_id);
create index order_items_product_id_idx on public.order_items (product_id);
create index product_reviews_product_created_at_idx
  on public.product_reviews (product_id, created_at desc);
create index lesson_comments_lesson_created_at_idx
  on public.lesson_comments (lesson_id, created_at desc);
create index lesson_comments_user_id_idx on public.lesson_comments (user_id);
create index product_favorites_product_id_idx on public.product_favorites (product_id);
create index lesson_favorites_lesson_id_idx on public.lesson_favorites (lesson_id);
create index chart_favorites_chart_id_idx on public.chart_favorites (chart_id);
create index chat_messages_session_created_at_idx
  on public.chat_messages (session_id, created_at);
create index chat_messages_user_created_at_idx
  on public.chat_messages (user_id, created_at);
create index promotions_active_period_idx
  on public.promotions (is_active, starts_at, ends_at);

-- Đồng bộ updated_at tự động cho các bảng có trường này.
create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger user_profiles_set_updated_at before update on public.user_profiles
  for each row execute function public.set_updated_at();
create trigger categories_set_updated_at before update on public.categories
  for each row execute function public.set_updated_at();
create trigger products_set_updated_at before update on public.products
  for each row execute function public.set_updated_at();
create trigger cart_items_set_updated_at before update on public.cart_items
  for each row execute function public.set_updated_at();
create trigger orders_set_updated_at before update on public.orders
  for each row execute function public.set_updated_at();
create trigger product_reviews_set_updated_at before update on public.product_reviews
  for each row execute function public.set_updated_at();
create trigger lessons_set_updated_at before update on public.lessons
  for each row execute function public.set_updated_at();
create trigger lesson_comments_set_updated_at before update on public.lesson_comments
  for each row execute function public.set_updated_at();
create trigger charts_set_updated_at before update on public.charts
  for each row execute function public.set_updated_at();
create trigger promotions_set_updated_at before update on public.promotions
  for each row execute function public.set_updated_at();

-- Bật RLS cho toàn bộ bảng ứng dụng trước khi dùng Supabase Data API.
alter table public.user_profiles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.cart_items enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.product_reviews enable row level security;
alter table public.lessons enable row level security;
alter table public.lesson_comments enable row level security;
alter table public.charts enable row level security;
alter table public.product_favorites enable row level security;
alter table public.lesson_favorites enable row level security;
alter table public.chart_favorites enable row level security;
alter table public.promotions enable row level security;
alter table public.chat_messages enable row level security;

grant usage on schema public to anon, authenticated;
grant usage on schema public to service_role;

-- Thu hồi quyền mặc định trước khi cấp đúng các thao tác cần thiết.
revoke all on table public.user_profiles from anon, authenticated;
revoke all on table public.categories from anon, authenticated;
revoke all on table public.products from anon, authenticated;
revoke all on table public.cart_items from anon, authenticated;
revoke all on table public.orders from anon, authenticated;
revoke all on table public.order_items from anon, authenticated;
revoke all on table public.product_reviews from anon, authenticated;
revoke all on table public.lessons from anon, authenticated;
revoke all on table public.lesson_comments from anon, authenticated;
revoke all on table public.charts from anon, authenticated;
revoke all on table public.product_favorites from anon, authenticated;
revoke all on table public.lesson_favorites from anon, authenticated;
revoke all on table public.chart_favorites from anon, authenticated;
revoke all on table public.promotions from anon, authenticated;
revoke all on table public.chat_messages from anon, authenticated;

-- Role service_role chỉ được dùng từ server tin cậy, không đưa khóa ra trình duyệt.
grant all privileges on all tables in schema public to service_role;

-- Dữ liệu công khai chỉ đọc; quản trị nội dung/đơn hàng phải đi qua server.
grant select on public.categories, public.products, public.lessons, public.charts,
  public.product_reviews, public.lesson_comments, public.promotions
  to anon, authenticated;

create policy categories_public_read on public.categories
  for select to anon, authenticated using (is_active);
create policy products_public_read on public.products
  for select to anon, authenticated using (is_active);
create policy lessons_public_read on public.lessons
  for select to anon, authenticated using (is_published);
create policy charts_public_read on public.charts
  for select to anon, authenticated using (is_published);
create policy product_reviews_public_read on public.product_reviews
  for select to anon, authenticated using (is_visible);
create policy product_reviews_read_own on public.product_reviews
  for select to authenticated using (user_id = (select auth.uid()));
create policy lesson_comments_public_read on public.lesson_comments
  for select to anon, authenticated using (is_visible);
create policy lesson_comments_read_own on public.lesson_comments
  for select to authenticated using (user_id = (select auth.uid()));
create policy promotions_public_read on public.promotions
  for select to anon, authenticated
  using (is_active and starts_at <= now() and ends_at > now());

-- Hồ sơ: người dùng chỉ đọc/sửa trường hồ sơ của chính mình.
-- role và is_active không được cấp quyền sửa qua client thông thường.
grant select on public.user_profiles to authenticated;
grant insert (id, full_name, phone, avatar_url, default_address)
  on public.user_profiles to authenticated;
grant update (full_name, phone, avatar_url, default_address)
  on public.user_profiles to authenticated;
create policy user_profiles_read_own on public.user_profiles
  for select to authenticated using (id = (select auth.uid()));
create policy user_profiles_insert_own on public.user_profiles
  for insert to authenticated
  with check (
    id = (select auth.uid())
    and role = 'USER'::public.user_role
    and is_active
  );
create policy user_profiles_update_own on public.user_profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- Giỏ hàng và yêu thích chỉ thuộc tài khoản đang đăng nhập.
grant select, insert, update, delete on public.cart_items to authenticated;
create policy cart_items_manage_own on public.cart_items
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

grant select, insert, delete on public.product_favorites,
  public.lesson_favorites, public.chart_favorites to authenticated;
create policy product_favorites_manage_own on public.product_favorites
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
create policy lesson_favorites_manage_own on public.lesson_favorites
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
create policy chart_favorites_manage_own on public.chart_favorites
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- Đơn hàng chỉ đọc được bởi chủ đơn; tạo/cập nhật đơn phải qua server.
grant select on public.orders, public.order_items to authenticated;
create policy orders_read_own on public.orders
  for select to authenticated using (user_id = (select auth.uid()));
create policy order_items_read_own on public.order_items
  for select to authenticated
  using (
    exists (
      select 1
      from public.orders
      where orders.id = order_items.order_id
        and orders.user_id = (select auth.uid())
    )
  );

-- Đánh giá và bình luận: người dùng chỉ gửi/sửa nội dung của chính mình.
-- Cột kiểm duyệt is_visible chỉ được thay đổi từ luồng server quản trị.
grant insert (user_id, product_id, rating, comment), delete
  on public.product_reviews to authenticated;
grant update (rating, comment) on public.product_reviews to authenticated;
create policy product_reviews_insert_own on public.product_reviews
  for insert to authenticated
  with check (user_id = (select auth.uid()) and is_visible);
create policy product_reviews_update_own on public.product_reviews
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
create policy product_reviews_delete_own on public.product_reviews
  for delete to authenticated using (user_id = (select auth.uid()));

grant insert (user_id, lesson_id, content), delete
  on public.lesson_comments to authenticated;
grant update (content) on public.lesson_comments to authenticated;
create policy lesson_comments_insert_own on public.lesson_comments
  for insert to authenticated
  with check (user_id = (select auth.uid()) and is_visible);
create policy lesson_comments_update_own on public.lesson_comments
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
create policy lesson_comments_delete_own on public.lesson_comments
  for delete to authenticated using (user_id = (select auth.uid()));

-- Tin nhắn người dùng được lưu theo chủ tài khoản. Câu trả lời AI và phiên
-- khách phải được ghi/đọc qua server để tránh giả mạo role hoặc đoán session_id.
grant select on public.chat_messages to authenticated;
grant insert (user_id, session_id, role, content)
  on public.chat_messages to authenticated;
create policy chat_messages_read_own on public.chat_messages
  for select to authenticated using (user_id = (select auth.uid()));
create policy chat_messages_insert_own_user_role on public.chat_messages
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and role = 'USER'::public.chat_role
  );

-- Hàm trigger chỉ cập nhật dấu thời gian, không thực hiện truy vấn đặc quyền.
revoke all on function public.set_updated_at() from public, anon, authenticated;
--đã chạy
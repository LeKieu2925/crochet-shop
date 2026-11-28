# ARCHITECTURE.md – KIẾN TRÚC DỰ ÁN
## 1. Mục đích
Tài liệu này mô tả kiến trúc tổng thể, cấu trúc thư mục, cách tổ chức mã nguồn và nguyên tắc kết nối giữa các thành phần của website.
Mục tiêu:
- Tổ chức code khoa học.
- Phân chia chức năng rõ ràng.
- Hạn chế phụ thuộc giữa các module.
- Tái sử dụng component và CSS.
- Dễ bảo trì, kiểm thử và nâng cấp.
- Thêm chú thích tiếng việt, giúp dễ hiểu code.
Codex phải đọc tài liệu này trước khi thực hiện những thay đổi lớn về kiến trúc.
## 2. Kiến trúc tổng thể
Dự án sử dụng kiến trúc Next.js kết hợp React.
Các thành phần chính:
1. Presentation Layer: Giao diện người dùng.
2. Application Layer: Xử lý nghiệp vụ.
3. API Layer: Tiếp nhận và xử lý yêu cầu.
4. Data Layer: Truy cập cơ sở dữ liệu.
5. Storage Layer: Lưu trữ hình ảnh và tài liệu.
6. AI Layer: Tích hợp Chatbot AI.
### Luồng xử lý tổng quát

Browser
    |
    v
Next.js / React UI
    |
    v
Server Components / Server Actions / Route Handlers
    |
    +------> Business Logic
    |
    +------> Supabase PostgreSQL
    |
    +------> Supabase Storage
    |
    +------> Gemini API (`gemini-3.8-flash` qua `generateContent`)
Dữ liệu được xử lý ở phía server trước khi trả kết quả về giao diện.
Không để trình duyệt truy cập trực tiếp vào các thông tin bí mật.
## 3. Cấu trúc thư mục dự kiến
```text
crochet-shop/
│
├── .codex/
│   └── rules.md
│
├── AGENTS.md
│
├── docs/
│   ├── PROJECT.md
│   ├── ARCHITECTURE.md
│   ├── PROGRESS.md
│   └── DATABASE.md
│
├── public/
│   ├── images/
│   ├── icons/
│   └── banners/
│
├── supabase/
│   └── migrations/
│       └── <timestamp>_migration.sql
│
├── src/
│   ├── app/
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   ├── globals.css
│   │   ├── products/
│   │   │   ├── page.tsx
│   │   │   └── [slug]/page.tsx
│   │   ├── tutorials/
│   │   │   ├── page.tsx
│   │   │   └── [slug]/page.tsx
│   │   ├── charts/
│   │   │   ├── page.tsx
│   │   │   └── [id]/page.tsx
│   │   ├── cart/page.tsx
│   │   ├── checkout/page.tsx
│   │   ├── account/page.tsx
│   │   ├── chatbot/page.tsx
│   │   ├── admin/
│   │   │   ├── layout.tsx
│   │   │   ├── page.tsx
│   │   │   └── products/
│   │   │       ├── page.tsx
│   │   │       └── actions.ts
│   │   └── api/
│   │       ├── chatbot/route.ts
│   │       └── upload/route.ts
│   ├── components/
│   │   ├── common/
│   │   ├── layout/
│   │   ├── home/
│   │   ├── products/
│   │   ├── tutorials/
│   │   ├── charts/
│   │   ├── chatbot/
│   │   └── admin/
│   ├── lib/
│   │   ├── supabase/
│   │   ├── ai/
│   │   ├── auth/
│   │   └── utils/
│   ├── services/
│   │   └── product.service.ts
│   ├── hooks/
│   ├── types/
│   ├── constants/
│   └── styles/
│       ├── variables.css
│       ├── common.module.css
│       └── components/
│
├── .env.example
├── .gitignore
├── package.json
└── tsconfig.json
```
**Lưu ý:** Repo hiện sử dụng `src/app/` và các mã nguồn ứng dụng nằm trong `src/`. Sơ đồ này theo cấu trúc thực tế đó, không tạo thêm `app/` ở gốc. Đây là cấu trúc định hướng, không bắt buộc tạo toàn bộ thư mục và file ngay từ đầu. Chỉ tạo khi chức năng tương ứng thực sự cần thiết.
## 4. Trách nhiệm của từng khu vực
### 4.1. src/app/
Quản lý định tuyến và các trang của website theo Next.js App Router.
Mỗi thư mục chức năng chứa page.tsx và các file liên quan khi cần.
Không đặt toàn bộ logic nghiệp vụ vào page.tsx.
### 4.2. src/components/
Chứa các component giao diện có thể tái sử dụng.
**common/**
- Button dùng chung nếu cần tùy chỉnh.
- Loading.
- Empty State.
- Confirm Dialog.
- Các thành phần dùng chung khác.
**layout/**
- Header.
- Footer.
- Navbar.
- Sidebar.
- Main Layout.
**home/**
- Các section của trang chủ.
- Component dùng chung riêng cho trang chủ khi cần.
**products/**
- Product Card.
- Product List.
- Product Filter.
**tutorials/**
- Tutorial Card.
- Tutorial Content.
**charts/**
- Chart Card.
- Chart Viewer.
**chatbot/**
- Chat Window.
- Chat Message.
- Chat Input.
**admin/**
- Admin Sidebar.
- Admin Header.
- Các component quản trị.
- Form quản lý sản phẩm và upload ảnh Admin.
Chỉ tạo component riêng khi có nhu cầu thực tế.
### 4.3. src/lib/
Chứa các cấu hình và tiện ích tích hợp bên ngoài.
- supabase/: Khởi tạo Supabase Client.
- supabase/: Khởi tạo client, truy cập PostgreSQL và Supabase Storage.
- ai/: Tiện ích AI dùng chung (nếu có); Chartbox gọi Gemini trong service phía máy chủ.
- auth/: Các tiện ích xác thực.
- utils/: Hàm tiện ích dùng chung.
Không đặt API Key trực tiếp trong các file này.
### 4.4. src/services/
Chứa logic nghiệp vụ và xử lý dữ liệu.
Ví dụ:
- product.service.ts: Xử lý sản phẩm.
- order.service.ts: Xử lý đơn hàng.
- user.service.ts: Xử lý người dùng.
- tutorial.service.ts: Xử lý bài hướng dẫn.
- chart.service.ts: Xử lý Chart.
- chatbot.service.ts: Xử lý yêu cầu AI.
- admin-dashboard.service.ts: Lọc khoảng ngày, gọi RPC tổng hợp số liệu quản trị.
Không để component giao diện trực tiếp chứa các truy vấn database phức tạp.
### 4.5. src/styles/
Quản lý CSS dùng chung.
- variables.css: Màu sắc, khoảng cách, bo góc, bóng đổ.
- common.module.css: Các kiểu hiển thị dùng chung phù hợp.
- components/: CSS cho các thành phần dùng chung khi cần.
CSS riêng của từng component có thể đặt cạnh component dưới dạng CSS Module.
### 4.6. src/types/
Chứa các kiểu dữ liệu TypeScript dùng chung.
Ví dụ:
- Product.
- User.
- Order.
- Category.
- Tutorial.
- Chart.
Không khai báo lại cùng một kiểu dữ liệu ở nhiều nơi nếu có thể tái sử dụng.
## 5. Quy tắc thiết kế giao diện
- Sử dụng Mantine UI làm thư viện giao diện chính.
- Sử dụng CSS Modules và CSS thuần.
- Không sử dụng Tailwind CSS.
- Ưu tiên component có sẵn của Mantine.
- Tạo component dùng chung khi nhiều trang có cùng giao diện.
- Tái sử dụng CSS nếu có thể.
- Không viết lặp lại các class CSS.
### Hệ thống thiết kế
Tone màu chủ đạo: Xanh dương Gradient.
Sử dụng CSS Variables để quản lý màu sắc và các giá trị thiết kế.
Các thành phần cần thống nhất:
- Màu sắc.
- Font chữ.
- Khoảng cách.
- Kích thước.
- Border Radius.
- Box Shadow.
- Button.
- Card.
- Form.
- Navigation.
Giao diện phải hiện đại, sạch sẽ, dễ nhìn và responsive.
## 6. Quy tắc kết nối Supabase
- Supabase PostgreSQL là cơ sở dữ liệu chính.
- Dùng Supabase Auth để đăng ký, đăng nhập và quản lý thông tin xác thực; hồ sơ ứng dụng liên kết theo UUID của `auth.users`.
- Tạo browser client tại `src/lib/supabase/client.ts`, server client tại `src/lib/supabase/server.ts`; làm mới cookie phiên Auth qua `src/proxy.ts` và `src/lib/supabase/proxy.ts`.
- Cấu hình URL và publishable key qua `NEXT_PUBLIC_SUPABASE_URL` và `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` trong `.env.local`; dùng `.env.example` làm mẫu, không commit giá trị thật.
- Ưu tiên truy cập dữ liệu qua server client ở luồng server phù hợp; browser client chỉ dùng trong Client Component khi cần.
- Prisma không thuộc phương án hiện tại. Không duy trì đồng thời Prisma và Supabase Client khi chưa có quyết định kiến trúc mới.
- Kiểm tra quyền truy cập trước khi đọc hoặc ghi dữ liệu.
- Các trang/Server Action/Route Handler cần đăng nhập phải xác minh người dùng phía server; khu vực Admin dùng `requireAdmin` và role từ hồ sơ `user_profiles` đã đọc theo phiên Auth. UI không được xem là ranh giới bảo mật.
- `user_profiles.id` liên kết cùng UUID với `auth.users.id`; hồ sơ chỉ được tạo sau khi có phiên Auth và theo quyền RLS hiện hành. Không cho phép người dùng tự cập nhật `role` hoặc `is_active`.
- Không đưa Service Role Key ra trình duyệt.
- Publishable key có thể xuất hiện ở phía trình duyệt; mọi quyền truy cập dữ liệu vẫn phải được giới hạn bằng RLS.
- Không dùng khóa đặc quyền để thay thế RLS trong luồng người dùng/khách; chỉ áp dụng ngoại lệ được bảo vệ cho các thao tác Admin server-side dưới đây.
- Chức năng quản trị sản phẩm kiểm tra `requireAdmin` ở từng Server Action/Route Handler. Migration repo hiện chỉ cấp quyền đọc `products` cho `anon`/`authenticated`; thao tác quản trị dùng Supabase Secret Key riêng phía server sau bước kiểm tra role. Không gắn cookie người dùng vào client đặc quyền; phải cấu hình `SUPABASE_SECRET_KEY` trước khi dùng mutation.
- Tên bảng và cột PostgreSQL dùng `snake_case`; tên kiểu dữ liệu TypeScript trong ứng dụng dùng `PascalCase` và ánh xạ rõ ràng ở tầng dữ liệu.
- Cấu trúc dữ liệu dự kiến và ERD được mô tả trong `docs/DATABASE.md`; tài liệu đó không thay thế việc kiểm tra schema của dự án Supabase thật.
## 7. Quy tắc lưu ảnh trên Supabase Storage
- Upload ảnh qua `/api/admin/product-images` ở phía server sau khi xác minh `requireAdmin`.
- Bucket `product-images` là public để URL ảnh dùng được lâu dài; quyền upload không cấp cho `anon` hoặc trình duyệt.
- Giới hạn file ở 5 MB và kiểm tra MIME type cùng chữ ký nội dung trước khi upload.
- Supabase Secret Key chỉ được đọc ở server; không đưa khóa đặc quyền ra trình duyệt.
- Database lưu URL ảnh trong `products.images` (JSONB); ẩn sản phẩm không xóa dữ liệu ảnh.
## 8. Quy tắc tích hợp AI
- Cấu hình `GEMINI_API_KEY` trong biến môi trường máy chủ, không dùng tiền tố `NEXT_PUBLIC_`.
- Xử lý nghiệp vụ Chartbox tại `src/services/chartbox.service.ts`; Route Handler `/api/chatbot` kiểm tra yêu cầu và chuyển tiếp nội dung đến Gemini.
- Route API được đặt tại src/app/api/chatbot/route.ts.
- API Key chỉ được sử dụng ở phía server.
- Xử lý lỗi, timeout và giới hạn dữ liệu đầu vào.
- Không để logic gọi AI nằm trực tiếp trong component giao diện.
## 9. Quy tắc bảo mật
- Kiểm tra quyền truy cập API.
- Xác thực người dùng.
- Phân quyền User và Admin.
- Bảo vệ thông tin đăng nhập.
- Kiểm tra dữ liệu trước khi lưu.
- Không công khai secret.
- Sử dụng biến môi trường.
- Thiết lập quyền truy cập phù hợp cho database và storage.
## 10. Nguyên tắc mở rộng kiến trúc
Khi bổ sung chức năng mới:
1. Xác định chức năng thuộc module nào.
2. Kiểm tra component và service đã tồn tại.
3. Tận dụng code dùng chung.
4. Chỉ tạo file mới khi thực sự cần.
5. Không sửa các module không liên quan.
6. Kiểm tra các chức năng phụ thuộc.
7. Cập nhật tài liệu nếu có thay đổi kiến trúc.
Không tự ý xây dựng lại toàn bộ kiến trúc khi chỉ cần bổ sung một chức năng nhỏ.
---
**Lưu ý cho Codex:** ARCHITECTURE.md là tài liệu định hướng tổ chức mã nguồn. Cấu trúc thực tế của project và các công nghệ đã được cài đặt luôn cần được kiểm tra trước khi chỉnh sửa.

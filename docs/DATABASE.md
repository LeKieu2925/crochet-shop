# Thiết kế cơ sở dữ liệu Crochet Shop

## 1. Trạng thái và phạm vi

Tài liệu mô tả schema trong migration của repo. Theo log `supabase db push --remote` do chủ dự án cung cấp, migration khởi tạo đã được áp dụng lên project production. Trong Phase 4, CLI đã introspect schema `public` để sinh [`../src/types/database.types.ts`](../src/types/database.types.ts); metadata của `categories` và `products` cũng được truy vấn chỉ đọc trên production. Chưa rà soát độc lập từng ràng buộc/RLS của toàn bộ schema. `csdl.docx` không có trong working tree, nên nội dung này đối chiếu migration và schema production, không phải bản chép từ tài liệu Word.

Hệ quản trị được thống nhất là **Supabase PostgreSQL**. Supabase Auth phụ trách danh tính và thông tin xác thực. Ứng dụng không tự lưu mật khẩu và phương án hiện tại không dùng Prisma.

## 2. Quy ước đặt tên

- Tên bảng PostgreSQL dùng chữ thường, số nhiều và `snake_case`: `products`, `order_items`, `user_profiles`.
- Tên cột dùng `snake_case`: `user_id`, `created_at`, `is_active`.
- Khóa chính trong bảng nghiệp vụ thường tên `id`, kiểu UUID. Khóa ngoại đặt theo `<bảng_sở_hữu>_id`, ví dụ `product_id`.
- Giá trị tiền dùng `numeric(12,2)`; số lượng dùng số nguyên; thời điểm dùng `timestamptz`.
- Enum chỉ dùng cho tập giá trị ổn định, chẳng hạn trạng thái đơn hàng. Trước khi triển khai cần thống nhất cách tạo enum PostgreSQL và cách cập nhật chúng.
- Trong TypeScript có thể dùng tên `Product`, `OrderItem` và camelCase; tầng truy cập dữ liệu ánh xạ rõ với tên PostgreSQL. Không đổi tên cột database tùy tiện theo tên biến giao diện.
- Với Supabase Auth, `user_profiles.id` dùng cùng UUID với `auth.users.id`; email và mật khẩu do Supabase Auth quản lý, không sao chép mật khẩu băm vào bảng hồ sơ.

## 3. Danh sách bảng dự kiến

Schema ứng dụng gồm 18 bảng sau migration quản lý video hướng dẫn, ngoài bảng xác thực do Supabase quản lý trong schema `auth`.

| Bảng | Chức năng | Khóa/quan hệ chính |
|---|---|---|
| `user_profiles` | Hồ sơ và vai trò ứng dụng | `id` PK, đồng thời FK tới `auth.users.id` |
| `categories` | Danh mục sản phẩm | `id` PK |
| `products` | Sản phẩm, giá và tồn kho | `category_id` FK → `categories.id` |
| `product_attribute_options` | Từ điển màu và chất liệu dùng lại trong form Admin | `id` PK; phân biệt qua `option_type` |
| `cart_items` | Các dòng giỏ hàng | `user_id` FK → `user_profiles.id`; `product_id` FK → `products.id` |
| `orders` | Thông tin đơn và địa chỉ snapshot | `user_id` FK → `user_profiles.id`; `promotion_id` FK tùy chọn |
| `order_items` | Sản phẩm snapshot tại thời điểm mua | `order_id` FK; `product_id` FK tùy chọn |
| `order_status_history` | Nhật ký thay đổi trạng thái đơn hàng và thanh toán | `order_id` FK; `changed_by` FK tùy chọn |
| `product_reviews` | Đánh giá sản phẩm | FK tới hồ sơ và sản phẩm |
| `lessons` | Bài hướng dẫn móc len | `id` PK |
| `tutorial_media` | Video hướng dẫn độc lập, liên kết tùy chọn tới `lessons` | `lesson_id` FK tùy chọn; RLS chỉ đọc video đã xuất bản |
| `lesson_comments` | Bình luận bài hướng dẫn | FK tới hồ sơ và bài học |
| `charts` | Thư viện sơ đồ móc len | `id` PK |
| `product_favorites` | Sản phẩm được yêu thích | FK tới hồ sơ và sản phẩm |
| `lesson_favorites` | Bài học được yêu thích | FK tới hồ sơ và bài học |
| `chart_favorites` | Chart được yêu thích | FK tới hồ sơ và chart |
| `promotions` | Mã và quy tắc khuyến mãi | `id` PK; có thể được tham chiếu từ đơn hàng |
| `chat_messages` | Tin nhắn chatbot theo phiên | `user_id` FK tùy chọn; `session_id` gom các tin nhắn |

## 4. Mô tả bảng và ràng buộc cần có

### 4.1. Tài khoản và hồ sơ

**`user_profiles`** lưu dữ liệu riêng của website: `id`, `full_name`, `phone`, `avatar_url`, `role`, `default_address`, `is_active`, `created_at`, `updated_at`. `id` là PK UUID và FK tới `auth.users.id`.

Supabase Auth chịu trách nhiệm email, mật khẩu, khôi phục tài khoản và xác thực. Không lưu `password_hash` trong `user_profiles`. Việc phân quyền User/Admin cần được kiểm tra ở phía server và qua RLS; không tin vào role do trình duyệt tự gửi.

### 4.2. Danh mục và sản phẩm

**`categories`**: `id`, `name`, `slug`, `description`, `image_url`, `is_active`, `created_at`, `updated_at`. `slug` duy nhất.

**`products`**: `id`, `category_id`, `name`, `slug`, `description`, `price`, `original_price`, `colors`, `images`, `stock`, `material`, `is_featured`, `is_new`, `is_active`, `created_at`, `updated_at`. `category_id` bắt buộc tham chiếu danh mục; `slug` duy nhất. Giá và tồn kho không âm; `original_price`, nếu có, không nhỏ hơn giá bán. `colors` và `images` là JSONB; schema hiện chưa ép hình dạng JSON bằng constraint. Quy ước đầu vào hiện tại của ứng dụng là mảng màu dạng chuỗi và mảng ảnh gồm URL hoặc object có thuộc tính `url`; cần đối chiếu dữ liệu thực trước khi tin rằng mọi hàng đang có theo định dạng này.

**`product_attribute_options`** (migration `202611240001`): lưu lựa chọn nhanh `COLOR`/`MATERIAL` gồm tên, mã HEX tùy loại, thứ tự và trạng thái. Tên không trùng nhau trong cùng loại (không phân biệt chữ hoa/thường); màu bắt buộc có mã HEX `#RRGGBB`, chất liệu không có mã. Bảng bật RLS và không cấp quyền cho `anon`/`authenticated`; đọc/ghi chỉ qua server Admin dùng service role sau khi xác minh quyền. Migration nạp sẵn các lựa chọn phổ biến và không cập nhật các sản phẩm hiện có.

`stock` là tổng tồn kho của sản phẩm, không phải tồn kho theo màu. Nếu sau này mỗi màu có số lượng riêng, cần mô hình biến thể sản phẩm và đối chiếu lại giỏ hàng/đơn hàng trước khi bổ sung.

### 4.3. Giỏ hàng và đơn hàng

**`cart_items`**: `id`, `user_id`, `product_id`, `color`, `quantity`, `created_at`, `updated_at`. Cặp `(user_id, product_id, color)` duy nhất; `quantity > 0`. Cách này mô hình hóa một giỏ hiện hành cho mỗi người dùng.

Lưu ý: nếu `color` được phép NULL, ràng buộc UNIQUE thông thường của PostgreSQL có thể vẫn cho phép nhiều dòng cùng người dùng/sản phẩm có `color IS NULL`. Cần chốt cách chuẩn hóa màu mặc định hoặc dùng ràng buộc/index phù hợp khi triển khai.

**`orders`**: `id`, `user_id`, `order_code`, `recipient_name`, `recipient_phone`, `shipping_address`, `subtotal`, `discount_amount`, `shipping_fee`, `total_amount`, `promotion_id`, `promotion_code_snapshot`, `status`, `payment_method`, `payment_status`, `note`, `created_at`, `updated_at`. `order_code` duy nhất. `user_id` cho phép NULL và chuyển NULL nếu hồ sơ bị xóa để không làm mất lịch sử đơn. Tên/người nhận/địa chỉ và thông tin giảm giá được chụp tại thời điểm đặt để lịch sử không đổi khi hồ sơ hoặc khuyến mãi được cập nhật. `promotion_id` có thể NULL; nếu xóa chương trình thì giữ snapshot và đặt FK về NULL.

**`order_items`**: `id`, `order_id`, `product_id`, `product_name_snapshot`, `product_image_snapshot`, `color`, `unit_price`, `quantity`, `subtotal`. FK tới đơn hàng; FK sản phẩm có thể NULL để giữ lịch sử nếu sản phẩm bị xóa. Giá không âm, số lượng dương; thành tiền bằng đơn giá nhân số lượng.

Các trạng thái đơn hàng hiện có: `PENDING`, `CONFIRMED`, `SHIPPING`, `COMPLETED`, `CANCELLED`; migration quản trị bổ sung `PREPARING`. Thanh toán: `UNPAID`, `PAID`, `REFUNDED`, lưu trực tiếp trên `orders.payment_status`; schema hiện tại không có bảng `payments`. Phương thức: `COD`, `BANK_TRANSFER`. Công thức tổng tiền cần được kiểm tra trong cùng quy trình tạo đơn: `subtotal - discount_amount + shipping_fee`.

### 4.4. Đánh giá và bình luận

**`product_reviews`**: `id`, `user_id`, `product_id`, `rating`, `comment`, `is_visible`, `created_at`, `updated_at`. `user_id` có thể NULL để giữ đánh giá nếu hồ sơ bị xóa. Một tài khoản có tối đa một đánh giá cho mỗi sản phẩm (`UNIQUE(user_id, product_id)`); `rating` từ 1 đến 5. `is_visible` dành cho kiểm duyệt.

Lưu ý: khi `user_id` NULL, UNIQUE thông thường cũng không ngăn nhiều đánh giá ẩn danh cho cùng sản phẩm; cần quyết định có cho phép trường hợp này hay dùng chính sách lưu trữ/ẩn danh khác.

**`lesson_comments`**: `id`, `user_id`, `lesson_id`, `content`, `is_visible`, `created_at`, `updated_at`. `user_id` có thể NULL để giữ bình luận nếu hồ sơ bị xóa; `lesson_id` FK tới bài học; nội dung không rỗng. `is_visible` cho phép quản trị viên ẩn bình luận mà không xóa lịch sử. Thiết kế hiện tại không hỗ trợ trả lời theo luồng (thread); nếu cần sẽ bổ sung quan hệ bình luận cha sau.

Điều kiện “chỉ người mua mới được đánh giá” là quy tắc nghiệp vụ cần kiểm tra dựa trên đơn hàng đã hoàn thành, không được bảo đảm chỉ bằng các FK hiện tại.

### 4.5. Bài học, chart và nội dung yêu thích

**`lessons`**: `id`, `title`, `slug`, `description`, `content`, `thumbnail_url`, `video_url`, `level`, `topic`, `materials`, `steps`, `is_published`, `publication_status`, `view_count`, `created_at`, `updated_at`. `slug` duy nhất; trạng thái xuất bản gồm `DRAFT`, `PUBLISHED`, `HIDDEN`; chỉ bài `PUBLISHED` được công khai. Dữ liệu nhiều bước/nguyên liệu lưu JSONB. `lesson_chart_links` liên kết bài hướng dẫn với Chart và chỉ đọc công khai khi cả hai nội dung đã xuất bản.

**`charts`** hiện có được tái sử dụng, không tạo lại: các cột gốc gồm `id`, `title`, `slug`, `description`, `image_url`, `video_url`, `theme`, `level`, `symbols`, `materials`, `instructions`, `is_published`, `created_at`, `updated_at`. Migration `202611250006_chart_library_management.sql` bổ sung `source`, `author`, PDF (`pdf_url`, `pdf_storage_path`), `view_count`, `ai_notes`, và `tutorial_media_id`; bảng `chart_images` lưu thư viện ảnh theo thứ tự. Migration sao chép URL ảnh đại diện hiện có vào bảng thư viện mà không di chuyển/xóa tệp cũ. Bucket công khai `chart-images` giới hạn 10 MB mỗi ảnh và `chart-documents` giới hạn 25 MB/PDF. Upload được cấp signed token sau kiểm tra Admin; service key không gửi đến trình duyệt.

Quản trị viên lưu thông tin chart, danh sách ảnh và liên kết bài học trong một RPC PostgreSQL để tránh ghi dở dang phần dữ liệu quan hệ. `chart_favorites` hiện có được giữ nguyên; số lượt yêu thích được tổng hợp từ bảng này. `lesson_chart_links` hiện có được tái sử dụng. Bình luận/đánh giá cho chart chưa có bảng tương ứng nên không tạo chức năng đó trong thay đổi này. Ghi chú `ai_notes`, ký hiệu, nguyên liệu và hướng dẫn chỉ được gửi tới Chartbox cùng chart đã xuất bản.

**`tutorial_media`**: `id`, `lesson_id`, `title`, `description`, `topic`, `level`, `source_type` (`YOUTUBE`/`SUPABASE`), `video_url`, `storage_key` (đường dẫn object trong bucket Supabase), `thumbnail_url`, `duration_seconds`, `publication_status`, `created_at`, `updated_at`. Video xuất bản được hiển thị trên trang bài học đã xuất bản được liên kết. Video tải lên dùng signed upload token Supabase; service key không gửi tới trình duyệt.

**Yêu thích:** thay bảng đa hình `favorites` bằng ba bảng:

- `product_favorites(id, user_id, product_id, created_at)`.
- `lesson_favorites(id, user_id, lesson_id, created_at)`.
- `chart_favorites(id, user_id, chart_id, created_at)`.

Mỗi bảng có FK thật tới người dùng và loại nội dung tương ứng, cùng `UNIQUE(user_id, <content>_id)` để không lưu trùng. Thiết kế này thêm hai bảng so với bản Word, nhưng PostgreSQL có thể kiểm tra toàn vẹn tham chiếu và xóa theo quy tắc được khai báo. Đây là đề xuất thiết kế, chưa áp dụng lên database.

### 4.6. Khuyến mãi

**`promotions`** là bảng mã khuyến mãi hiện hữu và được tái sử dụng làm nguồn dữ liệu coupon, thay vì tạo `coupons` trùng chức năng vì `orders.promotion_id` đã tham chiếu bảng này. Migration `202611250007_coupon_management.sql` bổ sung giới hạn theo khách hàng và phạm vi `ALL`/`CATEGORIES`/`PRODUCTS`; hai bảng `promotion_categories` và `promotion_products` lưu phạm vi áp dụng. `coupon_usages` ghi lại từng lần đổi mã, mã và số tiền giảm tại thời điểm đặt hàng; dữ liệu các đơn có khuyến mãi trước đó được backfill từ `orders`.

Quản trị lưu mã/phạm vi trong RPC có kiểm tra Admin. Preview mã đọc dữ liệu thật và chỉ là ước tính; khi đặt COD, RPC phía PostgreSQL khóa các dòng giỏ, sản phẩm và chương trình, kiểm tra tồn kho/điều kiện/giới hạn, tự tính lại giá, ghi đơn + chi tiết + usage, trừ kho và xóa đúng các dòng giỏ đã chụp trong một transaction. Thất bại sẽ rollback toàn bộ. Bảng mới chỉ cho service role truy cập; Route/Server Actions xác thực user hoặc Admin trước khi gọi RPC.

Mọi thay đổi schema ở đây chỉ được chuẩn bị dưới dạng migration, chưa có nghĩa migration đã được áp dụng lên Supabase. Chạy migration `202611250007_coupon_management.sql` sau các migration nền đã tạo `promotions`, `orders`, `order_items`, `cart_items`, `products`, `categories` và `user_profiles`; xác minh schema đích và backup trước khi triển khai.

**Dashboard:** Migration `202611250008_admin_dashboard_analytics.sql` thêm index theo thời gian và RPC tổng hợp doanh thu/đơn hàng/sản phẩm/khách hàng trên PostgreSQL, không tạo bảng snapshot. RPC chỉ cấp quyền cho `service_role` và kiểm tra hồ sơ Admin đang hoạt động. Schema hiện không có bảng `payments`; phương thức và trạng thái thanh toán nằm ở `orders.payment_method`/`orders.payment_status`. Doanh thu chỉ gồm đơn `COMPLETED` + `PAID`; đơn `REFUNDED` bị loại. Không có cấu trúc hoàn tiền một phần. Phân loại sản phẩm phân bổ giảm giá đơn theo tỷ lệ thành tiền từng dòng, không gộp phí giao hàng; lợi nhuận không được tính vì schema không lưu giá vốn.

### 4.7. Chatbot

**`chat_messages`**: `id`, `user_id` nullable, `session_id`, `role`, `content`, `created_at`. Người dùng khách có thể không có `user_id`; `session_id` không rỗng và không phải FK. Tạo chỉ mục `(session_id, created_at)`; cân nhắc `(user_id, created_at)` nếu truy vấn lịch sử theo tài khoản. Quyền đọc lịch sử khách phải kiểm tra quyền sở hữu phiên.

## 5. Sơ đồ quan hệ (ERD)

`auth.users` là bảng thuộc Supabase Auth, không phải bảng ứng dụng tự tạo.

```mermaid
erDiagram
    AUTH_USERS ||--o| USER_PROFILES : "cung cap danh tinh"
    USER_PROFILES ||--o{ CART_ITEMS : owns
    PRODUCTS ||--o{ CART_ITEMS : selected
    CATEGORIES ||--o{ PRODUCTS : groups
    USER_PROFILES ||--o{ ORDERS : places
    PROMOTIONS o|--o{ ORDERS : applied_to
    PROMOTIONS ||--o{ COUPON_USAGES : redeemed
    ORDERS ||--o| COUPON_USAGES : records
    PROMOTIONS ||--o{ PROMOTION_CATEGORIES : scoped_to
    CATEGORIES ||--o{ PROMOTION_CATEGORIES : eligible
    PROMOTIONS ||--o{ PROMOTION_PRODUCTS : scoped_to
    PRODUCTS ||--o{ PROMOTION_PRODUCTS : eligible
    ORDERS ||--|{ ORDER_ITEMS : contains
    PRODUCTS o|--o{ ORDER_ITEMS : snapshot_of
    USER_PROFILES ||--o{ PRODUCT_REVIEWS : writes
    PRODUCTS ||--o{ PRODUCT_REVIEWS : receives
    USER_PROFILES ||--o{ LESSON_COMMENTS : writes
    LESSONS ||--o{ LESSON_COMMENTS : receives
    USER_PROFILES ||--o{ PRODUCT_FAVORITES : saves
    PRODUCTS ||--o{ PRODUCT_FAVORITES : saved_as
    USER_PROFILES ||--o{ LESSON_FAVORITES : saves
    LESSONS ||--o{ LESSON_FAVORITES : saved_as
    USER_PROFILES ||--o{ CHART_FAVORITES : saves
    CHARTS ||--o{ CHART_FAVORITES : saved_as
    USER_PROFILES o|--o{ CHAT_MESSAGES : sends
```

## 6. Đối chiếu với chức năng dự án

| Chức năng dự án | Bảng hỗ trợ | Ghi chú |
|---|---|---|
| Sản phẩm, danh mục, tìm kiếm/lọc | `categories`, `products` | Tìm kiếm và lọc được thực hiện bằng truy vấn; tồn kho hiện là tổng theo sản phẩm |
| Tài khoản | Supabase Auth, `user_profiles` | Không tự lưu mật khẩu trong bảng ứng dụng |
| Giỏ hàng | `cart_items` | Một giỏ hiện hành theo người dùng |
| Đặt hàng, lịch sử | `orders`, `order_items` | Có snapshot thông tin sản phẩm và người nhận |
| Khuyến mãi | `promotions`, `promotion_categories`, `promotion_products`, `coupon_usages`, `orders` | Mã và phạm vi áp dụng; redemption ledger; giá được xác minh lại trong RPC checkout |
| Đánh giá sản phẩm | `product_reviews` | Một đánh giá/người dùng/sản phẩm |
| Bình luận hướng dẫn | `lesson_comments` | Có trạng thái ẩn/hiện để kiểm duyệt |
| Bài học/video | `lessons` | URL video nằm trên bài học; chưa cần bảng video riêng |
| Chart/video | `charts` | Hình ảnh, video, ký hiệu, nguyên liệu và hướng dẫn |
| Yêu thích | Ba bảng `*_favorites` | FK rõ ràng cho từng loại nội dung |
| Lịch sử Chartbox AI | `chat_messages` | Tin nhắn theo phiên; chưa gắn trực tiếp vào Chart |
| Quản trị/thống kê | Các bảng nội dung/đơn hàng tương ứng | Dashboard được tổng hợp bằng RPC server-side, không lưu số liệu giả hoặc snapshot |

## 7. Điểm cần lưu ý trước khi triển khai

1. Bản Word ban đầu là tài liệu thiết kế, không chứng minh schema đang có trong Supabase. Cần đối chiếu với database thật trước mọi migration.
2. Bảng hồ sơ phải liên kết nhất quán với `auth.users`; luồng tạo hồ sơ và chính sách RLS cần thiết kế riêng khi triển khai tài khoản.
3. Ba bảng yêu thích thay liên kết đa hình để có FK thực. Điều này tăng số bảng nhưng giảm nguy cơ lưu ID không tồn tại.
4. Thêm `promotions` và `lesson_comments` để khớp các chức năng quản lý khuyến mãi và bình luận bài học đã nêu trong PROJECT.md.
5. Tồn kho hiện tính theo sản phẩm, không theo màu; theo dõi đổi mã theo người dùng đã được bổ sung qua `coupon_usages`.
6. Xác định chính sách `ON DELETE` và RLS cho từng FK trước khi triển khai. Đơn hàng và lịch sử cần được giữ; ưu tiên vô hiệu hóa nội dung thay vì xóa cứng.

Tài liệu này không phải lệnh triển khai. Các khóa và quan hệ trong ERD là mô tả thiết kế, chưa được xác minh trên Supabase. Trước khi triển khai cần có bản thiết kế gốc để đối chiếu, schema export hoặc quyền chỉ đọc để kiểm kê database đích, thống nhất các quyết định còn mở, rồi mới lập kế hoạch migration riêng. Không suy ra database trống từ việc repo có migration.

## 8. Việc còn chờ trước khi triển khai

- Bổ sung/định vị `csdl.docx` để đối chiếu thiết kế gốc; xử lý các điểm khác biệt thành đề xuất có lý do.
- Lấy schema export hoặc quyền kết nối chỉ đọc để xác minh các bảng, khóa và quan hệ đang có trên Supabase; hiện chưa có bằng chứng để kết luận trạng thái database thực tế.
- Chốt các lựa chọn về màu/biến thể sản phẩm, lưu lịch sử khi xóa hồ sơ/nội dung, tính duy nhất của đánh giá, giới hạn sử dụng khuyến mãi và chính sách RLS.
- Sau khi được duyệt, thực hiện quy trình triển khai/migration riêng, có kiểm tra môi trường đích và kế hoạch bảo toàn dữ liệu. Nội dung tài liệu này không cấp phép chạy migration.

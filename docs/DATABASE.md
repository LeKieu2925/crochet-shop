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

Thiết kế gồm 15 bảng ứng dụng, ngoài bảng xác thực do Supabase quản lý trong schema `auth`.

| Bảng | Chức năng | Khóa/quan hệ chính |
|---|---|---|
| `user_profiles` | Hồ sơ và vai trò ứng dụng | `id` PK, đồng thời FK tới `auth.users.id` |
| `categories` | Danh mục sản phẩm | `id` PK |
| `products` | Sản phẩm, giá và tồn kho | `category_id` FK → `categories.id` |
| `cart_items` | Các dòng giỏ hàng | `user_id` FK → `user_profiles.id`; `product_id` FK → `products.id` |
| `orders` | Thông tin đơn và địa chỉ snapshot | `user_id` FK → `user_profiles.id`; `promotion_id` FK tùy chọn |
| `order_items` | Sản phẩm snapshot tại thời điểm mua | `order_id` FK; `product_id` FK tùy chọn |
| `product_reviews` | Đánh giá sản phẩm | FK tới hồ sơ và sản phẩm |
| `lessons` | Bài hướng dẫn móc len | `id` PK |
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

`stock` là tổng tồn kho của sản phẩm, không phải tồn kho theo màu. Nếu sau này mỗi màu có số lượng riêng, cần mô hình biến thể sản phẩm và đối chiếu lại giỏ hàng/đơn hàng trước khi bổ sung.

### 4.3. Giỏ hàng và đơn hàng

**`cart_items`**: `id`, `user_id`, `product_id`, `color`, `quantity`, `created_at`, `updated_at`. Cặp `(user_id, product_id, color)` duy nhất; `quantity > 0`. Cách này mô hình hóa một giỏ hiện hành cho mỗi người dùng.

Lưu ý: nếu `color` được phép NULL, ràng buộc UNIQUE thông thường của PostgreSQL có thể vẫn cho phép nhiều dòng cùng người dùng/sản phẩm có `color IS NULL`. Cần chốt cách chuẩn hóa màu mặc định hoặc dùng ràng buộc/index phù hợp khi triển khai.

**`orders`**: `id`, `user_id`, `order_code`, `recipient_name`, `recipient_phone`, `shipping_address`, `subtotal`, `discount_amount`, `shipping_fee`, `total_amount`, `promotion_id`, `promotion_code_snapshot`, `status`, `payment_method`, `payment_status`, `note`, `created_at`, `updated_at`. `order_code` duy nhất. `user_id` cho phép NULL và chuyển NULL nếu hồ sơ bị xóa để không làm mất lịch sử đơn. Tên/người nhận/địa chỉ và thông tin giảm giá được chụp tại thời điểm đặt để lịch sử không đổi khi hồ sơ hoặc khuyến mãi được cập nhật. `promotion_id` có thể NULL; nếu xóa chương trình thì giữ snapshot và đặt FK về NULL.

**`order_items`**: `id`, `order_id`, `product_id`, `product_name_snapshot`, `product_image_snapshot`, `color`, `unit_price`, `quantity`, `subtotal`. FK tới đơn hàng; FK sản phẩm có thể NULL để giữ lịch sử nếu sản phẩm bị xóa. Giá không âm, số lượng dương; thành tiền bằng đơn giá nhân số lượng.

Các trạng thái đơn hàng dự kiến: `PENDING`, `CONFIRMED`, `SHIPPING`, `COMPLETED`, `CANCELLED`. Thanh toán: `UNPAID`, `PAID`, `REFUNDED`. Phương thức: `COD`, `BANK_TRANSFER`. Công thức tổng tiền cần được kiểm tra trong cùng quy trình tạo đơn: `subtotal - discount_amount + shipping_fee`.

### 4.4. Đánh giá và bình luận

**`product_reviews`**: `id`, `user_id`, `product_id`, `rating`, `comment`, `is_visible`, `created_at`, `updated_at`. `user_id` có thể NULL để giữ đánh giá nếu hồ sơ bị xóa. Một tài khoản có tối đa một đánh giá cho mỗi sản phẩm (`UNIQUE(user_id, product_id)`); `rating` từ 1 đến 5. `is_visible` dành cho kiểm duyệt.

Lưu ý: khi `user_id` NULL, UNIQUE thông thường cũng không ngăn nhiều đánh giá ẩn danh cho cùng sản phẩm; cần quyết định có cho phép trường hợp này hay dùng chính sách lưu trữ/ẩn danh khác.

**`lesson_comments`**: `id`, `user_id`, `lesson_id`, `content`, `is_visible`, `created_at`, `updated_at`. `user_id` có thể NULL để giữ bình luận nếu hồ sơ bị xóa; `lesson_id` FK tới bài học; nội dung không rỗng. `is_visible` cho phép quản trị viên ẩn bình luận mà không xóa lịch sử. Thiết kế hiện tại không hỗ trợ trả lời theo luồng (thread); nếu cần sẽ bổ sung quan hệ bình luận cha sau.

Điều kiện “chỉ người mua mới được đánh giá” là quy tắc nghiệp vụ cần kiểm tra dựa trên đơn hàng đã hoàn thành, không được bảo đảm chỉ bằng các FK hiện tại.

### 4.5. Bài học, chart và nội dung yêu thích

**`lessons`**: `id`, `title`, `slug`, `description`, `content`, `thumbnail_url`, `video_url`, `level`, `topic`, `materials`, `steps`, `is_published`, `created_at`, `updated_at`. `slug` duy nhất; chỉ bài đã xuất bản được công khai. Dữ liệu nhiều bước/nguyên liệu có thể dùng JSONB.

**`charts`**: `id`, `title`, `slug`, `description`, `image_url`, `video_url`, `theme`, `level`, `symbols`, `materials`, `instructions`, `is_published`, `created_at`, `updated_at`. `slug` duy nhất; chart công khai phải có ảnh sơ đồ và chủ đề. Nội dung linh hoạt có thể dùng JSONB.

**Yêu thích:** thay bảng đa hình `favorites` bằng ba bảng:

- `product_favorites(id, user_id, product_id, created_at)`.
- `lesson_favorites(id, user_id, lesson_id, created_at)`.
- `chart_favorites(id, user_id, chart_id, created_at)`.

Mỗi bảng có FK thật tới người dùng và loại nội dung tương ứng, cùng `UNIQUE(user_id, <content>_id)` để không lưu trùng. Thiết kế này thêm hai bảng so với bản Word, nhưng PostgreSQL có thể kiểm tra toàn vẹn tham chiếu và xóa theo quy tắc được khai báo. Đây là đề xuất thiết kế, chưa áp dụng lên database.

### 4.6. Khuyến mãi

**`promotions`**: `id`, `code`, `name`, `description`, `discount_type`, `discount_value`, `minimum_order_amount`, `maximum_discount_amount`, `starts_at`, `ends_at`, `usage_limit`, `usage_count`, `is_active`, `created_at`, `updated_at`. `code` duy nhất; kiểu giảm là `PERCENTAGE` hoặc `FIXED_AMOUNT`; giá trị hợp lệ và thời gian kết thúc sau thời gian bắt đầu. `orders.promotion_id` và `promotion_code_snapshot` ghi nhận khuyến mãi đã dùng.

Thiết kế hiện giới hạn khuyến mãi ở cấp toàn đơn hàng và một mã cho mỗi đơn. Chưa có giới hạn số lần dùng theo từng tài khoản, khuyến mãi theo sản phẩm/danh mục hoặc bảng lịch sử đổi mã; các yêu cầu đó cần khảo sát thêm trước khi mở rộng.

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
| Khuyến mãi | `promotions`, `orders` | Một mã giảm cấp đơn hàng; có snapshot trên đơn |
| Đánh giá sản phẩm | `product_reviews` | Một đánh giá/người dùng/sản phẩm |
| Bình luận hướng dẫn | `lesson_comments` | Có trạng thái ẩn/hiện để kiểm duyệt |
| Bài học/video | `lessons` | URL video nằm trên bài học; chưa cần bảng video riêng |
| Chart/video | `charts` | Hình ảnh, video, ký hiệu, nguyên liệu và hướng dẫn |
| Yêu thích | Ba bảng `*_favorites` | FK rõ ràng cho từng loại nội dung |
| Lịch sử Chartbox AI | `chat_messages` | Tin nhắn theo phiên; chưa gắn trực tiếp vào Chart |
| Quản trị/thống kê | Các bảng nội dung/đơn hàng tương ứng | Thống kê tính từ dữ liệu đơn hàng; dashboard không cần bảng riêng ở giai đoạn này |

## 7. Điểm cần lưu ý trước khi triển khai

1. Bản Word ban đầu là tài liệu thiết kế, không chứng minh schema đang có trong Supabase. Cần đối chiếu với database thật trước mọi migration.
2. Bảng hồ sơ phải liên kết nhất quán với `auth.users`; luồng tạo hồ sơ và chính sách RLS cần thiết kế riêng khi triển khai tài khoản.
3. Ba bảng yêu thích thay liên kết đa hình để có FK thực. Điều này tăng số bảng nhưng giảm nguy cơ lưu ID không tồn tại.
4. Thêm `promotions` và `lesson_comments` để khớp các chức năng quản lý khuyến mãi và bình luận bài học đã nêu trong PROJECT.md.
5. Xác nhận có cần tồn kho theo màu, khuyến mãi theo từng mặt hàng, theo dõi lần đổi mã theo người dùng, tiến trình học, hoặc trả lời bình luận hay không trước khi mở rộng.
6. Xác định chính sách `ON DELETE` và RLS cho từng FK trước khi triển khai. Đơn hàng và lịch sử cần được giữ; ưu tiên vô hiệu hóa nội dung thay vì xóa cứng.

Tài liệu này không phải lệnh triển khai. Các khóa và quan hệ trong ERD là mô tả thiết kế, chưa được xác minh trên Supabase. Trước khi triển khai cần có bản thiết kế gốc để đối chiếu, schema export hoặc quyền chỉ đọc để kiểm kê database đích, thống nhất các quyết định còn mở, rồi mới lập kế hoạch migration riêng. Không suy ra database trống từ việc repo có migration.

## 8. Việc còn chờ trước khi triển khai

- Bổ sung/định vị `csdl.docx` để đối chiếu thiết kế gốc; xử lý các điểm khác biệt thành đề xuất có lý do.
- Lấy schema export hoặc quyền kết nối chỉ đọc để xác minh các bảng, khóa và quan hệ đang có trên Supabase; hiện chưa có bằng chứng để kết luận trạng thái database thực tế.
- Chốt các lựa chọn về màu/biến thể sản phẩm, lưu lịch sử khi xóa hồ sơ/nội dung, tính duy nhất của đánh giá, giới hạn sử dụng khuyến mãi và chính sách RLS.
- Sau khi được duyệt, thực hiện quy trình triển khai/migration riêng, có kiểm tra môi trường đích và kế hoạch bảo toàn dữ liệu. Nội dung tài liệu này không cấp phép chạy migration.

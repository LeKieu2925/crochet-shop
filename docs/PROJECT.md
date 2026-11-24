# PROJECT.md – TỔNG QUAN DỰ ÁN
## 1. Thông tin dự án
**Tên đề tài:** Xây dựng website bán len và hỗ trợ học móc len trực tuyến tích hợp Chatbot AI.
**Mục tiêu:** Xây dựng website kinh doanh các sản phẩm len, dụng cụ và phụ kiện móc len trực tuyến, kết hợp cung cấp tài liệu hướng dẫn học móc len và tích hợp trí tuệ nhân tạo để hỗ trợ người dùng.
Website hướng đến hai nhóm đối tượng chính:
- Khách hàng có nhu cầu mua len, dụng cụ và phụ kiện móc len.
- Người yêu thích móc len muốn học tập, tìm kiếm mẫu móc và tham khảo tài liệu.
## 2. Mục tiêu phát triển
- Xây dựng website có giao diện hiện đại, thân thiện và dễ sử dụng.
- Hỗ trợ tìm kiếm, xem thông tin và mua sản phẩm trực tuyến.
- Cung cấp bài hướng dẫn móc len từ cơ bản đến nâng cao.
- Xây dựng thư viện sơ đồ móc len (Chart).
- Tích hợp Chatbot AI hỗ trợ giải thích và hướng dẫn móc len.
- Xây dựng khu vực quản trị để quản lý hoạt động website.
- Đảm bảo bảo mật, khả năng mở rộng và dễ bảo trì.
## 3. Đối tượng sử dụng
### 3.1. Khách truy cập
- Xem trang chủ.
- Xem danh sách sản phẩm.
- Tìm kiếm và lọc sản phẩm.
- Xem bài hướng dẫn và thư viện Chart.
- Sử dụng các chức năng được phép mà không cần đăng nhập.
### 3.2. Khách hàng (User)
- Đăng ký và đăng nhập.
- Cập nhật thông tin cá nhân.
- Quản lý giỏ hàng.
- Đặt hàng, theo dõi trạng thái đơn hàng và áp dụng mã khuyến mãi hợp lệ.
- Xem lịch sử mua hàng.
- Đánh giá và bình luận.
- Lưu sản phẩm, bài hướng dẫn và Chart yêu thích.
- Sử dụng Chatbot AI.
### 3.3. Quản trị viên (Admin)
- Quản lý sản phẩm.
- Quản lý danh mục.
- Quản lý đơn hàng.
- Quản lý tài khoản.
- Quản lý bài hướng dẫn.
- Quản lý video.
- Quản lý Chart.
- Quản lý chương trình và mã khuyến mãi, thời hạn và trạng thái áp dụng.
- Xem thống kê hoạt động kinh doanh.
## 4. Các chức năng chính
### 4.1. Trang chủ
- Hiển thị banner giới thiệu.
- Hiển thị sản phẩm nổi bật.
- Hiển thị sản phẩm mới.
- Hiển thị chương trình khuyến mãi.
- Giới thiệu các mẫu móc len được yêu thích.
- Điều hướng đến các khu vực chính.
### 4.2. Quản lý và kinh doanh sản phẩm
- Hiển thị danh sách sản phẩm.
- Phân loại sản phẩm theo danh mục.
- Tìm kiếm sản phẩm.
- Lọc theo giá, màu sắc, chất liệu và danh mục.
- Xem chi tiết sản phẩm.
- Hiển thị hình ảnh, mô tả, giá bán và số lượng tồn kho.
Các nhóm sản phẩm dự kiến:
- Len sợi.
- Kim móc.
- Dụng cụ móc len.
- Phụ kiện.
- Bộ dụng cụ móc len.
### 4.3. Giỏ hàng và đặt hàng
- Thêm sản phẩm vào giỏ hàng.
- Cập nhật số lượng.
- Xóa sản phẩm khỏi giỏ hàng.
- Tính tổng tiền.
- Nhập thông tin nhận hàng.
- Tạo đơn hàng.
- Theo dõi trạng thái đơn hàng.
- Ghi nhận mã khuyến mãi và số tiền giảm trên đơn tại thời điểm đặt hàng.
### 4.4. Tài khoản người dùng
- Đăng ký.
- Đăng nhập.
- Đăng xuất.
- Phân quyền User/Admin; quyền Admin phải được kiểm tra ở phía server.
- Cập nhật thông tin cá nhân.
- Đổi mật khẩu thông qua Supabase Auth.
- Xem lịch sử mua hàng.
- Quản lý danh sách yêu thích.
### 4.5. Hướng dẫn học móc len
- Cung cấp bài học từ cơ bản đến nâng cao.
- Phân loại bài học theo chủ đề.
- Hiển thị nội dung hướng dẫn từng bước.
- Hỗ trợ hình ảnh minh họa.
- Hỗ trợ video hướng dẫn.
- Cho phép tìm kiếm bài học.
### 4.6. Thư viện Chart móc len
- Hiển thị danh sách Chart.
- Phân loại theo chủ đề.
- Tìm kiếm Chart.
- Xem chi tiết Chart.
- Hiển thị hình ảnh sơ đồ.
- Cung cấp hướng dẫn và nguyên liệu cần thiết.
- Lưu Chart yêu thích.

Các chủ đề dự kiến:
- Thú bông.
- Túi xách.
- Hoa len.
- Quần áo.
- Phụ kiện.
### 4.7. Chatbot AI – Chartbox AI
Tích hợp xAI Responses API với model Grok 4.7 đã được xác nhận trong tài liệu API hiện hành; API key chỉ tồn tại phía máy chủ.
Các chức năng:
- Giải thích ký hiệu trong Chart móc len.
- Hướng dẫn các bước thực hiện.
- Giải đáp câu hỏi về kỹ thuật móc len.
- Tư vấn lựa chọn len và kim móc.
- Tư vấn số lượng nguyên liệu phù hợp.
- Hỗ trợ người mới bắt đầu học móc len.
Có thể mở rộng chức năng phân tích hình ảnh Chart nếu API và mô hình được sử dụng hỗ trợ.
### 4.8. Đánh giá và yêu thích
- Đánh giá sản phẩm.
- Bình luận bài hướng dẫn; bình luận có thể được quản trị viên ẩn hoặc hiển thị.
- Lưu sản phẩm và bài hướng dẫn yêu thích.
- Lưu Chart yêu thích.
### 4.9. Quản trị website
- Quản lý sản phẩm.
- Quản lý danh mục.
- Quản lý đơn hàng.
- Quản lý người dùng.
- Quản lý bài hướng dẫn.
- Quản lý video.
- Quản lý Chart.
- Quản lý khuyến mãi.
- Quản lý đánh giá và bình luận.
### 4.10. Thống kê
- Thống kê doanh thu.
- Thống kê số lượng đơn hàng.
- Thống kê sản phẩm bán chạy.
- Theo dõi tình hình kinh doanh theo từng khoảng thời gian.
## 5. Công nghệ sử dụng
| Thành phần | Công nghệ |
|---|---|
| Ngôn ngữ | TypeScript, JavaScript, HTML, CSS |
| Framework | Next.js |
| Thư viện giao diện | React |
| UI Library | Mantine UI |
| Styling | CSS Modules, CSS thuần |
| Backend | Next.js Route Handlers, Server Actions |
| Database | Supabase PostgreSQL |
| Authentication | Supabase Auth |
| Truy cập dữ liệu | Supabase Client; xử lý ở phía server và áp dụng Row Level Security (RLS) |
| File Storage | Cloudflare R2 |
| AI | Grok 4.7 – xAI Responses API |
| Runtime | Node.js |
| Package Manager | npm hoặc pnpm |
| Code Editor | Visual Studio Code |
| Version Control | Git, GitHub |
| Deployment | Vercel |
**Lưu ý:** Không sử dụng Tailwind CSS.

### Mô hình dữ liệu định hướng

Thiết kế dữ liệu định hướng được ghi tại [`DATABASE.md`](./DATABASE.md). Theo kết quả `supabase db push --remote` do chủ dự án cung cấp, migration khởi tạo đã được áp dụng lên project production. Public schema đã được introspect qua Supabase CLI để tạo TypeScript types; truy vấn metadata `categories` và `products` cũng đã xác nhận tên cột trên production. Chưa rà soát độc lập toàn bộ RLS/ràng buộc. Bản thiết kế Word chưa có trong working tree. Supabase PostgreSQL là nguồn dữ liệu; Supabase Auth quản lý thông tin xác thực. Phương án hiện tại không dùng Prisma để tránh duy trì đồng thời hai cách truy cập và quản lý schema.
## 6. Định hướng giao diện
Phong cách thiết kế:
- Hiện đại, tối giản và chuyên nghiệp.
- Tone màu chủ đạo: Xanh dương.
- Sử dụng hiệu ứng Blue Gradient (chuyển màu xanh dương).
- Kết hợp nền trắng và xanh dương nhạt.
- Card bo góc mềm mại, đổ bóng nhẹ.
- Nút bấm có hiệu ứng hover.
- Bố cục rõ ràng, dễ thao tác.
Giao diện phải đồng bộ giữa các trang và responsive trên Desktop, Tablet, Mobile.
## 7. Nguyên tắc phát triển
- Tuân thủ quy tắc trong AGENTS.md.
- Code sạch, dễ hiểu và dễ nâng cấp.
- Ưu tiên tái sử dụng component.
- Ưu tiên tái sử dụng CSS dùng chung.
- Không viết CSS trùng lặp.
- Tách biệt giao diện và logic xử lý.
- Bảo mật thông tin người dùng.
- Không tự ý thay đổi công nghệ.
- Không tự ý thêm chức năng ngoài phạm vi.
## 8. Phạm vi thực hiện
Phát triển website theo từng giai đoạn:
1. Xây dựng cấu trúc dự án và giao diện chung.
2. Xây dựng các trang dành cho người dùng.
3. Xây dựng chức năng tài khoản.
4. Xây dựng quản lý sản phẩm và giỏ hàng.
5. Xây dựng chức năng đặt hàng.
6. Xây dựng hệ thống hướng dẫn và thư viện Chart.
7. Tích hợp Chatbot AI.
8. Xây dựng trang quản trị.
9. Kiểm thử và hoàn thiện.
10. Triển khai website.
Các chức năng được triển khai từng bước, không xây dựng tất cả trong một lần.
---
**Lưu ý cho Codex:** PROJECT.md là tài liệu mô tả mục tiêu, phạm vi và chức năng của dự án. Khi phát triển phải đối chiếu với tài liệu này và AGENTS.md.

# PHASE 1 — HOÀN THIỆN GIAO DIỆN NỀN

## Trước khi thực hiện

1. Đọc `.codex/rules.md`.
2. Đọc `docs/PROJECT.md`, `docs/ARCHITECTURE.md` và `docs/PROGRESS.md`.
3. Kiểm tra cấu trúc và trạng thái working tree hiện tại.
4. Xác định phần giao diện đã có, còn thiếu và liệt kê file dự kiến tạo/sửa.

## Mục tiêu

Hoàn thiện nền giao diện dùng chung cho website bán len: theme, font, Header, Footer, điều hướng và bố cục responsive. Mantine UI là thư viện giao diện theo kế hoạch; chỉ cài nếu chưa có.

Định hướng: nhẹ nhàng, hiện đại, nữ tính và ấm áp; màu gợi liên tưởng đến len, sợi thủ công và sự sáng tạo; giữ tone xanh dương/blue gradient cùng nền trắng, xanh nhạt như `PROJECT.md`.

## Các bước

1. Kiểm tra Mantine và Root Layout; cấu hình theme nếu cần.
2. Thiết lập màu sắc, font và kiểu chữ dùng chung.
3. Xây dựng Header rõ ràng với menu: Trang chủ, Sản phẩm, Học móc len, Thư viện Chart, Chartbox AI.
4. Thêm khu vực Tài khoản và Giỏ hàng ở mức điều hướng, chưa làm chức năng.
5. Xây dựng Footer có giới thiệu website và khu vực liên hệ; không tự bịa thông tin liên hệ thật.
6. Tổ chức bố cục dùng chung, tái sử dụng các component phù hợp.
7. Làm giao diện responsive và kiểm tra ở kích thước desktop/mobile.
8. Cập nhật `docs/PROGRESS.md` theo kết quả thực tế.

## Giới hạn

- Chưa kết nối backend hoặc Supabase.
- Chưa xây dựng chức năng mua hàng, tài khoản hay giỏ hàng.
- Chưa tích hợp AI.
- Không tạo dữ liệu giả phức tạp.
- Không xây dựng toàn bộ trang chủ trong Phase này; chỉ dùng nội dung tối thiểu để thể hiện bố cục.
- Không tự thêm công nghệ hoặc thư viện ngoài kế hoạch; không dùng Tailwind CSS.

## Làm việc theo từng phần

Sau mỗi phần, báo cáo đủ bốn mục: việc đã làm, file tạo/sửa, kiểm tra và vấn đề còn lại, bước tiếp theo. Cập nhật `PROGRESS.md`. Dừng để người dùng xem giao diện trước khi chuyển sang Phase tiếp theo.

Thêm chú thích tiếng Việt ở những đoạn code cần giải thích luồng hoặc cách tổ chức để người mới học dễ theo dõi.

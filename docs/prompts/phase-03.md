# Phase 3 – Rà soát và chuẩn hóa thiết kế cơ sở dữ liệu

## Bối cảnh

`csdl.docx` là **bản thiết kế do chủ dự án cung cấp**, không mặc định là schema đã được triển khai trên Supabase. Công nghệ database thống nhất là Supabase PostgreSQL; Supabase Auth quản lý danh tính và thông tin xác thực. Prisma không thuộc phương án hiện tại.

## Nhiệm vụ

1. Đọc bản thiết kế CSDL và các tài liệu dự án.
2. Phân tích bảng, trường, PK, FK, ràng buộc và quan hệ được đề xuất.
3. Đối chiếu mô hình với chức năng trong `docs/PROJECT.md`.
4. Chỉ ra điểm thiếu, mâu thuẫn, đánh đổi và lý do cần sửa.
5. Chuẩn hóa tên bảng/cột PostgreSQL theo `snake_case`.
6. Tạo hoặc cập nhật `docs/DATABASE.md` và ERD mô tả rõ đây là schema dự kiến.
7. Đối chiếu `PROJECT.md`, `ARCHITECTURE.md`, prompt Phase và `PROGRESS.md` để tránh mô tả lệch nhau.

## Giới hạn

- Không tạo lại database.
- Không chạy SQL, migration, Prisma hoặc lệnh có thể thay đổi schema/dữ liệu.
- Không tuyên bố đã kiểm tra database Supabase thực tế nếu chưa có schema export hoặc quyền kết nối chỉ đọc.
- Không ghi khóa bí mật hoặc dữ liệu thật vào tài liệu.
- Chỉ sửa tài liệu thiết kế trong phạm vi người dùng đã yêu cầu; thay đổi schema database thực tế cần được duyệt riêng.
- Giữ nguyên dữ liệu hiện có.

## Báo cáo

Phân biệt rõ:

- Nội dung đã có trong bản thiết kế.
- Đề xuất chỉnh sửa và lý do.
- Quan hệ/khóa được mô tả trong thiết kế, chưa xác minh trên Supabase.
- Việc đã làm trong repo và những bước còn chờ trước khi triển khai database.

Lưu ý về số Phase: lộ trình chức năng trong `docs/PROGRESS.md` hiện dùng Phase 3 cho tài khoản người dùng. Không tự đánh số lại toàn bộ roadmap; cần ghi nhận sai khác và chờ chủ dự án thống nhất trước khi thay đổi thứ tự Phase.

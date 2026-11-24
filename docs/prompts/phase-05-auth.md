Thực hiện Phase 5 – Xây dựng chức năng tài khoản và phân quyền.

Nhiệm vụ:

1. Đăng ký tài khoản.
2. Đăng nhập.
3. Đăng xuất.
4. Quản lý phiên đăng nhập.
5. Xem và cập nhật hồ sơ cá nhân.
6. Phân quyền User và Admin.
7. Bảo vệ các trang yêu cầu đăng nhập.
8. Bảo vệ các chức năng dành riêng cho Admin.
9. Kiểm tra quyền truy cập phía máy chủ.

Yêu cầu:
- Kiểm tra CSDL và phương thức xác thực hiện có.
- Nếu dùng Supabase Auth, cần xác định cách liên kết tài khoản Auth với bảng người dùng hiện có.
- Không tự ý tạo thêm bảng hoặc thay đổi schema.
- Không lưu mật khẩu dạng văn bản thuần.
- Không chỉ ẩn nút Admin trên giao diện mà phải kiểm tra quyền ở Backend.
- Xử lý các trường hợp đăng nhập sai, tài khoản chưa đăng nhập và không đủ quyền.

Thực hiện từng chức năng, kiểm tra đầy đủ các trường hợp và cập nhật tiến độ.
# Quy tắc làm việc với Codex

- Đọc `docs/PROJECT.md`, `docs/ARCHITECTURE.md` và `docs/PROGRESS.md` trước khi thay đổi dự án.
- Đọc prompt Phase tương ứng trong `docs/prompts/` nếu có nội dung; đối chiếu với PROJECT.md khi lập phạm vi.
- Giữ nguyên định hướng công nghệ trong tài liệu; không tự thêm công nghệ hoặc chuyển sang giai đoạn khác.
- Dự án sử dụng Next.js App Router trong `src/app/`; không tạo thêm `app/` ở gốc.
- Theo thứ tự Phase trong `docs/PROGRESS.md`: Phase 0 (dựng sườn), Phase 0.5 (kiểm tra), Phase 1 (giao diện chung), sau đó các Phase chức năng.
- Phase 1 chỉ triển khai giao diện dùng chung theo PROJECT.md; không tự làm chức năng nghiệp vụ của Phase sau.
- Tạo thư mục và file theo nhu cầu thực tế, ưu tiên dễ hiểu và tái sử dụng.
- Không đặt logic nghiệp vụ trong trang hoặc component giao diện.
- Không đưa khóa bí mật vào mã nguồn hoặc trình duyệt.
- Cập nhật `docs/PROGRESS.md` sau khi hoàn thành một Phase hoặc chức năng quan trọng; chỉ ghi kết quả đã kiểm tra.

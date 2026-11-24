Thực hiện Phase 10 – Tích hợp Chartbox AI.

Công nghệ:
- Grok API của xAI.
- Next.js Route Handlers.
- TypeScript.

Mục tiêu:
Xây dựng trợ lý AI hỗ trợ người dùng học móc len.

Nhiệm vụ:

1. Xây dựng giao diện Chatbox.
2. Tạo API phía máy chủ để gọi Grok.
3. Cấu hình xAI API Key trong biến môi trường.
4. Gửi câu hỏi của người dùng đến AI.
5. Hiển thị nội dung phản hồi.
6. Hỗ trợ giải thích ký hiệu móc len.
7. Hướng dẫn các bước thực hiện mẫu móc.
8. Tư vấn lựa chọn loại len và kim móc.
9. Hỗ trợ giải đáp các lỗi thường gặp khi móc len.
10. Xử lý lỗi API, giới hạn yêu cầu và trạng thái chờ.
11. Xem xét khả năng phân tích hình ảnh Chart nếu mô hình và API được sử dụng hỗ trợ đầu vào hình ảnh.

Yêu cầu:
- Không để lộ API Key phía Client.
- Không gọi API xAI trực tiếp từ trình duyệt.
- Kiểm tra dữ liệu đầu vào.
- Có xử lý lỗi và giới hạn yêu cầu.
- Giao diện Chatbox thân thiện.
- Không tự ý sử dụng một mô hình hoặc endpoint không được xác nhận trong tài liệu xAI.
- Giải thích rõ luồng dữ liệu từ người dùng đến API xAI và quay lại giao diện.

Kiểm tra bằng những câu hỏi thực tế liên quan đến móc len.
# Báo cáo kiểm thử và triển khai — Phase 11

**Ngày kiểm tra:** 2026-11-24<br>
**Kết luận:** Chưa đủ điều kiện triển khai production. Các kiểm tra mã nguồn và production build đạt; kiểm thử nghiệp vụ thực tế còn thiếu dữ liệu, tài khoản và credentials triển khai.

## Kết quả đã kiểm tra

| Hạng mục | Kết quả | Bằng chứng / giới hạn |
|---|---|---|
| TypeScript | Đạt | `npx tsc --noEmit` không báo lỗi. |
| ESLint | Đạt | `npm run lint` không có lỗi/cảnh báo. |
| Production build | Đạt | `npm run build` thành công khi các biến dịch vụ đều để trống; bước TypeScript cần chạy lại ngoài sandbox do `spawn EPERM`. |
| Dependency audit | Đạt | `npm audit` báo 0 vulnerabilities. `npm ls --depth=0` còn hai dependency extraneous trong `node_modules`: `@emnapi/runtime`, `@img/sharp-wasm32`; không chặn build. |
| Smoke test giao diện | Đạt một phần | Trang chủ, sản phẩm, hướng dẫn, Chart, Chatbox, đăng nhập và đăng ký trả 200; slug sản phẩm không tồn tại trả 404. Production build local cũng trả 200 cho các trang công khai. |
| Bảo vệ route | Đạt ở mức khách chưa đăng nhập | `/account`, `/cart`, `/checkout`, `/admin` và các nhóm Admin trả 307 về luồng đăng nhập. POST upload Admin không có phiên cũng bị chuyển hướng. Chưa xác minh phiên USER/ADMIN thật. |
| Catalog | Chưa đủ dữ liệu | Hai Catalog API trả 200 nhưng hiện có 0 danh mục và 0 sản phẩm; không thể chạy luồng thêm giỏ, COD hoặc quản trị sản phẩm với dữ liệu thật. |
| Chartbox AI | Chưa kiểm thử model thật | Câu hỏi thực tế về `MR`, `sc`, `inc` được kiểm tra đầu vào; API trả 503 vì chưa cấu hình `XAI_API_KEY`. JSON/độ dài không hợp lệ trả 400, cross-origin trả 403, giới hạn request trả 429. |
| Supabase Auth/Admin | Chưa kiểm thử tài khoản thật | URL, publishable key và secret key hiện có trong cấu hình local (chỉ xác nhận sự hiện diện); vẫn thiếu tài khoản thử được duyệt và cấu hình Vercel. Không tạo tài khoản hoặc ghi dữ liệu production. |
| Supabase Storage | Chưa kiểm thử upload thật | Luồng đã chuyển sang bucket `product-images`; chưa tạo/xác minh bucket hoặc tải ảnh lên project thật. |
| Responsive trực quan | Chưa xác minh | CSS có breakpoint responsive; Edge headless bị `Access is denied` và không tạo được ảnh chụp trong sandbox/ngoài sandbox. Cần người kiểm tra trên trình duyệt thật. |
| Secrets và `.env` | Đạt ở working tree hiện tại | `.env.local` bị ignore; không có `.env` nào được Git track; quét các pattern khóa phổ biến trong file dự án không tìm thấy credential. Đã cho phép `.env.example` được track nhưng không chứa giá trị secret. |
| GitHub/Vercel | Chưa hoàn tất | Nhánh local là `master`, chưa có Git remote, Vercel CLI/project link không có. Đã thêm GitHub Actions CI cho `npm ci`, TypeScript, ESLint và build. |

## Lỗi và rủi ro còn tồn tại

1. **Chặn triển khai:** cần cấu hình `SUPABASE_SECRET_KEY`, `XAI_API_KEY` và `NEXT_PUBLIC_SITE_URL` trên production; bucket Supabase Storage `product-images` cũng cần được tạo và cấu hình public read, dung lượng tối đa 5 MB, MIME types ảnh được hỗ trợ. Public bucket cho phép mọi người đọc file khi biết URL; thao tác upload vẫn cần quyền server và chỉ chạy sau kiểm tra Admin. Thiếu URL xác nhận sẽ làm đăng ký email thất bại. Server Action đăng ký đã được sửa để production báo lỗi cấu hình thay vì tạo link `localhost`.
2. **Không thể kiểm thử luồng nghiệp vụ:** catalog rỗng và chưa có tài khoản USER/ADMIN thử nghiệm được duyệt. Không thể xác nhận đăng ký/email, quyền vai trò, CRUD Admin, checkout COD, tồn kho, upload Supabase Storage hoặc nội dung bài học/Chart trên dữ liệu thực.
3. **Tính nguyên tử đơn hàng:** schema hiện không có RPC/transaction cho thao tác nhiều bảng. Luồng hiện dùng bù lỗi khi ghi order, chi tiết và tồn kho; nếu thao tác bù cũng thất bại, dữ liệu/tồn kho có thể cần đối soát thủ công. Cần thiết kế và xác minh transaction phía DB trước khi chịu tải production.
4. **Triển khai chưa thực hiện:** không có Git remote hoặc project Vercel để push/deploy và không thể kiểm tra website sau deploy. Không đánh dấu dự án hoàn thành.
5. **Giới hạn rate limiter AI:** giới hạn hiện ở bộ nhớ từng tiến trình; cần storage dùng chung nếu Vercel chạy nhiều instance.

## Thay đổi trong lượt rà soát

- `.gitignore` tiếp tục loại `.env*`, đồng thời cho phép commit `.env.example`.
- Thay README mặc định Next.js bằng hướng dẫn cài đặt, biến môi trường, CI và checklist triển khai.
- Thêm GitHub Actions chạy kiểm tra TypeScript, ESLint và production build không cần secrets.
- Bảo vệ luồng đăng ký khỏi gửi URL xác nhận về localhost khi chạy production mà thiếu URL cấu hình.
- Chuyển upload ảnh sản phẩm từ Cloudflare R2 sang Supabase Storage; loại bỏ dependency AWS S3 và biến môi trường R2. URL ảnh cũ trong dữ liệu không bị thay đổi.

## Điều kiện cần trước khi deploy

- Có GitHub remote chính xác và hoàn tất rà soát commit; không đưa `.env`, `.env.local` hoặc credentials vào commit.
- Tạo/cấu hình Vercel project và env theo `.env.example`; bật Supabase Auth redirect URL production.
- Tạo bucket Supabase Storage `product-images` với cấu hình public read và giới hạn file; sau đó xác minh upload bằng tài khoản Admin và ảnh thử được phép.
- Cấu hình xAI key, xác minh câu hỏi về ký hiệu chart, len/kim và lỗi thường gặp; kiểm tra ảnh PNG/JPEG.
- Có tài khoản USER/ADMIN thử nghiệm được duyệt và dữ liệu catalog/học tập thử; chạy trọn luồng đặt hàng COD mà không ghi vào production.
- Kiểm tra giao diện desktop/mobile trực quan và hoàn tất smoke test trên preview deployment trước khi promote production.

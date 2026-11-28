# PROGRESS.md – THEO DÕI TIẾN ĐỘ DỰ ÁN

### Quản lý đơn hàng Admin – 2026-11-25

**Đã triển khai trong mã nguồn:** Danh sách đơn hàng có tìm kiếm theo mã/tên/số điện thoại, lọc theo trạng thái và thời gian, sắp xếp mới nhất trước và phân trang; xem thông tin người nhận, tài khoản, địa chỉ, dòng sản phẩm, giá, giảm giá, vận chuyển, tổng tiền, lịch sử và in. Server Actions xác minh Admin; RPC PostgreSQL kiểm soát chuyển trạng thái và cập nhật tồn kho khi hủy trong cùng transaction, chống hoàn kho lặp. Thanh toán dùng `orders.payment_status` hiện có; không có bảng `payments` trong schema đã rà soát.

**Migration cần áp dụng trước khi chạy chức năng này trên Supabase:** `202611250001_add_preparing_order_status.sql` thêm trạng thái `PREPARING`; `202611250002_order_status_history_and_rpcs.sql` thêm bảng lịch sử, trigger và RPC transaction. Các migration này chưa được đẩy lên Supabase production và chưa thay đổi dữ liệu đơn hàng đang có. Không có giao diện/xử lý xóa đơn hàng.

**Kiểm tra:** TypeScript, ESLint và production build thành công. Build sandbox ban đầu gặp `spawn EPERM` khi Next.js chạy bước TypeScript; chạy lại ngoài sandbox thành công. Cần áp dụng migration rồi kiểm tra thực tế với Admin và đơn COD để xác minh thay đổi trạng thái, hoàn kho một lần, lọc và in.

### Quản lý người dùng Admin – 2026-11-25

**Đã triển khai trong mã nguồn:** Danh sách phân trang/tìm kiếm/lọc lấy hồ sơ từ `user_profiles`, email từ Supabase Auth Admin API phía server; hiển thị avatar, vai trò, trạng thái và ngày tạo Auth. Chi tiết có thông tin hồ sơ, lịch sử đơn, tổng số đơn và tổng chi tiêu của đơn đã giao. Admin có thể chỉnh sửa tên, điện thoại, avatar, địa chỉ, role và trạng thái; khóa/mở khóa đồng bộ `user_profiles.is_active` với Supabase Auth ban. Không hiển thị mật khẩu hoặc cho sửa email. Mọi thay đổi yêu cầu Admin ở Server Action; RPC tuần tự hóa cập nhật role/trạng thái và chặn tự khóa/tự hạ quyền hoặc làm mất Admin hoạt động cuối cùng.

**Migration cần áp dụng:** `202611250003_admin_user_management.sql` thêm RPC kiểm soát role/trạng thái. Chưa áp dụng lên production; dữ liệu Auth/hồ sơ không bị thay đổi trong lượt này. Chưa kiểm tra bằng tài khoản người dùng thật.

## 1. Mục đích

Tài liệu này theo dõi tiến độ thực tế của website bán len và hỗ trợ học móc len trực tuyến tích hợp Chatbot AI. Cập nhật sau mỗi Phase hoặc khi hoàn thành một chức năng quan trọng. Không đánh dấu hoàn thành nếu chưa kiểm tra kết quả.

## 2. Quy ước trạng thái

- Chưa thực hiện.
- Đang thực hiện.
- Đã hoàn thành.
- Đang gặp lỗi hoặc cần xử lý.

## 3. Cách đánh số Phase

Thứ tự Phase dưới đây bám theo phạm vi phát triển trong `docs/PROJECT.md`. Phase 0 và 0.5 là các bước nền tảng đã thực hiện trước Phase 1. Hạng mục đầu tiên của PROJECT.md (cấu trúc dự án và giao diện chung) được tách thành Phase 0 (cấu trúc) và Phase 1 (giao diện chung). Không thay đổi mục tiêu, chức năng hoặc công nghệ của dự án.

Số trong prompt công việc có thể lệch với roadmap chức năng. Prompt Phase 3 rà soát CSDL, prompt `phase-05-auth.md` làm tài khoản và prompt `phase-06.md` làm sản phẩm; roadmap bên dưới giữ tài khoản ở Phase 3, sản phẩm/giỏ hàng ở Phase 4. Ghi nhật ký theo prompt nhưng không tự đổi số/thứ tự roadmap. Migration production được chủ dự án xác nhận đã áp dụng; public schema đã được introspect qua CLI và ứng dụng đã đọc qua hai Route Handler bằng publishable key.

| Phase | Phạm vi | Trạng thái |
|---|---|---|
| 0 | Khởi tạo Next.js và dựng cấu trúc thư mục cơ bản | Đã hoàn thành theo hiện trạng dự án |
| 0.5 | Kiểm tra và ổn định nền tảng | Đã hoàn thành: TypeScript, ESLint và production build thành công |
| 1 | Cấu trúc dự án và giao diện chung | Đã triển khai; chờ người dùng kiểm tra trực quan desktop/mobile |
| 2 | Các trang dành cho người dùng | Đã dựng giao diện trang chủ; kiểm tra trực quan desktop/mobile còn chờ |
| 3 | Chức năng tài khoản | Đang thực hiện: các luồng và kiểm tra server đã triển khai; kiểm thử tích hợp tài khoản/role thật còn chờ |
| 4 | Sản phẩm và giỏ hàng | Đang thực hiện qua prompt Phase 6: danh sách/chi tiết/lọc và màn hình quản trị đã dựng; upload ảnh hiện dùng Supabase Storage và cần bucket `product-images` được cấu hình trước khi xác minh |
| 5 | Đặt hàng | Đang triển khai: giỏ hàng và COD đã có; cần cấu hình khóa server và kiểm thử ghi đơn trên môi trường được phép |
| 6 | Hướng dẫn móc len và thư viện Chart | Đã triển khai; cần tài khoản USER để kiểm tra thao tác yêu thích/bình luận trên dữ liệu được phép |
| 7 | Chatbot AI Chartbox AI | Đã chuyển sang Gemini; cần cấu hình `GEMINI_API_KEY` để thử câu trả lời thật |
| 8 | Trang quản trị | Đang triển khai: các màn hình và kiểm tra Admin server đã có; xác minh dữ liệu/mutation thật còn chờ cấu hình khóa server và môi trường thử |
| 9 | Kiểm thử và hoàn thiện | Đang thực hiện: TypeScript, ESLint, build, npm audit và smoke test cơ bản đạt; kiểm thử nghiệp vụ/ responsive thật còn chờ dữ liệu, tài khoản và browser review |
| 10 | Triển khai website | Chưa thực hiện: chưa có Git remote, Vercel project hoặc biến môi trường production |

Phase 0 được ghi nhận hoàn thành theo trạng thái hiện tại và lịch sử làm việc. Các tích hợp Supabase, lưu trữ, AI và cấu hình môi trường sẽ được thực hiện ở Phase tương ứng, không thuộc Phase 0.5.

## 4. Chi tiết công việc

### Phase 0: Khởi tạo và dựng sườn

- [x] Có dự án Next.js App Router trong `src/app/`.
- [x] Có TypeScript và Mantine UI trong cấu hình dự án.
- [x] Có cấu trúc thư mục cơ bản theo `docs/ARCHITECTURE.md`.

### Phase 0.5: Kiểm tra nền tảng

- [x] Kiểm tra môi trường Node.js và npm.
- [x] Kiểm tra cấu hình Next.js, TypeScript, Mantine và alias `@/*`.
- [x] `npx tsc --noEmit` thành công.
- [x] `npm run lint` thành công.
- [x] `npm run build` thành công.

### Phase 1: Cấu trúc dự án và giao diện chung

- [x] Thống nhất quy tắc dự án và tài liệu kiến trúc theo cấu trúc `src/` hiện có.
- [x] Xác nhận Mantine UI đã được cài; cấu hình theme dùng chung.
- [x] Thiết lập CSS variables màu sắc và kiểu chữ nền theo định hướng xanh dương, nền trắng và xanh nhạt.
- [x] Xây dựng Header, Footer và điều hướng dùng chung.
- [x] Bọc nội dung bằng layout giao diện chung.
- [x] Tạo và tái sử dụng component dùng chung cần thiết.
- [x] Thiết lập breakpoint responsive cho desktop, tablet và mobile.
- [x] Kiểm tra TypeScript, ESLint và production build.
- [ ] Kiểm tra trực quan giao diện trên desktop và mobile.

### Phase 2: Trang dành cho người dùng

- [x] Banner giới thiệu website.
- [x] Khu vực danh mục len và phụ kiện.
- [x] Khu vực sản phẩm nổi bật và sản phẩm mới với dữ liệu minh họa tách riêng.
- [x] Khu vực chương trình ưu đãi (chưa công bố ưu đãi giả).
- [x] Khu vực bài hướng dẫn và Chart móc len nổi bật.
- [x] Khu vực giới thiệu Chartbox AI, chưa kết nối AI.
- [x] Tách trang chủ thành component riêng và bố cục responsive.
- [x] Kiểm tra TypeScript, ESLint, production build và HTTP của trang chủ.
- [ ] Xác minh trực quan desktop/mobile bằng trình duyệt.

### Phase 3: Tài khoản người dùng

- [ ] Đăng ký, đăng nhập và đăng xuất.
- [ ] Xác thực, phân quyền User/Admin.
- [ ] Hồ sơ, đổi mật khẩu, lịch sử mua hàng và danh sách yêu thích.

### Phase 4: Sản phẩm và giỏ hàng

- [ ] Quản lý danh mục và dữ liệu sản phẩm.
- [ ] Hiển thị, tìm kiếm, lọc và xem chi tiết sản phẩm.
- [ ] Quản lý hình ảnh và tồn kho.
- [ ] Thêm, sửa số lượng, xóa sản phẩm trong giỏ và tính tổng tiền.

### Phase 5: Đặt hàng

- [x] Tạo giỏ hàng theo tài khoản bằng `cart_items`; đọc/cập nhật/xóa theo RLS người dùng.
- [x] Thêm sản phẩm từ trang chi tiết; kiểm tra số lượng và tồn kho ở server.
- [x] Hiển thị giỏ, cập nhật số lượng, xóa sản phẩm và tính tạm tính từ giá CSDL.
- [x] Nhập người nhận, địa chỉ, ghi chú và chọn COD; server xác minh giá/tồn kho, lưu snapshot đơn và chi tiết, trừ kho có điều kiện, xóa giỏ khi thành công.
- [x] Hiển thị trạng thái đơn trong lịch sử tài khoản (`PENDING`, `CONFIRMED`, `SHIPPING`, `COMPLETED`, `CANCELLED`).
- [ ] Kiểm thử ghi đơn/rollback với database và tài khoản thử nghiệm được cho phép.

**Ghi nhận 2026-11-24:** Đối chiếu migration, types và RLS hiện có; không thay đổi schema. `npx tsc --noEmit`, ESLint và production build thành công (build cần chạy ngoài sandbox do `spawn EPERM`). `SUPABASE_SECRET_KEY` chưa được cấu hình trong môi trường cục bộ nên chưa thể xác minh ghi đơn. Đơn và chi tiết được ghi tuần tự qua Data API, không có RPC/transaction hiện hữu; có cleanup bù khi lỗi nhưng không thể bảo đảm atomicity tuyệt đối nếu chính thao tác cleanup thất bại. Không dùng production để tạo đơn thử.

- [x] Nhập thông tin nhận hàng, tạo đơn COD, hiển thị lịch sử và trạng thái đơn (kiểm thử ghi database thật còn chờ).

### Prompt `phase-06.md` — Sản phẩm (roadmap Phase 4) — 2026-11-22

**Công việc thực hiện:** Đối chiếu trường từ migration và generated types (`products`, `categories`); bổ sung tìm kiếm, lọc theo danh mục/giá/màu/chất liệu, trang chi tiết, tồn kho và ảnh. Trang chủ chuyển khu sản phẩm/danh mục từ dữ liệu minh họa sang truy vấn Supabase. Tạo giao diện Admin thêm/sửa và ẩn sản phẩm (soft delete để giữ lịch sử/FK); thêm upload ảnh server-side với AWS SDK tương thích S3 cho Cloudflare R2.

**Quyền và an toàn:** Migration repo chỉ cấp SELECT công khai cho `products`, không có grant/policy ghi cho `authenticated`. Không thay schema/RLS; mutation chỉ chạy sau `requireAdmin` và dùng `SUPABASE_SECRET_KEY` phía server. Không xóa cứng sản phẩm hoặc ảnh. Upload giới hạn 5 MB, JPEG/PNG/WebP/GIF và kiểm tra chữ ký file.

**Kiểm tra:** `npx tsc --noEmit` và `npm run lint` thành công. Trang chủ, danh sách và bộ lọc trả HTTP 200; slug không tồn tại trả 404; `/admin/products` và POST upload khi chưa đăng nhập bị chuyển hướng về đăng nhập. Hai API danh mục/sản phẩm trả 200 nhưng mỗi API có 0 hàng hoạt động; vì vậy chưa xác minh kết quả lọc trên tập sản phẩm có dữ liệu. Không thực hiện mutation hoặc upload tới production. Đã kiểm tra tên biến môi trường mà không đọc/in giá trị: `SUPABASE_SECRET_KEY` và cả năm biến R2 chưa cấu hình trong `.env.local`.

**Còn chờ:** Cấu hình `SUPABASE_SECRET_KEY` server-only cùng năm biến R2 trong môi trường chạy; gắn public/custom domain cho bucket; kiểm tra mutation/upload bằng tài khoản Admin và bucket thử được duyệt. Cần có danh mục đang hoạt động trước khi tạo sản phẩm; API hiện đọc được 0 danh mục và 0 sản phẩm hoạt động. Ẩn sản phẩm đặt `is_active=false`, giữ dữ liệu và ảnh. Không đánh số lại roadmap: roadmap Phase 4 là sản phẩm/giỏ hàng, prompt này gọi sản phẩm Phase 6.

### Phase 6: Hướng dẫn móc len và thư viện Chart

- [x] Danh sách, phân loại theo cấp độ/chủ đề, tìm kiếm và chi tiết bài hướng dẫn; chỉ đọc bài đã xuất bản.
- [x] Nội dung, nguyên liệu, từng bước, hình ảnh và video bài học.
- [x] Danh sách, phân loại theo chủ đề/cấp độ, tìm kiếm và chi tiết Chart; chỉ đọc Chart đã xuất bản.
- [x] Hình ảnh sơ đồ, hướng dẫn/nguyên liệu, lưu/bỏ lưu Chart yêu thích; bình luận bài học theo quyền người dùng. CSDL không hỗ trợ đánh giá bài học/Chart.

**Prompt Phase 9 — 2026-11-24:** Hoàn thành route `/tutorials`, `/tutorials/[slug]`, `/charts` và `/charts/[slug]`; trang chủ lấy bài học/Chart đã xuất bản từ CSDL thay dữ liệu mẫu. Dùng các bảng và RLS hiện có, không sửa schema. Ghi yêu thích chỉ dành cho người đăng nhập và dùng `user_id` từ Auth; bình luận gắn `user_id` từ Auth, kiểm tra bài còn xuất bản, giới hạn nội dung 2–2.000 ký tự. Đánh giá không triển khai do không có bảng/phạm vi đánh giá tương ứng. Chạy `npx tsc --noEmit`, `npm run lint`, production build và HTTP: `/`, `/tutorials`, `/charts` trả 200; slug không tồn tại trả 404. Production build trong sandbox gặp `spawn EPERM` ở bước TypeScript, chạy lại ngoài sandbox thành công. Chưa thể xác minh nội dung live, ghi yêu thích/bình luận bằng các tài khoản USER thật; không ghi dữ liệu production.

### Phase 7: Chatbot AI Chartbox AI

- [x] Service chỉ đọc `XAI_API_KEY` phía server; thêm tên biến vào `.env.example`; dùng model `grok-4.7` và Responses API đã được xác nhận trong tài liệu xAI hiện hành.
- [x] Route API, service server-only và giao diện Chatbox.
- [x] Loading, lỗi, timeout 45 giây, kiểm tra dữ liệu/ảnh, giới hạn 8 yêu cầu/phút theo IP trong tiến trình.
- [x] Hỗ trợ đầu vào PNG/JPEG để phân tích Chart theo tài liệu model.

**Prompt Phase 10 — 2026-11-24:** Triển khai `/chatbot` và `POST /api/chatbot`; luồng dữ liệu: trình duyệt gửi hội thoại/ảnh tới Route Handler, kiểm tra nguồn gửi, kích thước, schema, MIME và chữ ký ảnh; service server-only gửi tới `https://api.x.ai/v1/responses` với `grok-4.7`, `store: false`; trả phần văn bản về giao diện. API key đọc từ `XAI_API_KEY`, không gửi xuống client. TypeScript, ESLint và production build thành công. HTTP: trang Chatbox 200; câu hỏi thực tế về MR/sc/inc hợp lệ nhưng trả 503 vì môi trường chưa có API key; JSON sai và câu hỏi quá dài trả 400, cross-origin trả 403, giới hạn lượt trả 429. Chưa thể kiểm tra câu trả lời của model thật hay chất lượng phân tích ảnh tới khi cấu hình key. Rate limit in-memory theo tiến trình; cần shared limiter khi chạy nhiều instance.

### Phase 8: Trang quản trị

- [x] Dashboard truy vấn số lượng, đơn chờ, doanh thu đơn hoàn tất và đơn mới nhất từ CSDL.
- [x] Quản lý sản phẩm dùng lại trang/service hiện có; xác nhận trước khi ẩn sản phẩm.
- [x] Quản lý danh mục, trạng thái đơn hàng, trạng thái tài khoản và xác nhận thao tác ngừng/vô hiệu hóa.
- [x] Quản lý bài hướng dẫn, Chart, video (trường `video_url` trong lessons/charts) và khuyến mãi; xác nhận trước khi ẩn/ngừng.
- [x] Điều hướng Admin responsive; layout và server actions đều kiểm tra Admin.
- [ ] Kiểm thử đọc/ghi bằng tài khoản Admin và database thử nghiệm được cho phép.

**Ghi nhận 2026-11-24:** Đối chiếu schema migration/types; không thêm bảng hoặc thay đổi schema. `npx tsc --noEmit`, ESLint và production build thành công. Các route `/admin` và tám nhóm quản lý trả redirect 307 về `/account/login` khi chưa đăng nhập. `SUPABASE_SECRET_KEY` chưa có trong `.env.local`; vì vậy chưa xác minh dữ liệu Dashboard, mutation Admin hoặc quyền USER/ADMIN bằng tài khoản thực. Không ghi dữ liệu production. Xóa cứng không được cung cấp; nội dung/danh mục/mã/tài khoản được ẩn hoặc ngừng để giữ lịch sử. Schema không có bảng video riêng, trang Video thao tác URL video liên kết bài học/Chart.

**Rà soát luồng Phase 8 — 2026-11-24:** Sửa giới hạn hàng làm thiếu doanh thu (đọc theo trang), bổ sung phân trang đơn hàng và chi tiết `order_items`; giới hạn chuyển trạng thái theo tiến trình và cập nhật có điều kiện để tránh ghi đè trạng thái vừa đổi. Hủy đơn trước khi giao sẽ hoàn số lượng tồn kho, có cập nhật so sánh và bù khi cập nhật trạng thái đơn thất bại; nếu bù cũng thất bại thì giao diện báo cần kiểm tra tồn kho thủ công. Trang chủ được khai báo render động theo việc dùng `cookies()`, loại bỏ cảnh báo prerender giả dạng lỗi truy vấn. Kiểm tra `npx tsc --noEmit`, ESLint, production build và HTTP 9 route quản trị: tất cả redirect khách chưa đăng nhập về `/account/login` (307). Build hoàn tất không còn cảnh báo dynamic server usage. Chưa thể kiểm tra mutation hoặc quyền USER/Admin thật nếu chưa có khóa server và tài khoản thử; các thao tác hoàn tồn kho dùng bù vì schema hiện không có transaction/RPC cho thao tác nhiều bảng.

### Phase 9: Kiểm thử và hoàn thiện

- [ ] Kiểm tra trực quan giao diện desktop/mobile trên browser thật; browser headless trong môi trường hiện tại bị `Access is denied`.
- [ ] Chạy đăng ký/email/đăng nhập với tài khoản thử; xác minh USER/ADMIN, sản phẩm, giỏ, COD, tồn kho, CRUD Admin, Supabase Storage upload và Chartbox với dữ liệu được phép.
- [x] Rà soát quyền route khách: `/account`, `/cart`, `/checkout`, `/admin` và nhóm Admin chuyển khách chưa đăng nhập về luồng đăng nhập.
- [x] Quét pattern credential trong file dự án; xác nhận `.env.local` bị ignore và không được Git track; cho phép `.env.example` an toàn được track.
- [x] `npx tsc --noEmit`, `npm run lint`, `npm audit` (0 vulnerabilities), production build và production local smoke test thành công.
- [x] README, báo cáo kiểm thử và GitHub Actions CI đã có.
- [ ] Đối soát khả năng rollback order/items/stock khi một thao tác compensation thất bại; schema chưa có transaction/RPC nhiều bảng.

### Phase 10: Triển khai

- [ ] Chuẩn bị cấu hình môi trường production.
- [ ] Cấu hình dịch vụ đã được lựa chọn trên môi trường production.
- [ ] Triển khai lên Vercel và kiểm tra sau triển khai.
- [ ] Hoàn thiện tài liệu hướng dẫn.

**Rà soát Prompt Phase 11 — 2026-11-24:** Cập nhật README, thêm CI, sửa ignore `.env.example` và chặn luồng đăng ký production dùng URL localhost khi thiếu cấu hình. TypeScript, lint, npm audit và build sạch không cần secrets đều đạt; production local smoke test các route công khai trả 200, slug không tồn tại trả 404, route có bảo vệ chuyển khách về đăng nhập. Catalog API trả danh sách rỗng. `.env.local` chỉ có Supabase URL/publishable key; Supabase secret, R2, xAI và `NEXT_PUBLIC_SITE_URL` thiếu. Không có Git remote, Vercel link hoặc tài khoản nghiệp vụ thử nghiệm; vì vậy không push/deploy, không ghi dữ liệu production và không thể xác minh post-deploy. Responsive trực quan chưa xác minh do Edge headless bị từ chối quyền truy cập. Chi tiết và điều kiện triển khai trong `docs/PHASE-11-REPORT.md`.

**Chuyển lưu ảnh sản phẩm sang Supabase Storage — 2026-11-24:** Thay API upload R2 bằng Supabase Storage bucket `product-images`, giữ xác minh Admin phía server, giới hạn 5 MB, MIME và chữ ký file. Bỏ AWS S3 dependency và biến R2 khỏi `.env.example`; URL ảnh hiện có trong database giữ nguyên. README/Architecture/Project đã cập nhật. Chưa tạo bucket hoặc upload thử lên Supabase; cần cấu hình bucket public read (chỉ đọc công khai, upload vẫn qua server Admin), dung lượng 5 MB và JPEG/PNG/WebP/GIF trước khi kiểm tra end-to-end.

## 5. Vấn đề và công việc còn tồn đọng

| Vấn đề | Trạng thái | Hướng xử lý |
|---|---|---|
| Không thể hoàn tất chụp kiểm tra trực quan desktop/mobile bằng Chrome headless trong môi trường hiện tại | Chưa xác minh | Người dùng xem trang trên trình duyệt; CSS breakpoint đã được rà soát trong mã |
| Các đích hướng dẫn, Chart, Chatbot và giỏ hàng chưa có trang chức năng đầy đủ | Chưa xử lý; thuộc Phase tương ứng | Trang chủ, tài khoản và danh sách/chi tiết sản phẩm hiện đã có route cơ bản; hoàn thiện các module còn lại theo roadmap |
| `npm ls --depth=0` từng báo `@emnapi/runtime` và `@img/sharp-wasm32` là dependency extraneous | Chưa xử lý; không chặn build | Chỉ xem xét nếu gây lỗi cài đặt hoặc build; không gỡ tùy tiện |
| Số Phase trong prompt không đồng nhất với roadmap | Prompt CSDL ghi Phase 3, tài khoản ghi Phase 5, sản phẩm ghi Phase 6; roadmap giữ tài khoản ở Phase 3 và sản phẩm ở Phase 4 | Giữ nguyên thứ tự roadmap; ghi nhật ký theo prompt công việc mà không tự đánh số lại |
| Chưa rà soát toàn bộ RLS/ràng buộc trên production | Schema `public` đã introspect; metadata, SELECT read-only và hai Route Handler danh mục/sản phẩm thành công; dữ liệu hoạt động hiện bằng 0 | Rà soát policy theo vai trò trước khi đưa dữ liệu thật vào sử dụng |

## 6. Nhật ký công việc

### Rà soát thiết kế CSDL — 2026-11-22

**Công việc thực hiện:** Đối chiếu PROJECT.md, ARCHITECTURE.md, prompt Phase 3 và tài liệu DATABASE.md hiện có. Không tìm thấy `csdl.docx` trong working tree, vì vậy chưa thể xác nhận mô hình gốc, các trường, khóa hay quan hệ trong Word. Ghi rõ giới hạn nguồn, các rủi ro ràng buộc UNIQUE khi có NULL, và các bước cần hoàn thành trước triển khai.

**File đã tạo:** `docs/DATABASE.md` (thiết kế dự kiến và ERD Mermaid).

**File đã chỉnh sửa:** `docs/PROJECT.md`, `docs/ARCHITECTURE.md`, `docs/PROGRESS.md`, `docs/prompts/phase-03.md`.

**Kết quả:** DATABASE.md ghi rõ đây là schema dự kiến/working model, ERD chưa xác minh trên Supabase, và bản Word chưa có để đối chiếu. PROJECT.md và ARCHITECTURE.md đã thống nhất về Supabase PostgreSQL, Supabase Auth và không dùng Prisma; không cần sửa hai tài liệu này trong lượt rà soát.

**Giới hạn tại thời điểm rà soát:** Không tìm thấy `csdl.docx`, schema export hay kết nối chỉ đọc Supabase. Chưa thể xác nhận thiết kế gốc hoặc trạng thái database thật. Chỉ thay đổi tài liệu; không chạy SQL, migration hay lệnh thay đổi dữ liệu/schema.

**Công việc còn lại:** Cần cung cấp/định vị `csdl.docx` để hoàn tất đối chiếu nguồn; xác minh database qua schema export hoặc quyền chỉ đọc; thống nhất khác biệt đánh số Phase trước khi triển khai chức năng tài khoản. Không kết luận database trống hay đề xuất áp dụng migration khi chưa xác minh.

### Chuẩn bị migration schema — 2026-11-22

**Công việc thực hiện:** Theo yêu cầu tạo CSDL từ bản thiết kế 15 bảng, chuẩn bị migration PostgreSQL ban đầu gồm bảng, enum, quan hệ, ràng buộc, index, trigger cập nhật `updated_at` và RLS cơ bản.

**File đã tạo:** `supabase/migrations/202611220001_initial_crochet_shop.sql`.

**Cập nhật sau đó theo xác nhận của chủ dự án:** `supabase db push --dry-run --remote` liệt kê migration này; tiếp theo `supabase db push --remote` báo áp dụng thành công lên project Crochet Shop (production). Sau đó public schema được introspect qua CLI; đây không phải xác minh toàn diện RLS.

**Công việc còn lại sau khi áp dụng:** Xác minh bảng, RLS, quyền truy cập và luồng tạo hồ sơ trên project; không áp dụng migration tiếp theo trước khi kiểm tra môi trường đích. Không đưa key hoặc password vào repo/chat.

### Kết nối ứng dụng Next.js với Supabase — 2026-11-22

**Công việc thực hiện:** Cài Supabase JS SDK và SSR package; tạo browser/server clients, Next.js 16 Proxy làm mới cookie phiên, kiểm tra biến môi trường và mẫu `.env.example`.

**Giới hạn tại lúc dựng client ban đầu:** Chưa có URL/publishable key nên chưa kiểm tra kết nối qua SDK; chưa triển khai đăng nhập/đăng ký hoặc truy vấn dữ liệu nghiệp vụ.

**Kết quả bổ sung:** Chủ dự án đã điền `.env.local`; dev server nạp cấu hình. GET `/api/catalog/categories` và `/api/catalog/products?limit=5` đều trả HTTP 200 với `data: []`. Không hiển thị giá trị biến môi trường. Không dùng `service_role` ở trình duyệt.

**Trạng thái tại thời điểm ghi nhận:** Luồng tài khoản và rà soát RLS là các việc tiếp theo; hiện tài khoản đã được triển khai một phần và ghi ở mục nhật ký Phase 3.

### Phase 4 — Truy vấn backend cơ bản — 2026-11-22

**Công việc thực hiện:** Introspect TypeScript types từ public schema production; xác nhận metadata cột `categories` và `products`; chạy SELECT chỉ đọc đếm danh mục/sản phẩm đang hoạt động; tạo service đọc hai bảng và Route Handlers GET.

**Kết quả:** Metadata remote khớp migration cho hai bảng. SELECT read-only thành công, hiện có 0 danh mục đang hoạt động và 0 sản phẩm đang hoạt động. Sau đó `.env.local` được điền cục bộ; dev server nạp cấu hình và cả hai endpoint trả HTTP 200 với danh sách rỗng. TypeScript và ESLint thành công.

**Giới hạn:** Chưa kiểm thử quyền RLS bằng nhiều vai trò/xác thực người dùng; chưa có hàng dữ liệu để xác nhận nội dung sản phẩm trả về.

**Lưu ý đánh số:** Prompt `phase-04.md` gọi việc này Phase 4 Backend, còn roadmap `PROGRESS.md` dành Phase 4 cho sản phẩm/giỏ hàng. Công việc backend được ghi riêng; không đổi số roadmap.

### Phase 5 (prompt tài khoản) — Xác thực và phân quyền — 2026-11-22

**Công việc thực hiện:** Rà soát luồng đã có và hoàn thiện xử lý lỗi đăng nhập/đăng xuất. Supabase Auth giữ thông tin xác thực; hồ sơ ứng dụng liên kết `user_profiles.id` với UUID Auth. Hồ sơ được tạo khi có phiên hợp lệ, qua RLS và không cho người dùng tự đặt `role`/`is_active`. Có đăng ký, đăng nhập, xác nhận email callback, đăng xuất, đổi mật khẩu, chỉnh sửa hồ sơ, đọc lịch sử đơn/yêu thích; `requireSignedInUser` và `requireAdmin` xác minh ở server. `/admin` có layout bắt buộc role `ADMIN`; nội dung quản trị thực tế vẫn thuộc Phase 8. Không thay schema, không dùng service role và không lưu mật khẩu trong ứng dụng.

**Kiểm tra:** `npx tsc --noEmit` và `npm run lint` thành công. HTTP: `/account/login` và `/account/register` trả 200; khách chưa đăng nhập vào `/account` và `/admin` được chuyển hướng 307. Luồng đăng ký/email/đăng nhập bằng tài khoản thực, quyền USER/ADMIN và dữ liệu hồ sơ chưa được chạy vì môi trường hiện kết nối production; không tạo tài khoản thử hay ghi dữ liệu thật.

**Còn chờ:** Thêm `http://localhost:3000/auth/callback` vào Supabase Auth Redirect URLs; kiểm thử đăng ký/xác nhận email/đăng nhập với tài khoản thử được duyệt; kiểm thử cả USER và ADMIN sau khi có tài khoản/role phù hợp. Role Admin phải được cấp qua thao tác quản trị có kiểm soát. Lịch sử/yêu thích cần dữ liệu có thể truy cập để xác nhận kết quả.

**Lưu ý Phase:** Prompt `phase-05-auth.md` gọi công việc này Phase 5; roadmap `PROGRESS.md` đặt tài khoản ở Phase 3 và Phase 5 cho đặt hàng. Giữ nguyên roadmap theo yêu cầu; đã ghi nhật ký theo số của prompt, chưa tự đổi thứ tự Phase.

### Phase 0.5 — 2026-11-20

**Công việc thực hiện:** Kiểm tra cấu trúc, môi trường, dependency, cấu hình Next.js, TypeScript, ESLint, Mantine, Root Layout, trang chủ, CSS toàn cục và alias import. Chạy `npx tsc --noEmit`, `npm run lint` và `npm run build`.

**File đã tạo:** Không có.

**File đã chỉnh sửa:** `docs/PROGRESS.md` (bản cập nhật trạng thái trước đây).

**Kết quả:** TypeScript, ESLint và production build thành công. Lần build đầu trong sandbox gặp `spawn EPERM`; chạy lại với quyền phù hợp thành công. Các route `/` và `/_not-found` được tạo dạng static.

**Lỗi còn tồn tại:** Không có lỗi TypeScript, lint hoặc build trong lần kiểm tra đó. `npm ls --depth=0` báo hai dependency extraneous như đã ghi ở bảng vấn đề.

**Công việc tiếp theo:** Chuẩn hóa tài liệu Phase và chuẩn bị Phase 1; chưa bắt đầu xây dựng giao diện.

### Cập nhật tài liệu thống nhất — 2026-11-20

**Công việc thực hiện:** Chuẩn hóa cách đánh số Phase theo PROJECT.md; cập nhật sơ đồ kiến trúc theo `src/`; bổ sung quy tắc hướng dẫn và prompt Phase 1.

**File đã tạo:** `AGENTS.md`.

**File đã chỉnh sửa:** `docs/ARCHITECTURE.md`, `docs/PROGRESS.md`, `.codex/rules.md`, `docs/prompts/phase-01.md`.

**Kết quả:** Tài liệu thống nhất phạm vi Phase 0, 0.5 và Phase 1 trở đi. Chưa thay đổi mã ứng dụng hoặc bắt đầu triển khai Phase 1.

**Lỗi còn tồn tại:** Các thay đổi chưa commit có từ trước trong `package.json`, `package-lock.json`, `src/app/layout.tsx` và cấu trúc sườn; cần giữ nguyên khi triển khai.

**Công việc tiếp theo:** Chờ xác nhận để bắt đầu Phase 1 theo `docs/prompts/phase-01.md`.

### Phase 1 — Phần 1: Nền màu sắc và kiểu chữ — 2026-11-20

**Công việc thực hiện:** Xác nhận Mantine đã có sẵn; tạo theme Mantine và CSS variables cho palette xanh dương, nền trắng ấm, chữ, bo góc và bóng đổ. Chuyển kiểu chữ sang font hệ thống, không thêm thư viện hoặc tải font ngoài. Loại bỏ chế độ tối tự động khỏi CSS toàn cục và stylesheet trang mẫu để trang hiện tại dùng được theme nền.

**File đã tạo:** `src/styles/variables.css`, `src/styles/theme.ts`.

**File đã chỉnh sửa:** `src/app/layout.tsx`, `src/app/globals.css`, `src/app/page.module.css`, `docs/PROGRESS.md`.

**Kết quả:** `npx tsc --noEmit`, `npm run lint` và `npm run build` thành công. Build lần đầu trong sandbox gặp `spawn EPERM`, chạy lại ngoài sandbox thành công. Dev server sẵn có tại `http://localhost:3000` trả HTTP 200. Nội dung trang chủ vẫn là mẫu Next.js; chưa triển khai Header, Footer, Navbar hoặc trang chủ cửa hàng. Chưa kiểm tra trực quan trên thiết bị desktop/mobile.

**Lỗi còn tồn tại:** Không có lỗi TypeScript, ESLint hoặc build. Cần người dùng xem phần nền trước khi làm tiếp.

**Công việc tiếp theo:** Chờ người dùng kiểm tra nền màu và kiểu chữ; sau đó mới làm Header, Footer và điều hướng.

### Phase 1 — Phần 2: Header, điều hướng, Footer và bố cục — 2026-11-20

**Công việc thực hiện:** Tạo Header có menu theo PROJECT.md, khu vực điều hướng Tài khoản/Giỏ hàng, Footer với giới thiệu và thông tin liên hệ dạng thông báo chưa có dữ liệu chính thức, cùng layout dùng chung. Thêm nội dung trang chủ tối thiểu để xem bố cục; không thêm tính năng kinh doanh. Thêm media queries cho menu và Footer ở màn hình nhỏ, cùng chú thích tiếng Việt về cấu trúc và responsive.

**File đã tạo:** `src/constants/site-navigation.ts`, `src/components/layout/site-header.tsx`, `src/components/layout/site-header.module.css`, `src/components/layout/site-footer.tsx`, `src/components/layout/site-footer.module.css`, `src/components/layout/site-layout.tsx`, `src/components/layout/site-layout.module.css`.

**File đã chỉnh sửa:** `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/page.module.css`, `docs/prompts/phase-01.md`, `docs/PROGRESS.md`.

**Kết quả:** TypeScript, ESLint và production build thành công. `http://localhost:3000` trả HTTP 200 và HTML có Header, nội dung giới thiệu cùng Footer. CSS có breakpoint tablet/mobile. Đã chụp ảnh desktop và mobile bằng Chrome; desktop hiển thị đầy đủ, ảnh mobile bị cắt ở cạnh phải nên cần kiểm tra trực tiếp trong trình duyệt để xác nhận viewport responsive.

**Lỗi còn tồn tại:** Ảnh mobile headless bị cắt cạnh phải; chưa kết luận được đây là giới hạn viewport chụp hay lỗi responsive. Các liên kết điều hướng trỏ đến route dự kiến chưa có trang nên hiện chưa dùng được như trang chức năng; đây là công việc của Phase sau. Cần người dùng kiểm tra giao diện trên trình duyệt trước khi Phase 1 được chốt hoàn toàn.

**Công việc tiếp theo:** Người dùng kiểm tra giao diện desktop/mobile tại `http://localhost:3000`; chưa chuyển Phase cho tới khi nhận phản hồi.

### Phase 1 — Thống nhất font chữ — 2026-11-20

**Công việc thực hiện:** Dùng Arial làm font-family duy nhất cho nội dung, tiêu đề, Header, Footer và Mantine; bỏ font Georgia riêng ở tiêu đề.

**File đã tạo:** Không có.

**File đã chỉnh sửa:** `src/styles/variables.css`, `src/styles/theme.ts`, `src/components/layout/site-header.module.css`, `src/components/layout/site-footer.module.css`, `src/app/page.module.css`, `docs/PROGRESS.md`.

**Kết quả:** Không còn khai báo font heading riêng. TypeScript, ESLint và production build thành công; lần build trong sandbox gặp `spawn EPERM` và chạy lại ngoài sandbox thành công.

**Lỗi còn tồn tại:** Chưa có kiểm tra trực quan mới sau thay đổi font.

**Công việc tiếp theo:** Xem lại tiêu đề “Chào mừng đến với Crochet Shop” trên trình duyệt.

### Phase 2 — Giao diện trang chủ — 2026-11-22

**Công việc thực hiện:** Tách trang chủ thành các section Banner, danh mục, sản phẩm nổi bật/mới, ưu đãi, bài học, Chart và Chartbox AI. Tách dữ liệu minh họa khỏi component, dùng Mantine và CSS Modules. Giữ nguyên liên hệ trong Footer và các thay đổi có sẵn khác.

**File đã tạo:** `src/constants/home-page-data.ts`; `src/components/home/home-page.tsx`, `home-page.module.css`, `section-heading.tsx`, `home-hero.tsx`, `home-categories.tsx`, `home-products.tsx`, `home-promotion.tsx`, `home-tutorials.tsx`, `home-charts.tsx`, `home-chartbox.tsx`.

**File đã chỉnh sửa:** `src/app/page.tsx`, `src/app/page.module.css` (đã bỏ stylesheet mẫu không còn dùng), `docs/ARCHITECTURE.md`, `docs/PROGRESS.md`.

**Kết quả:** `npx tsc --noEmit`, `npm run lint` và `npm run build` thành công. Build phát hiện lỗi prerender do truyền `next/link` vào prop component của Mantine; đã đổi sang anchor Mantine và build lại thành công. `http://localhost:3000` trả HTTP 200 và HTML có đủ tiêu đề các section.

**Lỗi còn tồn tại:** Chrome headless không khởi động được để chụp ảnh kiểm tra trực quan. Các liên kết đến sản phẩm, bài học, Chart và Chatbox trỏ tới route thuộc Phase sau nên chưa có trang đích.

**Công việc tiếp theo:** Người dùng xem giao diện responsive; tiếp tục các route người dùng khi được yêu cầu.

---
**Lưu ý:** Cập nhật tài liệu này dựa trên kết quả thực tế. Không đánh dấu hoàn thành chức năng chưa được triển khai và kiểm tra.

### Cải tiến nhập sản phẩm và giao diện cửa hàng — 2026-11-24

**Công việc thực hiện:** Thêm lựa chọn nhanh nhiều màu bằng swatch tròn kèm mã HEX và chip chất liệu trong form Admin; vẫn cho nhập tay và lưu vào các trường `colors`, `material` hiện có. Tinh chỉnh lưới sản phẩm, bộ lọc và bố cục giỏ hàng cho màn hình hẹp.

**Kiểm tra:** `npx tsc --noEmit`, `npm run lint`, `git diff --check` và production build thành công. Build lần đầu trong sandbox gặp `spawn EPERM` ở bước TypeScript; chạy lại ngoài sandbox thành công. Không thay đổi cấu trúc CSDL. Chưa kiểm tra trực quan trên thiết bị/trình duyệt.

### Bảng quản lý sản phẩm Admin — 2026-11-24

**Công việc thực hiện:** Thay danh sách thẻ Admin bằng bảng tên/giá/danh mục/tồn kho/trạng thái; thêm sửa qua hộp thoại, tìm theo tên/slug, lọc danh mục/trạng thái và sắp xếp theo tên/giá/tồn kho/ngày cập nhật. Truy vấn Admin phân trang 500 bản ghi để không giới hạn ở 200; thao tác xóa tiếp tục là ẩn mềm nhằm giữ dữ liệu và liên kết đơn hàng.

**Kiểm tra:** TypeScript, ESLint, `git diff --check` và production build thành công. Build trong sandbox gặp `spawn EPERM`; chạy ngoài sandbox thành công. Chưa xác minh CRUD với tài khoản Admin và CSDL thật hoặc kiểm tra trực quan trên trình duyệt.

### Tách trang thêm sản phẩm và cố định bố cục Admin — 2026-11-24

**Công việc thực hiện:** Chuyển form tạo sản phẩm sang `/admin/products/new` và thêm liên kết riêng trong sidebar. Khung Admin chiếm viewport; sidebar và vùng nội dung cuộn độc lập, menu chuyển thành lưới trên màn hình hẹp.

**Kiểm tra:** TypeScript, ESLint, `git diff --check` và production build thành công. Build trong sandbox gặp `spawn EPERM`; chạy ngoài sandbox thành công. Chưa kiểm tra trực quan trên các kích thước màn hình thật.

### Danh mục lựa chọn nhanh sản phẩm — 2026-11-24

**Công việc thực hiện:** Thêm bảng `product_attribute_options` qua migration mới để lưu tên/mã HEX màu và tên chất liệu; form thêm/sửa tải lựa chọn từ CSDL và có nút thêm nhanh, lưu xong tự chọn màu/chất liệu vừa tạo. Server Action yêu cầu Admin, kiểm tra tên/mã màu và xử lý trùng tên. Bảng chỉ cấp quyền qua server service role; dữ liệu sản phẩm đang có không bị sửa.

**Kiểm tra:** TypeScript, ESLint, `git diff --check` và production build thành công. Build trong sandbox gặp `spawn EPERM`, chạy lại ngoài sandbox thành công. Lúc ghi nhận, migration chưa được áp dụng lên Supabase.

**Cập nhật 2026-11-24:** Sau lỗi trang Admin do thiếu bảng, áp dụng migration `202611240001_product_attribute_options.sql` lên Supabase production đã liên kết. Xác nhận migration local/remote đồng bộ và bảng có 12 màu, 8 chất liệu. Không sửa dữ liệu sản phẩm hiện hữu.

### Liên kết Admin trên Header — 2026-11-24

**Công việc thực hiện:** Header kiểm tra phiên Auth và role/trạng thái hồ sơ hiện tại phía server; chỉ Admin đang hoạt động thấy nút vào `/admin`. Không dùng role phía client và vẫn giữ kiểm tra quyền ở layout/server actions.

**Kiểm tra:** TypeScript, ESLint, `git diff --check` và production build thành công. Build trong sandbox gặp `spawn EPERM`, chạy lại ngoài sandbox thành công.

### Quản lý danh mục Admin — 2026-11-25

**Công việc thực hiện:** Thay danh sách danh mục dạng thẻ bằng bảng dữ liệu thật có ID, tên/slug, ảnh, mô tả, số sản phẩm, trạng thái và ngày tạo; thêm tìm kiếm, lọc trạng thái, phân trang, modal thêm/sửa, bật/tắt và xóa có xác nhận. Server kiểm tra FK/số sản phẩm trước khi xóa và kiểm tra trùng slug. Schema hiện không có `parent_id`, nên không triển khai danh mục cha/con và không sửa cấu trúc CSDL.

**Kiểm tra:** TypeScript, ESLint, `git diff --check` và production build thành công. Build sandbox gặp `spawn EPERM`, chạy lại ngoài sandbox thành công. Chưa ghi/sửa/xóa danh mục trên CSDL production.

### Quản lý bài hướng dẫn móc len Admin — 2026-11-25

**Công việc thực hiện:** Thay trang bài hướng dẫn cũ bằng danh sách bảng có tìm kiếm, lọc chủ đề/cấp độ/trạng thái và phân trang; thêm modal tạo/sửa với slug tự tạo, nội dung, nguyên liệu, dụng cụ, các bước có thể đổi thứ tự và ảnh riêng, video, liên kết Chart, xem trước và trạng thái nháp/đã xuất bản/đã ẩn. Ảnh mới tải qua Route Handler chỉ dành Admin lên Supabase Storage. Trang khách đọc bài đã xuất bản, tăng lượt xem và hiển thị Chart liên kết. Thao tác xóa là ẩn mềm nhằm giữ dữ liệu liên quan.

**Đối chiếu schema:** CSDL hiện có `lessons`, `charts`, `lesson_favorites` và `lesson_comments`, không có `tutorials`, `tutorial_steps` hay `tutorial_media`. Tái sử dụng `lessons` với `materials`/`steps` JSONB, thêm `publication_status`, `view_count` và bảng nối `lesson_chart_links` bằng migration mới; không tạo lại dữ liệu/bảng nội dung và không áp dụng migration lên Supabase từ lượt này. Nội dung khách hàng được đồng bộ qua bảng `lessons` hiện dùng.

**Kiểm tra:** `npx tsc --noEmit` và `npm run lint` thành công. Cần chạy tuần tự migration `202611250004_tutorial_management.sql` và `202611250005_tutorial_media.sql` trước khi mở các trang này trên Supabase. Chưa xác minh CRUD trên Supabase thật.

### Quản lý video hướng dẫn móc len Admin — 2026-11-25

**Đối chiếu schema:** Các migration trước chỉ có `video_url` trên `lessons` và `charts`; không có bảng `tutorial_media`. Không thay thế hoặc di chuyển các URL đang dùng. Tạo `tutorial_media` bằng migration mới để lưu metadata video riêng, liên kết tùy chọn tới `lessons`, trạng thái, thời lượng, thumbnail và nguồn YouTube/Supabase Storage; policy RLS chỉ cho khách đọc video đã xuất bản gắn với bài học đã xuất bản.

**Công việc thực hiện:** Trang Admin có bảng danh sách, tìm theo tiêu đề, lọc chủ đề/cấp độ/trạng thái, phân trang, thêm/sửa/xóa xác nhận và modal phát thử. Video YouTube được kiểm tra host/ID rồi chuẩn hóa embed; video MP4/WebM tải trực tiếp lên Supabase Storage bằng signed upload token giới hạn cho một object, giới hạn 250 MB, kiểm tra MIME/kích thước/chữ ký tệp trước khi lưu. Metadata có ảnh thu nhỏ, mô tả, thời lượng và liên kết bài hướng dẫn. Trang bài học khách hàng hiển thị video liên kết đã xuất bản.

**Kiểm tra:** `npx tsc --noEmit`, `npm run lint`, `git diff --check` và `npm run build` thành công. Cần chạy migration `202611250005_tutorial_media.sql` để tạo bảng và hai bucket Supabase Storage. Chưa xác minh CRUD hoặc tải/phát video qua Supabase thật.

### Đồng nhất lưu trữ ảnh bài hướng dẫn — 2026-11-25

**Cập nhật:** Chuyển endpoint tải ảnh đại diện, ảnh từng bước và ảnh thu nhỏ video sang bucket Supabase Storage `tutorial-images`. Chuyển cả video MP4/WebM sang bucket `tutorial-videos`, tải bằng signed upload token; toàn bộ ảnh và video mới hiện dùng Supabase Storage. Route/API ký tải kiểm tra Admin phía server, giới hạn dung lượng, MIME và chữ ký tệp. Các URL media cũ trong CSDL không bị thay đổi để tránh làm hỏng nội dung đang dùng; chúng tiếp tục hoạt động cho tới khi được tải lại/chuyển riêng. Đã gỡ AWS SDK và biến môi trường R2 khỏi ứng dụng.

**Cấu hình cần thiết:** Migration `202611250005_tutorial_media.sql` tạo/cấu hình hai bucket public `tutorial-images` (5 MB, JPEG/PNG/WebP/GIF) và `tutorial-videos` (250 MB, MP4/WebM). Giới hạn toàn dự án Supabase Storage cũng phải cho phép video 250 MB. Upload dùng server-only Supabase Secret key để ký URL/token sau xác thực Admin; trình duyệt chỉ nhận signed token giới hạn tệp, không nhận service key.

**Kiểm tra sau khi thống nhất Supabase Storage — 2026-11-25:** `npx tsc --noEmit`, `npm run lint`, `git diff --check` và production build đều thành công. Chưa áp dụng migration hoặc thử signed upload với Supabase thật. Các URL media R2 đã lưu từ trước được giữ nguyên trong dữ liệu; cần chuyển riêng nếu muốn ngừng dịch vụ R2 hoàn toàn.

### Quản lý thư viện Chart Admin — 2026-11-25

**Đối chiếu cấu trúc:** Tái sử dụng bảng `charts`, `chart_favorites`, `lesson_chart_links` và `tutorial_media` hiện có trong dự án. Migration `202611250006_chart_library_management.sql` bổ sung metadata tác giả/nguồn/PDF/AI/lượt xem, bảng thư viện nhiều ảnh `chart_images`, hai bucket Supabase Storage và RPC ghi chart cùng ảnh/liên kết bài học. Ảnh đại diện chart cũ được đưa vào thư viện bằng URL hiện hữu; không di chuyển hoặc xóa tệp cũ. Không áp dụng migration lên Supabase trong lượt này.

**Đã triển khai:** Trang Admin kiểm tra quyền server, có tìm kiếm, lọc chủ đề/mức độ/trạng thái, sắp xếp, phân trang, thống kê lượt xem/yêu thích, thêm/sửa/xóa có xác nhận, tải nhiều ảnh và PDF qua signed upload token, xem trước, nguyên liệu/ký hiệu/hướng dẫn, tác giả/nguồn, liên kết bài học/video, xuất bản/ẩn. Chi tiết chart khách hàng hiển thị thư viện ảnh, PDF, liên kết video/bài học, tác giả/nguồn và thống kê. Chartbox nhận context từ chart đã xuất bản thông qua server, không tin nội dung chart gửi từ trình duyệt.

**Kiểm tra:** `npx tsc --noEmit`, `npm run lint`, `git diff --check` và `npm run build` thành công. Trong sandbox, tiến trình con của bước TypeScript trong build gặp `spawn EPERM`; chạy lại build với quyền chạy tiến trình con thì hoàn tất. Cần áp dụng migrations `202611250004_tutorial_management.sql`, `202611250005_tutorial_media.sql`, rồi `202611250006_chart_library_management.sql` theo thứ tự trước khi sử dụng trang quản trị trên Supabase. Chưa kiểm thử CRUD, upload, AI với Supabase/xAI thật.

### Quản lý khuyến mãi và mã giảm giá — 2026-11-25

**Đối chiếu schema:** Dùng lại `promotions` vì `orders.promotion_id` đang tham chiếu bảng đó; không tạo bảng master `coupons` trùng lặp. Migration `202611250007_coupon_management.sql` thêm giới hạn lượt/người, phạm vi sản phẩm/danh mục, bảng nối phạm vi và `coupon_usages`; backfill usage từ các đơn hàng cũ có mã. Migration chưa được áp dụng lên Supabase.

**Đã triển khai:** Admin có danh sách tìm kiếm/lọc/trạng thái/sắp xếp/phân trang, thống kê lượt dùng, tạo/sửa/vô hiệu hóa và chọn giảm phần trăm/số tiền, tối thiểu/tối đa, giới hạn, lịch và phạm vi áp dụng. Mã đang chạy được hiển thị ở trang chủ và khách có thể xem preview trong giỏ/checkout. Giá preview được tính trên server, còn checkout COD gọi RPC PostgreSQL nguyên tử để xác minh người dùng, tồn kho, thời hạn, phạm vi và giới hạn; máy chủ tính lại giảm giá, ghi đơn/chi tiết/lịch sử dùng, trừ kho và xóa đúng giỏ hàng đã chụp. Tất cả rollback khi thao tác thất bại. Service role không được gửi xuống trình duyệt.

**Kiểm tra:** `npx tsc --noEmit`, `npm run lint`, `git diff --check` và `npm run build` đều thành công. Build đầu tiên trong sandbox gặp `spawn EPERM` ở tiến trình TypeScript; chạy lại ngoài sandbox hoàn tất. Chưa chạy CRUD, checkout hoặc migration trên Supabase thật. Cần áp dụng migration sau các migration nền `202611250004`–`202611250006` (cùng schema gốc) trước khi dùng chức năng trên Supabase; kiểm tra kỹ môi trường đích và sao lưu trước khi áp dụng.

### Dashboard thống kê doanh thu và đơn hàng — 2026-11-25

**Đối chiếu schema:** Thống kê dùng `orders`, `order_items`, `products`, `categories`, `user_profiles`. Schema không có bảng `payments`; phương thức/trạng thái thanh toán lưu trong `orders.payment_method` và `orders.payment_status`. Migration `202611250008_admin_dashboard_analytics.sql` thêm index và RPC tổng hợp, không tạo bảng thống kê/snapshot. Doanh thu chỉ tính đơn `COMPLETED` + `PAID`, loại đơn hủy và trạng thái `REFUNDED`. Chưa có dữ liệu hoàn tiền một phần; lợi nhuận không tính vì không lưu giá vốn.

**Đã triển khai:** Dashboard Admin có kỳ hôm nay/7 ngày/30 ngày/tháng/năm/khoảng tùy chỉnh, so sánh kỳ liền trước, chỉ số tổng quan, biểu đồ doanh thu/đơn/trạng thái/danh mục/phương thức thanh toán, sản phẩm bán chạy/bán chậm/tồn thấp/hết hàng, khách mới/đã mua/top chi tiêu, đơn gần đây và CSV. Mantine Charts truy vấn qua RPC phía PostgreSQL; UI tự làm mới mỗi phút và có trạng thái tải/rỗng. CSV xuất số liệu cùng tên và tổng chi tiêu của top khách hàng, không xuất email/số điện thoại/địa chỉ.

**Kiểm tra:** `npx tsc --noEmit`, `npm run lint`, `git diff --check` và `npm run build` thành công; route `/api/admin/dashboard/export` có trong build. Chưa áp dụng migration hoặc kiểm tra bằng dữ liệu Supabase thật; cần áp dụng migration `202611250008_admin_dashboard_analytics.sql` sau khi xác minh schema và môi trường đích. Chức năng chỉ truy cập sau `requireAdmin`; RPC cũng kiểm tra hồ sơ Admin hoạt động.

### Rà soát toàn bộ trang quản trị — 2026-11-25

**Đã rà soát:** tổ chức `src/app/admin`, quyền tại layout/page/Server Actions/API, cách dùng Supabase service role, các migration/schema/RLS trong repository, CRUD và lọc/phân trang ở từng nhóm sản phẩm/danh mục/đơn hàng/người dùng/bài học/video/chart/khuyến mãi, luồng tồn kho và thống kê, trạng thái lỗi/rỗng, cùng CSS responsive Admin. Các trang, actions và route Admin được quét đều có `requireAdmin()` phía server. Service role chỉ nằm trong module server-only; `.env.local` không được commit. RLS/migration được rà soát ở mã nguồn, không truy cập hay sửa CSDL Supabase thật.

**Đã sửa:** thống kê chi tiêu trong quản lý người dùng chỉ cộng đơn `COMPLETED` và `PAID`; trước đó đơn chưa thanh toán hoặc đã hoàn tiền có thể bị cộng. Thêm migration `202611250009_admin_order_payment_integrity.sql` để hai RPC trạng thái đơn/thanh toán tự xác thực Admin đang hoạt động, chặn hủy đơn đã thanh toán trước khi ghi nhận hoàn tiền và chặn ghi nhận thanh toán cho đơn đã hủy. Giữ cập nhật tồn kho và lịch sử trạng thái trong cùng transaction. Migration chỉ thay function, không thay bảng hoặc đụng dữ liệu hiện có; chưa áp dụng lên Supabase.

**Kiểm tra:** `npx tsc --noEmit`, `npm run lint`, `git diff --check` và `npm run build` thành công. Build trong sandbox gặp `spawn EPERM` tại worker TypeScript; lần chạy được cấp quyền tiến trình hoàn tất đầy đủ.

**Vấn đề còn lại:** quản lý sản phẩm và người dùng hiện tải nhiều/toàn bộ dữ liệu rồi làm một phần tìm kiếm/lọc/phân trang trong ứng dụng; cần chuyển lọc và phân trang xuống Postgres khi số bản ghi tăng. Đếm sản phẩm theo danh mục và đếm yêu thích chart có truy vấn bổ sung theo từng bản ghi; dữ liệu lớn có thể cần RPC tổng hợp. Giao diện Admin đã có khung responsive và bảng cuộn ngang nhưng một số trang dùng Mantine, một số dùng CSS/native controls, nên chưa hoàn toàn đồng nhất. Không thể xác nhận trạng thái thực tế của RLS, migration, bucket Storage hay CRUD trên Supabase vì không kết nối CSDL thật trong lần rà soát này. Cần áp dụng các migration đang chờ theo đúng thứ tự ở môi trường đã xác minh, gồm migration `202611250009` sau `202611250008`, rồi kiểm tra tích hợp bằng tài khoản Admin/User riêng.

### Chuyển Chartbox AI sang Gemini — 2026-11-25

**Đã triển khai:** Thay tích hợp xAI bằng Gemini REST `generateContent` với model `gemini-3.8-flash`; key lấy từ `GEMINI_API_KEY` chỉ phía máy chủ. Giữ nguyên Route Handler, kiểm tra đầu vào, giới hạn yêu cầu, timeout và giao diện. Chuyển lịch sử assistant thành role `model`, ảnh PNG/JPEG thành `inline_data`, và cập nhật thông báo quyền riêng tư cùng tài liệu cấu hình.

**Cấu hình cần làm khi chuyển đổi:** Thêm `GEMINI_API_KEY` vào `.env.local` khi chạy local và biến môi trường Production/Preview tương ứng trên Vercel; sau đó khởi động lại ứng dụng hoặc redeploy. Không đưa key vào Git hoặc biến `NEXT_PUBLIC_*`. Tài liệu Gemini xác nhận endpoint `generateContent`, header `x-goog-api-key`, hỗ trợ nội dung ảnh inline và model stable được chọn. Tại thời điểm chuyển đổi, chưa gửi yêu cầu thật vì biến key chưa được cấu hình.

**Rà soát lỗi chatbot — 2026-11-25:** Xác nhận biến `GEMINI_API_KEY` có mặt và không rỗng mà không đọc/in giá trị. Một request hợp lệ đến `/api/chatbot` hết thời gian 45 giây và trả 504; log local cũng có phản hồi Gemini 503. Gọi thẳng Gemini từ môi trường kiểm tra cũng hết thời gian, nên chưa thể xác nhận key/model qua phản hồi thật. Thêm một lần retry giới hạn khi nhận 503 và thông báo riêng cho lỗi dịch vụ tạm quá tải; 429 quota và 504 timeout vẫn có thông báo riêng. `npx tsc --noEmit`, `npm run lint`, `git diff --check` đạt. Chưa chạy build trong lượt rà soát này.
### Tải video hướng dẫn qua Supabase Storage — 2026-11-27

Trang Admin tải MP4/WebM theo từng phần bằng TUS, hiển thị tiến độ và tự thử lại khi kết nối gián đoạn. Máy chủ vẫn kiểm tra quyền Admin và cấp token theo đường dẫn từng tệp.

Đã tải tệp kiểm tra hơn 6 MB lên bucket thật bằng token ký, xác nhận kích thước tệp từ URL công khai và xóa tệp kiểm tra. Dù bucket khai báo 250 MB, Supabase chấp nhận mở phiên tải 50 MB và trả HTTP 413 ở 51 MB. Biểu mẫu và API áp dụng mặc định 50 MB. Khi giới hạn toàn dự án được tăng trong Supabase, đặt `SUPABASE_STORAGE_GLOBAL_LIMIT_MB` theo giá trị mới rồi khởi động lại hoặc triển khai lại ứng dụng. Chưa kiểm tra biểu mẫu bằng phiên đăng nhập Admin trên trình duyệt.

### Nâng cấp giao diện cửa hàng và quản trị — 2026-11-27

Áp dụng bảng màu và typography chung, dùng Be Vietnam Pro qua `next/font`, thay banner bằng ảnh chụp có giấy phép, thêm tìm kiếm ở header, menu và bộ lọc dạng Drawer trên thiết bị hẹp. Dùng `next/image` cho ảnh cửa hàng, tối ưu ảnh Supabase công khai và hiển thị ảnh dự phòng khi lỗi. Quản trị dùng hệ thống màu, điều hướng thu gọn và trạng thái tải/lỗi chung.

Production build, TypeScript, lint và kiểm tra diff đều đạt. Chrome kiểm tra các trang công khai ở 12 độ rộng từ 320 đến 2560 px, xác nhận menu, Drawer bộ lọc và ảnh dự phòng hoạt động. Các trang yêu cầu đăng nhập được kiểm tra chuyển hướng. Chưa kiểm tra giao diện trong phiên đăng nhập Admin hoặc thao tác đặt hàng.

### Đồng bộ giao diện quản trị sản phẩm và danh mục — 2026-11-28

Ba trang Quản lý sản phẩm, Thêm sản phẩm và Quản lý danh mục dùng font Be Vietnam Pro, bảng màu và kiểu điều khiển chung của cửa hàng. Bảng ưu tiên thông tin cần để quản lý, còn slug và mô tả danh mục có thể chỉnh trong biểu mẫu. Biểu mẫu sản phẩm chia nhóm thông tin, giá và tồn kho, hình ảnh, hiển thị và thuộc tính.

Lint, TypeScript, kiểm tra diff và production build đều đạt. Chưa kiểm tra trực quan trong phiên đăng nhập Admin hoặc thực hiện thao tác ghi dữ liệu.
### Sửa lỗi phản hồi Chartbox AI — 2026-11-28

Gọi trực tiếp Gemini 3.8 Flash đã hết thời gian chờ, còn Gemini 3.5 Flash-Lite trả lời với cùng API key. Chartbox giữ 3.8 Flash làm model chính và thử Flash-Lite một lần khi model chính quá 12 giây, báo quá tải hoặc trả về nội dung rỗng. API chấp nhận lịch sử câu trả lời dài hơn 1.200 ký tự để người dùng tiếp tục hội thoại, đồng thời giữ giới hạn 1.200 ký tự cho câu hỏi.

Đã gửi hai lượt câu hỏi móc len qua API local với Gemini thật. Cả hai trả HTTP 200 và nội dung, kể cả lượt có lịch sử câu trả lời dài hơn 1.200 ký tự. TypeScript, lint và kiểm tra diff đạt. Chưa thử ảnh chart hoặc kiểm tra trên Vercel.

### Mở rộng khung hội thoại Chartbox AI — 2026-11-28

Tăng chiều rộng khung và chiều cao vùng tin nhắn theo kích thước màn hình. Giữ toàn bộ tin nhắn của cuộc trò chuyện đang mở và giữ vị trí đọc khi người dùng cuộn lên xem tin cũ.

TypeScript, ESLint cho component và kiểm tra diff đạt. Trang `/chatbot` trả HTTP 200 trên máy local. Chrome headless chưa mở được cổng kiểm thử nên chưa xác nhận trực quan trên desktop và mobile.

### Rà soát hiệu năng cửa hàng trên Vercel — 2026-11-28

Qua hai lượt đo trước khi sửa, trang chủ mất 1,88–3,70 giây đến khi nhận header, trang sản phẩm mất 0,87–1,53 giây. Phần banner trang chủ nay có thể hiển thị trong lúc dữ liệu các mục bên dưới đang tải. Danh sách và API sản phẩm gộp hai truy vấn nối tiếp thành một truy vấn nối danh mục đang hoạt động.

Ba lượt so sánh trên Supabase cho cùng kết quả. TypeScript, lint, production build và kiểm tra diff đạt. Bản production local tải trang chủ, trang sản phẩm và API sản phẩm, đồng thời chuyển khách chưa đăng nhập khỏi trang Admin. Chưa đo lại trên Vercel sau thay đổi hoặc đo luồng Admin có phiên đăng nhập.

Tách thêm các vùng chờ trên trang chủ để danh mục, sản phẩm nổi bật, sản phẩm mới, khuyến mãi và nội dung học móc có thể hiển thị theo tiến độ từng truy vấn. Bản production local xác nhận HTML có các vùng streaming riêng, API trả 2 sản phẩm và trang sản phẩm có đủ liên kết tương ứng. TypeScript, lint và build đạt.

### Cập nhật giao diện tài khoản — 2026-11-28

Trang đăng nhập và đăng ký khách hàng dùng chung bố cục có ảnh len và chuyển sang một cột trên màn hình nhỏ. Trang tài khoản làm nổi bật thông tin hồ sơ, Việt hóa vai trò và bổ sung nhãn trạng thái đơn đang chuẩn bị.

Production build, ESLint và kiểm tra diff đạt. HTTP local xác nhận đăng nhập, đăng ký và đăng nhập Admin trả 200, /account chuyển khách chưa đăng nhập sang trang đăng nhập. Chưa kiểm thử trực quan hoặc kiểm thử bằng phiên khách hàng đã đăng nhập.

### Skeleton và trạng thái cập nhật dữ liệu — 2026-11-28

Dùng Mantine Skeleton với lưới và khung ảnh hiện có cho trang chủ, danh sách và chi tiết sản phẩm, bài học và Chart, tài khoản, giỏ hàng, thanh toán và Tổng quan Admin. Luồng lọc danh sách dùng chuyển tiếp của App Router, giữ kết quả đang hiển thị và báo đang cập nhật. Tách lỗi truy vấn khỏi kết quả rỗng và cho thử lại với URL hiện tại.

Chrome 390 px với mạng 3G giả lập xác nhận khung ảnh sản phẩm 173 × 129,75 px, vị trí thẻ và giá trùng giữa skeleton và thẻ thật. Hai lượt lọc gửi liên tiếp giữ kết quả cũ trong khi chờ và hiển thị truy vấn mới nhất. Đã kiểm tra thử lại, ID sản phẩm trong biểu mẫu giỏ hàng và chuyển hướng khi gửi biểu mẫu mà chưa đăng nhập. HTTP local phân biệt đúng truy vấn thành công nhưng rỗng với truy vấn lỗi. TypeScript, ESLint, production build và kiểm tra diff đạt. Chưa kiểm tra thao tác ghi giỏ hàng hoặc đặt hàng trong phiên đã đăng nhập.

### Theo dõi, hủy và trả hàng — 2026-11-28

Admin có mục Chờ xác nhận với chuông đếm đơn và mục Quản lý đơn có bộ lọc trạng thái. Sau khi xác nhận, đơn chuyển sang mục Quản lý đơn. Khách có trang danh sách, chi tiết và lịch sử trạng thái của đơn mình, có thể tự hủy đơn chưa thanh toán khi đang chờ xác nhận, xác nhận đã nhận hàng hoặc gửi yêu cầu trả toàn bộ đơn sau khi nhận. Admin có thể hủy trước khi gửi, mở và xử lý yêu cầu trả hàng. Với đơn đã thanh toán, Admin ghi nhận hoàn tiền trước khi hủy hoặc hoàn tất trả hàng. Hủy đơn hoàn tồn kho trong cùng giao dịch. Hàng trả cần được kiểm tra trước khi nhập lại kho.

TypeScript, ESLint, production build và kiểm tra diff đạt. PostgreSQL cục bộ kiểm tra được quyền chủ đơn, lịch sử và lý do trả, chuyển trạng thái, hoàn tiền và chống hoàn tồn kho lặp. HTTP local xác nhận các trang đơn hàng chuyển khách chưa đăng nhập về trang đăng nhập. Hai migration `202611280001` và `202611280002` chưa áp dụng trên Supabase. Chưa kiểm tra giao diện trong phiên Admin hoặc khách đã đăng nhập.

# Crochet Shop

Website bán len và dụng cụ móc, kết hợp bài hướng dẫn, thư viện Chart và trợ lý Chartbox AI.

## Công nghệ

- Next.js App Router, React và TypeScript.
- Mantine UI, CSS Modules.
- Supabase PostgreSQL và Supabase Auth.
- Cloudflare R2 để lưu ảnh sản phẩm.
- xAI Responses API với Grok 4.7 cho Chartbox AI.

## Yêu cầu

- Node.js 20.9 trở lên.
- npm.
- Tài khoản Supabase; cấu hình Cloudflare R2 và xAI nếu cần dùng các chức năng tương ứng.

## Chạy trên máy phát triển

1. Cài dependency: `npm install`.
2. Sao chép `.env.example` thành `.env.local`.
3. Điền các giá trị cần thiết vào `.env.local`.
4. Chạy `npm run dev` và mở `http://localhost:3000`.

Không commit `.env`, `.env.local` hoặc giá trị API key. `.env.example` chỉ chứa tên biến và được phép đưa vào Git.

### Biến môi trường

| Biến | Nơi sử dụng | Chức năng |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Trình duyệt và máy chủ | URL project Supabase |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Trình duyệt và máy chủ | Publishable key; quyền dữ liệu vẫn do RLS kiểm soát |
| `SUPABASE_SECRET_KEY` | Chỉ máy chủ | Tác vụ quản trị, upload và đặt hàng; tuyệt đối không thêm tiền tố `NEXT_PUBLIC_` |
| `CLOUDFLARE_ACCOUNT_ID` | Chỉ máy chủ | Endpoint Cloudflare R2 |
| `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` | Chỉ máy chủ | Thông tin xác thực S3 của R2 |
| `R2_BUCKET_NAME` | Chỉ máy chủ | Bucket ảnh sản phẩm |
| `R2_PUBLIC_BASE_URL` | Chỉ máy chủ | Domain HTTPS công khai của bucket |
| `XAI_API_KEY` | Chỉ máy chủ | Gọi xAI Responses API từ `/api/chatbot` |
| `NEXT_PUBLIC_SITE_URL` | Máy chủ | URL dùng để tạo link callback email Supabase |

Chỉ cấu hình secret trong môi trường server của môi trường cần chạy; không dán secret vào mã nguồn, README, GitHub hay tin nhắn. Supabase Auth cần cho phép URL callback `/auth/callback` trên domain tương ứng.

## Kiểm tra và build

```bash
npx tsc --noEmit
npm run lint
npm run build
npm start
```

Hiện repository chưa có bộ kiểm thử tự động. Các kiểm tra luồng và trạng thái triển khai được ghi trong `docs/PHASE-11-REPORT.md` và `docs/PROGRESS.md`.

## Deploy trên Vercel

1. Đưa mã nguồn lên một Git repository được cấp quyền và import repository đó vào Vercel.
2. Giữ Root Directory tại thư mục chứa `package.json`; dùng lệnh build `npm run build`.
3. Cấu hình các biến Supabase bắt buộc. Thêm secret key, R2 và xAI chỉ khi bật các chức năng cần chúng.
4. Đặt `NEXT_PUBLIC_SITE_URL` thành domain production và thêm `https://<domain>/auth/callback` vào Supabase Auth Redirect URLs.
5. Deploy preview trước; xác minh đăng nhập, quyền USER/ADMIN, dữ liệu catalog, đơn hàng, upload R2 và Chartbox bằng tài khoản thử cùng dữ liệu được phép.
6. Chỉ promote production sau khi kiểm tra thành công. Không chạy migration hoặc ghi dữ liệu production khi chưa xác nhận schema và môi trường đích.

Route `/api/chatbot` kiểm tra đầu vào và gọi xAI ở server; giới hạn hiện tại là 8 request/phút/IP trong mỗi tiến trình. Dịch vụ triển khai nhiều instance nên thay rate limiter trong bộ nhớ bằng dịch vụ dùng chung.

## Tài liệu

- `docs/PROJECT.md`: mục tiêu, phạm vi và công nghệ.
- `docs/ARCHITECTURE.md`: cấu trúc và luồng hệ thống.
- `docs/DATABASE.md`: schema tham chiếu và ghi chú xác minh.
- `docs/PROGRESS.md`: trạng thái Phase.
- `docs/PHASE-11-REPORT.md`: kết quả kiểm tra, tồn đọng và điều kiện triển khai.

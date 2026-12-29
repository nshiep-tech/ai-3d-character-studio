# Đưa lên GitHub Pages

1. Tạo repo công khai `ai-3d-character-studio`, đẩy toàn bộ thư mục này lên nhánh `main`.
2. Vào Settings → Pages → Source, chọn GitHub Actions.
3. Workflow `deploy.yml` tự kiểm thử, build và công khai tại `https://<tên>.github.io/ai-3d-character-studio/`.

Chạy trên máy: cần Node 20 trở lên, `npm install`, `npm run dev`.

## Đăng trên Cloudflare (dùng được khi kho riêng tư)

1. Cloudflare, Workers & Pages, Create application, chọn kho này từ GitHub; chỉ cấp quyền cho đúng kho này.
2. Giữ tên `ai-3d-character-studio` (phải khớp `name` trong `wrangler.jsonc`), lệnh dựng `npm run build`, lệnh đăng `npx wrangler deploy`. Tắt Preview builds.
3. Thêm địa chỉ `https://....workers.dev` vào `ALLOWED_ORIGINS` trong `render.yaml` (cách nhau bằng dấu phẩy) thì phòng chơi chung mới nhận trang mới.
4. Trang mới và phòng chơi chung chạy ổn rồi mới chuyển kho sang riêng tư. Lúc đó GitHub Pages gói miễn phí ngừng, bỏ `.github/workflows/deploy.yml` hoặc chỉ giữ phần kiểm thử.

`public/_headers` là luật giữ tệp của Cloudflare. Địa chỉ thế giới là `/the-gioi`; `/the-gioi.html` tự chuyển sang.

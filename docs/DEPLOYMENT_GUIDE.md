# Đưa lên GitHub Pages

1. Tạo repo công khai `ai-3d-character-studio`, đẩy toàn bộ thư mục này lên nhánh `main`.
2. Vào Settings → Pages → Source, chọn GitHub Actions.
3. Workflow `deploy.yml` tự kiểm thử, build và công khai tại `https://<tên>.github.io/ai-3d-character-studio/`.

Chạy trên máy: cần Node 20 trở lên, `npm install`, `npm run dev`.

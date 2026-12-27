# Phòng nhiều người

NGUYỄN SỸ HIỆP - Trường Đại học Công nghệ Thông tin và Truyền thông, Đại học Thái Nguyên

Trang web ở GitHub Pages, máy chủ phòng (`server/`) ở Render, giọng nói qua LiveKit Cloud. Mỗi căn phòng tối đa 6 người.

## Bật máy chủ

1. LiveKit, Manage API keys: lấy địa chỉ `wss://...`, API Key, API Secret.
2. Mở https://render.com/deploy?repo=https://github.com/nshiep-tech/ai-3d-character-studio và điền năm ô:
   - ACCESS_CODE: mã vào phòng, tự đặt. HOST_CODE: mã chủ phòng, tự đặt, khác mã trên.
   - LIVEKIT_URL, LIVEKIT_API_KEY, LIVEKIT_API_SECRET: ba giá trị ở bước 1.
3. Máy chủ chạy xong thì ghi địa chỉ `https://....onrender.com` vào `public/online.json`.

Không đưa khóa LiveKit và hai mã lên GitHub hay vào chat.

## Chạy thử trên máy

`npm ci --prefix server`, `npm start --prefix server`, `npm run dev`, rồi mở `http://localhost:5173/?server=http://localhost:2567` ở hai cửa sổ.

## Đi chung trong thế giới anime

- Mở `the-gioi.html`, bấm "Cùng chơi", điền tên, chọn nhân vật, nhập mã vào phòng (cùng mã với hai căn phòng của studio). "Gửi link mời" tạo link mở thẳng hộp này. Ở studio cũng có lối sang: bảng tùy chỉnh, Căn phòng, Thế giới anime.
- Vào phòng thì đứng ở điểm hẹn trước cổng trường. Chọn địa điểm là tới ngay (tin `jump`), đi bộ thì máy chủ chặn tốc độ như thường.
- Dùng chung: buổi trong ngày, cửa và đèn (gửi bằng tin `layout`). Bạn bè hiện chấm xanh trên bản đồ. Cao độ không gửi đi, máy từng người tự tính từ địa hình và sàn nhà.
- Thế giới là phòng thứ ba, tên `world`, trên cùng máy chủ. `/health` liệt kê các phòng ở `spaces`; máy chủ bản cũ thì trang báo đang cập nhật.

## Cách hoạt động

- Mỗi máy tự điều khiển nhân vật của mình và gửi tư thế 15 lần mỗi giây; máy chủ chặn tốc độ quá mức, giữ ranh giới phòng, chỗ ngồi, công tắc đèn, tủ, cửa và ngày đêm.
- Giọng nói chỉ nối khi có từ hai người. Xa quá 15 m thì không nghe thấy, trong phòng ngủ thì luôn nghe được.
- Phần mạng và giọng nói lấy từ dự án Interactive 3D Campus của cùng tác giả, rút gọn lại.

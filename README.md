# AI 3D Character Studio

NGUYỄN SỸ HIỆP, Trường Đại học Công nghệ Thông tin và Truyền thông, Đại học Thái Nguyên

Nhân vật 3D trong lớp học đại học hoặc phòng ngủ, chạy hoàn toàn trên trình duyệt, điều khiển bằng tay hoặc câu lệnh tiếng Việt.

![Ảnh ứng dụng](docs/screenshots/man-hinh-chinh.jpg)

    npm install
    npm run dev      # chạy thử
    npm test         # kiểm thử
    npm run build    # tạo dist/

Đưa lên mạng: [docs/DEPLOYMENT_GUIDE.md](docs/DEPLOYMENT_GUIDE.md). Giấy phép: [docs/ASSET_LICENSES.md](docs/ASSET_LICENSES.md).

## Chế độ Siêu nhẹ (0.13.1)

Khi trình duyệt không dùng được card đồ họa (tên card là Microsoft Basic Render Driver, SwiftShader, llvmpipe), trang tự chọn mức "Siêu nhẹ": vật liệu đơn giản, không bóng đổ, không gương, phòng chỉ vẽ lại khi góc nhìn hoặc đồ đạc đổi (`src/core/Lite.js`). Có thể đổi tay trong phần Đồ họa của bảng điều khiển. Mức này chỉ áp dụng cho nhân vật kiểu anime.

## Bản 0.14.0

- Ngồi được dọc ba mép giường, nằm hoặc đọc sách ở hai bên giường. Chạm vào giường để chọn đúng chỗ. Chăn là tuỳ chọn, mặc định tắt.
- Máy quay có hai kiểu: đi theo nhân vật (Gần, Vừa, Xa, Bao quát) và đứng một chỗ. Xem `src/core/CameraRig.js`.
- Cửa phòng ngủ thông sang phòng học và ngược lại (`EXIT` trong `src/environment/Space.js`).

## Bản 0.16.0

- Cập nhật Hân theo bản mới của dự án Digital Human: da, bàn tay, cổ chân, gáy sửa lại; thêm xương phụ ở hông, gối, vai, khuỷu và hình sửa nách khi giơ tay (`Costume.bend`). Khoảng 67.100 tam giác.

## Bản 0.15.0

- Thêm nhân vật Hân, lấy từ dự án Digital Human (kho `xlths`, `viewer_nguoi/nguoi.glb`). Bản dùng ở đây đã giảm từ 176.800 xuống 66.700 tam giác. Cách dựng lại: `tools/han`.

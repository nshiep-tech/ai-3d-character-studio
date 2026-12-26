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

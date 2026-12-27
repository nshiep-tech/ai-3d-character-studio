# Thế giới anime 3D (trang the-gioi.html)

NGUYỄN SỸ HIỆP, Trường Đại học Công nghệ Thông tin và Truyền thông, Đại học Thái Nguyên

Chạy: `npm run dev`, mở `/the-gioi.html`. Trang studio (`index.html`) không đổi cách dùng.

## Quy ước

- Mét, +Y lên, +X đông, +Z nam. Toàn bộ bố cục ở `src/world/layout.js` (`MASTER_WORLD_LAYOUT`).
- Khu thử 60 x 60 m (x, z từ -30 đến 30) để nhẹ cho máy yếu. Bản rộng 8 khu nằm ở commit 8efdd1c.

## Module

| Mã | Nguồn | Gốc đặt (x, y, z), góc xoay |
| --- | --- | --- |
| bedroom | `environment/Bedroom.js` | (-18, 0,03, 8), 0° |
| classroom | `environment/Classroom.js`, bật `doorway` | (-19, 0,03, -17), -90° |
| auditorium | GLB giảng đường của Interactive 3D Campus | (0, 0, -18), 0° |
| empty-land | bãi đất trống 16 x 16 m để thử công trình mới | (18, 0, 15), 0° |

Thêm module mới: thêm một mục vào `MODULES` (kích thước, vị trí, điểm nối, tường, sàn) và một bộ nối trong `src/world/modules/` trả về `group, boxes(), interactions(), state(), tick(), setTime()`, rồi khai trong `LOADERS` của `manager.js`.

## Tệp

- `terrain.js` cao độ, `nav.js` va chạm, `props.js` vị trí nhà tạm, cây, cầu.
- `anime.js` chất liệu tô bóng kiểu hoạt hình, tán lá, cỏ, nước. `vista.js` cảnh nhìn xa: vịnh, xóm nhà, tàu, hải đăng, núi (chỉ để ngắm, không đi tới được).
- `scenery.js` hình cảnh ngoài trời, `sky.js` trời và ánh sáng, `manager.js` nạp module theo khoảng cách.
- Kiểm thử: `tests/world.test.mjs`.

## Giới hạn hiện tại

- Cảnh ngoài trời lấy cảm hứng không khí phim hoạt hình Nhật, tự vẽ bằng code, không dùng tài sản của phim nào.
- Nhà ở xa là hình đơn giản, nhìn gần sẽ thô.
- Ngồi, nằm, sắp xếp đồ, ra lệnh bằng chữ vẫn chỉ có ở trang studio.
- Bàn ghế trong lớp và đồ trong phòng ngủ là vật cản theo hộp; lớp học nhận ánh sáng ngoài trời nên khác trang studio.
- Trang thế giới một người, chưa nối phòng chung.
- Chưa đo tốc độ khung hình trên máy có card đồ họa và điện thoại thật.

# Thế giới anime 3D (trang the-gioi.html)

NGUYỄN SỸ HIỆP, Trường Đại học Công nghệ Thông tin và Truyền thông, Đại học Thái Nguyên

Chạy: `npm run dev`, mở `/the-gioi.html`. Trang studio (`index.html`) không đổi cách dùng.

## Quy ước

- Mét, +Y lên, +X đông, +Z nam. Toàn bộ bố cục ở `src/world/layout.js` (`MASTER_WORLD_LAYOUT`).
- Khuôn viên campus giữ nguyên tọa độ đã duyệt, chỉ tịnh tiến theo `CAMPUS_ORIGIN = (0, 0, -160)`.

## Module

| Mã | Nguồn | Gốc đặt (x, y, z), góc xoay |
| --- | --- | --- |
| bedroom | `environment/Bedroom.js` | (-20, 0,03, 0), 0° |
| classroom | `environment/Classroom.js`, bật `doorway` | (-68,6, 0,03, -222), -90° |
| auditorium | GLB giảng đường của Interactive 3D Campus | (0, 0, -230), 0° |
| empty-land | nền campus 240 x 180 m, còn 3 ô đất chưa xây | (0, 0, -160), 0° |

Thêm module mới: thêm một mục vào `MODULES` (kích thước, vị trí, điểm nối, tường, sàn) và một bộ nối trong `src/world/modules/` trả về `group, boxes(), interactions(), state(), tick(), setTime()`, rồi khai trong `LOADERS` của `manager.js`.

## Tệp

- `terrain.js` cao độ, `nav.js` va chạm, `props.js` vị trí nhà tạm, cây, cầu.
- `scenery.js` hình cảnh ngoài trời, `sky.js` trời và ánh sáng, `manager.js` nạp module theo khoảng cách.
- Kiểm thử: `tests/world.test.mjs`.

## Giới hạn hiện tại

- Nhà, cửa hàng, lầu, cổng là khối tạm (placeholder).
- Ngồi, nằm, sắp xếp đồ, ra lệnh bằng chữ vẫn chỉ có ở trang studio.
- Bàn ghế trong lớp và đồ trong phòng ngủ là vật cản theo hộp; lớp học nhận ánh sáng ngoài trời nên khác trang studio.
- Trang thế giới một người, chưa nối phòng chung.
- Chưa đo tốc độ khung hình trên máy có card đồ họa và điện thoại thật.

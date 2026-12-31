# Nhân vật chính

Chuẩn duy nhất là ảnh mẫu người dùng cung cấp ngày 31/12/2026. Chưa đưa vào thế giới; chờ người dùng duyệt trong phòng xem `nhan-vat.html`.

- Dựng lại mô hình: `python tools/heroine/build.py` (cần numpy, scipy, pillow, opencv-python-headless, scikit-image, fast-simplification) ra `public/models/nu-chinh.glb`.
- Đóng gói phòng xem thành một tệp: `node tools/heroine/goi.mjs <tệp ra>`.
- Nền kỹ thuật: khung xương, mặt, tay chân, nơ, giày từ mẫu VRoid (CC0) và động tác trong `anime.glb`; mặt đã nắn lại, mắt vẽ lại. Tóc, sơ mi, cổ áo, váy, thắt lưng, túi, móc mèo, hoa do `build.py` và `hair.py` sinh ra.
- Váy là vải mô phỏng (`src/heroine/skirt.js`), va chạm với đùi, bắp chân và mặt đất.
- Dáng riêng: `src/heroine/moves.js` (nhảy, ngồi, vẫy tay, chụp ảnh, chữ V, chống cằm).

## Cách đối chiếu
Dựng mô hình trong Blender (máy ảnh song song, không phối cảnh) ở bốn hướng Turnaround, đặt cùng tỉ lệ cao 1,655 m với ảnh mẫu, kẻ lưới 5 cm cho toàn thân và 1 cm cho mặt (gốc ở cằm), rồi chồng viền ảnh mẫu lên mô hình. Số đo lấy từ lưới: đầu, cằm, mắt, mũi, miệng trong `build.py` (`CROWN`, `CHIN`, `head`); bề rộng tóc theo độ cao trong `hair.py` (`YR`, `RX`, `RZ`).
Bóng toàn thân trùng ảnh mẫu (diện tích chung chia diện tích gộp): trước 83%, chếch 74%, nghiêng 78%, sau 83%. Hướng chếch thấp hơn một phần vì ảnh mẫu bước chân khác.

## Khác ảnh mẫu
- Đỉnh tóc còn nhiều nét mảnh hơn ảnh mẫu; mảng ánh tím nhạt hơn; đuôi tóc ít lọn cong rời hơn.
- Cổ áo rộng hơn; giày ít bóng hơn; túi vuông hơn.
- Ngồi: ảnh mẫu ôm gối; bản này ngồi quỳ, váy phủ đùi, để không lộ dưới váy.
- Túi: chữ ghi ba lô, mặt trước vẽ hai quai, mặt bên và mặt sau vẽ túi đeo một vai. Làm theo mặt bên và mặt sau.
- Tóc: chữ ghi thẳng, ảnh vẽ thẳng ở trên và gợn nhẹ từ vai xuống. Làm theo ảnh.
- Dáng chạy: tóc bay như ảnh, nhưng chân sau chưa co cao bằng.

## Nguồn từ ảnh mẫu
`tools/heroine/mau/mong-mat.png` cắt từ ô Details, dùng thẳng làm ảnh mống mắt.

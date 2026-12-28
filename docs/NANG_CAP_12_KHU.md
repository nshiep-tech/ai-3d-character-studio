# Nâng cấp mỹ thuật 12 khu

## Hiện trạng trước khi làm
- Three.js 0.180, không có mô hình tải về: địa hình, nhà, cây, nước, trời đều sinh bằng mã trong `src/world/`.
- Địa hình lưới 2 m (`terrain.js`), hình vẽ, mặt đường và va chạm đọc chung một mặt. Chín khu cộng bến cá, đường đèo, đài ngắm cảnh.
- Điểm yếu: trời nhạt, mây dẹt, cây tròn giống nhau, khu sau núi là rừng phẳng trống, chân đèo là mảng tường trơ. Phố và rừng vượt 600.000 tam giác trên điện thoại.

## Đã làm
| Phần | Cách làm | Tệp |
|---|---|---|
| Mây tháp | Đắp từng bông, lưu hướng mặt và độ khuất, tô một lần vào hộp trời mỗi khi đổi giờ | `clouds.js`, `sky.js` |
| Màu trời năm thời điểm | Xanh thẫm trên cao, mây ba nấc màu | `sky.js` |
| Bóng mây trôi, lá trong khi ngược nắng | Tính trong shader, không thêm lượt vẽ | `anime.js` |
| Cây | Anh đào có thân, cành, tầng hoa hở; mỗi cây một dáng; thân hai mức chi tiết | `scenery.js` |
| Biển | Khơi thẫm hơn, bớt ám màu trời | `anime.js` |
| Địa hình | Phố dốc xuống chắn tàu, đồi hoa cúc, vách thác, đường đông thoải lại | `terrain.js`, `layout.js` |
| Cảnh mới | Chắn tàu, thác và cầu ván, đồng lúa và nhà nông, đồi hoa cúc, quán ven biển, tường hồng, máy bay kéo vệt | `scenes.js`, `vista.js` |

## Số đo (trình duyệt giả lập iPhone 13, chưa tính lượt vẽ bóng đổ)
| Góc máy | Tam giác trước | sau | Lượt vẽ trước | sau |
|---|---|---|---|---|
| Nhà chính | 511.553 | 386.558 | 88 | 92 |
| Dân cư | 582.832 | 471.379 | 95 | 97 |
| Công viên | 534.974 | 431.268 | 97 | 105 |
| Phố thương mại | 1.130.012 | 598.405 | 193 | 188 |
| Trường học | 626.287 | 499.061 | 113 | 119 |
| Bờ sông | 673.989 | 547.865 | 144 | 153 |
| Vườn hoa | 743.021 | 534.691 | 173 | 174 |
| Đồi rừng | 812.196 | 477.803 | 83 | 105 |
| Bãi biển | 439.692 | 344.501 | 82 | 89 |
| Bến cá | 411.547 | 350.555 | 74 | 82 |
| Đường đèo | 534.890 | 393.189 | 84 | 93 |
| Đài ngắm | 517.123 | 368.099 | 73 | 87 |

Bộ nhớ đồ họa sau một vòng qua các khu: bản đủ 174 MB xuống 164 MB; bản nhẹ (`?nhe=1`) 143 MB. Mục tiêu 140 MB chưa đạt.

## Còn thiếu
- Chưa thử trên iPhone thật. Máy thật có vẽ bóng đổ nên nặng hơn bảng trên.
- Các bậc đá và lối xuống biển cũ còn dốc tới 49 %, lối rừng và lối hải đăng 55 đến 58 %.
- Nhà trong khu dân cư, cửa hàng trong phố vẫn dùng chung kiểu; mây chưa trôi.
- Ảnh so sánh cùng góc máy: `docs/screenshots/12-khu/`.

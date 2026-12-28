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

## Giai đoạn 2
| Phần | Cách làm | Tệp |
|---|---|---|
| Vùng không tới được | Hồ lớn, thác, cổng torii nước, đảo có chùa, lau sậy và hàng rào thay cho đất trống | `lake.js`, `vista.js` |
| Mây | Nhiều khối riêng, trôi, sinh ra và tan theo thời gian; mây cao đứng dạt khỏi núi Phú Sĩ | `clouds.js` |
| Cửa hàng, nhà, tàu | Mỗi loại một mặt tiền, có hàng bày bên trong; tàu có khoang, ghế, tay nắm, giá chuyển | `districts.js`, `storefront.js`, `homes.js`, `tram.js` |
| Vật dụng kể chuyện | Hơn 100 món chia cho 12 khu, có vật cản, kiểm bằng thử nghiệm | `detailplan.js`, `detail.js` |
| Cư dân | Quan hệ, lịch ngày thường và ngày nghỉ, dắt chó, chạy bộ, chờ tàu, phản ứng dây chuyền | `life/` |
| Tiếng bước chân, nhạc theo nơi | Mười hai loại mặt nền; hai bản nhạc tự viết, có chỗ chọn tệp riêng lưu trong trình duyệt | `ambience.js`, `music.js` |

Giữ nhẹ: cây, bụi, đá ngoài tầm mắt hoặc nhỏ hơn vài điểm ảnh thì khỏi vẽ (`crowd.js`); đỉnh trùng gộp lại, pháp tuyến và màu nén (`kit.js`); cư dân đứng xa gộp thành một lượt vẽ (`life/far.js`); người sau lưng máy quay không vẽ; điện thoại tự bớt người khi khung hình nặng, không dưới 5 người.

Đo cùng cách như bảng trên, **có cả cư dân**:

| Góc máy | Tam giác | Lượt vẽ |
|---|---|---|
| Nhà chính | 309.450 | 96 |
| Dân cư | 378.178 | 102 |
| Công viên | 372.183 | 136 |
| Phố thương mại | 497.000 đến 529.000 | 204 đến 226 |
| Trường học | 371.702 | 120 |
| Bờ sông | 361.403 | 131 |
| Vườn hoa | 395.759 | 123 |
| Đồi rừng | 361.772 | 103 |
| Bãi biển | 272.761 | 80 |
| Bến cá | 334.857 | 87 |
| Đường đèo | 320.003 | 91 |
| Đài ngắm | 295.263 | 83 |

Bộ nhớ đồ họa sau một vòng qua các khu: bản đủ 139 MB, bản nhẹ 116 MB (mục tiêu 140 MB). Ảnh cùng góc máy trước và sau: `docs/screenshots/12-khu/giai-doan-2-*.jpg` (trái là trước, phải là sau).

## Còn thiếu
- Chưa thử trên iPhone thật. Máy thật có vẽ bóng đổ nên nặng hơn bảng trên.
- Giữa phố, khi có cư dân đứng sát người chơi, số lượt vẽ có lúc lên 226, quá mức 220 một chút.
- Các bậc đá và lối xuống biển cũ còn dốc tới 49 %, lối rừng và lối hải đăng 55 đến 58 %.
- Giai đoạn 3: chất liệu, ánh sáng từng thời điểm, chuyển động.

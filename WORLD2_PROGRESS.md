# World 2: tiến độ
NGUYỄN SỸ HIỆP, Trường Đại học Công nghệ Thông tin và Truyền thông, Đại học Thái Nguyên

## Giai đoạn
| Giai đoạn | Trạng thái |
|---|---|
| 1. Khảo sát | Xong |
| 2. Quy hoạch | Xong: `docs/world2/quy-hoach.svg` |
| 3. Khu mẫu ICTU | Dựng xong, chờ duyệt mỹ thuật |
| 4. Các khu còn lại | Mới có địa hình, đường, khối nhà nền. Chưa làm chi tiết |
| 5. Thành phố sống | Một phần: sinh viên, xe, đèn đỏ trước cổng, thời tiết |
| 6. Hiệu năng | Đã đếm tam giác và lượt vẽ; chưa đo FPS trên máy thật |
| 7. Kiểm tra | 206 bài tự động; thử bấm trên Chromium giả lập máy tính và iPhone 13 |
| 8. Bản xem trước | Chưa đưa lên mạng |

## Đã chạy được
- Đi, chạy, nhảy, ngồi ghế, leo cầu thang C1, vào lớp học, hội trường, thư viện, căng tin; cửa thư viện tự mở.
- Tám thời điểm, sáu kiểu thời tiết, hồ soi cảnh, đường ướt, đèn tự bật.
- 12 sinh viên (điện thoại 6), nói chuyện được, che ô khi mưa. Xe đi bên phải, giữ khoảng cách, dừng đèn đỏ và dừng khi có người đứng trước.
- Nhiệm vụ "Ngày đầu ở ICTU" năm bước, xong thì mở cửa sân thượng C1.
- Bản đồ chạm để tới, bay ngắm, chụp ảnh. Sang World 2 từ World Atlas hoặc ga tàu; về bằng trạm xe buýt.

## Còn thiếu
- Khu 2 đến 12: chưa có chi tiết riêng, cửa hàng vào được, chợ đêm, công viên, nhà ga, tàu chạy.
- Xe chưa nhường nhau ở các ngã tư ngoài cổng trường. Chưa lái được xe. Chưa có phòng chung nhiều người ở World 2.
- Chưa có thang máy, mở khóa trang phục, NPC ngoài khu trường.
- Nhà phố ở xa còn lộ khối; luống chè mới là hình vẽ trên đất, chưa có cây chè thật.
- Bản đồ chưa tải theo ô: cả thành phố dựng một lần lúc mở, nhờ nhân bản và ba mức chi tiết nên nhẹ.

## Số đo (Chromium vẽ bằng CPU, không đại diện cho FPS thật)
Tam giác | lượt vẽ của một lượt vẽ chính, chưa tính bóng đổ và gương. Khi đứng cạnh hồ, tính cả bóng đổ và gương thì máy tính lên tới khoảng 1,8 triệu. Số điện thoại đo trước khi bớt vật trong gương.
| Góc | Máy tính | iPhone 13 giả lập |
|---|---|---|
| Cổng | 602.000, 336 | 385.000, 206 |
| Bờ hồ | 824.000, 403 | 441.000, 223 |
| Sân trường | 649.000, 323 | 402.000, 205 |
| Hành lang tầng 5 | 795.000, 367 | 399.000, 200 |
| Đường phố | 699.000, 258 | 341.000, 147 |
| Đài quan sát | 637.000, 351 | 558.000, 320 |

Dữ liệu tải lúc mở: khoảng 7,6 MB với nhân vật nữ chính (mục tiêu dưới 15 MB), phần lớn là mô hình nhân vật.

## Lệnh
- Xem: `npm run build && npm run preview`, mở `/thanh-pho.html`. Bản nhẹ: thêm `?nhe=1`.
- Chụp kiểm tra: `node tools/chup_world2.mjs <thư mục> ho=-44,33,2.4,0.04,5,sunset`. Vẽ lại quy hoạch: `node tools/world2_docs.mjs`.

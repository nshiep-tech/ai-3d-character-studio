# Báo cáo: bộ não chung của cư dân

NGUYỄN SỸ HIỆP, Trường Đại học Công nghệ Thông tin và Truyền thông, Đại học Thái Nguyên. Ngày 28/12/2026.

## Kết luận

- Mô hình được dùng: **"Đầy đủ, học thêm giao tiếp"** (`full_ban`, hạt 0), 12.529 tham số, tệp 105 KB.
- Lần huấn luyện đầu (9 cấu hình x 3 hạt trên Kaggle) **không cấu hình nào đạt**: mọi bản đều trượt tiêu chuẩn trò chuyện. Bản đang dùng là kết quả học tiếp, đạt 10/10 tiêu chuẩn đặt trước.
- Tiêu chuẩn không bị nới. Lần chấm chốt dùng bản đồ chưa từng dùng (hạt 110000 trở lên), chấm một lần sau khi đã chốt cấu hình.

## Vì sao không lấy ngay bản đầu tiên

Bản "đầy đủ" thắng luật viết tay về thưởng, mục tiêu, đa dạng, tính cách, nhưng chỉ 85% lượt trò chuyện có bạn, luật đạt 98%. Ví dụ dễ hiểu: hai người cùng muốn tán chuyện mà mỗi người đứng một góc phố, chờ mãi rồi bỏ về.

Các bước sửa, tính cả bước hỏng, chọn trên bộ bản đồ riêng (hạt 40000):

| Cách học tiếp 100 vòng từ bản "đầy đủ" | Trò chuyện có bạn (hạt 40000) | Nhận xét |
|---|---|---|
| Chưa học tiếp | .78 | gốc |
| Phạt .5 khi ra chỗ vắng | .37 | hỏng: họ gần như bỏ trò chuyện |
| Phạt 1,0 | .10 | hỏng nặng hơn |
| Khen .4 khi có bạn | .84 | chưa đủ, tránh mưa kém đi |
| Khen .15, học theo luật .2 | .93 | gần đạt |
| **Khen .15, học theo luật .6** | **.96** | đạt mọi tiêu chuẩn trên bộ chọn, được chọn |
| Khen .25, học theo luật .9 | .97 | đạt, nhưng điểm thưởng mất nhiều hơn |

"Học theo luật" nghĩa là chỉ ở lúc trò chuyện và lúc trời mưa, mạng được nhắc làm giống luật viết tay; các việc khác tự học. Phần khen và phần nhắc chỉ có khi huấn luyện, phép chấm không đổi.

## Chấm chốt (hạt 110000, trung bình 3 hạt huấn luyện)

| Tình huống thường, 10 người | Ngẫu nhiên | Thời khóa biểu | Luật chấm điểm | Đầy đủ | **Đang dùng** |
|---|---|---|---|---|---|
| Thưởng mỗi nhịp | -.775 | -.710 | -.031 | .109 | **.051** |
| Hoàn thành mục tiêu | .33 | .04 | .82 | .90 | **.89** |
| Đa dạng giữa người với người | .22 | .04 | .18 | .23 | **.20** |
| Hợp tính cách | -.01 | .01 | .21 | .28 | **.28** |
| Tránh mưa | .31 | 1,00 | 1,00 | .98 | **1,00** |
| Trò chuyện có bạn | .33 | .55 | .98 | .80 | **.97** |

| Thưởng ở tình huống khác | Luật chấm điểm | Đầy đủ | **Đang dùng** |
|---|---|---|---|
| 20 người, bản đồ lớn | -.207 | .015 | **-.068** |
| 3 người | .158 | .154 | **.182** |
| Mưa bão nhiều | -.079 | .074 | **.029** |
| Năm ngày liền | -.029 | .165 | **.092** |

Cái giá phải trả: bản đang dùng có điểm thưởng thấp hơn bản "đầy đủ" ở hầu hết tình huống, đổi lại giao tiếp đúng hơn.

![So sánh lần chốt](world/bo-nao/so_sanh.png)

## Bỏ từng phần thì mất gì (Kaggle, hạt 70000, 3 hạt)

![Loại trừ](world/bo-nao/loai_tru.png)

- **Bỏ tính cách:** ai cũng giống ai, độ đa dạng từ .234 còn .077, hợp tính cách từ .270 còn .123.
- **Bỏ quan hệ:** trò chuyện có bạn từ .85 còn .62, vì không biết ở đâu có người.
- **Bỏ trí nhớ:** đổi trí nhớ gần như không làm đổi quyết định (.111 còn .013), lặp việc cũ nhiều hơn.
- **Bỏ GRU, dùng MAPPO, bỏ thưởng đa dạng:** khác nhau ít, nằm sát sai số giữa các hạt. GRU giúp ở tình huống ít người nhưng không phải phần quyết định.

![Đường học](world/bo-nao/duong_hoc.png)

## Cộng đồng 20 người, 6 ngày

| | Bạn thân mỗi người | Trong nhóm lớn nhất | Biết tin |
|---|---|---|---|
| Tính cách pha trộn | 10,6 | 98% | 100% |
| Toàn người kín đáo | 7,3 | 95% | 100% |
| Toàn người cởi mở | 16,2 | 100% | 100% |
| Cấm trò chuyện | 0 | 5% | 5% |

Người cởi mở hơn thì nhiều bạn hơn (tương quan .36). Bộ não mới khiến họ thân nhau nhiều hơn bản "đầy đủ" (10,6 so với 4,5 bạn): vui, nhưng dễ thành một nhóm lớn, ít nhóm riêng.

![Cộng đồng](world/bo-nao/cong_dong.png)

## Trong thế giới thật của trang web

Đo bằng đúng mã JavaScript, bản đồ thật, 20 cư dân, 5 ngày, 4 lần:

| | Bộ não tạm trước đây | **Bộ não mới** |
|---|---|---|
| Trò chuyện có bạn | 69% | **92%** |
| Thời gian có nhu cầu bị cạn | 29% | **16%** |
| Người không có bạn | 6,3 | **0,8** |
| Mục tiêu hoàn thành mỗi người mỗi ngày | 22,1 | 17,8 |

- Kết quả trên bản đồ thật thấp hơn trong phòng thí nghiệm (92% so với 97%).
- Thêm lớp chuyện làng (gia đình, giận hờn) thì trò chuyện vẫn 92%, nhu cầu cạn 16%, không ai cô đơn.
- Lớp chuyện làng và cốt truyện là luật viết tay, không do huấn luyện.

## Chi phí

- Huấn luyện: 27 lượt trên CPU Kaggle hết 5.361 giây (145 vòng mỗi lượt), không dùng GPU. Học tiếp chạy trên máy 4 nhân, khoảng 3 đến 4 phút mỗi lượt.
- Ra quyết định bằng PyTorch, một nhân: 3 người .13 ms, 10 người .15 ms, 20 người .18 ms mỗi nhịp.
- Trong trang web: nhịp 12 giây một lần, 20 người khoảng 5 ms (đo với bộ trọng số cùng kích thước). Chưa đo trên điện thoại thật.

## Giới hạn

- Môi trường đã được chỉnh sau khi xem các lần chấm thử (liệt kê trong `ai_lab/README.md`); tiêu chuẩn đạt thì giữ nguyên.
- Tiêu chuẩn so với một luật viết tay do cùng người viết. Ba hạt giống là ít, sai số chỉ mang tính tham khảo.
- Tiêu chuẩn trò chuyện chỉ áp cho tình huống thường. Ở nhóm 3 người, bản đang dùng đạt .84, thấp hơn luật (.91).
- Đây là nhân vật trò chơi: kết quả nói về quy tắc của mô phỏng, không phải bằng chứng về người thật.

Số liệu gốc: `ai_lab/ket_qua/`. Phim phát lại: [phat_lai.gif](world/bo-nao/phat_lai.gif).

# Nhật ký

- 24/12/2026: Phase 0, chọn Rocketbox; dựng nhân vật, lớp học, giao diện, điều khiển; MVP 0.1.0 chờ duyệt.
- 25/12/2026: bản 0.2, dựng lại theo ảnh mẫu: khớp 468 điểm mốc khuôn mặt, đồng phục ca-rô, tóc gợn sóng, lớp học và giao diện tối.

## 0.3.0 (25/12/2026)

- Mặt nghiêng: nắn chiều sâu theo đường viền ảnh mẫu, lệch trung bình giảm từ 2,53 mm xuống 0,53 mm. Giữ nguyên 24 morph.
- Tóc: lượn sóng theo lọn, mái mỏng hơn, lùi khỏi má, thêm ánh sợi tóc, không đâm vào áo ở lưng.
- Vải tay áo mịn hơn, hết khe da ở gấu áo trước, bảng bớt xanh.
- Bộ dựng trong `tools` chạy được từ kho, không còn đường dẫn riêng của máy.
- Thêm 6 kiểm thử cho file GLB.
- Đã thử rồi bỏ: là phẳng lưới tay áo (rách gấu áo).
- Công cụ ảnh sang 3D: chưa chạy được, máy dựng không có GPU và không tải được trọng số mô hình.

## 0.3.1 (25/12/2026)

- Váy thiết kế lại: cạp rời, 15 nếp gấp một chiều bản to, sọc be đôi dạng sợi dệt, xòe chữ A, xanh than ngả xám. Độ dài giữ ngang gối.

## 0.3.2 (25/12/2026)

- Tóc mỏng và sát đầu hơn; cạp váy ôm sát, váy bớt xòe, tay không chạm váy.
- Giày thêm đế dày và dây buộc; gấu tay áo may gọn; ánh sáng ban ngày dịu hơn.
- Độ dài váy và số đo cơ thể không đổi.

## 0.4.0 (25/12/2026)

- Bảng điều khiển ẩn/hiện được; nút con mắt ẩn toàn bộ giao diện.
- Nghe tiếng Việt bằng Web Speech API, đọc trả lời bằng giọng có sẵn của máy, cử động môi, phụ đề, tiếng bước chân.
- Bộ hội thoại chạy trong trình duyệt (`src/ai/Brain.js`), kiến thức ở `src/ai/Knowledge.js`: nhớ tên, tính toán, định luật Ôm, giờ, đố vui. Đây là luật viết sẵn, không phải mô hình ngôn ngữ.
- 15 hoạt ảnh mới, 6 kịch bản, tự có cử chỉ khi rảnh. Nén quaternion int16.
- Chưa thử micro và giọng đọc trên máy thật.

## 0.5.0 (25/12/2026)

- Trò chuyện tự do bằng Gemini (`src/ai/Gemini.js`): người dùng tự nhập khóa trên trang, khóa không nằm trong kho và chỉ gửi tới Google. Lệnh, tính toán, trí nhớ và câu an toàn vẫn xử lý tại chỗ. Lỗi hoặc hết lượt thì quay về bộ não có sẵn.
- Bản đồ nhỏ (`src/ui/MiniMap.js`): vị trí, hướng, camera, đích đến; chạm để đi tới.
- Chưa thử với khóa Gemini thật, chỉ thử bằng máy chủ giả lập.

## 0.6.0 (25/12/2026)

- Giọng nói Gemini 3.8 (Flash-Lite TTS, dự phòng Flash TTS), dùng chung khóa của người dùng; 5 giọng nữ để chọn; môi cử động theo âm lượng thật; nhớ tạm câu đã đọc để tiết kiệm lượt.
- Lỗi hoặc hết lượt thì tự chuyển về giọng của máy.
- Chưa thử với khóa thật, chỉ thử bằng máy chủ giả lập.

## 0.6.1 (25/12/2026)

- Sửa lỗi mất tiếng trên điện thoại: âm thanh được mở lại ở mọi lần chạm, không chờ vô hạn, phát được khi iPhone gạt im lặng (Safari có Audio Session), Android chưa liệt kê giọng vẫn đọc.
- Nút Thử âm thanh và dòng báo lý do khi không có tiếng.

## 0.6.2 (25/12/2026)

- Gemini: đổi sang `responseFormat`, bỏ `temperature`; bị chê định dạng thì dùng dạng tối giản, lỗi mô hình thì đổi mô hình; hiện mã lỗi thật; kiểm tra khóa bằng một câu thật.
- Trí nhớ dài hạn (`src/ai/Memory.js`): lưu trên máy, xem và xóa được, không lưu thông tin bí mật.
- Sửa camera chĩa vào thân khi nhân vật đứng lên lúc đang tự xoay hình.

## 0.7.0 (25/12/2026)

- Tủ đồ: 3 kiểu tóc, 5 màu tóc; sơ mi, áo len gi-lê, áo khoác; váy xếp ly, váy dài, quần dài; 2 kiểu kính; 2 kiểu giày; có hoặc bỏ nơ; đổi màu. Lưu trên máy. Món ngoài bộ mặc định nằm trong `tu-do.glb` (1,3 MB), chỉ tải khi cần.
- Đổi đồ bằng lời: "đeo kính vuông", "mặc áo len", "buộc tóc đuôi ngựa".
- Sắp xếp phòng: nhìn từ trên xuống, kéo để dời, xoay, cất, thêm 10 loại đồ (tối đa 24 món), hoàn tác, về mặc định. Vùng va chạm, đường đi và bản đồ nhỏ cập nhật theo.
- Không đặt được đồ đè lên nhau, lên nhân vật hoặc chắn chỗ ngồi chính. Bàn chính cố định vì tư thế ngồi khớp với nó.
- Còn hạn chế: cổ sơ mi hơi răng cưa ở mép áo khoác; vài nét đen mảnh ở cổ tay khi nhìn sát.

## 0.7.1 (25/12/2026)

- Gemini trả lời kém do cách nối: đang ưu tiên bản Lite (gần như không suy nghĩ), nhiều câu hỏi bị bộ não có sẵn trả lời thay, lời dẫn ép tối đa 3 câu, câu "không biết" cũ bị đưa lại vào lịch sử.
- Nay ưu tiên gemini-3.8-flash, chỉ lùi xuống khi hết lượt và báo rõ; câu hỏi thật luôn tới Gemini; giải thích dài hơn; nhớ 15 lượt; làm được yêu cầu nói vòng vo (thay đồ, đi lại).
- Sửa nhầm dấu: "từ từ" không còn bị hiểu là "tự tử", "hơn em" không bị hiểu là "hôn em".
- Chưa thử với khóa Google thật.

## 0.8.0 (25/12/2026)

- Thêm nhân vật anime, làm mặc định. Bản giống người thật giữ nguyên, đổi ở Nhân vật, Kiểu nhân vật.
- 63 động tác (trước là 27); cử chỉ khi nói chọn theo nội dung câu; tự đổi dáng đứng, dáng ngồi khi rảnh.
- Tóc và váy đung đưa bằng xương lò xo; váy tới gối, có hình dạng riêng để phủ đùi khi ngồi.
- Miệng đổi khẩu hình a, i, u, e, o theo tiếng nói; thêm nét mặt cười tươi, buồn.
- Hạn chế: bản anime chưa có áo khoác, quần dài, giày thể thao; mép dưới áo len có vệt tối nhỏ khi ngồi; khẩu hình theo độ to của tiếng, chưa khớp từng âm.

## 0.8.1 (25/12/2026)

- Giao diện điều khiển mới, nền sáng: khi đóng chỉ còn một thanh nhập; bảng mở ra có 5 mục theo việc cần làm (Hành động, Góc nhìn, Nhân vật, Trò chuyện, Cài đặt).
- Nút Dừng, nút Gửi và dòng trạng thái chỉ hiện khi cần.
- Camera lùi xa hơn ở cả sáu góc nhìn. Ảnh nét hơn ở mức Nhẹ và Vừa; bỏ hiệu ứng làm mờ nền bảng để nhẹ máy; mức đồ họa tự giảm không còn bị lưu lại.

## 0.9.0 (25/12/2026)

- Cây hành vi (Mistreevous 4.3.1, MIT) thay cho chọn ngẫu nhiên lúc rảnh. Định nghĩa cây ở `src/ai/Behavior.js`, biến `TREE`.
- Thứ tự ưu tiên: nhường người dùng, chú ý khi trò chuyện, đứng lâu về bàn, ngồi lâu đi lại, việc nhỏ hợp với chỗ đang ở.
- Việc tự làm bị bỏ ngay khi có lệnh, khi điều khiển tay hoặc khi sắp xếp phòng. Không gọi Gemini.
- Mục Cài đặt hiện nhánh đang chạy và lý do.

## 0.10.0 (26/12/2026)

- Thêm căn phòng thứ hai: phòng ngủ 5 x 6 x 2,9 m dựng theo ảnh mẫu, chọn ở Góc nhìn, Căn phòng. Lớp học giữ nguyên và vẫn là phòng mặc định.
- Hình khối tự dựng bằng Blender (`tools/bedroom`), khoảng 190 nghìn tam giác, nén còn 2,4 MB. Không dùng ảnh mẫu làm hình nền hay texture.
- Ánh sáng tính sẵn theo bốn nhóm (ngày, đêm, đèn vàng, đèn LED) rồi cộng theo trọng số, nên đổi ngày đêm và bật tắt đèn mượt.
- Tám góc phòng (phím 1 đến 8), bấm vào đèn, máy tính, cửa để bật tắt, bấm vào đồ vật để xem tên và nhìn gần, gương phản chiếu thật.
- Nhân vật ngồi được ở giường và bàn học; thêm câu lệnh về giường, gương, tủ áo, đèn, máy tính, cửa, ngày đêm; cây hành vi có thêm việc trong phòng ngủ.
- Hạn chế: đồ lớn trong phòng ngủ cố định vì ánh sáng đã tính sẵn, chỉ thêm và dời được đồ mới; ánh sáng căn phòng không đổi khi đẩy ghế hay mở cửa; rèm chưa kéo được; mức đồ họa Nhẹ tắt gương phản chiếu.

## 0.11.0 (26/12/2026)

- Vào cùng nhau: nhiều người thật chọn nhân vật, vào chung một phòng, thấy nhau đi lại và diễn động tác, chat, nói chuyện theo khoảng cách. Mã trong `src/online` và `server`, hướng dẫn ở `docs/NHIEU_NGUOI.md`. Chưa điền địa chỉ máy chủ thì studio chạy một mình như cũ.
- Bốn mẫu nhân vật chọn nhanh: Linh, Mai, Vy, An.
- Ngồi giường: dựng lại tư thế, bàn chân chạm sàn, gối khép, tay xếp trên đùi hoặc chống ra sau (trước đây hai cẳng chân bắt chéo, tay lơ lửng).
- Thêm nằm nghỉ, tựa giường đọc sách (có sách, chăn, lật trang), mở và đóng tủ quần áo; ruột tủ có quần áo treo, đồ gấp, giày, hộp. Tư thế mới dựng bằng động học ngược trong `src/character/Poses.js`.
- Hạn chế: chưa có nhân vật nam anime; các tư thế mới không phải mocap; hai người đi xuyên qua nhau được; mới thử hai người trên một máy với âm thanh giả lập.

## 0.12.0 (26/12/2026)

- Bàn tay: sửa lỗi lật ngược lòng bàn tay ở các dáng tự dựng, chia vòng xoay cổ tay cho cẳng tay, gập từng ngón riêng; cầm sách bằng ngón cái và bốn ngón đỡ bìa, trang sách quay về người đọc.
- Phòng ngủ: 14 món đồ dời, xoay, cất, lấy lại được; thêm ghế, tủ đầu giường, cây, tủ sách... Chỗ ngồi, chỗ nằm, vùng bấm và bản đồ đi theo đồ.
- Ghế đặt đâu ngồi đó, tối đa 4 ghế; kéo ghế về gần bàn thì tự vào chỗ học.
- Ánh sáng phòng trống tính riêng (`shell.py`, `shellmap.py`) để xóa bóng cũ nơi đồ vừa rời đi.
- Phòng nhiều người: cách bày dùng chung, giao thức 3; đồ đang có người dùng thì không dời được.
- Giới hạn: quầng đèn ngủ trên tường không đi theo đèn khi dời; bóng cũ trên thảm vẫn còn.
- Trang vẫn vào được máy chủ giao thức 2 (chưa cập nhật trên Render); khi đó phần sắp xếp chung tạm khóa. Render không tự cập nhật thì bấm Manual Deploy, Deploy latest commit.

## 0.13.0 (26/12/2026)

- Thêm nhân vật Ngọc, lấy từ `nu-3` ở nhánh `nhan-vat-nu-3` của Interactive 3D Campus: kính tròn, hai bím tóc, cardigan xanh ngọc. Tệp `public/models/ngoc.glb` chỉ tải khi có người chọn.
- `src/character/Costume.js`: gắn hình của nhân vật khác lên bộ xương sẵn có, dùng chung mọi động tác, thêm bím tóc đung đưa, vật cầm tay và nét mặt.
- Động tác riêng: chỉnh kính, đứng đọc sách, ghi chép, ôm sách, nhìn quanh.
- Giới hạn: Ngọc chưa thay từng món đồ được; dùng chung giọng nói và trí nhớ với Linh.

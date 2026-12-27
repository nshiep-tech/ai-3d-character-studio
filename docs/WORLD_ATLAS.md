# WORLD_ATLAS: bản đồ thế giới anime 3D

NGUYỄN SỸ HIỆP, Trường Đại học Công nghệ Thông tin và Truyền thông, Đại học Thái Nguyên

![Mặt bằng tổng thể](world/mat-bang.svg)

Bản vẽ sinh thẳng từ `src/world/layout.js` (`MASTER_WORLD_LAYOUT` 0.5.0). Đổi bố cục xong chạy `node tools/world_docs.mjs` để vẽ lại.

Đơn vị mét, +Y lên, +X đông, +Z nam. Vùng đi bộ x từ -108 đến 108, z từ -74 đến 98. Cao độ 0 là mặt phố.

## Chín khu

| Số | Khu | x | z | Cao độ | Công trình chính |
| --- | --- | --- | --- | --- | --- |
| 1 | Nhà chính | -104 đến -72 | -36 đến -4 | 0 | Nhà hai tầng mái ngói, sân vườn |
| 2 | Khu dân cư | -70 đến -24 | -66 đến -4 | 0 | 12 nhà, tường rào, bờ giậu, cột điện |
| 3 | Công viên Nhật Bản | -104 đến -50 | 4 đến 40 | 0 | Hồ, cầu gỗ vòng, đình |
| 4 | Phố thương mại | -48 đến 35 | 4 đến 40 | 0 | 16 cửa hàng, mái hiên, biển đứng |
| 5 | Đồi rừng | 57 đến 108 | -74 đến -4 | đỉnh +16 | Cổng torii, đường mòn, tháp ngắm cảnh |
| 6 | Trường học | -22 đến 35 | -70 đến -4 | 0 | Dãy ba tầng (lớp học nằm ở tầng một), tháp đồng hồ, hội trường là cánh tây, sân thể thao, bãi đất trống |
| 7 | Bờ sông | 35 đến 57 | -74 đến 43 | 0, nước -1,2 | Hai lối dạo, cầu đường chính, đập nhỏ |
| 8 | Ven biển và làng chài | -108 đến 108 | 43 đến 98 | thềm -3, biển -5 | Bốn tiểu khu ở dưới |
| 9 | Vườn hoa bốn mùa | 57 đến 104 | 4 đến 40 | 0 | Đài phun nước, chòi trắng, bốn luống hoa |

## Khu 8: ven biển

| Tiểu khu | x | z | Nội dung |
| --- | --- | --- | --- |
| A Bãi cát | -62 đến 36 | 62 đến 98 | Cát dốc nhẹ, bọt sóng, lối dạo ván gỗ, cánh cửa trên cát |
| B Bến cá | 57 đến 104 | 57 đến 98 | Mặt bến -3, chợ cá, 3 cầu tàu dài 19 m, 6 thuyền neo, đê chắn sóng |
| C Mũi hải đăng | -108 đến -64 | 46 đến 98 | Mặt đất +5, vách đá, đường mòn, hải đăng, nhà canh đèn |
| D Phố nhà ven biển | -62 đến 36 | 43 đến 62 | 8 nhà nhỏ, đường nhựa, đường tàu, hai đường ngang |

- Đường mép nước: hàm `shoreline(x)`, trong khu đi bộ z từ khoảng 72 đến 82. Ngoài x ±118 bờ vươn dần ra biển thành hai nhánh ôm vịnh.
- Ranh giới biển: người đi được lội tới nước sâu 0,25 m. Mặt biển vẽ tiếp tới z = 2000 nên liền với chân trời.
- Hải đăng: chân tại (-90, 77), thân và đèn cao 14,6 m, tia sáng quay khi tối.
- Đường ven biển: z = 53,5, rộng 5 m, qua sông bằng cầu riêng. Đường tàu: z = 59.

## Cách các khu nối nhau

- Đường chính z = 0 đi từ nhà chính qua khu dân cư, cổng trường, cầu sông, tới vườn hoa và chân đồi: trục đông tây để từ nhà tới được mọi khu trong phố.
- Ba đường xuống biển ở x = -46 (đường nhựa), x = 14 (lối đá, trục cảnh quan), x = -66 (từ công viên) để khu ven biển không bị tách rời.
- Hai lối ven sông nối phố với đường ven biển, để người đi dạo theo dòng nước tới cửa sông.
- Đường ven biển nối mũi hải đăng, làng, bãi cát và bến cá thành một tuyến.

## Bốn module có sẵn

Chỉ đổi vị trí đặt, giữ nguyên nội thất và tương tác.

| Mã | Khu | Gốc đặt (x, y, z), góc xoay |
| --- | --- | --- |
| bedroom | Ven biển, nhà bên biển | (-29, -2,7, 70), 180° |
| classroom | Trường học | (24, 0,03, -60,1), -90° |
| auditorium | Trường học | (-12,5, 0, -62), 0° |
| empty-land | Trường học | (27, 0, -20), 0°, ô 16 x 16 m |

## Ý đồ quy hoạch

- Trục cảnh quan x = 14: tháp đồng hồ, quảng trường, cổng trường, phố, lối ngắm biển, đường ven biển, bãi cát, cổng đỏ giữa nước. Đứng ở đâu trên trục cũng thấy hai điểm mốc hai đầu.
- Sân trường để mở: công trình dồn về phía bắc, phía trước là sân thể thao và hàng cây.
- Sườn dốc giữa phố và biển trồng cẩm tú cầu theo bậc, có lối ngắm biển chạy ngang phía trên.
- Mỗi khu một họ màu mái: dân cư xanh xám, phố màu ấm, ven biển đất nung. Anh đào chỉ trồng dọc trục, bờ sông và chỗ cần điểm nhấn.
- Đường phía đông nối phố chính với đường ven biển thành vòng khép kín.

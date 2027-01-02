# World 2 - Thành phố anime Việt Nam: kiến trúc
NGUYỄN SỸ HIỆP, Trường Đại học Công nghệ Thông tin và Truyền thông, Đại học Thái Nguyên

## Quyết định chính
- Trang riêng `thanh-pho.html` trong cùng repo và cùng bản dựng Vite. Đổi thế giới là đổi trang, nên máy trả hết bộ nhớ của thế giới cũ (cần cho iPhone). World 1 không tải tệp nào của World 2.
- Dùng lại từ World 1: nhân vật và tủ đồ (`avatar.js`), trời mây (`sky.js`), mưa, vũng nước, gương (`wet.js`), va chạm (`nav.js`), module lớp học và hội trường, động tác, giao diện kính.
- Nhân vật và trang phục lưu chung khóa `a3cs-wear-anime`. Chỗ đứng và nhiệm vụ của World 2 lưu khóa riêng `the-gioi-2:*`, không đụng tiến trình World 1.
- Không có tài nguyên tải thêm: địa hình, nhà, cây, xe, âm thanh đều sinh bằng mã. Vì vậy chưa cần KTX2, Draco hay lightmap.

## Tệp trong `src/world2/`
| Tệp | Việc |
|---|---|
| `plan.js` | Quy hoạch: 12 khu, đường, sông, cầu, tọa độ trường, điểm tới |
| `land.js` | Cao độ. Một lưới thưa dần (ô 2 m ở trường, 15 m ở rìa); hình vẽ và va chạm đọc chung nên không hở |
| `ground.js` | Màu đất, nhựa đường, gạch, đá, vạch sơn tính bằng công thức |
| `vn.js`, `house.js` | Tấm tranh vật liệu Việt Nam, biển hiệu, nhà ống ba mức chi tiết |
| `campus.js` | Trường ICTU, kèm vật cản, sàn, ghế, đèn |
| `city.js` | Khối nền các khu khác, cầu, đường ray, đài quan sát |
| `trees.js`, `fx.js`, `water.js` | Cây, cánh hoa, tia nắng, đèn, hồ và sông |
| `traffic.js`, `wheels.js`, `students.js` | Giao thông, xe, sinh viên |
| `quest.js`, `sound.js`, `main.js` | Nhiệm vụ, âm thanh, vòng lặp chính |

## Trường ICTU: thật và sáng tạo
Tham khảo ảnh công khai của trường tìm qua Bing (Dân trí, VnExpress, trang Facebook của trường, ảnh chụp trên cao). Chỉ nhìn để dựng, không chép ảnh vào dự án.
- Theo ảnh: hồ chữ nhật kè đá ở giữa; dãy C1 năm tầng màu kem có tháp cầu thang bên trái, nhà thấp nối bên cạnh và hàng cây lá kim; thư viện Phúc Giang mảng xanh navy, lam trắng; quả cầu lưới thép; chữ I.C.T.U; cổng cột gạch cam dầm xanh; ký túc xá mái ngói xanh.
- Sáng tạo: mọi kích thước, khoảng cách, hướng nhà, số phòng, nội thất thư viện, vị trí căng tin, nhà xe, sân bóng, trạm xe buýt, chữ trên biển quán, nhân vật và lời thoại. Chưa đối chiếu bản vẽ hay đo thực địa.

## Quay lại bản trước
World 2 nằm ở nhánh `world-2-thanh-pho`, `main` không đổi. Nếu đã gộp mà muốn bỏ: `git revert -m 1 <commit gộp>`. Muốn khóa tạm: đặt `open: false` ở dòng `thanh-pho` trong `src/world/title/worlds.js` và bỏ nút ở ga trong `src/world/main.js`.

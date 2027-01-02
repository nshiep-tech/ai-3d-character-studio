# Nhân vật chính

Chuẩn duy nhất là ảnh mẫu người dùng cung cấp ngày 31/12/2026. Chưa đưa vào thế giới; chờ người dùng duyệt trong phòng xem `nhan-vat.html`.

- Dựng lại mô hình: `python tools/heroine/build.py` (cần numpy, scipy, pillow, opencv-python-headless, scikit-image, fast-simplification) ra `public/models/nu-chinh.glb`. Sau đó chạy `python tools/heroine/guong.py vào.glb ra.glb` để nắn mặt, cằm, mắt theo bản vẽ ba hướng (chỉ nhận tệp mới từ `build.py`). Thớ tóc, nét và vệt sáng là tranh `public/models/nu-toc.webp`, tạo bằng `python tools/heroine/toc.py bản-vẽ.png public/models/nu-toc.webp` (chạy trước `guong.py` vì bóng mái trên trán lấy từ tranh này); hoa văn vành tai ở `tools/heroine/tai.webp`. Má bên xa nắn theo đường viền đo ở hai góc xoay 36,5 và 52,5 độ (chỉ dời theo chiều sâu, hình nhìn thẳng giữ nguyên); biến hình `MUI` nâng chóp mũi tối đa 4 mm khi nhìn chéo, `turn(camera)` trong `heroine.js` điều khiển, bằng 0 ở góc thẳng và góc nghiêng.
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

## Tóc và mặt lấy nét từ chính ảnh mẫu
- `tools/heroine/mai.py`: mái và đỉnh đầu là một lớp mỏng ôm đầu; nét vẽ lấy từ ô Happy của ảnh mẫu, chiếu lên lớp này theo góc máy đã khớp (7 mốc mặt, lệch tối đa 5,4 px). Đường đuôi mái dò tay trên lưới 5 px. Bên trái nhân vật ảnh mẫu bị khuất nên lấy đối xứng từ bên phải.
- Tóc sau lưng lấy màu và nét từ hình sau của Turnaround. Lọn mảnh và mặt trong dùng dải lọn cùng tông (`hair.paint`).
- Mắt nới cao 33%, hai đốm sáng và phần trên mống mắt tối như ảnh mẫu. Đầu tròn hơn, da ngả hồng.
- Góc nghiêng: đo trên lưới của hình nghiêng (1 px = 3,5 mm). Mắt và má lùi về sau theo khoảng cách tới giữa mặt (`head` trong `build.py`), mái và lọn ôm má lùi theo (`mai.lui`), chỉ dời theo chiều sâu nên nhìn thẳng gần như không đổi. Tóc bên lấy nét từ hình nghiêng của Turnaround.
- Dáng nghiêng (`tools/heroine/nghieng.py`, lớp `bangp`, `bangt`) đã thôi dùng: biến hình riêng làm mặt méo và mái đứt răng cưa khi xoay. Mọi góc nhìn dùng chung một khuôn mặt, một mái; viền mặt nhìn thẳng theo một đường cong liền (`vien` trong `build.py`).
- Tóc dài: `src/heroine/strands.js` dựng 900 sợi (điện thoại 560, sợi to hơn một chút) mọc từ xoáy trên đỉnh đầu, men theo sọ, phủ qua mép lớp mái rồi buông song song, ngọn chụm nhẹ và gợn từ vai. Trọng số xương trộn giữa các chỗ lân cận nên tóc bay thành một suối, không tách tảng. Khối tóc đặc cũ chỉ còn làm lót quanh đầu (`lining`) và hai lọn buông trước. Tóc không qua bước chỉnh màu toàn cảnh, vì bước đó dìm màu tối thành đen kịt.
- Tóc mái: `fringe` trong cùng tệp đặt 460 sợi (điện thoại 300) men theo lớp mái đã vẽ, chụm về đầu lọn, lấy màu từ chính ảnh mái nên kiểu mái không đổi.
- Còn lệch: nhìn chếch 38 độ mắt phía xa bị khuất một phần; lọn buông trước vai mảnh hơn mẫu; má và cằm chưa mềm bằng; miệng cười chưa có vệt răng; gió mạnh có sợi tóc vắt ngang cổ.
- Hunyuan3D-2mv chỉ dùng để xem khối tham khảo, không có phần nào của nó trong mô hình. Giấy phép của nó không cho dùng kết quả ở EU, Anh, Hàn Quốc.

## Kiểu tóc tùy chọn
- `Tóc lọn` (mặc định, khóa `anime`, dựng trong `src/heroine/mau.js`: mỗi lọn khai bằng hai mép đo trên bản vẽ ba hướng 1536x1024, 1 điểm ảnh = 0,68 mm, rồi áp lên khối tóc 3D; mái là một tấm liền, hình lọn cắt theo kênh trong suốt của tranh tóc; tranh ba hướng chiếu lên theo vị trí, chỗ giáp ranh ưu tiên hình cùng hướng nhìn; hoa cài dựng cùng chỗ) và `Tóc sợi` (khóa `soi`). Chọn ở Cài đặt, Nhân vật; lưu trong trang phục bằng khóa `mane`. 
- Hai kiểu dùng chung đường tóc, trọng số xương và gió nên chuyển động như nhau (`manga`, `ink` trong `src/heroine/strands.js`).

## Trong thế giới

- `the-gioi.html` dùng nữ chính làm nhân vật mặc định (`who: 'chinh'`); mỗi máy được chuyển một lần, sau đó giữ người đã chọn ở mục Nhân vật. Không tải được thì dùng Linh.
- `src/world/avatar.js`: mỗi nhân vật giữ các "thân hình" (`kits`), đổi tại chỗ bằng `_swap`. `HeroineBody` (`src/heroine/heroine.js`) là phần chung với phòng xem: màu, váy, gió, dáng nghiêng. `turn(camera)` gọi trước mỗi lần vẽ.
- Màu tóc trong thế giới giảm sắc tím vì nắng ở đó xanh hơn phòng xem.
- Ngồi ghế và cabin: `Skirt.seat` giữ gấu váy trên mặt ghế; đi xe: `Skirt.carry` dời váy theo xe.
- Mã `chinh` không nằm trong `WEAR.who` nên trang studio và bản cũ thấy mã này thì hiện Linh.
- Nút Hành động trên màn hình mở bảng `POSES` (đủ dáng của phòng xem) và `MOVES`. `NO_SKIRT` là các động tác không dùng cho nữ chính vì váy ngắn.

## Góc chéo và góc nghiêng theo tranh sáu góc

- Chuẩn đo: tranh sáu góc, 1 điểm ảnh = 0,4857 mm, góc máy 40,3 / 54,7 / 87 độ, gốc đo là tròng mắt gần. Lưới 5 điểm ảnh.
- `tools/heroine/toc_cheo.py tranh.png nu-toc.webp nu-toc-cheo.webp`: thớ tóc và đường cắt mái của ba góc (bảng `EDGE`, vành tai `TAI`).
- `mau.js`: `NAN`/`KHOP` nắn viền tóc theo góc máy (26 hàng x 3 góc); `faceInk` là nét hàm, bóng dưới hàm, nét mũi; hoa xoay theo máy. Chỉ dời ngang màn hình.
- `heroine.js` `turn(camera)`: góc máy `gocMay`, tai (`TAI_*`), tròng mắt (`NGANG_*`, `LIEC`), thái dương bên xa (`THAI_*`), mũi (`MUI`).
- `tools/heroine/mat_cheo.py tranh.png nu-chinh.glb nu-mat-cheo.webp src/heroine/mat-cheo.js`: mắt vẽ lại theo nét đo ở ba góc (bảng `E`), da quanh mắt lấy từ chính khuôn mặt, tai lấy từ tranh, độ sâu mặt `SAU`. Chạy lại mỗi khi `guong.py` đổi lưới mặt.
- `mau.js` `slantEyes`: lớp mắt và tai áp sát mặt. Khi chớp mắt, đổi nét hoặc ảnh chưa tải xong thì mắt 3D hiện thay (`moMat`); `heroine.js` tắt mắt 3D từ 31,5 tới 94,5 độ.
- `guong.py` bảng `NET`: biên dạng má, cằm, mũi, môi ở ba góc; biến hình `NET_40/55/87` tự lặp tới khi viền trùng. Góc thẳng không dùng các biến hình này.
- Nét viền mặt lùi 20 mm ra sau da khi nhìn chéo nên không đâm qua má.
- Chuyển tranh dứt khoát ở 33, 48, 65 và 94,5 độ (tóc, mắt, tai đổi cùng lúc, không mờ dần nên không chồng hình); ngoài khoảng đó dùng bản vẽ ba hướng.
- `heroine.js` `longMieng`: tấm đỏ ở giữa mặt, chỉ hiện khi há miệng và nhìn quá 62 độ. `lipInk`: nét nhân trung, chỉ hiện ở góc thẳng và góc ngang.
- Sai số đo lại: viền tóc trung bình 0,1 tới 0,3 mm; viền mặt trung bình dưới 0,1 mm, lớn nhất 0,7 mm trên lưới mặt.
- Góc máy tính theo hướng đầu, không theo hướng thân: khi đi, đứng thở, đầu quay lệch thân nên tính theo thân sẽ chọn nhầm bản vẽ tóc, mắt. Phải kiểm tra trong thế giới với hoạt ảnh đang chạy, không chỉ ở dáng nghỉ.
- `heroine.js` `clear`/`untuck`: cánh tay dang vừa đủ để bàn tay ở ngoài váy (`Skirt.hull`). `_part`/`_sides`: chỗ tay vung ngang mái tóc thì tóc dồn vào giữa lưng (`NE`).
- `skirt.js`: vải va chạm với tay và yên xe (`_saddle`). Đạp xe: bàn đạp lấy góc từ nhịp chân (`ride.js` `pedal`), lúc nào cũng nằm ngang.
- `core/Mips.js` `bake`: ảnh vẽ bằng canvas nạp lên card dưới dạng dữ liệu thô (nhà, mái, lá, cửa hàng), để iPhone không bị đen.
- `tools/heroine/dang_ao.py vào.glb ra.glb`: chạy sau `guong.py`, chỉ một lần trên mỗi tệp. Nắn đường nghiêng thân áo theo ảnh mẫu (nhô nhất ở giữa thân, thu vào ở cạp), ép nơ sát áo, vẽ nếp vải.
- **Khối đầu cố định (02-01-2027):** không biến hình đầu, tóc, tai, hoa theo góc máy nữa (trước đây làm đầu co giãn khi xoay). Hình thẳng cho bề ngang và cao, hình nghiêng của bản vẽ chính cho bề sâu; số cố định ở `CO_DINH` trong `heroine.js`. Các mục cũ nói về nắn theo góc chéo (`KHOP`, `NET_40`, `NET_55`, mắt chéo, nét mặt) không còn dùng khi chạy.
- **Tóc và thân:** `ne()` trong `heroine.js` cho tóc phủ ra sau cánh tay và luôn ở sau gáy; đạp xe thì đầu ngoái ít hơn, gió thổi về sau mạnh hơn.

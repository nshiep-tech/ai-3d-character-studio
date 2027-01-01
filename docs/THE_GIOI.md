# Thế giới anime 3D (trang the-gioi.html)

NGUYỄN SỸ HIỆP, Trường Đại học Công nghệ Thông tin và Truyền thông, Đại học Thái Nguyên

Chạy: `npm run dev`, mở `/the-gioi.html`. Trang studio (`index.html`) không đổi cách dùng.

## Quy ước

- Mét, +Y lên, +X đông, +Z nam. Toàn bộ bố cục ở `src/world/layout.js` (`MASTER_WORLD_LAYOUT`).
- Chín khu trong 216 x 172 m. Mặt bằng, tọa độ và khu ven biển: [WORLD_ATLAS.md](WORLD_ATLAS.md). Mặt cắt và cao độ: [WORLD_SECTIONS.md](WORLD_SECTIONS.md).

Thêm module mới: thêm một mục vào `MODULES` (kích thước, vị trí, điểm nối, tường, sàn) và một bộ nối trong `src/world/modules/` trả về `group, boxes(), interactions(), state(), tick(), setTime()`, rồi khai trong `LOADERS` của `manager.js`.

## Tệp

- `layout.js` bố cục, `terrain.js` cao độ và mực nước, `nav.js` va chạm, `props.js` vị trí nhà, tường, cây, cầu, đèn.
- `kit.js` bộ dựng công trình (một tấm vật liệu chung, mỗi khu một lưới), `districts.js` công trình chín khu, thuyền, tàu.
- `anime.js` chất liệu hoạt hình, tán lá, nước, biển. `ground.js` màu và loại mặt đất. `scenery.js` đất, đường, cây, hoa, đá, đèn. `vista.js` cảnh ngoài ranh giới (chỉ để ngắm). `sky.js` trời, mây, năm thời điểm (thêm Ban đêm có trăng; nút trăng/mặt trời ở góc trái đổi nhanh).
- `manager.js` nạp module theo khoảng cách.
- `tools/world_docs.mjs` vẽ mặt bằng và mặt cắt từ bố cục.
- `boot.js` hiện tiêu đề và tiến độ trước rồi mới tải 3D, `quality.js` chọn mức đồ họa. Máy hết bộ nhớ đồ họa thì trang tự mở bản nhẹ; mở tay bằng `?nhe=1`.
- Kiểm thử: `tests/world.test.mjs`.

## Bảng nút và động tác

- Thanh dưới có năm mục như studio: Hành động, Đi tới, Góc nhìn, Nhân vật, Cài đặt (`src/world/panel.js`, chỉ phát sự kiện; phần xử lý ở `main.js`). Bộ đồ lưu chung khóa `a3cs-wear-anime` với studio. Chưa có trò chuyện AI và ra lệnh bằng lời.
- `src/world/moves.js`: danh sách động tác, và các clip dựng bằng mã lúc nạp (Jump, Leap, HopJoy, Spin, Dance, SitGround) nhờ `poser()` ở `src/character/Poses.js`. Độ cao khi bật nằm trong vị trí hông của clip, nên phòng chung chỉ cần gửi tên clip, không phải sửa máy chủ.
- Thêm động tác: thêm một dòng vào `MOVES`; tên clip chỉ gồm chữ và số. Máy của bạn bè còn mở bản cũ thì bỏ qua clip chưa biết.
- Ghế dài ngồi được nằm ở `BENCHES` trong `props.js`. `paveLift` nâng nhân vật theo mặt đường để giày không lún.

## Giới hạn hiện tại

- Cảnh ngoài trời lấy cảm hứng không khí phim hoạt hình Nhật, tự vẽ bằng code, không dùng tài sản của phim nào.
- Phòng ngủ nằm trong nhà bên biển ở bãi cát: sàn kê cao -2,7 m, cách mép nước chừng 3 m, cửa sổ nhìn thẳng ra khơi, hiên gỗ chạy quanh ba phía. Phông ngoài cửa sổ phòng ngủ ở studio vẽ từ chính chỗ này (`tools/bedroom/canh-bien.cjs`).
- Nhà, cửa hàng, dãy trường ba tầng, hải đăng chỉ có vỏ ngoài; vào trong được ở phòng ngủ, lớp học và hội trường.
- Đường tàu không chặn người đi: thanh chắn hạ xuống nhưng chưa có va chạm với tàu.
- Ngồi, nằm, sắp xếp đồ, ra lệnh bằng chữ vẫn chỉ có ở trang studio.
- Bàn ghế trong lớp và đồ trong phòng ngủ là vật cản theo hộp; lớp học nhận ánh sáng ngoài trời nên khác trang studio.
- Chưa đo tốc độ khung hình trên máy có card đồ họa và điện thoại thật.

## Tải và hiệu năng

- Vào trang là đứng trên bãi cát (`START` trong `main.js`). Phòng ngủ, lớp học, hội trường tự tải khi tới gần (`loadRadius`), ẩn khi quá `unloadRadius`, trả bộ nhớ khi xa thêm 18 m (`ModuleManager.unload`); cửa và đèn giữ trạng thái.
- `crowd.js`: `Crowd` chỉ vẽ bản nhiều chi tiết của cây, bụi, đá trong tầm `NEAR`, ngoài tầm dùng bản đơn giản; `tiles` chia khu nhà thành ô 34 m để ô khuất tầm nhìn thì bỏ qua.
- `sharp.js`: độ nét tối đa 2 điểm ảnh, chỉ hạ khi máy chậm đều nhiều giây (không thấp hơn 1,4 trên điện thoại, 1 trên máy tính), tự nét lại. Chi tiết cảnh chỉ cắt ở bản nhẹ (`?nhe=1`).
- Đứng, đi, chạy dùng clip gốc `Idle`, `Walk`, `Run`. `StandG`, `WalkG`, `RunG` ghép từ nhân vật phòng gym làm cổ tay chìm vào váy và hai chân bắt chéo, chỉ giữ để người đang mở bản cũ vẫn hiện được trong phòng chung.
- Ánh sáng đèn của phòng ngủ (`sang-den-2`, `trong-den-2`) lưu hai lớp xám xếp chồng, `Bedroom.js` ghép lại thành kênh đỏ và lục.

## Động tác từ nhân vật phòng gym

- `tools/gym/motions.py` rút gọn dữ liệu của kho xlths thành `src/world/gym.json`; `gym.js` chuyển sang bộ xương anime lúc nạp: `StandG`, `WalkG`, `RunG`, `JumpSquat`, `Squat`, `Curl` (kèm tạ tay), `RaiseArms`.
- Tốc độ gốc của đi và chạy (`GYM_SPEED`) đo từ quãng bàn chân chạm đất lùi lại, nên chân bám đất. Đi và chạy đổi nhau vẫn giữ nhịp chân. Nhân vật tăng tốc và hãm mềm (`pace` trong `main.js`).

## Âm thanh theo khu

- `ambience.js` tổng hợp mọi tiếng bằng Web Audio, không có tệp âm thanh. `mixAt(x, z, night, y)` cho độ to từng lớp nền. Nền gió và lá giữ đều, không lên xuống sâu, vì tiếng ồn lên xuống chậm nghe y như sóng.
- Sóng tắt nhanh theo khoảng cách tới mép nước (gần như hết ở phố). Từng con sóng vỡ là một tiếng riêng.
- `sfx(tên, x, z, độ to, người)`: tiếng của việc xảy ra tại một chỗ (đá bóng, cãi nhau, bước chân, nước bắn, chuông xe), nhỏ dần theo khoảng cách và lệch tai theo hướng nhìn. Giọng nói chỉ là tiếng lầm rầm, không thành lời.
- Bị ngắt tiếng (có cuộc gọi, khóa máy) thì tự nối lại.
- Trình duyệt chỉ cho phát sau lần chạm hoặc bấm phím đầu tiên. Chỉnh ở Cài đặt, lưu trong máy.

## Cảnh Nhật Bản

- `shapes.js` đá mòn cạnh, đảo, chim biển. Nhà ở xa dựng bằng `new Kit(true)` (ít tam giác); núi xa dùng `mistMaterial` để đỉnh chìm vào sương.
- `PLACES` có phần tử thứ năm `[độ nghiêng, khoảng cách]` thì nằm ở nhóm Ngắm núi Phú Sĩ.

- `fuji.js` núi Phú Sĩ bên kia vịnh, tuyết và sương đổi màu theo thời điểm. Chỉ để ngắm. Thấy rõ từ đồi rừng, bãi cát, bến cá, cửa sổ phòng ngủ và trục phố ra biển.
- `scenic.js` chùa năm tầng, hầm cổng torii, giàn tử đằng, cờ cá chép qua sông, rèm noren và lồng đèn trước cửa hàng. Vị trí và vật cản khai báo ở `props.js` (`PAGODA`, `TORII`, `PERGOLA`, `CARPS`, `ROWBOAT`).
- `boats.js` thân thuyền cong nối từ các mặt cắt: thuyền câu, thuyền đèn câu mực, thuyền buồm, thuyền lồng đèn, phà, thuyền gỗ. Đội thuyền khai báo ở `FLEET` trong `districts.js`.
- `grass.js` cỏ và lau: ba tấm cong bắt chéo mang ảnh lá vẽ tay, màu gốc lấy theo màu đất.
- Mái ngói: `Kit.slope`, `Kit.hip`, `Kit.gable` dựng mặt võng, góc vểnh, gờ nóc; ngói lặp theo mét thật nhờ `roofMaterial()`, nên mỗi khu có hai nhóm vẽ.

## Làng có chuyện để chơi

- Luật nằm ở `src/world/life/story.js`, giao diện ở `src/world/life/talk.js`. Bộ não chung vẫn chấm điểm từng việc; phần này chỉ cộng trừ vào điểm (tránh người đang giận, theo người đã hẹn, bữa tối ngồi với người nhà). Đây là luật viết tay, không phải do huấn luyện mà có.
- Có gia đình, trí nhớ tối đa 24 chuyện mỗi người, giận và làm lành, rủ nhau đi chơi, việc cư dân nhờ, xu, tặng bánh, rủ đi cùng.
- Chơi một mình thì làng lưu trong máy, vắng lâu thì sống bù tối đa một ngày của làng. Chơi chung thì tạm dùng cộng đồng theo giờ để mọi máy thấy giống nhau, chưa có việc nhờ và trí nhớ.
- Lời thoại ghép từ mẫu câu và trí nhớ thật, chưa dùng mô hình ngôn ngữ.
- Số đo trong báo cáo huấn luyện là của bộ não khi chưa có lớp này.

## Xe đạp, thuyền, cốt truyện

- `src/world/ride.js`: xe đạp (hình ở `bike.js`) và 2 thuyền máy tự dựng. Xe dùng va chạm của người đi bộ; thuyền chỉ đi ở chỗ đủ sâu, tránh bến, thuyền neo, chân cổng đỏ, đê và người đang tắm. Lên bờ được khi cách chỗ đứng được dưới 4 m. Chỉ dùng khi đi một mình vì máy bạn bè chưa thấy xe.
- `src/world/life/tale.js`: cốt truyện gốc "Đêm đèn sáng", 5 chương, 10 bước, lời viết sẵn. Tiến độ lưu cùng chuyện làng. Ẩn, tiếp tục hoặc kể lại trong mục Cư dân.
- `src/world/glow.js`: cột sáng ở chỗ cần tới và đêm thả đèn.

## Vai, trò chơi, xô xát

- `life/roles.js`: 55 người có tên và `STAGE`, danh sách chỗ làm việc theo giờ (bán hàng, lên lớp, câu cá, tắm nắng, bóng chuyền, dưỡng sinh, lửa trại). Trong giờ có vai thì theo lịch viết sẵn; ngoài giờ bộ não mới tự chọn.
- `life/deeds.js` 21 động tác nghề và xô xát, `life/games.js` bóng chuyền, bóng đá, đuổi bắt, `life/quarrel.js` cãi nhau, đẩy nhau, người can. Đứng gần thì có nút "Can hai người ra".
- `life/physics.js`: bóng, cọc tiêu, xô, thùng lăn và đổ; người không đi xuyên nhau, bị húc thì lảo đảo hoặc ngã.
- Bóng, trò chơi và vụ cãi nhau tính riêng trên từng máy: chơi chung thì hai máy có thể thấy khác nhau.

## Đường đèo biển

- `PASS` và `LOOKOUT` trong `layout.js`: đường từ sau bến cá leo lên đài ngắm cảnh cao hơn mặt biển hơn 25 m, dốc dưới 30%, đi bộ hay đạp xe đều được. Lan can, gương cầu, nhà trà, ống nhòm ở `extras.js`.
- `wet.js`: thời tiết (Khô ráo, Đang mưa, Sau cơn mưa), vũng nước trên đường và gương soi cảnh. Gương vẽ cảnh lần hai ở cỡ nhỏ, chỉ khi đường ướt; lớp 1 là vật không soi, lớp 2 là vật chỉ gương thấy. Sau cơn mưa, vũng nước cạn dần trong vài phút rồi trời tự về Khô ráo. Máy yếu vẫn có gương, cỡ nhỏ và vẽ thưa hơn; khi chậm thì giảm gương trước, quá đuối mới tắt.
- `life/viet.js`: áo dài, áo bà ba, khăn đóng, mấn, nón lá, khăn rằn, giỏ cói cho dân làng. Thân áo dài ôm theo `CUT`, hai tà đi theo hông, đùi, cẳng chân. Người sinh thêm chọn đồ theo số thứ tự nên máy nào cũng giống nhau.
- `storefront.js`: gian trong tiệm sâu 2,8 m có kệ, bàn bày, quầy, đèn treo thật; mặt ngoài có trụ, gờ nhiều nấc, bệ cửa. Kính của mọi tiệm gom vào một lưới (`shopGlass`).
- `ride.js`: trong cabin có ba dáng ngồi (`CABIN`): gác tay lên cửa, chống cằm, ngả lưng; tự đổi khoảng 15 giây một lần, bấm nút để đổi ngay.
- Phòng chung: chủ phòng (có mã, không thì người vào sớm nhất) quyết định giờ, thời tiết, số cư dân; máy chủ giữ phần đó, khách gửi lên cũng không đổi được. `t` trong `layout` là mốc giây để mọi máy tính ra cùng một làng.

## Giữ bộ nhớ

- Mũ, túi, cần câu của cư dân từng không được trả lại khi người đó đi khuất; nay hủy cùng nhân vật (`life/people.js`), khuôn dùng chung giữ một bản (`once` ở `life/light.js`).
- `src/core/Mips.js` bỏ bản ảnh trong RAM sau khi đã lên card đồ họa; `main.js` bỏ mảng lưới tĩnh cũng vậy.
- Card đồ họa bị thu lại thì `quality.js` tự mở bản nhẹ ở đúng chỗ đang đứng, tối đa ba lần trong năm phút.

Bộ não đang dùng đã đạt đủ tiêu chuẩn đặt trước, xem [báo cáo](BAO_CAO_BO_NAO.md).

## Hướng đi, tràn màn hình, màn khởi động
- `src/world/course.js`: xoay máy quay khi đang giữ cần thì người vẫn đi thẳng đường cũ. Thả cần rồi đẩy lại, hoặc bẻ cần quá 20 độ, thì tính theo góc nhìn mới. Góc nhìn thứ nhất vẫn đi theo mắt.
- `src/world/title/full.js`: Android tràn màn hình ngay khi vào chơi. Safari trên iPhone không có lệnh này, phải thêm trang vào Màn hình chính (`public/the-gioi/app.webmanifest`).
- `src/world/title/live.js`: chớp mắt và hoa rơi là lớp phủ CSS, tệp tranh của khách hàng giữ nguyên.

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

## Giai đoạn 3 và đợt sửa đi kèm
- Chiều sâu (`depth.js`): làm tối chỗ khuất ở góc tường, gầm mái, gốc cây; chỉ chạy trên máy tính, tắt bằng `?sau=0`. Bóng nhân vật mềm hơn, có vệt tiếp xúc dưới giày.
- Cỏ, lúa, hoa vẽ lại (`blades.js`); đài phun, thác, cá koi (`waterworks.js`); hai cầu, hầm xuyên đồi, cáp treo, kênh, ba bến thuyền (`crossings.js`); bậc đá và bậc gỗ trên lối dốc (`steps.js`, địa hình vẫn dốc như cũ).
- Thuyền ngẫu nhiên (`fleet.js`), máy bay đỏ kéo khói (`plane.js`), mây quanh núi Phú Sĩ, rèm và cờ lay theo gió.
- Mười một bản nhạc theo khu (`music.js`), lời thoại theo tuổi, quan hệ, nơi, giờ và chuyện riêng từng người (`life/words.js`).
- Cư dân qua cửa đúng lối, đi mép đường; người ra biển mặc áo và quần bơi ngắn, chân trần.

Đo sau khi làm (không tính cư dân, 15 góc máy, SwiftShader): điện thoại nặng nhất là phố 483.000 tam giác, 219 lần vẽ. Máy tính nặng nhất là phố 692.000 tam giác, 275 lần vẽ, vượt mức 600.000 và 220; khi có cư dân lên 795.000 và 303. Bộ nhớ đồ họa sau một vòng: bản đủ 140,4 MB, bản nhẹ 127,8 MB. Ảnh: `docs/screenshots/12-khu/giai-doan-3-truoc-sau.jpg`.

## Còn thiếu
- Chưa thử trên iPhone thật và chưa đo số hình mỗi giây trên card đồ họa thật.
- Phố trên máy tính vượt mức đã đặt như số liệu ở trên.

## Dáng người theo tuổi
- `life/grown.js`: nét mặt nắn theo tuổi (mắt hẹp, cằm dài, má xệ, mày xuôi), mười kiểu tóc người lớn dựng bằng mã, áo dài tay, váy dài gập theo gối khi ngồi. Không tải thêm mô hình hay ảnh nào.
- Từ 19 tuổi: không còn mái học sinh, kẹp tóc, nơ, váy kẻ ngắn. Đầu nhỏ hơn, người cao hơn; cụ già lưng còng, bớt còng khi ngồi.
- Mỗi người lớn đứng gần khoảng 21.000 đến 25.000 tam giác, đứng xa 8.000 đến 10.600.

## Tán cây, cửa hầm, cáp treo và ruộng
- Tán cây: mỗi cụm lá biết có bao nhiêu lá che phía trên nên lõi và đáy tán chìm vào bóng lam, đỉnh hứng nắng; từng cụm cũng có mặt sáng, mặt tối. Không thêm tam giác.
- Hầm: lối đất dừng ở thềm đá, không còn leo lên vòm; lòng hầm bắt đầu sau mặt cửa; bỏ cỏ, bụi và vệt đá xám quanh cửa. Lối đất nhiều khúc vẽ thành một dải liền, bo góc.
- Cáp treo: trụ giữa thon lại ở đoạn cabin đi ngang, hai cáp cách nhau rộng hơn. Lên cabin là chạy sau chừng 2,5 giây; nút ghi nơi đến và số giây còn lại; đứng ở ga lúc cabin đi vắng thì có nút gọi cabin.
- Ruộng: `PADDY.plots` (mạ non ngập nước, lúa xanh, lúa chín) và `PADDY.bunds` (bờ đất phủ cỏ, cao 0,16 m, đi lại được) trong `layout.js`. Gần là lá thật trên nền lúa đặc, xa là khối lúa lô nhô có mép đứng.

## Đồ bơi và chó mèo dựng lại

- Đồ bơi (`life/swim.js`): áo thể thao tay ngắn, cổ tròn, quần giữa đùi, chân trần, thay cho áo len cổ sơ mi trước đây. Áo là một khối liền dựng từ trường khoảng cách, cắt thẳng ở gấu, tay và cổ; phần da nằm dưới áo được bỏ để không chọc qua vải.
- Chó mèo (`life/pets.js`): thân một tấm liền có 24 xương, chân đặt chạm đất trước rồi mới tính khớp. Hai giống chó, ba giống mèo; bản điện thoại dùng lưới thưa hơn.
- Mèo (`life/cats.js`): 11 con ngồi, nằm, vươn vai, dạo quanh chỗ quen, ngước nhìn khi có người lại gần, lảng ra khi có người chạy tới.
- Chưa đạt: chân trước của mèo lúc vươn vai còn mảnh, đuôi chó Mực còn hơi vuông. Chưa thử trên iPhone thật.

## Nền dịu lại, mương cá, tượng, nhà ven biển và giao diện kính

- Nền: cỏ, đất, cây và mặt đường tối hơn, bớt rực để nhân vật nổi lên trước. Mã màu nằm ở `ground.js`, `scenery.js`, `blades.js`.
- Mương nước có cá koi dọc đường (`GUTTERS` trong `layout.js`, dựng ở `verge.js`): mặt đất được khoét thật, có kè đá, sỏi đáy, hoa diên vĩ. Có thêm bụi cây, cỏ cao, hoa ven đường và rào trắng ở đường biển, đường chính.
- 22 gò đất thấp (`KNOLLS`) cho bãi cỏ bớt phẳng; đi lên xuống được.
- Tám pho tượng trắng (`statue.js`, hình nặn ở `statue-form.js`): bốn dáng tự thiết kế mặc áo xếp nếp. Nặn ở luồng riêng (`statue-work.js`) nên khung hình không khựng.
- Dãy nhà ven biển (`seaview` trong `homes.js`): cùng tường trắng, chân đá, mái ngói xanh đá, hiên cột, ban công, cửa chớp; khác nhau ở dáng mái và màu cửa.
- Cư dân: `VISTAS` là ba hành lang ngắm cảnh. Không đặt chỗ đứng ở đó, gặp nhau thì chào rồi đi tiếp.
- Giao diện: `the-gioi.html`, `style.css`, `panel.js`. Có thêm bản đồ nhỏ theo người chơi, chụp ảnh, biểu cảm, ẩn nút.

Đo ở bản đóng gói, không tính cư dân (SwiftShader): điện thoại 310.000 đến 492.000 tam giác, 82 đến 222 lần vẽ ở năm góc. Máy tính đa số góc 453.000 đến 607.000; góc nhìn dọc dãy nhà biển nặng nhất, khoảng 738.000 tam giác và 271 lần vẽ (bản trước 721.000 và 258), vượt mức 600.000 và 220. Bộ nhớ đồ họa 107,6 MB. Chưa thử trên iPhone thật.

## Gom nút vào Cài đặt, sửa ga cáp treo, dựng lại tượng

- Màn hình chỉ còn bản đồ, nút Cài đặt cạnh bản đồ, cần di chuyển, Chạy, Nhảy và nút hành động theo ngữ cảnh. Mọi chức năng khác và thông tin tác giả nằm trong bảng Cài đặt. Đang bật mic thì có thêm nút đỏ cạnh bản đồ.
- Ga cáp treo trên: luật vách dốc từng áp cả lên sàn ga nên gần hết sàn không đi được. `barrier` trong `terrain.js` nay bỏ qua sàn ga. Mở lan can phía đài ngắm, lát ván nối sang, thêm khung biển. Bài kiểm `world.test.mjs` có thêm đích ở hai ga.
- Tượng dựng lại bằng mặt tham số (`statue-form.js`): nếp áo thành rãnh, áo choàng xếp ly, mặt, tóc, bàn tay, đồ cầm. Nặn một pho dưới 0,1 giây, khoảng 33.000 tam giác khi đứng sát, 6.000 đến 8.000 ở xa.

## Đợt đảo giữa biển (đèo, kênh, cáp treo, bản đồ chạm)

- Bối cảnh là một hòn đảo: bỏ các dãy núi vẽ nền, bốn phía là biển, bờ bắc và đông là vách đá (`terrain.js`: `coast`, `pass`, `strata`). Núi Phú Sĩ giữ lại ở xa.
- Đá, đất và vỏ cây tô bằng công thức trong `rock.js`, `bark.js`, không tải thêm ảnh. Độ tối ở khe, chân vách, dưới tán cây nướng sẵn vào màu đỉnh nên điện thoại cũng có.
- Kênh mới (`KENH`, `kenh.js`) từ đồng lúa chảy qua đảo rồi vào sông, có ba cầu gỗ và ba bến thuyền. Thác đầu nguồn và suối đồi rừng đổ xuống sông.
- Ba tuyến cáp treo (`LIFTS`, `cable.js`): Hải đăng, Đồi rừng, Đèo biển, Đồng lúa.
- Hai mương dọc đường ruộng có cá koi. Đèn đêm là vầng hào quang, không còn tia sáng.
- Đồng hồ tháp trường quay theo giờ của thế giới (`people.hour`).
- Giao diện: bỏ mục Đi tới và Hành động; nút ngày đêm cạnh nút Cài đặt; chạm bản đồ nhỏ để mở lớn, chạm một điểm để tới đó (`landing` trong `main.js` tìm chỗ đứng được gần nhất); Bay ngắm (phím F) cho máy quay rời nhân vật.
- Bản nhẹ (`?nhe=1`) nay cũng có bóng đổ, ô bóng 1024.

## Đợt sửa đứng hình, cầu, giật hình

- Lên xe đạp hay thuyền bị đứng hình: nhãn nút đọc nhầm tên tuyến cáp treo của xe và thuyền nên mỗi khung hình đều lỗi. Đã sửa ở `main.js`; vòng lặp nay bắt lỗi lẻ nên một lỗi không làm dừng cả thế giới.
- Cầu: mặt cầu cao hơn bờ kênh quá một bậc chân. Thêm tấm dẫn hai đầu (`props.js`). Kênh còn hai cầu, lên đồi và ra ruộng. Có bài kiểm đi bộ qua mọi cầu hai chiều.
- Giật hình khi đông cư dân: bộ não từng nghĩ cho cả cộng đồng trong một khung hình. Nay chia nhỏ (`sip` trong `minds.js`), kết quả không đổi.
- Vách đá chỉ tính thớ đá ở chỗ dốc; kè kênh bỏ phần chìm sâu.
- Mở đầu trong phòng ngủ, chờ phòng tải xong mới hiện. Âm thanh bật, nhạc tắt. Cabin đỗ ở ga, có khách mới chạy.
- Đèn thân tối, ánh trắng. Bờ mương ruộng là bờ đất.

## Màn hình chính và cảnh mở đầu

- Màn hình chính (`src/world/title/`) dùng tranh người dùng giao, chỉ sửa chính tả logo thành "Multiverse" theo yêu cầu: `public/the-gioi/tranh/bia.webp`, nén không mất dữ liệu, 1672 x 941. Không vẽ thêm gì lên tranh; `DRAWN`, `ROUND`, `CARDS` trong `menu.js` là vùng bấm đặt trùng lên nút đã vẽ. Đổi tranh thì đo lại các số này.
- Cửa sổ lệch tỉ lệ thì hiện trọn tranh, hai bên là chính tranh làm mờ. Màn hình dọc có thêm hàng nút lớn dưới tranh.
- Khi màn hình chính đang mở thì không vẽ 3D. Bỏ qua màn hình chính bằng `?vao=1`; link phòng `?cung` cũng vào thẳng.
- `worlds.js`: danh sách năm thế giới. Mở một thế giới mới thì đổi `open`. Tranh thẻ trong World Atlas vẽ bằng `tools/ve_tranh.cjs`, riêng thẻ The Island chụp từ thế giới.
- `progress.js`: chỗ đứng gần nhất, lưu trong trình duyệt, dùng cho Continue Journey.
- `spots.js`: sáu điểm tới trong Cài đặt và cảnh mở đầu ở bãi biển, có máy bay đỏ bay ngang (`plane.pass`). Thay cho mở đầu trong phòng ngủ.

## Màn hình dọc, bầu trời tự hồi phục, nhịp ra ngoài của dân làng

- Màn hình dọc có tranh riêng `bia-doc.webp` ghép từ chính tranh gốc: giữ nguyên cô gái, bỏ bảng tên vẽ sẵn, nối thêm trời và hoa phía trên. Logo (`logo.webp`), tên người chơi và ba nút tròn nằm trên cùng, các nút chính ở nửa dưới. Màn hình ngang không đổi.
- Bầu trời tô một lần vào hộp trời. `sky.js` soi lại một điểm ảnh mỗi mặt sau khi tô, khi vào thế giới, khi quay lại thẻ và 7 giây một lần; thấy đen thì tô lại và nạp lại mây. Trong lúc chờ, shader tự tô màu trời theo công thức nên không bao giờ đen. Dải sau thanh trạng thái theo màu trời (`theme-color`).
- `life/presence.js`: phần dân làng ở ngoài trời theo giờ, mỗi người ra vào qua cửa một căn nhà thật. Vừa vào chỉ có khoảng 1/7 số người, đủ dần trong 5 phút. Bãi biển trống khoảng một phút đầu; nhóm đầu tiên đứng sau thanh chắn, đợi một chuyến tàu qua rồi mới sang. Chơi chung thì chỉ theo giờ.
- Người chưa dựng hình đầy đủ vẫn đi trên đúng con đường (`roam`) và được vẽ gộp trong một lượt (`figure.js`, 566 tam giác mỗi người, tới 230 m).
- `QUIET` trong `presence.js`: năm điểm ngắm cảnh và chỗ xuất hiện, không ai có chỗ đứng trong 8,5 m. `tests/presence.test.mjs` kiểm lại điều này.
- `life/greet.js`: cách 75 tới 170 giây có một người chạy tới chào to rồi đi.

## Vách đá có khối, thác, cabin mới, năm chiếc xe, nhạc theo chỗ

- `rock.js`: vách chia thành khối bằng ô Voronoi 3D ngay trong shader, mỗi khối một hướng nghiêng riêng và ghi vào pháp tuyến nên đèn chiếu ra mặt sáng, mặt tối; khe sâu tối tím, gờ ngang hứng nắng, rêu bám mặt ngửa. Dùng chung cho vách, đá rời, vách thác, đá suối. Mỗi bên có chất liệu nhân bản riêng: trước đây lấy nhầm chất liệu dùng chung của `toon()` nên đá bị trắng mặt trên.
- `waterworks.js`: một chất liệu nước cho cả chỗ dựng đứng (sợi nước xé, hở vách phía sau) và chỗ nằm ngang (nước trong, có bọt ven bờ); hai đầu suối mờ dần để hòa vào sông. Chân thác có đĩa bọt sôi.
- `cabin.js`: cabin bo tròn hai màu, cửa trượt, rèm, đèn, ghế nệm. Lên cabin thì nhân vật ngồi vào ghế, gác tay và cằm lên bậu cửa sổ (`SitCabin` trong `moves.js`), máy quay lùi ra phía ngắm cảnh; xuống thì trả lại tầm nhìn cũ.
- `bike.js`, `ride.js`: năm xe khác nhau (giỏ hoa, xe đua xanh, xe chở bánh, xe gấu bông, xe chở ván lướt sóng), có dấu xe trên bản đồ, dùng được cả khi chơi chung phòng.
- `music.js`: nhạc chỉ vang ở ven biển và đường lên đèo, mặc định bật. Bài hát phim có bản quyền nên không kèm; người dùng tự chọn tệp trong Cài đặt, tệp nằm trong trình duyệt của họ.
- Màn hình tải có dòng ghi công chạy; menu dọc có bộ biểu tượng mới; trang có biểu tượng riêng khi thêm vào màn hình chính.

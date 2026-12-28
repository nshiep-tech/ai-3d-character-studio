// Lời thoại của làng: chuyện hai người kể nhau, và câu nói bâng quơ theo việc, theo nơi, theo giờ. Viết sẵn, không phải máy tự nghĩ.
// Mỗi chuyện là một mảng câu, người mở lời nói câu 1, 3, 5; người kia nói câu 2, 4, 6. Có nhân vật, sự việc và cái kết nhỏ để nghe như chuyện thật của làng.
export const CHAT = {
  kid: [
    ['Tớ mới nhặt được vỏ ốc này!', 'Đẹp thế! Áp vào tai nghe được sóng không?', 'Nghe được, còn nghe cả tiếng tàu nữa!', 'Xạo! Đưa tớ nghe thử coi.'],
    ['Đố cậu cá koi trong kênh có mấy con?', 'Mười con?', 'Sai rồi, tớ đếm được mười hai, có một con vàng óng!', 'Mai tớ mang vụn bánh ra cho nó ăn.'],
    ['Hôm qua tớ đi qua đường hầm một mình đấy.', 'Tối thế mà không sợ à?', 'Có đèn mà. Tớ hét lên một tiếng, nó vọng lại tận ba lần!', 'Lát hai đứa mình ra hét chung đi!'],
    ['Máy bay đỏ kìa! Cậu có thấy vệt khói không?', 'Thấy! Giống ai kẻ phấn lên trời ấy.', 'Lớn lên tớ sẽ lái máy bay.', 'Thế nhớ bay qua nhà tớ nhé!'],
    ['Lâu đài cát của tớ có cả cầu nữa.', 'Sóng lên là sập liền.', 'Thì tớ đào hào sâu hơn, sóng rơi xuống hào hết.', 'Để tớ đi lấy thêm cái xô!'],
  ],
  old: [
    ['Dạo này lưng đỡ đau chưa?', 'Tập dưỡng sinh nửa tháng, nhẹ hẳn ông ạ.', 'Thế mai cho tôi tập với.', 'Năm giờ sáng nhé, đừng ngủ quên như lần trước.'],
    ['Cây anh đào đầu làng năm nay nở sớm nhỉ.', 'Tôi nhớ hồi nó mới cao bằng đứa trẻ.', 'Vậy mà giờ che mát cả đoạn đường.', 'Cây còn lớn vậy, bảo sao mình bạc đầu.'],
    ['Chiều nay làm ván cờ không?', 'Sẵn sàng! Hôm qua tôi nhường ông đấy.', 'Nhường mà ông toát mồ hôi hột thế à?', 'Tại trời nóng thôi, trời nóng thôi.'],
    ['Nghe nói thuyền ngoài ruộng giờ ra tới biển được.', 'Ừ, thả theo dòng qua đập là tới bến.', 'Hồi trẻ mình phải gánh rau đi bộ nửa buổi.', 'Lớp trẻ bây giờ sướng thật, mà mình cũng được sướng lây.'],
    ['Đêm qua tôi mơ thấy trận bão năm xưa.', 'Cái năm hải đăng tắt ấy à?', 'Ừ. Sáng dậy thấy đèn vẫn đứng đó, tự nhiên nhẹ lòng.', 'Còn đèn là còn đường về, ông nhỉ.'],
  ],
  teen: [
    ['Bài tập vật lí làm xong chưa?', 'Còn câu sóng dừng, tớ vẽ mãi không ra bụng với nút.', 'Ra nhìn sóng dội vào kè ấy, chỗ đứng yên là nút.', 'Ơ, thế mà tớ ngồi trong phòng nghĩ cả tối!'],
    ['Câu lạc bộ kịch đang thiếu người đấy.', 'Tớ đứng trước đám đông là run chân.', 'Thì đóng cái cây, cây có phải nói gì đâu.', 'Ha ha, được, nhưng tớ phải là cây anh đào!'],
    ['Sau này cậu có rời làng không?', 'Chắc lên thành phố học vài năm.', 'Rồi có về không?', 'Về chứ. Ở đó làm gì có biển ngay cuối dốc.'],
    ['Lát tan học đi cáp treo không?', 'Tớ sợ độ cao.', 'Nhìn núi Phú Sĩ thôi, đừng nhìn xuống.', 'Nếu tớ hét thì cậu không được quay phim đâu đấy.'],
    ['Cậu ấy vừa cười với tớ!', 'Cậu ấy cười với cả lớp mà.', 'Không, lần này khác, có lúm đồng tiền.', 'Thôi xong, bạn tôi hết thuốc chữa rồi.'],
  ],
  adult: [
    ['Công việc thế nào rồi?', 'Hôm nay sửa một bản vẽ tới bảy lần.', 'Bảy lần! Có khi bản đầu vẫn đẹp nhất.', 'Khách chọn đúng bản đầu, mới đau chứ.'],
    ['Tôi tính mở thêm món bánh nhân hoa anh đào.', 'Nghe thơm quá. Bao giờ bán?', 'Chờ cánh hoa muối đủ mười ngày đã.', 'Nhớ để phần tôi hai cái nhé!'],
    ['Hồi mới về đây tôi chê làng này buồn.', 'Rồi sao nữa?', 'Rồi một hôm ngủ quên trên tàu, dậy thấy cả vịnh vàng rực.', 'Từ đó hết muốn đi luôn, phải không?'],
    ['Trưa đi ăn chung không?', 'Đi chứ, quán của Long nhé.', 'Hôm nay có canh cá, đi muộn là hết phần.', 'Vậy bước nhanh lên nào!'],
    ['Anh có thấy đám mây vắt ngang núi sáng nay không?', 'Thấy, giống chiếc khăn quàng.', 'Ông Tâm bảo núi quàng khăn thì chiều có gió.', 'Thế để tôi về cất chỗ quần áo đang phơi.'],
  ],
  night: [
    ['Tối nay sao nhiều ghê.', 'Ngồi xuống đây, chỗ này nhìn rõ dải sáng kia.', 'Bà mình kể đó là dòng sông trên trời.', 'Thế thuyền trên ấy đi về đâu nhỉ?'],
    ['Về muộn thế?', 'Mình vừa tan làm, mệt mà vui.', 'Vui chuyện gì?', 'Có em bé vẽ tặng mình một bức tranh con tàu.'],
    ['Đèn thuyền câu mực sáng cả một góc biển.', 'Nhìn xa cứ như phố nổi ấy.', 'Nghe bảo đêm nay chú Năm trúng đậm.', 'Vậy sáng mai chợ cá đông phải biết!'],
  ],
  rest: [
    ['Được nghỉ rồi, đi đâu chơi không?', 'Lên đài ngắm cảnh đi, gió mát lắm.', 'Đi bộ hay đi cáp treo?', 'Lên cáp treo, xuống đi bộ, vừa ngắm vừa đỡ mỏi!'],
    ['Phố hôm nay đông ghê!', 'Ngày nghỉ mà. Qua uống trà sữa không?', 'Lần trước cậu bao rồi, lần này tới tớ.', 'Thế tớ gọi cốc lớn nhất nhé!'],
    ['Mình muốn thuê thuyền chèo ra cổng đỏ.', 'Biết chèo không đấy?', 'Lần trước mình xoay vòng tròn suốt nửa tiếng.', 'Thôi để tớ cầm chèo, cậu lo chụp ảnh.'],
  ],
};
export const FAMILY = {
  couple: { eve: [['Tối nay ăn gì mình nhỉ?', 'Canh cá với rau muống, về sớm nhé!', 'Để tôi ghé mua thêm chục trứng.', 'Mua cả hoa nữa, bình ở nhà héo rồi.'], ['Mình đợi tôi về cùng nhé.', 'Ừ, đi chậm thôi, trời đang đẹp.', 'Lâu rồi hai đứa mình không đi dạo.', 'Thế thì vòng ra biển một đoạn hẵng về.']], off: [['Lát mình ra biển đi!', 'Hay đấy, để tôi gọi cả nhà.', 'Nhớ mang mũ, hôm trước cháy hết cả vai.', 'Mang cả dưa hấu ướp lạnh nữa!']], day: [['Đi làm cẩn thận nhé!', 'Ừ, hộp cơm tôi cầm rồi.', 'Bên trong có món mình thích đấy.', 'Đừng nói trước, để trưa tôi mở ra xem!']] },
  child: { eve: [['Tối nay nhà mình ăn gì ạ?', 'Có món con thích đấy!', 'Cơm cà ri ạ? Con chạy về trước dọn bát nhé!', 'Từ từ thôi, coi chừng ngã.']], off: [['Cho con đi chơi với nhé!', 'Đi thì đi cả nhà cho vui.', 'Mình đi thuyền ra biển được không ạ?', 'Được, nhưng phải mặc áo phao đấy.']], day: [['Hôm nay con được điểm mười!', 'Giỏi quá! Môn gì thế?', 'Môn vẽ ạ, con vẽ nhà mình.', 'Đưa đây xem nào, phải treo giữa nhà mới được.'], ['Con đi học đây ạ!', 'Khăn tay, hộp cơm, đủ chưa?', 'Đủ rồi ạ, cả vở tập nhạc nữa.', 'Ừ, qua đường tàu nhớ nhìn hai bên.']] },
  parent: { eve: [['Về ăn cơm thôi!', 'Vâng, con về ngay đây ạ!', 'Tay chân lấm hết cát rồi kìa.', 'Tại lâu đài của con cần thêm một cái tháp ạ.']], off: [['Hôm nay nghỉ, đi chơi vui nhé!', 'Vâng, chiều con về sớm ạ.', 'Rủ cả bạn về nhà ăn bánh nhé.', 'Thật ạ? Con đi gọi ngay!']], day: [['Học hành chăm chỉ nhé!', 'Vâng ạ!', 'Mệt thì ra nhìn biển một lát rồi học tiếp.', 'Con cũng hay làm vậy lắm ạ.'], ['Đi đường nhớ nhìn tàu đấy.', 'Con nhớ rồi mà!', 'Hôm qua ai chạy qua lúc chuông đang kêu?', 'Dạ... từ nay con đứng chờ ạ.']] },
};
export const BYE = [['Thôi mình đi nhé!', 'Ừ, tạm biệt!'], ['Gặp lại sau nha!', 'Đi cẩn thận nhé!'], ['Hôm nào kể tiếp nhé!', 'Nhớ đấy, đang tới đoạn hay!'], ['Mình phải chạy đây!', 'Ừ, coi chừng trễ!'], ['Nói chuyện vui ghê.', 'Mai gặp lại chỗ cũ nhé!']];

/** Câu bâng quơ theo việc đang làm, cho những chỗ chưa có lời riêng. */
const ACT = {
  read: ['Trang này buồn quá...', 'Khoan, hóa ra anh ấy biết từ đầu!', 'Đọc nốt một chương nữa thôi.'], study: ['Công thức này nhớ hoài không vào.', 'À, ra là vậy!', 'Còn hai trang nữa là xong.'], fish: ['Im nào, phao động rồi.', 'Cá hôm nay khôn quá.', 'Câu cá là câu lấy sự yên tĩnh.'], garden: ['Uống nước đi các em.', 'Nụ này mai là nở đấy.', 'Đất tơi thế này cây mới chịu lớn.'], exercise: ['Một, hai, ba, bốn!', 'Thêm mười cái nữa!', 'Đổ mồ hôi xong người nhẹ hẳn.'],
  view: ['Đứng đây cả ngày cũng được.', 'Mây hôm nay đẹp như tranh.', 'Phải nhớ thật kĩ khoảnh khắc này.'], shop: ['Mua cái nào bây giờ nhỉ?', 'Màu này hợp với phòng mình ghê.', 'Tiền thì ít mà đồ đẹp thì nhiều.'], eat: ['Nóng hổi thế này mới ngon.', 'Ăn nốt miếng này rồi thôi!', 'Vị này giống bà mình nấu.'], work: ['Sạch rồi, nhìn sáng hẳn ra.', 'Làm xong sớm rồi đi biển.', 'Ngày nào cũng có việc là vui.'], rest: ['Gió mát quá, buồn ngủ ghê.', 'Ngồi một lát thôi...', 'Nghe kìa, tiếng sóng.'], stroll: ['Đi bộ thế này đầu óc nhẹ hẳn.', 'Rẽ lối nào cũng đẹp.', 'Hôm nay thử đi đường mới xem sao.'],
};
/** Câu theo nơi đứng và theo giờ: [điều kiện, các câu]. */
const PLACE = [
  [(x, z) => z > 60 && x < 40, ['Cát ấm ghê.', 'Có chiếc buồm nào đang ra khơi kìa.', 'Thủy triều đang rút đấy.']], [(x, z) => z > 60 && x > 55, ['Mùi biển với mùi lưới mới phơi.', 'Mấy bác vừa về bến, cá đầy khoang.']], [(x, z) => x > 64 && x < 94 && z > 4 && z < 34, ['Cánh hoa đậu lên tay mình này.', 'Đài phun nước này nghe êm tai thật.', 'Mùa này mà không ngắm hoa thì phí.']],
  [(x, z) => x > 107 && z < 14, ['Lúa sắp trổ bông rồi.', 'Con cá koi vàng lại bơi ngang kìa.', 'Trên cáp treo chắc nhìn thấy cả nhà mình.']], [(x, z) => x > 107, ['Gió trên này thổi bay cả mũ!', 'Từ đây nhìn thấy cả làng.', 'Núi Phú Sĩ hôm nay rõ quá.']], [(x, z) => x > 54 && z < 0, ['Nghe tiếng thác kìa.', 'Trong rừng lúc nào cũng mát.', 'Hình như có con sóc vừa chạy qua.']], [(x, z) => x < -52 && z > 3 && z < 40, ['Vịt con bơi theo mẹ kìa, dễ thương ghê.', 'Hồ hôm nay phẳng như gương.']], [(x, z) => x > 34 && x < 56, ['Cá nhảy kìa!', 'Dòng này chảy một mạch ra biển đấy.', 'Đứng trên cầu đá nhìn nước trôi thích thật.']], [(x, z) => x > -44 && x < 36 && z > 12 && z < 30, ['Thơm mùi bánh mới quá.', 'Đèn lồng treo lên là phố đẹp hẳn.', 'Hình như có quán mới mở.']], [(x, z) => x > -24 && z < -6, ['Chuông sắp reo rồi.', 'Sân trường đầy cánh hoa.']], [() => true, ['Hoa rơi đầy lối đi rồi.', 'Nhà ai nấu cà ri thơm thế nhỉ?', 'Tàu qua kìa, đúng giờ thật.']],
];
const TIME = [[h => h < 8, ['Trời vừa sáng, không khí trong veo.', 'Dậy sớm mới thấy mặt trời lên từ biển.']], [h => h > 16.4 && h < 18.6, ['Nắng chiều vàng như mật.', 'Hoàng hôn hôm nay đẹp quá.']], [h => h >= 18.6, ['Đèn hải đăng quét qua rồi kìa.', 'Nghe dế kêu mà thấy bình yên.', 'Trăng sáng quá.']]];
const one = l => l[Math.floor(Math.random() * l.length)];
/** Một câu hợp cảnh cho cư dân đang ở chỗ s, tránh nhắc lại câu vừa nói. */
export function musing(s, x, z, hour, last) {
  const own = s.say ?? [], pools = [own, own, s.duty && own.length ? own : ACT[s.act] ?? [], PLACE.find(([f]) => f(x, z))[1], TIME.find(([f]) => f(hour))?.[1] ?? []].filter(l => l.length); let t = null; for (let i = 0; i < 6 && (!t || t === last); i++) t = one(one(pools)); return t;
}
/** Chuyện riêng của từng người, kể dần mỗi lần người chơi hỏi thăm. */
export const LORE = {
  mai: ['Mình đang tập một điệu múa cho lễ hội mùa xuân, mà cứ tới đoạn xoay là ngã.', 'Bố mình dạy vật lí ngay lớp mình đấy. Trốn trả bài là chuyện không tưởng!'], binh: ['Tôi hay dắt học trò ra biển học về sóng. Sách vẽ mười trang không bằng đứng nghe sóng vỗ mười phút.', 'Ngày xưa tôi suýt làm thủy thủ. May mà say sóng, nên các em mới có thầy.'], dung: ['Mình chạy từ trường ra hải đăng hết mười một phút. Tháng sau phải còn mười.', 'Trận chung kết năm ngoái mình đá hỏng quả phạt đền. Từ đó ngày nào mình cũng sút năm mươi quả.'],
  thu: ['Mình đang chép lại sổ mượn sách cũ của trường. Có những cái tên sáu mươi năm rồi chưa ai gọi.', 'Mình ít nói thôi, chứ không phải khó gần đâu.'], hoa: ['Bốn giờ sáng tôi đã nhóm lò. Mùi bánh chín là đồng hồ báo thức của cả phố đấy.', 'Công thức này của mẹ tôi. Bà chỉ dặn một câu: đừng tiếc bơ.'], long: ['Tôi học nấu ăn trên tàu viễn dương. Ở giữa biển, một bát canh nóng quý hơn vàng.', 'Quán có một chiếc ghế luôn để trống, phòng khi có người lạ cần chỗ ngồi.'], nga: ['Mình đi mua sắm vậy thôi, chứ thích nhất là nghe các cô bán hàng kể chuyện.'], quan: ['Tôi vẽ đài phun nước này lần thứ ba mươi hai. Lần nào nước cũng rơi khác đi.', 'Có người trả giá cao cho bức vẽ cổng đỏ, nhưng tôi không bán. Nó là của làng.'], bin: ['Em nuôi một con cua tên là Tướng Quân! Nó trốn mất rồi, bạn thấy thì gọi em nhé.'],
  tam: ['Con cá to nhất đời ông là con ông thả đi. Nó nhìn ông như người quen cũ.', 'Biển lặng chưa chắc đã hiền, cháu ạ. Người cũng vậy.'], ngan: ['Mình định ở đây ba ngày, giờ là tuần thứ ba rồi.', 'Mình gửi bưu thiếp cho chính mình, để về thành phố còn nhớ mùi biển.'], hai: ['Cá lên bến lúc năm giờ. Bán xong tôi về đưa thằng Bin đi học, hôm nào cũng suýt trễ.'], sau: ['Đèn hải đăng quét một vòng mười hai giây. Tôi ngủ mà nó chậm một giây là tôi tỉnh.', 'Có những đêm chẳng có con thuyền nào, nhưng đèn vẫn phải sáng. Biết đâu có người đang nhìn.'], cuc: ['Hoa cũng có tính nết đấy. Tử đằng thì nhõng nhẽo, hoa cúc thì chịu khó.', 'Bà trồng khu vườn này từ ngày ông nhà bà mất. Giờ mùa nào cũng có người tới thăm.'], dao: ['Tên mình là Đào nên năm nào mình cũng về đây chụp hoa anh đào. Hai họ hàng gặp nhau mà!'], son: ['Đường núi dốc nhất là đoạn cuối, nhưng gió ở đó cũng mát nhất.'], van: ['Ngày xưa cả làng chỉ có một chiếc đồng hồ. Ai muốn biết giờ thì nghe tiếng tàu.', 'Chờ đợi lâu quá thì nó thành bạn mình, cháu ạ.'], phuong: ['Nhà nào có chuyện vui tôi biết đầu tiên, chuyện buồn tôi cũng biết mà không kể.'], bong: ['Em có ba chiếc kẹo. Cho bạn một, cho Mít một, còn một để dành cho lúc buồn!'], tuan: ['Tôi đọc lại quyển này lần thứ chín. Người trong sách không già, chỉ có tôi già.'],
  vy: ['Mình viết nhật kí bằng mực xanh lúc vui, mực đen lúc buồn. Tháng này toàn mực xanh.'], hieu: ['Mình đang làm ống nhòm từ hai cái kính lúp. Nhìn thấy tuyết trên núi Phú Sĩ rồi nhé!'], ngoc: ['Làm lớp trưởng mệt nhất là phải công bằng với bạn thân.'], tin: ['Hai năm trực ở bãi này tôi kéo vào bờ bốn người và mười một quả bóng.', 'Biển vui khi mình biết sợ nó đúng lúc.'], muoi: ['Kem dừa là do vợ tôi nghĩ ra. Tôi chỉ giỏi khoản rao thôi.'], bay: ['Ông đi biển năm mươi năm, giờ ngồi cầu tàu câu cá con mà vẫn hồi hộp.'], nam5: ['Đèn câu mực của tôi nhìn từ trên đèo giống ngôi sao thấp nhất trời.'], tu: ['Con mực ngon phải trong như thủy tinh. Nhìn mắt nó là biết.'], lanh: ['Động tác chậm mới khó, vì phải nghe được hơi thở của mình.'], tho: ['Tôi với ông Tuấn đánh hai nghìn ván rồi. Tỉ số thì mỗi người nhớ một kiểu.'],
  thanh: ['Sáng nào tôi cũng quét lá, chiều lá lại đầy. Quét là quét cho lòng mình thôi.'], vu: ['Mình định tỏ tình ở vườn hoa. Đừng nói với Châu nhé!'], chau: ['Vũ giấu một chiếc hộp nhỏ trong túi cả tuần nay. Mình giả vờ không thấy.'], khoa: ['Hồi trước mình leo cầu thang cũng thở dốc. Bắt đầu từ một cây số thôi.'], phuc: ['Con Mực này tôi nhặt được hôm mưa bão. Thật ra là nó nhặt được tôi.'], my: ['Bông sợ tiếng tàu lắm, nên mình toàn hát cho nó nghe lúc chờ chắn.'], lam: ['Chuyến tàu bảy giờ mười có chỗ ngồi nhìn thẳng ra biển. Vì chỗ đó mà tôi chưa chuyển nhà.'], loc: ['Cá tươi phải bán trước trưa, còn chuyện vui thì bán cả ngày.'], sen: ['Người ta mua hoa vì vui, vì buồn, vì xin lỗi. Nhìn cách họ chọn là tôi biết.'], tai: ['Rau của tôi hái từ cánh đồng bên kia đồi, đẩy xe qua đường hầm là tới phố.'], kim: ['Mình pha trà sữa theo tâm trạng khách. Hôm nay bạn hợp vị đào!'],
};
const GENERAL = { child: ['Bí mật nhé: trong đường hầm có chỗ hét lên nghe như có ba người trả lời!'], teen: ['Mình tính lớn lên đi thật xa, rồi mới biết nhớ chỗ này ra sao.'], adult: ['Mình chuyển về đây vì một tấm bưu thiếp chụp cổng đỏ giữa biển.'], middle: ['Ở lâu mới thấy, làng này nhỏ mà ngày nào cũng có chuyện để kể.'], elder: ['Sống chậm một chút, cháu sẽ nghe thấy nhiều hơn.'] };
/** Câu chuyện kế tiếp của một người; kể hết thì quay lại từ đầu. */
const told = {}; export function lore(f) { const l = LORE[f.id] ?? GENERAL[f.age], i = told[f.id] = ((told[f.id] ?? -1) + 1) % l.length; return l[i]; }

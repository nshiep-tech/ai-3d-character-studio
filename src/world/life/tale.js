// Cốt truyện chính "Đêm đèn sáng": một câu chuyện gốc, năm chương, đi qua nhiều khu và nhiều cư dân.
// Bước có `who` thì gặp người đó; bước có `at` thì tới chỗ đó. Lời viết sẵn, không phải máy tự nghĩ.
export const TALE = [
  { ch: 'Chương 1: Lá thư trong chai', todo: 'Xem vật lấp lánh trên bãi cát', at: [-14.6, 75], act: 'Nhặt cái chai', prop: 'bottle', lines: ['Một cái chai thủy tinh cũ, sóng vừa đánh vào.', 'Bên trong có mảnh giấy ố vàng: "Gửi V. Đêm nào đèn sáng, anh sẽ đợi em ở cổng đỏ giữa biển."', 'Không có tên người gửi. Có lẽ người đi biển lâu năm sẽ biết.'] },
  { ch: 'Chương 1: Lá thư trong chai', todo: 'Hỏi Ông Tâm về lá thư', who: 'tam', lines: ['Để ông xem nào... Giấy này phải hơn năm chục năm rồi.', 'Hồi ông còn trẻ, tối nào hải đăng sáng là cả làng thả đèn ra cổng đỏ. Rồi một trận bão, đèn tắt, lệ ấy cũng mất.', 'Cháu lên hỏi Bác Sáu giữ hải đăng xem. Sổ trực cũ bác ấy còn giữ đấy.'] },
  { ch: 'Chương 2: Ngọn đèn cũ', todo: 'Tìm Bác Sáu, người giữ hải đăng', who: 'sau', lines: ['Nét chữ này... là của chú Nam, người giữ đèn trước bác.', 'Đêm bão năm ấy chú mang đèn ra cổng đỏ dẫn thuyền về. Thuyền về đủ, còn chú thì không.', 'Trong sổ chú chỉ nhắc một người tên V., hay đọc sách ở trường. Cháu hỏi Thu thử, con bé giữ tủ sách cũ.'] },
  { ch: 'Chương 2: Ngọn đèn cũ', todo: 'Hỏi Thu về tủ sách cũ ở trường', who: 'thu', lines: ['Chữ V à? Bạn chờ mình một chút...', 'Đây rồi. Thẻ mượn sách sáu mươi năm trước: "Vân". Quyển nào cũng về biển.', 'Mình chỉ biết một người tên Vân lớn tuổi thế thôi. Cụ hay ngồi ở công viên bên hồ.'] },
  { ch: 'Chương 3: Người chờ bên hồ', todo: 'Đưa lá thư cho Cụ Vân', who: 'van', lines: ['...', 'Cụ đọc đi đọc lại lá thư này trong đầu suốt sáu mươi năm, mà chưa từng cầm nó trên tay.', 'Hồi còn khỏe, tối nào cụ cũng lên đồi ngóng cổng đỏ, mà đèn thì không sáng nữa.', 'Nếu cháu ra được ngoài ấy, xem giúp cụ chiếc đèn của anh Nam còn không nhé.'] },
  { ch: 'Chương 4: Chiếc đèn ngoài khơi', todo: 'Lấy thuyền ra cổng đỏ giữa biển', at: [10.5, 97], r: 5, sea: true, act: 'Vớt chiếc đèn', prop: 'lamp', lines: ['Kẹt dưới chân cổng là một chiếc đèn đồng, rêu bám kín.', 'Lau lớp rêu đi, bạn thấy hai chữ khắc nhỏ: "N và V".', 'Đèn hỏng bấc rồi. Cần một người khéo tay sửa lại.'] },
  { ch: 'Chương 4: Chiếc đèn ngoài khơi', todo: 'Nhờ họa sĩ Quân sửa đèn', who: 'quan', lines: ['Đèn đẹp quá! Để mình thay bấc, đánh lại lớp đồng.', 'Xong rồi đây. Mình vẽ thêm mấy chục chiếc đèn giấy, đủ cho cả làng thả.', 'Bạn báo Bác Sáu bật hải đăng tối nay đi!'] },
  { ch: 'Chương 5: Đêm đèn sáng', todo: 'Báo Bác Sáu bật lại hải đăng', who: 'sau', lines: ['Sáu mươi năm rồi mới có người mang được đèn của chú Nam về.', 'Bác sẽ bật đèn. Cháu mời Cụ Vân xuống bãi biển nhé.'] },
  { ch: 'Chương 5: Đêm đèn sáng', todo: 'Mời Cụ Vân xuống biển', who: 'van', lines: ['Hải đăng sáng lại thật sao?', 'Ừ, cụ đi. Cụ đã chờ đêm nay lâu lắm rồi.'] },
  { ch: 'Chương 5: Đêm đèn sáng', todo: 'Ra bãi cát thả đèn', at: [10.5, 75.6], r: 2.5, act: 'Thả đèn', prop: 'lamp', end: true, lines: ['Đèn hải đăng quét một vòng trên mặt biển.', 'Từng chiếc đèn giấy trôi về phía cổng đỏ, sáng như những vì sao rơi xuống nước.', '"Anh Nam," Cụ Vân nói khẽ, "đèn sáng rồi."', 'Từ đêm ấy, làng ven biển lại có lệ thả đèn. Hết truyện. Cảm ơn bạn đã đưa lá thư về đúng người.'] },
];
/** Tiến độ nằm chung với chuyện làng (story.s.tale), nên tắt trang vẫn còn. */
export class Tale {
  constructor(story) { this.s = story.s; this.story = story; this.s.tale ??= { i: 0, hide: false }; }
  get i() { return this.s.tale.i; }
  get now() { return this.s.tale.hide ? null : TALE[this.i] ?? null; }
  get done() { return this.i >= TALE.length; }
  next() { const t = TALE[this.i]; this.s.tale.i++; if (t?.end) { this.s.coins += 100; this.story.news('Cả làng thả đèn trên biển.'); } this.story.save(); }
  hide(v) { this.s.tale.hide = v; this.story.save(); }
  again() { this.s.tale = { i: 0, hide: false }; this.story.save(); }
}

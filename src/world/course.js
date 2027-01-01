// Hướng đi khi giữ cần: lấy theo góc nhìn lúc bắt đầu đi, rồi giữ nguyên trong lúc người chơi xoay máy quay.
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), TURN = 0.35;
export class Course {
  constructor() { this.base = null; this.held = false; this.at = 0; }
  /** Góc gốc để đổi hướng cần thành hướng trong thế giới.
   *  view: góc máy quay. n: độ đẩy cần. ang: hướng cần. looking: máy quay đang được xoay. eye: góc nhìn thứ nhất. heading: hướng xe, thuyền đang chạy (nếu có).
   *  Xoay máy thì người vẫn đi thẳng đường cũ. Thả cần hoặc bẻ cần sang hướng khác (quá 20 độ) thì tính lại theo góc nhìn mới. */
  yaw(view, { n, ang, looking, eye = false, heading = null }) {
    if (n <= 0.12 || eye || this.base === null) { this.base = view; this.held = false; this.at = ang; return view; }
    if (looking) { if (!this.held) { this.held = true; this.at = ang; } return this.base; }
    if (this.held && (Math.abs(wrap(ang - this.at)) > TURN || Math.abs(wrap(view - this.base)) < 0.03 || heading !== null && Math.abs(wrap(view - heading)) < 0.06)) this.held = false;
    if (!this.held) this.base = view; return this.base;
  }
}

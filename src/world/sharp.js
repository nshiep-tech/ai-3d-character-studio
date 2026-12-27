// Giữ độ nét theo sức máy. Chỉ hạ khi máy chậm đều nhiều giây, không hạ vì vài lần khựng lúc tải; máy khỏe lại thì nét trở lại.
export class Sharpness {
  /** max: nét nhất; min: không bao giờ mờ hơn mức này. */
  constructor(max, min) { this.max = max; this.min = Math.min(min, max); this.ratio = max; this.cap = max; this.t = []; this.sum = 0; this.good = 0; }
  /** dt: giây của khung vừa rồi; busy: đang tải thêm phòng. Trả về true khi độ nét đổi. */
  frame(dt, busy = false) {
    if (busy || dt <= 0 || dt > 0.5) { this.t.length = 0; this.sum = 0; return false; }
    this.t.push(dt); if ((this.sum += dt) < 4) return false;
    const mid = this.t.sort((a, b) => a - b)[this.t.length >> 1], old = this.ratio; this.t = []; this.sum = 0;
    if (mid > 1 / 24) { this.good = 0; if (old > this.min) { this.ratio = Math.max(this.min, old * 0.85); this.cap = this.ratio * 1.08; } }
    else if (mid < 1 / 40) { if (++this.good > 2 && old < this.max) { this.good = 0; this.ratio = Math.min(this.max, this.cap, old * 1.18); this.cap = Math.min(this.max, this.cap * 1.06); } }
    else this.good = 0;
    return this.ratio !== old;
  }
}

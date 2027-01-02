// Giao thông: xe máy, xe đạp, ô tô, xe buýt chạy bên phải, giữ khoảng cách, dừng trước vạch khi đèn đỏ hoặc có người qua đường.
// Phần tính toán (Lane) không dùng đồ họa nên kiểm được bằng node.
export const KINDS = { scooter: { len: 1.9, v: 7.5, gap: 1.3 }, bicycle: { len: 1.8, v: 3.6, gap: 1.2 }, car: { len: 4.2, v: 9, gap: 2.2 }, bus: { len: 9.4, v: 7.2, gap: 3 } };
export class Lane {
  /** P: các điểm giữa đường; side: 1 đi xuôi, -1 đi ngược; off: cách tim đường; stops: các vạch dừng theo mét dọc tuyến. */
  constructor(P, side, off, stops = []) { this.P = P; this.side = side; this.off = off; this.S = [0]; for (let i = 1; i < P.length; i++) this.S.push(this.S[i - 1] + Math.hypot(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z)); this.len = this.S.at(-1); this.stops = stops.map(s => (side > 0 ? s : this.len - s)); this.cars = []; this.k = 0; }
  add(kind, s, tint = 0) { this.cars.push({ kind, ...KINDS[kind], s, u: 0, want: KINDS[kind].v * (0.85 + ((this.cars.length * 37) % 10) * 0.03), tint }); this.cars.sort((a, b) => b.s - a.s); }
  /** red(i): vạch i đang đỏ; block: [s, ...] vật cản (người chơi) dọc làn. */
  step(dt, red = () => false, block = []) {
    const C = this.cars, n = C.length; for (let i = 0; i < n; i++) { const c = C[i], a = C[(i - 1 + n) % n]; let d = n > 1 ? ((a.s - a.len / 2 - c.s - c.len / 2) % this.len + this.len) % this.len : this.len, v = a?.u ?? c.want; const cut = (s, u) => { const g = s - c.s - c.len / 2; if (g > -0.3 && g < d) { d = Math.max(0, g); v = u; } }; this.stops.forEach((s, j) => { if (red(j) && s - c.s - c.len / 2 > c.u * c.u / 9 - 0.3) cut(s, 0); }); for (const s of block) cut(s - 1, 0);
      const A = 1.9, Bk = 3, star = c.gap + Math.max(0, c.u * 1.05 + c.u * (c.u - v) / (2 * Math.sqrt(A * Bk))), acc = A * (1 - (c.u / c.want) ** 4 - (star / Math.max(0.15, d)) ** 2); c.u = Math.max(0, c.u + Math.max(-9, acc) * dt); if (d < 0.25) c.u = 0; c.s += c.u * dt; c.brake = acc < -1; }
    for (const c of C) if (c.s > this.len) { c.s -= this.len; this.k++; } C.sort((a, b) => b.s - a.s);
  }
  /** Vị trí và hướng của một quãng s. */
  at(s, o = {}) { let t = this.side > 0 ? s : this.len - s; t = Math.max(0, Math.min(this.len - 1e-3, t)); let a = 0, b = this.S.length - 1; while (b - a > 1) { const m = (a + b) >> 1; this.S[m] <= t ? a = m : b = m; } const p = this.P[a], q = this.P[a + 1], L = this.S[a + 1] - this.S[a], u = (t - this.S[a]) / L, tx = (q.x - p.x) / L, tz = (q.z - p.z) / L, h = this.side; o.x = p.x + (q.x - p.x) * u - tz * this.off * h; o.z = p.z + (q.z - p.z) * u + tx * this.off * h; o.y = p.y + (q.y - p.y) * u; o.h = Math.atan2(tx * h, tz * h); return o; }
  /** Người ở (x, z) chiếu xuống làn: quãng s nếu đang đứng trong lòng làn, không thì null. */
  hold(x, z, half = 1.5) { let best = null, bd = half; for (let i = 0; i < this.P.length - 1; i++) { const p = this.P[i], q = this.P[i + 1]; if (Math.abs(p.x - x) > 14 || Math.abs(p.z - z) > 14) continue; const L = this.S[i + 1] - this.S[i], tx = (q.x - p.x) / L, tz = (q.z - p.z) / L, u = (x - p.x) * tx + (z - p.z) * tz; if (u < 0 || u > L) continue; const d = Math.abs(-(x - p.x) * tz + (z - p.z) * tx - this.off * this.side); if (d < bd) { bd = d; best = this.S[i] + u; } } return best === null ? null : this.side > 0 ? best : this.len - best; }
}
/** Mật độ xe theo thời điểm trong ngày. */
export const DENSITY = { dawn: 0.3, morning: 1, day: 0.7, afternoon: 0.85, sunset: 1, dusk: 0.9, night: 0.55, late: 0.15 };

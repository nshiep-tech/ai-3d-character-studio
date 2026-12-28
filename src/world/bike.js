// Xe đạp phố kiểu Nhật: khung ống cong thấp, giỏ mây đan, chắn xích, chắn bùn, đèn, chuông, chân chống. Tất cả bằng ống tròn mịn nên nhìn gần vẫn gọn.
import * as THREE from 'three';
export const R = 0.33, AXLE = 0.55, CRANK = [0, 0.3, 0.02];
const STEEL = '#d5dbe4', LEATHER = '#8a5638', TIRE = '#37334a', CREAM = '#f7e9cf', TAU = Math.PI * 2;
/** Đường cong mềm qua các điểm. */
const bend = (pts, n = 14) => new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, 'centripetal').getPoints(n).map(p => p.toArray());
const ring = (r, y, z, n = 40, x = 0) => Array.from({ length: n + 1 }, (_, i) => [x, y + Math.sin(i / n * TAU) * r, z + Math.cos(i / n * TAU) * r]);
const arc = (r, y, z, a0, a1, n = 18, x = 0) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [x, y + Math.sin(a) * r, z + Math.cos(a) * r]; });

/** Khung, tay lái, yên, giỏ. +Z là phía trước. */
export function frame(k, color) {
  const t = (p, r, c = color, n = 10) => k.tube(p, r, c, n), bb = CRANK, head = [0, 0.84, 0.37], low = [0, 0.68, 0.415], seat = [0, 0.74, -0.2];
  t(bend([head, [0, 0.6, 0.25], [0, 0.4, 0.1], bb]), 0.021); t(bend([[0, 0.76, 0.392], [0, 0.6, 0.2], [0, 0.5, 0.02], [0, 0.5, -0.115]]), 0.016); // hai ống uốn cong song song, bước qua dễ
  t([bb, seat], 0.019); t([seat, [0, 0.88, -0.245]], 0.0125, STEEL); t([[0, 0.9, 0.352], low], 0.026); t([[0, 0.655, 0.422], [0, 0.69, 0.412]], 0.031, STEEL); t([[0, 0.885, 0.356], [0, 0.91, 0.349]], 0.031, STEEL);
  for (const s of [-1, 1]) {
    t(bend([[s * 0.018, 0.67, 0.417], [s * 0.05, 0.6, 0.44], [s * 0.052, 0.46, 0.49], [s * 0.05, R, AXLE]]), 0.0125); // càng trước cong
    t(bend([[0, 0.3, -0.03], [s * 0.042, 0.31, -0.16], [s * 0.05, R, -AXLE]], 8), 0.0105); t(bend([[0, 0.68, -0.185], [s * 0.045, 0.6, -0.27], [s * 0.05, R, -AXLE]], 8), 0.0095);
    t([[s * 0.036, R, s * 0 + AXLE], [s * 0.066, R, AXLE]], 0.017, STEEL); t([[s * 0.036, R, -AXLE], [s * 0.066, R, -AXLE]], 0.017, STEEL);
    t(bend([[0, 1.0, 0.325], [s * 0.1, 1.045, 0.345], [s * 0.22, 1.05, 0.29], [s * 0.27, 1.02, 0.17], [s * 0.275, 1.005, 0.06]]), 0.0115, STEEL); t([[s * 0.272, 1.013, 0.145], [s * 0.276, 1.004, 0.035]], 0.0185, LEATHER, 12); t([[s * 0.276, 1.004, 0.037], [s * 0.2762, 1.003, 0.03]], 0.021, LEATHER, 12); // tay nắm bọc da
    t(bend([[s * 0.25, 1.03, 0.2], [s * 0.25, 1.0, 0.18], [s * 0.262, 0.985, 0.1]], 6), 0.005, STEEL, 6); t(bend([[s * 0.24, 1.035, 0.23], [s * 0.12, 0.98, 0.42], [0, 0.86, 0.42]], 10), 0.0035, '#4a4560', 5); // tay phanh, dây phanh
    t(bend([[s * 0.056, R, -AXLE], [s * 0.06, 0.56, -0.62], [s * 0.05, 0.705, -0.66]], 8), 0.006, STEEL, 6);
  }
  t([[0, 0.885, 0.354], [0, 1.005, 0.32]], 0.0135, STEEL); t([[-0.03, 1.0, 0.322], [0.03, 1.0, 0.322]], 0.02, STEEL);
  // chắn bùn ôm bánh, chắn xích
  for (const [z, a0, a1] of [[AXLE, 0.55, 2.85], [-AXLE, 0.35, 3.35]]) for (const [o, y] of [[-0.022, -0.003], [0, 0.003], [0.022, -0.003]]) t(arc(R + 0.034 + y, R, z, a0, a1, 22, o), 0.0135, color, 6);
  k.surf((u, v) => { const z = 0.13 - u * 0.62, h = 0.085 - 0.045 * u; return [0.062 + 0.012 * Math.sin(v * Math.PI), 0.3 + 0.03 * u - h + v * 2 * h, z]; }, [0, 0.15, 0.4, 0.7, 1], [0, 0.25, 0.5, 0.75, 1], { color: CREAM, flip: -1 }); k.surf((u, v) => { const z = 0.13 - u * 0.62, h = 0.085 - 0.045 * u; return [0.06, 0.3 + 0.03 * u - h + v * 2 * h, z]; }, [0, 0.5, 1], [0, 1], { color: CREAM, flip: 1 });
  // yên bọc da có lò xo
  k.surf((u, v) => { const a = v * TAU, w = 0.028 + 0.062 * Math.min(1, Math.max(0, (u - 0.32) / 0.5)) ** 1.4 * (u > 0.93 ? 0.88 : 1), e = Math.sin(Math.min(1, u * 9) * Math.PI / 2) * Math.sin(Math.min(1, (1 - u) * 7) * Math.PI / 2); return [Math.cos(a) * w * e, 0.915 + (Math.sin(a) > 0 ? 0.026 : 0.034) * Math.sin(a) * e + 0.012 * u, -0.13 - u * 0.255]; }, Array.from({ length: 13 }, (_, i) => i / 12), Array.from({ length: 15 }, (_, i) => i / 14), { color: LEATHER, flip: 1 });
  for (const s of [-1, 1]) t(Array.from({ length: 29 }, (_, i) => [s * 0.045 + Math.cos(i * 0.9) * 0.013, 0.865 + i * 0.0012, -0.335 + Math.sin(i * 0.9) * 0.013]), 0.0032, STEEL, 5);
  // baga sau
  for (const s of [-1, 0, 1]) t(bend([[s * 0.05, 0.705, -0.36], [s * 0.052, 0.71, -0.55], [s * 0.045, 0.705, -0.74]], 6), 0.0055, STEEL, 6); for (const z of [-0.4, -0.55, -0.7]) t([[-0.052, 0.708, z], [0.052, 0.708, z]], 0.005, STEEL, 6); t([[0, 0.655, -0.76], [0, 0.655, -0.772]], 0.026, '#ff5a4a', 12);
  // giỏ mây: nan dọc, vành đan ngang, đáy
  const bx = (u, h) => { const a = u * TAU, e = 0.42, W = 0.125 + h * 0.05, D = 0.09 + h * 0.035, q = v => Math.sign(v) * Math.abs(v) ** e; return [q(Math.cos(a)) * W, 0.74 + h * 0.23, 0.6 + h * 0.02 + q(Math.sin(a)) * D]; };
  for (let j = 0; j <= 7; j++) t(Array.from({ length: 41 }, (_, i) => { const p = bx(i / 40, j / 7), w = j && j < 7 ? 0.003 * (i + j & 1 ? 1 : -1) : 0; p[0] *= 1 + w * 5; p[2] += (p[2] - 0.6) * w * 5; return p; }), j === 7 ? 0.0105 : 0.0062, j === 7 ? '#b07a48' : '#d8a86c', 5); for (let i = 0; i < 26; i++) t([bx(i / 26, 0), bx(i / 26, 1)], 0.0045, '#c08e56', 4); k.box(0.25, 0.012, 0.18, 0, 0.735, 0.6, 'plank', '#d8a86c');
  t([[0, 0.72, 0.42], [0, 0.735, 0.56]], 0.009, STEEL, 6); for (const s of [-1, 1]) t([[s * 0.09, 0.735, 0.62], [s * 0.056, R + 0.02, AXLE]], 0.005, STEEL, 5);
  // đèn trước, chuông, chân chống
  k.with(new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(0, 0.655, 0.47), q => { q.cyl(0.02, 0.04, 0.05, 0, 0, 0, STEEL, 14); q.cyl(0.04, 0.034, 0.014, 0, 0.05, 0, '#fff3c0', 14); }); k.cyl(0.023, 0.017, 0.012, -0.13, 1.055, 0.33, STEEL, 12); k.cyl(0.017, 0.004, 0.009, -0.13, 1.067, 0.33, STEEL, 12);
}
/** Bánh: lốp tròn, vành, nan hoa bắt chéo, trục. Quay quanh X, dùng chung cho mọi xe. */
export function wheel(k) {
  k.tube(ring(R - 0.018, 0, 0, 44), 0.0185, TIRE, 9); k.tube(ring(R - 0.018, 0, 0, 44), [...Array(45)].map(() => 0.0193), CREAM, 3); k.tube(ring(R - 0.042, 0, 0, 36), 0.0085, STEEL, 6);
  for (let i = 0; i < 20; i++) { const a = i / 20 * TAU, s = i % 2 ? 1 : -1, b = a + (i % 4 < 2 ? 0.5 : -0.5); k.tube([[s * 0.026, Math.sin(b) * 0.022, Math.cos(b) * 0.022], [0, Math.sin(a) * (R - 0.045), Math.cos(a) * (R - 0.045)]], 0.0016, '#eef2f8', 3); }
  k.tube([[-0.036, 0, 0], [-0.026, 0, 0], [0.026, 0, 0], [0.036, 0, 0]], [0.012, 0.022, 0.022, 0.012], STEEL, 12);
}
/** Đùi đĩa và bàn đạp, quay quanh X. */
export function crank(k) {
  k.tube(ring(0.078, 0, 0, 24, 0.045), 0.006, STEEL, 5); k.tube([[-0.07, 0, 0], [0.07, 0, 0]], 0.012, STEEL, 10); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; k.tube([[0.045, 0, 0], [0.045, Math.sin(a) * 0.076, Math.cos(a) * 0.076]], 0.005, STEEL, 4); }
  for (const s of [-1, 1]) { k.tube([[s * 0.072, 0, 0], [s * 0.078, s * 0.17, 0]], 0.0095, STEEL, 8); for (const z of [-0.028, 0.028]) k.tube([[s * 0.085, s * 0.17, z], [s * 0.165, s * 0.17, z]], 0.012, TIRE, 7); k.tube([[s * 0.075, s * 0.17, 0], [s * 0.165, s * 0.17, 0]], 0.005, STEEL, 6); }
}
/** Chân chống: chỉ hiện khi dựng xe. */
export const stand = k => k.tube([[-0.05, 0.31, -0.5], [-0.12, 0.17, -0.47], [-0.185, 0.02, -0.44]], 0.0085, STEEL, 7);

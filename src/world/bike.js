// Xe đạp phố kiểu Nhật: khung ống cong thấp, giỏ mây đan, chắn xích, chắn bùn, đèn, chuông, chân chống. Tất cả bằng ống tròn mịn nên nhìn gần vẫn gọn.
import * as THREE from 'three';
export const R = 0.33, AXLE = 0.55, CRANK = [0, 0.3, 0.02];
const STEEL = '#d5dbe4', LEATHER = '#8a5638', TIRE = '#37334a', CREAM = '#f7e9cf', TAU = Math.PI * 2;
/** Đường cong mềm qua các điểm. */
const bend = (pts, n = 14) => new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, 'centripetal').getPoints(n).map(p => p.toArray());
const ring = (r, y, z, n = 40, x = 0) => Array.from({ length: n + 1 }, (_, i) => [x, y + Math.sin(i / n * TAU) * r, z + Math.cos(i / n * TAU) * r]);
const arc = (r, y, z, a0, a1, n = 18, x = 0) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [x, y + Math.sin(a) * r, z + Math.cos(a) * r]; });

/** Năm chiếc xe, mỗi chiếc một dáng: màu khung, màu phụ, lốp, kiểu khung, đồ chở. Chỗ ngồi, tay lái, bàn đạp giống nhau nên ai cũng đạp được mọi xe. */
export const STYLES = [
  { id: 'hoa', name: 'Xe giỏ hoa', color: '#7fcdbb', trim: CREAM, tire: TIRE, wall: CREAM, leather: LEATHER, basket: '#d8a86c' },
  { id: 'dua', name: 'Xe đường trường', color: '#2f62c4', trim: '#ffffff', tire: '#2c2b38', wall: '#e9a53b', leather: '#2f3040', straight: true },
  { id: 'banh', name: 'Xe tiệm bánh', color: '#f2b632', trim: '#fff6df', tire: TIRE, wall: '#ffffff', leather: '#7a4a2e' },
  { id: 'hong', name: 'Xe hồng gấu bông', color: '#f49ab8', trim: '#ffffff', tire: '#5b4a5e', wall: '#ffe3ee', leather: '#f7ece2', basket: '#fbf3ea' },
  { id: 'bien', name: 'Xe đi biển', color: '#e8604c', trim: '#fdf0d8', tire: '#f3dfbd', wall: '#ffffff', leather: '#a9693f', fat: 1 },
];
const PETAL = { hồng: ['#ff8fb4', '#ffd45e'], trắng: ['#ffffff', '#ffc93c'], vàng: ['#ffcf3a', '#8a5226'], tím: ['#b79af0', '#fff0b0'], cam: ['#ff9b5c', '#fff0b0'] };
/** Một bông hoa: cuống, năm tới tám cánh cong, nhụy. dir: hướng nhìn của bông. */
function flower(k, x, y, z, r, kind, dir, n = 6) {
  const [c, eye] = PETAL[kind], q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...dir).normalize());
  k.tube([[x * 0.55, 0.8, 0.6 + (z - 0.6) * 0.6], [x * 0.85, (y + 0.8) / 2, 0.6 + (z - 0.6) * 0.85], [x, y, z]], 0.004, '#5f9a4a', 4);
  k.with(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(r, r, r)), g => {
    for (let i = 0; i < n; i++) { const a = i / n * TAU, w = 0.62 * TAU / n, P = (b, d, h) => [Math.cos(a + b) * d, h, Math.sin(a + b) * d], o = [0, 0.02, 0], l = P(-w, 0.62, 0.2), m = P(0, 1, 0.12), e = P(w, 0.62, 0.2); for (const f of [[o, m, l], [o, e, m], [o, l, m], [o, m, e]]) g.tri(...f, 'plain', c); }
    g.cyl(0.26, 0.2, 0.16, 0, 0.06, 0, eye, 8); });
}
/** Khối tròn mềm (gấu bông, bánh). */
const blob = (k, x, y, z, a, b, c, color, seg = 10) => k.surf((u, v) => { const p = u * Math.PI, t = v * TAU; return [x + Math.sin(p) * Math.cos(t) * a, y + Math.cos(p) * b, z + Math.sin(p) * Math.sin(t) * c]; }, Array.from({ length: seg - 2 }, (_, i) => i / (seg - 3)), Array.from({ length: seg + 1 }, (_, i) => i / seg), { color, flip: 1 });

/** Khung, tay lái, yên, đồ chở. +Z là phía trước. */
export function frame(k, S) {
  const { color, trim, leather } = S, t = (p, r, c = color, n = 10) => k.tube(p, r, c, n), bb = CRANK, head = [0, 0.84, 0.37], low = [0, 0.68, 0.415], seat = [0, 0.74, -0.2];
  if (S.straight) { t([[0, 0.8, 0.38], [0, 0.735, -0.185]], 0.019); t([[0, 0.72, 0.4], bb], 0.022); t([[0, 0.755, -0.01], [0, 0.775, 0.17]], 0.0197, trim); t([[0, 0.55, 0.234], [0, 0.45, 0.156]], 0.0227, trim); for (const y of [0.42, 0.5]) t(ring(0.036, 0, 0, 12).map(p => [p[2], y, 0.1 + p[1] * 0.6]), 0.003, STEEL, 4); k.cyl(0.03, 0.03, 0.15, 0, 0.42, 0.1, '#9fd6ef', 12); k.cyl(0.018, 0.016, 0.03, 0, 0.57, 0.1, '#ffffff', 10); }
  else if (S.fat) { t(bend([head, [0, 0.72, 0.16], [0, 0.66, -0.02], [0, 0.7, -0.19]]), 0.022); t(bend([low, [0, 0.5, 0.26], [0, 0.36, 0.12], bb]), 0.021); t(bend([[0, 0.75, 0.39], [0, 0.6, 0.2], [0, 0.55, 0.03], [0, 0.6, -0.16]]), 0.013, trim); }
  else { t(bend([head, [0, 0.6, 0.25], [0, 0.4, 0.1], bb]), 0.021); t(bend([[0, 0.76, 0.392], [0, 0.6, 0.2], [0, 0.5, 0.02], [0, 0.5, -0.115]]), 0.016); } // hai ống uốn cong song song, bước qua dễ
  t([bb, seat], 0.019); t([seat, [0, 0.88, -0.245]], 0.0125, STEEL); t([[0, 0.9, 0.352], low], 0.026); t([[0, 0.655, 0.422], [0, 0.69, 0.412]], 0.031, STEEL); t([[0, 0.885, 0.356], [0, 0.91, 0.349]], 0.031, STEEL);
  for (const s of [-1, 1]) {
    t(bend([[s * 0.018, 0.67, 0.417], [s * 0.05, 0.6, 0.44], [s * 0.052, 0.46, 0.49], [s * 0.05, R, AXLE]]), 0.0125); // càng trước cong
    t(bend([[0, 0.3, -0.03], [s * 0.042, 0.31, -0.16], [s * 0.05, R, -AXLE]], 8), 0.0105); t(bend([[0, 0.68, -0.185], [s * 0.045, 0.6, -0.27], [s * 0.05, R, -AXLE]], 8), 0.0095);
    t([[s * 0.036, R, s * 0 + AXLE], [s * 0.066, R, AXLE]], 0.017, STEEL); t([[s * 0.036, R, -AXLE], [s * 0.066, R, -AXLE]], 0.017, STEEL);
    t(bend([[0, 1.0, 0.325], [s * 0.1, 1.045, 0.345], [s * 0.22, 1.05, 0.29], [s * 0.27, 1.02, 0.17], [s * 0.275, 1.005, 0.06]]), 0.0115, STEEL); t([[s * 0.272, 1.013, 0.145], [s * 0.276, 1.004, 0.035]], 0.0185, leather, 12); t([[s * 0.276, 1.004, 0.037], [s * 0.2762, 1.003, 0.03]], 0.021, trim, 12); // tay nắm bọc da
    t(bend([[s * 0.25, 1.03, 0.2], [s * 0.25, 1.0, 0.18], [s * 0.262, 0.985, 0.1]], 6), 0.005, STEEL, 6); t(bend([[s * 0.24, 1.035, 0.23], [s * 0.12, 0.98, 0.42], [0, 0.86, 0.42]], 10), 0.0035, '#4a4560', 5); // tay phanh, dây phanh
    t(bend([[s * 0.056, R, -AXLE], [s * 0.06, 0.56, -0.62], [s * 0.05, 0.705, -0.66]], 8), 0.006, STEEL, 6);
  }
  t([[0, 0.885, 0.354], [0, 1.005, 0.32]], 0.0135, STEEL); t([[-0.03, 1.0, 0.322], [0.03, 1.0, 0.322]], 0.02, STEEL);
  // chắn bùn ôm bánh, chắn xích
  if (!S.straight) for (const [z, a0, a1] of [[AXLE, 0.55, 2.85], [-AXLE, 0.35, 3.35]]) for (const [o, y] of [[-0.022, -0.003], [0, 0.003], [0.022, -0.003]]) t(arc(R + (S.fat ? 0.042 : 0.034) + y, R, z, a0, a1, 22, o), 0.0135, o ? color : trim, 6);
  const G = (u, v, x) => { const z = 0.125 - u * 0.64, r = Math.sqrt(Math.max(0, Math.min(1, u * 7) * (2 - Math.min(1, u * 7)))) * Math.sqrt(Math.max(0, Math.min(1, (1 - u) * 14) * (2 - Math.min(1, (1 - u) * 14)))), h = (0.07 - 0.042 * u ** 0.7) * r; return [x, 0.3 + 0.03 * u - h + v * 2 * h, z]; }, GU = [0, 0.02, 0.06, 0.12, 0.3, 0.6, 0.85, 0.94, 0.98, 1];
  if (S.straight) { for (const e of [-1, 1]) t([[0.05, 0.3 + e * 0.075, 0.02], [0.05, 0.33 + e * 0.032, -AXLE]], 0.0045, STEEL, 5); } else { k.surf((u, v) => { const q = G(u, v, 0.06); q[0] += 0.014 * Math.sin(v * Math.PI); return q; }, GU, [0, 0.2, 0.5, 0.8, 1], { color: (u, v) => (v > 0.36 && v < 0.64 && u > 0.1 && u < 0.9 ? trim : color), flip: -1 }); k.surf((u, v) => G(u, v, 0.058), GU, [0, 1], { color, flip: 1 }); }
  // yên bọc da có lò xo
  k.surf((u, v) => { const a = v * TAU, w = 0.028 + 0.062 * Math.min(1, Math.max(0, (u - 0.32) / 0.5)) ** 1.4 * (u > 0.93 ? 0.88 : 1), e = Math.sin(Math.min(1, u * 9) * Math.PI / 2) * Math.sin(Math.min(1, (1 - u) * 7) * Math.PI / 2); return [Math.cos(a) * w * e, 0.915 + (Math.sin(a) > 0 ? 0.026 : 0.034) * Math.sin(a) * e + 0.012 * u, -0.13 - u * 0.255]; }, Array.from({ length: 13 }, (_, i) => i / 12), Array.from({ length: 15 }, (_, i) => i / 14), { color: leather, flip: 1 });
  for (const s of [-1, 1]) t(Array.from({ length: 29 }, (_, i) => [s * 0.045 + Math.cos(i * 0.9) * 0.013, 0.865 + i * 0.0012, -0.335 + Math.sin(i * 0.9) * 0.013]), 0.0032, STEEL, 5);
  // baga sau
  if (!S.straight) {
  for (const s of [-1, 0, 1]) t(bend([[s * 0.05, 0.705, -0.36], [s * 0.052, 0.71, -0.55], [s * 0.045, 0.705, -0.74]], 6), 0.0055, STEEL, 6); for (const z of [-0.4, -0.55, -0.7]) t([[-0.052, 0.708, z], [0.052, 0.708, z]], 0.005, STEEL, 6); t([[0, 0.655, -0.76], [0, 0.655, -0.772]], 0.026, '#ff5a4a', 12);
  }
  if (S.basket) { // giỏ mây: nan dọc, vành đan ngang, đáy
  const bx = (u, h) => { const a = u * TAU, e = 0.42, W = 0.125 + h * 0.05, D = 0.09 + h * 0.035, q = v => Math.sign(v) * Math.abs(v) ** e; return [q(Math.cos(a)) * W, 0.74 + h * 0.23, 0.6 + h * 0.02 + q(Math.sin(a)) * D]; };
  for (let j = 0; j <= 7; j++) t(Array.from({ length: 41 }, (_, i) => { const p = bx(i / 40, j / 7), w = j && j < 7 ? 0.003 * (i + j & 1 ? 1 : -1) : 0; p[0] *= 1 + w * 5; p[2] += (p[2] - 0.6) * w * 5; return p; }), j === 7 ? 0.0105 : 0.0062, j === 7 ? (S.id === 'hoa' ? '#b07a48' : '#f3b6cb') : S.basket, 5); for (let i = 0; i < 26; i++) t([bx(i / 26, 0), bx(i / 26, 1)], 0.0045, S.id === 'hoa' ? '#c08e56' : '#eadccd', 4); k.box(0.25, 0.012, 0.18, 0, 0.735, 0.6, 'plank', S.basket);
  t([[0, 0.72, 0.42], [0, 0.735, 0.56]], 0.009, STEEL, 6); for (const s of [-1, 1]) t([[s * 0.09, 0.735, 0.62], [s * 0.056, R + 0.02, AXLE]], 0.005, STEEL, 5);
  }
  if (S.id === 'hoa') { // giỏ đầy hoa, lá xanh lót dưới, nơ trước giỏ
    const kinds = Object.keys(PETAL); for (let i = 0; i < 26; i++) { const a = i * 2.4, d = Math.sqrt((i + 0.5) / 26), x = Math.cos(a) * d * 0.17, z = 0.62 + Math.sin(a) * d * 0.125; flower(k, x, 1.0 + (1 - d * d) * 0.1 + (i % 3) * 0.012, z, 0.036 + (i % 4) * 0.006, kinds[(i * 2 + (i % 7 === 0 ? 1 : 0)) % 5], [x * 5, 1, (z - 0.6) * 5 + 0.15], 5 + i % 3); }
    for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, c = Math.cos(a), q = Math.sin(a), o = [c * 0.12, 0.95, 0.62 + q * 0.09], e = [c * 0.235, 0.985 + (i % 3) * 0.02, 0.62 + q * 0.18], l = [c * 0.175 - q * 0.03, 1.0, 0.62 + q * 0.135 + c * 0.03], m = [c * 0.175 + q * 0.03, 1.0, 0.62 + q * 0.135 - c * 0.03]; for (const f of [[o, l, e], [o, e, m], [o, e, l], [o, m, e]]) k.tri(...f, 'plain', i % 2 ? '#5f9f4e' : '#7dbb5c'); }
    for (const q of [-1, 1]) { t(bend([[0, 0.9, 0.735], [q * 0.05, 0.935, 0.75], [q * 0.06, 0.885, 0.75], [0, 0.9, 0.735]], 10), 0.008, '#f36fb4', 6); t(bend([[0, 0.9, 0.735], [q * 0.02, 0.86, 0.75], [q * 0.035, 0.81, 0.742]], 5), 0.006, '#f36fb4', 5); } }
  if (S.id === 'hong') { // gấu bông ngồi trong giỏ, nơ hồng
    const f = '#c98f5e', w = '#f4dfc4'; blob(k, 0, 0.92, 0.6, 0.075, 0.085, 0.065, f); blob(k, 0, 0.92, 0.635, 0.048, 0.055, 0.04, w); blob(k, 0, 1.06, 0.605, 0.075, 0.068, 0.066, f, 12); blob(k, 0, 1.042, 0.662, 0.032, 0.025, 0.02, w); blob(k, 0, 1.053, 0.682, 0.01, 0.008, 0.006, '#3a2a2a', 7);
    for (const q of [-1, 1]) { blob(k, q * 0.056, 1.118, 0.6, 0.027, 0.027, 0.016, f, 8); blob(k, q * 0.056, 1.118, 0.612, 0.015, 0.016, 0.009, w, 7); blob(k, q * 0.03, 1.074, 0.665, 0.008, 0.01, 0.006, '#2a2030', 7); blob(k, q * 0.085, 0.965, 0.645, 0.026, 0.026, 0.05, f, 8); t(bend([[0, 0.993, 0.662], [q * 0.036, 1.012, 0.668], [q * 0.036, 0.975, 0.668], [0, 0.993, 0.662]], 8), 0.006, '#f0568f', 5); }
    k.box(0.2, 0.03, 0.26, 0, 0.72, -0.56, 'plank', trim); for (let i = 0; i < 9; i++) t([[-0.09 + i * 0.0225, 0.75, -0.44], [-0.09 + i * 0.0225, 0.75, -0.68]], 0.008, i % 2 ? '#f49ab8' : '#fff', 5); }
  if (S.id === 'banh') { // thùng gỗ trước đựng bánh mì, thùng sau có mái che
    const W = '#d9a566', D = '#b67f45'; for (const [x, z, w, d] of [[0, 0.5, 0.36, 0.02], [0, 0.76, 0.36, 0.02], [-0.18, 0.63, 0.02, 0.28], [0.18, 0.63, 0.02, 0.28]]) for (let i = 0; i < 3; i++) k.box(w, 0.055, d, x, 0.735 + i * 0.066, z, 'plank', i % 2 ? D : W); k.box(0.36, 0.015, 0.27, 0, 0.725, 0.63, 'plank', W); for (const x of [-0.17, 0.17]) for (const z of [0.51, 0.75]) k.box(0.03, 0.2, 0.03, x, 0.73, z, 'plank', D);
    t([[0, 0.72, 0.42], [0, 0.728, 0.6]], 0.01, STEEL, 6); for (const q of [-1, 1]) t([[q * 0.1, 0.728, 0.66], [q * 0.056, R + 0.02, AXLE]], 0.006, STEEL, 5);
    for (const [x, z, a] of [[-0.12, 0.6, 0.1], [-0.06, 0.66, -0.12], [0.0, 0.58, 0.16]]) { const top = [x + a, 1.17, z + 0.03], P = u => [x + (top[0] - x) * u, 0.78 + (top[1] - 0.78) * u, z + (top[2] - z) * u]; k.tube(Array.from({ length: 9 }, (_, i) => P(i / 8)), [0.012, 0.028, 0.034, 0.035, 0.035, 0.034, 0.032, 0.026, 0.008], '#d99a4e', 8); for (let i = 3; i < 8; i++) { const p = P(i / 8); t([[p[0] - 0.02, p[1] - 0.012, p[2] + 0.03], [p[0] + 0.02, p[1] + 0.012, p[2] + 0.03]], 0.006, '#f6d9a0', 5); } }
    for (const [x, y, z] of [[0.09, 0.93, 0.57], [0.11, 0.94, 0.69], [0.03, 0.93, 0.7]]) { blob(k, x, y, z, 0.056, 0.042, 0.05, '#e0a050'); for (const d of [-0.018, 0.018]) t([[x + d - 0.012, y + 0.04, z - 0.025], [x + d + 0.012, y + 0.04, z + 0.025]], 0.004, '#f9e2b4', 4); }
    k.box(0.3, 0.2, 0.32, 0, 0.72, -0.56, 'plain', trim); k.box(0.306, 0.05, 0.326, 0, 0.77, -0.56, 'plain', color); k.box(0.34, 0.025, 0.36, 0, 0.92, -0.56, 'plank', D); k.with(new THREE.Matrix4().makeRotationX(-Math.PI / 2).setPosition(0, 0.85, -0.722), q => { q.cyl(0.05, 0.05, 0.004, 0, 0, 0, '#d9a566', 16); q.cyl(0.02, 0.02, 0.006, 0, 0, 0, trim, 12); }); }
  if (S.id === 'dua') { k.with(new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(0, 0.74, -0.33), q => q.cyl(0.035, 0.035, 0.1, 0, 0, 0, '#e9a53b', 12)); k.box(0.17, 0.11, 0.1, 0, 0.84, 0.43, 'plain', '#e9a53b'); k.box(0.174, 0.03, 0.104, 0, 0.93, 0.43, 'plain', '#7a4a2e'); }
  if (S.id === 'bien') { // ván lướt gác bên hông, khăn sọc và mũ rơm trên baga
    for (const [o, f] of [[-0.012, -1], [0.012, 1]]) k.surf((u, v) => { const z = -1.0 + u * 1.5, w = 0.155 * Math.sin(Math.PI * Math.min(1, Math.max(0, u * 0.96 + 0.02))) ** 0.55; return [-0.2 + o - 0.02 * (u - 0.5) ** 2, 0.64 + (v - 0.5) * 2 * w + 0.12 * (u - 0.4), z]; }, Array.from({ length: 17 }, (_, i) => i / 16), [0, 0.42, 0.58, 1], { color: f > 0 ? '#fdf0d8' : '#6cc7cf', flip: f }); t(Array.from({ length: 15 }, (_, i) => [-0.216, 0.64 + 0.12 * (i / 14 - 0.4), -0.98 + i / 14 * 1.46]), 0.009, '#ff9b5c', 5); for (const z of [-0.5, 0.1]) { t([[-0.05, z < 0 ? 0.7 : 0.52, z < 0 ? z : -0.08], [-0.2, 0.55, z], [-0.225, 0.57, z]], 0.008, STEEL, 6); }
    k.with(new THREE.Matrix4().makeRotationZ(Math.PI / 2).setPosition(0.13, 0.76, -0.48), q => { for (let i = 0; i < 7; i++) q.cyl(0.05, 0.05, 0.036, 0, i * 0.036, 0, i % 2 ? '#ffffff' : '#4aa3d8', 12); }); k.cyl(0.15, 0.15, 0.012, 0, 0.72, -0.66, '#ecc987', 18); k.cyl(0.085, 0.07, 0.075, 0, 0.732, -0.66, '#ecc987', 16); k.cyl(0.0875, 0.085, 0.022, 0, 0.735, -0.66, '#e8604c', 16); }
  // đèn trước, chuông, chân chống
  k.with(new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(0, 0.655, 0.47), q => { q.cyl(0.02, 0.04, 0.05, 0, 0, 0, STEEL, 14); q.cyl(0.04, 0.034, 0.014, 0, 0.05, 0, '#fff3c0', 14); }); k.cyl(0.023, 0.017, 0.012, -0.13, 1.055, 0.33, STEEL, 12); k.cyl(0.017, 0.004, 0.009, -0.13, 1.067, 0.33, STEEL, 12);
}
/** Bánh: lốp tròn, vành, nan hoa bắt chéo, trục. Quay quanh X. */
export function wheel(k, S) {
  const w = S.fat ? 0.03 : S.straight ? 0.0135 : 0.0185, c = R - w; k.tube(ring(c, 0, 0, 44), w, S.tire, 9); for (const x of [-1, 1]) k.tube(ring(c - w * 0.55, 0, 0, 44, x * w * 0.72), w * 0.34, S.wall, 5); k.tube(ring(R - 0.042, 0, 0, 36), 0.0085, STEEL, 6);
  for (let i = 0; i < 20; i++) { const a = i / 20 * TAU, s = i % 2 ? 1 : -1, b = a + (i % 4 < 2 ? 0.5 : -0.5); k.tube([[s * 0.026, Math.sin(b) * 0.022, Math.cos(b) * 0.022], [0, Math.sin(a) * (R - 0.045), Math.cos(a) * (R - 0.045)]], 0.0016, '#eef2f8', 3); }
  k.tube([[-0.036, 0, 0], [-0.026, 0, 0], [0.026, 0, 0], [0.036, 0, 0]], [0.012, 0.022, 0.022, 0.012], STEEL, 12);
}
/** Đùi đĩa và bàn đạp, quay quanh X. */
export function crank(k) {
  k.tube(ring(0.078, 0, 0, 24, 0.045), 0.006, STEEL, 5); k.tube([[-0.07, 0, 0], [0.07, 0, 0]], 0.012, STEEL, 10); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; k.tube([[0.045, 0, 0], [0.045, Math.sin(a) * 0.076, Math.cos(a) * 0.076]], 0.005, STEEL, 4); }
  for (const s of [-1, 1]) { k.tube([[s * 0.072, 0, 0], [s * 0.078, s * 0.17, 0]], 0.0095, STEEL, 8); }
}
/** Một bàn đạp quanh trục của nó; s: bên trái hay phải. Luôn nằm ngang dưới đế giày. */
export function pedal(k, s) { for (const z of [-0.034, 0.034]) k.tube([[s * 0.085, 0, z], [s * 0.165, 0, z]], 0.011, TIRE, 7); for (const x of [0.088, 0.162]) k.tube([[s * x, 0, -0.034], [s * x, 0, 0.034]], 0.007, TIRE, 6); k.tube([[s * 0.075, 0, 0], [s * 0.165, 0, 0]], 0.006, STEEL, 6); }
/** Chân chống: chỉ hiện khi dựng xe. */
export const stand = k => k.tube([[-0.05, 0.31, -0.5], [-0.12, 0.17, -0.47], [-0.185, 0.02, -0.44]], 0.0085, STEEL, 7);

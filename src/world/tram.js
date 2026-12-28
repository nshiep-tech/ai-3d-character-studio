// Tàu điện ven biển hai toa: thân bo tròn sơn kem và xanh biển, kính lớn, cửa, đèn pha, cần lấy điện, giá chuyển hướng, có cả hành khách ghế ngồi trong tranh kính.
import * as THREE from 'three';
const CREAM = '#fff6e0', SEA = '#2f86a8', DEEP = '#1f5f7e', CORAL = '#ff8a66', DARK = '#3a3650', STEEL = '#aab2c4';
const L = 12, W = 1.3, Y0 = 0.62, Y1 = 3.62, pw = (v, e) => Math.sign(v) * Math.abs(v) ** e;
/** end = 1: buồng lái ở đầu +X; -1: ở đầu -X. */
export function tramCar(k, end) {
  // mặt cắt vuông bo góc; đầu tàu thuôn và ngả nhẹ, đuôi phẳng nối toa
  const nose = s => { const e = end > 0 ? s : 1 - s; return e > 0.86 ? (e - 0.86) / 0.14 : 0; }, tail = s => { const e = end > 0 ? s : 1 - s; return e < 0.02 ? 1 : 0; };
  const f = (s, t) => { const a = Math.PI * (1.25 - t * 1.5), n = nose(s), c = pw(Math.cos(a), 0.34), q = pw(Math.sin(a), 0.42), y = Y0 + (Y1 - Y0) * (0.5 + 0.5 * q), w = W * (1 - 0.2 * n ** 2.4 - 0.03 * tail(s)) * (1 - 0.07 * Math.max(0, (y - 2.1) / 1.5) ** 1.6); return [end * -L / 2 * (1 - 2 * (end > 0 ? s : 1 - s)) * 1 - end * 0.42 * n ** 2 * Math.max(0, (y - 1.75) / 1.9), Y0 + (y - Y0) * (1 - 0.05 * n * n), -c * w]; };
  const paint = (s, t) => { const y = f(s, t)[1]; return y > 3.3 ? '#c4ccd8' : y > 1.86 ? CREAM : y > 1.7 ? CORAL : y > 0.85 ? SEA : DEEP; };
  const T = [0, 0.03, 0.07, 0.11, 0.135, 0.16, 0.19, 0.205, 0.225, 0.26, 0.31, 0.36, 0.42, 0.5]; const TS = [...T, ...T.slice(0, -1).reverse().map(t => 1 - t)], SS = end > 0 ? [0, 0.02, 0.2, 0.4, 0.6, 0.8, 0.86, 0.9, 0.94, 0.97, 0.99, 1] : [0, 0.01, 0.03, 0.06, 0.1, 0.14, 0.2, 0.4, 0.6, 0.8, 0.98, 1];
  k.surf(f, SS, TS, { color: paint, flip: 1 });
  // hai mặt đầu
  for (const s of [0, 1]) { const P = TS.map(t => f(s, t)); const isNose = (s === 1) === (end > 0); for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], col = isNose ? paint(s, (TS[i] + TS[i + 1]) / 2) : '#8a93a8'; k.quad(a, b, [b[0], b[1], 0], [a[0], a[1], 0], 'plain', col); } }
  k.at(0, 0, 0, end > 0 ? 90 : -90, q => { const z = L / 2, tilt = y => z + 0.02 - 0.42 * Math.max(0, (y - 1.75) / 1.9), pane = (x0, x1, y0, y1, n, e = 0.02) => q.quad([x0, y0, tilt(y0) + e], [x1, y0, tilt(y0) + e], [x1, y1, tilt(y1) + e], [x0, y1, tilt(y1) + e], n);
    pane(-0.94, 0.94, 1.98, 2.92, 'tramface'); for (const x of [-0.32, 0.32]) q.beam([x, 1.98, tilt(1.98) + 0.03], [x, 2.92, tilt(2.92) + 0.03], 0.05, CREAM); pane(-0.42, 0.42, 3.0, 3.32, 'tramline', 0.03); for (const x of [-0.18, 0.22]) q.beam([x * 2.2, 2, tilt(2) + 0.05], [x * 2.2 + 0.26, 2.42, tilt(2.42) + 0.05], 0.02, DARK);
    for (const s of [-1, 1]) q.with(new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(s * 0.72, 1.36, z - 0.02), u => { u.cyl(0.17, 0.17, 0.08, 0, 0, 0, STEEL, 16); u.cyl(0.13, 0.13, 0.02, 0, 0.08, 0, '#fffbe0', 14, 'lantern'); u.cyl(0.13, 0.12, 0.03, 0, 0.09, 0, '#fff7d0', 14); });
    q.box(0.5, 0.24, 0.03, 0, 1.24, z + 0.02, 'plain', CREAM); q.box(1.9, 0.3, 0.28, 0, 0.5, z - 0.1, 'plain', DARK); q.box(0.34, 0.24, 0.42, 0, 0.42, z + 0.05, 'plain', STEEL); for (const s of [-1, 1]) q.box(0.13, 0.08, 0.04, s * 0.72, 1.06, z + 0.01, 'plain', '#ff5a4a'); q.beam([-0.8, 0.28, z + 0.1], [0.8, 0.28, z + 0.1], 0.07, STEEL); });
  // hai hông: cửa, dãy cửa sổ, chữ số toa
  for (const s of [0, 180]) k.at(0, 0, 0, s, q => { const z = W + 0.012, D = [-3.5, 3.5]; for (const x of D) { q.box(1.42, 2.36, 0.03, x, 0.84, z - 0.02, 'plain', STEEL); q.quad([x - 0.64, 0.88, z + 0.012], [x + 0.64, 0.88, z + 0.012], [x + 0.64, 3.12, z + 0.012], [x - 0.64, 3.12, z + 0.012], 'tramdoor'); q.box(1.4, 0.06, 0.16, x, 0.66, z, 'plain', STEEL); }
    for (const x of [-2.05, -0.69, 0.69, 2.05]) { q.box(1.24, 1.02, 0.03, x, 1.94, z - 0.025, 'plain', '#ffffff'); q.quad([x - 0.56, 1.99, z + 0.012], [x + 0.56, 1.99, z + 0.012], [x + 0.56, 2.9, z - 0.008], [x - 0.56, 2.9, z - 0.008], 'tramwin'); q.box(1.12, 0.03, 0.03, x, 2.55, z - 0.005, 'plain', '#ffffff'); } const back = (s ? 1 : -1) * end; q.quad([back * 5.02 - 0.42, 1.99, z + 0.005], [back * 5.02 + 0.42, 1.99, z + 0.005], [back * 5.02 + 0.42, 2.9, z - 0.01], [back * 5.02 - 0.42, 2.9, z - 0.01], 'tramwin'); q.quad([-back * 4.75 - 0.3, 1.99, z - 0.012], [-back * 4.75 + 0.3, 1.99, z - 0.012], [-back * 4.75 + 0.3, 2.86, z - 0.03], [-back * 4.75 - 0.3, 2.86, z - 0.03], 'tramface');
    q.quad([-0.5, 3.02, z - 0.01], [0.5, 3.02, z - 0.01], [0.5, 3.26, z - 0.03], [-0.5, 3.26, z - 0.03], 'tramline'); for (let i = 0; i < 3; i++) q.box(0.09, 0.3, 0.02, -0.18 + i * 0.18, 1.16, z, 'plain', CREAM); });
  // gầm: thùng thiết bị, giá chuyển hướng, bánh
  k.box(3.4, 0.42, 1.9, 0, 0.24, 0, 'plain', DARK); k.box(1.2, 0.34, 2.1, 0.6, 0.28, 0, 'shutter', '#8a93a8');
  for (const x of [-3.7, 3.7]) { for (const s of [-1, 1]) { k.box(2.3, 0.16, 0.12, x, 0.34, s * 0.86, 'plain', '#5a5670'); k.box(0.5, 0.26, 0.16, x, 0.36, s * 0.9, 'plain', '#6f6a86'); for (const e of [-0.75, 0.75]) k.with(new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(x + e, 0.3, s * 0.66 - 0.05), q => { q.cyl(0.3, 0.3, 0.1, 0, 0, 0, STEEL, 16); q.cyl(0.12, 0.12, 0.14, 0, -0.02, 0, DARK, 8); }); } }
  // nóc: điều hòa bo góc, ống, cần lấy điện
  k.box(2.6, 0.3, 1.5, -end * 2.2, 3.58, 0, 'plain', '#dfe4ec'); k.box(2.3, 0.06, 1.2, -end * 2.2, 3.88, 0, 'shutter', '#ffffff'); for (const s of [-0.7, 0.7]) k.box(L * 0.7, 0.05, 0.06, 0, 3.62, s, 'plain', STEEL);
  if (end > 0) { const x = 1.6; k.box(1.5, 0.08, 1.3, x, 3.68, 0, 'plain', DARK); for (const s of [-0.45, 0.45]) { k.beam([x + 0.6, 3.76, s], [x - 0.5, 4.55, s * 0.8], 0.05, '#c8584a'); k.beam([x - 0.5, 4.55, s * 0.8], [x + 0.35, 5.2, s * 0.9], 0.04, '#c8584a'); } k.beam([x + 0.35, 5.24, -0.8], [x + 0.35, 5.24, 0.8], 0.07, DARK); k.beam([x + 0.2, 5.24, -0.8], [x + 0.2, 5.24, 0.8], 0.05, DARK); }
  else for (const s of [-0.62, 0.62]) for (const y of [1.0, 1.6, 2.2, 2.8]) k.box(0.3, 0.5, 0.08, L / 2 + 0.12, y, s, 'plain', '#4a465e'); // rèm nối toa
}

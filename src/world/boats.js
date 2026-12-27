// Thuyền: thân cong trơn (mặt cắt nối từ đuôi tới mũi), mũi hất cao kiểu thuyền câu Nhật, buồng lái, giàn đèn, buồm.
const DARK = '#3f3a52', WHITE = '#fdfaf2', lin = n => Array.from({ length: n + 1 }, (_, i) => i / n);
/** Thân thuyền dài L theo trục X, mũi ở +X, mớn nước y = 0. Trả về hàm mép mạn edge(u, bên). */
function hull(k, L, { beam = 0.29, deck = 0.55, side = 0.85, bow = 0.95, bands, stripe, plank = '#e2c39a', rail = stripe, stern = 0.84 }) {
  const W = L * beam / 2, S = L / 7, half = u => W * (u < 0.42 ? stern + (1 - stern) * Math.sin(u / 0.42 * 1.571) : Math.max(0, 1 - ((u - 0.42) / 0.58) ** 2.3)), top = u => S * (side + 0.16 * Math.max(0, 0.3 - u) ** 2 * 6 + bow * Math.max(0, (u - 0.35) / 0.65) ** 2.1), low = -0.42 * S;
  const pt = (u, v, s) => { const y = low * (1 - 0.35 * u ** 4) + (top(u) - low * (1 - 0.35 * u ** 4)) * v; return [-L / 2 + L * u - S * 0.95 * (1 - v) ** 1.3 * u ** 5 + S * 0.12 * (1 - v) * (1 - u) ** 6, y, s * half(u) * v ** (0.42 + 0.75 * u ** 3)]; };
  const us = [0, 0.1, 0.24, 0.4, 0.54, 0.66, 0.76, 0.85, 0.92, 0.97, 1], vs = [0, 0.12, 0.28, 0.4, 0.55, 0.72, 0.8, 0.9, 1], paint = bands ?? ((u, v) => (v < 0.4 ? '#a8453c' : v > 0.72 && v < 0.8 ? stripe : WHITE));
  for (const s of [1, -1]) {
    k.surf((u, v) => pt(u, v, s), us, vs, { color: paint, flip: s });
    k.tube(us.map(u => { const p = pt(u, 1, s); return [p[0], p[1] + 0.02, p[2]]; }), 0.055 * S + 0.02, rail, 6);
    for (let i = 0; i < us.length - 2; i++) { const a = pt(us[i], 1, s * 0.94), b = pt(us[i + 1], 1, s * 0.94), c = [b[0], deck * S, b[2]], d = [a[0], deck * S, a[2]]; s > 0 ? k.quad(b, a, d, c, 'plain', '#e9e2d6') : k.quad(a, b, c, d, 'plain', '#e9e2d6'); }
  }
  for (let j = 0; j < vs.length - 1; j++) k.quad(pt(0, vs[j], -1), pt(0, vs[j], 1), pt(0, vs[j + 1], 1), pt(0, vs[j + 1], -1), 'plain', paint(0, (vs[j] + vs[j + 1]) / 2)); // đuôi
  k.beam(pt(0, 1, -1), pt(0, 1, 1), 0.12 * S, rail);
  for (let i = 0; i < us.length - 1; i++) { const a = pt(us[i], 1, 0.94), b = pt(us[i + 1], 1, 0.94), y = deck * S + Math.max(0, us[i + 1] - 0.7) * S * 1.6, y0 = deck * S + Math.max(0, us[i] - 0.7) * S * 1.6; k.quad([a[0], y0, a[2]], [b[0], y, b[2]], [b[0], y, -b[2]], [a[0], y0, -a[2]], 'plank', plank); }
  return { S, W, deck: deck * S, pt, top };
}
/** Buồng có mặt trước nghiêng: x0 đuôi, x1 mũi, w bề ngang. */
function cabin(k, x0, x1, w, y, h, roof, S) {
  const z = w / 2, lean = h * 0.28, g0 = y + h * 0.46, g1 = y + h * 0.86, X = t => x1 - lean * t, side = (a, b, n, c, e = 0) => { const ta = (a - y) / h, tb = (b - y) / h, q = z + e; k.quad([x0 - e, a, q], [X(ta) + e, a, q], [X(tb) + e, b, q], [x0 - e, b, q], n, c, n === 'window' ? 2 : 1); k.quad([X(ta) + e, a, -q], [x0 - e, a, -q], [x0 - e, b, -q], [X(tb) + e, b, -q], n, c, n === 'window' ? 2 : 1); k.quad([X(ta) + e, a, q], [X(ta) + e, a, -q], [X(tb) + e, b, -q], [X(tb) + e, b, q], n, c, n === 'window' ? 2 : 1); k.quad([x0 - e, a, -q], [x0 - e, a, q], [x0 - e, b, q], [x0 - e, b, -q], n === 'window' ? 'plain' : n, c); };
  side(y, y + h, 'plain', WHITE); side(g0, g1, 'window', '#e8f0f8', 0.012); side(y, y + h * 0.12, 'plain', roof, 0.015);
  const c = (x0 + x1 - lean) / 2, l = x1 - lean - x0; k.surf((s, t) => [c + (s - 0.5) * (l + 0.55 * S), y + h + 0.05 + 0.12 * S * Math.sin(Math.PI * t) , z * 1.22 * (1 - 2 * t)], lin(1), lin(6), { color: roof }); k.box(l + 0.55 * S, 0.08 * S, z * 2.44, c, y + h - 0.02, 0, 'plain', WHITE);
  return y + h + 0.17 * S;
}
/** Thuyền câu ven bờ. squid = giàn đèn câu mực. */
export function boat(k, L, color, squid = false) {
  const B = hull(k, L, { stripe: color }), { S, deck: d, W } = B, cx = -L * 0.12, y = cabin(k, cx - 0.95 * S, cx + 0.75 * S, W * 1.18, d, 1.5 * S, color, S), foot = d;
  k.box(1.1 * S, 0.34 * S, W * 0.9, cx + 1.45 * S, d, 0, 'plain', '#dfe7ec'); k.box(0.9 * S, 0.06, W * 0.7, cx + 1.45 * S, d + 0.34 * S, 0, 'plank', '#c99a6c'); // nắp hầm cá
  k.tube([[cx - 0.1 * S, y - 0.1, 0], [cx - 0.16 * S, y + 1.5 * S, 0]], [0.05 * S, 0.028 * S], '#f4f1ea', 6); k.box(0.1 * S, 0.1 * S, 0.8 * S, cx - 0.13 * S, y + 0.55 * S, 0, 'plain', WHITE); k.cyl(0.14 * S, 0.14 * S, 0.14 * S, cx + 0.3 * S, y, 0, '#f6b73c', 10); k.beam([cx - 0.13 * S, y + 1.05 * S, -0.42 * S], [cx - 0.13 * S, y + 1.05 * S, 0.42 * S], 0.035 * S, '#f4f1ea');
  const bowP = B.pt(0.97, 1, 0), tip = [cx - 0.16 * S, y + 1.5 * S, 0], line = (a, b, sag, n = 8) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]; });
  k.tube(line(tip, bowP, 0.08 * S), 0.012 * S, DARK, 4); const aft = [-L * 0.47, d + 1.5 * S, 0]; k.tube([[-L * 0.47, d - 0.1, 0], aft], 0.035 * S, '#f4f1ea', 5); k.tube(line(tip, aft, 0.06 * S), 0.012 * S, DARK, 4);
  if (squid) for (const s of [-1, 1]) { const a = [bowP[0] - 0.7 * S, bowP[1] + 1 * S, s * W * 0.55], b = [aft[0], aft[1] + 0.3 * S, s * W * 0.7]; k.tube([[a[0], bowP[1] - 0.4 * S, a[2]], a], 0.03 * S, '#f4f1ea', 5); k.tube([[b[0], d, b[2]], b], 0.03 * S, '#f4f1ea', 5); const P = line(a, b, 0.05 * S, 9); k.tube(P, 0.015 * S, DARK, 4); P.slice(1, -1).forEach(p => { k.cyl(0.045 * S, 0.1 * S, 0.1 * S, p[0], p[1] - 0.24 * S, p[2], '#fffbe8', 8, 'chochin'); k.cyl(0.1 * S, 0.05 * S, 0.11 * S, p[0], p[1] - 0.14 * S, p[2], '#fffbe8', 8, 'chochin'); }); }
  else { const n = 7, P = line(tip, bowP, 0.08 * S, n); ['#e2574c', '#f6c945', '#3f86b8', '#ffffff', '#5fa463', '#f29bb0'].forEach((c, i) => { const p = P[i + 1]; k.tri([p[0] - 0.14 * S, p[1], 0], [p[0] + 0.14 * S, p[1] - 0.05 * S, 0], [p[0], p[1] - 0.36 * S, 0.05], 'plain', c, [0, 0], [1, 0], [0.5, 1]); }); } // cờ đuôi nheo
  for (const s of [-1, 1]) for (const u of [0.16, 0.34, 0.52]) { const p = B.pt(u, 0.74, s); k.tube([0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => [p[0] + Math.cos(i * 0.785) * 0.17 * S, p[1] + Math.sin(i * 0.785) * 0.17 * S, p[2] + s * 0.07 * S]), 0.06 * S, '#413d4c', 5); } // lốp chống va
  const heap = (x, z, r, c, h = 0.24) => k.cyl(r * S, r * 0.55 * S, h * S, x, foot, z, c, 9); heap(-L * 0.36, W * 0.36, 0.34, '#5a8f7a'); heap(-L * 0.4, -W * 0.3, 0.26, '#e0803a', 0.3); for (let i = 0; i < 4; i++) k.cyl(0.11 * S, 0.11 * S, 0.2 * S, -L * 0.3 + (i % 2) * 0.24 * S, foot, -W * (0.5 - 0.22 * (i > 1)), ['#f08a3c', '#f4d35e'][i % 2], 8);
}
/** Thuyền buồm nhỏ: hai cánh buồm phồng gió. */
export function yacht(k, L, sail) {
  const { S, deck: d, pt } = hull(k, L, { beam: 0.24, bow: 0.4, side: 0.6, deck: 0.42, stripe: '#2f6fa8', rail: '#c08a5a', bands: (u, v) => (v < 0.3 ? '#2f4f7a' : v > 0.72 && v < 0.8 ? '#2f6fa8' : WHITE) }), H = L * 1.28, m = L * 0.08, belly = (a, b, c, z) => (s, t) => { const w = 1 - t, e = Math.sin(Math.PI * s) * w ** 0.7 * z * Math.sin(Math.PI * Math.min(1, t + 0.25)); return [a[0] + (b[0] - a[0]) * s * w + (c[0] - a[0]) * t + 0.05 * L * Math.sin(Math.PI * t) * -s * 0.8, a[1] + (b[1] - a[1]) * s * w + (c[1] - a[1]) * t, e]; };
  k.tube([[m, d, 0], [m - 0.1, d + H, 0]], [0.05 * S, 0.025 * S], '#e9e4da', 6); k.tube([[m, d + 0.75 * S, 0], [-L * 0.4, d + 0.7 * S, 0.1]], 0.04 * S, '#e9e4da', 6);
  k.surf(belly([m, d + 0.82 * S, 0], [-L * 0.39, d + 0.8 * S, 0], [m - 0.1, d + H * 0.97, 0], 0.32 * S), lin(6), lin(9), { color: (s, t) => (t > 0.62 && t < 0.74 ? '#f3d9cf' : sail), flip: -1 });
  const b = pt(0.97, 1, 0); k.surf(belly([m + 0.35, d + 0.55 * S, 0], [b[0], b[1] + 0.12, 0], [m, d + H * 0.8, 0], 0.4 * S), lin(6), lin(9), { color: '#fffdf6' }); k.tube([b, [m - 0.1, d + H * 0.82, 0]], 0.012 * S, DARK, 4);
  k.surf((s, t) => [L * (0.2 - 0.3 * s), d + 0.42 * S * Math.sin(Math.PI * t) ** 0.6, L * 0.075 * (2 * t - 1)], lin(2), lin(6), { color: WHITE, flip: 1 });
}
/** Thuyền yakatabune: khoang dài cửa giấy, mái cong đỏ, hai hàng lồng đèn. */
export function lanternBoat(k) {
  const L = 11, wood = '#8a5a3c', { S, deck: d } = hull(k, L, { beam: 0.25, side: 0.62, bow: 0.8, deck: 0.45, stripe: wood, rail: '#5c3a2a', bands: (u, v) => (v < 0.4 ? '#4a3028' : v > 0.72 && v < 0.8 ? '#d8483f' : wood) }), w = 2.1, l = 6.4, x = -0.5, h = 1.75;
  k.box(l, 0.55, w, x, d, 0, 'plank', '#b57a52', 1.2); for (const s of [0, 180]) k.at(x, 0, 0, s, q => { for (let i = 0; i < 6; i++) q.quad([-l / 2 + i * l / 6 + 0.04, d + 0.55, w / 2], [-l / 2 + (i + 1) * l / 6 - 0.04, d + 0.55, w / 2], [-l / 2 + (i + 1) * l / 6 - 0.04, d + h, w / 2], [-l / 2 + i * l / 6 + 0.04, d + h, w / 2], 'shoji'); for (let i = 0; i <= 6; i++) q.box(0.09, h, 0.09, -l / 2 + i * l / 6, d, w / 2, 'plain', '#5c3a2a'); });
  for (const s of [-1, 1]) k.box(0.1, h, w, x + s * l / 2, d, 0, 'shoji', '#ffffff');
  k.hip(l, w, d + h, 0.75, 0.42, '#b4553f', x, 0);
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const px = x - l / 2 + i * l / 8, y = d + h - 0.5, z = s * (w / 2 + 0.33); k.cyl(0.07, 0.13, 0.08, px, y, z, '#ffffff', 8, 'lantern'); k.cyl(0.13, 0.13, 0.16, px, y + 0.08, z, '#ffffff', 8, 'lantern'); k.cyl(0.13, 0.07, 0.08, px, y + 0.24, z, '#ffffff', 8, 'lantern'); }
  k.box(0.6, 0.35, 0.9, -L * 0.42, d, 0, 'plank', '#c99a6c'); k.tube([[L * 0.36, d, 0], [L * 0.36, d + 1.5, 0]], 0.04, '#5c3a2a', 5); k.cyl(0.1, 0.17, 0.3, L * 0.36, d + 1.2, 0, '#ffffff', 9, 'chochin');
}
/** Phà khách ngoài khơi. */
export function ferry(k) {
  const L = 30, { S, deck: d } = hull(k, L, { beam: 0.2, side: 0.75, bow: 0.5, deck: 0.7, stripe: '#2f6fa8', bands: (u, v) => (v < 0.28 ? '#a8453c' : v > 0.4 && v < 0.55 ? '#2f6fa8' : WHITE) });
  [[17, 4.6, 0, 2.1], [14, 4.2, 2.1, 2], [8, 3.8, 4.1, 1.9]].forEach(([l, w, y, h], i) => { const x = -2 + i * 0.6; k.box(l, h, w, x, d + y, 0, 'plain', WHITE); for (const s of [0, 180]) k.at(x, 0, 0, s, q => q.quad([-l / 2 + 0.4, d + y + 0.7, w / 2 + 0.03], [l / 2 - 0.4, d + y + 0.7, w / 2 + 0.03], [l / 2 - 0.4, d + y + 1.5, w / 2 + 0.03], [-l / 2 + 0.4, d + y + 1.5, w / 2 + 0.03], 'window', '#ffffff', Math.round(l / 1.6))); k.at(x, 0, 0, 90, q => q.quad([-w / 2 + 0.3, d + y + 0.8, l / 2 + 0.03], [w / 2 - 0.3, d + y + 0.8, l / 2 + 0.03], [w / 2 - 0.3, d + y + 1.6, l / 2 + 0.03], [-w / 2 + 0.3, d + y + 1.6, l / 2 + 0.03], 'window', '#ffffff', 3)); k.box(l + 0.8, 0.14, w + 0.5, x, d + y + h, 0, 'plain', '#dfe7ec'); });
  k.cyl(1, 0.85, 2.6, -5, d + 6, 0, '#e2574c', 14); k.cyl(0.86, 0.84, 0.5, -5, d + 8.4, 0, DARK, 14); k.tube([[3, d + 6, 0], [2.8, d + 9.4, 0]], 0.09, WHITE, 6); void S;
}
/** Thuyền gỗ nhỏ kéo lên bãi cát. */
export function rowboat(k, rope = true) { const { S, deck: d, W } = hull(k, 4.4, { beam: 0.34, side: 0.75, bow: 0.55, deck: 0.1, stripe: '#5f9fae', rail: '#8a5a3c', bands: (u, v) => (v < 0.4 ? '#7fb0b8' : v > 0.72 && v < 0.8 ? '#ffffff' : '#a9d0d0') }); for (const x of [-1.1, 0.2]) k.box(0.32, 0.05, W * 1.8, x, d + 0.32 * S, 0, 'plank', '#c99a6c'); for (const s of [-1, 1]) { k.tube([[-1.6, d + 0.5, s * 0.2], [1.3, d + 0.62, s * 0.34]], 0.03, '#c99a6c', 5); } if (rope) k.tube([[1.95, 0.9, 0], [2.5, 0.1, 0.25], [3.4, 0.03, 0.7]], 0.025, '#d9c49a', 5); }

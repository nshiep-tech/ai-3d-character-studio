// Công trình của chín khu, dựng theo bảng tham khảo: nhà mái ngói hai tầng, phố cửa hàng, trường có tháp đồng hồ, làng chài, hải đăng...
import * as THREE from 'three';
import { Kit, buildingMaterial } from './kit.js';
import { groundHeight as gh } from './terrain.js';
import { LEVEL, LIGHTHOUSE, RAIL, RESERVED, WATER, moduleById } from './layout.js';
import { HOUSES, WALLS, PAVILIONS, TORII, TOWER, GAZEBO, FOUNTAIN, BRIDGES, PIERS, LAMPS, POLE_LINES, DOOR } from './props.js';
import { rng } from './anime.js';

const ROOF = ['#5a6a8e', '#4e5a78', '#66769a', '#505f70', '#7a5a5c'], WALL = ['#ffffff', '#fbf1e2', '#eef4ff', '#fdeee8', '#f4f4f2'], SIGNS = ['sign', 'signFlower', 'signBook', 'signTea', 'signFish'], CLOTH = ['#e2574c', '#3f86b8', '#f0a63a', '#5fa463', '#a566a8'];
const WOOD = '#8a6350', DARK = '#4a4560';

/** Nhà hai tầng: chân tường gỗ, mái hiên quanh tầng một, ban công, mái hông. */
function house(k, { w, d, floors, tint, v }) {
  const F = 2.9, wall = WALL[tint], roof = ROOF[tint], f = d / 2, side = v > 0.5 ? 1 : -1;
  k.box(w + 0.2, 0.3, d + 0.2, 0, -0.05, 0, 'block', '#c9c6d2', 2); k.box(w, F, d, 0, 0.2, 0, 'plaster', wall); k.box(w + 0.06, 0.95, d + 0.06, 0, 0.22, 0, 'siding', '#c9a08a', 1.6);
  k.window(side * w * 0.24, 0.55, f, 2.5, 1.95); k.window(-side * w * 0.24, 0.24, f + 0.02, 1.35, 2.1, 'door');
  k.box(2.3, 0.12, 1.3, -side * w * 0.24, 2.5, f + 0.6, 'plain', DARK); for (const s of [-1, 1]) k.box(0.1, 2.4, 0.1, -side * w * 0.24 + s, 0.1, f + 1.1, 'plain', WOOD); k.box(1.9, 0.14, 1.1, -side * w * 0.24, 0, f + 0.6, 'plain', '#cfcad4');
  for (const s of [1, -1]) k.at(0, 0, 0, 90 * s, q => { q.window(-d * 0.18, 1, w / 2, 1.5, 1.2); if (floors > 1) q.window(d * 0.1, F + 1.05, w / 2 - 0.35, 1.5, 1.2); });
  k.at(0, 0, 0, 180, q => { q.window(w * 0.2, 1, f, 1.7, 1.2); q.window(-w * 0.2, 1, f, 1.7, 1.2); if (floors > 1) q.window(0, F + 1.05, f - 0.35, 1.9, 1.2); });
  if (floors > 1) {
    k.hip(w, d, F + 0.15, 0.75, 0.55, roof); k.box(w - 0.7, F - 0.2, d - 0.7, 0, F + 0.2, 0, 'plaster', wall);
    k.window(side * w * 0.24, F + 0.75, f - 0.35, 2.1, 1.7); k.window(-side * w * 0.24, F + 1.05, f - 0.35, 1.7, 1.3);
    k.box(3, 0.12, 1.1, side * w * 0.24, F + 0.5, f + 0.1, 'plain', '#efe9df'); for (let i = 0; i < 9; i++) k.box(0.05, 0.75, 0.05, side * w * 0.24 - 1.45 + i * 0.3625, F + 0.6, f + 0.6, 'plain', WOOD); k.box(3, 0.08, 0.1, side * w * 0.24, F + 1.32, f + 0.6, 'plain', WOOD);
    k.hip(w - 0.7, d - 0.7, F * 2 + 0.05, 1.7, 0.75, roof);
  } else k.hip(w, d, F + 0.2, 1.7, 0.75, roof);
  k.box(0.7, 0.75, 0.35, side * (w / 2 - 0.6), 0.1, -f - 0.3, 'shutter');
}
/** Cửa hàng: mặt kính sáng, mái hiên sọc, biển đứng, tầng hai ở. */
function shop(k, { w, d, floors, tint, v }) {
  const F = 3.1, f = d / 2, cloth = CLOTH[tint], brick = v > 0.55;
  k.box(w, F, d, 0, 0, 0, brick ? 'siding' : 'plaster', brick ? '#d8b49c' : WALL[tint], brick ? 1.8 : 0);
  const n = 2; for (let i = 0; i < n; i++) k.quad([-w * 0.46 + i * w * 0.46, 0.08, f + 0.05], [i * w * 0.46, 0.08, f + 0.05], [i * w * 0.46, 2.55, f + 0.05], [-w * 0.46 + i * w * 0.46, 2.55, f + 0.05], (tint + i) % 2 ? 'shopB' : 'shopA');
  k.quad([-w * 0.48, 2.45, f + 1.35], [w * 0.48, 2.45, f + 1.35], [w * 0.48, 3, f + 0.05], [-w * 0.48, 3, f + 0.05], 'awning', cloth, 2); k.quad([-w * 0.48, 2.22, f + 1.35], [w * 0.48, 2.22, f + 1.35], [w * 0.48, 2.45, f + 1.35], [-w * 0.48, 2.45, f + 1.35], 'awning', cloth, 2);
  k.box(w * 0.9, 0.62, 0.14, 0, F + 0.02, f + 0.1, 'plain', cloth); k.box(w * 0.5, 0.2, 0.05, 0, F + 0.22, f + 0.2, 'plain', '#fff8ea');
  if (floors > 1) { k.box(w - 0.3, F - 0.3, d - 0.4, 0, F, -0.2, 'plaster', WALL[(tint + 2) % 5]); for (const s of [-1, 1]) k.window(s * w * 0.23, F + 1.05, f - 0.4, 2.2, 1.35); if (v > 0.3) k.hip(w - 0.3, d - 0.4, F * 2 - 0.3, 1.5, 0.55, ROOF[tint]); else { k.box(w - 0.1, 0.5, d - 0.2, 0, F * 2 - 0.3, -0.2, 'plain', '#d9d3dc'); k.box(1.5, 1.1, 1.2, w * 0.2, F * 2, -1, 'shutter'); } }
  k.at(w * 0.46, F + 0.4, f + 0.35, 90, q => q.box(0.75, 1.9, 0.16, 0, 0, 0, SIGNS[(tint * 2 + (v > 0.5)) % 5], '#ffffff')); k.box(0.1, 0.1, 0.5, w * 0.46, F + 2, f + 0.2, 'plain', DARK);
  for (const s of [-1, 1]) { k.cyl(0.24, 0.3, 0.4, s * w * 0.4, 0, f + 0.75, '#c97b57', 8); k.cyl(0.26, 0.26, 0.03, s * w * 0.4, 0.38, f + 0.75, '#6a5040', 8); }
  if (tint % 2) { k.box(0.9, 0.7, 0.05, -w * 0.12, 0.05, f + 1.2, SIGNS[tint]); } else k.box(0.95, 1.75, 0.7, w * 0.28, 0, f + 0.55, 'shopB', CLOTH[(tint + 1) % 5]);
}
function boat(k, len, color, cabin = true) {
  const h = 1, w = len * 0.3, pts = [[-len / 2, w * 0.42], [len * 0.12, w / 2], [len / 2, 0]];
  for (const s of [1, -1]) for (let i = 0; i < 2; i++) { const [a, b] = [pts[i], pts[i + 1]], A = [a[0], h, a[1] * s], B = [b[0], h + (i ? 0.45 : 0), b[1] * s], C = [b[0] * 0.9, -0.3, b[1] * 0.6 * s], D = [a[0] * 0.95, -0.3, a[1] * 0.6 * s]; k.quad(D, C, B, A, 'plain', '#fbf8f0'); const m = (p, q, t) => p.map((x, j) => x + (q[j] - x) * t), o = p => [p[0], p[1], p[2] + s * 0.03]; k.quad(o(m(D, A, 0.72)), o(m(C, B, 0.72)), o(m(C, B, 0.92)), o(m(D, A, 0.92)), 'plain', color); }
  k.quad([-len / 2, h, -pts[0][1]], [-len / 2, h, pts[0][1]], [-len / 2 * 0.95, -0.3, pts[0][1] * 0.6], [-len / 2 * 0.95, -0.3, -pts[0][1] * 0.6], 'plain', '#fbf8f0');
  k.quad([-len / 2, 0.8, w * 0.42], [len * 0.12, 0.8, w / 2], [len * 0.12, 0.8, -w / 2], [-len / 2, 0.8, -w * 0.42], 'plank'); k.tri([len * 0.12, 0.8, w / 2], [len / 2, 1.2, 0], [len * 0.12, 0.8, -w / 2], 'plank', '#ffffff', [0, 0], [1, 0.5], [0, 1]);
  if (cabin) { k.box(len * 0.26, 1.5, w * 0.62, -len * 0.14, 0.8, 0, 'plain', '#fffdf6'); k.box(len * 0.265, 0.55, w * 0.64, -len * 0.14, 1.5, 0, 'plain', '#5f8fbf'); k.box(len * 0.32, 0.12, w * 0.75, -len * 0.14, 2.3, 0, 'plain', color); k.box(0.09, 2.2, 0.09, -len * 0.02, 2.3, 0, 'plain', DARK); k.beam([-len * 0.02, 4.4, 0], [len * 0.45, 1.5, 0], 0.03, DARK); }
}

export function buildDistricts(root) {
  const arms = [], material = buildingMaterial(), kits = new Map(), kit = id => kits.get(id) ?? kits.set(id, new Kit()).get(id), r = rng(29);
  for (const h of HOUSES) kit(h.zone).at(h.x, gh(h.x, h.z), h.z, h.rot, k => (h.kind === 'shop' ? shop : house)(k, h));

  // ---- nhà chính: module phòng ngủ là gian đông, thêm khối hai tầng ôm quanh
  { const k = kit('house'), [px, , pz] = moduleById('bedroom').position, roof = '#55648a';
    k.at(px, 0, pz, 0, q => { shell(q, -2.62, 2.62, -3.27, 3.27, 3.05, [{ axis: 'x', at: 3.27, from: 0.7, to: 1.67, y0: 0, y1: 2.14 }, { axis: 'x', at: -3.27, from: -1.45, to: 1.45, y0: 0.55, y1: 2.66 }]); q.box(2.2, 0.1, 1.2, 1.2, 2.45, 3.9, 'plain', DARK); for (const s of [0.25, 2.15]) q.box(0.1, 2.45, 0.1, s, 0, 4.4, 'plain', WOOD); });
    k.at(-89.85, 0, -20.3, 0, q => { const w = 10.3, d = 9.4, f = d / 2; q.box(w, 3.05, d, 0, 0, 0, 'plaster', '#ffffff'); q.box(w + 0.06, 0.95, d + 0.06, 0, 0.02, 0, 'siding', '#c9a08a', 1.6); q.window(-2.6, 0.35, f, 3.2, 2.1); q.window(2.4, 0.4, f, 2.6, 2); q.at(0, 0, 0, -90, s => { s.window(1.5, 0.9, w / 2, 1.8, 1.3); s.window(-2, 0.9, w / 2, 1.8, 1.3); }); q.at(0, 0, 0, 180, s => { s.window(2.6, 0.9, f, 1.8, 1.3); s.window(-2, 0.9, f, 1.8, 1.3); }); });
    // sàn mái tầng một và khối tầng hai lùi vào
    k.hip(15.7, 9.4, 3.12, 0.8, 0.7, roof, -87.2, -20.3); k.at(-87.6, 0, -21, 0, q => { const w = 11.2, d = 7, f = d / 2; q.box(w, 2.75, d, 0, 3.2, 0, 'plaster', '#ffffff'); q.window(-3.2, 3.95, f, 2.4, 1.65); q.window(0.4, 3.95, f, 2.4, 1.65); q.window(3.9, 4.2, f, 1.7, 1.3); q.box(6.4, 0.14, 1.3, -1.4, 3.75, f + 0.65, 'plain', '#efe9df'); for (let i = 0; i < 17; i++) q.box(0.05, 0.85, 0.05, -4.55 + i * 0.394, 3.85, f + 1.25, 'plain', WOOD); q.box(6.4, 0.08, 0.1, -1.4, 4.68, f + 1.25, 'plain', WOOD); q.at(0, 0, 0, 90, s => s.window(0, 4.2, w / 2, 1.8, 1.3)); q.at(0, 0, 0, -90, s => s.window(0, 4.2, w / 2, 1.8, 1.3)); q.at(0, 0, 0, 180, s => { s.window(2.6, 4.2, f, 1.8, 1.3); s.window(-2.6, 4.2, f, 1.8, 1.3); }); q.hip(w, d, 5.95, 1.9, 0.85, roof); });
    for (const x of [-82.2, -79.4]) k.box(0.5, 1.75, 0.5, x, 0, -4.6, 'block', '#e6e2e6'); }

  // ---- trường học: dãy ba tầng, tháp đồng hồ giữa trục cổng
  { const k = kit('school'), w = 48, d = 11, F = 3.7;
    k.at(6, 0, -56.5, 0, q => { const f = d / 2; q.box(w, F * 3, d, 0, 0, 0, 'plain', '#ffffff');
      for (let fl = 0; fl < 3; fl++) { for (const s of [-1, 1]) q.quad([s < 0 ? -w / 2 : 3.2, fl * F, f + 0.04], [s < 0 ? -3.2 : w / 2, fl * F, f + 0.04], [s < 0 ? -3.2 : w / 2, (fl + 1) * F, f + 0.04], [s < 0 ? -w / 2 : 3.2, (fl + 1) * F, f + 0.04], 'classwin', '#ffffff', 5); q.quad([w / 2, fl * F, -f - 0.04], [-w / 2, fl * F, -f - 0.04], [-w / 2, (fl + 1) * F, -f - 0.04], [w / 2, (fl + 1) * F, -f - 0.04], 'classwin', '#ffffff', 11); q.box(w + 0.3, 0.22, 0.4, 0, (fl + 1) * F - 0.2, f + 0.15, 'plain', '#e6e0ea'); }
      for (let i = 0; i <= 5; i++) for (const s of [-1, 1]) q.box(0.35, F * 3, 0.3, s * (3.2 + i * 4.16), 0, f + 0.12, 'plain', '#f4eee6');
      q.box(w + 0.4, 0.75, 0.3, 0, F * 3, f, 'plain', '#efe9f0'); q.box(w + 0.4, 0.75, 0.3, 0, F * 3, -f, 'plain', '#efe9f0'); for (const s of [-1, 1]) q.box(0.3, 0.75, d, s * w / 2, F * 3, 0, 'plain', '#efe9f0');
      q.box(6, 15, 6.4, 0, 0, 3.6, 'plain', '#ffffff'); q.box(6.5, 0.4, 6.9, 0, 15, 3.6, 'plain', '#dcd6e2'); q.quad([-1.4, 11.4, 6.86], [1.4, 11.4, 6.86], [1.4, 14.2, 6.86], [-1.4, 14.2, 6.86], 'clock'); for (const fl of [1, 2]) q.window(0, fl * F + 1, 6.8, 2.6, 1.7);
      q.box(0.14, 4.4, 0.14, 0, 15.4, 3.6, 'plain', '#cfd3de'); q.window(0, 0.1, 6.8, 3.4, 2.5, 'door'); q.box(6.4, 0.25, 2.8, 0, 2.95, 8.1, 'plain', '#e6e0ea'); for (const s of [-2.8, 2.8]) q.box(0.35, 2.95, 0.35, s, 0, 9.2, 'plain', '#f4eee6'); for (let i = 0; i < 2; i++) q.box(6 - i * 0.4, 0.09, 2.4 - i * 0.4, 0, i * 0.09, 8.1, 'plain', '#d9d3dc'); });
    for (const x of [3, 9]) { k.box(1, 2.3, 1, x, 0, -5, 'plain', '#f4eee6'); k.box(1.25, 0.2, 1.25, x, 2.3, -5, 'plain', '#cfc9d6'); } k.box(0.7, 0.9, 0.06, 3, 1.1, -4.47, 'signSchool');
    // lớp học (module xoay -90 độ) và mái hội trường
    const [cx, , cz] = moduleById('classroom').position, X = a => cx - a, Z = a => cz + a;
    shell(k, X(5.62), X(-4.84), Z(-4.84), Z(4.95), 3.34, [{ axis: 'x', at: Z(4.95), from: X(4.4), to: X(3.4), y0: 0, y1: 2.18 }, ...[-2.75, 0.4, 3.55].map(c => ({ axis: 'x', at: Z(-4.84), from: X(c + 1.1), to: X(c - 1.1), y0: 0.92, y1: 2.72 }))]);
    k.hip(10.46, 9.8, 3.42, 1.8, 0.7, ROOF[0], (X(5.62) + X(-4.84)) / 2, (Z(-4.84) + Z(4.95)) / 2); k.hip(18.8, 17.1, 5.05, 2.8, 0.8, ROOF[1], -8, -33.85);
    for (let i = 0; i < 7; i++) k.box(0.4, 5, 0.12, -17 + i * 3, 0, -25.12, 'plain', '#efe8df');
    { const { x: [x0, x1], z: [z0, z1] } = RESERVED[0], c = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]; c.forEach((p, i) => { const n = c[(i + 1) % 4]; k.box(0.16, 0.8, 0.16, p[0], 0, p[1], 'plank'); k.beam([p[0], 0.6, p[1]], [n[0], 0.6, n[1]], 0.03, '#ffd34d'); }); } }

  // ---- tường rào
  for (const w of WALLS) {
    const [ax, az] = w.a, [bx, bz] = w.b, len = Math.hypot(bx - ax, bz - az), rot = -Math.atan2(bz - az, bx - ax) * 180 / Math.PI, n = Math.max(1, Math.round(len / 2.6)), id = az > 43 ? 'seaside' : ax < -72 ? 'house' : ax < -30 ? 'residential' : ax < 36 ? 'school' : 'riverside', k = kit(id);
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t, L = len / n; k.at(x, gh(x, z), z, rot, q => {
      if (w.kind === 'rail') { q.box(0.09, w.h, 0.09, -L / 2, 0, 0, 'plain', '#f7f5ee'); for (const y of [0.5, 0.95]) q.box(L, 0.06, 0.06, 0, y, 0, 'plain', '#f7f5ee'); return; }
      if (w.kind === 'wood') { q.box(0.14, w.h, 0.14, -L / 2, 0, 0, 'plank', '#d9b48e'); for (const y of [0.4, 0.8]) q.box(L, 0.1, 0.07, 0, y, 0, 'plank', '#d9b48e'); return; }
      q.box(0.32, w.h + 0.12, 0.32, -L / 2, -0.2, 0, 'plain', '#ece7ea'); q.box(L, 0.62, 0.18, 0, -0.15, 0, 'block', '#efecee', 1.4); for (let j = 0; j < 8; j++) q.box(0.045, w.h - 0.45, 0.045, -L / 2 + (j + 0.5) * L / 8, 0.45, 0, 'plain', DARK); q.box(L, 0.06, 0.07, 0, w.h - 0.08, 0, 'plain', DARK); }); }
  }

  // ---- công viên: cầu vòng, đình, ghế
  for (const b of BRIDGES) { const k = kit(b.id === 'park-bridge' ? 'park' : b.id === 'coast-bridge' ? 'seaside' : 'riverside'), len = b.to - b.from, n = b.rise ? 24 : 9, Y = t => b.base + 0.04 + b.rise * Math.sin(Math.PI * t), P = (t, o, y) => (b.axis === 'z' ? [b.at + o, y, b.from + len * t] : [b.from + len * t, y, b.at + o]), wood = !!b.rise;
    for (let i = 0; i < n; i++) { const a = i / n, c = (i + 1) / n, H = b.half, q = (o0, o1, y0, y1) => k.quad(P(a, o0, Y(a) + y0), P(a, o1, Y(a) + y1), P(c, o1, Y(c) + y1), P(c, o0, Y(c) + y0), wood ? 'plank' : 'plain', wood ? '#e0b48c' : '#9c9eb2'); q(H, -H, 0, 0); q(-H, -H, 0, -0.35); q(H, H, -0.35, 0); q(-H, H, -0.35, -0.35);
      for (const s of [-1, 1]) { const o = s * (H + 0.05); k.beam(P(a, o, Y(a) + 0.95), P(c, o, Y(c) + 0.95), 0.12, wood ? '#a5583c' : '#f4eee6'); k.beam(P(a, o, Y(a) + 0.5), P(c, o, Y(c) + 0.5), 0.07, wood ? '#a5583c' : '#f4eee6'); if (i % (wood ? 2 : 1) === 0) k.beam(P(a, o, Y(a) - 0.3), P(a, o, Y(a) + 1.1), 0.15, wood ? '#8f4a34' : '#e6e0e6'); } }
    if (!wood) for (const t of [0.3, 0.7]) { const p = P(t, 0, 0); k.at(p[0], b.base - 4, p[2], 0, q => q.box(1, 3.7, b.half * 1.8, 0, 0, 0, 'block', '#d9d5dd', 2)); } }
  const pavilion = (k, x, z, roof = ROOF[1]) => k.at(x, gh(x, z), z, 0, q => { q.box(6, 0.2, 6, 0, -0.08, 0, 'plank', '#e8c9a4', 2); for (const a of [-2.4, 2.4]) for (const b of [-2.4, 2.4]) q.box(0.26, 2.8, 0.26, a, 0, b, 'plain', WOOD); for (const a of [-2.4, 2.4]) { q.box(0.16, 0.2, 5, a, 2.55, 0, 'plain', WOOD); q.box(5, 0.2, 0.16, 0, 2.55, a, 'plain', WOOD); q.box(0.5, 0.1, 4.2, a * 0.8, 0.45, 0, 'plank'); } q.hip(5, 5, 2.8, 1.9, 0.9, roof); q.cyl(0.18, 0.05, 0.6, 0, 4.7, 0, DARK, 8); });
  for (const p of PAVILIONS) pavilion(kit('park'), p.x, p.z);
  const bench = (id, x, z, rot) => kit(id).at(x, gh(x, z), z, rot, q => { q.box(1.7, 0.08, 0.5, 0, 0.42, 0, 'plank'); q.box(1.7, 0.42, 0.07, 0, 0.6, -0.24, 'plank'); for (const s of [-0.7, 0.7]) q.box(0.09, 0.45, 0.45, s, 0, 0, 'plain', DARK); });
  for (const [x, z, a] of [[-80, 8.4, 0], [-86, 8.4, 0], [-66, 34.8, 180], [-82, 34.8, 180]]) bench('park', x, z, a); for (const x of [-52, -36, -18, -8, 14, 24]) bench('seaside', x, 62.3, 0); for (const z of [-46, -26, -14, 12, 28]) bench('riverside', 36, z, 90);

  // ---- đồi rừng: cổng torii, tháp ngắm cảnh
  { const k = kit('forest'), y = gh(TOWER.x, TOWER.z); for (const t of TORII) k.at(t.x, gh(t.x, t.z), t.z, t.yaw * 57.3, q => { for (const s of [-2, 2]) { q.cyl(0.2, 0.17, 3.7, s, 0, 0, '#e2573f', 10); q.cyl(0.32, 0.28, 0.35, s, 0, 0, DARK, 10); } q.box(5.4, 0.28, 0.42, 0, 3.65, 0, 'plain', '#e2573f'); q.box(5.9, 0.16, 0.6, 0, 3.93, 0, 'plain', DARK); q.box(4.6, 0.2, 0.26, 0, 2.95, 0, 'plain', '#e2573f'); q.box(0.4, 0.55, 0.1, 0, 3.12, 0, 'sign'); });
    k.at(TOWER.x, y, TOWER.z, 0, q => { q.box(3.6, 0.5, 3.6, 0, -0.3, 0, 'block', '#cfcbd6', 2); for (const a of [-1.2, 1.2]) for (const b of [-1.2, 1.2]) q.beam([a * 1.25, 0, b * 1.25], [a, 6.4, b], 0.24, '#f4eee6'); for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { q.beam([-1.4, i * 2.1 + 0.2, s * 1.4], [1.3, i * 2.1 + 2.2, s * 1.3], 0.1, '#e6e0ea'); q.beam([s * 1.4, i * 2.1 + 2.2, -1.3], [s * 1.4, i * 2.1 + 0.2, 1.4], 0.1, '#e6e0ea'); } q.box(4, 0.2, 4, 0, 6.4, 0, 'plank'); q.box(3, 2, 3, 0, 6.6, 0, 'window'); for (const s of [-1.95, 1.95]) { q.box(4, 0.08, 0.08, 0, 7.5, s, 'plain', WOOD); q.box(0.08, 0.08, 4, s, 7.5, 0, 'plain', WOOD); } q.hip(3, 3, 8.6, 1.5, 0.7, '#7a5a5c'); q.cyl(0.05, 0.05, 1.6, 0, 10, 0, '#cfd3de', 6); }); }

  // ---- vườn hoa: đài phun nước, chòi lục giác
  { const k = kit('flower'); k.at(FOUNTAIN.x, 0, FOUNTAIN.z, 0, q => { q.cyl(2.1, 2.1, 0.55, 0, 0, 0, '#f2ede8', 20); q.cyl(1.85, 1.85, 0.03, 0, 0.56, 0, '#8fd3ee', 20); q.cyl(0.35, 0.22, 1.3, 0, 0.5, 0, '#f2ede8', 10); q.cyl(0.3, 1.05, 0.3, 0, 1.6, 0, '#f2ede8', 16); q.cyl(0.16, 0.12, 0.8, 0, 1.9, 0, '#f2ede8', 8); q.cyl(0.15, 0.5, 0.18, 0, 2.6, 0, '#f2ede8', 12); });
    k.at(GAZEBO.x, 0, GAZEBO.z, 0, q => { q.cyl(3.3, 3.2, 0.16, 0, 0, 0, '#efe9e4', 12); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, b = a + Math.PI / 3, P = (t, y) => [Math.cos(t) * GAZEBO.r, y, Math.sin(t) * GAZEBO.r]; q.cyl(0.13, 0.11, 2.9, P(a, 0)[0], 0.1, P(a, 0)[2], '#ffffff', 8); q.beam(P(a, 2.9), P(b, 2.9), 0.18, '#ffffff'); if (i !== 4 && i !== 1) { q.beam(P(a, 0.85), P(b, 0.85), 0.09, '#ffffff'); q.beam(P(a, 0.4), P(b, 0.4), 0.07, '#ffffff'); } } q.cyl(3.5, 0.5, 1.5, 0, 2.98, 0, '#8d97b8', 6, 'tile'); q.cyl(0.55, 0.05, 0.7, 0, 4.48, 0, '#6a7598', 6); }); }

  // ---- bến cá: kè, cầu tàu, chợ cá, thuyền
  { const k = kit('seaside'), Y = LEVEL.terrace; k.box(47, 6, 1, 80.5, Y - 6, 72.1, 'block', '#d5d1da', 2.4); k.box(47, 0.3, 0.4, 80.5, Y, 72.2, 'plain', '#f2c84b');
    for (const p of PIERS) { const [x0, x1] = p.x, cx = (x0 + x1) / 2, L = p.z[1] - p.z[0]; k.box(x1 - x0, 0.22, L, cx, p.y - 0.22, (p.z[0] + p.z[1]) / 2, 'plank', '#dcbf9c', 2.6); for (const [x, z] of [[x0 + 0.15, 89], [x1 - 0.15, 80]]) k.box(0.09, 1.1, 0.09, x, p.y, z, 'plain', DARK); for (let z = p.z[0] + 2; z <= p.z[1]; z += 4) for (const x of [x0 + 0.15, x1 - 0.15]) k.cyl(0.16, 0.16, 5.4, x, p.y - 4.8, z, '#7a6258', 7); }
    k.at(91, Y, 64.3, 0, q => { q.box(14, 3.4, 5, 0, 0, 0, 'plaster', '#eef2f8'); for (let i = 0; i < 4; i++) q.window(-5.2 + i * 3.45, 0.1, 2.5, 2.9, 2.6, i % 2 ? 'shutter' : 'shopB'); q.quad([-7.2, 2.75, 4.6], [7.2, 2.75, 4.6], [7.2, 3.35, 2.5], [-7.2, 3.35, 2.5], 'awning', '#3f86b8', 4); q.hip(14, 5, 3.4, 1.5, 0.6, ROOF[3]); });
    for (let i = 0; i < 16; i++) { const x = 60 + r() * 22, z = 63 + r() * 6.5; if (Math.abs(x - 66) < 3) continue; k.box(0.8, 0.45, 0.55, x, Y, z, 'plank', ['#8fc0e8', '#ffffff', '#f5c86a'][i % 3]); if (i % 2) k.box(0.8, 0.45, 0.55, x + 0.1, Y + 0.45, z, 'plank', '#8fc0e8'); }
    for (let i = 0; i < 7; i++) k.cyl(0.18, 0.24, 0.55, 59.5 + i * 7.2, Y, 71.2, '#5a5570', 8);
    // đê chắn sóng và đèn đỏ
    for (let i = 0; i < 26; i++) { const a = i / 25, x = 106 - a * a * 22, z = 74 + a * 32; k.at(x, 0, z, -34 * a, q => q.box(3.4, 5.4, 2.2, 0, -9.2 + (i % 2) * 0.05, 0, 'rock', '#dcd8e2')); } k.cyl(0.9, 0.6, 4.6, 84, -4, 106, '#e2574c', 10); k.cyl(0.5, 0.5, 0.8, 84, 0.6, 106, '#fff4c4', 8);
    // hải đăng và nhà canh đèn
    const L = LIGHTHOUSE, by = gh(L.x, L.z); k.at(L.x, by, L.z, 0, q => { q.cyl(2.9, 2.7, 0.7, 0, -0.4, 0, '#d9d5dd', 20); q.cyl(1.95, 1.35, 10.4, 0, 0.2, 0, '#fffdf8', 20); for (const y of [2.4, 5, 7.6]) q.window(0, y, 1.93 - y * 0.055, 0.55, 0.95); q.window(0, 0.3, 1.96, 1, 2, 'door'); q.cyl(1.4, 1.95, 0.6, 0, 10.5, 0, '#4a4560', 20); q.cyl(2.05, 2.05, 0.16, 0, 11.1, 0, '#f2ede8', 20); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; q.box(0.05, 0.9, 0.05, Math.sin(a) * 1.95, 11.2, Math.cos(a) * 1.95, 'plain', DARK); } q.cyl(1.98, 1.98, 0.06, 0, 12.05, 0, '#d8483f', 20); q.cyl(1.05, 1.05, 0.5, 0, 11.2, 0, '#d8483f', 14); q.cyl(1.5, 0.12, 1.25, 0, 13.4, 0, '#d8483f', 14); q.cyl(0.16, 0.16, 0.5, 0, 14.5, 0, '#4a4560', 8); });
    k.at(-95.5, gh(-95.5, 73), 73, 0, q => { q.box(5.6, 2.9, 3.8, 0, -0.3, 0, 'plaster', '#fffdf6'); q.window(-1.4, 0.7, 1.9, 1.5, 1.2); q.window(1.2, 0, 1.9, 1.1, 2, 'door'); q.hip(5.6, 3.8, 2.6, 1.4, 0.5, '#e0604e'); });
    // đường tàu, dây điện tàu, đường ngang, cửa hầm
    const RY = RAIL.y; k.box(RAIL.x[1] - RAIL.x[0], 0.12, 2.9, (RAIL.x[0] + RAIL.x[1]) / 2, RY - 0.08, RAIL.z, 'plain', '#b9aeb0'); for (const s of [-0.62, 0.62]) k.box(RAIL.x[1] - RAIL.x[0], 0.11, 0.08, (RAIL.x[0] + RAIL.x[1]) / 2, RY + 0.05, RAIL.z + s, 'plain', '#8a7a80'); for (let x = RAIL.x[0]; x < RAIL.x[1]; x += 1.1) k.box(0.26, 0.05, 2.1, x, RY + 0.03, RAIL.z, 'plain', '#7d6058');
    for (let x = -64; x <= 104; x += 14) if (Math.abs(x - 46) > 5) { k.box(0.2, 6, 0.2, x, RY, 57.2, 'plain', '#b8bccb'); k.box(0.1, 0.1, 2.4, x, RY + 5.6, 58.3, 'plain', '#b8bccb'); } k.beam([-70, RY + 5.3, 59], [106, RY + 5.3, 59], 0.035, DARK); k.beam([-70, RY + 5.9, 59], [106, RY + 5.9, 59], 0.03, DARK); k.box(20, 0.6, 3.4, 46, RY - 0.7, RAIL.z, 'plain', '#8f94a8');
    k.box(5, 5.6, 7, 108.2, RY - 0.3, RAIL.z, 'block', '#d5d1da', 2.2); k.quad([105.65, RY + 0.02, 57], [105.65, RY + 0.02, 61], [105.65, RY + 4.6, 61], [105.65, RY + 4.6, 57], 'plain', '#2b2740'); k.box(5, 5.6, 6.4, -73, RY - 0.3, RAIL.z, 'block', '#d5d1da', 2.2); k.quad([-70.45, RY + 0.02, 61], [-70.45, RY + 0.02, 57], [-70.45, RY + 4.6, 57], [-70.45, RY + 4.6, 61], 'plain', '#2b2740');
    for (const [x, half] of [[-46, 3.4], [4, 2.2]]) for (const s of [-1, 1]) { const px = x + s * half, pz = RAIL.z - s * 2.6; k.at(px, RY, pz, 0, q => { for (let i = 0; i < 8; i++) q.box(0.16, 0.42, 0.16, 0, i * 0.42, 0, 'plain', i % 2 ? '#3a3548' : '#ffd23f'); q.beam([-0.55, 2.9, 0.12], [0.55, 3.5, 0.12], 0.14, '#ffd23f'); q.beam([-0.55, 3.5, 0.14], [0.55, 2.9, 0.14], 0.14, '#3a3548'); for (const y of [1.9, 2.45]) q.cyl(0.17, 0.17, 0.12, -0.22, y, 0.1, '#ff4b52', 10); q.box(0.4, 1, 0.5, s * 0.5, 0, 0, 'plain', '#f0a63a'); arms.push([px + s * 0.5, RY + 1, pz, s, x, half]); }); }
    // cánh cửa đứng một mình trên bãi cát
    k.at(DOOR.x, gh(DOOR.x, DOOR.z), DOOR.z, 0, q => { q.box(2, 0.22, 1.3, 0, -0.14, 0, 'rock', '#e6e2e6'); for (const s of [-0.62, 0.62]) q.box(0.15, 2.35, 0.2, s, 0, 0, 'plain', '#fbf6ea'); q.box(1.5, 0.16, 0.24, 0, 2.35, 0, 'plain', '#fbf6ea'); q.at(-0.55, 0.06, 0, -105, u => { u.box(1.08, 2.25, 0.07, 0.54, 0, 0, 'plain', '#ffffff'); for (const y of [0.25, 1.25]) for (const z of [-0.045, 0.045]) u.box(0.72, 0.75, 0.012, 0.54, y, z, 'plain', '#e2d9c8'); u.box(0.07, 0.07, 0.2, 0.94, 1.05, 0, 'plain', '#e8b23c'); }); }); }

  // ---- đèn đường và cột điện có dây
  const lampHead = []; { const k = kit('street'); for (const l of LAMPS) { const y = gh(l.x, l.z); k.at(l.x, y, l.z, 0, q => { q.cyl(0.14, 0.1, 0.4, 0, 0, 0, DARK, 8); q.cyl(0.055, 0.045, 3, 0, 0.2, 0, DARK, 6); q.box(0.36, 0.05, 0.36, 0, 3.14, 0, 'plain', DARK); q.cyl(0.32, 0.04, 0.22, 0, 3.55, 0, DARK, 6); }); lampHead.push([l.x, y + 3.36, l.z]); }
    for (const line of POLE_LINES) line.forEach((p, i) => { const y = gh(p.x, p.z), n = line[i + 1]; k.at(p.x, y, p.z, 0, q => { q.cyl(0.17, 0.12, 8.2, 0, 0, 0, '#a9a3ad', 8); q.cyl(0.18, 0.175, 1.1, 0, 1.2, 0, '#ffd23f', 8); if (i % 2) q.cyl(0.26, 0.26, 0.8, 0.34, 5.9, 0, '#c4c7d2', 9); });
      const nx = n ? n.x - p.x : p.x - line[i - 1].x, nz = n ? n.z - p.z : p.z - line[i - 1].z, L = Math.hypot(nx, nz), s = [-nz / L, nx / L]; for (const h of [7.7, 7.1]) k.beam([p.x - s[0] * 0.8, y + h, p.z - s[1] * 0.8], [p.x + s[0] * 0.8, y + h, p.z + s[1] * 0.8], 0.1, '#8d8794');
      if (!n) return; const y2 = gh(n.x, n.z); for (const [o, h] of [[-0.7, 7.75], [0.7, 7.75], [-0.6, 7.15], [0.6, 7.15], [0, 6.3]]) { const P = t => [p.x + s[0] * o + nx * t, y + h + (y2 - y) * t - 0.55 * 4 * t * (1 - t), p.z + s[1] * o + nz * t]; for (let j = 0; j < 6; j++) k.beam(P(j / 6), P((j + 1) / 6), 0.028, '#3a3652'); } }); }

  for (const [id, k] of kits) { const m = new THREE.Mesh(k.geometry(), material); m.name = 'district:' + id; m.castShadow = m.receiveShadow = true; m.geometry.computeBoundingSphere(); root.add(m); }

  // ---- vật chuyển động: thuyền nhấp nhô, tàu hai toa
  const make = fn => { const k = new Kit(); fn(k); const m = new THREE.Mesh(k.geometry(), material); m.castShadow = true; root.add(m); return m; };
  const boats = [[59.6, 80, 90, 7, '#3f86b8'], [67.2, 84, -90, 6.4, '#e2574c'], [73.6, 79, 90, 7.4, '#5fa463'], [81.2, 85, -90, 6, '#3f86b8'], [87.6, 81, 90, 7, '#e2574c'], [95.4, 84, 90, 5.6, '#f0a63a'], [40, 112, 20, 8, '#3f86b8'], [-14, 128, -30, 8, '#e2574c'], [10, 170, 10, 9, '#5fa463']].map(([x, z, a, len, c]) => { const m = make(k => boat(k, len, c)); m.position.set(x, LEVEL.sea + 0.1, z); m.rotation.y = a * Math.PI / 180; return m; });
  const train = [0, 1].map(i => make(k => { k.box(11.4, 0.5, 2.1, 0, 0.35, 0, 'plain', '#4a4560'); k.box(12, 2.75, 2.5, 0, 0.75, 0, 'plain', '#fff6dc'); k.box(12.04, 0.75, 2.54, 0, 0.75, 0, 'plain', '#2f7fae'); k.box(12.04, 0.12, 2.54, 0, 1.62, 0, 'plain', '#f0a63a'); for (const s of [0, 180]) k.at(0, 0, 0, s, q => { for (const x of [-3.9, -1.3, 1.3, 3.9]) q.window(x, 1.85, 1.24, 1.75, 1.15); }); for (const s of [90, -90]) k.at(0, 0, 0, s, q => q.window(0, 1.9, 6, 1.9, 1.2)); k.box(11.6, 0.3, 2.2, 0, 3.5, 0, 'plain', '#b8bccb'); k.box(1.6, 0.35, 1.3, 2.4, 3.8, 0, 'shutter'); if (!i) { k.beam([-1.4, 3.8, 0], [-0.4, 4.6, 0], 0.07, DARK); k.beam([-0.4, 4.6, 0], [-1.2, 5.15, 0], 0.07, DARK); k.box(0.1, 0.06, 1.6, -1.2, 5.18, 0, 'plain', DARK); } for (const x of [-3.8, 3.8]) k.box(2.6, 0.55, 1.7, x, 0.05, 0, 'plain', '#3a3548'); }));
  // tàu đi vào hai cửa hầm: cắt phần thân nằm sau cửa
  const cut = material.clone(); cut.clippingPlanes = [new THREE.Plane(new THREE.Vector3(1, 0, 0), 70.6), new THREE.Plane(new THREE.Vector3(-1, 0, 0), 105.6)]; for (const m of train) m.material = cut;
  const gates = arms.map(([x, y, z, s, at, half]) => { const m = make(k => { for (let i = 0; i < 6; i++) k.box(half * 2 * 0.155, 0.09, 0.09, -s * (i + 0.5) * half * 2 * 0.155, 0, 0, 'plain', i % 2 ? '#3a3548' : '#ffd23f'); }); m.position.set(x, y, z); m.userData = { s, at }; return m; });
  const pots = HOUSES.filter(h => h.kind === 'shop').flatMap(h => [-1, 1].map(s => { const f = h.rot === 180 ? -1 : 1; return { x: h.x + s * h.w * 0.4 * f, z: h.z + f * (h.d / 2 + 0.75) }; }));
  return { pots, material, trainMaterial: cut, lampHead, boats, train, gates };
}

/** Vỏ quanh module: tường có khoét lỗ cửa, chân tường ốp gỗ, nẹp cửa. */
function shell(k, x0, x1, z0, z1, h, openings) {
  const T = 0.16, BH = 0.95;
  const side = (axis, at, from, to) => {
    const holes = openings.filter(o => o.axis === axis && Math.abs(o.at - at) < 0.01).sort((a, b) => a.from - b.from); let s = from;
    const piece = (a, b, y0, y1, name, color, t = T) => { if (b - a < 0.01 || y1 - y0 < 0.01) return; const rep = name === 'siding' ? 1.6 : 0; if (axis === 'x') k.box(b - a, y1 - y0, t, (a + b) / 2, y0, at, name, color, rep); else k.box(t, y1 - y0, b - a, at, y0, (a + b) / 2, name, color, rep); };
    for (const o of holes) {
      piece(s, o.from, 0, h, 'plain', '#ffffff'); piece(o.from, o.to, 0, o.y0, 'plain', '#ffffff'); piece(o.from, o.to, o.y1, h, 'plain', '#ffffff'); piece(s, o.from, 0, BH, 'siding', '#c9a08a', T + 0.06); if (o.y0 > 0) piece(o.from, o.to, 0, Math.min(o.y0, BH), 'siding', '#c9a08a', T + 0.06);
      piece(o.from - 0.09, o.from, o.y0, o.y1, 'plain', WOOD, T + 0.08); piece(o.to, o.to + 0.09, o.y0, o.y1, 'plain', WOOD, T + 0.08); piece(o.from - 0.09, o.to + 0.09, o.y1, o.y1 + 0.1, 'plain', WOOD, T + 0.1); s = o.to; }
    piece(s, to, 0, h, 'plain', '#ffffff'); piece(s, to, 0, BH, 'siding', '#c9a08a', T + 0.06);
  };
  side('x', z0, x0, x1); side('x', z1, x0, x1); side('z', x0, z0, z1); side('z', x1, z0, z1);
}

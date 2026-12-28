// Công trình của chín khu, dựng theo bảng tham khảo: nhà mái ngói hai tầng, phố cửa hàng, trường có tháp đồng hồ, làng chài, hải đăng...
import { buildExtras } from './extras.js';
import { buildScenes } from './scenes.js';
import * as THREE from 'three';
import { tiles } from './crowd.js';
import { Kit, buildingMaterial, roofMaterial } from './kit.js';
import { boat, yacht, ferry, lanternBoat, rowboat } from './boats.js';
import { pagoda, toriiGate, wisteria, carpRope, shopDress, carBody } from './scenic.js';
import { groundHeight as gh } from './terrain.js';
import { LEVEL, LIGHTHOUSE, RAIL, RESERVED, WATER, moduleById, TRACK, SCHOOL_COURT, STATION, AXIS, SEA_HOUSE } from './layout.js';
import { HOUSES, WALLS, PAVILIONS, TORII, TOWER, GAZEBO, FOUNTAIN, BRIDGES, PIERS, LAMPS, POLE_LINES, DOOR, CARS, VENDING, MAILBOX, STONE_LANTERNS, SHRINE, SEA_RAILS, BENCHES, PAGODA, CARPS, PERGOLA, ROWBOAT } from './props.js';
import { rng } from './anime.js';

// mỗi khu một họ màu mái để nhìn từ xa đã nhận ra khu: dân cư xanh xám, phố ấm, ven biển đất nung
const ROOF = ['#7b8bb0', '#8494b4', '#717f9c', '#7a98a0', '#8d92ab'], ROOFS = { shopping: ['#b57a62', '#7b8bb0', '#a86a56', '#7a9a92', '#94858c'], seaside: ['#c97f5e', '#d08a68', '#bf7458', '#6c9ea6', '#7b8bb0'] }, WALL = ['#ffffff', '#fbf1e2', '#eef4ff', '#fdeee8', '#f4f4f2'], SIGNS = ['sign', 'signFlower', 'signBook', 'signTea', 'signFish'], CLOTH = ['#e2574c', '#3f86b8', '#f0a63a', '#5fa463', '#a566a8'];
const WOOD = '#8a6350', DARK = '#4a4560';

/** Nhà hai tầng: chân tường gỗ, mái hiên quanh tầng một, ban công, mái hông. */
function house(k, { zone, w, d, floors, tint, v }) {
  const F = 2.9, wall = WALL[tint], roof = (ROOFS[zone] ?? ROOF)[tint], f = d / 2, side = v > 0.5 ? 1 : -1;
  k.box(w + 0.2, 0.3, d + 0.2, 0, -0.05, 0, 'block', '#c9c6d2', 2); k.box(w, F, d, 0, 0.2, 0, 'plaster', wall); k.box(w + 0.06, 0.95, d + 0.06, 0, 0.22, 0, 'siding', '#ecd2c0', 1.6);
  k.window(side * w * 0.24, 0.55, f, 2.5, 1.95); k.window(-side * w * 0.24, 0.24, f + 0.02, 1.35, 2.1, 'door');
  k.box(2.3, 0.12, 1.3, -side * w * 0.24, 2.5, f + 0.6, 'plain', DARK); for (const s of [-1, 1]) k.box(0.1, 2.4, 0.1, -side * w * 0.24 + s, 0.1, f + 1.1, 'plain', WOOD); k.box(1.9, 0.14, 1.1, -side * w * 0.24, 0, f + 0.6, 'plain', '#cfcad4');
  for (const s of [1, -1]) k.at(0, 0, 0, 90 * s, q => { q.window(-d * 0.18, 1, w / 2, 1.5, 1.2); if (floors > 1) q.window(d * 0.1, F + 1.05, w / 2 - 0.35, 1.5, 1.2); });
  k.at(0, 0, 0, 180, q => { q.window(w * 0.2, 1, f, 1.7, 1.2); q.window(-w * 0.2, 1, f, 1.7, 1.2); if (floors > 1) q.window(0, F + 1.05, f - 0.35, 1.9, 1.2); });
  if (floors > 1) {
    k.hip(w, d, F + 0.15, 0.75, 0.55, roof); k.box(w - 0.7, F - 0.2, d - 0.7, 0, F + 0.2, 0, 'plaster', wall);
    k.window(side * w * 0.24, F + 0.75, f - 0.35, 2.1, 1.7); k.window(-side * w * 0.24, F + 1.05, f - 0.35, 1.7, 1.3);
    k.box(3, 0.12, 1.1, side * w * 0.24, F + 0.5, f + 0.1, 'plain', '#efe9df'); for (let i = 0; i < 9; i++) k.box(0.05, 0.75, 0.05, side * w * 0.24 - 1.45 + i * 0.3625, F + 0.6, f + 0.6, 'plain', WOOD); k.box(3, 0.08, 0.1, side * w * 0.24, F + 1.32, f + 0.6, 'plain', WOOD);
    if (v > 0.35 && v < 0.75) k.gable(w - 0.7, d - 0.7, F * 2 + 0.1, 2.1, 0.6, roof, wall); else k.hip(w - 0.7, d - 0.7, F * 2 + 0.05, 1.7, 0.75, roof);
  } else if (v > 0.5) k.gable(w, d, F + 0.2, 2, 0.6, roof, wall); else k.hip(w, d, F + 0.2, 1.7, 0.75, roof);
  for (let i = 0; i < 3; i++) { const x = side * (w * 0.24 - 1 + i); k.box(0.55, 0.3, 0.3, x, 0, f + 0.35, 'plain', '#d98f6f'); }
  k.box(0.7, 0.75, 0.35, side * (w / 2 - 0.6), 0.1, -f - 0.3, 'shutter');
}
/** Cửa hàng: mặt kính sáng, mái hiên sọc, biển đứng, tầng hai ở. */
function shop(k, { w, d, floors, tint, v }) {
  const F = 3.1, f = d / 2, cloth = CLOTH[tint], brick = v > 0.55;
  k.box(w, F, d, 0, 0, 0, brick ? 'siding' : 'plaster', brick ? '#f0dac8' : WALL[tint], brick ? 1.8 : 0);
  const n = 2; for (let i = 0; i < n; i++) k.quad([-w * 0.46 + i * w * 0.46, 0.08, f + 0.05], [i * w * 0.46, 0.08, f + 0.05], [i * w * 0.46, 2.55, f + 0.05], [-w * 0.46 + i * w * 0.46, 2.55, f + 0.05], (tint + i) % 2 ? 'shopB' : 'shopA');
  k.quad([-w * 0.48, 2.45, f + 1.35], [w * 0.48, 2.45, f + 1.35], [w * 0.48, 3, f + 0.05], [-w * 0.48, 3, f + 0.05], 'awning', cloth, 2); k.quad([-w * 0.48, 2.22, f + 1.35], [w * 0.48, 2.22, f + 1.35], [w * 0.48, 2.45, f + 1.35], [-w * 0.48, 2.45, f + 1.35], 'awning', cloth, 2);
  k.box(w * 0.9, 0.62, 0.14, 0, F + 0.02, f + 0.1, 'plain', cloth); k.box(w * 0.5, 0.2, 0.05, 0, F + 0.22, f + 0.2, 'plain', '#fff8ea');
  if (floors > 1) { k.box(w - 0.3, F - 0.3, d - 0.4, 0, F, -0.2, 'plaster', WALL[(tint + 2) % 5]); for (const s of [-1, 1]) k.window(s * w * 0.23, F + 1.05, f - 0.4, 2.2, 1.35); if (v > 0.3) k.hip(w - 0.3, d - 0.4, F * 2 - 0.3, 1.5, 0.55, ROOFS.shopping[tint]); else { k.box(w - 0.1, 0.5, d - 0.2, 0, F * 2 - 0.3, -0.2, 'plain', '#d9d3dc'); k.box(1.5, 1.1, 1.2, w * 0.2, F * 2, -1, 'shutter'); } }
  k.at(w * 0.46, F + 0.4, f + 0.35, 90, q => q.box(0.75, 1.9, 0.16, 0, 0, 0, SIGNS[(tint * 2 + (v > 0.5)) % 5], '#ffffff')); k.box(0.1, 0.1, 0.5, w * 0.46, F + 2, f + 0.2, 'plain', DARK);
  for (const s of [-1, 1]) { k.cyl(0.24, 0.3, 0.4, s * w * 0.4, 0, f + 0.75, '#c97b57', 8); k.cyl(0.26, 0.26, 0.03, s * w * 0.4, 0.38, f + 0.75, '#6a5040', 8); }
  k.at(0, 0, 0, 180, q => { q.window(-w * 0.24, 0.95, f, 1.9, 1.3); q.window(w * 0.22, 0.1, f, 1.1, 2.1, 'door'); q.box(1.6, 0.1, 0.8, w * 0.22, 2.4, f + 0.4, 'awning', cloth); for (const x of [-0.2, -0.36]) q.box(0.7, 0.4, 0.4, w * x, 0, f + 0.35, 'plain', '#d98f6f'); if (floors > 1) for (const t of [-1, 1]) q.window(t * w * 0.23, F + 1.05, f, 1.9, 1.35); });
  shopDress(k, { w, d, f, F, floors, tint, v, cloth, sign: SIGNS[tint] });
}

export function buildDistricts(root) {
  const arms = [], material = buildingMaterial(), roofs = roofMaterial(), dress = g => (g.userData.roof ? [material, roofs] : material), kits = new Map(), kit = id => kits.get(id) ?? kits.set(id, new Kit()).get(id), r = rng(29);
  for (const h of HOUSES) kit(h.zone).at(h.x, gh(h.x, h.z), h.z, h.rot, k => (h.kind === 'shop' ? shop : house)(k, h));

  // ---- nhà chính: gian đông có hiên cửa, khối hai tầng ôm quanh
  { const k = kit('house'), roof = '#55648a';
    k.at(-82, 0, -20.2, 0, q => { const w = 5.4, d = 7, f = d / 2; q.box(w, 3.05, d, 0, 0, 0, 'plaster', '#ffffff'); q.box(w + 0.06, 0.95, d + 0.06, 0, 0.02, 0, 'siding', '#ecd2c0', 1.6); q.window(1.17, 0.02, f + 0.03, 1.05, 2.15, 'door'); q.window(-1.1, 0.75, f, 1.7, 1.5); q.at(0, 0, 0, 90, s => s.window(0, 0.9, w / 2, 1.8, 1.3)); q.at(0, 0, 0, 180, s => s.window(0, 0.9, f, 1.8, 1.3)); q.box(2.2, 0.1, 1.2, 1.2, 2.45, 4.1, 'plain', DARK); for (const s of [0.25, 2.15]) q.box(0.1, 2.45, 0.1, s, 0, 4.6, 'plain', WOOD); });
    k.at(-89.85, 0, -20.3, 0, q => { const w = 10.3, d = 9.4, f = d / 2; q.box(w, 3.05, d, 0, 0, 0, 'plaster', '#ffffff'); q.box(w + 0.06, 0.95, d + 0.06, 0, 0.02, 0, 'siding', '#ecd2c0', 1.6); q.window(-2.6, 0.35, f, 3.2, 2.1); q.window(2.4, 0.4, f, 2.6, 2); q.at(0, 0, 0, -90, s => { s.window(1.5, 0.9, w / 2, 1.8, 1.3); s.window(-2, 0.9, w / 2, 1.8, 1.3); }); q.at(0, 0, 0, 180, s => { s.window(2.6, 0.9, f, 1.8, 1.3); s.window(-2, 0.9, f, 1.8, 1.3); }); });
    // sàn mái tầng một và khối tầng hai lùi vào
    k.hip(15.7, 9.4, 3.12, 0.8, 0.7, roof, -87.2, -20.3); k.at(-87.6, 0, -21, 0, q => { const w = 11.2, d = 7, f = d / 2; q.box(w, 2.75, d, 0, 3.2, 0, 'plaster', '#ffffff'); q.window(-3.2, 3.95, f, 2.4, 1.65); q.window(0.4, 3.95, f, 2.4, 1.65); q.window(3.9, 4.2, f, 1.7, 1.3); q.box(6.4, 0.14, 1.3, -1.4, 3.75, f + 0.65, 'plain', '#efe9df'); for (let i = 0; i < 17; i++) q.box(0.05, 0.85, 0.05, -4.55 + i * 0.394, 3.85, f + 1.25, 'plain', WOOD); q.box(6.4, 0.08, 0.1, -1.4, 4.68, f + 1.25, 'plain', WOOD); q.at(0, 0, 0, 90, s => s.window(0, 4.2, w / 2, 1.8, 1.3)); q.at(0, 0, 0, -90, s => s.window(0, 4.2, w / 2, 1.8, 1.3)); q.at(0, 0, 0, 180, s => { s.window(2.6, 4.2, f, 1.8, 1.3); s.window(-2.6, 4.2, f, 1.8, 1.3); }); q.hip(w, d, 5.95, 1.9, 0.85, roof); });
    for (const x of [-82.2, -79.4]) k.box(0.5, 1.75, 0.5, x, 0, -4.6, 'block', '#e6e2e6'); }

  // ---- nhà bên biển: gian đông là module phòng ngủ, cửa sổ quay ra khơi; gian tây hai tầng có ban công
  { const k = kit('seaside'), S = SEA_HOUSE, Y = S.floor, [px, , pz] = moduleById('bedroom').position, roof = '#5f86a6', white = '#fffdf6', W = S.wing, wx = (W.x[0] + W.x[1]) / 2, wz = (W.z[0] + W.z[1]) / 2, w = W.x[1] - W.x[0], d = W.z[1] - W.z[0], f = d / 2;
    k.box(S.base.x[1] - S.base.x[0], 3.6, S.base.z[1] - S.base.z[0], (S.base.x[0] + S.base.x[1]) / 2, Y - 3.72, (S.base.z[0] + S.base.z[1]) / 2, 'block', '#dcd6d6', 1.8);
    k.at(px, Y, pz, 180, q => { shell(q, -2.62, 2.8, -3.27, 3.27, 3.05, [{ axis: 'x', at: 3.27, from: 0.7, to: 1.67, y0: 0, y1: 2.14 }, { axis: 'x', at: -3.27, from: -1.45, to: 1.45, y0: 0.55, y1: 2.66 }]); q.hip(5.4, 6.7, 3.1, 1.5, 0.75, roof, 0.05, 0);
      q.box(1.9, 0.09, 0.95, 1.18, 2.4, 3.7, 'plain', DARK); q.cyl(0.13, 0.13, 0.28, 0.3, 1.75, 3.5, '#fff2c4', 8); });
    k.at(wx, Y, wz, 0, q => { q.box(w, 2.95, d, 0, 0, 0, 'plaster', white); q.box(w + 0.06, 0.95, d + 0.06, 0, 0, 0, 'siding', '#c9a08a', 1.6); q.hip(w, d, 3, 0.7, 0.55, roof); q.box(w - 0.5, 2.6, d - 1.6, 0, 3, -0.6, 'plaster', white); q.gable(w - 0.5, d - 1.6, 5.6, 1.7, 0.6, roof, white);
      q.window(-1.1, 0.1, f, 2.3, 2.2); q.window(1.55, 0.5, f, 1.3, 1.7); q.at(0, 0, 0, 180, s => { s.window(1.2, 0.95, f, 1.7, 1.3); s.window(-1.2, 3.9, f - 0.2, 1.7, 1.2); s.window(1.2, 3.9, f - 0.2, 1.3, 1.2); }); q.at(0, 0, 0, -90, s => { s.window(-1.4, 0.95, w / 2, 1.8, 1.3); s.window(1.3, 0.95, w / 2, 1.6, 1.3); s.window(0.4, 3.9, w / 2 - 0.25, 1.8, 1.2); }); q.at(0, 0, 0, 90, s => s.window(0.4, 4.1, w / 2 - 0.25, 1.6, 1.1)); });
    // tầng hai mở ra ban công nhìn biển
    k.at(wx, Y, wz, 0, q => { const z = f - 1.4; q.window(0, 3.35, z, 2.6, 2); q.box(w - 0.3, 0.14, 1.7, 0, 3.22, z + 0.85, 'plank'); for (let i = 0; i <= 12; i++) q.box(0.05, 0.85, 0.05, -w / 2 + 0.2 + i * (w - 0.4) / 12, 3.36, z + 1.65, 'plain', white); q.box(w - 0.3, 0.08, 0.1, 0, 4.2, z + 1.65, 'plain', WOOD); for (const s of [-1, 1]) q.box(0.08, 0.08, 1.6, s * (w / 2 - 0.2), 4.2, z + 0.85, 'plain', WOOD); });
    // hiên gỗ, chân cột, bậc, lan can mảnh để không che biển
    const plank = (r, y, t = 0.12) => k.box(r.x[1] - r.x[0], t, r.z[1] - r.z[0], (r.x[0] + r.x[1]) / 2, y - t, (r.z[0] + r.z[1]) / 2, 'plank', '#ffffff', 1.6);
    for (const r of S.decks) plank(r, Y - 0.02); for (const r of S.steps) plank(r, r.y, 0.3); for (const r of S.beach) plank(r, r.y, 0.1); k.beam([-25.2, Y - 0.35, 70.25], [-22.6, Y - 1.85, 70.25], 0.12, WOOD); k.beam([-25.2, Y - 0.35, 71.55], [-22.6, Y - 1.85, 71.55], 0.12, WOOD);
    for (let x = -37.1; x <= -25.2; x += 2.95) k.box(0.18, 3.4, 0.18, x, Y - 3.5, 75.2, 'plain', WOOD); for (const z of [66.2, 69.4, 72.4]) k.box(0.16, 2.6, 0.16, -25.35, Y - 2.7, z, 'plain', WOOD);
    for (const [[x0, x1], [z0, z1]] of SEA_RAILS) { const len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(len / 1.9)); for (let i = 0; i <= n; i++) k.box(0.07, 0.86, 0.07, x0 + (x1 - x0) * i / n, Y - 0.02, z0 + (z1 - z0) * i / n, 'plain', white); for (const [h, t] of [[0.86, 0.08], [0.58, 0.025], [0.32, 0.025]]) k.beam([x0, Y + h, z0], [x1, Y + h, z1], t, h > 0.8 ? WOOD : white); }
    // ghế dài ngắm biển và bàn nhỏ ở hiên gian tây
    k.box(1.7, 0.08, 0.5, -35.2, Y + 0.4, 73.75, 'plank'); for (const s of [-0.7, 0.7]) k.box(0.08, 0.4, 0.42, -35.2 + s, Y, 73.75, 'plain', WOOD); k.cyl(0.28, 0.28, 0.05, -33.7, Y + 0.45, 74.1, white, 12); k.cyl(0.04, 0.04, 0.45, -33.7, Y, 74.1, DARK, 6);
    for (const x of [-32.1, -26.6]) { k.cyl(0.2, 0.26, 0.36, x, Y, 66.05, '#c97b57', 8); } }

  // ---- trường học: dãy ba tầng ôm lớp học ở tầng một, tháp đồng hồ trên trục cổng, hội trường là cánh tây
  { const k = kit('school'), F = 3.7, CX = 14, CZ = -60, w = 34, d = 10, f = d / 2, L = -w / 2, R0 = 18.2 - CX, R1 = 28.95 - CX, R = w / 2;
    k.at(CX, 0, CZ, 0, q => {
      q.box(R0 - L, F, d, (L + R0) / 2, 0, 0, 'plain', '#fffdf8'); q.box(R - R1, F, d, (R + R1) / 2, 0, 0, 'plain', '#fffdf8'); q.box(w, F * 2, d, 0, F, 0, 'plain', '#fffdf8');
      const bay = (x0, x1, fl, n, s = 1) => q.quad([x0 * s, fl * F, s * (f + 0.04)], [x1 * s, fl * F, s * (f + 0.04)], [x1 * s, (fl + 1) * F, s * (f + 0.04)], [x0 * s, (fl + 1) * F, s * (f + 0.04)], 'classwin', '#ffffff', n);
      for (const fl of [0, 1, 2]) { bay(L, -3.2, fl, 6); if (fl) { bay(3.2, R, fl, 6); bay(L, R, fl, 14, -1); } } bay(-R0, -L, 0, 8, -1);
      q.box(R0 - L, 0.85, 0.12, (L + R0) / 2, 0, f + 0.08, 'brick', '#ffffff', 1.2); q.box(R - R1, 0.85, 0.12, (R + R1) / 2, 0, f + 0.08, 'brick', '#ffffff', 1.2);
      for (const fl of [1, 2, 3]) { q.box(w + 0.7, 0.24, 0.75, 0, fl * F - 0.14, f + 0.3, 'plain', '#f1ebe6'); q.box(w + 0.4, 0.2, 0.3, 0, fl * F - 0.12, -f - 0.12, 'plain', '#f1ebe6'); }
      for (let i = 0; i <= 3; i++) for (const s of [-1, 1]) q.box(0.42, F * 3, 0.42, s * (3.45 + i * 4.45), 0, f + 0.18, 'plain', '#f7f1ea');
      for (const s of [-1, 1]) q.at(0, 0, 0, s * 90, e => { e.quad([-2, 0.2, R + 0.04], [2, 0.2, R + 0.04], [2, F * 3 - 0.4, R + 0.04], [-2, F * 3 - 0.4, R + 0.04], 'classwin', '#ffffff', 2, 3); });
      // lan can sân thượng, phòng thang, bồn nước
      for (const z of [-f, f]) { q.box(w, 0.4, 0.25, 0, F * 3, z, 'plain', '#f1ebe6'); q.box(w, 0.06, 0.06, 0, F * 3 + 1.35, z, 'plain', '#8fb6b4'); q.box(w, 0.05, 0.05, 0, F * 3 + 0.9, z, 'plain', '#8fb6b4'); for (let x = L; x <= R; x += 1.7) q.box(0.05, 1, 0.05, x, F * 3 + 0.4, z, 'plain', '#8fb6b4'); } for (const x of [L, R]) { q.box(0.25, 0.4, d, x, F * 3, 0, 'plain', '#f1ebe6'); q.box(0.06, 0.06, d, x, F * 3 + 1.35, 0, 'plain', '#8fb6b4'); }
      q.box(4, 2.6, 3.4, -11, F * 3, -1.6, 'plain', '#fffdf8'); q.box(4.4, 0.2, 3.8, -11, F * 3 + 2.6, -1.6, 'plain', '#e6e0ea'); q.cyl(1.1, 1.1, 1.8, 10.5, F * 3 + 0.5, -2, '#cfe0e6', 12); q.box(2.6, 0.5, 2.6, 10.5, F * 3, -2, 'plain', '#c9c5d2');
      // tháp đồng hồ ốp gạch, tầng chuông mở, mái chóp
      const T = 6.4, tz = f - T / 2 + 1.25, H = 14.6; q.box(T, H, T, 0, 0, tz, 'brick', '#ffffff', 2.2); for (const s of [-1, 1]) q.box(0.5, H, 0.4, s * (T / 2 - 0.2), 0, tz + T / 2, 'plain', '#fffdf8'); q.quad([-1.5, 11.2, tz + T / 2 + 0.08], [1.5, 11.2, tz + T / 2 + 0.08], [1.5, 14.2, tz + T / 2 + 0.08], [-1.5, 14.2, tz + T / 2 + 0.08], 'clock');
      for (const fl of [1, 2]) { for (const x of [-1.2, 1.2]) q.window(x, fl * F + 0.7, tz + T / 2, 1.8, 2.1); } q.box(T + 0.6, 0.4, T + 0.6, 0, H, tz, 'plain', '#fffdf8'); for (const x of [-2.2, 2.2]) for (const z of [-2.2, 2.2]) q.box(0.5, 2.3, 0.5, x, H + 0.4, tz + z, 'plain', '#fffdf8'); q.cyl(0.75, 0.45, 0.9, 0, H + 1.5, tz, '#d9a84e', 12); q.box(4.9, 0.12, 0.12, 0, H + 1.1, tz + 2.2, 'plain', '#fffdf8'); q.hip(5, 5, H + 2.7, 3, 0.55, '#7fb0ae', 0, tz); q.cyl(0.05, 0.03, 1.6, 0, H + 5.7, tz, '#d9a84e', 6);
      // sảnh vào: cửa kính, mái đua, bậc thềm
      const ez = tz + T / 2; for (const x of [-1.55, 0, 1.55]) q.window(x, 0.14, ez + 0.02, 1.45, 2.55, 'door'); q.box(7.6, 0.28, 2.4, 0, 3.15, ez + 1.1, 'plain', '#fffdf8'); q.box(7.7, 0.1, 2.5, 0, 3.43, ez + 1.1, 'plain', '#7fb0ae'); q.box(6, 0.1, 1.5, 0, 0, ez + 0.7, 'plain', '#e6ddd4'); q.box(1.8, 0.6, 0.08, 0, 3.6, ez + 1.9, 'plain', '#fffdf8'); });
    // vỏ lớp học nằm trong tầng một; phía nam cùng mặt phẳng với cả dãy
    { const [cx, , cz] = moduleById('classroom').position, X = a => cx - a, Z = a => cz + a; shell(k, 18.2, 28.95, Z(-4.84), Z(5.02), 3.6, [{ axis: 'x', at: Z(5.02), from: X(4.4), to: X(3.4), y0: 0, y1: 2.18 }, ...[-2.75, 0.4, 3.55].map(c => ({ axis: 'x', at: Z(-4.84), from: X(c + 1.1), to: X(c - 1.1), y0: 0.92, y1: 2.72 }))], 'brick');
      k.quad([22.2, 0, -54.94], [28.9, 0, -54.94], [28.9, 3.6, -54.94], [22.2, 3.6, -54.94], 'classwin', '#ffffff', 3); k.box(6.75, 0.85, 0.1, 25.55, 0, -54.92, 'brick', '#ffffff', 1.2); k.box(1.7, 0.12, 1.3, 20.1, 2.45, -54.4, 'plain', '#7fb0ae'); k.box(0.7, 0.35, 0.06, 21.05, 1.75, -54.92, 'plain', '#fffdf8'); }
    // hội trường: mái vòm, đầu hồi có cửa sổ tròn, mái đua trước cửa
    { const [hx, , hz] = moduleById('auditorium').position; k.vault(18.9, 16.9, 5.02, 3.3, 0.5, '#8fb3c2', hx, hz + 0.1); k.at(hx, 0, hz + 8.56, 0, q => { q.box(19, 0.35, 0.5, 0, 4.85, 0, 'plain', '#f1ebe6'); for (const x of [-4.2, 0, 4.2]) q.window(x, 5.7, 0.06, x ? 2 : 2.4, x ? 1.2 : 1.7); q.box(17, 0.22, 1.9, 0, 2.95, 1, 'plain', '#fffdf8'); q.box(17.1, 0.09, 2, 0, 3.17, 1, 'plain', '#7fb0ae'); q.box(2.6, 1, 0.1, 0, 3.45, 0.2, 'plain', '#fffdf8'); q.box(0.95, 0.95, 0.12, 0, 3.47, 0.27, 'signHall'); for (let i = 0; i <= 6; i++) if (i !== 1 && i !== 5) q.box(0.36, 4.9, 0.24, -9 + i * 3, 0, 0.05, 'plain', '#f7f1ea'); q.box(5.6, 0.8, 0.12, 0, 0, 0.08, 'brick', '#ffffff', 1.2); }); }
    // cổng trường, cột cờ, bồn hoa tròn, khung thành, ghế
    for (const x of [11, 17]) { k.box(1.1, 2.5, 1.1, x, 0, -5, 'brick', '#ffffff', 1.1); k.box(1.4, 0.22, 1.4, x, 2.5, -5, 'plain', '#fffdf8'); k.cyl(0.22, 0.22, 0.4, x, 2.72, -5, '#fff4c4', 8); } k.box(0.7, 1, 0.06, 11, 1.1, -4.42, 'signSchool');
    { const { x, z, bed } = SCHOOL_COURT; k.cyl(bed + 0.1, bed, 0.5, x, 0, z, '#e9d3c0', 24, 'brick'); k.cyl(bed - 0.18, bed - 0.2, 0.03, x, 0.48, z, '#8a6a50', 24); for (const [i, c] of [[-1, '#ffffff'], [0, '#ff9cc0'], [1, '#8fd0ee']]) { const px = x + 9 + i * 1.6; k.cyl(0.07, 0.04, 7.4, px, 0, z - 3.5, '#e6e8ee', 8); k.quad([px + 0.05, 5.9, z - 3.5], [px + 1.5, 5.8, z - 3.4], [px + 1.5, 6.9, z - 3.4], [px + 0.05, 7, z - 3.5], 'plain', c); } }
    for (const s of [-1, 1]) k.at(TRACK.x, 0, TRACK.z + s * 14.2, 0, q => { for (const x of [-1.5, 1.5]) q.box(0.08, 1.3, 0.08, x, 0, 0, 'plain', '#ffffff'); q.box(3.08, 0.08, 0.08, 0, 1.26, 0, 'plain', '#ffffff'); for (const x of [-1.5, 1.5]) q.beam([x, 1.3, 0], [x, 0, s * 0.8], 0.05, '#ffffff'); });
    for (const z of [-14, -20.5, -28.5, -36]) k.at(7.9, 0, z, -90, q => { q.box(1.8, 0.08, 0.5, 0, 0.42, 0, 'plank'); for (const s of [-0.7, 0.7]) q.box(0.09, 0.42, 0.45, s, 0, 0, 'plain', DARK); });
    { const { x: [x0, x1], z: [z0, z1] } = RESERVED[0]; for (const [x, z, a, b] of [[(x0 + x1) / 2, z0, 16.3, 0.3], [(x0 + x1) / 2, z1, 16.3, 0.3], [x1, (z0 + z1) / 2, 0.3, 16.3], [x0, z0 + 3.2, 0.3, 6.4], [x0, z1 - 3.2, 0.3, 6.4]]) k.box(a, 0.2, b, x, 0, z, 'plain', '#efe6da'); } }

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
      for (const s of [-1, 1]) { const o = s * (H + 0.05); k.beam(P(a, o, Y(a) + 0.95), P(c, o, Y(c) + 0.95), 0.12, wood ? '#e0523f' : '#f4eee6'); k.beam(P(a, o, Y(a) + 0.5), P(c, o, Y(c) + 0.5), 0.07, wood ? '#e0523f' : '#f4eee6'); if (i % (wood ? 2 : 1) === 0) k.beam(P(a, o, Y(a) - 0.3), P(a, o, Y(a) + 1.1), 0.15, wood ? '#c8402f' : '#e6e0e6'); } }
    if (!wood) for (const t of [0.3, 0.7]) { const p = P(t, 0, 0); k.at(p[0], b.base - 4, p[2], 0, q => q.box(1, 3.7, b.half * 1.8, 0, 0, 0, 'block', '#d9d5dd', 2)); } }
  const pavilion = (k, x, z, roof = ROOF[1]) => k.at(x, gh(x, z), z, 0, q => { q.box(6, 0.2, 6, 0, -0.08, 0, 'plank', '#e8c9a4', 2); for (const a of [-2.4, 2.4]) for (const b of [-2.4, 2.4]) q.box(0.26, 2.8, 0.26, a, 0, b, 'plain', WOOD); for (const a of [-2.4, 2.4]) { q.box(0.16, 0.2, 5, a, 2.55, 0, 'plain', WOOD); q.box(5, 0.2, 0.16, 0, 2.55, a, 'plain', WOOD); q.box(0.5, 0.1, 4.2, a * 0.8, 0.45, 0, 'plank'); } q.hip(5, 5, 2.8, 1.9, 0.9, roof); q.cyl(0.18, 0.05, 0.6, 0, 4.7, 0, DARK, 8); });
  for (const p of PAVILIONS) pavilion(kit('park'), p.x, p.z);
  const bench = (id, x, z, rot) => kit(id).at(x, gh(x, z), z, rot, q => { q.box(1.7, 0.08, 0.5, 0, 0.42, 0, 'plank'); q.box(1.7, 0.42, 0.07, 0, 0.6, -0.24, 'plank'); for (const s of [-0.7, 0.7]) q.box(0.09, 0.45, 0.45, s, 0, 0, 'plain', DARK); });
  for (const [id, x, z, rot, own] of BENCHES) if (!own) bench(id, x, z, rot);

  // ---- đồi rừng: cổng torii, tháp ngắm cảnh
  { const k = kit('forest'), y = gh(TOWER.x, TOWER.z); for (const t of TORII) k.at(t.x, gh(t.x, t.z), t.z, t.yaw * 57.3, q => toriiGate(q, t.half ?? 2));
    k.at(PAGODA.x, gh(PAGODA.x, PAGODA.z), PAGODA.z, 0, q => pagoda(q));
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
    k.at(-95.5, gh(-95.5, 73), 73, 0, q => { q.box(5.6, 2.9, 3.8, 0, -0.3, 0, 'plaster', '#fffdf6'); q.window(-1.4, 0.7, 1.9, 1.5, 1.2); q.window(1.2, 0, 1.9, 1.1, 2, 'door'); q.box(5.66, 0.8, 3.86, 0, -0.3, 0, 'siding', '#e8d2c0', 2); for (const a of [90, 180, -90]) q.at(0, 0, 0, a, u => { for (const x of a === 180 ? [-1.4, 1.4] : [0]) u.window(x, 0.85, a === 180 ? 1.9 : 2.8, 1.4, 1.1); }); q.hip(5.6, 3.8, 2.6, 1.4, 0.5, '#e0604e'); });
    // đường tàu, dây điện tàu, đường ngang, cửa hầm
    const RY = RAIL.y; k.box(RAIL.x[1] - RAIL.x[0], 0.12, 2.9, (RAIL.x[0] + RAIL.x[1]) / 2, RY - 0.08, RAIL.z, 'plain', '#b9aeb0'); for (const s of [-0.62, 0.62]) k.box(RAIL.x[1] - RAIL.x[0], 0.11, 0.08, (RAIL.x[0] + RAIL.x[1]) / 2, RY + 0.05, RAIL.z + s, 'plain', '#8a7a80'); for (let x = RAIL.x[0]; x < RAIL.x[1]; x += 1.1) k.box(0.26, 0.05, 2.1, x, RY + 0.03, RAIL.z, 'plain', '#7d6058');
    for (let x = -64; x <= 104; x += 14) if (Math.abs(x - 46) > 5) { k.box(0.2, 6, 0.2, x, RY, 57.2, 'plain', '#b8bccb'); k.box(0.1, 0.1, 2.4, x, RY + 5.6, 58.3, 'plain', '#b8bccb'); } k.beam([-70, RY + 5.3, 59], [106, RY + 5.3, 59], 0.035, DARK); k.beam([-70, RY + 5.9, 59], [106, RY + 5.9, 59], 0.03, DARK); k.box(20, 0.6, 3.4, 46, RY - 0.7, RAIL.z, 'plain', '#8f94a8');
    k.box(5, 5.6, 7, 108.2, RY - 0.3, RAIL.z, 'block', '#d5d1da', 2.2); k.quad([105.65, RY + 0.02, 57], [105.65, RY + 0.02, 61], [105.65, RY + 4.6, 61], [105.65, RY + 4.6, 57], 'plain', '#2b2740'); k.box(5, 5.6, 6.4, -73, RY - 0.3, RAIL.z, 'block', '#d5d1da', 2.2); k.quad([-70.45, RY + 0.02, 61], [-70.45, RY + 0.02, 57], [-70.45, RY + 4.6, 57], [-70.45, RY + 4.6, 61], 'plain', '#2b2740');
    for (const [x, half] of [[-46, 3.4], [14, 2.7]]) for (const s of [-1, 1]) { const px = x + s * half, pz = RAIL.z - s * 2.6; k.at(px, RY, pz, 0, q => { for (let i = 0; i < 8; i++) q.box(0.16, 0.42, 0.16, 0, i * 0.42, 0, 'plain', i % 2 ? '#3a3548' : '#ffd23f'); q.beam([-0.55, 2.9, 0.12], [0.55, 3.5, 0.12], 0.14, '#ffd23f'); q.beam([-0.55, 3.5, 0.14], [0.55, 2.9, 0.14], 0.14, '#3a3548'); for (const y of [1.9, 2.45]) q.cyl(0.17, 0.17, 0.12, -0.22, y, 0.1, '#ff4b52', 10); q.box(0.4, 1, 0.5, s * 0.5, 0, 0, 'plain', '#f0a63a'); arms.push([px + s * 0.5, RY + 1, pz, s, x, half]); }); }
    // cổng đỏ giữa nước, điểm kết của trục cảnh quan
    k.at(AXIS, LEVEL.sea - 3, 97, 0, q => { const V = '#e2503c'; for (const s of [-1, 1]) { q.cyl(0.62, 0.5, 11, s * 4.2, 0, 0, V, 12); q.cyl(0.85, 0.8, 1.2, s * 4.2, 2.4, 0, '#cfcad2', 12); for (const z of [-2, 2]) { q.cyl(0.32, 0.28, 6.6, s * 4.2, 0, z, V, 8); q.beam([s * 4.2, 5.6, z], [s * 4.2, 5.6, 0], 0.26, V); } } q.box(10.6, 0.55, 0.6, 0, 8.6, 0, 'plain', V); q.box(0.9, 1.6, 0.4, 0, 9.1, 0, 'plain', '#f2c14e'); const arc = (w, y) => i => { const t = i / 6 - 1; return [t * w, y + 0.62 * Math.abs(t) ** 2.6, 0]; }; for (let i = 0; i < 12; i++) { const a = arc(6.6, 11.05), b = arc(7.05, 11.62); q.beam(a(i), a(i + 1), 0.85, V); q.beam(b(i), b(i + 1), 0.55, '#3f3a52'); } });
    // cánh cửa đứng một mình trên bãi cát
    k.at(DOOR.x, gh(DOOR.x, DOOR.z), DOOR.z, 0, q => { q.box(2, 0.22, 1.3, 0, -0.14, 0, 'rock', '#e6e2e6'); for (const s of [-0.62, 0.62]) q.box(0.15, 2.35, 0.2, s, 0, 0, 'plain', '#fbf6ea'); q.box(1.5, 0.16, 0.24, 0, 2.35, 0, 'plain', '#fbf6ea'); q.at(-0.55, 0.06, 0, -105, u => { u.box(1.08, 2.25, 0.07, 0.54, 0, 0, 'plain', '#ffffff'); for (const y of [0.25, 1.25]) for (const z of [-0.045, 0.045]) u.box(0.72, 0.75, 0.012, 0.54, y, z, 'plain', '#e2d9c8'); u.box(0.07, 0.07, 0.2, 0.94, 1.05, 0, 'plain', '#e8b23c'); }); }); }

  // ---- đồ đường phố, đèn lồng, ga ven biển, miếu nhỏ, vòm hoa hồng
  const vines = [], racemes = []; wisteria(kit('flower'), PERGOLA, racemes);
  { const [x, z, a] = ROWBOAT; kit('seaside').at(x, gh(x, z), z, a, k => rowboat(k)); }
  { for (const [x, z, a, c] of CARS) kit(z > 40 ? 'seaside' : 'residential').at(x, gh(x, z), z, a, k => {
      carBody(k, c);
      for (const s of [-0.5, 0.5]) { k.box(0.26, 0.16, 0.05, s, 0.58, 1.61, 'plain', '#fff6d8'); k.box(0.2, 0.18, 0.05, s, 0.58, -1.61, 'plain', '#d8483f'); } k.box(0.6, 0.14, 0.04, 0, 0.36, 1.62, 'plain', '#fffdf6');
      for (const s of [-0.7, 0.7]) for (const z1 of [-1, 1.02]) k.with(new THREE.Matrix4().makeRotationZ(Math.PI / 2).setPosition(s + 0.08, 0.29, z1), w => w.cyl(0.29, 0.29, 0.16, 0, 0, 0, '#3a3548', 12)); });
    for (const [x, z, a] of VENDING) kit(z > 40 ? 'seaside' : z > 5 ? 'shopping' : 'residential').at(x, gh(x, z), z, a, k => { k.box(0.95, 1.85, 0.7, 0, 0, 0, 'plain', x % 2 ? '#e2574c' : '#ffffff'); k.quad([-0.45, 0.06, 0.37], [0.45, 0.06, 0.37], [0.45, 1.8, 0.37], [-0.45, 1.8, 0.37], 'vend'); });
    for (const [x, z] of MAILBOX) kit(z > 5 ? 'shopping' : 'residential').at(x, gh(x, z), z, 0, k => { k.cyl(0.26, 0.26, 1.15, 0, 0, 0, '#e2453c', 12); k.cyl(0.3, 0.1, 0.18, 0, 1.15, 0, '#e2453c', 12); k.box(0.3, 0.05, 0.04, 0, 0.92, 0.26, 'plain', '#3a3548'); });
    for (const [x, z] of STONE_LANTERNS) kit(x > 50 ? 'forest' : 'park').at(x, gh(x, z), z, 0, k => { const S = '#c9c7cc'; k.cyl(0.3, 0.26, 0.16, 0, -0.04, 0, S, 6); k.cyl(0.12, 0.1, 0.62, 0, 0.1, 0, S, 8); k.cyl(0.16, 0.28, 0.12, 0, 0.72, 0, S, 6); for (const a of [-0.17, 0.17]) for (const b of [-0.17, 0.17]) k.box(0.07, 0.36, 0.07, a, 0.84, b, 'plain', S); k.cyl(0.42, 0.1, 0.24, 0, 1.2, 0, '#b3b1ba', 6); k.cyl(0.07, 0.03, 0.16, 0, 1.43, 0, S, 6); });
    { const k = kit('shopping'); for (let i = 0; i < 9; i++) { const x = -39 + i * 8.8; if (Math.abs(x - 14) < 3) continue; const y = t => 5.1 - 0.9 * 4 * t * (1 - t), n = 8; for (let j = 0; j < n; j++) k.beam([x, y(j / n), 16.1 + 7.8 * j / n], [x, y((j + 1) / n), 16.1 + 7.8 * (j + 1) / n], 0.03, DARK); for (let j = 1; j < n; j++) { const t = j / n, z = 16.1 + 7.8 * t, c = (i + j) % 3; k.cyl(0.13, 0.22, 0.12, x, y(t) - 0.5, z, '#ffffff', 10, 'lantern'); k.cyl(0.22, 0.22, 0.2, x, y(t) - 0.38, z, c === 1 ? '#ffe9c4' : '#ffffff', 10, 'lantern'); k.cyl(0.22, 0.13, 0.12, x, y(t) - 0.18, z, '#ffffff', 10, 'lantern'); } } }
    { const k = kit('residential'); for (const [x, z] of [[-60.8, -7.4], [-31.6, -18], [-60.8, -58.8], [-31.4, -50.4]]) k.at(x, 0, z, 90, q => { for (const s of [-1.3, 1.3]) q.box(0.06, 1.8, 0.06, s, 0, 0, 'plain', '#d9dbe4'); q.box(2.7, 0.05, 0.05, 0, 1.75, 0, 'plain', '#d9dbe4'); ['#ffffff', '#8fd0ee', '#ffd56b', '#ffb3cd'].forEach((c, i) => q.quad([-1.1 + i * 0.58, 0.75 + (i % 2) * 0.3, 0.02], [-0.62 + i * 0.58, 0.75 + (i % 2) * 0.3, 0.05], [-0.62 + i * 0.58, 1.74, 0], [-1.1 + i * 0.58, 1.74, 0], 'plain', c)); }); }
    { const k = kit('house'); for (let i = 0; i < 5; i++) k.cyl(0.42, 0.38, 0.07, -84.6 - i * 1.5, 0, -10.6 - Math.sin(i) * 0.5, '#cfccd2', 9); k.at(-94.6, 0, -11.4, 0, q => { q.box(2.6, 0.08, 1.1, 0, 0.68, 0, 'plank'); for (const x of [-1.1, 1.1]) q.box(0.1, 0.68, 0.9, x, 0, 0, 'plain', WOOD); for (const z of [-0.95, 0.95]) q.box(2.4, 0.07, 0.36, 0, 0.42, z, 'plank'); q.cyl(0.05, 0.05, 2.5, 0, 0, 0, '#ffffff', 6); q.cyl(1.7, 0.08, 0.6, 0, 2.3, 0, '#ffffff', 8, 'awning'); }); }
    { const k = kit('seaside'), S = STATION, cx = (S.x[0] + S.x[1]) / 2, cz = (S.z[0] + S.z[1]) / 2, y = S.y; k.box(S.x[1] - S.x[0], 0.7, S.z[1] - S.z[0], cx, y - 0.7, cz, 'plain', '#dcd8de'); k.box(S.x[1] - S.x[0], 0.02, 0.22, cx, y, S.z[0] + 0.3, 'plain', '#f7cf4a'); for (const x of [21, 26.5, 32]) k.box(0.14, 2.7, 0.14, x, y, 61.7, 'plain', '#fffdf8'); k.quad([19.6, y + 2.62, 62], [33.4, y + 2.62, 62], [33.4, y + 2.95, 60.3], [19.6, y + 2.95, 60.3], 'plain', '#fffdf8'); k.quad([19.6, y + 2.74, 62.05], [33.4, y + 2.74, 62.05], [33.4, y + 3.07, 60.25], [19.6, y + 3.07, 60.25], 'plain', '#6fb0c4');
      for (const x of [23.8, 29.2]) { k.box(2.2, 0.07, 0.42, x, y + 0.42, 61.6, 'plank', '#8fd0ee'); for (const s of [-0.9, 0.9]) k.box(0.07, 0.42, 0.36, x + s, y, 61.6, 'plain', '#fffdf8'); } for (const x of [19.6, 33.4]) { for (const s of [-0.6, 0.6]) k.box(0.08, 1.9, 0.08, x + s, y, 61.7, 'plain', '#fffdf8'); k.box(1.5, 0.75, 0.08, x, y + 1.15, 61.7, 'plain', '#fffdf8'); k.box(1.5, 0.14, 0.1, x, y + 1.25, 61.7, 'plain', '#3f9ab8'); k.box(0.5, 0.42, 0.1, x, y + 1.43, 61.7, 'sign'); } }
    { const k = kit('forest'), y = gh(SHRINE.x, SHRINE.z); k.at(SHRINE.x, y, SHRINE.z, SHRINE.yaw, q => { q.box(3.2, 1, 3.2, 0, -0.6, 0, 'block', '#d5d2da', 1.6); q.box(1.7, 1.5, 1.6, 0, 0.6, 0, 'siding', '#e8b996', 0.8); q.quad([-0.5, 0.65, 0.83], [0.5, 0.65, 0.83], [0.5, 1.9, 0.83], [-0.5, 1.9, 0.83], 'door'); for (const x of [-0.95, 0.95]) q.box(0.13, 1.6, 0.13, x, 0.4, 1.15, 'plain', '#e0523f'); q.gable(2.1, 2.3, 2.1, 1.1, 0.4, '#7fa39e', '#e8b996'); q.beam([-1, 1.95, 1.2], [1, 1.95, 1.2], 0.12, '#f2e3b8'); q.box(1.2, 0.18, 0.5, 0, 0.3, 1.75, 'plain', '#c9c7cc'); }); }
    { const k = kit('flower'); for (const z of [5.4, 8.8, 12.2]) { const P = i => { const a = Math.PI * i / 10; return [78 + Math.cos(a) * 1.75, 1.3 + Math.sin(a) * 1.7, z]; }; for (const s of [-1.75, 1.75]) { k.box(0.09, 1.35, 0.09, 78 + s, 0, z, 'plain', '#ffffff'); vines.push({ x: 78 + s, z, y: 0.5 }, { x: 78 + s, z, y: 1.05 }); } for (let i = 0; i < 10; i++) { k.beam(P(i), P(i + 1), 0.08, '#ffffff'); if (i) vines.push({ x: P(i)[0], z, y: P(i)[1] }); } } } }

  buildExtras(kit); buildScenes(kit, vines);

  // ---- đèn đường và cột điện có dây
  const lampHead = []; { const k = kit('street'); for (const l of LAMPS) { const y = gh(l.x, l.z); k.at(l.x, y, l.z, 0, q => { q.cyl(0.14, 0.1, 0.4, 0, 0, 0, DARK, 8); q.cyl(0.055, 0.045, 3, 0, 0.2, 0, DARK, 6); q.box(0.36, 0.05, 0.36, 0, 3.14, 0, 'plain', DARK); q.cyl(0.32, 0.04, 0.22, 0, 3.55, 0, DARK, 6); }); lampHead.push([l.x, y + 3.36, l.z]); }
    for (const line of POLE_LINES) line.forEach((p, i) => { const y = gh(p.x, p.z), n = line[i + 1]; k.at(p.x, y, p.z, 0, q => { q.cyl(0.17, 0.12, 8.2, 0, 0, 0, '#a9a3ad', 8); q.cyl(0.18, 0.175, 1.1, 0, 1.2, 0, '#ffd23f', 8); if (i % 2) q.cyl(0.26, 0.26, 0.8, 0.34, 5.9, 0, '#c4c7d2', 9); });
      const nx = n ? n.x - p.x : p.x - line[i - 1].x, nz = n ? n.z - p.z : p.z - line[i - 1].z, L = Math.hypot(nx, nz), s = [-nz / L, nx / L]; for (const h of [7.7, 7.1]) k.beam([p.x - s[0] * 0.8, y + h, p.z - s[1] * 0.8], [p.x + s[0] * 0.8, y + h, p.z + s[1] * 0.8], 0.1, '#8d8794');
      if (!n) return; const y2 = gh(n.x, n.z); for (const [o, h] of [[-0.7, 7.75], [0.7, 7.75], [-0.6, 7.15], [0.6, 7.15], [0, 6.3]]) { const P = t => [p.x + s[0] * o + nx * t, y + h + (y2 - y) * t - 0.55 * 4 * t * (1 - t), p.z + s[1] * o + nz * t]; for (let j = 0; j < 6; j++) k.beam(P(j / 6), P((j + 1) / 6), 0.028, '#3a3652'); } }); }

  for (const [id, k] of kits) { const g = k.geometry(), mat = dress(g); for (const part of tiles(g, 34)) { const m = new THREE.Mesh(part, mat); m.name = 'district:' + id; m.castShadow = m.receiveShadow = true; root.add(m); } } // ô nào ngoài tầm nhìn thì khỏi vẽ

  // ---- vật chuyển động: thuyền nhấp nhô, tàu hai toa
  const make = fn => { const k = new Kit(); fn(k); const g = k.geometry(), m = new THREE.Mesh(g, dress(g)); m.castShadow = true; root.add(m); return m; };
  // thuyền: [cách dựng, x, z, hướng, trôi qua lại (m)]
  const FLEET = [[k => boat(k, 7, '#2f6fa8'), 59.6, 80, 90], [k => boat(k, 6.4, '#d8483f'), 67.2, 84, -90], [k => boat(k, 7.6, '#3f8f6a', true), 73.6, 79, 90], [k => boat(k, 6, '#2f6fa8'), 81.2, 85, -90], [k => boat(k, 7, '#d8483f'), 87.6, 81, 90], [k => boat(k, 5.8, '#e09a34'), 95.4, 84, 90],
    [k => boat(k, 9, '#2f6fa8', true), 44, 116, 200, 5], [k => lanternBoat(k), 4, 108, 12, 3], [k => yacht(k, 6.5, '#ffffff'), -38, 132, 160, 14], [k => yacht(k, 7, '#ffb5a0'), 26, 168, 195, 18], [k => yacht(k, 6, '#ffffff'), 74, 190, 170, 16], [k => ferry(k), 120, 300, 184, 60]];
  const boats = FLEET.map(([fn, x, z, a, drift = 0]) => { const m = make(fn); m.position.set(x, LEVEL.sea + 0.1, z); m.rotation.y = a * Math.PI / 180; m.userData = { x, z, a: m.rotation.y, drift }; return m; });
  const carps = CARPS.map(z => { const m = make(k => carpRope(k)); m.position.set(WATER.river.center(z), 6.1, z); return m; });
  const train = [0, 1].map(i => make(k => { k.box(11.4, 0.5, 2.1, 0, 0.35, 0, 'plain', '#4a4560'); k.box(12, 2.75, 2.5, 0, 0.75, 0, 'plain', '#fff6dc'); k.box(12.04, 0.75, 2.54, 0, 0.75, 0, 'plain', '#2f7fae'); k.box(12.04, 0.12, 2.54, 0, 1.62, 0, 'plain', '#f0a63a'); for (const s of [0, 180]) k.at(0, 0, 0, s, q => { for (const x of [-3.9, -1.3, 1.3, 3.9]) q.window(x, 1.85, 1.24, 1.75, 1.15); }); for (const s of [90, -90]) k.at(0, 0, 0, s, q => q.window(0, 1.9, 6, 1.9, 1.2)); k.box(11.6, 0.3, 2.2, 0, 3.5, 0, 'plain', '#b8bccb'); k.box(1.6, 0.35, 1.3, 2.4, 3.8, 0, 'shutter'); if (!i) { k.beam([-1.4, 3.8, 0], [-0.4, 4.6, 0], 0.07, DARK); k.beam([-0.4, 4.6, 0], [-1.2, 5.15, 0], 0.07, DARK); k.box(0.1, 0.06, 1.6, -1.2, 5.18, 0, 'plain', DARK); } for (const x of [-3.8, 3.8]) k.box(2.6, 0.55, 1.7, x, 0.05, 0, 'plain', '#3a3548'); }));
  // tàu đi vào hai cửa hầm: cắt phần thân nằm sau cửa
  const cut = material.clone(); cut.clippingPlanes = [new THREE.Plane(new THREE.Vector3(1, 0, 0), 70.6), new THREE.Plane(new THREE.Vector3(-1, 0, 0), 105.6)]; for (const m of train) m.material = cut;
  const gates = arms.map(([x, y, z, s, at, half]) => { const m = make(k => { for (let i = 0; i < 6; i++) k.box(half * 2 * 0.155, 0.09, 0.09, -s * (i + 0.5) * half * 2 * 0.155, 0, 0, 'plain', i % 2 ? '#3a3548' : '#ffd23f'); }); m.position.set(x, y, z); m.userData = { s, at }; return m; });
  const pots = HOUSES.filter(h => h.kind === 'shop').flatMap(h => [-1, 1].map(s => { const f = h.rot === 180 ? -1 : 1; return { x: h.x + s * h.w * 0.4 * f, z: h.z + f * (h.d / 2 + 0.75) }; }));
  for (const h of HOUSES) if (h.kind === 'house') for (let i = 0; i < 3; i++) { const a = h.rot * Math.PI / 180, lx = (h.v > 0.5 ? 1 : -1) * (h.w * 0.24 - 1 + i), lz = h.d / 2 + 0.35; pots.push({ x: h.x + lx * Math.cos(a) + lz * Math.sin(a), z: h.z - lx * Math.sin(a) + lz * Math.cos(a), s: 0.72 }); }
  for (const x of [-32.1, -26.6]) pots.push({ x, z: 66.05, y: SEA_HOUSE.floor, s: 1 });
  return { vines, pots, material, trainMaterial: cut, lampHead, boats, carps, racemes, train, gates };
}

/** Vỏ quanh module: tường có khoét lỗ cửa, chân tường ốp gỗ, nẹp cửa. */
function shell(k, x0, x1, z0, z1, h, openings, foot = 'siding') {
  const T = 0.16, BH = 0.95;
  const side = (axis, at, from, to) => {
    const holes = openings.filter(o => o.axis === axis && Math.abs(o.at - at) < 0.01).sort((a, b) => a.from - b.from); let s = from;
    const piece = (a, b, y0, y1, name, color, t = T) => { if (b - a < 0.01 || y1 - y0 < 0.01) return; const rep = name === 'siding' ? 1.6 : name === 'brick' ? 1.2 : 0; if (axis === 'x') k.box(b - a, y1 - y0, t, (a + b) / 2, y0, at, name, color, rep); else k.box(t, y1 - y0, b - a, at, y0, (a + b) / 2, name, color, rep); };
    for (const o of holes) {
      piece(s, o.from, 0, h, 'plain', '#ffffff'); piece(o.from, o.to, 0, o.y0, 'plain', '#ffffff'); piece(o.from, o.to, o.y1, h, 'plain', '#ffffff'); piece(s, o.from, 0, BH, foot, foot === 'siding' ? '#c9a08a' : '#ffffff', T + 0.06); if (o.y0 > 0) piece(o.from, o.to, 0, Math.min(o.y0, BH), foot, foot === 'siding' ? '#c9a08a' : '#ffffff', T + 0.06);
      piece(o.from - 0.09, o.from, o.y0, o.y1, 'plain', WOOD, T + 0.08); piece(o.to, o.to + 0.09, o.y0, o.y1, 'plain', WOOD, T + 0.08); piece(o.from - 0.09, o.to + 0.09, o.y1, o.y1 + 0.1, 'plain', WOOD, T + 0.1); s = o.to; }
    piece(s, to, 0, h, 'plain', '#ffffff'); piece(s, to, 0, BH, foot, foot === 'siding' ? '#c9a08a' : '#ffffff', T + 0.06);
  };
  side('x', z0, x0, x1); side('x', z1, x0, x1); side('z', x0, z0, z1); side('z', x1, z0, z1);
}

// Vị trí các công trình tạm (placeholder), cây, hoa, đèn, cầu. Sinh bằng số giả ngẫu nhiên có hạt giống cố định.
import { ROADS, PLAZAS, ZONES, MODULES, RESERVED, WATER, HILL, toWorldRect } from './layout.js';
import { groundHeight, waterLevel } from './terrain.js';

const rng = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const segDist = (x, z, [ax, az], [bx, bz]) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - dx * t, z - az - dz * t); };
export const roadGap = (x, z) => { let d = Infinity; for (const r of ROADS) for (let i = 1; i < r.points.length; i++) d = Math.min(d, segDist(x, z, r.points[i - 1], r.points[i]) - r.width / 2); return d; };
const inRect = (x, z, r, pad) => x > r.x[0] - pad && x < r.x[1] + pad && z > r.z[0] - pad && z < r.z[1] + pad;
const moduleRects = MODULES.filter(m => m.footprint).map(m => toWorldRect(m, m.footprint.x, m.footprint.z));

/** Nhà ở: [x, z, góc quay mặt tiền (0 = nhìn về +Z), rộng, sâu, số tầng, màu]. */
function houses() {
  const l = [], r = rng(11), add = (zoneId, kind, x, z, rot, w, d, floors) => l.push({ zone: zoneId, kind, x, z, rot, w, d, floors, tint: Math.floor(r() * 5) });
  for (let x = 14; x <= 138; x += 15.5) { if (Math.abs(x - 40) > 6 && Math.abs(x - 100) > 6) add('residential', 'house', x, -24, 0, 9, 7, 1 + (r() > 0.4)); add('residential', 'house', x, -40, 180, 9, 7, 2); }
  for (let x = 52; x <= 90; x += 13) { add('residential', 'house', x, -6, 180, 9, 7, 1 + (r() > 0.5)); add('residential', 'house', x, 28, 0, 9, 7, 2); }
  for (let x = 14; x <= 132; x += 15.5) add('residential', 'house', x, 46, 180, 9, 7, 1 + (r() > 0.5));
  for (let x = -100; x <= 122; x += 13.5) { if (Math.abs(x) < 17 || Math.abs(x + 80) < 8) continue; add('shopping', 'shop', x, 80, 0, 11, 7, 1 + (r() > 0.5)); }
  for (let x = -100; x <= 122; x += 13.5) { if (Math.abs(x) < 10) continue; add('shopping', 'shop', x, 101, 180, 11, 8, 1 + (r() > 0.45)); }
  add('house', 'house', -30, -1.2, 0, 13, 8, 2); // cánh nhà chính, sát phòng ngủ
  return l;
}
export const HOUSES = houses();
export const houseRect = h => { const flip = Math.abs(h.rot) === 90, w = flip ? h.d : h.w, d = flip ? h.w : h.d; return { x: [h.x - w / 2, h.x + w / 2], z: [h.z - d / 2, h.z + d / 2] }; };

export const PAVILIONS = [{ zone: 'park', x: -127, z: -30, name: 'Vọng cảnh hồ' }, { zone: 'forest', x: HILL.x + 8, z: HILL.z - 6, name: 'Điểm ngắm đỉnh đồi' }];
export const TORII = [{ zone: 'forest', x: -181, z: -83, yaw: 0.3 }];

/** Cầu: danh sách tấm sàn (bậc cao không quá 0,18 m) và lan can. */
function bridge(axis, from, to, at, half, rise) {
  const slabs = [], n = Math.ceil((to - from) / 2), rails = [];
  for (let i = 0; i < n; i++) {
    const a = from + (to - from) * i / n, b = from + (to - from) * (i + 1) / n, y = rise * Math.min(1, (Math.min(i, n - 1 - i) + 1) / 3);
    slabs.push(axis === 'z' ? { x: [at - half, at + half], z: [a, b], y } : { x: [a, b], z: [at - half, at + half], y });
  }
  for (const s of [-1, 1]) { const c = at + s * (half + 0.1); rails.push(axis === 'z' ? { x: [c - 0.1, c + 0.1], z: [from + 3, to - 3], y: [-3, rise + 1] } : { x: [from + 3, to - 3], z: [c - 0.1, c + 0.1], y: [-3, rise + 1] }); }
  return { axis, from, to, at, half, rise, slabs, rails };
}
export const BRIDGES = [bridge('z', 154, 190, 0, 3, 0.45), bridge('x', WATER.pond.x - 32, WATER.pond.x + 32, 0, 1.5, 0.5)];

/** Cây theo từng khu: mỗi khu một kiểu rừng riêng, không phải chỗ nào cũng hoa anh đào. */
const PLANTING = [
  ['forest', 'cedar', 420], ['forest', 'broad', 110], ['forest', 'maple', 70],
  ['park', 'pine', 34], ['park', 'sakura', 16], ['park', 'maple', 16], ['park', 'broad', 30],
  ['residential', 'broad', 22], ['house', 'broad', 7], ['house', 'maple', 3],
  ['school', 'ginkgo', 60], ['shopping', 'broad', 10],
  ['riverside', 'willow', 70], ['flower', 'sakura', 12], ['flower', 'broad', 14],
];
function trees() {
  const r = rng(97), l = [], busy = (x, z) => roadGap(x, z) < 1.6 || moduleRects.some(q => inRect(x, z, q, 4)) || HOUSES.some(h => inRect(x, z, houseRect(h), 2)) || RESERVED.some(q => inRect(x, z, q, 1)) || PLAZAS.some(q => inRect(x, z, q, 1)) ||
    groundHeight(x, z) < waterLevel(x, z) + 0.3 || PAVILIONS.some(p => Math.hypot(x - p.x, z - p.z) < 9) || WATER.stream.some((p, i, a) => i && segDist(x, z, a[i - 1], p) < 2) || (z > 154 && z < 190 && Math.abs(x) < 8);
  for (const [id, kind, n] of PLANTING) {
    const Z = ZONES.find(z => z.id === id);
    for (let k = 0, tries = 0; k < n && tries < n * 30; tries++) {
      const x = Z.x[0] + r() * (Z.x[1] - Z.x[0]), z = Z.z[0] + r() * (Z.z[1] - Z.z[0]);
      if (id === 'school' && Math.abs(x) < 112 && z > -243 && z < -77 && r() < 0.85) continue; // nền campus giữ trống, cây chủ yếu quanh rìa
      if (busy(x, z) || l.some(t => Math.abs(t.x - x) < 2.6 && Math.abs(t.z - z) < 2.6)) continue;
      l.push({ zone: id, kind, x, z, s: 0.8 + r() * 0.5 }); k++;
    }
  }
  return l;
}
export const TREES = trees();

/** Vườn hoa chia bốn mùa theo bốn góc của gò. */
export const SEASONS = [
  { name: 'Xuân', x: [176, 212], z: [-44, 4], colors: ['#f6b6c8', '#fbe3ea', '#e98aa8'] }, { name: 'Hạ', x: [220, 254], z: [-44, 4], colors: ['#f6c431', '#f59e2a', '#fdf0a0'] },
  { name: 'Thu', x: [220, 254], z: [16, 64], colors: ['#c8452c', '#e07b2a', '#9c3a5a'] }, { name: 'Đông', x: [176, 212], z: [16, 64], colors: ['#f4f7ff', '#a9c3ee', '#d7dcf5'] },
];
export const LAMPS = ROADS.filter(r => ['main-axis', 'shopping-street', 'park-loop', 'riverside-walk', 'campus-main-axis'].includes(r.id)).flatMap(r => {
  const out = []; for (let i = 1; i < r.points.length; i++) { const [a, b] = [r.points[i - 1], r.points[i]], len = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / len, nz = (b[0] - a[0]) / len;
    for (let s = 9; s < len; s += 18) { const x = a[0] + (b[0] - a[0]) * s / len + nx * (r.width / 2 + 0.45), z = a[1] + (b[1] - a[1]) * s / len + nz * (r.width / 2 + 0.45); if (roadGap(x, z) > 0.2 && groundHeight(x, z) > waterLevel(x, z) && !moduleRects.some(q => inRect(x, z, q, 1)) && !out.some(o => Math.hypot(o.x - x, o.z - z) < 6)) out.push({ x, z }); } }
  return out;
});

/** Toàn bộ vật cản ngoài trời và sàn cầu cho WorldNav. */
export function outdoorColliders() {
  const boxes = [], post = (x, z, r, h = 3) => { const y = groundHeight(x, z); boxes.push({ x: [x - r, x + r], z: [z - r, z + r], y: [y - 1, y + h] }); };
  for (const h of HOUSES) { const q = houseRect(h), y = groundHeight(h.x, h.z); boxes.push({ ...q, y: [y - 2, y + h.floors * 3 + 2] }); }
  for (const t of TREES) post(t.x, t.z, 0.22 * t.s);
  for (const l of LAMPS) post(l.x, l.z, 0.1);
  for (const p of PAVILIONS) for (const sx of [-2.6, 2.6]) for (const sz of [-2.6, 2.6]) post(p.x + sx, p.z + sz, 0.16);
  for (const t of TORII) for (const s of [-2, 2]) post(t.x + s * Math.cos(t.yaw), t.z - s * Math.sin(t.yaw), 0.2);
  for (const b of BRIDGES) boxes.push(...b.rails);
  return { boxes, slabs: BRIDGES.flatMap(b => b.slabs) };
}

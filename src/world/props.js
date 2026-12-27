// Vị trí các công trình tạm (placeholder), cây, hoa, đèn, cầu. Sinh bằng số giả ngẫu nhiên có hạt giống cố định.
import { ROADS, PLAZAS, ZONES, MODULES, RESERVED, WATER, HILL, toWorldRect } from './layout.js';
import { groundHeight } from './terrain.js';

const rng = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const segDist = (x, z, [ax, az], [bx, bz]) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - dx * t, z - az - dz * t); };
export const roadGap = (x, z) => { let d = Infinity; for (const r of ROADS) for (let i = 1; i < r.points.length; i++) d = Math.min(d, segDist(x, z, r.points[i - 1], r.points[i]) - r.width / 2); return d; };
const inRect = (x, z, r, pad) => x > r.x[0] - pad && x < r.x[1] + pad && z > r.z[0] - pad && z < r.z[1] + pad;
export const moduleRects = MODULES.filter(m => m.footprint).map(m => toWorldRect(m, m.footprint.x, m.footprint.z));

/** Nhà tạm: khu thử chưa cần, giữ kiểu dữ liệu [zone, kind, x, z, rot, w, d, floors, tint] để thêm sau. */
export const HOUSES = [];
export const houseRect = h => { const flip = Math.abs(h.rot) === 90, w = flip ? h.d : h.w, d = flip ? h.w : h.d; return { x: [h.x - w / 2, h.x + w / 2], z: [h.z - d / 2, h.z + d / 2] }; };

export const PAVILIONS = [{ zone: 'viewpoint', x: HILL.x, z: HILL.z, name: 'Đình ngắm cảnh' }];
export const TORII = [{ zone: 'viewpoint', x: 13, z: -10.5, yaw: 0 }];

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
export const BRIDGES = [bridge('x', WATER.pond.x - 8, WATER.pond.x + 8, WATER.pond.z, 1, 0.45)];

/** Cây theo từng khu: mỗi khu một kiểu, không phải chỗ nào cũng hoa anh đào. */
const PLANTING = [
  ['school', 'ginkgo', 4], ['school', 'cedar', 3], ['viewpoint', 'pine', 4], ['viewpoint', 'cedar', 3],
  ['house', 'maple', 3], ['house', 'broad', 3], ['garden', 'sakura', 3], ['garden', 'willow', 2], ['lot', 'broad', 4],
];
function trees() {
  const r = rng(97), l = [], busy = (x, z) => roadGap(x, z) < 1.2 || moduleRects.some(q => inRect(x, z, q, 2)) || RESERVED.some(q => inRect(x, z, q, 1.2)) || PLAZAS.some(q => inRect(x, z, q, 1)) ||
    groundHeight(x, z) < -0.05 || PAVILIONS.some(p => Math.hypot(x - p.x, z - p.z) < 6) || BRIDGES.some(b => Math.abs(z - b.at) < 2.5 && x > b.from - 1 && x < b.to + 1) || Math.abs(x) > 28 || Math.abs(z) > 28;
  for (const [id, kind, n] of PLANTING) {
    const Z = ZONES.find(z => z.id === id);
    for (let k = 0, tries = 0; k < n && tries < n * 80; tries++) {
      const x = Z.x[0] + r() * (Z.x[1] - Z.x[0]), z = Z.z[0] + r() * (Z.z[1] - Z.z[0]);
      if (busy(x, z) || l.some(t => Math.abs(t.x - x) < 2.6 && Math.abs(t.z - z) < 2.6)) continue;
      l.push({ zone: id, kind, x, z, s: 0.7 + r() * 0.3 }); k++;
    }
  }
  return l;
}
export const TREES = trees();
/** Khối tán cây, để camera không chui vào lá. */
export const CROWNS = TREES.map(t => ({ x: t.x, z: t.z, y: 3.4 * t.s, r: 2 * t.s }));

/** Bốn luống hoa bốn mùa cạnh bãi đất. */
const bed = (name, x, colors) => ({ name, x: [x, x + 3.4], z: [-3, 2], colors });
export const SEASONS = [
  bed('Xuân', 9, ['#f6b6c8', '#fbe3ea', '#e98aa8']), bed('Hạ', 13, ['#f6c431', '#f59e2a', '#fdf0a0']),
  bed('Thu', 17, ['#c8452c', '#e07b2a', '#9c3a5a']), bed('Đông', 21, ['#f4f7ff', '#a9c3ee', '#d7dcf5']),
];
export const LAMPS = ROADS.filter(r => ['main', 'spine', 'east'].includes(r.id)).flatMap(r => {
  const out = []; for (let i = 1; i < r.points.length; i++) { const [a, b] = [r.points[i - 1], r.points[i]], len = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / len, nz = (b[0] - a[0]) / len;
    for (let s = 5; s < len; s += 12) { const x = a[0] + (b[0] - a[0]) * s / len + nx * (r.width / 2 + 0.45), z = a[1] + (b[1] - a[1]) * s / len + nz * (r.width / 2 + 0.45); if (roadGap(x, z) > 0.2 && !moduleRects.some(q => inRect(x, z, q, 1)) && !out.some(o => Math.hypot(o.x - x, o.z - z) < 6)) out.push({ x, z }); } }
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

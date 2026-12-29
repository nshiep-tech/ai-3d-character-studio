// Vị trí công trình, cây, đèn, cầu, tường rào của chín khu. Thuần dữ liệu, số giả ngẫu nhiên có hạt giống cố định.
import { DETAILS, GIRTH } from './detailplan.js';
import { ROADS, PLAZAS, ZONES, MODULES, RESERVED, WATER, HILL, HEADLAND, LIGHTHOUSE, LEVEL, shoreline, toWorldRect, TRACK, SCHOOL_COURT, STATION, AXIS, SEA_HOUSE, PASS, LOOKOUT, DAISY, PADDY, BUND, FALLS, TUNNEL, LIFTS, DECKS, KENH, kenhGap, brookBridge, CANAL, DOCKS, GUTTERS } from './layout.js';
import { groundHeight, waterLevel, slope as slopeAt } from './terrain.js';

const rng = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const segDist = (x, z, [ax, az], [bx, bz]) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - dx * t, z - az - dz * t); };
const far = (x, z, b) => Math.hypot(Math.max(b[0] - x, 0, x - b[1]), Math.max(b[2] - z, 0, z - b[3])), HULL = ROADS.map(r => { const X = r.points.map(p => p[0]), Z = r.points.map(p => p[1]), w = r.width / 2; return [Math.min(...X) - w, Math.max(...X) + w, Math.min(...Z) - w, Math.max(...Z) + w]; });
export const roadGap = (x, z) => { let d = Infinity; for (const [k, r] of ROADS.entries()) if (far(x, z, HULL[k]) < d) for (let i = 1; i < r.points.length; i++) d = Math.min(d, segDist(x, z, r.points[i - 1], r.points[i]) - r.width / 2); return d; };
/** Mặt đường vẽ cao hơn mặt đất vài phân: nâng nhân vật lên đúng bằng ấy để giày không lún. */
export const paveLift = (x, z) => { let y = 0; for (const [k, r] of ROADS.entries()) { if (far(x, z, HULL[k]) > 0) continue; const h = r.kind === 'asphalt' ? 0.065 : 0.045; if (h > y) for (let i = 1; i < r.points.length; i++) if (segDist(x, z, r.points[i - 1], r.points[i]) < r.width / 2) { y = h; if (r.kind === 'stone') y += 0.085 * Math.max(0, Math.min(1, (slopeAt(x, z) - 0.12) / 0.14)); break; } } if (!y && PLAZAS.some(p => x > p.x[0] && x < p.x[1] && z > p.z[0] && z < p.z[1])) y = 0.025; if (!y && x > -42.8 && x < 34.6 && z > 16 && z < 24) y = 0.035; return y; };
export const inRect = (x, z, r, pad = 0) => x > r.x[0] - pad && x < r.x[1] + pad && z > r.z[0] - pad && z < r.z[1] + pad;
export const moduleRects = MODULES.filter(m => m.footprint).map(m => toWorldRect(m, m.footprint.x, m.footprint.z));

/** Nhà và cửa hàng. rot 0 = mặt tiền nhìn +Z, 90 = nhìn +X; w dọc mặt tiền, d chiều sâu. */
function houses() {
  const l = [], r = rng(11), add = (zone, kind, x, z, rot, w, d, floors = 2) => l.push({ zone, kind, x, z, rot, w, d, floors, tint: l.length % 5, v: r() });
  for (const z of [-12, -23, -45, -56]) { add('residential', 'house', -55.5, z, 90, 8.4, 7.6); add('residential', 'house', -36.5, z, -90, 8.4, 7.6); }
  add('residential', 'house', -65.5, -26.5, 0, 8, 7.4); add('residential', 'house', -65.5, -41.5, 180, 8, 7.4); add('residential', 'house', -27.8, -26.5, 0, 6.8, 7.4, 1); add('residential', 'house', -27.8, -41.5, 180, 6.8, 7.4);
  for (const x of [-38, -29.4, -20.8, -12.2, -3.6, 5, 23, 31.6]) { add('shopping', 'shop', x, 12.6, 0, 8, 6.8); add('shopping', 'shop', x, 27.4, 180, 8, 6.8); }
  for (const x of [-38, -29, -20, -11, -2, 6.6, 22, 30.8]) add('seaside', 'house', x, 45, 0, 7, 5.6, x % 4 === -1 || x === 30.8 ? 1 : 2);
  for (const x of [61, 72.4, 80.6, 88.8, 97]) add('seaside', 'house', x, 45, 0, 7, 5.6, 1 + (x > 70 && x !== 88.8));
  return l;
}
export const HOUSES = houses();
export const houseRect = h => { const flip = Math.abs(h.rot) === 90, w = flip ? h.d : h.w, d = flip ? h.w : h.d; return { x: [h.x - w / 2, h.x + w / 2], z: [h.z - d / 2, h.z + d / 2] }; };
/** Công trình lớn: [id, khu, x, z, cao độ đáy, chiều cao]. */
export const BUILDINGS = [
  { id: 'main-house', zone: 'house', x: [-95, -79.3], z: [-25, -15.6], y: 0, h: 6 }, { id: 'sea-house', zone: 'seaside', ...SEA_HOUSE.wing, y: SEA_HOUSE.floor, h: 6 },
  // dãy trường ba tầng: lớp học (module) nằm trong tầng một của nửa đông
  { id: 'school-block', zone: 'school', x: [-3, 18.2], z: [-65, -55], y: 0, h: 11.4 }, { id: 'school-east', zone: 'school', x: [28.95, 31], z: [-65, -55], y: 0, h: 11.4 }, { id: 'school-upper', zone: 'school', x: [18.2, 28.95], z: [-65, -55], y: 3.6, h: 7.8 },
  { id: 'fish-market', zone: 'seaside', x: [84, 98], z: [61.8, 66.8], y: -3, h: 4 },
];

/** Tường rào, bờ giậu: đoạn thẳng [x0, z0, x1, z1], h chiều cao. */
const wall = (kind, h, x0, z0, x1, z1) => ({ kind, h, a: [x0, z0], b: [x1, z1] });
export const WALLS = [
  wall('block', 1.3, -99, -4.6, -82.2, -4.6), wall('block', 1.3, -79.4, -4.6, -74, -4.6), wall('block', 1.3, -99, -30, -99, -4.6), wall('block', 1.3, -74, -30, -74, -4.6),
  ...[[-18, -6], [-29.5, -17.5], [-51, -39.5], [-62, -50]].flatMap(([a, b]) => [[-49.2, 1], [-42.8, -1]].flatMap(([x]) => [wall('block', 1.25, x, a + 0.4, x, (a + b) / 2 - 1), wall('block', 1.25, x, (a + b) / 2 + 1, x, b - 0.4)])),
  wall('school', 1.5, -22, -5, 11, -5), wall('school', 1.5, 17, -5, 35.3, -5), wall('school', 1.5, -22, -50, -22, -5), wall('school', 1.5, 35.3, -50, 35.3, -5),
  wall('rail', 1, -60, 61.6, -49, 61.6), wall('rail', 1, -43, 61.6, 11.6, 61.6), wall('rail', 1, 16.4, 61.6, 18.2, 61.6),
  wall('rail', 1, 39.2, -58, 39.2, -15), wall('rail', 1, 39.2, -13, 39.2, -4), wall('rail', 1, 39.2, 4, 39.2, 34), wall('rail', 1, 53, -38, 53, -12.4), wall('rail', 1, 53, 4, 53, 34),
  // rào hộ lan trắng: mép đường biển phía đường tàu, sau mương nước
  wall('guard', 0.72, -42.6, 56.35, 10.6, 56.35), wall('guard', 0.72, 23, 56.35, 36.4, 56.35), wall('guard', 0.72, 57, 56.35, 63.4, 56.35), wall('guard', 0.72, 68.6, 56.35, 101, 56.35),
  wall('guard', 0.62, -41.4, 5.5, -28.4, 5.5), wall('guard', 0.62, -23.6, 5.5, 8.4, 5.5), wall('guard', 0.62, 19.6, 5.5, 33.6, 5.5),
  wall('wood', 1, -96, 88, -80, 91), wall('wood', 1, -103, 80, -96, 88), wall('wood', 1, -80, 91, -72, 85),
];

export const PAVILIONS = [{ zone: 'park', x: -97, z: 21.5, name: 'Đình bên hồ' }];
/** Hầm cổng torii dọc hai đoạn đầu đường mòn lên đồi. */
export const TORII = [[[72, 0], [72, -12], 0.262, 0.262, 0], [[72, -12], [64, -24], 0.03, 0.9, 12]].flatMap(([a, b, t0, t1, n]) => Array.from({ length: n }, (_, i) => { const t = t0 + (t1 - t0) * i / Math.max(1, n - 1); return { zone: 'forest', x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, yaw: Math.atan2(a[0] - b[0], a[1] - b[1]), half: i || a[1] ? 1.5 : 2 }; }));
/** Chùa năm tầng trên sườn đồi, đứng cạnh núi Phú Sĩ khi nhìn từ đỉnh. */
export const PAGODA = { x: 75.6, z: -19.5, half: 3.5, h: 15 };
/** Dây cờ cá chép qua sông (z), giàn tử đằng, thuyền gỗ trên bãi: [x, z, góc]. */
export const CARPS = [-9, -14.5], PERGOLA = { x: [86.4, 98.4], z: 21, half: 1.55, h: 2.75 }, ROWBOAT = [-4.5, 71.5, 28];
export const TOWER = { x: HILL.x, z: HILL.z, half: 1.6, h: 9 };
export const GAZEBO = { x: 78, z: 31, r: 2.7 }, FOUNTAIN = { x: 78, z: 21, r: 2.1 };
export const DOOR = { x: -57, z: 70 };

/** Cầu: sàn (bậc không quá 0,18 m) và lan can. rise > 0 là cầu vòng. */
function bridge(id, axis, from, to, at, half, base, rise) {
  const slabs = [], n = rise ? Math.ceil((to - from) / (to - from < 12 ? 0.45 : 0.7)) : 1, rails = [], len = to - from;
  for (let i = 0; i < n; i++) { const a = from + len * i / n, b = from + len * (i + 1) / n, y = base + 0.04 + rise * Math.sin(Math.PI * (i + 0.5) / n); slabs.push(axis === 'z' ? { x: [at - half, at + half], z: [a, b], y } : { x: [a, b], z: [at - half, at + half], y }); }
  for (const s of [-1, 1]) { const c = at + s * (half + 0.1), y = [base - 3, base + rise + 1.1]; rails.push(axis === 'z' ? { x: [c - 0.1, c + 0.1], z: [from + 1, to - 1], y } : { x: [from + 1, to - 1], z: [c - 0.1, c + 0.1], y }); }
  return { id, axis, from, to, at, half, base, rise, slabs, rails };
}
export const BRIDGES = [
  bridge('park-bridge', 'z', 13, 30, -72, 1.1, 0, 1.1), bridge('river-bridge', 'x', 37, 55, 0, 3.4, 0, 0.9), bridge('coast-bridge', 'x', 37, 55, 53.5, 2.9, LEVEL.terrace, 0),
  // chỉ hai cầu gỗ cong bắc qua kênh thuyền: lối lên đồi và đường ra ruộng
  bridge('kenh-doi', 'z', -12.1, -2.95, 72, 1.15, 0, 0.9), bridge('kenh-ruong', 'z', -12.1, -2.95, 108, 1.5, 0, 0.9),
];
for (const b of BRIDGES) if (/kenh/.test(b.id)) for (const z of [[b.to - 0.2, b.to + 0.9], [b.from - 0.9, b.from + 0.2]]) b.slabs.push({ x: [b.at - b.half, b.at + b.half], z, y: 0.04 }); // tấm dẫn hai đầu, vì bờ kênh thấp hơn mặt cầu
/** Cầu tàu của bến cá, sàn -3,1 m. */
export const PIERS = [62, 76, 90].map(x => ({ x: [x, x + 2.6], z: [71, 90], y: LEVEL.terrace - 0.1 }));

/** Cây theo khu; anh đào làm điểm nhấn, còn lại là cây xanh, ven biển là thông và cọ. */
const FIXED = [
  ...[[-97, -9], [-76.4, -9.5]].map(p => ['house', 'sakura', ...p]), ['house', 'broad', -97.5, -20], ['house', 'broad', -76.5, -26],
  ...[-9, -16, -24.5, -32].flatMap(z => [['school', 'sakura', 9.9, z, 0.95], ['school', 'sakura', 18, z, 0.95]]), ...[-18, -11, -4].map(x => ['school', 'sakura', x, -7, 0.8]), ['school', 'broad', 24, -45, 1.1], ['school', 'broad', 31, -46, 1], ['school', 'broad', 28, -34, 1], ['school', 'sakura', 32.5, -38, 1], ['school', 'broad', 24, -33, 0.9], ['school', 'broad', 4, -47.4, 0.9], ['school', 'broad', 33.4, -56, 1],
  ...[-50, -40, -30, -20, -12, 9, 16, 27].map(z => ['riverside', 'sakura', 57.4, z, 1]), ...[-52, -42, -32, -22, -12].map(z => ['riverside', 'sakura', 40.4, z, 0.85]),
  ['park', 'sakura', -56, 8], ['park', 'sakura', -96, 8.5], ['park', 'sakura', -88, 31, 0.9], ['park', 'sakura', -56.5, 30], ['park', 'willow', -87.6, 14, 1.15], ['park', 'sakura', -84, 11.8, 1.25], ['park', 'willow', -65.5, 28.6, 1], ['residential', 'sakura', -49.9, -38.6, 0.8], ['residential', 'maple', -41.8, -29.8, 0.75], ['residential', 'sakura', -42, -7.6, 0.75],
  ...[[68, 12], [88, 12], [67, 30], [90, 30]].map(p => ['flower', 'sakura', ...p]), ['sky', 'sakura', 151.2, 30.6, 1.05], ...[[80.6, -22.5, 0.7], [70.4, -21, 0.85], [79.6, -15.4, 0.8], [72.4, -14.6, 0.75]].map(p => ['forest', 'sakura', ...p]),
  ...[-55, -41, -33, -21, -15, -7, 2, 8].map((x, i) => ['seaside', i % 3 === 1 ? 'palm' : 'shorepine', x, 60.4 + 6 * (i % 2), 0.9]),
];
// cây lớn dọc phố chính, anh đào chỉ dành cho trục cảnh quan, bờ sông và lối ngắm biển
for (const x of [-36, -28, -20, -12, -4, 4, 24, 32]) FIXED.push(['shopping', 'broad', x, 5.8, 0.8]);
for (const x of [-37, -26, -15, -4, 6, 22, 32]) FIXED.push(['shopping', 'sakura', x, 35, 0.85]); for (const s of [-4.2, 4.2]) FIXED.push(['shopping', 'sakura', AXIS + s * 1.14, 6.2, 0.85]);
for (const z of [8, 18, 28, 38]) FIXED.push(['flower', 'sakura', 100.4, z, 0.9]);
const PLANTING = [['house', 'broad', 5], ['residential', 'broad', 12], ['residential', 'sakura', 2], ['park', 'broad', 20], ['park', 'maple', 3], ['forest', 'broad', 105], ['forest', 'cedar', 62], ['forest', 'maple', 4], ['flower', 'broad', 12], ['riverside', 'broad', 8], ['headland', 'shorepine', 10], ['sky', 'broad', 84], ['sky', 'shorepine', 26], ['sky', 'cedar', 34], ['sky', 'maple', 12], ['wild', 'cedar', 34], ['wild', 'broad', 26]];
const SHRINE_AT = [76, -53.8]; // dùng trước khi SHRINE khai báo
const HEAD = { id: 'headland', x: [-104, -68], z: [46, 88] };
const open = (x, z) => inRect(x, z, DAISY.field) || inRect(x, z, PADDY, 2.5) || Math.abs(z - FALLS.z) < 4.2 && x > 50 && x < 74;
/** Phía ngoài đường đèo và trước đài ngắm cảnh để trống cây, nhìn thẳng ra biển. */
const onView = (x, z) => z > 30 && z < 41 && x > 144 && x < 170 || PASS.some(([a, b], i) => i > 16 && i < 46 && Math.abs(x - a) < 5 && z > b && z < b + 9);
/** Lan can bên vực, cọc gương cầu ở hai khúc cua, anh đào dọc đường. side 1 là bên phải khi đi lên. */
const off = (i, o) => { const [x, z] = PASS[i], a = PASS[Math.max(0, i - 1)], b = PASS[Math.min(PASS.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [x - (b[1] - a[1]) / l * o, z + (b[0] - a[0]) / l * o]; };
export const PASS_RAIL = PASS.map((_, i) => off(i, 2.95)).slice(8, -2), PASS_MIRRORS = [36, 56].map(i => off(i, 3.4)), PASS_CHERRY = PASS.map((_, i) => i).filter(i => i > 6 && i % 5 === 0 && i < PASS.length - 4).map(i => off(i, -4.1));
const SKY = [{ id: 'sky', x: [109, 179], z: [-8, 78] }, { id: 'wild', x: [109, 179], z: [-73, -8] }];
function trees() {
  const r = rng(97), l = [...FIXED, ...PASS_CHERRY.map(p => ['sky', 'sakura', ...p, 0.85])].map(([zone, kind, x, z, s = 1]) => ({ zone, kind, x, z, s }));
  const busy = (x, z) => open(x, z) || roadGap(x, z) < 1.3 || x > 108 && (roadGap(x, z) < 2 || slopeAt(x, z) > 0.95 || Math.hypot(x - LOOKOUT.x, z - LOOKOUT.z) < 9.5 || onView(x, z)) || moduleRects.some(q => inRect(x, z, q, 2.4)) || BUILDINGS.some(q => inRect(x, z, q, 2.6)) || HOUSES.some(h => inRect(x, z, houseRect(h), 1.6)) || RESERVED.some(q => inRect(x, z, q, 1.4)) || Math.hypot(x - SHRINE_AT[0], z - SHRINE_AT[1]) < 7.5 || (Math.abs(x - AXIS) < 8 && z > 0) || (Math.abs(x - 78) < 7.5 && z > 0 && z < 18) || Math.hypot(x - DOOR.x, z - DOOR.z) < 3 || PLAZAS.some(q => inRect(x, z, q, 1)) ||
    groundHeight(x, z) < waterLevel(x, z) + 0.7 || PAVILIONS.some(p => Math.hypot(x - p.x, z - p.z) < 5.5) || Math.hypot(x - TOWER.x, z - TOWER.z) < 6 || Math.hypot(x - PAGODA.x, z - PAGODA.z) < 7 || segDist(x, z, [85, -33], [75, -18]) < 6 || (Math.abs(x - 86) < 6.5 && z > -36 && z < -13) || Math.hypot(x - GAZEBO.x, z - GAZEBO.z) < 13 && z < 38 || Math.hypot(x - LIGHTHOUSE.x, z - LIGHTHOUSE.z) < 11 || Math.abs(z - 59) < 2.6 || BRIDGES.some(b => Math.abs((b.axis === 'z' ? x : z) - b.at) < b.half + 2 && (b.axis === 'z' ? z : x) > b.from - 2 && (b.axis === 'z' ? z : x) < b.to + 2);
  for (const [id, kind, n] of PLANTING) {
    const Z = id === 'headland' ? HEAD : SKY.find(z => z.id === id) ?? ZONES.find(z => z.id === id), gap = id === 'forest' ? 2.7 : 3.6;
    for (let k = 0, tries = 0; k < n && tries < n * 60; tries++) {
      const x = Z.x[0] + 1 + r() * (Z.x[1] - Z.x[0] - 2), z = Z.z[0] + 1 + r() * (Z.z[1] - Z.z[0] - 2);
      if (busy(x, z) || l.some(t => Math.abs(t.x - x) < gap && Math.abs(t.z - z) < gap)) continue;
      l.push({ zone: id === 'headland' ? 'seaside' : id, kind, x, z, s: 0.8 + r() * 0.45 }); k++;
    }
  }
  return l.filter(t => !open(t.x, t.z)).concat([['wild', 'broad', 112.6, -20.5, 1.5], ['sky', 'broad', 123.4, 36.6, 1.45], ['wild', 'broad', 146.5, -72.4, 1.4], ['wild', 'maple', 113.4, -33, 1.1], ['sky', 'sakura', 121.6, 26, 1.15]].map(([zone, kind, x, z, s]) => ({ zone, kind, x, z, s }))).filter(t => roadGap(t.x, t.z) > 0.55 && !moduleRects.some(q => inRect(t.x, t.z, q, 0.5)) && !HOUSES.some(h => inRect(t.x, t.z, houseRect(h), 0.5)));
}
export const TREES = trees().filter(t => !(Math.abs(t.z - TUNNEL.z) < 5 && (t.x > 53 && t.x < 61 || t.x > 104 && t.x < 116)) && !(t.x > 161 && t.z > 14 && t.z < 28) && !(t.x > 168 && t.z > -48 && t.z < 0) && !(Math.abs(t.z - CANAL.z) < 1.5 && t.x > 122) && kenhGap(t.x, t.z) > 4.9 && segDist(t.x, t.z, [141, -17.6], [160, -18]) > 1.6 && segDist(t.x, t.z, [160, -18], [165, -17.4]) > 1.6 && segDist(t.x, t.z, [166, -46], [175, -46]) > 1.7 && segDist(t.x, t.z, [175, -46], [178.6, -44.4]) > 1.7 && segDist(t.x, t.z, [178.6, -44.4], [178.8, -39.5]) > 1.7 && !(Math.abs(t.x - 45) < 11 && t.z < -64) && !DECKS.some(d => inRect(t.x, t.z, d, 2.6)) && !LIFTS.some(l => l.pts.some(([x, , z]) => Math.hypot(t.x - x, t.z - z) < 4)) && !DOCKS.some(d => inRect(t.x, t.z, d.slab, 1.6)) && !(t.x > 150 && t.x < 173 && t.z > -8 && t.z < 20 && slopeAt(t.x, t.z) < 0.4));
// lối mới (hầm, ga cáp treo) thêm sau khi trồng cây để cây khu cũ giữ nguyên chỗ
for (const r of [{ id: 'tunnel-west', width: 2.4, kind: 'trail', points: [[53.6, -32], [56.7, -32]] }, { id: 'tunnel-east', width: 2, kind: 'trail', points: [[108.1, -32], [111.4, -32.2], [113.2, -33.6], [114.4, -36.2], [115.1, -40], [115.4, -43.4], [116, -46]] }, { id: 'cable-path', width: 1.8, kind: 'trail', points: [[166, -46], [175, -46], [178.6, -44.4], [178.8, -39.5]] }, { id: 'dock-path', width: 1.6, kind: 'trail', points: [[141, -17.6], [160, -18], [165, -17.4]] }]) { ROADS.push(r); const X = r.points.map(p => p[0]), Z = r.points.map(p => p[1]), w = r.width / 2; HULL.push([Math.min(...X) - w, Math.max(...X) + w, Math.min(...Z) - w, Math.max(...Z) + w]); }
/** Khối tán cây, để camera không chui vào lá. */
export const CROWNS = TREES.map(t => ({ x: t.x, z: t.z, y: groundHeight(t.x, t.z) + 3.5 * t.s, r: 1.9 * t.s }));

/** Luống hoa bốn mùa quanh đài phun nước. */
const bed = (name, x, z, colors) => ({ name, x, z, colors });
export const SEASONS = [
  bed('Xuân', [59, 72.5], [7, 18.5], ['#ff9cc0', '#ffd0e0', '#fff4f7']), bed('Hạ', [84, 99], [7, 18.5], ['#ffd23f', '#ff9f43', '#fff3b0']),
  bed('Thu', [84, 99], [23.5, 33], ['#ff6b4a', '#ffb03a', '#e8517a']), bed('Đông', [59, 72.5], [23.5, 33], ['#ffffff', '#b9c9ff', '#cbb4f5']),
];
const along = (id, start, step, side = 1) => { const q = ROADS.find(r => r.id === id), out = []; for (let i = 1; i < q.points.length; i++) { const [a, b] = [q.points[i - 1], q.points[i]], len = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / len * side, nz = (b[0] - a[0]) / len * side; for (let s = start; s < len; s += step) out.push({ x: a[0] + (b[0] - a[0]) * s / len + nx * (q.width / 2 + 0.5), z: a[1] + (b[1] - a[1]) * s / len + nz * (q.width / 2 + 0.5) }); } return out; };
const clear = (x, z) => roadGap(x, z) > 0.2 && groundHeight(x, z) > waterLevel(x, z) + 0.3 && !moduleRects.some(q => inRect(x, z, q, 0.6)) && !HOUSES.some(h => inRect(x, z, houseRect(h), 0.3));
/** Quầy hàng trên vỉa hè: tâm quầy, hướng nhìn ra đường. */
export const STALLS = [['bread', -20.8, 0], ['greens', -12.2, 0], ['flowers', 5, 0], ['fish', -29.4, 180], ['tea', -12.2, 180], ['food', 5, 180]].map(([id, x, rot]) => ({ id, x, z: rot ? 22.75 : 17.25, rot }));
export const NET = { x: 9.1, z: [67.4, 72.8] }, ICECREAM = [-5.4, 66.5], EASEL = [75.25, 25.5, 148.7], FIRE = [-17, 72.6], CHESS = [-85.9, 11.95], CASTLE = [-10.7, 75.4];
/** Đồ đường phố. Xe đỗ: [x, z, rot, màu]; máy bán nước, hòm thư: [x, z, rot]. */
export const CARS = [[-61.6, -37.2, 90, '#f4f1ea'], [-31.2, -37.4, 90, '#8fc6d8'], [-41.6, -17.5, 0, '#f2c14e'], [-50.4, -50.6, 0, '#e98a7a'], [70, 65.4, 0, '#7fb3a0'], [-26, 4.1, 90, '#a9dbe6'], [90, 4.1, 90, '#f3a7a0'], [119, -19.6, 90, '#f6f4ee'], [62, 4.1, 90, '#8fc6d8']].filter(([x, z]) => roadGap(x, z) > -0.3);
export const VENDING = [[-49.8, -29.8, 90], [-42.4, 17, 0], [10.2, 24.6, 180], [-33.4, 50.4, 0], [59, 60.8, 0]];
export const MAILBOX = [[-42.6, -31.4], [17.6, 24.6]];
/** Đèn đá: công viên và lối lên đồi. */
export const STONE_LANTERNS = [[-93.6, 18], [-93.6, 25], [-74.4, 11.6], [-69.6, 11.6], [-74.4, 31.6], [-69.6, 31.6], [-61.6, 21], [68.9, -9.6], [73, -9.8], [66, -17], [69.2, -18.6], [61.2, -27], [64.4, -29], [58.4, -39], [62.2, -45], [66.4, -52]].filter(([x, z]) => roadGap(x, z) > 0.1);
/** Mép rào sân trước của dãy nhà nhìn ra biển; hiên và vườn nằm giữa nhà và rào. */
export const YARD = 50.25;
/** Tượng đá trắng hai bên trục vào trường: [loại, x, z, hướng nhìn]. */
export const STATUES = [['tri_thuc', -1, -12.4], ['anh_sang', 1, -12.4], ['kham_pha', -1, -20.2], ['nghe_thuat', 1, -20.2], ['nghe_thuat', -1, -28.2], ['kham_pha', 1, -28.2], ['anh_sang', -1, -36], ['tri_thuc', 1, -36]].map(([kind, s, z]) => ({ kind, x: AXIS + s * 3.3, z, rot: -s * 62 }));
export const SHRINE = { x: 76, z: -53.8, yaw: 180 };
export const LAMPS = [...along('main-road', 8, 20), ...along('shopping-street', 6, 13, -1), ...along('promenade', 5, 15), ...along('riverside-west', 6, 18, -1), ...along('school-axis', 13, 16, 1), ...along('school-front', 6, 13, -1), ...along('coast-road-east', 6, 16), ...along('park-loop', 7, 15, -1), ...along('garden-ring', 3, 9, -1), ...along('lighthouse-path', 5, 11)].filter(l => clear(l.x, l.z));
/** Cột điện: các tuyến có dây nối. */
export const POLE_LINES = [along('res-street', 4, 14, -1), along('sea-street', 6, 14, -1), along('shopping-street', 3, 17, 1), along('coast-road', 6, 17, -1), along('main-road', 14, 22, -1), along('farm-lane', 5, 13).filter(p => p.x > 139 && p.z < -20).map(p => ({ ...p, x: p.x > 141 ? 144 : 138 }))].map(l => l.filter(p => clear(p.x, p.z)));

/** Lan can hiên nhà bên biển, hở ở bậc xuống bãi cát. */
export const SEA_RAILS = [[[-37.3, -25.2], [75.4, 75.4]], [[-25.2, -25.2], [71.6, 75.4]], [[-25.2, -25.2], [65.6, 70.2]], [[-37.3, -37.3], [73.3, 75.4]]];

/** Ghế dài ngồi được: [khu, x, z, hướng nhìn (độ), tự có hình riêng, cao độ sàn]. */
export const BENCHES = [
  ...[[-80, 8.4, 0], [-86, 8.4, 0], [-63.2, 34.8, 180], [-82, 34.8, 180]].map(b => ['park', ...b]), ...[-52, -36, -18, -8, 8].map(x => ['seaside', x, 62.3, 0]), ...[-31, -10, 0, 9.6, 18.4, 27].map(x => ['shopping', x, 34.4, 0]), ...[-46, -26, -14, 12, 28].map(z => ['riverside', 36, z, 90]),
  ...[-14, -20.5, -28.5, -36].map(z => ['school', 7.9, z, -90, true]), ['seaside', -35.2, 73.75, 0, true, SEA_HOUSE.floor], ...[23.8, 29.2].map(x => ['seaside', x, 61.6, 180, true, STATION.y]), ...[[153.6, 34.1, 0], [157, 34.9, 0], [160.6, 34, 0]].map(b => ['sky', ...b]),
];

/** Đài ngắm cảnh: lan can vòng cung phía biển, quán trà nhỏ, ống nhòm. */
export const LOOK_RAIL = Array.from({ length: 41 }, (_, i) => { const a = -1.75 + i / 40 * 3.5; return [LOOKOUT.x + Math.sin(a) * 6.7, LOOKOUT.z + Math.cos(a) * 6.7]; }), TEAHOUSE = [161.2, 31.4, -80], SCOPE = [155.2, 34.6];
/** Quán nhỏ sơn xanh bên bãi biển (mặt tiền nhìn về phía tây), tường hồng leo trong vườn hoa. */
export const CAFE = { x: 29.2, z: 68, w: 5.4, d: 4.4 }, ROSES = { x: [56.6, 70.4], z: 19.25, h: 2 };
/** Nhà nông bên ruộng: [x, z, góc]. */
export const FARMS = [[122, -65.5, 60], [160.5, -27, -70]], CROSSING = { x: -46, z: 59 };
/** Toàn bộ vật cản ngoài trời và sàn cầu cho WorldNav. */
export function outdoorColliders() {
  const boxes = [], post = (x, z, r, h = 3) => { const y = groundHeight(x, z); boxes.push({ x: [x - r, x + r], z: [z - r, z + r], y: [y - 1, y + h] }); };
  for (const h of HOUSES) { const q = houseRect(h), y = groundHeight(h.x, h.z); if (h.zone === 'seaside') q.z[1] = YARD; boxes.push({ ...q, y: [y - 2, y + h.floors * 2.9 + 1.8] }); }
  for (const b of BUILDINGS) boxes.push({ x: b.x, z: b.z, y: [b.y - (b.y > 0 ? 0 : 1), b.y + b.h] });
  boxes.push({ x: [10.8, 17.2], z: [-55, -53.7], y: [-1, 18] }, { x: [-93, -79.4], z: [-25, -17.4], y: [3.1, 7] });
  for (const w of WALLS) { const n = Math.max(1, Math.ceil(Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]) / 1.5)), diag = w.a[0] !== w.b[0] && w.a[1] !== w.b[1]; for (let i = 0; i < (diag ? n : 1); i++) { const f = t => [w.a[0] + (w.b[0] - w.a[0]) * t, w.a[1] + (w.b[1] - w.a[1]) * t], p = f(diag ? i / n : 0), q = f(diag ? (i + 1) / n : 1), y = groundHeight((p[0] + q[0]) / 2, (p[1] + q[1]) / 2); boxes.push({ x: [Math.min(p[0], q[0]) - 0.1, Math.max(p[0], q[0]) + 0.1], z: [Math.min(p[1], q[1]) - 0.1, Math.max(p[1], q[1]) + 0.1], y: [y - 1, y + w.h] }); } }
  for (const t of TREES) post(t.x, t.z, 0.22 * t.s);
  for (const l of [...LAMPS, ...POLE_LINES.flat()]) post(l.x, l.z, 0.12);
  for (const [k, x, z] of Object.values(DETAILS).flat()) if (GIRTH[k]) { if (k === 'shed') boxes.push({ x: [x - 4.1, x + 4.1], z: [z - 0.95, z + 0.95], y: [-1, 2.4] }); else post(x, z, GIRTH[k], 1.6); }
  for (const p of PAVILIONS) for (const sx of [-2.4, 2.4]) for (const sz of [-2.4, 2.4]) post(p.x + sx, p.z + sz, 0.16);
  for (const t of TORII) for (const s of [-2, 2]) post(t.x + s / 2 * t.half * Math.cos(t.yaw), t.z - s / 2 * t.half * Math.sin(t.yaw), 0.17);
  post(PAGODA.x, PAGODA.z, PAGODA.half, PAGODA.h); post(ROWBOAT[0], ROWBOAT[1], 1, 1); { const P = PERGOLA, n = Math.round((P.x[1] - P.x[0]) / 2.6); for (let i = 0; i <= n; i++) for (const s of [-1, 1]) post(P.x[0] + (P.x[1] - P.x[0]) * i / n, P.z + s * P.half, 0.1); } for (const z of CARPS) for (const s of [-1, 1]) post(WATER.river.center(z) + s * 8.4, z, 0.12);
  post(TOWER.x, TOWER.z, TOWER.half, 9); post(LIGHTHOUSE.x, LIGHTHOUSE.z, 2, LIGHTHOUSE.tower); boxes.push({ x: [-98.5, -92.6], z: [71, 75], y: [3, 9] });
  post(FOUNTAIN.x, FOUNTAIN.z, FOUNTAIN.r, 1); for (let i = 0; i < 6; i++) post(GAZEBO.x + Math.cos(i * Math.PI / 3) * GAZEBO.r, GAZEBO.z + Math.sin(i * Math.PI / 3) * GAZEBO.r, 0.14);
  for (const [x, z, a] of CARS) { const flip = Math.abs(a) === 90; boxes.push({ x: [x - (flip ? 1.65 : 0.75), x + (flip ? 1.65 : 0.75)], z: [z - (flip ? 0.75 : 1.65), z + (flip ? 0.75 : 1.65)], y: [groundHeight(x, z) - 1, groundHeight(x, z) + 1.5] }); }
  for (const [x, z] of [...VENDING, ...MAILBOX]) post(x, z, 0.42, 1.8); for (const [x, z] of STONE_LANTERNS) post(x, z, 0.26, 1.5); post(SHRINE.x, SHRINE.z, 1.3, 3);
  post(SCHOOL_COURT.x, SCHOOL_COURT.z, SCHOOL_COURT.bed, 0.7); for (const s of [-1, 1]) boxes.push({ x: [TRACK.x - 1.6, TRACK.x + 1.6], z: [TRACK.z + s * 14.2 - 0.3, TRACK.z + s * 14.2 + 0.3], y: [0, 1.3] });
  for (const x of [21, 26.5, 32]) post(x, 61.7, 0.1, 3);
  for (let i = 1; i < PASS_RAIL.length; i++) for (const t of [0, 0.34, 0.67]) post(PASS_RAIL[i - 1][0] + (PASS_RAIL[i][0] - PASS_RAIL[i - 1][0]) * t, PASS_RAIL[i - 1][1] + (PASS_RAIL[i][1] - PASS_RAIL[i - 1][1]) * t, 0.14, 0.9); for (const [x, z] of PASS_MIRRORS) post(x, z, 0.08); for (const [x, z] of LOOK_RAIL) post(x, z, 0.22, 1.05); post(TEAHOUSE[0], TEAHOUSE[1], 1.7, 3); post(SCOPE[0], SCOPE[1], 0.16, 1.4);
  { const S = SEA_HOUSE, y = [S.floor - 0.5, S.floor + 0.95]; boxes.push({ ...S.base, y: [-7, S.floor - 0.2] }); for (const [x, z] of SEA_RAILS) boxes.push({ x: [x[0] - 0.05, x[1] + 0.05], z: [z[0] - 0.05, z[1] + 0.05], y }); }
  boxes.push({ x: [CAFE.x - CAFE.d / 2, CAFE.x + CAFE.d / 2], z: [CAFE.z - CAFE.w / 2, CAFE.z + CAFE.w / 2], y: [-6, 1.5] }, { x: ROSES.x, z: [ROSES.z - 0.15, ROSES.z + 0.15], y: [-1, 2] });
  for (const [x, z] of FARMS) post(x, z, 3.4, 5); for (const s of [-1, 1]) boxes.push({ x: [brookBridge.x[s < 0 ? 0 : 1] - 0.06, brookBridge.x[s < 0 ? 0 : 1] + 0.06], z: [brookBridge.z[0] + 0.7, brookBridge.z[1] - 0.7], y: [1, 3.9] }); for (const s of [-1, 1]) post(FALLS.x + 0.6, FALLS.z + s * 2.6, 1.3, 6); post(FALLS.x + 1.6, FALLS.z, 1.4, 6);
  post(DOOR.x - 0.7, DOOR.z, 0.12, 2); post(DOOR.x + 0.7, DOOR.z, 0.12, 2);
  for (const s of STALLS) boxes.push({ x: [s.x - 0.85, s.x + 0.85], z: [s.z - 0.28, s.z + 0.28], y: [-1, 1] }); post(NET.x, NET.z[0], 0.05, 2.2); post(NET.x, NET.z[1], 0.05, 2.2); post(ICECREAM[0], ICECREAM[1], 0.45, 1.2); post(EASEL[0], EASEL[1], 0.15, 1.5); for (const x of [87.2, 92.8]) boxes.push({ x: [x - 0.9, x + 0.9], z: [68, 68.6], y: [-4, -2] });
  for (const b of BRIDGES) boxes.push(...b.rails);
  for (const [a, b] of [[57, 62], [64.6, 76], [78.6, 90], [92.6, 104]]) boxes.push({ x: [a, b], z: [72, 72.3], y: [-9, -2.4] }); // gờ mép bến, hở ở lối ra cầu tàu
  { const T = TUNNEL, [a, b] = T.x, h = T.half; for (const s of [-1, 1]) { const z = v => (s > 0 ? [T.z + h, T.z + v] : [T.z - v, T.z - h]); boxes.push({ x: [a + 1.6, b - 1.6], z: z(h + 0.5), y: [-2, T.high + 0.1] }, { x: [a - 0.6, a + 2], z: z(4.4), y: [-2, T.lid + 1.5] }, { x: [b - 2, b + 0.6], z: z(4.4), y: [-2, T.lid + 1.5] }); } boxes.push({ x: [a + 1.8, b - 1.8], z: [T.z - h, T.z + h], y: [T.high - 0.05, T.high + 0.2] }); for (const x of [a + 1.95, b - 1.95]) boxes.push({ x: [x - 0.12, x + 0.12], z: [T.z - 4.2, T.z + 4.2], y: [T.high, T.lid + 1.5] }); } // hầm: tường, vòm, lan can trên miệng
  for (const l of LIFTS) { l.pts.forEach(([x, , z]) => post(x, z, 1.9, 12)); for (const [g, side] of [[l.a, l.id !== 'dong'], [l.b, l.id !== 'doi']]) { const d = g.deck, y = [g.y - 0.5, g.y + 1.1], dx = g.dir[0]; // lan can hai bên và mép trước; lưng ga để trống
    if (dx) for (const z of d.z) boxes.push({ x: d.x, z: [z - 0.08, z + 0.08], y }); else for (const x of d.x) boxes.push({ x: [x - 0.08, x + 0.08], z: side ? d.z : [d.z[0], d.z[0] + 1.6], y }); } }
  for (const x of CANAL.x) boxes.push({ x: [x[0] - 0.1, x[1] + 0.1], z: [CANAL.z - 0.9, CANAL.z + 0.9], y: [-1, 0.42] });
  for (const s of STATUES) post(s.x, s.z, 0.5, 3);
  for (const g of GUTTERS) boxes.push({ x: [g.x[0] - 0.1, g.x[1] + 0.1], z: [g.z[0] - 0.1, g.z[1] + 0.1], y: [-1, 1.2] });
  return { boxes, slabs: [...PADDY.bunds.map(b => ({ x: b.x, z: b.z, y: BUND })), ...DECKS.map(d => ({ ...d })), { ...brookBridge }, ...DOCKS.flatMap(d => [d.slab]), ...BRIDGES.flatMap(b => b.slabs), ...PIERS, STATION, ...SEA_HOUSE.decks.map(d => ({ ...d, y: SEA_HOUSE.floor - 0.02 })), ...SEA_HOUSE.steps, ...SEA_HOUSE.beach] };
}
export { shoreline, HEADLAND };

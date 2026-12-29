// MASTER_WORLD_LAYOUT: một hệ tọa độ cho cả thế giới. Đơn vị mét, +Y lên, +X đông, +Z nam.
// Thuần dữ liệu (không phụ thuộc Three.js) để trình duyệt và kiểm thử cùng đọc.
import HALL from './campus/modules.json' with { type: 'json' };
import HALL_ITEMS from './campus/instances.json' with { type: 'json' };
import { ROOM as BEDROOM } from '../environment/BedroomPlan.js';

// Thế giới gọn 216 x 172 m, chín khu. Cao độ 0 là mặt phố; mực nước biển ở -5 m.
export const LEVEL = { town: 0, terrace: -3, sea: -5, headland: 5, hill: 16 };
const zone = (id, name, x, z, elevation) => ({ id, name, x, z, elevation });
export const ZONES = [
  zone('house', 'Nhà chính', [-104, -72], [-36, -4], '0 m'),
  zone('residential', 'Khu dân cư', [-70, -24], [-66, -4], '0 m'),
  zone('park', 'Công viên Nhật Bản', [-104, -50], [4, 40], '0 m, hồ sâu 1,5 m'),
  zone('shopping', 'Phố thương mại', [-48, 35], [4, 40], '0 m'),
  zone('forest', 'Đồi rừng', [57, 108], [-74, -4], 'đỉnh +16 m'),
  zone('school', 'Trường học', [-22, 35], [-70, -4], '0 m'),
  zone('riverside', 'Bờ sông', [35, 57], [-74, 43], '0 m, mặt nước -1,2 m'),
  zone('seaside', 'Ven biển và làng chài', [-108, 108], [43, 98], 'thềm -3 m, biển -5 m, mũi đất +5 m'),
  zone('flower', 'Vườn hoa bốn mùa', [57, 104], [4, 40], '0 m'),
];
/** Bốn tiểu khu của khu ven biển. */
export const SEASIDE = [
  zone('beach', 'Bãi cát', [-62, 36], [62, 98], 'dốc -3 m xuống -5 m'),
  zone('harbor', 'Bến cá', [57, 104], [57, 98], 'mặt bến -3 m'),
  zone('headland', 'Mũi hải đăng', [-108, -64], [46, 98], 'đỉnh +5 m'),
  zone('coast-street', 'Phố nhà ven biển', [-62, 36], [43, 62], '-3 m'),
];

/** kind: asphalt (có vạch), stone (lát đá), trail (đất), board (ván gỗ). */
const road = (id, kind, width, points) => ({ id, kind, width, points });
/** Trục cảnh quan: tháp đồng hồ, cổng trường, phố, lối ngắm biển, ga, bãi cát, cổng đỏ ngoài khơi đều nằm trên x = AXIS. */
export const AXIS = 14;
export const ROADS = [
  road('main-road', 'asphalt', 6, [[-104, 0], [39, 0]]), road('main-road-east', 'asphalt', 6, [[53, 0], [104, 0]]), road('east-road', 'asphalt', 5, [[104, 0], [104, 53.5]]),
  road('house-path', 'stone', 1.6, [[-80.83, -15.2], [-80.83, -3]]),
  road('res-street', 'asphalt', 5, [[-46, 0], [-46, -62]]), road('res-cross', 'asphalt', 4, [[-68, -34], [-25, -34]]),
  road('school-axis', 'stone', 5, [[14, -3], [14, -50]]), road('school-front', 'stone', 4, [[-20, -51.5], [32, -51.5]]),
  road('classroom-path', 'stone', 1.8, [[20.1, -54.6], [20.1, -51.5]]), road('lot-path', 'stone', 2, [[14, -20], [18.6, -20]]),
  road('sea-street', 'asphalt', 5, [[-46, 0], [-46, 53.5]]), road('shopping-street', 'asphalt', 4.6, [[-46, 20], [37.5, 20]]),
  road('sea-steps', 'stone', 5, [[AXIS, 0], [AXIS, 53.5]]), road('view-walk', 'stone', 2.4, [[-43.5, 32.8], [37.5, 32.8]]),
  road('riverside-west', 'stone', 2.2, [[37.5, -60], [37.5, 53.5]]), road('riverside-north', 'stone', 2.2, [[54.5, -40], [54.5, -14.6], [57, -13], [72, -13]]), road('riverside-east', 'stone', 2.2, [[54.5, 0], [54.5, 53.5]]),
  road('park-gate', 'stone', 2.4, [[-60, 0], [-60, 10]]), road('park-loop', 'trail', 2.2, [[-60, 10], [-60, 33], [-92, 33], [-92, 10], [-60, 10]]),
  road('park-bridge-n', 'trail', 2, [[-72, 10], [-72, 13]]), road('park-bridge-s', 'trail', 2, [[-72, 30], [-72, 33]]), road('park-sea', 'stone', 2, [[-66, 33], [-66, 53.5]]),
  road('garden-gate', 'stone', 2.4, [[78, 0], [78, 16.5]]), road('garden-ring', 'stone', 2, [[78, 16.5], [82.5, 21], [78, 25.5], [73.5, 21], [78, 16.5]]),
  road('garden-west', 'stone', 2, [[54.5, 21], [73.5, 21]]), road('garden-east', 'stone', 2, [[82.5, 21], [102, 21]]), road('garden-south', 'stone', 2, [[78, 25.5], [78, 28.5]]),
  road('forest-trail', 'trail', 2, [[72, -2.9], [72, -12], [64, -24], [60, -40], [68, -58], [84, -58], [98, -48], [97, -34], [87, -29], [84, -35]]),
  road('coast-road', 'asphalt', 5, [[-66, 53.5], [39, 53.5]]), road('coast-road-east', 'asphalt', 5, [[53, 53.5], [104, 53.5]]),
  road('crossing', 'asphalt', 5, [[-46, 53.5], [-46, 63]]), road('crossing-east', 'stone', 4, [[AXIS, 53.5], [AXIS, 63]]),
  road('promenade', 'board', 3, [[-60, 63.5], [35, 63.5]]), road('harbor-road', 'asphalt', 4, [[66, 53.5], [66, 64]]),
  road('lighthouse-path', 'trail', 1.8, [[-66, 53.5], [-75, 50.5], [-84, 53], [-91, 61], [-88, 70]]),
];
/** Đường đèo biển: từ cuối phố biển men vách đá, hai khúc cua gấp, lên đài ngắm cảnh. Mốc [x, z, cao độ], nối cong mềm rồi chia đoạn 2 m. */
const PASS_MARKS = [[104, 53.5, -3], [111, 52.4, -2.1], [119, 53, 0], [126, 57, 2], [131, 63.5, 3.6], [139, 68.6, 5], [149, 69.6, 6.7], [158, 66, 8.6], [163, 58, 10.4], [161, 49.4, 12.2], [153, 44.4, 14], [143, 43, 15.8], [134.4, 39, 17.6], [131.4, 31, 19.3], [136, 24, 21], [145, 21.6, 22.4], [153, 25, 23]];
export const PASS = PASS_MARKS.slice(1).flatMap((b, i) => { const p = k => PASS_MARKS[Math.max(0, Math.min(PASS_MARKS.length - 1, k))], [o, a, c] = [p(i - 1), p(i), p(i + 2)], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2); return Array.from({ length: n }, (_, k) => { const t = k / n; return a.map((v, j) => 0.5 * (2 * v + (b[j] - o[j]) * t + (2 * o[j] - 5 * v + 4 * b[j] - c[j]) * t * t + (3 * v - o[j] - 3 * b[j] + c[j]) * t ** 3)); }); }).concat([PASS_MARKS.at(-1)]);
export const LOOKOUT = { x: 157, z: 29, r: 7, y: 23 };
export const PEAK = { x: 146, z: 29, rx: 38, rz: 40, height: 25 };
ROADS.push(road('sky-road', 'asphalt', 5, PASS.map(([x, z]) => [x, z])), road('sky-end', 'stone', 5, [[153, 25], [157, 29]]));
/** Lối lên đồi hoa cúc: từ đường đông men sườn núi lên bãi cỏ nhìn xuống bến cá. Mốc [x, z, cao độ]. */
export const DAISY = { path: [[105.6, 3, 0], [109.6, 8, 1.1], [112, 14.4, 2.8], [113.2, 21, 4.5], [115.2, 27, 6], [118, 31.6, 6.7]], top: { x: 118.6, z: 32.4, r: 3.6, y: 6.7 }, field: { x: [107, 127], z: [5, 45] } };
/** Đồng lúa sau núi: hai mảng ruộng hai bên đường làng, ngăn thành thửa. */
export const PADDY = { lane: 141, x: [116, 166], z: [-71, -21], cell: [11.6, 12] };
/** Bờ ruộng đắp đất cao hơn mặt ruộng một bậc, đi lại được; thửa ruộng nằm lọt giữa các bờ. kind: young mạ non ngập nước, green lúa xanh, gold lúa chín. */
export const BUND = 0.16;
{ const X = [[116.9, 126.8], [127.6, 137.6], [144.4, 154], [154.8, 165.2]], Z = [[-70.6, -59.4], [-58.6, -47.4], [-44.6, -33.4], [-32.6, -21.4]], K = [['', 'gold', 'green', 'young'], ['green', 'young', 'gold', 'green'], ['young', 'green', 'young', 'gold'], ['green', 'gold', 'green', '']];
  PADDY.plots = X.flatMap((x, i) => Z.flatMap((z, j) => (K[i][j] ? [{ x, z, kind: K[i][j] }] : []))); // hai ô góc là sân nhà nông
  PADDY.bunds = [...[[116.1, 138.4], [143.6, 166]].flatMap(x => [[-71.4, -70.6], [-59.4, -58.6], [-47.4, -46.75], [-45.25, -44.6], [-33.4, -32.6], [-21.4, -20.6]].map(z => ({ x, z, along: 'x' }))), ...[[116.1, 116.9], [126.8, 127.6], [137.6, 138.4], [143.6, 144.4], [154, 154.8], [165.2, 166]].flatMap(x => [[-71.4, -46.75], [-45.25, -20.6]].map(z => ({ x, z, along: 'z' })))].filter(b => !(b.along === 'x' && b.z[0] < -70 && b.x[0] < 120)); }
/** Mặt bờ ruộng cao hơn đất bao nhiêu tại (x, z). */
export const bundTop = (x, z) => (x > 116 && x < 166.1 && z > -71.5 && z < -20.5 && PADDY.bunds.some(b => x >= b.x[0] && x <= b.x[1] && z >= b.z[0] && z <= b.z[1]) ? BUND : 0);
/** Hầm đi bộ xuyên đồi rừng: trục theo x, từ lối ven sông (tây) ra cánh đồng (đông); sàn dốc nhẹ từ -0,6 lên 0. lid: cao độ thấp nhất của đất trên nóc hầm. */
export const TUNNEL = { z: -32, x: [58, 108], half: 1.9, high: 2.95, lid: 3.3, floor: [-0.6, 0] };
/** Cáp treo ba chặng nối tiếp: Hải đăng - Đồi rừng - Đèo biển - Đồng lúa. Mỗi ga: tim đầu cáp (x, z), hướng ra dir, cao độ sàn y, nửa bề ngang half, chiều sâu depth.
 *  Cabin đỗ sát mép trước của sàn; sàn nằm phía sau đầu cáp. pts là các trụ giữa đường [x, cao độ cáp, z]. */
export const CABLE_GAP = 1.9, CABLE_HANG = 3.06;
const ga = (name, x, z, dir, y, half = 3.4, depth = 5.3) => { const [dx, dz] = dir, s = [1.35, 1.35 + depth], X = dx ? s.map(v => x - dx * v) : [x - half, x + half], Z = dz ? s.map(v => z - dz * v) : [z - half, z + half]; return { name, x, z, dir, y, half, depth, deck: { x: [Math.min(...X), Math.max(...X)], z: [Math.min(...Z), Math.max(...Z)], y } }; };
export const LIFTS = [
  { id: 'bien', a: ga('Hải đăng', -73.4, 75, [1, 0], 5.45), b: ga('Đồi rừng', 72.4, -37, [-1, 0], 16.02), pts: [[-58.6, 15.5, 66.2], [-16.5, 23, 30.6], [36.2, 25, -9.6]], wait: 9, run: 34 },
  { id: 'doi', a: ga('Đồi rừng', 95.6, -41, [1, 0], 16.02), b: ga('Đèo biển', 158.6, 19.4, [0, -1], 23.02), pts: [[122, 24, -14.6], [149, 26.5, 2]], wait: 8, run: 24 },
  { id: 'dong', a: ga('Đèo biển', 167, 20.4, [0, -1], 23.02), b: ga('Đồng lúa', 171.2, -39.5, [-1, 0], 0.18), pts: [[162.6, 21, -3], [154.4, 12.5, -33]], wait: 8, run: 24 },
];
export const DECKS = LIFTS.flatMap(l => [l.a.deck, l.b.deck]);
/** Kênh đào chạy thuyền: từ bến ruộng men chân vách đèo, qua ba cây cầu rồi đổ ra sông. half: nửa bề rộng mặt nước. */
export const KENH = { half: 2.9, level: -1.2, bed: -2.6, path: [[45, -7.5], [112, -7.5], [118, -8], [124, -10], [130, -12], [136, -12.6], [171, -12.6]] };
export const kenhGap = (x, z) => { if (z > 4 || z < -26 || x < 38) return 1e3; let d = 1e9; const P = KENH.path; for (let i = 1; i < P.length; i++) { const [ax, az] = P[i - 1], [bx, bz] = P[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); d = Math.min(d, Math.hypot(ax + dx * t - x, az + dz * t - z)); } return d; };
/** Kênh đá dẫn nước vào ruộng, chia hai đoạn ở lối đi. */
export const CANAL = { x: [[123.5, 138], [144.2, 164.5]], z: -19.6, half: 0.62, level: 0.24 };
/** Hành lang ngắm cảnh [x0, x1, z0, z1]: cư dân đi ngang qua được nhưng không đứng tụ lại, để trục trường - cổng torii - núi luôn thoáng. */
export const VISTAS = [[9.6, 18.4, -5, 58], [10.6, 17.4, -50, -5], [8, 20, 58, 92]];
export const inVista = (x, z) => VISTAS.some(([a, b, c, d]) => x > a && x < b && z > c && z < d);
/** Gò đất thoải trong các khoảng cỏ trống: [x, z, bán kính, cao]. Chân gò luôn về 0 trước mép đường. */
export const KNOLLS = [[-103, 13, 9, 1.9], [-104, 27.5, 6.6, 1.5], [-66, -67, 9, 2.3], [-52, -70, 7, 1.4], [-37, -70, 8.6, 1.9], [26, -37, 8, 1.7], [61, -69, 7.6, 2], [-67, -15, 6.6, 1.3], [-84, -32, 6.4, 0.9], [-103, -35, 6.2, 1.5], [-104, -20, 5.4, 1.2], [-104, -9, 5, 0.9], [-67, -52, 5.8, 1.4], [-75, -37, 5.2, 1], [58.5, -19.5, 4.6, 1.1], [100.5, -17.5, 4.4, 1.1], [-54, 11, 4.8, 1], [-54, 19.5, 4.8, 1.35], [-54, 27.5, 4.8, 1], [-27, -58, 4.8, 1], [-18, -9.5, 3.8, 0.7], [5, -45, 3.8, 0.7]];
/** Mương nước ven đường có cá koi: tim mương `at`, chạy dọc trục `along` từ `from` tới `to`. Chỉ đặt ở nền phẳng cao độ 0. */
export const GUTTER = { level: -0.17, bed: -0.55, lip: 0.16, half: 0.48 };
const gut = (along, at, from, to) => ({ along, at, ...(along === 'x' ? { x: [from, to], z: [at - GUTTER.half, at + GUTTER.half] } : { x: [at - GUTTER.half, at + GUTTER.half], z: [from, to] }) });
export const GUTTERS = [...[-3.35, 3.35].flatMap(s => [gut('z', AXIS + s, 5.6, 15), gut('z', AXIS + s, 25.8, 31.2)]), gut('x', 4.7, -41.4, -28.4), gut('x', 4.7, -23.6, 9), gut('x', 4.7, 19.2, 33.6), gut('z', 76.1, 4.8, 13.6), gut('z', 79.9, 4.8, 13.6), ...[139.05, 142.95].flatMap(x => [gut('z', x, -70.4, -47.3), gut('z', x, -44.7, x > 141 ? -16.9 : -19.2)])];
export const inGutter = (x, z, pad = 0) => GUTTERS.some(g => x > g.x[0] - pad && x < g.x[1] + pad && z > g.z[0] - pad && z < g.z[1] + pad);
/** Bến thuyền: chỗ thuyền đậu [x, z, hướng], cầu gỗ, biển chỉ. route: đường thuyền tự lái ra biển. */
export const DOCKS = [
  { id: 'dong', name: 'Bến ruộng', boat: [165, -13.9, -90], slab: { x: [161.6, 168.4], z: [-17.4, -15.2], y: -0.45 }, sign: [160.4, -17.4, 0] },
  { id: 'bac', name: 'Bến thượng nguồn', boat: [43.6, -52, 0], slab: { x: [39.8, 42.2], z: [-53, -51], y: -0.45 } },
  { id: 'song', name: 'Bến sông', boat: [43.4, -14, 0], slab: { x: [39.6, 42], z: [-15, -13], y: -0.45 } },
];
/** Tuyến thuyền tự lái: xuôi kênh ra sông, qua đập rồi ra biển, ghé bến cá. */
export const ROUTE = [[170, -12.6], [136, -12.6], [130, -12], [124, -10], [118, -8], [112, -7.5], [56, -7.5], ['sông', -5], ['sông', 88], [51, 95], [60, 91.5]];
/** Thác rừng; brook: khe suối [x, z, mặt nước, nửa bề rộng] từ vũng thác chảy xuống sông qua các bậc đá. */
export const FALLS = { x: 69.4, z: -46, basin: 3.2, top: 9.6, brook: [[65, -46, 3.24, 1.5], [62.6, -45.8, 2.5, 1.15], [60.2, -46.4, 1.5, 1.2], [57.6, -46.2, 0.35, 1.3], [54.8, -45.6, -0.35, 1.5], [52.4, -45.4, -0.8, 1.8], [49.6, -45.2, -1.2, 2.2]] };
/** Cầu ván qua khe suối trên đường mòn lên đồi. */
export const brookBridge = { x: [61.3, 64.2], z: [-48.7, -43.6], y: 2.98 };
ROADS.push(road('daisy-path', 'trail', 1.5, DAISY.path.map(([x, z]) => [x, z])), road('farm-lane', 'trail', 2.4, [[106.3, -1], [108, -3.2], [108, -12.6], [111, -15.4], [122, -17.5], [141, -17.5], [141, -73]]), road('farm-cross', 'trail', 1.4, [[116, -46], [166, -46]]));
export const SCENIC = [{ id: 'sky-road', name: 'Đường đèo biển', x: [108, 180], z: [-6, 98] }, { id: 'wild', name: 'Đồng lúa sau núi', x: [108, 180], z: [-74, -6] }];
export const PLAZAS = [{ id: 'hall-front', x: [-21, -4], z: [-54, -53.2], y: 0 }, { id: 'quay', x: [57, 104], z: [62, 72], y: -3 }];
/** Bãi đất trống: ô đất dành cho công trình sau này. */
export const RESERVED = [{ id: 'lot', name: 'Bãi đất trống', x: [19, 35], z: [-28, -12] }];
/** Sân thể thao của trường: đường chạy hình bầu dục, nửa rộng rx, nửa dài rz. */
export const TRACK = { x: -7, z: -27.5, rx: 13, rz: 18.5, lane: 3.6 };
/** Quảng trường tròn trước tháp đồng hồ. */
export const SCHOOL_COURT = { x: 14, z: -43, r: 5.6, bed: 1.7 };
/** Ga ven biển: sàn ga thấp cạnh đường tàu. */
export const STATION = { x: [18.5, 34.5], z: [60.45, 61.95], y: -2.84 };

export const WATER = {
  pond: { x: -76, z: 21.5, rx: 12, rz: 7.5, depth: 1.5, level: -0.4 },
  river: { half: 6, center: z => 46 + 1.5 * Math.sin(z * 0.06), bed: -2.4, level: -1.2 },
  sea: { level: LEVEL.sea },
};
/** Cả bản đồ là một hòn đảo, bốn phía là đại dương ở mực -5 m. isles: đảo nhỏ ngoài khơi [x, z, bán kính, cao]; gate: cổng đỏ giữa biển, thẳng trục phố dân cư. */
export const LAKE = { level: LEVEL.sea, bed: -11, isles: [[-158, 2, 13, 7], [-84, -134, 13, 6.5], [20, -122, 8, 3.6], [112, -132, 15, 8], [236, -52, 12, 6], [214, 96, 9, 5]], gate: { x: -46, z: -99 }, shrine: [-158, 2] };
/** Sông bắt đầu từ mạch nước dưới vách đá phía bắc đảo. */
export const SPRING = { z: -69, top: 5.4 };
/** Đường mép nước bãi biển phía nam. */
export const shoreline = x => 77 + 3.5 * Math.sin(x * 0.05 + 1) + 1.6 * Math.sin(x * 0.13);
export const HILL = { x: 84, z: -38, r: 31, top: 5, height: LEVEL.hill };
export const HEADLAND = { x: -88, z: 73, r: 24, height: LEVEL.headland };
export const LIGHTHOUSE = { x: -90, z: 77, base: LEVEL.headland, tower: 14 };
export const RAIL = { z: 59, x: [-72, 108], y: LEVEL.terrace };

/** Nhà bên biển: phòng ngủ là gian đông, cửa sổ nhìn thẳng ra khơi. Sàn kê cao hơn cát, hiên gỗ chạy quanh ba phía. */
export const SEA_HOUSE = { floor: -2.7, wing: { x: [-37.3, -31.8], z: [66.6, 73.2] }, base: { x: [-37.3, -26.2], z: [66.6, 73.4] },
  decks: [{ x: [-32.4, -25.2], z: [65.6, 66.68] }, { x: [-26.3, -25.2], z: [66.6, 73.5] }, { x: [-37.3, -25.2], z: [73.3, 75.4] }],
  steps: [0, 1].map(i => ({ x: [-32.4, -28], z: [65 + i * 0.3, 65.32 + i * 0.3], y: -3.06 + i * 0.17 })), beach: Array.from({ length: 9 }, (_, i) => ({ x: [-25.22 + i * 0.3, -24.9 + i * 0.3], z: [70.2, 71.6], y: -2.89 - i * 0.17 })) };

const box = (id, x, z, y, when) => ({ id, x, z, y, ...(when && { when }) });
const R = BEDROOM;
const bedroomShell = [
  box('tuong_bac', [-2.7, 2.7], [-3.35, -3], [0, 3]),
  box('tuong_tay', [-2.7, R.minX], [-3.35, 3.35], [0, 3]), box('tuong_dong', [R.maxX, 2.7], [-3.35, 3.35], [0, 3]),
  box('tuong_nam_trai', [-2.7, 0.7], [3, 3.35], [0, 3]), box('tuong_nam_phai', [1.66, 2.7], [3, 3.35], [0, 3]),
  box('cua_dong', [0.7, 1.66], [3, 3.2], [0, 2.1], 'door:closed'),
];
const classroomShell = [
  box('tuong_bang', [-4.8, 4.8], [-4.8, -4.25], [0, 3.3]), box('tuong_sau', [-4.8, 4.8], [5.4, 5.55], [0, 3.3]),
  box('tuong_cua_so', [-4.8, -4.6], [-4.8, 5.55], [0, 3.3]),
  box('tuong_cua_a', [4.6, 5.03], [-4.8, 3.42], [0, 3.3]), box('tuong_cua_b', [4.6, 5.03], [4.38, 5.55], [0, 3.3]),
  box('cua_dong', [4.6, 4.7], [3.42, 4.38], [0, 2.15], 'door:closed'),
];

export const MODULES = [
  {
    id: 'bedroom', name: 'Phòng ngủ', zone: 'seaside', position: [-29, SEA_HOUSE.floor, 70], rotationY: 180, loadRadius: 14, unloadRadius: 22,
    local: { x: [R.minX, R.maxX], y: [0, R.height], z: [R.minZ, R.maxZ] }, footprint: { x: [-2.8, 2.8], z: [-3.45, 3.45] },
    connectors: [{ id: 'door', local: [1.17, 3.4], road: 'promenade' }],
    colliders: bedroomShell, floors: [{ x: [-2.5, 2.5], z: [-3, 3.35], y: 0 }], states: { door: 'closed' },
    studio: 'index.html?space=bedroom',
  },
  {
    id: 'classroom', name: 'Lớp học', zone: 'school', position: [24, 0.03, -60.1], rotationY: -90, loadRadius: 14, unloadRadius: 22,
    local: { x: [-4.6, 4.6], y: [0, 3.2], z: [-4.6, 5.4] }, footprint: { x: [-4.85, 5.1], z: [-4.85, 5.7] },
    connectors: [{ id: 'door', local: [5.1, 3.9], road: 'classroom-path' }],
    colliders: classroomShell, floors: [{ x: [-4.6, 5.05], z: [-4.6, 5.4], y: 0 }], states: { door: 'closed' },
    studio: 'index.html?space=class',
  },
  {
    id: 'auditorium', name: 'Hội trường 160 chỗ', zone: 'school', position: [-12.5, 0, -62], rotationY: 0, loadRadius: 70, unloadRadius: 90,
    local: { x: [-9, 9], y: [0, 5], z: [-8, 8] }, footprint: { x: [-9.3, 9.3], z: [-8.3, 9] },
    connectors: [{ id: 'door-west', local: [-6, 8.2], road: 'school-front' }, { id: 'door-east', local: [6, 8.2], road: 'school-front' }],
    colliders: hallColliders(), floors: HALL['lecture-hall'].floors,
    states: Object.fromEntries(HALL['lecture-hall'].interactive_nodes.map(n => [n.node, 'closed'])),
  },
  {
    id: 'empty-land', name: 'Bãi đất trống', zone: 'school', position: [27, 0, -20], rotationY: 0, loadRadius: Infinity, unloadRadius: Infinity,
    local: { x: [-8, 8], y: [0, 0], z: [-8, 8] }, footprint: null, connectors: [{ id: 'gate', local: [-9, 0], road: 'lot-path' }],
    colliders: [], floors: [], states: {},
  },
];

/** Tường giảng đường lấy nguyên từ module.json; ghế, bục, bảng tính theo kích thước như campus (ghế gập chỉ cản nửa sau). */
function hallColliders() {
  const walls = HALL['lecture-hall'].colliders.map(c => box(c.id, c.x, c.z, c.y, c.when && `${c.when.object}:${c.when.state}`));
  const items = HALL_ITEMS.filter(i => i.module !== 'lecture-hall').map(i => {
    const m = HALL[i.module], [sx, sy, sz] = m.size_m, fold = (m.interactive_nodes ?? []).some(n => n.action === 'toggle_seat');
    const r = toWorldRect({ position: [i.at[0], 0, i.at[2]], rotationY: i.rot }, [-sx / 2, sx / 2], [-sz / 2, fold ? 0 : sz / 2]);
    return box(i.id, r.x, r.z, [i.at[1], i.at[1] + sy]);
  });
  return [...walls, ...items];
}

/** Đổi điểm trong tọa độ module sang thế giới. Góc xoay là bội của 90 độ. */
export function toWorld(m, x, z) {
  const q = ((Math.round(m.rotationY / 90) % 4) + 4) % 4, [px, , pz] = m.position;
  return q === 0 ? [px + x, pz + z] : q === 1 ? [px + z, pz - x] : q === 2 ? [px - x, pz - z] : [px - z, pz + x];
}
export function toWorldRect(m, x, z) {
  const [a, b] = toWorld(m, x[0], z[0]), [c, d] = toWorld(m, x[1], z[1]);
  return { x: [Math.min(a, c), Math.max(a, c)], z: [Math.min(b, d), Math.max(b, d)] };
}
export const moduleById = id => MODULES.find(m => m.id === id);

export const MASTER_WORLD_LAYOUT = Object.freeze({
  version: '0.5.0', unit: 'm', up: '+Y', east: '+X', south: '+Z',
  bounds: { x: [-108, 180], z: [-74, 98] },
  spawn: { module: 'bedroom', local: [0.5, -0.1], heading: 0 },
  levels: LEVEL, zones: ZONES, seaside: SEASIDE, roads: ROADS, plazas: PLAZAS, reserved: RESERVED, seaHouse: SEA_HOUSE, track: TRACK, station: STATION, water: WATER, shoreline, hill: HILL, headland: HEADLAND, lighthouse: LIGHTHOUSE, rail: RAIL, modules: MODULES, scenic: SCENIC,
});

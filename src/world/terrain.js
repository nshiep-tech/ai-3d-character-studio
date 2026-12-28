// Cao độ địa hình. Lưới 2 m: hình vẽ, mặt đường và va chạm cùng đọc một mặt nên không lệch nhau.
import { CABLE, KNOLLS, ROUTE, TUNNEL, LAKE, DAISY, FALLS, PASS, PEAK, LOOKOUT, HILL, HEADLAND, LEVEL, WATER, MASTER_WORLD_LAYOUT, shoreline } from './layout.js';

export const STEP = 2;
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;

/** Mặt nước sông: đoạn trong phố ở -1,2 m, qua đập nhỏ rồi hạ xuống mực biển. */
export const riverLevel = z => mix(WATER.river.level, LEVEL.sea, smooth(35, 42, z));

/** Mặt núi phía đông và nền đường đèo: đất dồn về đúng cao độ mặt đường trong lòng đường, thoải dần ra hai bên. */
function pass(x, z, h) {
  if (x < 100 || x > 214 || z < -40 || z > 92) return h;
  const d = Math.hypot((x - PEAK.x) / PEAK.rx, (z - PEAK.z) / PEAK.rz), sea = 1 - smooth(70.5, 79, z), ridge = 1 + 0.1 * Math.sin(Math.atan2(z - PEAK.z, x - PEAK.x) * 7) * smooth(0.4, 0.9, d);
  let m = PEAK.height * (1 - smooth(0.12, 1.12, d * ridge)) * sea; const roof = 6.4 * smooth(108.6, 111, x) * (1 - smooth(2.6, 7, Math.abs(z - 60))) * (1 - smooth(122, 132, x)); // vỏ đất trùm trên hầm tàu
  h += Math.max(m, roof) * smooth(106, 114, x);
  let s = 0, y = 0, near = 1e9; for (let i = 1; i < PASS.length; i++) { const [ax, az, ay] = PASS[i - 1], [bx, bz, by] = PASS[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))), q = Math.hypot(ax + dx * t - x, az + dz * t - z); if (q > 16) continue; const w = 1 / (q ** 6 + 0.01); s += w; y += w * mix(ay, by, t); near = Math.min(near, q); }
  if (s) h = mix(h, y / s, 1 - smooth(3.6, 8.5, near)); const l = Math.hypot(x - LOOKOUT.x, z - LOOKOUT.z); return mix(h, LOOKOUT.y, 1 - smooth(LOOKOUT.r + 0.4, LOOKOUT.r + 5, l));
}

/** Lối mòn lên đồi hoa: khoét sườn thành bậc thoải vừa bước chân, trên cùng là một thềm cỏ. */
function meadow(x, z, h) {
  const T = DAISY.top, P = DAISY.path; if (x < 102 || x > 128 || z < 0 || z > 44) return h; let s = 0, y = 0, near = 1e9;
  for (let i = 1; i < P.length; i++) { const [ax, az, ay] = P[i - 1], [bx, bz, by] = P[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))), q = Math.hypot(ax + dx * t - x, az + dz * t - z), w = 1 / (q ** 4 + 0.01); s += w; y += w * mix(ay, by, t); near = Math.min(near, q); }
  h = mix(h, y / s, 1 - smooth(2.4, 6, near)); return mix(h, T.y, 1 - smooth(T.r, T.r + 3, Math.hypot(x - T.x, z - T.z)));
}

/** Hồ ngoài ranh giới: bờ lượn, lòng hồ, đảo nhỏ, rồi bờ xa dốc lên thành rừng núi. */
function lake(x, z, h) {
  const e = Math.max(-108 - x, x - 180, -74 - z); if (e <= 0 || z > 36) return h;
  const w = 1.6 * Math.sin(x * 0.09 + z * 0.05) + 1.1 * Math.sin(z * 0.17 - x * 0.13), r = Math.hypot(x, z * 1.04), a = Math.atan2(x, z), shore = LAKE.far + 9 * Math.sin(a * 5) + 6 * Math.sin(a * 11 + 1);
  let y = mix(LAKE.level + 1.3, LAKE.bed, smooth(2, 15, e + w)); for (const [ix, iz, ir, ih] of LAKE.isles) { const d = Math.hypot(x - ix, z - iz) / ir * (1 + 0.1 * Math.sin(Math.atan2(z - iz, x - ix) * 5 + ix)); y = Math.max(y, mix(LAKE.level + ih, LAKE.bed, smooth(0.15, 1.25, d))); }
  y = mix(y, 5 + 4 * Math.sin(a * 17), smooth(shore, shore + 34, r)); return mix(h, y, smooth(0.6, 5, e + w * 0.4) * (1 - smooth(20, 34, z)));
}

/** Luồng thuyền: nạo đáy hồ dọc tuyến từ bến ruộng và bến hồ tới cửa sông cho thuyền khỏi mắc cạn. */
const LANE = [...ROUTE.slice(0, 6), [40, -81], [16, -82], [-10, -79], [-17.6, -77]]; LANE.unshift([184.8, -46]);
function lane(x, z, h) {
  if (x < 180 && z > -74 || x > 200 || x < -28 || z < -100 || z > -34) return h; let d = 1e9; for (let i = 1; i < LANE.length; i++) { const [ax, az] = LANE[i - 1], [bx, bz] = LANE[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); d = Math.min(d, Math.hypot(ax + dx * t - x, az + dz * t - z)); }
  return mix(h, Math.min(h, LAKE.level - 1.7), 1 - smooth(2.4, x > 170 && z > -76 ? 4.7 : 8, d));
}

/** Hầm xuyên đồi: khoét lối vào hai đầu, đắp thêm đất trên nóc cho đủ dày. Mặt đất vẫn là mặt đồi; lòng hầm do nav xử lí riêng. */
export const tunnelFloor = x => mix(TUNNEL.floor[0], TUNNEL.floor[1], Math.min(1, Math.max(0, (x - TUNNEL.x[0]) / (TUNNEL.x[1] - TUNNEL.x[0]))));
function tunnel(x, z, h) {
  const T = TUNNEL, d = Math.abs(z - T.z), [a, b] = T.x; if (d > 9 || x < a - 5 || x > b + 7) return h;
  if (x > a + 1 && x < b - 1) return Math.max(h, T.lid * (1 - smooth(4.4, 8.5, d)) * smooth(a - 1, a + 2, x) * (1 - smooth(b - 2, b + 1, x)));
  const y = x <= a + 1 ? mix(0, T.floor[0], smooth(a - 4, a, x)) : T.floor[1]; return mix(h, y, 1 - smooth(2.6, 4.6, d));
}
/** Sàn hầm tại (x, z), hoặc null nếu không nằm trong lòng hầm. */
export const underHill = (x, z) => (x > TUNNEL.x[0] - 0.05 && x < TUNNEL.x[1] + 0.05 && Math.abs(z - TUNNEL.z) < TUNNEL.half + 0.6 ? tunnelFloor(x) : null);

/** Hàm cao độ liên tục, dùng được cả ngoài ranh giới. */
export function rawHeight(x, z) {
  let h = LEVEL.terrace * smooth(34, 43, z); // phố -> thềm ven biển
  if (Math.abs(x + 46) < 6 && z > 24 && z < 56) h = mix(h, LEVEL.terrace * smooth(29, 48, z), 1 - smooth(2.8, 6, Math.abs(x + 46))); // phố dốc thoải xuống chắn tàu
  if (z > 60) {
    const s = shoreline(x), beach = LEVEL.terrace - 2.1 * smooth(62, s, z) - 5 * smooth(s - 1, s + 28, z);
    const quay = LEVEL.terrace - 6 * smooth(72, 76, z), w = smooth(55, 59, x) * (1 - smooth(104, 110, x));
    h = mix(beach, quay, w);
  }
  if (x > 98 && x < 110 && z > 24 && z < 56) h = mix(h, LEVEL.terrace * smooth(28, 48, z), 1 - smooth(2.8, 6, Math.abs(x - 104))); // đường đông cũng thoải
  { // mũi hải đăng: vách dựng phía biển, thoải về phía đường ven biển
    const dx = x - HEADLAND.x, dz = z - HEADLAND.z, d = Math.hypot(dx, dz) || 1, e = d / HEADLAND.r * (1 + 0.07 * Math.sin(Math.atan2(dz, dx) * 5)), facing = Math.max(0, (dx * 0.3 - dz * 0.95) / d);
    h = mix(h, HEADLAND.height + 0.5 * Math.sin(x * 0.3) * Math.sin(z * 0.27), 1 - smooth(mix(0.76, 0.1, facing * facing), 1.04, e));
  }
  h += HILL.height * (1 - smooth(HILL.top, HILL.r, Math.hypot(x - HILL.x, z - HILL.z)));
  { const F = FALLS, k = (1 - smooth(4.4, 7, Math.abs(z - F.z))) * smooth(62.5, 66, x) * (1 - smooth(70.2, 73.5, x)); if (k > 0) h = mix(h, Math.min(h, F.basin), k); } // vách thác
  if (x < 108 && z < 34) for (const [kx, kz, r, k] of KNOLLS) { const dx = x - kx, dz = z - kz; if (Math.abs(dx) < r && Math.abs(dz) < r) h += k * (1 - smooth(0.12, 1, Math.hypot(dx, dz) / r * (1 + 0.14 * (1 + Math.sin(Math.atan2(dz, dx) * 3 + kx))))); } // gò đất
  h += smooth(x > 0 ? 176 : 116, x > 0 ? 240 : 190, Math.abs(x)) * (1 - smooth(20, 90, z)) * (7 + 5 * Math.sin(x * 0.03) * Math.cos(z * 0.035)) + smooth(82, 130, -z) * (8 + 5 * Math.sin(x * 0.04)); // đất ngoài ranh giới nhô dần
  h = lane(x, z, lake(x, z, h));
  const p = WATER.pond; h -= p.depth * (1 - smooth(0.7, 1.05, Math.hypot((x - p.x) / p.rx, (z - p.z) / p.rz)));
  const R = WATER.river; if (z > -130 && z < 100) { const k = 1 - smooth(3, R.half, Math.abs(x - R.center(z))); if (k > 0) h = mix(h, Math.min(h, mix(R.bed, LEVEL.sea - 1.6, smooth(35, 42, z))), k); }
  return tunnel(x, z, meadow(x, z, pass(x, z, h)));
}

const B = MASTER_WORLD_LAYOUT.bounds, NX = (B.x[1] - B.x[0]) / STEP + 1, NZ = (B.z[1] - B.z[0]) / STEP + 1, grid = new Float32Array(NX * NZ);
for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) grid[j * NX + i] = rawHeight(B.x[0] + i * STEP, B.z[0] + j * STEP);

/** Cao độ mặt đất đúng theo tam giác của lưới (đường chéo nối (i+1, j) với (i, j+1), giống PlaneGeometry). */
export function groundHeight(x, z) {
  const fx = (x - B.x[0]) / STEP, fz = (z - B.z[0]) / STEP, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
  if (i < 0 || j < 0 || i >= NX - 1 || j >= NZ - 1) return rawHeight(x, z);
  const k = j * NX + i, a = grid[k + 1], b = grid[k + NX];
  if (u + v <= 1) { const o = grid[k]; return o + (a - o) * u + (b - o) * v; }
  const o = grid[k + NX + 1]; return o + (b - o) * (1 - u) + (a - o) * (1 - v);
}

/** Mực nước chặn bước chân, hoặc -Infinity nếu là đất. Ở biển cho lội tới 0,25 m. */
export function waterLevel(x, z) {
  const p = WATER.pond, R = WATER.river;
  if (Math.hypot((x - p.x) / p.rx, (z - p.z) / p.rz) < 1.05) return p.level;
  if (Math.abs(x - R.center(z)) < R.half + 1 && z < 76) return riverLevel(z);
  return z > 58 ? LEVEL.sea - 0.25 : -Infinity;
}

/** Độ dốc mặt đất (m trên m). Trên MAX_SLOPE là vách, không đi được. */
export const MAX_SLOPE = 1.25;
export const slope = (x, z) => Math.hypot(groundHeight(x + 0.6, z) - groundHeight(x - 0.6, z), groundHeight(x, z + 0.6) - groundHeight(x, z - 0.6)) / 1.2;
/** Dùng cho WorldNav: vách đá coi như nước cao vô hạn. */
/** Trên sàn ga cáp treo thì không xét độ dốc của sườn núi nằm dưới sàn; bước ra ngoài mép vẫn bị chặn vì rơi quá cao. */
const onDeck = (x, z) => x > CABLE.deck.x[0] && x < CABLE.deck.x[1] && z > CABLE.deck.z[0] && z < CABLE.deck.z[1];
export const barrier = (x, z) => (!onDeck(x, z) && underHill(x, z) === null && (z > 44 && x < -60 || x > 107) && slope(x, z) > MAX_SLOPE ? Infinity : waterLevel(x, z));

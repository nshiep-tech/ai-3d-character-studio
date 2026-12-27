// Cao độ địa hình. Lưới 2 m: hình vẽ, mặt đường và va chạm cùng đọc một mặt nên không lệch nhau.
import { HILL, HEADLAND, LEVEL, WATER, MASTER_WORLD_LAYOUT, shoreline } from './layout.js';

export const STEP = 2;
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;

/** Mặt nước sông: đoạn trong phố ở -1,2 m, qua đập nhỏ rồi hạ xuống mực biển. */
export const riverLevel = z => mix(WATER.river.level, LEVEL.sea, smooth(35, 42, z));

/** Hàm cao độ liên tục, dùng được cả ngoài ranh giới. */
export function rawHeight(x, z) {
  let h = LEVEL.terrace * smooth(34, 43, z); // phố -> thềm ven biển
  if (z > 60) {
    const s = shoreline(x), beach = LEVEL.terrace - 2.1 * smooth(62, s, z) - 5 * smooth(s - 1, s + 28, z);
    const quay = LEVEL.terrace - 6 * smooth(72, 76, z), w = smooth(55, 59, x) * (1 - smooth(104, 110, x));
    h = mix(beach, quay, w);
  }
  { // mũi hải đăng: vách dựng phía biển, thoải về phía đường ven biển
    const dx = x - HEADLAND.x, dz = z - HEADLAND.z, d = Math.hypot(dx, dz) || 1, e = d / HEADLAND.r * (1 + 0.07 * Math.sin(Math.atan2(dz, dx) * 5)), facing = Math.max(0, (dx * 0.3 - dz * 0.95) / d);
    h = mix(h, HEADLAND.height + 0.5 * Math.sin(x * 0.3) * Math.sin(z * 0.27), 1 - smooth(mix(0.76, 0.1, facing * facing), 1.04, e));
  }
  h += HILL.height * (1 - smooth(HILL.top, HILL.r, Math.hypot(x - HILL.x, z - HILL.z)));
  h += smooth(116, 190, Math.abs(x)) * (1 - smooth(20, 90, z)) * (7 + 5 * Math.sin(x * 0.03) * Math.cos(z * 0.035)) + smooth(82, 130, -z) * (8 + 5 * Math.sin(x * 0.04)); // đất ngoài ranh giới nhô dần
  const p = WATER.pond; h -= p.depth * (1 - smooth(0.7, 1.05, Math.hypot((x - p.x) / p.rx, (z - p.z) / p.rz)));
  const R = WATER.river; if (z > -130 && z < 100) { const k = 1 - smooth(3, R.half, Math.abs(x - R.center(z))); if (k > 0) h = mix(h, Math.min(h, mix(R.bed, LEVEL.sea - 1.6, smooth(35, 42, z))), k); }
  return h;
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
export const barrier = (x, z) => (z > 44 && x < -60 && slope(x, z) > MAX_SLOPE ? Infinity : waterLevel(x, z));

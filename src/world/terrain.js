// Cao độ địa hình. Lưới 2 m: hình vẽ, mặt đường và va chạm cùng đọc một mặt nên không lệch nhau.
import { HILL, WATER, MASTER_WORLD_LAYOUT } from './layout.js';

export const STEP = 2;
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Hàm cao độ liên tục; chỉ dùng tại các nút lưới. */
export function rawHeight(x, z) {
  let h = 0;
  h += HILL.height * (1 - smooth(HILL.top, HILL.r, Math.hypot(x - HILL.x, z - HILL.z)));
  h += 1.5 * smooth(44, 130, x) * (1 - smooth(150, 160, x)) * (1 - smooth(50, 64, Math.abs(z)));
  h += 1.2 * (1 - smooth(20, 62, Math.hypot(x - 215, z - 10)));
  const p = WATER.pond, e = Math.hypot((x - p.x) / p.rx, (z - p.z) / p.rz);
  h -= p.depth * (1 - smooth(0.7, 1.05, e));
  const [z0, z1] = WATER.river.z;
  h -= WATER.river.depth * smooth(z0 - 2, z0 + 6, z) * (1 - smooth(z1 - 6, z1 + 2, z));
  return h;
}

/** Cao độ mặt đất đúng theo tam giác của lưới (đường chéo nối (i+1, j) với (i, j+1), giống PlaneGeometry). */
export function groundHeight(x, z) {
  const b = MASTER_WORLD_LAYOUT.bounds, fx = (x - b.x[0]) / STEP, fz = (z - b.z[0]) / STEP, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
  const H = (a, c) => rawHeight(b.x[0] + a * STEP, b.z[0] + c * STEP);
  if (u + v <= 1) { const o = H(i, j); return o + (H(i + 1, j) - o) * u + (H(i, j + 1) - o) * v; }
  const o = H(i + 1, j + 1); return o + (H(i, j + 1) - o) * (1 - u) + (H(i + 1, j) - o) * (1 - v);
}

/** Mực nước tại một điểm, hoặc -Infinity nếu không phải hồ, sông. */
export function waterLevel(x, z) {
  const p = WATER.pond;
  if (Math.hypot((x - p.x) / p.rx, (z - p.z) / p.rz) < 1.05) return p.level;
  if (z > WATER.river.z[0] - 2 && z < WATER.river.z[1] + 2) return WATER.river.level;
  return -Infinity;
}

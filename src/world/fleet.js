// Lịch của thuyền ngoài vịnh và ở bến: tính từ đồng hồ và số ngẫu nhiên theo chuyến, nên mỗi lần nhìn là một cảnh khác mà mọi máy đang đi chung vẫn thấy giống nhau.
import { rng } from './anime.js';
export const BERTHS = [[59.6, 80], [67.2, 84], [73.6, 79], [81.2, 85], [87.6, 81], [95.4, 84], [59.4, 87.5], [73.8, 87]];
const dice = (a, b) => { const q = rng((a * 7919 + b * 104729 + 13) % 2147483000 + 7); q(); q(); return q; };
/** Vùng chạy của từng loại: [z gần, z xa, nửa quãng ngang, giây mỗi chuyến, xác suất có mặt]. */
const RUN = [[116, 150, 300, 150, 0.8], [112, 126, 280, 210, 0.6], [128, 190, 320, 170, 0.75], [150, 230, 340, 200, 0.7], [122, 175, 320, 185, 0.65], [270, 380, 560, 260, 0.6]];
/** Thuyền ngoài khơi thứ i lúc now (giây): { x, z, a } với a là góc mũi thuyền, hoặc null khi vắng. */
export function voyage(i, now) {
  const [z0, z1, half, T, p] = RUN[i], t = now / T + i * 0.37, n = Math.floor(t), u = t - n, q = dice(n, i + 1); if (q() > p) return null;
  const d = q() < 0.5 ? 1 : -1, za = z0 + q() * (z1 - z0), zb = z0 + q() * (z1 - z0), w = 3 + q() * 7, k = 1 + q() * 1.5, f = q() * 6, at = v => [d * (v * 2 - 1) * half, Math.max(z0 - 2, za + (zb - za) * v + w * Math.sin(v * 6.28 * k + f))], [x, z] = at(u), [xx, zz] = at(u + 0.002);
  return { x, z, a: Math.atan2(-(zz - z), xx - x) };
}
/** Sáu thuyền ở bến trong ca thứ n: mỗi ca đổi chỗ đậu, có chiếc ra khơi nên vắng. */
export function mooring(n) {
  const q = dice(n, 77), spots = BERTHS.map((b, i) => [q(), b, i]).sort((a, b) => a[0] - b[0]); return Array.from({ length: 6 }, (_, i) => (q() < 0.24 ? null : { x: spots[i][1][0] + (q() - 0.5) * 0.3, z: spots[i][1][1] + (q() - 0.5) * 1.6, a: (q() < 0.5 ? 1 : -1) * Math.PI / 2 + (q() - 0.5) * 0.08 }));
}
export const SHIFT = 420; /** Chỗ đậu đang dùng, để thuyền của người chơi tránh. */
export const moored = [];

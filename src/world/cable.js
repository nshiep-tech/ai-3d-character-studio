// Đường cáp treo: hình học dây cáp và lịch chạy của cabin. Tách riêng để kiểm thử được mà không cần trình duyệt.
import * as THREE from 'three';
import { LIFTS, CABLE_GAP as GAP, CABLE_HANG } from './layout.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), side90 = d => V(-d.z, 0, d.x);
/** Mỗi chặng: các điểm đỡ cáp, pháp tuyến ngang tại từng điểm (tại ga thì vuông góc với mặt ga), độ dài dồn. */
export const LINES = LIFTS.map(l => { const top = g => V(g.x, g.y + CABLE_HANG, g.z), P = [top(l.a), ...l.pts.map(q => V(...q)), top(l.b)], flat = (a, b) => V(b.x - a.x, 0, b.z - a.z).normalize(), N = P.map((p, i) => side90(i === 0 ? V(l.a.dir[0], 0, l.a.dir[1]) : i === P.length - 1 ? V(-l.b.dir[0], 0, -l.b.dir[1]) : flat(P[i - 1], p).add(flat(p, P[i + 1])).normalize())), S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + P[i].distanceTo(P[i - 1])); return { ...l, P, N, S, len: S.at(-1) }; });
/** Điểm trên cáp; u: 0 ga đầu, 1 ga cuối; side: hai đường cáp song song. */
export function cablePoint(l, u, side, out = V(0, 0, 0)) { const s = Math.min(1, Math.max(0, u)) * l.len; let i = 1; while (i < l.P.length - 1 && s > l.S[i]) i++; const L = l.S[i] - l.S[i - 1], t = (s - l.S[i - 1]) / L, n = l.N[i - 1], m = l.N[i]; out.lerpVectors(l.P[i - 1], l.P[i], t); out.y -= L * 0.085 * t * (1 - t); const e = t * t * (3 - 2 * t), nx = n.x + (m.x - n.x) * e, nz = n.z + (m.z - n.z) * e, q = Math.hypot(nx, nz) || 1; out.x += nx / q * side * GAP; out.z += nz / q * side * GAP; return out; }
/** Lịch chạy của hai cabin mỗi chặng: đứng ở ga rồi chạy ngược chiều nhau. Trả về [u, đang đỗ, còn bao lâu nữa thì chạy hoặc tới]. */
export function cableAt(l, t, side) { const { wait: D, run: R } = l, C = 2 * (D + R), q = ((t + (side > 0 ? 0 : D + R)) % C + C) % C, k = 0.16, e = v => (v < k ? v * v / (2 * k) : v > 1 - k ? 1 - k - (1 - v) ** 2 / (2 * k) : v - k / 2) / (1 - k); return q < D ? [0, true, D - q] : q < D + R ? [e((q - D) / R), false, D + R - q] : q < 2 * D + R ? [1, true, 2 * D + R - q] : [1 - e((q - 2 * D - R) / R), false, C - q]; }
export const HANG = CABLE_HANG; // sàn cabin thấp hơn cáp bấy nhiêu

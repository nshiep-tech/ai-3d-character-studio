/* Dựng lưới từ trường khoảng cách. Không cần thư viện nào nên chạy được cả ở luồng riêng. */
class Vec { constructor(x, y, z) { this.x = x; this.y = y; this.z = z; } set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } normalize() { const l = Math.hypot(this.x, this.y, this.z) || 1; this.x /= l; this.y /= l; this.z /= l; return this; } addScaledVector(v, s) { this.x += v.x * s; this.y += v.y * s; this.z += v.z * s; return this; } }
const V = (x, y, z) => new Vec(x, y, z), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

/** Lưới mặt từ trường khoảng cách: mỗi ô có mặt cắt qua cho một đỉnh, rồi kéo đỉnh về đúng mặt. */
export function skin(L, box, cell, bump) {
  const D = p => { let d = 1e9; for (const [g, , k] of L) { const v = g(p), h = Math.max(k - Math.abs(d - v), 0) / k; d = Math.min(d, v) - h * h * k * .25; } return bump ? d + bump(p) : d; };
  const [lo, hi] = box, n = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / cell) + 1), S = new Float32Array(n[0] * n[1] * n[2]), id = (i, j, k) => (k * n[1] + j) * n[0] + i, p = V(0, 0, 0);
  for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) S[id(i, j, k)] = D(p.set(lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell));
  const vid = new Int32Array(S.length).fill(-1), pos = [], nor = [], idx = [], e = cell * .25, grad = (q, o) => o.set(D(p.set(q.x + e, q.y, q.z)) - D(p.set(q.x - e, q.y, q.z)), D(p.set(q.x, q.y + e, q.z)) - D(p.set(q.x, q.y - e, q.z)), D(p.set(q.x, q.y, q.z + e)) - D(p.set(q.x, q.y, q.z - e))).normalize(), q = V(0, 0, 0), g = V(0, 0, 0);
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
    let c = 0, x = 0, y = 0, z = 0; for (let a = 0; a < 8; a++) for (let b = 0; b < 3; b++) { if (a >> b & 1) continue; const A = [a & 1, a >> 1 & 1, a >> 2 & 1], B = [...A]; B[b] = 1; const u = S[id(i + A[0], j + A[1], k + A[2])], v = S[id(i + B[0], j + B[1], k + B[2])]; if (u < 0 === v < 0) continue; const t = u / (u - v); c++; x += A[0] + (B[0] - A[0]) * t; y += A[1] + (B[1] - A[1]) * t; z += A[2] + (B[2] - A[2]) * t; }
    if (!c) continue; vid[id(i, j, k)] = pos.length / 3; q.set(lo[0] + (i + x / c) * cell, lo[1] + (j + y / c) * cell, lo[2] + (k + z / c) * cell); for (let r = 0; r < 2; r++) { const d = D(q); grad(q, g); q.addScaledVector(g, -clamp(d, -cell / 2, cell / 2)); } grad(q, g); pos.push(q.x, q.y, q.z); nor.push(g.x, g.y, g.z);
  }
  const E = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]; for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) for (let b = 0; b < 3; b++) { const u = S[id(i, j, k)] < 0, w = E[b], v = S[id(i + w[0], j + w[1], k + w[2])] < 0; if (u === v) continue; const s = E[(b + 1) % 3], t = E[(b + 2) % 3], P = (m, o) => vid[id(i - s[0] * m - t[0] * o, j - s[1] * m - t[1] * o, k - s[2] * m - t[2] * o)], Q = [P(0, 0), P(1, 0), P(1, 1), P(0, 1)]; if (Q.some(h => h < 0)) continue; u ? idx.push(Q[0], Q[1], Q[2], Q[0], Q[2], Q[3]) : idx.push(Q[0], Q[2], Q[1], Q[0], Q[3], Q[2]); }
  return { pos, nor, idx, D };
}

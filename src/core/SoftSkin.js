import * as THREE from 'three';
/** Phần dữ liệu không đổi của một lưới, dùng chung giữa các bản sao. */
const cache = new WeakMap();
function prep(g) {
  let d = cache.get(g); if (d) return d; const P = g.attributes.position, N = g.attributes.normal, I = g.attributes.skinIndex, W = g.attributes.skinWeight, n = P.count, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), at = new Uint32Array(n + 1), bone = [], w = [];
  for (let i = 0; i < n; i++) { pos[i * 3] = P.getX(i); pos[i * 3 + 1] = P.getY(i); pos[i * 3 + 2] = P.getZ(i); nor[i * 3] = N.getX(i); nor[i * 3 + 1] = N.getY(i); nor[i * 3 + 2] = N.getZ(i); let s = 0; const l = []; for (let k = 0; k < 4; k++) { const v = W.getComponent(i, k); if (v > 0.004) { l.push([I.getComponent(i, k), v]); s += v; } } if (!l.length) { l.push([I.getX(i), 1]); s = 1; } for (const [b, v] of l) { bone.push(b * 16); w.push(v / s); } at[i + 1] = bone.length; }
  const morphs = (g.morphAttributes.position ?? []).map(a => { const id = [], v = []; for (let i = 0; i < n; i++) { const x = a.getX(i) - (g.morphTargetsRelative ? 0 : pos[i * 3]), y = a.getY(i) - (g.morphTargetsRelative ? 0 : pos[i * 3 + 1]), z = a.getZ(i) - (g.morphTargetsRelative ? 0 : pos[i * 3 + 2]); if (Math.abs(x) + Math.abs(y) + Math.abs(z) > 1e-6) { id.push(i * 3); v.push(x, y, z); } } return { id: Uint32Array.from(id), v: Float32Array.from(v) }; });
  d = { n, pos, nor, at, bone: Uint16Array.from(bone), w: Float32Array.from(w), morphs }; cache.set(g, d); return d;
}
/** Tính da theo xương ngay trên bộ xử lý. Khi không có card đồ họa, cách này nhanh hơn nhiều so với để trình duyệt giả lập phần tra bảng xương cho từng đỉnh. */
export class SoftSkin {
  constructor(o) {
    this.o = o; const d = this.d = prep(o.geometry), g = new THREE.BufferGeometry(); g.setIndex(o.geometry.index); for (const k of ['uv', 'color']) if (o.geometry.attributes[k]) g.setAttribute(k, o.geometry.attributes[k]);
    this.p = new THREE.BufferAttribute(new Float32Array(d.n * 3), 3).setUsage(THREE.DynamicDrawUsage); this.q = new THREE.BufferAttribute(new Float32Array(d.n * 3), 3).setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', this.p); g.setAttribute('normal', this.q);
    this.rest = d.morphs.length ? d.pos.slice() : d.pos; this.last = null; const m = this.mesh = new THREE.Mesh(g); m.frustumCulled = false; m.matrixAutoUpdate = false; m.matrixWorldAutoUpdate = false; m.renderOrder = o.renderOrder; m.name = o.name + '_soft'; this.M = new Float32Array(0);
  }
  _morph() { const { d, o } = this, I = o.morphTargetInfluences; if (!d.morphs.length || !I) return; let same = !!this.last; for (let k = 0; same && k < I.length; k++) if (Math.abs(I[k] - this.last[k]) > 1e-3) same = false; if (same) return; this.last = I.slice(); this.rest.set(d.pos); const R = this.rest; d.morphs.forEach((m, k) => { const w = I[k]; if (!(Math.abs(w) > 1e-3)) return; const { id, v } = m; for (let i = 0; i < id.length; i++) { const a = id[i]; R[a] += v[i * 3] * w; R[a + 1] += v[i * 3 + 1] * w; R[a + 2] += v[i * 3 + 2] * w; } }); }
  update() {
    const { o, d } = this, S = o.skeleton, L = S.bones.length * 16; this._morph(); S.update(); if (this.M.length < L) this.M = new Float32Array(L); const B = S.boneMatrices, M = this.M, a = o.bindMatrixInverse, b = o.bindMatrix, t = T0;
    for (let i = 0; i < L; i += 16) { t.fromArray(B, i).premultiply(a).multiply(b); M.set(t.elements, i); }
    const { at, bone, w, nor, n } = d, R = this.rest, P = this.p.array, Q = this.q.array;
    for (let i = 0, j = 0; i < n; i++, j += 3) {
      const x = R[j], y = R[j + 1], z = R[j + 2], u = nor[j], v = nor[j + 1], s = nor[j + 2]; let X = 0, Y = 0, Z = 0, U = 0, V = 0, W = 0;
      for (let k = at[i], e = at[i + 1]; k < e; k++) { const m = bone[k], f = w[k], m0 = M[m] * f, m1 = M[m + 1] * f, m2 = M[m + 2] * f, m4 = M[m + 4] * f, m5 = M[m + 5] * f, m6 = M[m + 6] * f, m8 = M[m + 8] * f, m9 = M[m + 9] * f, m10 = M[m + 10] * f; X += m0 * x + m4 * y + m8 * z + M[m + 12] * f; Y += m1 * x + m5 * y + m9 * z + M[m + 13] * f; Z += m2 * x + m6 * y + m10 * z + M[m + 14] * f; U += m0 * u + m4 * v + m8 * s; V += m1 * u + m5 * v + m9 * s; W += m2 * u + m6 * v + m10 * s; }
      P[j] = X; P[j + 1] = Y; P[j + 2] = Z; Q[j] = U; Q[j + 1] = V; Q[j + 2] = W;
    }
    this.p.needsUpdate = this.q.needsUpdate = true; this.mesh.matrixWorld.copy(o.matrixWorld);
  }
}
const T0 = new THREE.Matrix4();

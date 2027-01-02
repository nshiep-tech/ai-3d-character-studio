// Váy xếp ly mô phỏng: mỗi ly là một chuỗi điểm rơi theo trọng lực, trượt trên đùi, bắp chân và mặt đất, nên không bị đùi đâm thủng.
import * as THREE from 'three';
const V = () => new THREE.Vector3(), ROWS = 13, COLS = 157, PER = 6;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export class Skirt {
  /** mesh: lưới váy bám hoàn toàn vào xương hông; line: lưới viền dùng chung hình khối. */
  constructor(meshes, bones) {
    this.bones = bones; const g = meshes[0].geometry.clone(); g.morphAttributes = {}; for (const m of meshes) { m.geometry = g; m.morphTargetInfluences = undefined; m.morphTargetDictionary = undefined; }
    this.pos = g.attributes.position = g.attributes.position.clone(); this.nor = g.attributes.normal = new THREE.BufferAttribute(new Float32Array(this.pos.count * 3), 3); this.pos.setUsage(THREE.DynamicDrawUsage); this.nor.setUsage(THREE.DynamicDrawUsage);
    this.rest = Float32Array.from({ length: this.pos.count * 3 }, (_, i) => this.pos.array[i]); const inv = meshes[0].skeleton.boneInverses[meshes[0].skeleton.bones.indexOf(bones.Pelvis)]; this.bind = new THREE.Matrix4().copy(inv); // lưới -> hệ xương hông
    this.K = (COLS - 1) / PER; const n = this.K * ROWS; this.r = Array.from({ length: n }, V); this.p = Array.from({ length: n }, V); this.o = Array.from({ length: n }, V); this.w = Array.from({ length: n }, V);
    for (let k = 0; k < this.K; k++) for (let i = 0; i < ROWS; i++) { const q = this.r[k * ROWS + i].set(0, 0, 0); for (let c = 0; c < PER; c++) q.add(V().fromArray(this.rest, (i * COLS + k * PER + c) * 3)); q.multiplyScalar(1 / PER).applyMatrix4(this.bind); }
    this.seg = this.r.map((q, j) => j % ROWS ? q.distanceTo(this.r[j - 1]) : 0); this.gap = this.r.map((q, j) => q.distanceTo(this.r[(j + ROWS) % n])); this.first = true; this.floor = 0; this.t = [V(), V(), V(), V(), V(), V(), V()];
  }
  update(dt) {
    const B = this.bones, M = B.Pelvis.matrixWorld, n = this.p.length, K = this.K; for (let j = 0; j < n; j++) this.w[j].copy(this.r[j]).applyMatrix4(M);
    const at = (b, v) => v.setFromMatrixPosition(b.matrixWorld), [lt, lc, lf, rt, rc, rf] = this.t; at(B.L_Thigh, lt); at(B.L_Calf, lc); at(B.L_Foot, lf); at(B.R_Thigh, rt); at(B.R_Calf, rc); at(B.R_Foot, rf);
    const seat = this.seat ? Math.min(lt.y, rt.y) - 0.1 : -1e9, fx = lc.x + rc.x - lt.x - rt.x, fz = lc.z + rc.z - lt.z - rt.z, ff = fx * fx + fz * fz + 1e-6, hx = (lt.x + rt.x) / 2, hz = (lt.z + rt.z) / 2; // mặt ghế, từ lưng tới sát khoeo chân
    const cap = [[lt, lc, 0.094, 0.066], [rt, rc, 0.094, 0.066], [lc, lf, 0.066, 0.045], [rc, rf, 0.066, 0.045]];
    if (this.arms) for (const s of 'LR') { const a = at(B[`${s}_Forearm`], V()), b = at(B[`${s}_Hand`], V()), c = at(B[`${s}_Finger22`], V()); cap.push([a, b, 0.036, 0.028], [b, c, 0.034, 0.018]); } // tay chạm váy thì vải lún vào, tay không chìm trong vải
    const sad = this.saddle ? (this.si ??= new THREE.Matrix4()).copy(this.saddle.matrixWorld).invert() : null;
    if (this.first || this.p[0].distanceTo(this.w[0]) > 0.6) { for (let j = 0; j < n; j++) { this.p[j].copy(this.w[j]); this.o[j].copy(this.w[j]); } }
    const steps = this.first ? 40 : clamp(Math.round(dt * 90), 1, 4), h = this.first ? 1 / 60 : dt / steps; this.first = false; const d = this.t[6], e = this.e ??= V(), c0 = this.c0 ??= at(B.Pelvis, V()).clone(), top0 = this.top0 ??= this.w.map(q => q.clone());
    for (let s = 1; s <= steps; s++) {
      for (let j = 0; j < n; j++) { const p = this.p[j], o = this.o[j], w = this.w[j], i = j % ROWS; if (i < 2) { o.copy(p); p.lerpVectors(top0[j], w, s / steps); continue; }
        e.copy(p).sub(o).multiplyScalar(Math.exp(-5.5 * h)); if (e.length() > 0.05) e.setLength(0.05); o.copy(p); p.add(e); p.y -= 9.8 * h * h * 0.8; d.copy(w).sub(p); p.addScaledVector(d, 1 - Math.exp(-h * (34 - 22 * i / ROWS))); } // kéo về nếp may sẵn của váy
      for (let it = 0; it < 3; it++) {
        for (let k = 0; k < K; k++) for (let i = 2; i < ROWS; i++) { const j = k * ROWS + i, a = this.p[j - 1], b = this.p[j]; d.copy(b).sub(a); const L = d.length() || 1e-6; b.addScaledVector(d, this.seg[j] * clamp(L / this.seg[j], 0.9, 1.03) / L - 1); }
        for (let k = 0; k < K; k++) for (let i = 2; i < ROWS; i++) { const j = k * ROWS + i, a = this.p[j], b = this.p[(j + ROWS) % n]; d.copy(b).sub(a); const L = d.length() || 1e-6, m = clamp(L, this.gap[j] * 0.55, this.gap[j] * 1.22); if (m !== L) { d.multiplyScalar((1 - m / L) * 0.5); a.add(d); b.sub(d); } }
        for (let j = 0; j < n; j++) { const i = j % ROWS; if (i < 2) continue; const p = this.p[j]; for (const [a, b, r0, r1] of cap) { d.copy(b).sub(a); const u = clamp(e.copy(p).sub(a).dot(d) / d.lengthSq(), 0, 1), R = r0 + (r1 - r0) * u + 0.014 * Math.min(1, i / 4); e.copy(a).addScaledVector(d, u); d.copy(p).sub(e); const L = d.length() || 1e-6; if (L < R) p.addScaledVector(d, R / L - 1); } if (p.y < seat && ((p.x - hx) * fx + (p.z - hz) * fz) * 2 / ff < 0.9) { p.y = seat; this.o[j].lerp(p, 0.5); } if (sad) this._saddle(p, sad); if (p.y < this.floor + 0.012) { p.y = this.floor + 0.012; this.o[j].lerp(p, 0.5); } }
      }
    }
    for (let j = 0; j < n; j++) top0[j].copy(this.w[j]); this._skin(M);
  }
  _skin(M) {
    const inv = (this.mi ??= new THREE.Matrix4()).multiplyMatrices(M, this.bind).invert(), P = this.pos.array, R = this.rest, K = this.K, n = this.p.length, q = this.q ??= this.p.map(V), dl = this.dl ??= this.p.map(V), N = this.nor.array, bi = this.bi ??= new THREE.Matrix4().copy(this.bind).invert(), v = this.e, rr = this.rr ??= this.r.map(p => p.clone().applyMatrix4(bi));
    for (let j = 0; j < n; j++) { q[j].copy(this.p[j]).applyMatrix4(inv); dl[j].copy(q[j]).sub(rr[j]); }
    for (let i = 0; i < ROWS; i++) for (let c = 0; c < COLS; c++) { const f = (c - (PER - 1) / 2) / PER + K, k = Math.floor(f), t = f - k, a = dl[(k % K) * ROWS + i], b = dl[((k + 1) % K) * ROWS + i], o = (i * COLS + c) * 3; P[o] = R[o] + a.x + (b.x - a.x) * t; P[o + 1] = R[o + 1] + a.y + (b.y - a.y) * t; P[o + 2] = R[o + 2] + a.z + (b.z - a.z) * t; }
    for (let i = 0; i < ROWS; i++) for (let c = 0; c < COLS; c++) { const c1 = c === COLS - 1 ? 1 : c + 1, c2 = c === 0 ? COLS - 2 : c - 1, A = (i * COLS + c1) * 3, B = (i * COLS + c2) * 3, D = (Math.min(ROWS - 1, i + 1) * COLS + c) * 3, U = (Math.max(0, i - 1) * COLS + c) * 3, o = (i * COLS + c) * 3, ax = P[A] - P[B], ay = P[A + 1] - P[B + 1], az = P[A + 2] - P[B + 2], bx = P[U] - P[D], by = P[U + 1] - P[D + 1], bz = P[U + 2] - P[D + 2]; v.set(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx).normalize(); N[o] = v.x; N[o + 1] = v.y; N[o + 2] = v.z; }
    if (this.flip === undefined) { const o = 6 * COLS * 3 + Math.floor(COLS / 2) * 3; this.flip = N[o + 2] < 0 ? -1 : 1; } if (this.flip < 0) for (let i = 0; i < N.length; i++) N[i] = -N[i];
    this.pos.needsUpdate = this.nor.needsUpdate = true;
  }
  /** Yên xe (hệ của người ngồi, trùng hệ của xe): vải trượt ra hai bên hoặc ra sau yên, không để yên đâm qua. */
  _saddle(p, inv) {
    const l = (this.sl ??= V()).copy(p).applyMatrix4(inv), Z0 = -0.115, Z1 = -0.402; if (l.y > 0.958 || l.y < 0.82 || l.z > Z0 || l.z < Z1) return;
    const u = (-0.13 - l.z) / 0.255, w = 0.044 + 0.062 * clamp((u - 0.32) / 0.5, 0, 1) ** 1.4; if (Math.abs(l.x) > w) return; const side = w - Math.abs(l.x), rear = l.z - Z1, up = 0.958 - l.y;
    if (up < side && up < rear) l.y = 0.958; else if (rear < side) l.z = Z1; else l.x = l.x < 0 ? -w : w; p.copy(l.applyMatrix4(this.saddle.matrixWorld));
  }
  /** Bán kính váy may sẵn ở độ cao y (hệ xương hông) theo hướng x, z; ngoài khoảng váy trả về 0. */
  hull(x, y, z) {
    const H = this.hulls ??= Array.from({ length: ROWS }, (_, i) => { const a = new Float32Array(48); let h = 0; for (let k = 0; k < this.K; k++) { const q = this.r[k * ROWS + i], b = Math.floor((Math.atan2(q.x, q.z) / Math.PI + 1) * 24) % 48; h += q.y / this.K; for (const d of [47, 0, 1]) a[(b + d) % 48] = Math.max(a[(b + d) % 48], Math.hypot(q.x, q.z)); } for (let b = 0; b < 48; b++) if (!a[b]) a[b] = a[(b + 47) % 48] || a[(b + 1) % 48]; return { a, h }; });
    if (y > H[0].h || y < H[ROWS - 1].h - 0.03) return 0; const f = ((Math.atan2(x, z) / Math.PI + 1) * 24 + 47.5) % 48, b = Math.floor(f), t = f - b, at = r => r.a[b] + (r.a[(b + 1) % 48] - r.a[b]) * t; let i = 1; while (i < ROWS - 1 && H[i].h > y) i++; const A = H[i - 1], C = H[i], v = clamp((A.h - y) / (A.h - C.h || 1e-6), 0, 1); return at(A) + (at(C) - at(A)) * v;
  }
  /** Dời cả váy theo xe hoặc cabin, để vận tốc của xe không giật váy về sau. */
  carry(d) { for (const l of [this.p, this.o, this.top0]) for (const q of l ?? []) q.add(d); }
  reset() { this.first = true; }
}

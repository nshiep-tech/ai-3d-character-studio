import * as THREE from 'three';
/** Chăn mỏng đắp từ bụng tới chân khi nằm hoặc tựa giường đọc sách. Toạ độ theo nhân vật: chân duỗi về +z, mặt nệm ở độ cao M. */
export class Blanket {
  constructor(room) {
    const M = 0.487, nx = 36, nz = 44, P = [], U = [], I = [], S = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, bump = z => 0.268 - 0.075 * S(0.5, 0.74, z) + 0.125 * S(0.7, 0.86, z) - 0.33 * S(0.9, 1.03, z), wide = z => 0.33 - 0.12 * S(0.52, 0.8, z);
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = (i / nx - 0.5) * 0.92, z = j / nz * 1.06 - 0.04, w = wide(z), k = 1 - S(w * 0.6, w * 1.45, Math.abs(x)), f = Math.sin(x * 34 + z * 9) * 0.006 + Math.sin(z * 27 - x * 11) * 0.005 + Math.sin((x + z) * 19) * 0.004; P.push(x + Math.sin(z * 13) * 0.008, Math.max(M + 0.03, M + 0.036 + Math.max(0, bump(z)) * k + f * (0.4 + k)), z); U.push(x, z); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const n = P.length / 3, N = g.attributes.normal, al = [], la = [], lb = [], q = (v, r) => Math.sqrt(v / r), c1 = new THREE.Color('#f6e4ea'), c2 = new THREE.Color('#e79fb4');
    for (let i = 0; i < n; i++) { const hem = P[i * 3 + 2] < 0.05 || Math.abs(P[i * 3]) > 0.43, c = hem ? c2 : c1, s = 0.55 + 0.45 * N.getY(i) - 0.12 * N.getX(i); al.push(Math.sqrt(c.r), Math.sqrt(c.g), Math.sqrt(c.b)); la.push(q(0.62 * s, 4), q(0.58 * s, 4), q(0.57 * s, 4), q(0.15 * s, 3)); lb.push(q(0.014 * s, 0.5), q(0.016 * s, 0.5), q(0.026 * s, 0.5), q(0.07 * s, 3)); }
    g.setAttribute('_alb', new THREE.Float32BufferAttribute(al, 3)); g.setAttribute('_la', new THREE.Float32BufferAttribute(la, 4)); g.setAttribute('_lb', new THREE.Float32BufferAttribute(lb, 4)); const m = room._mat('blanket', 'V'); m.side = THREE.DoubleSide; this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.visible = false; this.k = 0;
  }
  /** on: đang nằm hoặc đọc; kéo chăn từ phía chân lên. */
  update(dt, on, read) { this.k += ((on ? 1 : 0) - this.k) * (1 - Math.exp(-dt * (on ? 1.9 : 5))); const k = this.k, m = this.mesh; m.visible = k > 0.04; const top = read ? 0.13 : -0.03, end = 1.0; m.scale.z = Math.max(0.02, k * (end - top) / 1.06); m.position.z = end - m.scale.z * 1.02; }
}

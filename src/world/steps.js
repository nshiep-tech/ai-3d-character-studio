// Bậc thang trên các lối dốc: đá xẻ cho lối phố, thân gỗ chặn đất cho đường mòn. Mỗi bậc theo đúng cao độ mặt đất nên bàn chân không lún quá nửa bậc.
import * as THREE from 'three';
import { ROADS } from './layout.js';
import { groundHeight as g } from './terrain.js';
import { rampTexture, cloudShade } from './anime.js';
const RUN = 0.33, STEEP = 0.24;
/** Các bậc của một con đường: [x, y, z, góc, độ dốc]. */
export function treads(road) {
  const out = []; for (let i = 1; i < road.points.length; i++) { const [a, b] = road.points[i - 1], [c, d] = road.points[i], L = Math.hypot(c - a, d - b), ux = (c - a) / L, uz = (d - b) / L; for (let t = RUN / 2; t < L; t += RUN) { const x = a + ux * t, z = b + uz * t, s = (g(x + ux * 0.3, z + uz * 0.3) - g(x - ux * 0.3, z - uz * 0.3)) / 0.6; if (Math.abs(s) > STEEP) out.push([x, g(x, z), z, Math.atan2(ux, uz), s]); } } return out;
}
export function buildSteps(root) {
  const m = new THREE.Matrix4(), e = new THREE.Euler(), q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), C = new THREE.Color(), mat = new THREE.MeshToonMaterial({ gradientMap: rampTexture, vertexColors: true }); mat.onBeforeCompile = s => cloudShade(s); mat.customProgramCacheKey = () => 'steps';
  const box = new THREE.BoxGeometry(1, 1, 1).translate(0, -0.5, 0), log = new THREE.CylinderGeometry(0.5, 0.5, 1, 7).rotateZ(Math.PI / 2), stone = [], wood = [], shade = (g, f) => { const n = g.attributes.normal, c = new Float32Array(n.count * 3); for (let i = 0; i < n.count; i++) c.fill(f(n.getY(i)), i * 3, i * 3 + 3); return g.setAttribute('color', new THREE.BufferAttribute(c, 3)); }, hash = (a, b) => { const v = Math.sin(a * 12.9 + b * 78.2) * 43758.5; return v - Math.floor(v); };
  for (const r of ROADS) { if (r.kind === 'asphalt') continue; const trail = r.kind === 'trail'; for (const [i, [x, y, z, a, s]] of treads(r).entries()) { const up = Math.sign(s), w = r.width * (trail ? 0.8 : 1.02);
    if (trail) { if (i % 2) continue; wood.push([x, y + 0.05, z, a + (hash(x, z) - 0.5) * 0.12, w * (0.9 + hash(z, x) * 0.2), 0.17, 0.17, hash(x, z)]); continue; }
    const n = Math.max(1, Math.round(w / 1.25)); for (let k = 0; k < n; k++) { const o = (k + 0.5) / n * w - w / 2 + (n > 1 && i % 2 ? (k ? 0.12 : 0.05) : 0); stone.push([x + Math.cos(a) * o - Math.sin(a) * up * 0.02, y + 0.132, z - Math.sin(a) * o - Math.cos(a) * up * 0.02, a, w / n - 0.025, 0.34, RUN + 0.05, hash(x + k, z)]); } } }
  const add = (geo, list, base, vary) => { if (!list.length) return; const mesh = new THREE.InstancedMesh(geo, mat, list.length); list.forEach(([x, y, z, a, sx, sy, sz, h], i) => { mesh.setMatrixAt(i, m.compose(P.set(x, y, z), q.setFromEuler(e.set(0, a, 0)), S.set(sx, sy, sz))); mesh.setColorAt(i, C.set(base).multiplyScalar(1 - vary * h)); }); mesh.receiveShadow = mesh.castShadow = true; mesh.computeBoundingSphere(); root.add(mesh); };
  shade(box, y => (y > 0.5 ? 1 : 0.62)); shade(log, () => 1); add(box, stone, '#ddd6d0', 0.16); add(log, wood, '#94694c', 0.3);
}

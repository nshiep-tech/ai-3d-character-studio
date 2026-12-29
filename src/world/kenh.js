// Kênh đào chạy thuyền: mặt nước, hai bờ kè đá xếp, bậc xuống nước, trụ buộc thuyền, lau và diên vĩ ven bờ.
import * as THREE from 'three';
import { KENH, DOCKS, kenhGap } from './layout.js';
import { BRIDGES, inRect } from './props.js';
import { groundHeight as gh } from './terrain.js';
import { Kit, buildingMaterial } from './kit.js';
import { rng, waterMaterial } from './anime.js';
import { grassCard, grassMat } from './grass.js';
import { crag, rockMaterial } from './rock.js';
import { LITE } from './quality.js';

/** Đường tim chia đều mỗi mét, góc đã bo: [x, z, pháp tuyến x, pháp tuyến z]. */
export const kenhLine = (() => { const c = new THREE.CatmullRomCurve3(KENH.path.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal'), n = Math.ceil(c.getLength()), t = new THREE.Vector3(); return Array.from({ length: n + 1 }, (_, i) => { const p = c.getPointAt(i / n); c.getTangentAt(i / n, t); return [p.x, p.z, -t.z, t.x]; }); })();
export function buildKenh(root, inst) {
  const r = rng(811), L = KENH.level, water = waterMaterial({ deep: '#22708a', shallow: '#58b3b0', opacity: 0.9, run: false }), pos = [], idx = [], k = new Kit(), P = kenhLine.filter(p => p[0] > 50.4), end = P.at(-1);
  P.forEach(([x, z, nx, nz], i) => { pos.push(x - nx * 3.5, L - 0.006, z - nz * 3.5, x + nx * 3.5, L - 0.006, z + nz * 3.5); if (i) { const b = i * 2; idx.push(b - 2, b - 1, b, b - 1, b + 1, b); } }); { const b = pos.length / 3; pos.push(end[0] + 3.4, L - 0.006, end[1] - 3.5, end[0] + 3.4, L - 0.006, end[1] + 3.5); const e = b - 2; idx.push(e, e + 1, b, e + 1, b + 1, b); }
  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const up = new Float32Array(pos.length); for (let i = 1; i < up.length; i += 3) up[i] = 1; g.setAttribute('normal', new THREE.BufferAttribute(up, 3)); const m = new THREE.Mesh(g, water); m.material.side = THREE.DoubleSide; m.renderOrder = 1; root.add(m); }
  const TONE = ['#b9b3b4', '#a7a3aa', '#c6bfb9', '#9a98a2', '#b1a89f'], free = (x, z, d = 0) => !BRIDGES.some(b => b.axis === 'z' && /kenh/.test(b.id) && Math.abs(x - b.at) < b.half + 0.25 + d) && !DOCKS.some(q => inRect(x, z, q.slab, 0.2 + d)), rim = [], reed = [], toe = [];
  for (const s of [-1, 1]) for (let i = 0; i < P.length; i++) { const [x, z, nx, nz] = P[i], X = x + nx * s * 3.62, Z = z + nz * s * 3.62; if (x < 53.6) continue; const yaw = Math.atan2(nx, nz) * 180 / Math.PI + (s < 0 ? 180 : 0);
    k.at(x + nx * s * 3.05, 0, z + nz * s * 3.05, yaw, q => { for (let j = 2; j < 5; j++) { const o = j % 2 ? 0.25 : -0.25; q.box(1.0, 0.5, 0.55, o, -2.6 + j * 0.5, 0.2 + j * 0.03, 'plain', TONE[(i * 3 + j * 5 + (s > 0)) % 5]); } }); // tường kè ba hàng đá so le, phần chìm sâu dưới nước không ai thấy thì khỏi dựng
    if (free(X, Z)) k.at(X, 0, Z, yaw, q => q.box(1.02, 0.17 + 0.02 * Math.sin(i * 2.7), 1.28, 0, -0.1, 0, 'plain', TONE[(i * 7 + (s > 0) * 2) % 5])); // mặt kè
    if (r() < 0.5 && free(X, Z, 0.4)) rim.push({ x: x + nx * s * (4.35 + r() * 0.5), z: z + nz * s * (4.35 + r() * 0.5), s: 0.55 + r() * 0.4 }); if (Math.sin(i * 0.37 + s) > 0.45) for (let j = 0; j < 2; j++) reed.push({ x: x + nx * s * (2.5 + r() * 0.3) + r(), z: z + nz * s * (2.5 + r() * 0.3), s: 0.7 + r() * 0.5 }); if (Math.sin(i * 0.61 + s * 2) > 0.7) toe.push({ x: x + nx * s * (2.45 + r() * 0.4), z: z + nz * s * (2.45 + r() * 0.4), s: 0.3 + r() * 0.35, t: r() });
    if (i % 9 === 4 && free(X, Z, 0.8)) k.at(X, 0, Z, 0, q => { q.cyl(0.12, 0.1, 0.55, 0, 0.05, 0, '#5b5f6b', 10); q.cyl(0.15, 0.15, 0.08, 0, 0.55, 0, '#5b5f6b', 10); }); }
  for (let j = -3; j <= 3; j++) { k.box(0.6, 2.7, 1.02, end[0] + 3.35, -2.6, end[1] + j, 'plain', TONE[(j + 5) % 5]); } k.box(1.2, 0.18, 8.4, end[0] + 3.7, -0.1, end[1], 'plain', '#b9b3b4'); // cuối kênh
  const m = new THREE.Mesh(k.geometry(), buildingMaterial()); m.castShadow = m.receiveShadow = true; m.name = 'kè kênh'; root.add(m);
  const card = grassMat('reed'), put = y0 => (o, q) => { o.position.set(q.x, y0 ?? gh(q.x, q.z), q.z); o.rotation.y = q.x * 7 + q.z; o.scale.set(q.s, q.s * 1.15, q.s); };
  inst(grassCard(0.95, 0.85), card, rim.filter(q => kenhGap(q.x, q.z) > 4.25), put(), { color: (q, i) => ['#8aa35c', '#7a9a55', '#a3ad66'][i % 3], to: LITE ? 32 : 60 }); inst(grassCard(0.8, 1.15), card, reed, put(L - 0.35), { color: (q, i) => ['#6f9a58', '#86a862'][i % 2], to: LITE ? 36 : 70 });
  inst(crag(4, 0), rockMaterial(), toe, (o, q) => { o.position.set(q.x, L - 0.12, q.z); o.rotation.y = q.t * 6; o.scale.setScalar(q.s); }, {});
  return [water];
}

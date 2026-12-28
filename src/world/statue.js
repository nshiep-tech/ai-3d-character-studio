/* Tám pho tượng dọc đường vào trường. Hình nặn ở statue-form.js. */
import * as THREE from 'three';
import { rampTexture, cloudShade } from './anime.js';
import { STATUES } from './props.js';
import { SMALL, LITE } from './quality.js';

const { hypot, PI } = Math;
export const PLINTH = 1.22;
/** Ba mức chi tiết; bản mịn nhất chỉ dùng cho pho đang đứng cạnh. Việc nặn chạy ở luồng riêng nên khung hình không khựng. */
export function buildStatues(root) {
  const m = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: rampTexture, side: THREE.DoubleSide }); m.onBeforeCompile = s => cloudShade(s); m.customProgramCacheKey = () => 'world-toon-c';
  const all = STATUES.map(q => { const o = new THREE.Mesh(undefined, m); o.position.set(q.x, PLINTH, q.z); o.rotation.y = q.rot * PI / 180; o.scale.setScalar(1.06); o.castShadow = true; o.receiveShadow = false; // tự nhận bóng sẽ sinh vệt sọc trên nếp áo
     o.visible = false; o.name = 'tuong-' + q.kind; root.add(o); return { o, q, k: -1 }; }), made = new Map(), wait = new Set();
  let work = null; const keep = (key, d) => { const g = new THREE.BufferGeometry(); for (const n of ['position', 'normal', 'color']) g.setAttribute(n, new THREE.BufferAttribute(d[n], 3)); g.setIndex(new THREE.BufferAttribute(d.index, 1)); made.set(key, g); };
  const get = (kind, lod) => { const key = kind + lod; if (made.has(key) || wait.has(key)) return made.get(key); const args = [kind, [LITE ? 0.8 : 1, 0.6, 0.34][lod]]; if (!work) { work = new Worker(new URL('./statue-work.js', import.meta.url), { type: 'module' }); work.onmessage = e => keep(e.data.key, e.data.g); } wait.add(key); work.postMessage({ key, args }); };
  return { update(x, z) { if (Math.abs(x - 14) > 75 || z > 45 || z < -100) { for (const a of all) a.o.visible = false; return; } let one = null, best = 5.5; for (const a of all) { a.d = hypot(a.q.x - x, a.q.z - z) - (a.k === 0 ? 0.8 : 0); if (a.d < best) { best = a.d; one = a; } } for (const a of all) { const d = a.d, lod = a === one ? 0 : d < (SMALL ? 9 : 15) + (a.k === 1 ? 1.5 : 0) ? 1 : 2; if (lod !== a.k) { const g = get(a.q.kind, lod); if (g) { a.o.geometry = g; a.k = lod; } } a.o.visible = a.k >= 0 && d < 62; } }, all };
}

// Lưới nhẹ và đồ dùng của cư dân. Lưới gọn một lần rồi mọi người dùng chung.
import * as THREE from 'three';
import { MeshoptSimplifier } from 'meshoptimizer/simplifier';
import { toon } from '../anime.js';
const KEEP = { hair: 0.24, hairback: 0.6, body: 0.36, tops: 0.55, shoes: 0.6, skirt: 0.8, bow: 0.5, clip: 0.4 }, made = new WeakMap();
export const ready = MeshoptSimplifier.ready;
/** Bớt tam giác, giữ nguyên đỉnh nên xương, ảnh và biến hình vẫn khớp. */
export function simple(g, name) {
  const k = KEEP[name]; if (!k || !g.index) return g; if (made.has(g)) return made.get(g);
  const p = g.attributes.position, xyz = p.isInterleavedBufferAttribute || p.itemSize !== 3 || !(p.array instanceof Float32Array) ? Float32Array.from({ length: p.count * 3 }, (_, i) => p.getComponent(i / 3 | 0, i % 3)) : p.array, idx = Uint32Array.from(g.index.array);
  let [out] = MeshoptSimplifier.simplify(idx, xyz, 3, Math.floor(idx.length * k / 3) * 3, 0.02, []); if (out.length > idx.length * k * 1.3) [out] = MeshoptSimplifier.simplifySloppy(idx, xyz, 3, null, Math.floor(idx.length * k / 3) * 3, 0.02);
  const n = new THREE.BufferGeometry(); n.name = g.name; for (const a in g.attributes) n.setAttribute(a, g.attributes[a]); n.morphAttributes = g.morphAttributes; n.morphTargetsRelative = g.morphTargetsRelative; n.boundingSphere = g.boundingSphere; n.boundingBox = g.boundingBox;
  n.setIndex(new THREE.BufferAttribute(p.count < 65536 ? Uint16Array.from(out) : out, 1)); made.set(g, n); return n;
}
const mats = {}, M = c => mats[c] ??= toon(c, { side: THREE.DoubleSide }), mesh = (g, c, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(g, M(c)); m.position.set(x, y, z); return m; }, group = (...a) => { const g = new THREE.Group(); g.add(...a); return g; };
const rodOf = (r, h, c, y = 0) => mesh(new THREE.CylinderGeometry(r, r, h, 7), c, 0, y);
/** Dựng một lần, mỗi người một bản sao dùng chung lưới: người đi xa thì không sót lại gì trên card. */
const mold = {}, once = (k, fn) => (...a) => (mold[k + a] ??= fn(...a)).clone();
/** Vật cầm tay theo việc: trục y dọc cán, z ra trước mặt. */
export const HAND = {
  ReadUp: () => { const g = group(mesh(new THREE.BoxGeometry(0.1, 0.004, 0.15), '#fffdf4', -0.05, 0.004), mesh(new THREE.BoxGeometry(0.1, 0.004, 0.15), '#fffdf4', 0.05, 0.004), mesh(new THREE.BoxGeometry(0.212, 0.005, 0.156), '#4a78b8')); g.children[0].rotation.z = -0.12; g.children[1].rotation.z = 0.12; return g; },
  Fishing: () => { const g = group(rodOf(0.013, 0.36, '#8a5a34', 0.02), mesh(new THREE.CylinderGeometry(0.003, 0.009, 2.6, 6), '#c9a262', 0, 1.45)); const line = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0022, 3.4, 4).translate(0, -1.7, 0), M('#f4f6ff')); line.position.y = 2.74; line.rotation.x = -0.95; const f = mesh(new THREE.SphereGeometry(0.045, 10, 8), '#e0483c', 0, 0, 0); f.position.set(0, 2.74, 0).add(new THREE.Vector3(0, -3.4, 0).applyEuler(line.rotation)); g.add(line, f); return g; },
  Watering: () => { const g = group(mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.17, 16), '#5fa8c8', 0, -0.06), mesh(new THREE.TorusGeometry(0.075, 0.009, 6, 16, Math.PI), '#4a8aa8', 0, 0.03)); g.children[1].rotation.y = Math.PI / 2; const s = mesh(new THREE.CylinderGeometry(0.012, 0.018, 0.2, 8), '#5fa8c8', 0, 0, 0.16); s.rotation.x = 1; const h = mesh(new THREE.CylinderGeometry(0.035, 0.014, 0.04, 10), '#4a8aa8', 0, 0.06, 0.25); h.rotation.x = 1; g.add(s, h); return g; },
  Sweep: () => group(rodOf(0.012, 1.25, '#b98a54', -0.1), mesh(new THREE.ConeGeometry(0.13, 0.3, 10), '#d9b46a', 0, -0.82), rodOf(0.03, 0.05, '#a8483c', -0.68)),
  Eating: () => { const g = group(mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.032, 3), '#fffef8'), mesh(new THREE.BoxGeometry(0.034, 0.036, 0.03), '#23302a', 0, 0, -0.018)); g.rotation.x = Math.PI / 2; return group(g); },
  Write: () => rodOf(0.006, 0.06, '#ffffff', 0.02),
  Paint: () => group(rodOf(0.004, 0.2, '#c98a5a', 0.05), mesh(new THREE.ConeGeometry(0.008, 0.035, 8), '#ff7a9c', 0, 0.165)),
  Photo: () => group(mesh(new THREE.BoxGeometry(0.15, 0.078, 0.009), '#3a3a4c'), mesh(new THREE.BoxGeometry(0.138, 0.066, 0.002), '#a8dcf8', 0, 0, -0.006), mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.004, 10).rotateX(Math.PI / 2), '#8fa6b8', 0.055, 0.02, 0.006)),
};
/** Sách đặt trên đùi khi ngồi ghế. */
export const lapBook = once('lap', () => { const g = HAND.ReadUp(); g.position.set(0, 0.635, 0.27); g.rotation.x = 0.35; return g; });
/** Đồ đeo, đặt theo hệ của cả người lúc đứng thẳng: [xương, dựng hình(tâm đầu, tâm lưng)]. */
/** Phao bơi quanh ngực: vòng tròn hai màu. */
export const buoy = once('buoy', c => { const g = new THREE.Group(), m = mesh(new THREE.TorusGeometry(0.27, 0.075, 10, 28), '#ffffff'); g.add(m); for (let i = 0; i < 4; i++) { const s = mesh(new THREE.TorusGeometry(0.27, 0.0765, 10, 8, Math.PI / 4), c); s.rotation.z = i * Math.PI / 2; g.add(s); } g.rotation.x = Math.PI / 2; const o = new THREE.Group(); o.add(g); return o; });
export const GEAR = {
  straw: ['Head', () => { const g = group(mesh(new THREE.CylinderGeometry(0.095, 0.118, 0.1, 22), '#ecd08a', 0, 0.05), mesh(new THREE.CylinderGeometry(0.215, 0.225, 0.008, 28), '#e6c67a'), mesh(new THREE.CylinderGeometry(0.117, 0.12, 0.024, 22), '#c0504a', 0, 0.016)); g.scale.setScalar(1.06); return g; }, [0, 0.165, -0.012], -0.12],
  cap: ['Head', () => { const d = mesh(new THREE.SphereGeometry(0.122, 20, 10, 0, 7, 0, 1.5), '#e8604c'), v = mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.008, 18, 1, false, -1.2, 2.4), '#c84a3a', 0, 0.012, 0.07); return group(d, v); }, [0, 0.128, -0.008], -0.1],
  beret: ['Head', () => { const d = mesh(new THREE.SphereGeometry(0.135, 20, 10, 0, 7, 0, 1.6), '#a8483c', 0.02); d.scale.y = 0.5; return group(d, mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.02, 6), '#a8483c', 0.02, 0.075)); }, [0, 0.165, -0.015], -0.08],
  band: ['Head', () => { const m = mesh(new THREE.TorusGeometry(0.119, 0.008, 6, 28), '#ffffff'); m.rotation.x = Math.PI / 2; m.scale.z = 2; return group(m); }, [0, 0.122, -0.004], -0.25],
  bag: ['Spine2', () => { const b = mesh(new THREE.BoxGeometry(0.25, 0.3, 0.12, 2, 2, 2), '#3f6fa8'), p = mesh(new THREE.BoxGeometry(0.18, 0.13, 0.04), '#5a8ac0', 0, -0.06, -0.075); return group(b, p); }, [0, 0.02, -0.17], 0],
  tote: ['L_Forearm', () => { const t = mesh(new THREE.TorusGeometry(0.07, 0.006, 6, 16, Math.PI), '#c98a5a', 0, -0.2), b = mesh(new THREE.BoxGeometry(0.07, 0.2, 0.22), '#f0dcb8', 0, -0.3); t.rotation.y = Math.PI / 2; return group(t, b); }, [0.02, 0.06, 0.02], 0],
  apron: ['Pelvis', () => { const g = new THREE.CylinderGeometry(0.155, 0.21, 0.3, 14, 1, true, -0.95, 1.9), m = mesh(g, '#f6efe2', 0, -0.13, 0.0); const w = mesh(new THREE.CylinderGeometry(0.15, 0.155, 0.03, 20, 1, true), '#e8dcc4', 0, 0.03); return group(m, w); }, [0, 0.02, 0.005], 0],
};
for (const k in HAND) HAND[k] = once(k, HAND[k]);
for (const k in GEAR) GEAR[k][1] = once('gear-' + k, GEAR[k][1]);

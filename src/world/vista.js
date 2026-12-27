// Cảnh nhìn xa ngoài ranh giới đi bộ: đất và rừng ven vịnh, phố xa, đảo, chim biển và ba lớp núi. Chỉ để ngắm, không va chạm.
import * as THREE from 'three';
import { buildFuji } from './fuji.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { uTime, rng, toon } from './anime.js';
import { LEVEL, shoreline, MASTER_WORLD_LAYOUT as W } from './layout.js';
import { rawHeight } from './terrain.js';

const C = c => new THREE.Color(c), smooth = THREE.MathUtils.smoothstep, SEA = LEVEL.sea, B = W.bounds;
const flatten = g => { const n = g.index ? g.toNonIndexed() : g; n.deleteAttribute('uv'); return n; };
const box = (w, h, d, x = 0, y = 0, z = 0) => flatten(new THREE.BoxGeometry(w, h, d)).translate(x, y, z);

export function buildVista(root, groundColor) {
  const r = rng(131), dummy = new THREE.Object3D(), glow = [];
  const mesh = (geo, material) => { const m = new THREE.Mesh(geo, material); root.add(m); return m; };
  const inst = (geo, material, list, place, color) => {
    const m = new THREE.InstancedMesh(geo, material, list.length);
    list.forEach((it, i) => { dummy.position.set(0, 0, 0); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); place(dummy, it, i); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); if (color) m.setColorAt(i, C(color(it, i))); });
    m.computeBoundingSphere(); root.add(m); return m;
  };

  { // địa hình ngoài ranh giới, khớp mép với khu đi bộ
    const xs = [], zs = []; for (let x = -330; x <= 330; x += 6) xs.push(x); for (let z = B.z[0] - 156; z < B.z[0]; z += 6) zs.push(z); for (let z = B.z[0]; z < B.z[1]; z += 4) zs.push(z); for (let z = B.z[1]; z <= 260; z += 6) zs.push(z);
    const pos = [], col = [], idx = [], c = new THREE.Color(); for (const z of zs) for (const x of xs) { pos.push(x, rawHeight(x, z) - 0.03, z); groundColor(x, z, c); col.push(c.r, c.g, c.b); }
    const n = xs.length; for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < n - 1; i++) { if (xs[i] >= B.x[0] && xs[i + 1] <= B.x[1] && zs[j] >= B.z[0] && zs[j + 1] <= B.z[1]) continue; const a = j * n + i, b = a + n; if (Math.max(pos[a * 3 + 1], pos[b * 3 + 1], pos[a * 3 + 4], pos[b * 3 + 4]) < SEA - 2.6) continue; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); mesh(g, toon('#ffffff', { vertexColors: true })); }

  // ---- phố xa: hộp và mái đơn giản, sáng đèn khi tối
  const houses = [], clusters = [[-150, -10, 34, 44, 34], [150, 0, 34, 44, 34], [-20, -98, 110, 16, 46], [-150, 72, 30, 22, 14], [150, 76, 30, 24, 14]];
  for (const [cx, cz, rx, rz, n] of clusters) for (let k = 0, t = 0; k < n && t < n * 20; t++) { const x = cx + (r() * 2 - 1) * rx, z = cz + (r() * 2 - 1) * rz, y = rawHeight(x, z);
    if ((Math.abs(x) < 114 && z > -80) || y < SEA + 1.4 || Math.abs(x - 46) < 11 || houses.some(h => Math.hypot(h.x - x, h.z - z) < 9)) continue; houses.push({ x, y, z, a: (r() - 0.5) * 0.4, w: 6 + r() * 3, d: 5.5 + r() * 2, h: r() > 0.45 ? 5.6 : 3, wall: Math.floor(r() * 5), roof: Math.floor(r() * 6) }); k++; }
  const at = (o, h) => { o.position.set(h.x, h.y, h.z); o.rotation.y = h.a; }, hip = (() => { const g = new THREE.ConeGeometry(0.7072, 1, 4, 1).rotateY(Math.PI / 4).translate(0, 0.5, 0); return flatten(g); })();
  inst(box(1, 1, 1, 0, 0.5, 0), toon('#ffffff'), houses, (o, h) => { at(o, h); o.position.y -= 1.5; o.scale.set(h.w, h.h + 1.5, h.d); }, h => ['#fffaf0', '#fbe9cf', '#e8f0f6', '#f8ded6', '#eee6d8'][h.wall]);
  inst(hip, toon('#ffffff'), houses, (o, h) => { at(o, h); o.position.y += h.h; o.scale.set(h.w + 1.4, 2, h.d + 1.4); }, h => ['#5a6a8e', '#4e5a78', '#66769a', '#505f70', '#9a5646', '#5b6e8c'][h.roof]);
  const pane = toon('#6f9cc8', { emissive: '#ffc070', emissiveIntensity: 0 }); glow.push(pane);
  const windows = houses.flatMap(h => [1, -1].flatMap(s => [-0.24, 0.24].flatMap(dx => (h.h > 4 ? [1.4, 4.1] : [1.4]).map(dy => ({ ...h, dx, dy, s })))));
  inst(box(1, 1, 0.12), pane, windows, (o, w) => { const c = Math.cos(w.a), s = Math.sin(w.a), lx = w.dx * w.w, lz = w.s * (w.d / 2 + 0.02); o.position.set(w.x + lx * c + lz * s, w.y + w.dy, w.z - lx * s + lz * c); o.rotation.y = w.a; o.scale.set(w.w * 0.24, 1.1, 1); });

  // ---- rừng xa: tán khối mềm
  { const g = new THREE.IcosahedronGeometry(1, 1), v = g.attributes.position; for (let i = 0; i < v.count; i++) { const x = v.getX(i), y = v.getY(i), z = v.getZ(i), k = 1 + 0.16 * Math.sin(x * 7) * Math.sin(y * 6 + 1) * Math.sin(z * 8); v.setXYZ(i, x * k, y * k, z * k); } g.computeVertexNormals(); const blob = flatten(g), n = blob.attributes.position.count, col = []; for (let i = 0; i < n; i++) { const t = 0.72 + 0.32 * smooth(blob.attributes.position.getY(i), -0.6, 0.9); col.push(t, t, t); } blob.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const tree = []; for (let i = 0; i < 9000 && tree.length < 620; i++) { const x = (r() * 2 - 1) * 320, z = -215 + r() * 440, y = rawHeight(x, z), edge = Math.max(Math.abs(x) - 108, -74 - z); if (edge < 2 || y < SEA + 1.2 || z > shoreline(x) - 12 || Math.abs(x - 46) < 10 && z < 0 || houses.some(h => Math.hypot(h.x - x, h.z - z) < 7.5)) continue; tree.push({ x, y, z, s: 2 + r() * 1.7 }); }
    inst(blob, toon('#ffffff', { vertexColors: true }), tree, (o, t) => { o.position.set(t.x, t.y + t.s * 0.75, t.z); o.rotation.y = t.x; o.scale.set(t.s, t.s * 1.1, t.s); }, (t, i) => ['#5fae58', '#74c058', '#4b9a5c', '#8bcf5e', '#ffc0d6'][i % 19 === 0 ? 4 : i % 4]); }

  // ---- chim biển
  const wing = new THREE.BufferGeometry(); wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, -1.1, 0.35, -0.2, -0.15, 0, 0.35, 0, 0, 0, 0.15, 0, 0.35, 1.1, 0.35, -0.2], 3));
  const gullMat = new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide });
  const gulls = Array.from({ length: 9 }, (_, i) => { const m = mesh(wing, gullMat); m.userData = { cx: -60 + r() * 130, cz: 82 + r() * 50, rad: 10 + r() * 22, y: 7 + r() * 9, sp: 0.12 + r() * 0.1, ph: i * 2.3 }; return m; });

  // ---- đảo xa và ba lớp núi (tô sẵn sáng tối, xa thì ngả xanh)
  const ranges = [];
  const range = (cx, cz, r0, depth, height, seed, sunlit, dark, haze, from = 0, to = Math.PI * 2) => {
    const q = rng(seed), phase = [q() * 6, q() * 6, q() * 6, q() * 6], NA = 220, NR = 10, pos = [], col = [], idx = [];
    const crest = a => 0.62 + 0.2 * Math.sin(a * 3 + phase[0]) + 0.12 * Math.sin(a * 7 + phase[1]) + 0.05 * Math.sin(a * 19 + phase[2]);
    for (let i = 0; i <= NA; i++) {
      const t = i / NA, a = from + (to - from) * t, full = to - from > 6, south = full ? smooth(Math.cos(a), 0.2, 0.75) : 0, taper = full ? 1 : Math.sin(Math.PI * t) ** 0.6;
      for (let j = 0; j <= NR; j++) {
        const u = j / NR, rad = r0 + u * depth, spur = 1 + 0.35 * Math.sin(a * 29 + u * 9 + phase[3]) * Math.sin(Math.PI * u), y = Math.max(0, Math.sin(Math.PI * u)) ** 1.3 * height * crest(a) * spur * (1 - south) * taper - 12 * (south + (j % NR === 0 ? 1 : 0));
        pos.push(cx + Math.sin(a) * rad, y, cz + Math.cos(a) * rad);
      }
    }
    for (let i = 0; i < NA; i++) for (let j = 0; j < NR; j++) { const k = i * (NR + 1) + j; idx.push(k, k + 1, k + NR + 1, k + 1, k + NR + 2, k + NR + 1); }
    let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); g = g.toNonIndexed();
    const p = g.attributes.position, n = g.attributes.normal, light = new THREE.Vector3(0.5, 0.7, 0.35).normalize(), v = new THREE.Vector3();
    for (let i = 0; i < p.count; i += 3) {
      v.set(n.getX(i), n.getY(i), n.getZ(i)); if (v.y < 0) v.negate();
      for (let k = 0; k < 3; k++) { v.set(n.getX(i + k), n.getY(i + k), n.getZ(i + k)); if (v.y < 0) v.negate(); const c = C(dark).lerp(C(sunlit), smooth(v.dot(light), 0.55, 0.92)); const h = THREE.MathUtils.clamp(p.getY(i + k) / height, 0, 1), m = c.clone().lerp(C('#bfe0ff'), haze + (1 - h) * 0.22); col.push(m.r, m.g, m.b); }
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const m = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false }); mesh(g, m); ranges.push({ m, far: haze });
  };
  range(0, 0, 215, 130, 34, 41, '#86c46a', '#3f8468', 0.08);
  range(0, 0, 330, 200, 72, 77, '#6fb58c', '#366c86', 0.25);
  range(0, 0, 560, 280, 135, 12, '#8fb6e4', '#5a7cbc', 0.45);
  range(-40, -60, 640, 70, 20, 5, '#8fb7d8', '#6f97c8', 0.5, -0.62, 0.42); // dải bờ bên kia vịnh, dưới chân núi Phú Sĩ
  const fuji = buildFuji(root, uTime);
  for (const [x, z, rad, h, s] of [[-150, 330, 10, 16, 5], [150, 430, 30, 30, 9], [60, 560, 40, 22, 3]]) { const g = new THREE.ConeGeometry(rad * 2.2, h, 14, 3), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + 0.3 * Math.sin(p.getX(i) * 0.3 + p.getZ(i) * 0.5 + s); p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k); } g.computeVertexNormals(); mesh(g.translate(x, SEA + h / 2 - 1, z), toon('#6fa3a0')); }

  return {
    setTime(tm) { fuji(tm); for (const g of glow) g.emissiveIntensity = tm.glow; for (const q of ranges) q.m.color.set('#ffffff').lerp(C(tm.low), tm.glow * (0.3 + q.far * 0.5)).multiplyScalar(tm.moon ? 0.2 : tm.night ? 0.4 : 1); },
    update() { for (const g of gulls) { const d = g.userData, a = uTime.value * d.sp + d.ph; g.position.set(d.cx + Math.cos(a) * d.rad, d.y + Math.sin(a * 3) * 0.6, d.cz + Math.sin(a) * d.rad); g.rotation.y = -a; g.scale.y = 0.4 + Math.abs(Math.sin(uTime.value * 4 + d.ph)) * 1.4; } },
  };
}

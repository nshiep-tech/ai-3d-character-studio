// Cảnh nhìn xa ngoài ranh giới đi bộ: đất và rừng ven vịnh, phố xa, đảo, chim biển và ba lớp núi. Chỉ để ngắm, không va chạm.
import * as THREE from 'three';
import { buildFuji } from './fuji.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { uTime, rng, toon, foliage, leafTexture, crown, ball } from './anime.js';
import { Kit, buildingMaterial, roofMaterial } from './kit.js';
import { island, gullGeometry, gullMaterial } from './shapes.js';
import { LITE, SMALL } from './quality.js';
import { LEVEL, shoreline, MASTER_WORLD_LAYOUT as W } from './layout.js';
import { rawHeight } from './terrain.js';

const C = c => new THREE.Color(c), smooth = THREE.MathUtils.smoothstep, SEA = LEVEL.sea, B = W.bounds;
const flatten = g => { const n = g.index ? g.toNonIndexed() : g; n.deleteAttribute('uv'); return n; };

export function buildVista(root, groundColor) {
  const r = rng(131), dummy = new THREE.Object3D();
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
  const houses = [], clusters = [[-150, -10, 34, 44, 34], [216, 0, 20, 50, 22], [-20, -98, 110, 16, 46], [-150, 72, 30, 22, 14], [222, 70, 20, 24, 9]];
  for (const c of clusters) for (let k = 0, t = 0, [cx, cz, rx, rz, n] = c; k < n && t < n * 20; t++) { const x = cx + (r() * 2 - 1) * rx, z = cz + (r() * 2 - 1) * rz, y = rawHeight(x, z);
    if ((x > -114 && x < 196 && z > -80) || y < SEA + 1.4 || Math.abs(x - 46) < 11 || houses.some(h => Math.hypot(h.x - x, h.z - z) < 9)) continue; houses.push({ c, x, y, z, a: (r() - 0.5) * 0.4, w: 6 + r() * 3, d: 5.5 + r() * 2, h: r() > 0.45 ? 5.6 : 3, wall: Math.floor(r() * 5), roof: Math.floor(r() * 6) }); k++; }
  // mỗi cụm một lưới: tường vữa, chân ốp gỗ, cửa kính, mái ngói cong, hiên trước
  const wallM = buildingMaterial(), roofM = roofMaterial(), WALLS = ['#fffaf0', '#fbecd8', '#eef3f8', '#f9e4dd', '#f1ebe0'], TILE = ['#7b8bb0', '#c07a5c', '#717f9c', '#6f9aa0', '#a8705c', '#8d92ab'];
  const farHouse = (k, h) => k.at(h.x, h.y, h.z, h.a * 57.3, q => { const F = 2.8, two = h.h > 4, f = h.d / 2, wall = WALLS[h.wall], roof = TILE[h.roof], s = h.roof % 2 ? 1 : -1, w2 = h.w - 1, d2 = h.d - 1;
    q.box(h.w, F + 1.5, h.d, 0, -1.5, 0, 'plaster', wall); q.box(h.w + 0.06, 0.9, h.d + 0.06, 0, 0, 0, 'siding', '#e6cdb8', 2);
    const pane = (u, x, y, z, w, t, name = 'window') => u.quad([x - w / 2, y, z + 0.05], [x + w / 2, y, z + 0.05], [x + w / 2, y + t, z + 0.05], [x - w / 2, y + t, z + 0.05], name);
    for (const a of [0, 180]) q.at(0, 0, 0, a, u => { pane(u, s * h.w * 0.23, 0.6, f, 2, 1.7); a ? pane(u, -s * h.w * 0.23, 0.95, f, 1.5, 1.1) : pane(u, -s * h.w * 0.23, 0.05, f, 1.1, 2.05, 'door'); if (two) for (const e of [-1, 1]) pane(u, e * w2 * 0.24, F + 1, d2 / 2, 1.6, 1.25); });
    for (const a of [90, -90]) q.at(0, 0, 0, a, u => { pane(u, 0, 0.95, h.w / 2, 1.4, 1.15); if (two) pane(u, 0, F + 1, w2 / 2, 1.4, 1.15); });
    q.box(1.9, 0.1, 1, -s * h.w * 0.23, 2.3, f + 0.5, 'plain', '#5a5570');
    if (two) { q.hip(h.w, h.d, F, 0.7, 0.5, roof); q.box(w2, F, d2, 0, F, 0, 'plaster', wall); } const y = two ? F * 2 : F, w = two ? w2 : h.w, d = two ? d2 : h.d; h.wall % 2 ? q.gable(w, d, y, 1.9, 0.55, roof, wall) : q.hip(w, d, y, 1.6, 0.65, roof); });
  for (const c of clusters) { const k = new Kit(true), list = houses.filter(h => h.c === c); if (!list.length) continue; for (const h of list) farHouse(k, h); const m = mesh(k.geometry(), [wallM, roofM]); m.geometry.computeBoundingSphere(); }

  // ---- rừng xa: tán lá thật như cây gần nhưng thưa tấm hơn, có thân
  { const tree = []; for (let i = 0; i < 9000 && tree.length < (LITE ? 380 : 620); i++) { const x = (r() * 2 - 1) * 320, z = -215 + r() * 440, y = rawHeight(x, z), edge = Math.max(-108 - x, x - B.x[1], -74 - z); if (edge < 2 || y < SEA + 1.2 || z > shoreline(x) - 12 || Math.abs(x - 46) < 10 && z < 0 || houses.some(h => Math.hypot(h.x - x, h.z - z) < 6.5)) continue; tree.push({ x, y, z, s: 0.95 + r() * 0.75, k: i % 19 === 0 ? 'blossom' : r() < 0.24 ? 'needle' : 'leaf' }); }
    const puff = [ball(0, 3.2, 0, 1.9, 1.5), ball(1.2, 2.6, 0.5, 1.4, 1.1), ball(-1.2, 2.7, -0.4, 1.4, 1.2), ball(0.1, 4.4, 0, 1.2, 1)], round = q => puff[Math.floor(q() * 4)](q), spire = q => { const t = q() ** 1.2, a = q() * 6.28, d = (1 - t * 0.9) * 1.7 * Math.sqrt(q()); return [[Math.cos(a) * d, 1 + t * 5.4, Math.sin(a) * d], [0, 0.6 + t * 5.4, 0]]; };
    const put = (o, t) => { o.position.set(t.x, t.y - 0.1, t.z); o.rotation.y = t.x; o.scale.setScalar(t.s); };
    for (const [k, shape, tint] of [['leaf', round, ['#8fd06a', '#abdc74', '#74bf6a', '#9ad67c']], ['needle', spire, ['#3b9a62', '#4aa867']], ['blossom', round, ['#ffc6da', '#ffb3cf']]]) { const m = foliage(leafTexture(k)); if (k === 'blossom') m.emissive.set('#8a4a62'); const l = tree.filter(t => t.k === k); if (l.length) inst(crown(LITE ? 18 : SMALL ? 20 : 44, LITE ? 2.3 : SMALL ? 2.25 : 1.6, shape, 51), m, l, put, (t, i) => tint[i % tint.length]); }
    inst(flatten(new THREE.CylinderGeometry(0.12, 0.24, 3, 5, 1, true)).translate(0, 1.3, 0), toon('#8a6248'), tree, put); }

  // ---- chim biển
  const flock = Array.from({ length: LITE ? 8 : 16 }, (_, i) => ({ cx: -52 + r() * 150, cz: 78 + r() * 46, rad: 9 + r() * 24, y: 8 + r() * 11, sp: (0.13 + r() * 0.1) * (i % 3 ? 1 : -1), ph: i * 2.3 })), gg = gullGeometry(), gulls = new THREE.InstancedMesh(gg, gullMaterial(), flock.length); gg.setAttribute('ph', new THREE.InstancedBufferAttribute(new Float32Array(flock.map(d => d.ph)), 1)); gulls.frustumCulled = false; gulls.name = 'gulls'; root.add(gulls);

  // ---- máy bay nhỏ màu đỏ kéo vệt trắng ngang trời
  const plane = new THREE.Group(); { const part = (g, c) => plane.add(new THREE.Mesh(g, toon(c, { fog: false }))); part(new THREE.CapsuleGeometry(0.62, 4.2, 4, 10).rotateZ(Math.PI / 2), '#f0453c'); part(new THREE.BoxGeometry(1.3, 0.14, 8.4).translate(0.5, 0.5, 0), '#f0453c'); part(new THREE.BoxGeometry(0.7, 0.1, 3).translate(-2.4, 0.3, 0), '#ffffff'); part(new THREE.BoxGeometry(0.8, 1.3, 0.1).translate(-2.4, 0.9, 0), '#ffffff'); part(new THREE.SphereGeometry(0.55, 10, 8).translate(0.6, 0.55, 0), '#7fb8e0');
    const N = 40, p = [], a = [], ix = []; for (let i = 0; i <= N; i++) { const t = i / N; for (const s of [-1, 1]) { p.push(-3 - t * 150, s * (0.12 + 1.5 * t), 0); a.push((1 - t) ** 1.3 * 0.95); } if (i) { const q = i * 2; ix.push(q - 2, q, q - 1, q - 1, q, q + 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('a', new THREE.Float32BufferAttribute(a, 1)); g.setIndex(ix);
    plane.add(new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'attribute float a; varying float vA; void main() { vA = a; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying float vA; void main() { gl_FragColor = vec4(1., 1., 1., vA); }' }))); root.add(plane); }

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
    const m = mistMaterial(height, haze); mesh(g, m).renderOrder = -0.9 + (0.45 - haze) * 0.5; ranges.push({ m, far: haze });
  };
  range(0, 0, 215, 130, 34, 41, '#86c46a', '#3f8468', 0.08);
  range(0, 0, 330, 200, 72, 77, '#6fb58c', '#366c86', 0.25);
  range(0, 0, 560, 280, 135, 12, '#8fb6e4', '#5a7cbc', 0.45);
  range(-40, -60, 640, 70, 20, 5, '#8fb7d8', '#6f97c8', 0.5, -0.62, 0.42); // dải bờ bên kia vịnh, dưới chân núi Phú Sĩ
  const fuji = buildFuji(root, uTime);
  const rockIsle = toon('#ffffff', { vertexColors: true }); for (const [x, z, rad, h, s] of [[-150, 330, 24, 17, 5], [-128, 352, 9, 7, 2], [150, 430, 62, 30, 9], [60, 560, 74, 22, 3]]) mesh(island(rad, h, s), rockIsle).position.set(x, SEA - 0.3, z);

  return {
    setTime(tm) { fuji(tm); gulls.visible = plane.visible = !tm.night; for (const q of ranges) { q.m.uniforms.uTint.value.set('#ffffff').lerp(C(tm.low), tm.glow * (0.3 + q.far * 0.5)).multiplyScalar(tm.moon ? 0.2 : tm.night ? 0.4 : 1); q.m.uniforms.uMist.value.set(tm.low).lerp(C(tm.mid), 0.22); } },
    update() { { const u = (uTime.value * 9 + 330) % 760 - 330; plane.position.set(u, 84 + u * 0.05, 215); plane.rotation.z = 0.05; } flock.forEach((d, i) => { const a = uTime.value * d.sp + d.ph; dummy.position.set(d.cx + Math.cos(a) * d.rad, d.y + Math.sin(a * 3) * 0.8, d.cz + Math.sin(a) * d.rad); dummy.rotation.set(0, -a + (d.sp < 0 ? Math.PI : 0), d.sp < 0 ? -0.22 : 0.22, 'YXZ'); dummy.scale.setScalar(1.15); dummy.updateMatrix(); gulls.setMatrixAt(i, dummy.matrix); }); gulls.instanceMatrix.needsUpdate = true; dummy.rotation.order = 'XYZ'; },
  };
}

/** Núi xa: đỉnh chìm dần vào sương, chân núi có dải mù trôi chậm. */
function mistMaterial(height, far) {
  return new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, fog: false, uniforms: { uTint: { value: C('#fff') }, uMist: { value: C('#c3ecff') }, uH: { value: height }, uFar: { value: far }, uTime },
    vertexShader: 'attribute vec3 color; varying vec3 vC, vP; void main() { vC = color; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform vec3 uTint, uMist; uniform float uH, uFar, uTime; varying vec3 vC, vP;
      float h1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + 1.), f.x), f.y); }
      void main() { float a = atan(vP.x, vP.z) * 14., h = vP.y / uH, q = n(vec2(a + uTime * .012, h * 3.)) * .6 + n(vec2(a * 2.7 - uTime * .01, h * 7.)) * .4 - .5;
        float top = smoothstep(.38, .92, h + q * .55), base = smoothstep(.30, .02, h + q * .3) * uFar;
        vec3 c = mix(vC * uTint, uMist, clamp(top * (.55 + uFar) + base, 0., .94));
        gl_FragColor = vec4(c, 1. - smoothstep(.55, 1.02, h + q * .5) * (.78 + uFar * .45));
        #include <colorspace_fragment>
      }` });
}

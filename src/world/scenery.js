// Cảnh ngoài trời kiểu hoạt hình: đất cỏ vẽ tay, cây tán lá, cỏ và hoa lay theo gió, ao, biển xa, cửa giữa ao.
// Vật lặp lại dùng InstancedMesh; mọi texture và hình đều sinh bằng code.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MASTER_WORLD_LAYOUT as W, ROADS, PLAZAS, RESERVED, WATER, moduleById } from './layout.js';
import { groundHeight as gh, STEP } from './terrain.js';
import { TREES, LAMPS, PAVILIONS, TORII, BRIDGES, SEASONS, DOOR, RUINS, roadGap, moduleRects } from './props.js';
import { uTime, rng, toon, paint, leafTexture, foliage, crown, ball, grassTuft, grassMaterial, waterMaterial, softDot } from './anime.js';
import { buildVista } from './vista.js';

const C = c => new THREE.Color(c);
const flatten = g => { const n = g.index ? g.toNonIndexed() : g; n.deleteAttribute('uv'); return n; };
const box = (w, h, d, x = 0, y = 0, z = 0) => flatten(new THREE.BoxGeometry(w, h, d)).translate(x, y, z);
const merge = l => mergeGeometries(l, false);

export function buildScenery(scene) {
  const root = new THREE.Group(); root.name = 'scenery'; scene.add(root);
  const glow = [], waters = [], dummy = new THREE.Object3D(), r = rng(5), B = W.bounds, lot = RESERVED[0];
  const mesh = (geo, material, { cast = true, recv = true, parent = root } = {}) => { const m = new THREE.Mesh(geo, material); m.castShadow = cast; m.receiveShadow = recv; parent.add(m); return m; };
  const inst = (geo, material, list, place, { color, cast = true, recv = true, parent = root } = {}) => {
    if (!list.length) return null; const m = new THREE.InstancedMesh(geo, material, list.length);
    list.forEach((it, i) => { dummy.position.set(0, 0, 0); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); place(dummy, it, i); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); if (color) m.setColorAt(i, C(color(it, i))); });
    m.castShadow = cast; m.receiveShadow = recv; m.computeBoundingSphere(); parent.add(m); return m;
  };
  const inside = (x, z, q, p = 0) => x > q.x[0] - p && x < q.x[1] + p && z > q.z[0] - p && z < q.z[1] + p;
  const free = (x, z, pad = 0.3) => roadGap(x, z) > pad && gh(x, z) > -0.05 && ![...moduleRects, ...RESERVED, ...PLAZAS].some(q => inside(x, z, q, pad));

  // ---- mặt đất: một tấm tranh vẽ phủ cả khu thử
  const spanX = B.x[1] - B.x[0], spanZ = B.z[1] - B.z[0];
  const blots = (g, w, h, n, colors, rad, seed) => { const q = rng(seed); for (let i = 0; i < n; i++) { g.fillStyle = colors[Math.floor(q() * colors.length)]; g.beginPath(); g.ellipse(q() * w, q() * h, rad * (0.4 + q()), rad * (0.25 + q() * 0.6), q() * 3, 0, 6.28); g.fill(); } };
  const soil = paint(1024, 1024, (g, w, h) => {
    g.fillStyle = '#7fc055'; g.fillRect(0, 0, w, h);
    g.globalAlpha = 0.38; blots(g, w, h, 420, ['#97d15c', '#69ad4c', '#8ac951', '#b3da63'], 34, 3);
    g.globalAlpha = 0.6; blots(g, w, h, 5200, ['#a8dc62', '#5fa246', '#c4e574'], 3.4, 11); g.globalAlpha = 1;
    const X = x => (x - B.x[0]) / spanX * w, Z = z => (z - B.z[0]) / spanZ * h, p = WATER.pond;
    for (const [s, c] of [[1.16, '#cdbb8a'], [1.0, '#8f9a7a'], [0.7, '#56706a']]) { g.fillStyle = c; g.beginPath(); g.ellipse(X(p.x), Z(p.z), p.rx * s / spanX * w, p.rz * s / spanZ * h, 0, 0, 6.28); g.fill(); }
    g.save(); g.beginPath(); g.rect(X(lot.x[0]), Z(lot.z[0]), X(lot.x[1]) - X(lot.x[0]), Z(lot.z[1]) - Z(lot.z[0])); g.clip();
    g.fillStyle = '#d3bd8c'; g.fillRect(0, 0, w, h); g.globalAlpha = 0.5; blots(g, w, h, 2600, ['#c4a873', '#e3d0a2', '#b79c6b', '#9fb25c'], 6, 23); g.restore(); g.globalAlpha = 1;
  });
  {
    const g = new THREE.PlaneGeometry(spanX, spanZ, spanX / STEP, spanZ / STEP).rotateX(-Math.PI / 2), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, gh(p.getX(i), p.getZ(i)));
    g.computeVertexNormals(); mesh(g, toon('#ffffff', { map: soil }), { cast: false });
  }
  const vista = buildVista(root); waters.push(...vista.waters);
  { // đất ngoài ranh giới (phía nam do cảnh bờ biển đảm nhiệm), hàng rào gỗ sơn trắng
    const g = [], edge = (x, z, w, d) => g.push(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(x, -0.02, z)), [x0, x1] = B.x, [z0, z1] = B.z, E = 700;
    edge(0, z0 - E / 2, x1 - x0 + 2 * E, E);
    for (const x of [x0 - E / 2, x1 + E / 2]) edge(x, (z0 + z1) / 2, E, z1 - z0);
    mesh(merge(g), toon('#7dbb55'), { cast: false, recv: false });
    const wall = [], cap = [], rail = [], q = rng(83), L = x1 - x0;
    for (let t = x0; t < x1; t += 0.9) for (const [x, z, ax] of [[t + 0.45, z0, 1], [t + 0.45, z1, 1], [x0, t + 0.45, 0], [x1, t + 0.45, 0]]) wall.push(box(ax ? 0.86 : 0.34, 0.3 + q() * 0.12, ax ? 0.34 : 0.86, x, 0.17, z));
    for (let t = x0; t <= x1; t += 3) for (const [x, z] of [[t, z0], [t, z1], [x0, t], [x1, t]]) cap.push(box(0.1, 0.6, 0.1, x, 0.65, z));
    rail.push(box(L, 0.08, 0.1, 0, 0.95, z0), box(L, 0.08, 0.1, 0, 0.95, z1), box(0.1, 0.08, L, x0, 0.95, 0), box(0.1, 0.08, L, x1, 0.95, 0));
    mesh(merge(wall), toon('#b3b4b8'), { cast: false }); mesh(merge([...cap, ...rail]), toon('#6e503c'), { cast: false });
  }

  // ---- đường lát đá và đường đất, bám theo địa hình
  const ribbon = (pts, width, lift) => {
    const p = [], uv = [], idx = [];
    for (let s = 1; s < pts.length; s++) {
      const [a, b] = [pts[s - 1], pts[s]], len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (!len) continue; const ux = (b[0] - a[0]) / len, uz = (b[1] - a[1]) / len, n = Math.ceil(len), m = Math.max(2, Math.ceil(width)), base = p.length / 3, ext = width / 2;
      for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const t = -ext + (len + 2 * ext) * i / n, o = width * (j / m - 0.5), x = a[0] + ux * t - uz * o, z = a[1] + uz * t + ux * o; p.push(x, gh(x, z) + lift, z); uv.push(x / 2.4, z / 2.4); }
      for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const q = base + i * (m + 1) + j; idx.push(q, q + 1, q + m + 1, q + 1, q + m + 2, q + m + 1); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  };
  const stones = paint(256, 256, g => { const q = rng(31); g.fillStyle = '#b7b3b4'; g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 8; y++) for (let x = -1; x < 6; x++) { const v = q(); g.fillStyle = ['#d9d5cd', '#cfcac6', '#e2ddd2', '#c8c6c8'][Math.floor(v * 4)]; g.beginPath(); g.roundRect(x * 48 + (y % 2) * 24 + 2, y * 32 + 2, 43, 27, 7); g.fill(); } }, { repeat: true });
  const earth = paint(256, 256, (g, w, h) => { g.fillStyle = '#d6bd8b'; g.fillRect(0, 0, w, h); blots(g, w, h, 500, ['#c8ab77', '#e6d2a4', '#bda06f'], 5, 41); }, { repeat: true });
  const trail = new Set(['viewpoint-path']);
  for (const [isTrail, map, lift] of [[true, earth, 0.035], [false, stones, 0.045]]) {
    const list = ROADS.filter(q => trail.has(q.id) === isTrail);
    mesh(merge(list.flatMap(q => q.points.slice(1).map((b, i) => ribbon([q.points[i], b], q.width, lift)))), toon('#ffffff', { map, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), { cast: false });
  }
  mesh(merge(PLAZAS.map(a => flatten(new THREE.PlaneGeometry(a.x[1] - a.x[0], a.z[1] - a.z[0])).rotateX(-Math.PI / 2).translate((a.x[0] + a.x[1]) / 2, 0.05, (a.z[0] + a.z[1]) / 2))), toon('#ded7c8'), { cast: false });
  { const [x0, x1] = lot.x, [z0, z1] = lot.z, posts = [[x0, z0], [x1, z0], [x0, z1], [x1, z1], [(x0 + x1) / 2, z0], [(x0 + x1) / 2, z1]];
    mesh(merge(posts.map(([x, z]) => box(0.14, 0.7, 0.14, x, 0.35, z))), toon('#b98a55'));
    mesh(merge([box(x1 - x0, 0.02, 0.02, (x0 + x1) / 2, 0.55, z0), box(x1 - x0, 0.02, 0.02, (x0 + x1) / 2, 0.55, z1), box(0.02, 0.02, z1 - z0, x0, 0.55, (z0 + z1) / 2), box(0.02, 0.02, z1 - z0, x1, 0.55, (z0 + z1) / 2)]), toon('#ffd34d'), { cast: false }); }

  // ---- ao và đá quanh bờ
  const p = WATER.pond;
  { const pond = waterMaterial({ deep: '#14668f', shallow: '#4fb4c8', opacity: 0.8 }); waters.push(pond);
    mesh(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2).scale(p.rx, 1, p.rz).translate(p.x, p.level, p.z), pond, { cast: false, recv: false });
    const rocks = []; for (let a = 0; a < 6.28; a += 0.23) { const x = p.x + Math.cos(a) * p.rx * (0.99 + r() * 0.06), z = p.z + Math.sin(a) * p.rz * (0.99 + r() * 0.06); if (roadGap(x, z) > 0.1 && Math.hypot(x - p.x, z - (p.z - p.rz)) > 1.5) rocks.push({ x, z, s: 0.14 + r() * 0.22 }); }
    inst(flatten(new THREE.IcosahedronGeometry(1, 0)), toon('#aab0b8'), rocks, (o, k) => { o.position.set(k.x, Math.max(gh(k.x, k.z), p.level) + k.s * 0.25, k.z); o.rotation.set(k.s * 9, k.x, k.s * 5); o.scale.set(k.s * 1.4, k.s * 0.8, k.s); });
    const pads = []; for (let i = 0; i < 16; i++) { const a = r() * 6.28, d = 0.35 + r() * 0.45, x = p.x + Math.cos(a) * p.rx * d, z = p.z + Math.sin(a) * p.rz * d; if (Math.abs(x - p.x) > 2) pads.push({ x, z, s: 0.18 + r() * 0.2 }); }
    inst(flatten(new THREE.CircleGeometry(1, 12, 0.3, 5.8)).rotateX(-Math.PI / 2), toon('#4fa35a'), pads, (o, k) => { o.position.set(k.x, p.level + 0.012, k.z); o.rotation.y = k.x * 7; o.scale.setScalar(k.s); }, { cast: false }); }

  // ---- lối đá ra cửa
  for (const b of BRIDGES) mesh(merge(b.slabs.flatMap((s, i) => [box(s.x[1] - s.x[0] - (i % 2) * 0.16, 0.14, 0.86, b.at + (i % 2 ? 0.06 : -0.04), s.y - 0.07, (s.z[0] + s.z[1]) / 2), box(0.3, 1.2, 0.3, b.at, -0.7, (s.z[0] + s.z[1]) / 2)])), toon('#c9c6bd'));

  // ---- cây: tán nhiều tấm lá, nhuộm màu theo loài
  const leaf = foliage(leafTexture('leaf')), blossom = foliage(leafTexture('blossom')), needle = foliage(leafTexture('needle'));
  const cone = (h, rad, y0) => q => { const t = q() ** 1.3, a = q() * 6.28, d = (1 - t * 0.92) * rad * (0.55 + 0.45 * Math.sqrt(q())); return [[Math.cos(a) * d, y0 + t * h, Math.sin(a) * d], [0, y0 + t * h - 0.5, 0]]; };
  const clumps = list => q => list[Math.floor(q() * list.length)](q);
  const round = clumps([ball(0, 3.6, 0, 1.5, 1.25), ball(1.15, 3.0, 0.3, 1.0, 0.85), ball(-1.05, 3.15, -0.4, 1.05, 0.9), ball(0.2, 4.55, 0.1, 0.95, 0.8), ball(-0.3, 3.0, 1.0, 0.85)]);
  const willow = q => { if (q() < 0.4) return ball(0, 3.5, 0, 1.5, 0.9)(q); const a = q() * 6.28, d = 0.9 + q() * 0.95; return [[Math.cos(a) * d, 2.4 + q() * 1.3, Math.sin(a) * d], [0, 2.9, 0], 2.2]; };
  const KINDS = {
    cedar: { mat: needle, geo: crown(210, 0.75, cone(5.2, 1.75, 1.3), 1), colors: ['#2f8a5a', '#3b9a5f', '#287a55'] },
    pine: { mat: needle, geo: crown(170, 0.75, clumps([ball(0, 2.7, 0, 1.9, 0.45), ball(0.3, 3.6, 0.1, 1.45, 0.4), ball(-0.1, 4.4, 0, 0.95, 0.38)]), 2), colors: ['#4a9a52', '#5cab55'] },
    broad: { mat: leaf, geo: crown(230, 0.72, round, 3), colors: ['#72c153', '#8ccf55', '#58ad58'] },
    sakura: { mat: blossom, geo: crown(250, 0.74, round, 4), colors: ['#ffc2d6', '#ffd6e2', '#ffabc8'] },
    maple: { mat: leaf, geo: crown(200, 0.66, round, 5), colors: ['#f2603a', '#ff9338', '#e2463e'] },
    ginkgo: { mat: leaf, geo: crown(210, 0.68, clumps([ball(0, 3.0, 0, 1.45, 1.1), ball(0, 4.1, 0, 1.15, 1.0), ball(0, 5.0, 0, 0.65, 0.7)]), 6), colors: ['#ffd93d', '#f7c92e', '#d8dc55'] },
    willow: { mat: leaf, geo: crown(230, 0.42, willow, 7), colors: ['#a9d55f', '#97cb58'] },
  };
  const limb = (ax, ay, az, bx, by, bz, r0, r1) => { const a = new THREE.Vector3(ax, ay, az), d = new THREE.Vector3(bx, by, bz).sub(a), g = new THREE.CylinderGeometry(r1, r0, d.length(), 6); g.translate(0, d.length() / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); return flatten(g).translate(ax, ay, az); };
  const trunk = merge([limb(0, -0.1, 0, 0.06, 1.7, 0.02, 0.24, 0.16), limb(0.06, 1.7, 0.02, 0.75, 3.0, 0.2, 0.13, 0.05), limb(0.06, 1.6, 0.02, -0.7, 2.95, -0.25, 0.12, 0.05), limb(0.06, 1.7, 0.02, 0, 3.6, 0, 0.15, 0.06)]);
  const planted = [...TREES];
  { // rặng cây ngoài hàng rào cho có lớp xa
    const q = rng(61), kinds = ['cedar', 'broad', 'broad', 'cedar', 'sakura', 'maple'];
    for (let i = 0; i < 110; i++) { const side = Math.floor(q() * 3), along = -55 + q() * 100, out = 33 + q() * 16;
      planted.push({ x: side === 0 ? along : side === 1 ? -out : out, z: side === 0 ? -out : Math.min(along, 26), s: 0.8 + q() * 0.8, kind: kinds[Math.floor(q() * kinds.length)], far: true }); }
  }
  for (const far of [false, true]) {
    const set = planted.filter(t => !!t.far === far), place = (o, t) => { o.position.set(t.x, gh(t.x, t.z), t.z); o.rotation.y = t.x * 3.7; o.scale.setScalar(t.s); };
    inst(trunk, toon('#8a6248'), set, place, { cast: !far });
    for (const [kind, K] of Object.entries(KINDS)) inst(K.geo, K.mat, set.filter(t => t.kind === kind), place, { color: (t, i) => K.colors[i % K.colors.length], cast: !far, recv: false });
  }
  { const bushes = []; for (let i = 0; i < 400 && bushes.length < 60; i++) { const x = B.x[0] + 1 + r() * (spanX - 2), z = B.z[0] + 1 + r() * (spanZ - 2), border = Math.min(x - B.x[0], B.x[1] - x, z - B.z[0], B.z[1] - z); if (border < 2.5 && free(x, z, 0.8)) bushes.push({ x, z, s: 0.5 + r() * 0.5 }); }
    inst(crown(60, 0.55, ball(0, 0.45, 0, 0.85, 0.55), 8), leaf, bushes, (o, k) => { o.position.set(k.x, gh(k.x, k.z), k.z); o.scale.setScalar(k.s); }, { color: (k, i) => ['#5fae4e', '#7fc257', '#4d9a52'][i % 3], cast: false }); }

  // ---- cỏ, hoa dại, luống hoa bốn mùa
  { const tufts = []; for (let i = 0; i < 26000 && tufts.length < 7000; i++) { const x = B.x[0] + r() * spanX, z = B.z[0] + r() * spanZ; if (free(x, z, 0.12) && Math.sin(x * 0.7) * Math.sin(z * 0.55) + r() > 0.15) tufts.push({ x, z, s: 0.7 + r() * 0.8 }); }
    inst(grassTuft(), grassMaterial(), tufts, (o, k) => { o.position.set(k.x, gh(k.x, k.z), k.z); o.rotation.y = k.x * 11; o.scale.setScalar(k.s); }, { cast: false }); }
  const bloomTex = paint(64, 64, g => { g.translate(32, 32); g.fillStyle = '#ffffff'; for (let i = 0; i < 5; i++) { g.rotate(1.2566); g.beginPath(); g.ellipse(0, 15, 10, 14, 0, 0, 6.28); g.fill(); } g.fillStyle = '#ffcc33'; g.beginPath(); g.arc(0, 0, 8, 0, 6.28); g.fill(); });
  const head = (y, s) => { const a = new THREE.PlaneGeometry(s, s).rotateX(-Math.PI / 2 + 0.45).translate(0, y, 0); return a; };
  const bloom = merge([head(0.3, 0.2), head(0.24, 0.15).translate(0.11, 0, 0.07)]), petals = toon('#ffffff', { map: bloomTex, alphaTest: 0.5, side: THREE.DoubleSide, emissive: '#ffffff', emissiveIntensity: 0.12 });
  { const wild = []; for (let i = 0; i < 260; i++) { const cx = B.x[0] + r() * spanX, cz = B.z[0] + r() * spanZ, c = ['#ffffff', '#ffe25a', '#ffffff', '#b9c8ff', '#ffb3cd'][Math.floor(r() * 5)]; for (let k = 0; k < 7; k++) { const x = cx + (r() - 0.5) * 1.6, z = cz + (r() - 0.5) * 1.6; if (free(x, z, 0.15)) wild.push({ x, z, c, s: 0.45 + r() * 0.45 }); } }
    inst(bloom, petals, wild, (o, k) => { o.position.set(k.x, gh(k.x, k.z), k.z); o.rotation.y = k.x * 9; o.scale.setScalar(k.s); }, { color: k => k.c, cast: false }); }
  for (const s of SEASONS) {
    const list = [];
    for (let z = s.z[0]; z < s.z[1]; z += 0.34) for (let x = s.x[0]; x < s.x[1]; x += 0.3) list.push({ x: x + r() * 0.2, z: z + r() * 0.2, c: s.colors[Math.floor((z - s.z[0]) / 1.7) % 3], s: 0.8 + r() * 0.5 });
    inst(bloom, petals, list, (o, k) => { o.position.set(k.x, gh(k.x, k.z), k.z); o.rotation.y = k.x * 9; o.scale.setScalar(k.s); }, { color: k => k.c, cast: false });
    mesh(merge([box(s.x[1] - s.x[0] + 0.3, 0.14, 0.12, (s.x[0] + s.x[1]) / 2, 0.07, s.z[0] - 0.15), box(s.x[1] - s.x[0] + 0.3, 0.14, 0.12, (s.x[0] + s.x[1]) / 2, 0.07, s.z[1] + 0.3)]), toon('#a9764c'), { cast: false });
  }

  // ---- đèn đường, đình, cổng torii, cột điện
  const dot = softDot(), halo = new THREE.PointsMaterial({ map: dot, color: '#ffd58a', size: 1.6, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 });
  const bulb = toon('#fff6da', { emissive: '#ffd58a', emissiveIntensity: 0 }); glow.push(bulb);
  const lampAt = dy => (o, l) => o.position.set(l.x, gh(l.x, l.z) + dy, l.z);
  inst(merge([box(0.1, 2.7, 0.1, 0, 1.35, 0), box(0.22, 0.12, 0.22, 0, 0.06, 0), box(0.4, 0.06, 0.4, 0, 2.72, 0), flatten(new THREE.ConeGeometry(0.36, 0.22, 4)).rotateY(0.785).translate(0, 3.22, 0)]), toon('#3d4866'), LAMPS, lampAt(0));
  inst(box(0.26, 0.34, 0.26), bulb, LAMPS, lampAt(2.93), { cast: false });
  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(LAMPS.flatMap(l => [l.x, gh(l.x, l.z) + 2.93, l.z]), 3)); root.add(new THREE.Points(g, halo)); }

  const tiles = paint(128, 128, g => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 128); for (let x = 0; x < 128; x += 16) { g.fillStyle = '#b9bccb'; g.fillRect(x, 0, 4, 128); g.fillStyle = '#e4e6ef'; g.fillRect(x + 4, 0, 4, 128); } g.fillStyle = '#9da1b5'; for (let y = 0; y < 128; y += 32) g.fillRect(0, y, 128, 3); }, { repeat: true });
  /** Mái hai dốc có ngói, diềm trắng và hai đầu hồi. */
  const roofOn = (x0, x1, z0, z1, h, rise, color, wall) => {
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, L = x1 - x0 + 0.9, half = (z1 - z0) / 2 + 0.55, slope = Math.hypot(half, rise), a = Math.atan2(rise, half);
    for (const side of [-1, 1]) {
      const g = new THREE.BoxGeometry(L, 0.11, slope), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * L / 1.6, uv.getY(i) * slope / 1.6);
      g.rotateX(side * a).translate(cx, h + rise / 2 + 0.1, cz + side * half / 2); mesh(g, toon(color, { map: tiles }));
      mesh(box(L + 0.06, 0.12, 0.1, cx, h + 0.08, cz + side * half), toon('#f6f1e6'), { cast: false });
    }
    mesh(box(L + 0.12, 0.16, 0.26, cx, h + rise + 0.16, cz), toon('#3a3f55'));
    const ends = []; for (const x of [x0, x1]) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([x, h, z0, x, h, z1, x, h + rise * (1 - 0.55 / half), cz], 3)); g.computeVertexNormals(); ends.push(g); }
    mesh(merge(ends), toon(wall, { side: THREE.DoubleSide }), { cast: false });
  };

  for (const q of PAVILIONS) {
    const y = gh(q.x, q.z);
    mesh(box(5.8, 0.14, 5.8, q.x, y + 0.02, q.z), toon('#cfa979'), { cast: false });
    mesh(merge([-2.6, 2.6].flatMap(a => [-2.6, 2.6].map(b => box(0.24, 2.9, 0.24, q.x + a, y + 1.45, q.z + b)))), toon('#c8463a'));
    roofOn(q.x - 2.9, q.x + 2.9, q.z - 2.9, q.z + 2.9, y + 2.9, 1.5, '#3f6f86', '#8a3b30');
  }
  for (const t of TORII) { const g = new THREE.Group(); g.position.set(t.x, gh(t.x, t.z), t.z); g.rotation.y = t.yaw; root.add(g);
    mesh(merge([box(0.3, 3.6, 0.3, -2, 1.8, 0), box(0.3, 3.6, 0.3, 2, 1.8, 0), box(5.2, 0.26, 0.4, 0, 3.62, 0), box(4.6, 0.18, 0.26, 0, 3.0, 0)]), toon('#e2503c'), { parent: g });
    mesh(merge([box(5.7, 0.16, 0.56, 0, 3.86, 0), box(0.4, 0.3, 0.4, -2, 0.15, 0), box(0.4, 0.3, 0.4, 2, 0.15, 0)]), toon('#3a3f55'), { parent: g }); }
  { const poles = [-26, -10, 6, 22, 38].map(z => ({ x: B.x[1] + 1.4, z }));
    inst(merge([box(0.22, 8, 0.22, 0, 4, 0), box(1.4, 0.1, 0.1, 0, 7.6, 0), box(1.1, 0.1, 0.1, 0, 7.1, 0)]), toon('#8d7f74'), poles, lampAt(0));
    const wires = []; for (let i = 1; i < poles.length; i++) for (const [dx, y] of [[-0.6, 7.66], [0.6, 7.66], [-0.45, 7.16]]) { const a = new THREE.Vector3(poles[i - 1].x + dx, y, poles[i - 1].z), b = new THREE.Vector3(poles[i].x + dx, y, poles[i].z), m = a.clone().add(b).multiplyScalar(0.5); m.y -= 0.7; wires.push(flatten(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, m, b), 12, 0.014, 3))); }
    mesh(merge(wires), toon('#2e3048'), { cast: false }); }

  // ---- vỏ ngoài của nhà chứa phòng ngủ và lớp học (nội thất là của module)
  const shell = (x0, x1, z0, z1, h, wall, roof, openings, rise) => {
    const T = 0.16, BH = 0.95, parts = [], trim = [], base = [];
    const side = (axis, at, from, to) => { // tường ngoài có khoét lỗ cửa
      const holes = openings.filter(o => o.axis === axis && Math.abs(o.at - at) < 0.01).sort((a, b) => a.from - b.from); let s = from;
      const piece = (a, b, y0, y1, out = parts, t = T) => { if (b - a > 0.01 && y1 - y0 > 0.01) out.push(axis === 'x' ? box(b - a, y1 - y0, t, (a + b) / 2, (y0 + y1) / 2, at) : box(t, y1 - y0, b - a, at, (y0 + y1) / 2, (a + b) / 2)); };
      for (const o of holes) {
        piece(s, o.from, 0, h); piece(o.from, o.to, 0, o.y0); piece(o.from, o.to, o.y1, h); piece(s, o.from, 0, BH, base, T + 0.06); if (o.y0 > 0) piece(o.from, o.to, 0, Math.min(o.y0, BH), base, T + 0.06);
        piece(o.from - 0.09, o.from, o.y0, o.y1, trim, T + 0.08); piece(o.to, o.to + 0.09, o.y0, o.y1, trim, T + 0.08); piece(o.from - 0.09, o.to + 0.09, o.y1, o.y1 + 0.1, trim, T + 0.1); if (o.y0 > 0) piece(o.from - 0.12, o.to + 0.12, o.y0 - 0.09, o.y0, trim, T + 0.18); s = o.to; }
      piece(s, to, 0, h); piece(s, to, 0, BH, base, T + 0.06);
    };
    side('x', z0, x0, x1); side('x', z1, x0, x1); side('z', x0, z0, z1); side('z', x1, z0, z1);
    mesh(merge(parts), toon(wall)); const boards = paint(64, 64, g => { g.fillStyle = '#6a4f40'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#4c382e'; for (let x = 0; x < 64; x += 16) g.fillRect(x, 0, 3, 64); }, { repeat: true });
    { const g = mergeGeometries(base.map(b => { const q = b.clone(), n = q.attributes.position.count, pos = q.attributes.position, uv = []; for (let i = 0; i < n; i++) uv.push((pos.getX(i) + pos.getZ(i)) * 0.9, pos.getY(i)); q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return q; }), false); mesh(g, toon('#ffffff', { map: boards }), { cast: false }); }
    for (const x of [x0, x1]) for (const z of [z0, z1]) trim.push(box(0.2, h, 0.2, x, h / 2, z));
    mesh(merge(trim), toon('#7a5540'), { cast: false });
    mesh(box(x1 - x0 + 0.3, 0.14, z1 - z0 + 0.3, (x0 + x1) / 2, h + 0.05, (z0 + z1) / 2), toon('#7a5540'));
    roofOn(x0, x1, z0, z1, h + 0.08, rise, roof, wall);
  };
  { const [px, , pz] = moduleById('bedroom').position, x = a => px + a, z = a => pz + a;
    shell(x(-2.62), x(2.62), z(-3.27), z(3.27), 3.05, '#f6eee0', '#4d5f7d', [{ axis: 'x', at: z(3.27), from: x(0.7), to: x(1.67), y0: 0, y1: 2.14 }, { axis: 'x', at: z(-3.27), from: x(-1.45), to: x(1.45), y0: 0.55, y1: 2.66 }], 1.7);
    mesh(box(2.4, 0.08, 1.3, x(1.2), 2.45, z(3.9)), toon('#4d5f7d')); }
  { const [px, , pz] = moduleById('classroom').position, z = a => pz + a, x = a => px - a; // đổi từ tọa độ lớp học
    shell(x(5.62), x(-4.84), z(-4.84), z(4.95), 3.34, '#f6eee0', '#4d5f7d', [{ axis: 'x', at: z(4.95), from: x(4.4), to: x(3.4), y0: 0, y1: 2.18 },
      ...[-2.75, 0.4, 3.55].map(c => ({ axis: 'x', at: z(-4.84), from: x(c + 1.1), to: x(c - 1.1), y0: 0.92, y1: 2.72 }))], 1.8); }

  // ---- mái ngói cho hội trường
  roofOn(-9.4, 9.4, -26.4, -9.3, 5.02, 2.6, '#4d5f7d', '#f6eee0');

  // ---- phế tích cột vòm và cánh cửa giữa ao
  const ruin = new THREE.Group(); root.add(ruin);
  { const stone = [], moss = [];
    for (const [i, q] of RUINS.entries()) {
      stone.push(flatten(new THREE.CylinderGeometry(0.22, 0.27, q.h + 1.2, 10)).translate(q.x, (q.h - 1.2) / 2, q.z), box(0.66, 0.18, 0.66, q.x, 0.09, q.z));
      if (q.h > 3) stone.push(box(0.6, 0.2, 0.6, q.x, q.h + 0.1, q.z));
      moss.push(crown(34, 0.34, ball(q.x, i % 2 ? q.h * 0.82 : 0.45, q.z, 0.34, i % 2 ? 0.55 : 0.3), 20 + i));
      const n = RUINS[i + 1]; if (n && q.h > 3 && n.h > 3 && Math.hypot(n.x - q.x, n.z - q.z) < 4) { const d = Math.hypot(n.x - q.x, n.z - q.z); stone.push(flatten(new THREE.TorusGeometry(d / 2, 0.14, 6, 18, Math.PI)).rotateY(-Math.atan2(n.z - q.z, n.x - q.x)).translate((q.x + n.x) / 2, q.h + 0.2, (q.z + n.z) / 2)); }
    }
    mesh(merge(stone), toon('#d9d5c8'), { parent: ruin }); mesh(mergeGeometries(moss, false), foliage(leafTexture('leaf')), { parent: ruin, cast: false }).material.color.set('#6faa52');
  }
  const sky = paint(256, 512, (g, w, h) => { const q = rng(77), d = g.createLinearGradient(0, 0, 0, h); d.addColorStop(0, '#0a1050'); d.addColorStop(0.55, '#4b4fc0'); d.addColorStop(0.8, '#f29ac0'); d.addColorStop(1, '#ffd9a0'); g.fillStyle = d; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 320; i++) { g.fillStyle = `rgba(255,255,255,${0.35 + q() * 0.65})`; g.beginPath(); g.arc(q() * w, q() * h * 0.72, q() < 0.04 ? 2.6 : 0.5 + q(), 0, 6.28); g.fill(); } });
  const door = new THREE.Group(); door.position.set(DOOR.x, 0, DOOR.z); ruin.add(door);
  mesh(merge([box(0.14, 2.35, 0.18, -0.62, 1.17, 0), box(0.14, 2.35, 0.18, 0.62, 1.17, 0), box(1.52, 0.15, 0.22, 0, 2.38, 0)]), toon('#f4efe2'), { parent: door });
  mesh(box(1.8, 0.2, 0.7, 0, -0.08, 0), toon('#b9bcc6'), { parent: door });
  mesh(new THREE.PlaneGeometry(1.1, 2.24), new THREE.MeshBasicMaterial({ map: sky, side: THREE.DoubleSide, toneMapped: false }), { parent: door, cast: false, recv: false }).position.set(0, 1.14, 0);
  { const leafDoor = new THREE.Group(); leafDoor.position.set(-0.55, 0.02, -0.02); leafDoor.rotation.y = 1.75; door.add(leafDoor);
    mesh(box(1.08, 2.23, 0.06, 0.54, 1.115, 0), toon('#f8f4ea'), { parent: leafDoor });
    mesh(merge([0.62, 1.62].flatMap(y => [-0.04, 0.04].map(z => box(0.72, 0.72, 0.012, 0.54, y, z)))), toon('#dcd6c8'), { parent: leafDoor, cast: false });
    mesh(merge([-0.07, 0.07].map(z => flatten(new THREE.SphereGeometry(0.045, 8, 6)).translate(0.94, 1.08, z))), toon('#e8b23c'), { parent: leafDoor, cast: false }); }
  { // bóng soi: lật phế tích và cửa qua mặt nước, chỉ vẽ trong vùng ao (dùng stencil)
    const mask = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, transparent: true, stencilWrite: true, stencilRef: 1, stencilZPass: THREE.ReplaceStencilOp });
    mesh(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2).scale(p.rx, 1, p.rz).translate(p.x, p.level + 0.004, p.z), mask, { cast: false, recv: false }).renderOrder = 2;
    const mirror = ruin.clone(true); mirror.scale.y = -1; mirror.position.y = 2 * p.level;
    mirror.traverse(o => { if (!o.isMesh) return; const m = new THREE.MeshBasicMaterial({ map: o.material.map ?? null, color: o.material.color.clone().multiply(C('#8fb8d8')), alphaTest: o.material.alphaTest, side: THREE.DoubleSide, transparent: true, opacity: 0.38, depthTest: false, depthWrite: false, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.EqualStencilFunc }); o.material = m; o.renderOrder = 3; o.castShadow = o.receiveShadow = false; });
    root.add(mirror); }

  // ---- hạt sáng và cánh hoa bay
  const motes = (count, color, size, additive, spread) => {
    const q = rng(count), pos = [], seed = [];
    for (let i = 0; i < count; i++) { const [cx, cz, rad] = spread[i % spread.length]; pos.push(cx + (q() - 0.5) * rad, 0.3 + q() * 3.5, cz + (q() - 0.5) * rad); seed.push(q() * 6.28); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('seed', new THREE.Float32BufferAttribute(seed, 1));
    const m = new THREE.PointsMaterial({ map: dot, color, size, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending });
    m.onBeforeCompile = s => { s.uniforms.uTime = uTime; s.vertexShader = 'attribute float seed; uniform float uTime;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      transformed.y = mod(position.y - uTime * ${additive ? '-.16' : '.28'} + seed, 4.) + .1; transformed.x += sin(uTime * .7 + seed * 3.) * .6; transformed.z += cos(uTime * .5 + seed * 2.) * .6;`); };
    m.customProgramCacheKey = () => 'mote' + additive;
    const pts = new THREE.Points(g, m); pts.frustumCulled = false; root.add(pts); return m;
  };
  motes(220, '#ffc4da', 0.09, false, TREES.filter(t => t.kind === 'sakura').map(t => [t.x, t.z, 7]));
  const fireflies = motes(160, '#fff2b0', 0.13, true, [[p.x, p.z, 14], [DOOR.x, DOOR.z, 3], [13, -10, 8], [-20, 18, 14]]);

  // ---- ghế ngồi ngắm biển
  mesh(merge([-7, 9].flatMap(x => [box(1.8, 0.08, 0.5, x, 0.45, 28.4), box(1.8, 0.4, 0.07, x, 0.75, 28.14), box(0.1, 0.45, 0.45, x - 0.75, 0.22, 28.4), box(0.1, 0.45, 0.45, x + 0.75, 0.22, 28.4)])), toon('#c4874f'));

  return {
    root,
    setTime(t) {
      for (const m of glow) m.emissiveIntensity = t.glow * 0.9;
      halo.opacity = t.glow * 0.55; fireflies.opacity = 0.35 + t.glow * 0.65;
      for (const w of waters) { w.uniforms.uSky.value.set(t.low); w.uniforms.uSunCol.value.set(t.sun); }
      vista.setTime(t);
    },
    update(dt) { uTime.value += dt; vista.update(dt); for (const w of waters) w.uniforms.uT.value = uTime.value; },
  };
}

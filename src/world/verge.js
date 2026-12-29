// Dải ven đường: mương đá có nước, bụi thấp, cỏ cao và hoa trồng thành cụm, để lề đường có lớp lang thay cho một thảm cỏ phẳng.
import * as THREE from 'three';
import { KNOLLS, GUTTER, GUTTERS, inGutter, ROADS, ZONES, DAISY } from './layout.js';
import { groundHeight as gh, waterLevel } from './terrain.js';
import { grassy } from './ground.js';
import { roadGap, inRect, LAMPS, TREES, HOUSES, PAVILIONS } from './props.js';
import { seaDoor } from './homes.js';
import { rng, waterMaterial, ball, toon } from './anime.js';
import { boulder } from './shapes.js';
import { grassCard, grassMat } from './grass.js';
import { Kit, buildingMaterial } from './kit.js';
import { LITE, SMALL } from './quality.js';

/** Cắt mặt đất ở lòng mương: ô lưới nào chạm mương thì bỏ, thay bằng các mảnh nằm ngoài lòng mương. */
export function trench(g, B) {
  const p = g.attributes.position, uv = g.attributes.uv, P = [...p.array], U = [...uv.array], N = [...g.attributes.normal.array], K = g.attributes.color ? [...g.attributes.color.array] : null, W = B.x[1] - B.x[0], D = B.z[1] - B.z[0], cell = v => Math.floor(v / 2 + 1e-6), cut = new Set();
  for (const q of GUTTERS) for (let i = cell(q.x[0]); i <= cell(q.x[1] - 1e-3); i++) for (let j = cell(q.z[0]); j <= cell(q.z[1] - 1e-3); j++) cut.add(i + ',' + j);
  const o = g.index.array, keep = []; for (let i = 0; i < o.length; i += 3) { const x = (p.getX(o[i]) + p.getX(o[i + 1]) + p.getX(o[i + 2])) / 3, z = (p.getZ(o[i]) + p.getZ(o[i + 1]) + p.getZ(o[i + 2])) / 3; if (!cut.has(cell(x) + ',' + cell(z))) keep.push(o[i], o[i + 1], o[i + 2]); }
  for (const c of cut) { const [i, j] = c.split(',').map(Number), xs = [i * 2, i * 2 + 2], zs = [j * 2, j * 2 + 2]; for (const q of GUTTERS) { if (q.x[1] <= i * 2 || q.x[0] >= i * 2 + 2 || q.z[1] <= j * 2 || q.z[0] >= j * 2 + 2) continue; for (const v of q.x) if (v > i * 2 && v < i * 2 + 2) xs.push(v); for (const v of q.z) if (v > j * 2 && v < j * 2 + 2) zs.push(v); } xs.sort((a, b) => a - b); zs.sort((a, b) => a - b);
    for (let a = 1; a < xs.length; a++) for (let b = 1; b < zs.length; b++) { const [x0, x1, z0, z1] = [xs[a - 1], xs[a], zs[b - 1], zs[b]]; if (inGutter((x0 + x1) / 2, (z0 + z1) / 2)) continue; const k = P.length / 3; for (const [x, z] of [[x0, z0], [x0, z1], [x1, z1], [x1, z0]]) { P.push(x, gh(x, z), z); N.push(0, 1, 0); K?.push(1, 1, 1); U.push((x - B.x[0]) / W, 1 - (z - B.z[0]) / D); } keep.push(k, k + 1, k + 2, k, k + 2, k + 3); } }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); if (K) g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(keep);
}

export function buildVerge(root, { inst, lush, leaf, blossom, blossoms, plant, stone }) {
  const r = rng(131), G = GUTTER, k = new Kit(), water = waterMaterial({ deep: '#1f5560', shallow: '#3f8580', opacity: 0.4, run: true }), pos = [], idx = [];
  // mương ngoài ruộng: bờ đất đắp tay, chân sẫm vì ngấm nước, mép trên lẫn cỏ
  const sp = [], sc = [], si = [], tint = ['#33291f', '#4b3c2d', '#685341', '#7b6550', '#75654a', '#5f6a41'].map(c => new THREE.Color(c)), hue = new THREE.Color(), soil = (x0, x1, z0, z1) => {
    const PR = [[-0.2, G.bed], [-0.11, G.level - 0.02], [-0.02, G.level + 0.12], [0.12, 0.17], [0.4, 0.18], [0.66, -0.16]], row = (at, n) => { const b = sp.length / 3; for (let i = 0; i <= n; i++) PR.forEach(([o, y], j) => { const t = i / n, [x, z, k] = at(t, o), w = 0.035 * Math.sin(k * 1.9 + j * 0.6) + 0.02 * Math.sin(k * 4.7 + j), [X, Z] = at(t, o + (j ? w : 0)); sp.push(X, y + (j > 1 ? 0.03 * Math.sin(k * 3.7 + j * 1.7) : 0), Z); hue.copy(tint[j]).multiplyScalar(0.9 + 0.16 * Math.sin(k * 4.1 + j * 2.2)); sc.push(hue.r, hue.g, hue.b); void x; void z; }); const m = PR.length; for (let i = 0; i < n; i++) for (let j = 0; j + 1 < m; j++) { const a = b + i * m + j; si.push(a, a + 1, a + m, a + 1, a + m + 1, a + m); } };
    const nz = Math.ceil((z1 - z0) / 0.45); row((t, o) => [x0 - o, z0 + (z1 - z0) * t, z0 + (z1 - z0) * t + x0], nz); row((t, o) => [x1 + o, z0 + (z1 - z0) * t, z0 + (z1 - z0) * t + x1], nz); row((t, o) => [x0 - 0.1 + (x1 - x0 + 0.2) * t, z0 - o, t * 2 + z0], 4); row((t, o) => [x0 - 0.1 + (x1 - x0 + 0.2) * t, z1 + o, t * 2 + z1], 4); };
  for (const g of GUTTERS) { const [x0, x1] = g.x, [z0, z1] = g.z, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0, L = G.lip, earth = x0 > 130, h = 0.07 - G.bed, S = '#b9b5bf', n = l => Math.max(1, Math.round(l / 1.1));
    if (earth) soil(x0, x1, z0, z1); else for (const s of [-1, 1]) { // gờ đá đẽo từng viên, viên cao viên thấp
      const run = (len, put) => { const m = n(len); for (let i = 0; i < m; i++) put(-len / 2 + (i + 0.5) * len / m, len / m - 0.02, 0.012 * Math.sin(i * 7.3 + s), ['#c3bfc6', '#b3aeba', '#cbc6c8', '#a9a5b2'][(i * 5 + (s > 0)) % 4]); };
      run(d, (o, l, e, c) => k.box(L, h + e, l, s * (w + L) / 2 + cx, G.bed, cz + o, 'plain', c)); run(w + L * 2, (o, l, e, c) => k.box(l, h + e, L, cx + o, G.bed, s * (d + L) / 2 + cz, 'plain', c)); }
    k.box(w, 0.04, d, cx, G.bed - 0.04, cz, earth ? 'plain' : 'rock', earth ? '#4c3c2c' : '#5a6a68', 1.4); const b = pos.length / 3; pos.push(x0, G.level, z0, x0, G.level, z1, x1, G.level, z1, x1, G.level, z0); idx.push(b, b + 1, b + 2, b, b + 2, b + 3); void S; }
  const mk = kit => { const g = new THREE.BufferGeometry(); for (const [a, s, l] of [['position', 3, kit.p], ['normal', 3, kit.n], ['uv', 2, kit.uv], ['color', 3, kit.c]]) g.setAttribute(a, new THREE.Float32BufferAttribute(l, s)); return g; };
  const lining = new THREE.Mesh(mk(k), buildingMaterial()); lining.receiveShadow = true; lining.name = 'mương'; root.add(lining);
  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(sc, 3)); g.setIndex(si); g.computeVertexNormals(); const nn = g.attributes.normal; for (let i = 0; i < nn.count; i++) if (nn.getY(i) < 0) nn.setXYZ(i, -nn.getX(i), -nn.getY(i), -nn.getZ(i)); const m = new THREE.Mesh(g, toon('#ffffff', { vertexColors: true, side: THREE.DoubleSide })); m.receiveShadow = true; root.add(m); }
  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const m = new THREE.Mesh(g, water); m.renderOrder = 1; root.add(m); }
  { // sỏi đáy, vài bụi diên vĩ mọc sát thành, lá súng
    const peb = [], iris = [], pad = []; for (const g of GUTTERS) { const lx = g.x[1] - g.x[0], lz = g.z[1] - g.z[0], len = Math.max(lx, lz); for (let i = 0; i < len * 3; i++) peb.push({ x: g.x[0] + r() * lx, z: g.z[0] + r() * lz, s: 0.05 + r() * 0.09 }); for (let i = 1.4; i < len - 1; i += 2.6 + r() * 2.4) { const e = r() < 0.5 ? 0.1 : 0.9, [x, z] = g.along === 'x' ? [g.x[0] + i, g.z[0] + lz * e] : [g.x[0] + lx * e, g.z[0] + i]; iris.push({ x, z, s: 0.5 + r() * 0.25 }); if (r() < 0.5) for (let j = 0; j < 3; j++) pad.push({ x: x + (g.along === 'x' ? 0.5 + r() * 0.5 : (0.5 - e) * 0.3 + (r() - 0.5) * 0.2), z: z + (g.along === 'x' ? (0.5 - e) * 0.3 + (r() - 0.5) * 0.2 : 0.5 + r() * 0.5), s: 0.07 + r() * 0.06 }); } }
    inst(boulder(9, 1), stone, peb, (o, q) => { o.position.set(q.x, G.bed + q.s * 0.3, q.z); o.rotation.y = q.x * 9; o.scale.set(q.s * 1.2, q.s * 0.6, q.s); }, { color: (q, i) => ['#8f949a', '#a59d98', '#777f88', '#b3b0ae'][i % 4], to: 14 });
    inst(grassCard(0.8, 0.95), grassMat('reed'), iris, (o, q) => { o.position.set(q.x, G.level - 0.1, q.z); o.rotation.y = q.x * 7 + q.z; o.scale.set(q.s * 0.55, q.s * 1.1, q.s * 0.55); }, { color: (q, i) => ['#7f9f63', '#6b9060'][i % 2], to: 45 });
    inst(new THREE.CircleGeometry(1, 11, 0.3, 5.8).rotateX(-Math.PI / 2), toon('#5c8f5e'), pad, (o, q) => { o.position.set(q.x, G.level + 0.012, q.z); o.rotation.y = q.x * 7; o.scale.setScalar(q.s); }, { to: 30 }); }

  // ---- viền cây ven đường: cứ vài mét một cụm, mỗi cụm một nhân vật chính (bụi tròn, cỏ cao, hoa), cao dần khi xa lề
  const shrub = [], tall = [], flower = [], low = [], F = ZONES.find(q => q.id === 'flower'), tree = (x, z, d) => TREES.some(t => Math.abs(t.x - x) < d && Math.abs(t.z - z) < d), ok = (x, z, d) => grassy(x, z, d) && !(Math.abs(Math.abs(x - 14) - 3.9) < 1.9 && Math.abs(z + 5.2) < 2.1) && !inGutter(x, z, 0.35) && gh(x, z) > waterLevel(x, z) + 0.3 && !LAMPS.some(l => Math.hypot(l.x - x, l.z - z) < 0.6) && !inRect(x, z, DAISY.field) && !PAVILIONS.some(p => Math.hypot(p.x - x, p.z - z) < 4.6);
  const HUES = [['#ffffff', '#f4d35e'], ['#b9a5e8', '#ffffff'], ['#e58fb0', '#fbe3ea'], ['#7f9fe0', '#ffffff']];
  for (const q of ROADS) { if (/sky|promenade|crossing|harbor|farm|daisy|tunnel|cable/.test(q.id)) continue; for (let i = 1; i < q.points.length; i++) { const [a, b] = [q.points[i - 1], q.points[i]], len = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / len, uz = (b[1] - a[1]) / len;
    for (const s of [-1, 1]) for (let t = 1 + r() * 3; t < len - 1; t += 3.4 + r() * 4.2) { const kind = Math.floor(r() * 4), hue = HUES[Math.floor(r() * 4)], put = (l, dt, off, size, extra) => { const x = a[0] + ux * (t + dt) - uz * s * (q.width / 2 + off), z = a[1] + uz * (t + dt) + ux * s * (q.width / 2 + off); if (ok(x, z, 0.28) && (l === low || !tree(x, z, 0.7))) l.push({ x, z, s: size, ...extra }); };
      if (kind === 0) { put(shrub, 0, 1.15, 0.6 + r() * 0.2); put(shrub, 0.8, 1.5, 0.75 + r() * 0.25); put(shrub, -0.6, 1.7, 0.5 + r() * 0.2); }
      if (kind === 1) for (let j = 0; j < 5; j++) put(tall, (j - 2) * 0.42, 0.85 + r() * 0.8, 0.75 + r() * 0.5);
      if (kind === 2) { put(shrub, 0.2, 1.8, 0.7 + r() * 0.25); for (let j = 0; j < 4; j++) put(tall, -0.9 + j * 0.5, 1.1 + r() * 0.3, 0.6 + r() * 0.3); }
      const n = kind === 3 ? 26 : 9; for (let j = 0; j < n; j++) { const g = (r() + r() - 1) * (kind === 3 ? 1.7 : 1.1); put(flower, g, 0.4 + r() * (kind === 3 ? 1.3 : 0.5), 0.55 + r() * 0.5, { c: hue[r() < 0.72 ? 0 : 1] }); }
      if (kind !== 3) for (let j = 0; j < 3; j++) put(low, (j - 1) * 0.55, 0.62 + r() * 0.2, 0.3 + r() * 0.14); } } }
  // chân rào hộ lan ven biển: cúc trắng, cỏ cao rủ ra mép đường
  for (const [x0, x1] of [[-42, 10], [23.4, 36], [57.4, 63], [69, 100]]) for (let x = x0; x < x1; x += 0.34) { const z = 56.32 + (r() - 0.35) * 0.5; if (Math.sin(x * 0.7) + r() > 0.35) flower.push({ x, z, s: 0.5 + r() * 0.5, c: r() < 0.75 ? '#ffffff' : '#f4d35e' }); if (r() < 0.4) tall.push({ x, z: 56.55 + r() * 0.25, s: 0.45 + r() * 0.35 }); }
  // nhà biển: hoa giấy leo cổng vòm và giàn hiên, bụi tròn và hoa chân rào
  const vine = [], HV = ['#e27aa6', '#f0a7c0', '#b98ad8', '#f3f0f4']; HOUSES.filter(h => h.zone === 'seaside').forEach((h, i) => { const ex = seaDoor(h), y = gh(h.x, h.z), c = HV[i % 4]; for (let j = 0; j < 7; j++) { const a = j / 6 * 3.1416; vine.push({ x: h.x + ex - Math.cos(a) * 0.8, y: y + 2.2 + Math.sin(a) * 0.5 - (j % 6 ? 0 : 0.4 + r() * 0.4), z: h.z + 5.18, s: 0.24 + r() * 0.12, c }); } const n = h.floors < 2 && i % 3 !== 1 ? 11 : 5; for (let j = 0; j < n; j++) vine.push({ x: h.x + (n > 5 ? -3.6 + j * 0.72 : Math.sign(-ex) * (2.2 + r() * 1.5)), y: y + 2.95 + r() * 0.16 - (r() < 0.3 ? 0.35 : 0), z: h.z + 4.6 + r() * 0.2, s: 0.28 + r() * 0.16, c });
    for (let x = -4.1; x < 4.2; x += 0.5) { if (Math.abs(x - ex) < 1) continue; const k = r(); if (k < 0.4) low.push({ x: h.x + x, z: h.z + 4.96, s: 0.3 + r() * 0.12 }); else for (let q = 0; q < 3; q++) flower.push({ x: h.x + x + r() * 0.4, z: h.z + 4.9 + r() * 0.2, s: 0.55 + r() * 0.4, c: k < 0.7 ? '#ffffff' : c }); } });
  lush(16, 0.58, ball(0, 0, 0, 0.8, 0.62), 17, leaf, vine, (o, q) => { o.position.set(q.x, q.y, q.z); o.rotation.y = q.x * 5; o.scale.setScalar(q.s); }, { color: (q, i) => (i % 4 === 3 ? "#6d9560" : q.c), cut: 70 });
  // gò đất: đá nửa chìm và cỏ cao ở sườn, hoa trên đỉnh
  const rocks = []; for (const [x, z, rad, hgt] of KNOLLS) { for (let i = 0; i < rad * 1.2; i++) { const a = r() * 6.28, q = rad * (0.35 + r() * 0.4), X = x + Math.cos(a) * q, Z = z + Math.sin(a) * q; if (ok(X, Z, 0.5)) (i % 3 ? tall : rocks).push({ x: X, z: Z, s: 0.35 + r() * 0.5 }); } const c = HUES[Math.floor(r() * 4)]; for (let i = 0; i < rad * 7; i++) { const a = r() * 6.28, q = rad * 0.5 * Math.sqrt(r()), X = x + Math.cos(a) * q, Z = z + Math.sin(a) * q; if (ok(X, Z, 0.2)) flower.push({ x: X, z: Z, s: 0.55 + r() * 0.5, c: c[r() < 0.8 ? 0 : 1] }); } void hgt; }
  for (const [n, d] of [[LITE ? 1 : 2, { to: 26 }], [0, { from: 26, to: 90 }]]) inst(boulder(9, n), stone, rocks, (o, q) => { o.position.set(q.x, gh(q.x, q.z) + q.s * 0.12, q.z); o.rotation.y = q.x * 7; o.scale.set(q.s * 1.3, q.s * 0.8, q.s); }, { color: (q, i) => ['#9a9ba6', '#a8a39f', '#8b8f9b'][i % 3], ...d });
  const at = (o, q) => { o.position.set(q.x, gh(q.x, q.z), q.z); o.rotation.y = q.x * 5 + q.z; o.scale.setScalar(q.s); };
  lush(30, 0.62, ball(0, 0.5, 0, 0.8, 0.6), 15, leaf, shrub, at, { color: (q, i) => ['#5f8a56', '#74985a', '#50785a', '#86965a'][i % 4], cut: 80 });
  lush(18, 0.5, ball(0, 0.32, 0, 0.9, 0.34), 16, leaf, low, at, { color: (q, i) => ['#7c9c60', '#658c62'][i % 2], cut: 42 });
  inst(grassCard(1.05, 0.95, 3), grassMat('reed'), tall, plant, { color: (q, i) => ['#93a468', '#a8ad74', '#809a62', '#b7b283'][i % 4], to: LITE ? 30 : SMALL ? 45 : 60 });
  blossoms(flower, LITE ? 30 : 60); void F; void blossom; return [water];
}

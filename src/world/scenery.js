// Cảnh ngoài trời dựng bằng code: địa hình, đường, nước, nhà tạm, cây, hoa, đèn, cầu, núi xa.
// Vật lặp lại dùng InstancedMesh, chia theo khu để camera loại được phần ngoài khung; chi tiết nhỏ chỉ hiện khi ở gần.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MASTER_WORLD_LAYOUT as W, ROADS, PLAZAS, RESERVED, WATER, moduleById } from './layout.js';
import { groundHeight as gh, STEP } from './terrain.js';
import { HOUSES, TREES, LAMPS, PAVILIONS, TORII, BRIDGES, SEASONS, roadGap, moduleRects } from './props.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), C = c => new THREE.Color(c);
const mats = new Map(), mat = (color, o = {}) => { const k = color + JSON.stringify(o); if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ color, roughness: 0.92, ...o })); return mats.get(k); };
const flatten = g => { const n = g.index ? g.toNonIndexed() : g; n.deleteAttribute('uv'); return n; };
const box = (w, h, d, x = 0, y = 0, z = 0) => flatten(new THREE.BoxGeometry(w, h, d)).translate(x, y, z);
const merge = l => mergeGeometries(l, false);
/** Mái hai dốc rộng 1 × sâu 1 × cao 1, đáy ở y = 0. */
function gable() {
  const s = new THREE.Shape(); s.moveTo(-0.5, 0); s.lineTo(0.5, 0); s.lineTo(0, 1); s.closePath();
  return flatten(new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false })).translate(0, 0, -0.5).rotateY(Math.PI / 2);
}

export function buildScenery(scene) {
  const root = new THREE.Group(); root.name = 'scenery'; scene.add(root);
  const details = [], lods = [], glow = [], dummy = new THREE.Object3D();
  const mesh = (geo, material, { cast = true, recv = true, parent = root } = {}) => { const m = new THREE.Mesh(geo, material); m.castShadow = cast; m.receiveShadow = recv; parent.add(m); return m; };
  const inst = (geo, material, list, place, { color, cast = true, parent = root } = {}) => {
    if (!list.length) return null; const m = new THREE.InstancedMesh(geo, material, list.length);
    list.forEach((it, i) => { dummy.position.set(0, 0, 0); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); place(dummy, it, i); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); if (color) m.setColorAt(i, C(color(it, i))); });
    m.castShadow = cast; m.receiveShadow = true; m.computeBoundingSphere(); parent.add(m); return m;
  };
  const byZone = list => { const g = new Map(); for (const i of list) (g.get(i.zone) ?? g.set(i.zone, []).get(i.zone)).push(i); return g; };

  // ---- địa hình: chia 2 × 2 mảnh để loại mảnh ngoài khung hình
  const ground = mat('#ffffff', { vertexColors: true, roughness: 1 });
  const B = W.bounds, lot = RESERVED[0], tint = (x, z, y) => {
    const n = Math.sin(x * 0.59) * Math.sin(z * 0.63) + Math.sin((x + z) * 0.21);
    let c = C(x >= lot.x[0] && x <= lot.x[1] && z >= lot.z[0] && z <= lot.z[1] ? '#b9b184' : '#8dbb62'); // bãi đất trống
    if (y > 0.3) c = C('#6f9f57'); if (y < -0.2) c = C('#b7a783'); if (y < -0.8) c = C('#7d775f');
    return c.offsetHSL(0, 0, n * 0.018);
  };
  const NX = Math.round((B.x[1] - B.x[0]) / STEP), NZ = Math.round((B.z[1] - B.z[0]) / STEP), CX = 2, CZ = 2;
  for (let a = 0; a < CX; a++) for (let b = 0; b < CZ; b++) {
    const i0 = Math.floor(a * NX / CX), i1 = Math.floor((a + 1) * NX / CX), j0 = Math.floor(b * NZ / CZ), j1 = Math.floor((b + 1) * NZ / CZ), w = (i1 - i0) * STEP, d = (j1 - j0) * STEP;
    const g = new THREE.PlaneGeometry(w, d, i1 - i0, j1 - j0).rotateX(-Math.PI / 2).translate(B.x[0] + i0 * STEP + w / 2, 0, B.z[0] + j0 * STEP + d / 2), p = g.attributes.position, col = [];
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = gh(x, z); p.setY(i, y); col.push(...tint(x, z, y).toArray()); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); mesh(g, ground, { cast: false });
  }
  { // vành đất ngoài ranh giới, để không thấy mép thế giới
    const g = [], edge = (x, z, w, d) => g.push(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(x, -0.02, z)), [x0, x1] = B.x, [z0, z1] = B.z, E = 700;
    edge(0, z0 - E / 2, x1 - x0 + 2 * E, E); edge(0, z1 + E / 2, x1 - x0 + 2 * E, E);
    for (const x of [x0 - E / 2, x1 + E / 2]) edge(x, (z0 + z1) / 2, E, z1 - z0);
    mesh(merge(g), mat('#84b35e'), { cast: false, recv: false });
    // hàng rào thấp đánh dấu mép khu thử
    const rail = [], L = x1 - x0;
    for (let t = x0; t <= x1; t += 3) for (const [x, z] of [[t, z0], [t, z1], [x0, t], [x1, t]]) rail.push(box(0.14, 0.9, 0.14, x, 0.45, z));
    for (const y of [0.45, 0.8]) rail.push(box(L, 0.08, 0.06, 0, y, z0), box(L, 0.08, 0.06, 0, y, z1), box(0.06, 0.08, L, x0, y, 0), box(0.06, 0.08, L, x1, y, 0));
    mesh(merge(rail), mat('#8a6a4f'), { cast: false });
  }

  // ---- đường và quảng trường, bám theo địa hình
  const ribbon = (pts, width, lift) => {
    const p = [], idx = [];
    for (let s = 1; s < pts.length; s++) {
      const [a, b] = [pts[s - 1], pts[s]], len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (!len) continue; const ux = (b[0] - a[0]) / len, uz = (b[1] - a[1]) / len, n = Math.ceil(len), m = Math.max(2, Math.ceil(width)), base = p.length / 3, ext = width / 2;
      for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const t = -ext + (len + 2 * ext) * i / n, o = width * (j / m - 0.5), x = a[0] + ux * t - uz * o, z = a[1] + uz * t + ux * o; p.push(x, gh(x, z) + lift, z); }
      for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const q = base + i * (m + 1) + j; idx.push(q, q + 1, q + m + 1, q + 1, q + m + 2, q + m + 1); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  };
  const trail = new Set(['pond-west', 'pond-east', 'viewpoint-path']);
  // đường rải sỏi ở vườn và gò, đường lát ở nơi khác; lệch nhau vài mm để không nhấp nháy chỗ giao
  for (const [isTrail, color, lift] of [[true, '#c9ae85', 0.035], [false, '#c4c0ba', 0.045]]) {
    const list = ROADS.filter(r => trail.has(r.id) === isTrail);
    mesh(merge(list.flatMap(r => r.points.slice(1).map((b, i) => ribbon([r.points[i], b], r.width, lift)))), mat(color, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), { cast: false });
  }
  mesh(merge(PLAZAS.map(a => new THREE.PlaneGeometry(a.x[1] - a.x[0], a.z[1] - a.z[0]).rotateX(-Math.PI / 2).translate((a.x[0] + a.x[1]) / 2, 0.025, (a.z[0] + a.z[1]) / 2))), mat('#d8d0c0'), { cast: false });
  // ô đất dành cho công trình sau này: chỉ viền cọc, chưa xây
  mesh(merge(RESERVED.flatMap(a => { const [x0, x1] = a.x, [z0, z1] = a.z, w = x1 - x0, d = z1 - z0; return [box(w, 0.05, 0.25, x0 + w / 2, 0.03, z0), box(w, 0.05, 0.25, x0 + w / 2, 0.03, z1), box(0.25, 0.05, d, x0, 0.03, z0 + d / 2), box(0.25, 0.05, d, x1, 0.03, z0 + d / 2), ...[[x0, z0], [x1, z0], [x0, z1], [x1, z1]].map(([x, z]) => box(0.25, 0.8, 0.25, x, 0.4, z))]; })), mat('#e9d27a'), { cast: false });

  // ---- nước
  { const p = WATER.pond; mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2).scale(p.rx, 1, p.rz).translate(p.x, p.level, p.z), mat('#4f9fc4', { roughness: 0.15, metalness: 0.25, transparent: true, opacity: 0.82 }), { cast: false }); }

  // ---- cầu
  for (const b of BRIDGES) {
    const deck = [], rail = [];
    for (const s of b.slabs) deck.push(box(s.x[1] - s.x[0], 0.16, s.z[1] - s.z[0], (s.x[0] + s.x[1]) / 2, s.y - 0.08, (s.z[0] + s.z[1]) / 2));
    for (const side of [-1, 1]) { const c = b.at + side * (b.half + 0.1), len = b.to - b.from - 6, mid = (b.from + b.to) / 2, P = (t, y) => (b.axis === 'z' ? [c, y, t] : [t, y, c]); const top = b.rise + 0.95;
      rail.push(b.axis === 'z' ? box(0.14, 0.12, len, ...P(mid, top)) : box(len, 0.12, 0.14, ...P(mid, top)));
      for (let t = b.from + 3; t <= b.to - 3 + 1e-6; t += len / Math.round(len / 3)) { const [x, y, z] = P(t, 0); rail.push(box(0.16, top, 0.16, x, top / 2 + y, z)); deck.push(box(0.3, 3, 0.3, x, -1.5, z)); } }
    mesh(merge(deck), mat('#b9a58a')); mesh(merge(rail), mat('#c6433a', { roughness: 0.6 }));
  }

  // ---- nhà ở và cửa hàng (placeholder)
  const walls = ['#f1e9da', '#e4d6c0', '#d9e0e3', '#efe2dc', '#cfc3ae'], roofs = ['#47525f', '#5b6b76', '#7a4a3c', '#3f5d58', '#6a5d70'], awn = ['#c6433a', '#2f6f8f', '#d99a2b', '#4f7d52', '#8a4f7d'];
  const gb = gable(), unit = box(1, 1, 1, 0, 0.5, 0);
  for (const [zone, list] of byZone(HOUSES)) {
    const place = (o, h) => { o.position.set(h.x, gh(h.x, h.z), h.z); o.rotation.y = h.rot * Math.PI / 180; };
    const part = (geo, material, fn, opt) => inst(geo, material, list, (o, h) => { place(o, h); fn(o, h); }, opt);
    part(unit, mat('#ffffff'), (o, h) => o.scale.set(h.w, h.floors * 3, h.d), { color: h => walls[h.tint] });
    part(gb, mat('#ffffff', { roughness: 0.7 }), (o, h) => { o.position.y += h.floors * 3; o.scale.set(h.w + 0.9, 2.1, h.d + 1); }, { color: h => roofs[h.tint] });
    const win = [], frame = [];
    for (const h of list) { const a = h.rot * Math.PI / 180, f = h.d / 2, y = gh(h.x, h.z), at = (dx, dy, dz, w, hh) => ({ x: h.x + dx * Math.cos(a) + dz * Math.sin(a), y: y + dy, z: h.z - dx * Math.sin(a) + dz * Math.cos(a), a, w, h: hh });
      for (let fl = 0; fl < h.floors; fl++) for (const dx of [-h.w * 0.28, h.w * 0.28]) { if (h.kind === 'shop' && !fl) continue; win.push(at(dx, 1.7 + fl * 3, f + 0.02, 1.7, 1.2)); frame.push(at(dx, 1.05 + fl * 3, f + 0.1, 1.95, 0.1)); }
      if (h.kind === 'shop') win.push(at(0, 1.25, f + 0.02, h.w * 0.78, 2.2)); else { frame.push(at(0, 1.05, f + 0.04, 1.1, 2.1)); } }
    const put = (o, q) => { o.position.set(q.x, q.y, q.z); o.rotation.y = q.a; o.scale.set(q.w, q.h, 1); };
    const pane = mat('#9fc3dd', { roughness: 0.2, metalness: 0.3, emissive: '#ffcf7a', emissiveIntensity: 0 }); if (!glow.includes(pane)) glow.push(pane);
    inst(box(1, 1, 0.06), pane, win, put, { cast: false }); inst(box(1, 1, 0.08), mat('#5a463a'), frame, put, { cast: false });
    const shops = list.filter(h => h.kind === 'shop');
    inst(box(1, 0.12, 1.6), mat('#ffffff'), shops, (o, h) => { const a = h.rot * Math.PI / 180, f = h.d / 2 + 0.7; o.position.set(h.x + f * Math.sin(a), gh(h.x, h.z) + 2.65, h.z + f * Math.cos(a)); o.rotation.order = 'YXZ'; o.rotation.set(0.22, a, 0); o.scale.set(h.w - 0.6, 1, 1); }, { color: h => awn[h.tint] });
  }

  // ---- cây: gần thì tán đầy đủ, xa thì một khối thô
  const rough = g => flatten(g);
  const crown = (r, y) => merge([rough(new THREE.IcosahedronGeometry(r, 1)).translate(0, y, 0), rough(new THREE.IcosahedronGeometry(r * 0.72, 1)).translate(r * 0.7, y - r * 0.25, r * 0.2), rough(new THREE.IcosahedronGeometry(r * 0.68, 1)).translate(-r * 0.6, y - r * 0.15, -r * 0.35), rough(new THREE.IcosahedronGeometry(r * 0.6, 1)).translate(0, y + r * 0.65, 0)]);
  const cone = (r, h, y) => rough(new THREE.ConeGeometry(r, h, 8)).translate(0, y + h / 2, 0);
  const KINDS = {
    cedar: { colors: ['#2f6b45', '#3b7a4a', '#285a3e'], crown: merge([cone(1.7, 3, 1.3), cone(1.35, 2.8, 2.8), cone(0.95, 2.6, 4.3)]), far: cone(1.6, 5.8, 1.2) },
    pine: { colors: ['#3f6b3f', '#4c7a45'], crown: merge([cone(2, 1.2, 2.2), cone(1.6, 1.1, 3.1), cone(1.1, 1.2, 3.9)]), far: cone(1.8, 3, 2.1) },
    broad: { colors: ['#5f9c4a', '#77ad52', '#4f8a47'], crown: crown(1.6, 3.4), far: rough(new THREE.IcosahedronGeometry(2, 0)).translate(0, 3.4, 0) },
    sakura: { colors: ['#f4b9cb', '#f8cdd9', '#ee9fb8'], crown: crown(1.7, 3.2), far: rough(new THREE.IcosahedronGeometry(2.1, 0)).translate(0, 3.2, 0) },
    maple: { colors: ['#d0482f', '#e07a2e', '#b83a34'], crown: crown(1.45, 3.1), far: rough(new THREE.IcosahedronGeometry(1.8, 0)).translate(0, 3.1, 0) },
    ginkgo: { colors: ['#e8c84a', '#d9b93a', '#a9c152'], crown: merge([cone(1.6, 3.4, 1.9), cone(1.1, 2.6, 3.6)]), far: cone(1.6, 4.4, 1.9) },
    willow: { colors: ['#9dbf63', '#8db35a'], crown: merge([rough(new THREE.IcosahedronGeometry(1.7, 1)).scale(1, 0.8, 1).translate(0, 3.3, 0), ...[0, 1, 2, 3, 4, 5, 6].map(i => rough(new THREE.ConeGeometry(0.35, 2.2, 5)).rotateX(Math.PI).translate(Math.sin(i) * 1.45, 2.3, Math.cos(i) * 1.45))]), far: rough(new THREE.IcosahedronGeometry(2, 0)).translate(0, 3, 0) },
  };
  const trunk = rough(new THREE.CylinderGeometry(0.14, 0.24, 2.6, 6)).translate(0, 1.3, 0), leaf = mat('#ffffff', { flatShading: true });
  for (const [zone, list] of byZone(TREES)) {
    const cells = new Map(); for (const t of list) { const k = `${Math.floor(t.x / 60)}|${Math.floor(t.z / 60)}`; (cells.get(k) ?? cells.set(k, []).get(k)).push(t); }
    for (const cell of cells.values()) {
      const near = new THREE.Group(), far = new THREE.Group(); root.add(near, far);
      const place = (o, t) => { o.position.set(t.x, gh(t.x, t.z), t.z); o.rotation.y = t.x * 3.7; o.scale.setScalar(t.s); };
      inst(trunk, mat('#7a5a44'), cell, place, { parent: near });
      for (const kind of new Set(cell.map(t => t.kind))) {
        const l = cell.filter(t => t.kind === kind), K = KINDS[kind], color = (t, i) => K.colors[i % K.colors.length];
        inst(K.crown, leaf, l, place, { color, parent: near }); inst(K.far, leaf, l, place, { color, parent: far, cast: false });
      }
      lods.push({ near, far, x: cell.reduce((s, t) => s + t.x, 0) / cell.length, z: cell.reduce((s, t) => s + t.z, 0) / cell.length });
    }
  }

  // ---- hoa bốn mùa, bụi cỏ: chỉ hiện khi ở gần
  let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const detail = (x, z, r, draw) => { const g = new THREE.Group(); root.add(g); draw(g); details.push({ g, x, z, r }); };
  const bloom = merge([flatten(new THREE.IcosahedronGeometry(0.17, 0)).translate(0, 0.36, 0), box(0.025, 0.34, 0.025, 0, 0.17, 0)]);
  for (const s of SEASONS) {
    const cx = (s.x[0] + s.x[1]) / 2, cz = (s.z[0] + s.z[1]) / 2, list = [];
    for (let z = s.z[0]; z < s.z[1]; z += 1.2) for (let x = s.x[0]; x < s.x[1]; x += 0.55) { const px = x + rnd() * 0.3, pz = z + rnd() * 0.5; if (roadGap(px, pz) > 0.3) list.push({ x: px, z: pz }); }
    detail(cx, cz, 0, g => inst(bloom, mat('#ffffff'), list, (o, f) => { o.position.set(f.x, gh(f.x, f.z), f.z); o.scale.setScalar(0.8 + rnd() * 0.6); }, { color: (f, i) => s.colors[Math.floor((f.z - s.z[0]) / 1.7) % 3], cast: false, parent: g }));
  }
  const tuft = merge([0, 1, 2].map(i => flatten(new THREE.ConeGeometry(0.045, 0.32, 4)).translate(Math.sin(i * 2.1) * 0.07, 0.14, Math.cos(i * 2.1) * 0.07)));
  { const list = [], free = (x, z) => roadGap(x, z) > 0.3 && gh(x, z) > -0.05 && ![...moduleRects, ...RESERVED, ...PLAZAS].some(r => x > r.x[0] - 0.3 && x < r.x[1] + 0.3 && z > r.z[0] - 0.3 && z < r.z[1] + 0.3);
    for (let k = 0; k < 600; k++) { const x = B.x[0] + rnd() * (B.x[1] - B.x[0]), z = B.z[0] + rnd() * (B.z[1] - B.z[0]); if (free(x, z)) list.push({ x, z }); }
    detail(0, 0, 0, g => inst(tuft, mat('#74a84e'), list, (o, f) => { o.position.set(f.x, gh(f.x, f.z), f.z); o.scale.setScalar(0.7 + rnd()); }, { cast: false, parent: g })); }

  // ---- đèn đường, cột điện phố, lầu vọng cảnh, cổng torii
  const bulb = mat('#f7f1de', { emissive: '#ffd58a', emissiveIntensity: 0 }); glow.push(bulb);
  const lampAt = dy => (o, l) => o.position.set(l.x, gh(l.x, l.z) + dy, l.z);
  inst(merge([box(0.12, 3.2, 0.12, 0, 1.6, 0), box(0.42, 0.08, 0.42, 0, 3.55, 0)]), mat('#4d5560'), LAMPS, lampAt(0)); inst(box(0.28, 0.34, 0.28), bulb, LAMPS, lampAt(3.35), { cast: false });
  for (const p of PAVILIONS) {
    const y = gh(p.x, p.z), g = [box(6, 0.12, 6, p.x, y + 0.02, p.z)];
    mesh(merge(g), mat('#b59b7c'), { cast: false });
    mesh(merge([-2.6, 2.6].flatMap(a => [-2.6, 2.6].map(b => box(0.26, 3, 0.26, p.x + a, y + 1.5, p.z + b)))), mat('#8a3b30'));
    mesh(merge([flatten(new THREE.ConeGeometry(4.8, 1.6, 4)).rotateY(Math.PI / 4).translate(p.x, y + 3.8, p.z), box(6.2, 0.18, 6.2, p.x, y + 3.05, p.z)]), mat('#43505c', { roughness: 0.7 }));
  }
  for (const t of TORII) { const g = new THREE.Group(); g.position.set(t.x, gh(t.x, t.z), t.z); g.rotation.y = t.yaw; root.add(g); mesh(merge([box(0.34, 3.6, 0.34, -2, 1.8, 0), box(0.34, 3.6, 0.34, 2, 1.8, 0), box(5.6, 0.34, 0.5, 0, 3.7, 0), box(4.6, 0.22, 0.3, 0, 3.0, 0)]), mat('#c23b2e', { roughness: 0.6 }), { parent: g }); }

  // ---- mái che và vỏ ngoài tạm của nhà chứa phòng ngủ và lớp học (nội thất là của module)
  const shell = (x0, x1, z0, z1, h, wall, roof, openings, rise) => {
    const T = 0.16, parts = [];
    const side = (axis, at, from, to) => { // tường ngoài có khoét lỗ cửa
      const holes = openings.filter(o => o.axis === axis && Math.abs(o.at - at) < 0.01).sort((a, b) => a.from - b.from); let s = from;
      const piece = (a, b, y0, y1) => { if (b - a > 0.01 && y1 - y0 > 0.01) parts.push(axis === 'x' ? box(b - a, y1 - y0, T, (a + b) / 2, (y0 + y1) / 2, at) : box(T, y1 - y0, b - a, at, (y0 + y1) / 2, (a + b) / 2)); };
      for (const o of holes) { piece(s, o.from, 0, h); piece(o.from, o.to, 0, o.y0); piece(o.from, o.to, o.y1, h); s = o.to; }
      piece(s, to, 0, h);
    };
    side('x', z0, x0, x1); side('x', z1, x0, x1); side('z', x0, z0, z1); side('z', x1, z0, z1);
    mesh(merge(parts), mat(wall));
    mesh(merge([box(x1 - x0 + 0.8, 0.14, z1 - z0 + 0.8, (x0 + x1) / 2, h + 0.12, (z0 + z1) / 2), gable().scale(x1 - x0 + 0.9, rise, z1 - z0 + 1).translate((x0 + x1) / 2, h + 0.19, (z0 + z1) / 2)]), mat(roof, { roughness: 0.7 }));
  };
  // phòng ngủ: chừa cửa hướng nam và cửa sổ hướng bắc; tọa độ lấy theo vị trí module
  { const [px, , pz] = moduleById('bedroom').position, x = a => px + a, z = a => pz + a;
    shell(x(-2.62), x(2.62), z(-3.27), z(3.27), 3.05, '#efe6d6', '#4a5663', [{ axis: 'x', at: z(3.27), from: x(0.7), to: x(1.67), y0: 0, y1: 2.14 }, { axis: 'x', at: z(-3.27), from: x(-1.45), to: x(1.45), y0: 0.55, y1: 2.66 }], 1.7);
    mesh(box(2.4, 0.08, 1.3, x(1.2), 2.45, z(3.9)), mat('#4a5663')); } // mái hiên cửa
  // lớp học xoay -90°; cửa hướng nam, ba cửa sổ hướng bắc
  { const [px, , pz] = moduleById('classroom').position, z = a => pz + a, x = a => px - a; // đổi từ tọa độ lớp học
    shell(x(5.62), x(-4.84), z(-4.84), z(4.95), 3.34, '#e7e2d6', '#7a4a3c', [{ axis: 'x', at: z(4.95), from: x(4.4), to: x(3.4), y0: 0, y1: 2.18 },
      ...[-2.75, 0.4, 3.55].map(c => ({ axis: 'x', at: z(-4.84), from: x(c + 1.1), to: x(c - 1.1), y0: 0.92, y1: 2.72 }))], 1.8); }

  // ---- hậu cảnh: hai lớp núi xa và đảo mây thấp
  const ridge = (radius, height, color, seed0) => {
    const n = 90, p = [], idx = []; let s = seed0; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, h = height * (0.45 + 0.55 * Math.abs(Math.sin(i * 0.37 + seed0) * Math.cos(i * 0.13))) * (i === n ? 1 : 0.85 + r() * 0.3); p.push(Math.sin(a) * radius, -6, Math.cos(a) * radius, Math.sin(a) * radius * 1.04, h, Math.cos(a) * radius * 1.04); }
    for (let i = 0; i < n; i++) { const q = i * 2; idx.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx);
    const m = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, fog: false }); const o = mesh(g, m, { cast: false, recv: false }); return { o, m, color: C(color) };
  };
  const ridges = [ridge(640, 90, '#8fb0d8', 41), ridge(520, 48, '#6b93a8', 77)];

  return {
    root,
    setTime(t) {
      for (const m of glow) m.emissiveIntensity = t.glow * 0.65;
      ridges.forEach((r, i) => r.m.color.copy(r.color).lerp(C(t.low), i ? 0.3 : 0.55).multiplyScalar(t.night ? 0.45 : 1));
    },
    update(x, z) {
      for (const d of details) d.g.visible = Math.hypot(x - d.x, z - d.z) < d.r + 45;
      for (const l of lods) { const d = Math.hypot(x - l.x, z - l.z); l.near.visible = d < 120; l.far.visible = !l.near.visible; }
    },
  };
}

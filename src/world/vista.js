// Cảnh nhìn xa ngoài khu đi bộ: triền dốc xuống vịnh, xóm nhà, đường tàu ven biển, bến cảng, hải đăng, đảo và các lớp núi.
// Chỉ để ngắm: không va chạm, hình đơn giản và dùng InstancedMesh cho nhẹ.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { uTime, rng, toon, waterMaterial } from './anime.js';

const C = c => new THREE.Color(c), smooth = THREE.MathUtils.smoothstep;
const SEA = -6.5;
const flatten = g => { const n = g.index ? g.toNonIndexed() : g; n.deleteAttribute('uv'); return n; };
const box = (w, h, d, x = 0, y = 0, z = 0) => flatten(new THREE.BoxGeometry(w, h, d)).translate(x, y, z);
const bump = (x, z, cx, cz, rx, rz) => Math.exp(-(((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2));

/** Cao độ phía nam (z >= 30): khu đi bộ ở 0 m, dốc thoải xuống vịnh, hai mũi đất ôm hai bên. */
export function coastHeight(x, z) {
  const reach = 68 + 14 * Math.sin(x * 0.021 + 1) + 6 * Math.sin(x * 0.067);
  let h = -10 * smooth(z, 30, reach);
  const k = smooth(z, 34, 60) * smooth(Math.abs(x), 16, 60); // giữa để trống cho thấy biển // mép khu đi bộ luôn phẳng
  h += k * (21 * bump(x, z, -125, 85, 55, 58) + 16 * bump(x, z, 120, 70, 48, 45) + 8 * bump(x, z, -205, 190, 60, 45) + 0.7 * Math.sin(x * 0.11) * Math.sin(z * 0.09));
  return h - 5 * smooth(z, 170, 230) * (1 - bump(x, z, -205, 190, 60, 45));
}

export function buildVista(root) {
  const r = rng(131), dummy = new THREE.Object3D(), waters = [], glow = [];
  const mesh = (geo, material) => { const m = new THREE.Mesh(geo, material); root.add(m); return m; };
  const inst = (geo, material, list, place, color) => {
    const m = new THREE.InstancedMesh(geo, material, list.length);
    list.forEach((it, i) => { dummy.position.set(0, 0, 0); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); place(dummy, it, i); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); if (color) m.setColorAt(i, C(color(it, i))); });
    m.computeBoundingSphere(); root.add(m); return m;
  };

  // ---- bờ biển
  {
    const g = new THREE.PlaneGeometry(640, 220, 213, 88).rotateX(-Math.PI / 2).translate(0, 0, 30 + 110), p = g.attributes.position, col = [];
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), y = coastHeight(x, z); p.setY(i, y - 0.02);
      const c = C(y < SEA - 0.6 ? '#4d8f9c' : y < SEA + 0.7 ? '#efdcaa' : '#79b852');
      if (y >= SEA + 0.7) c.lerp(C('#4f9457'), Math.max(0, Math.sin(x * 0.07) * Math.sin(z * 0.053))).lerp(C('#a9d266'), Math.max(0, Math.sin(x * 0.031 + z * 0.047)) * 0.7);
      col.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); mesh(g, toon('#ffffff', { vertexColors: true }));
  }
  const sea = waterMaterial({ deep: '#135fb4', shallow: '#2fa6dc', opacity: 1 }); waters.push(sea);
  mesh(new THREE.PlaneGeometry(2400, 1100).rotateX(-Math.PI / 2).translate(0, SEA, 45 + 550), sea);

  // ---- xóm nhà trên triền dốc và phía sau khu đi bộ
  const houses = [];
  const clusters = [[-48, 47, 24, 9, 22], [50, 45, 24, 9, 22], [-105, 72, 34, 22, 30], [108, 62, 30, 18, 26], [-75, -20, 22, 34, 18], [72, 18, 22, 30, 14], [20, -68, 55, 14, 22]];
  for (const [cx, cz, rx, rz, n] of clusters) for (let k = 0, t = 0; k < n && t < n * 20; t++) {
    const x = cx + (r() * 2 - 1) * rx, z = cz + (r() * 2 - 1) * rz, y = z > 30 ? coastHeight(x, z) : 0;
    if (y < SEA + 1.2 || (Math.abs(x) < 20 && z > 30) || (Math.abs(x) < 38 && z > -52 && z < 44) || houses.some(h => Math.hypot(h.x - x, h.z - z) < 7)) continue;
    houses.push({ x, y, z, a: (r() - 0.5) * 0.7 + (z > 30 ? 0 : Math.PI), w: 4.5 + r() * 3, d: 4 + r() * 2, h: 2.6 + (r() > 0.6) * 2.4, wall: Math.floor(r() * 5), roof: Math.floor(r() * 6) }); k++;
  }
  const shape = new THREE.Shape(); shape.moveTo(-0.5, 0); shape.lineTo(0.5, 0); shape.lineTo(0, 1); shape.closePath();
  const gable = flatten(new THREE.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false })).translate(0, 0, -0.5).rotateY(Math.PI / 2);
  const at = (o, h) => { o.position.set(h.x, h.y, h.z); o.rotation.y = h.a; };
  inst(box(1, 1, 1, 0, 0.5, 0), toon('#ffffff'), houses, (o, h) => { at(o, h); o.position.y -= 1; o.scale.set(h.w, h.h + 1, h.d); }, h => ['#fffaf0', '#fbe9cf', '#e8f0f6', '#f8ded6', '#eee6d8'][h.wall]);
  inst(gable, toon('#ffffff'), houses, (o, h) => { at(o, h); o.position.y += h.h; o.scale.set(h.w + 0.7, 1.7, h.d + 0.9); }, h => ['#4d5f7d', '#4b5468', '#5b6e8c', '#3f5470', '#9a5646', '#56667f'][h.roof]);
  const pane = toon('#5d83a8', { emissive: '#ffc96b', emissiveIntensity: 0 }); glow.push(pane);
  const windows = houses.flatMap(h => [-0.24, 0.24].flatMap(dx => (h.h > 3 ? [1.3, 3.6] : [1.3]).map(dy => ({ ...h, dx, dy }))));
  inst(box(1, 1, 0.12), pane, windows, (o, w) => { const c = Math.cos(w.a), s = Math.sin(w.a), lx = w.dx * w.w, lz = -w.d / 2 - 0.02; o.position.set(w.x + lx * c + lz * s, w.y + w.dy, w.z - lx * s + lz * c); o.rotation.y = w.a; o.scale.set(w.w * 0.22, 0.9, 1); });

  // ---- rừng trên triền và mũi đất: tán khối mềm
  const tree = []; for (let i = 0; i < 5000 && tree.length < 650; i++) {
    const x = (r() * 2 - 1) * 240, z = 36 + r() * 140, y = coastHeight(x, z);
    if (y < SEA + 1.4 || Math.abs(x) < (z > 30 ? 32 : 0) || houses.some(h => Math.hypot(h.x - x, h.z - z) < 5.5) || (y < -1 && Math.sin(x * 0.07) * Math.sin(z * 0.053) < 0.15 && r() < 0.85)) continue;
    tree.push({ x, y, z, s: 0.7 + r() * 1.1 });
  }
  inst(new THREE.IcosahedronGeometry(1, 1), toon('#ffffff'), tree, (o, t) => { o.position.set(t.x, t.y + t.s * 0.7, t.z); o.scale.set(t.s, t.s * 1.15, t.s); }, (t, i) => ['#3f8f52', '#57a552', '#2f7a55', '#74b552', '#e89ab8'][i % 23 === 0 ? 4 : i % 4]);

  // ---- đê chắn sóng, hải đăng, thuyền
  {
    const pier = []; for (let i = 0; i < 26; i++) pier.push(box(4.2, 2.4, 3, 70 - i * 2.4, SEA + 0.1, 104 + Math.sin(i * 0.11) * 12));
    mesh(mergeGeometries(pier), toon('#c9cbd2'));
    const x = 9, z = 104 + Math.sin(26 * 0.11) * 12;
    mesh(new THREE.CylinderGeometry(1.3, 2, 11, 12).translate(x, SEA + 6.5, z), toon('#fbf8f0'));
    mesh(new THREE.CylinderGeometry(1.5, 1.5, 1.6, 12).translate(x, SEA + 12.8, z), toon('#d9443a'));
    mesh(new THREE.ConeGeometry(1.9, 1.5, 12).translate(x, SEA + 14.3, z), toon('#3a3f55'));
    const lamp = toon('#fff4c4', { emissive: '#ffd86a', emissiveIntensity: 0 }); glow.push(lamp);
    mesh(new THREE.CylinderGeometry(1.56, 1.56, 0.7, 12).translate(x, SEA + 12.8, z), lamp);
  }
  const boats = [[24, 86, 0.3], [40, 94, -0.4], [-22, 98, 1.2], [46, 140, 0.1], [-10, 165, -0.9]].map(([x, z, a]) => {
    const g = new THREE.Group(); g.position.set(x, SEA, z); g.rotation.y = a; root.add(g);
    for (const [geo, color] of [[box(6, 1.1, 2.2, 0, 0.45, 0), '#f7f4ea'], [box(6.05, 0.3, 2.25, 0, 0.15, 0), '#c4453c'], [box(2, 1.2, 1.6, -0.8, 1.6, 0), '#8fc0e0'], [box(0.12, 3, 0.12, 1.2, 2.4, 0), '#6b5a4a']]) g.add(new THREE.Mesh(geo, toon(color)));
    return g;
  });

  // ---- đường tàu ven biển và đoàn tàu hai toa chạy qua lại
  const line = new THREE.CatmullRomCurve3([-230, -170, -110, -60, 0, 60, 110, 175, 250].map(x => { let z = 46; while (z < 200 && coastHeight(x, z) > SEA + 2.2) z += 1; return new THREE.Vector3(x, SEA + 2.4, z - 3); }));
  {
    const bed = new THREE.TubeGeometry(line, 240, 1.7, 4); bed.scale(1, 0.22, 1); bed.translate(0, (SEA + 2.2) * 0.78, 0); mesh(bed, toon('#a59c93'));
    const piers = []; for (let i = 0; i <= 90; i++) { const q = line.getPointAt(i / 90); piers.push(box(0.8, 3, 0.8, q.x, SEA + 0.6, q.z)); }
    mesh(mergeGeometries(piers), toon('#b4b2b8'));
  }
  const cars = [0, 1].map(() => {
    const g = new THREE.Group(); root.add(g);
    for (const [geo, color] of [[box(2.3, 2.2, 8, 0, 1.7, 0), '#f4efe0'], [box(2.34, 0.5, 8.02, 0, 1.05, 0), '#2f8f6f'], [box(2.34, 0.75, 7, 0, 2.15, 0), '#4f6c92'], [box(2.1, 0.3, 7.8, 0, 2.95, 0), '#8a8f9c']]) g.add(new THREE.Mesh(geo, toon(color)));
    return g;
  });

  // ---- chim biển
  const wing = new THREE.BufferGeometry(); wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, -1.1, 0.35, -0.2, -0.15, 0, 0.35, 0, 0, 0, 0.15, 0, 0.35, 1.1, 0.35, -0.2], 3));
  const gullMat = new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide });
  const gulls = Array.from({ length: 9 }, (_, i) => { const m = mesh(wing, gullMat); m.userData = { cx: -20 + r() * 60, cz: 70 + r() * 60, rad: 10 + r() * 22, y: 7 + r() * 9, sp: 0.12 + r() * 0.1, ph: i * 2.3 }; return m; });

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
  range(0, 0, 130, 130, 27, 41, '#86c46a', '#3f8468', 0.08);
  range(0, 0, 270, 200, 62, 77, '#6fb58c', '#366c86', 0.25);
  range(0, 0, 500, 280, 125, 12, '#8fb6e4', '#5a7cbc', 0.45);
  for (const [x, z, rad, h, s] of [[-90, 330, 10, 16, 5], [150, 430, 30, 30, 9], [60, 560, 40, 22, 3]]) { const g = new THREE.ConeGeometry(rad * 2.2, h, 14, 3), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + 0.3 * Math.sin(p.getX(i) * 0.3 + p.getZ(i) * 0.5 + s); p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k); } g.computeVertexNormals(); mesh(g.translate(x, SEA + h / 2 - 1, z), toon('#3f7f6e')); }

  // ---- vòng quay bỏ hoang trên mũi đất phía tây
  const wheel = new THREE.Group();
  { const x = -82, z = 82, y = coastHeight(x, z), R = 13, stand = new THREE.Group(); stand.position.set(x, y, z); stand.rotation.y = 1.0; root.add(stand); wheel.position.y = R + 2.5; stand.add(wheel);
    const rim = [new THREE.TorusGeometry(R, 0.22, 6, 48), new THREE.TorusGeometry(R * 0.72, 0.14, 6, 40), ...Array.from({ length: 8 }, (_, i) => new THREE.BoxGeometry(0.14, R * 2, 0.14).rotateZ(i * Math.PI / 8))].map(flatten);
    wheel.add(new THREE.Mesh(mergeGeometries(rim), toon('#e9edf2')));
    for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, car = new THREE.Mesh(box(1.7, 1.6, 1.5, 0, -0.9, 0), toon(['#d96a5b', '#e8c15a', '#6fa3c9', '#8fbf8a'][i % 4])); car.position.set(Math.cos(a) * R, Math.sin(a) * R, 0); wheel.add(car); }
    stand.add(new THREE.Mesh(mergeGeometries([-1.5, 1.5].flatMap(dz => [-1, 1].map(s => box(0.5, R + 4, 0.5).rotateZ(s * 0.33).translate(s * 2.4, (R + 2.5) / 2, dz)))), toon('#c9cfd8'))); }

  let t = 0;
  return {
    waters,
    setTime(tm) {
      for (const g of glow) g.emissiveIntensity = tm.glow;
      for (const q of ranges) q.m.color.set('#ffffff').lerp(C(tm.low), tm.glow * (0.3 + q.far * 0.5)).multiplyScalar(tm.night ? 0.4 : 1);
    },
    update(dt) {
      t += dt;
      wheel.rotation.z = t * 0.03; for (const c of wheel.children) if (c.position.lengthSq() > 1) c.rotation.z = -wheel.rotation.z;
      boats.forEach((b, i) => { b.position.y = SEA + Math.sin(t * 1.3 + i * 2) * 0.12; b.rotation.z = Math.sin(t * 0.9 + i) * 0.04; });
      const u = (t * 0.022) % 2, run = u < 1 ? u : 2 - u;
      cars.forEach((c, i) => { const k = THREE.MathUtils.clamp(run * 0.94 + i * 0.0175, 0, 1), q = line.getPointAt(k), d = line.getTangentAt(k); c.position.set(q.x, q.y - 0.1, q.z); c.rotation.y = Math.atan2(d.x, d.z); });
      for (const g of gulls) { const d = g.userData, a = uTime.value * d.sp + d.ph; g.position.set(d.cx + Math.cos(a) * d.rad, d.y + Math.sin(a * 3) * 0.6, d.cz + Math.sin(a) * d.rad); g.rotation.y = -a; g.scale.y = 0.4 + Math.abs(Math.sin(uTime.value * 4 + d.ph)) * 1.4; }
    },
  };
}

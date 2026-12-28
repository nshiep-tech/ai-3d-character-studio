import * as THREE from 'three';
const wide = new THREE.Matrix4(), inv = new THREE.Matrix4(), eye = new THREE.Frustum(), ball = new THREE.Sphere(new THREE.Vector3(), 9);
// Đám đông vật thể (cây, bụi, đá): chỉ vẽ những cái nằm trong khoảng [from, to) mét quanh người đi, không tốn thêm lượt vẽ.
export class Crowd {
  constructor(tiny = 0) { this.tiny = tiny; this.list = []; this.fine = []; this.x = this.z = Infinity; }
  add(m, from = 0, to = Infinity) { const g = m.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); const s = g.boundingSphere, rad = s.center.length() + s.radius; this.list.push({ m, rad, from, to, mat: m.instanceMatrix.array.slice(), col: m.instanceColor?.array.slice() }); }
  /** Lưới đã chia ô: xa hơn `far` mét thì bỏ các chi tiết mảnh ở cuối danh sách tam giác. */
  trim(m, far) { const g = m.geometry, n = g.userData.thin; if (n) this.fine.push({ g, far, all: g.index.count, big: g.index.count - n }); }
  /** Xếp lại khi người đi được 2 m hoặc quay chừng 7 độ. Cái ở ngoài tầm mắt (nới rộng 1,6 lần) và xa hơn 26 m thì khỏi vẽ, cái nhìn chỉ còn vài điểm ảnh (bán kính / khoảng cách < tiny) cũng vậy; gần hơn vẫn giữ để còn bóng đổ. */
  update(x, z, camera) {
    const e = camera?.matrixWorld.elements, L = this.look, turned = e && !(L && L[0] * e[8] + L[1] * e[9] + L[2] * e[10] > 0.9925 && L[3] === camera.projectionMatrix.elements[0]), moved = Math.hypot(x - this.x, z - this.z) >= 2; if (!moved && !turned) return;
    if (moved) { this.x = x; this.z = z; for (const { g, far, all, big } of this.fine) { const b = g.boundingBox, d = Math.hypot(Math.max(0, b.min.x - x, x - b.max.x), Math.max(0, b.min.z - z, z - b.max.z)); g.setDrawRange(0, d > far ? big : all); } }
    if (e) { this.look = [e[8], e[9], e[10], camera.projectionMatrix.elements[0]]; wide.copy(camera.projectionMatrix); wide.elements[0] *= 0.62; wide.elements[5] *= 0.62; eye.setFromProjectionMatrix(wide.multiply(inv.copy(camera.matrixWorld).invert())); }
    for (const l of this.list) {
      const { m, mat, col } = l, a = m.instanceMatrix.array, c = m.instanceColor?.array; let n = 0;
      for (let i = 0; i < mat.length; i += 16) { const d = Math.hypot(mat[i + 12] - x, mat[i + 14] - z); if (d < l.from || d >= l.to) continue; if (e && d > 26) { ball.center.set(mat[i + 12], mat[i + 13], mat[i + 14]); const size = l.rad * Math.max(Math.hypot(mat[i], mat[i + 1], mat[i + 2]), Math.hypot(mat[i + 4], mat[i + 5], mat[i + 6]), Math.hypot(mat[i + 8], mat[i + 9], mat[i + 10])); if (size < d * this.tiny) continue; ball.radius = size + 1; if (!eye.intersectsSphere(ball)) continue; } for (let k = 0; k < 16; k++) a[n * 16 + k] = mat[i + k]; if (c) for (let k = 0, j = i / 16 * 3; k < 3; k++) c[n * 3 + k] = col[j + k]; n++; }
      m.count = n; if (!n) continue; m.instanceMatrix.needsUpdate = true; if (c) m.instanceColor.needsUpdate = true; m.computeBoundingSphere();
    }
  }
}

/** Chia một khối lớn thành các ô vuông `size` mét theo mặt đất. Các ô dùng chung đỉnh, chỉ khác danh sách tam giác, nên không tốn thêm bộ nhớ đỉnh.
 * Tam giác mảnh hơn 9 cm hoặc cạnh dưới 20 cm xếp cuối, để ở xa khỏi vẽ (userData.thin là số chỉ mục của phần đó). */
export function tiles(geo, size) {
  const p = geo.attributes.position, ix = geo.index?.array, total = ix ? ix.length : p.count, at = i => (ix ? ix[i] : i), groups = geo.groups.length ? geo.groups : [{ start: 0, count: total, materialIndex: 0 }], cells = new Map();
  const E = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], slim = (a, b, c) => { E[0].fromBufferAttribute(p, a); E[1].fromBufferAttribute(p, b); E[2].fromBufferAttribute(p, c); const x = E[0].distanceTo(E[1]), y = E[1].distanceTo(E[2]), z = E[2].distanceTo(E[0]), L = Math.max(x, y, z), s = (x + y + z) / 2; return L < 0.2 || 2 * Math.sqrt(Math.max(0, s * (s - x) * (s - y) * (s - z))) / L < 0.09; };
  groups.forEach((g, gi) => { for (let i = g.start; i < Math.min(total, g.start + g.count); i += 3) { const a = at(i), b = at(i + 1), c = at(i + 2), k = `${Math.floor((p.getX(a) + p.getX(b) + p.getX(c)) / 3 / size)},${Math.floor((p.getZ(a) + p.getZ(b) + p.getZ(c)) / 3 / size)}`; let l = cells.get(k); if (!l) cells.set(k, l = groups.map(() => [])); l[gi].push(a, b, c); } });
  return [...cells.values()].map(lists => {
    let thin = 0; const last = 0; lists.forEach((l, k) => { if (k !== last) return; const big = [], fine = []; for (let i = 0; i < l.length; i += 3) (slim(l[i], l[i + 1], l[i + 2]) ? fine : big).push(l[i], l[i + 1], l[i + 2]); lists[k] = big.concat(fine); thin = fine.length; }); const order = lists.map((_, i) => i).reverse(); // mái (nhóm sau) đứng trước, tường và chi tiết mảnh đứng cuối
    const o = new THREE.BufferGeometry(), box = new THREE.Box3(), v = new THREE.Vector3(), all = order.flatMap(i => lists[i]); for (const [n, a] of Object.entries(geo.attributes)) o.setAttribute(n, a); o.setIndex(new THREE.BufferAttribute(p.count > 65535 ? new Uint32Array(all) : new Uint16Array(all), 1));
    let s = 0; if (geo.groups.length) order.forEach(i => { const l = lists[i]; if (l.length) o.addGroup(s, l.length, groups[i].materialIndex); s += l.length; }); o.userData.thin = thin;
    for (const i of all) box.expandByPoint(v.fromBufferAttribute(p, i)); o.boundingBox = box; o.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); return o;
  });
}

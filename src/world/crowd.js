import * as THREE from 'three';
// Đám đông vật thể (cây, bụi, đá): chỉ vẽ những cái nằm trong khoảng [from, to) mét quanh người đi, không tốn thêm lượt vẽ.
export class Crowd {
  constructor() { this.list = []; this.x = this.z = Infinity; }
  add(m, from = 0, to = Infinity) { this.list.push({ m, from, to, mat: m.instanceMatrix.array.slice(), col: m.instanceColor?.array.slice() }); }
  /** Xếp lại khi người đi được 2 m. */
  update(x, z) {
    if (Math.hypot(x - this.x, z - this.z) < 2) return; this.x = x; this.z = z;
    for (const l of this.list) {
      const { m, mat, col } = l, a = m.instanceMatrix.array, c = m.instanceColor?.array; let n = 0;
      for (let i = 0; i < mat.length; i += 16) { const d = Math.hypot(mat[i + 12] - x, mat[i + 14] - z); if (d < l.from || d >= l.to) continue; for (let k = 0; k < 16; k++) a[n * 16 + k] = mat[i + k]; if (c) for (let k = 0, j = i / 16 * 3; k < 3; k++) c[n * 3 + k] = col[j + k]; n++; }
      m.count = n; m.visible = n > 0; if (!n) continue; m.instanceMatrix.needsUpdate = true; if (c) m.instanceColor.needsUpdate = true; m.computeBoundingSphere();
    }
  }
}

/** Chia một khối lớn thành các ô vuông `size` mét theo mặt đất. Các ô dùng chung đỉnh, chỉ khác danh sách tam giác, nên không tốn thêm bộ nhớ đỉnh. */
export function tiles(geo, size) {
  const p = geo.attributes.position, ix = geo.index?.array, total = ix ? ix.length : p.count, at = i => (ix ? ix[i] : i), groups = geo.groups.length ? geo.groups : [{ start: 0, count: total, materialIndex: 0 }], cells = new Map();
  groups.forEach((g, gi) => { for (let i = g.start; i < Math.min(total, g.start + g.count); i += 3) { const a = at(i), b = at(i + 1), c = at(i + 2), k = `${Math.floor((p.getX(a) + p.getX(b) + p.getX(c)) / 3 / size)},${Math.floor((p.getZ(a) + p.getZ(b) + p.getZ(c)) / 3 / size)}`; let l = cells.get(k); if (!l) cells.set(k, l = groups.map(() => [])); l[gi].push(a, b, c); } });
  return [...cells.values()].map(lists => {
    const o = new THREE.BufferGeometry(), box = new THREE.Box3(), v = new THREE.Vector3(), all = lists.flat(); for (const [n, a] of Object.entries(geo.attributes)) o.setAttribute(n, a); o.setIndex(new THREE.BufferAttribute(p.count > 65535 ? new Uint32Array(all) : new Uint16Array(all), 1));
    let s = 0; if (geo.groups.length) lists.forEach((l, i) => { if (l.length) o.addGroup(s, l.length, groups[i].materialIndex); s += l.length; });
    for (const i of all) box.expandByPoint(v.fromBufferAttribute(p, i)); o.boundingBox = box; o.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); return o;
  });
}

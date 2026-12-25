import * as THREE from 'three';
import { Navigation } from './Navigation.js';
/** Phần chung của mọi căn phòng: danh sách đồ dời được, vùng va chạm, thêm và đặt đồ. */
export class RoomBase {
  constructor(bounds, places) { this.group = new THREE.Group(); this.group.name = 'room'; this.nav = new Navigation(bounds); this.places = places; this.floorHit = null; this.items = []; this.fixed = []; this._inst = []; }
  /** Gom những gì `build` thêm vào thành một món đồ có thể dời, xoay, cất. */
  _item(kind, name, x, z, w, d, build, o = {}) {
    const root = new THREE.Group(), inner = new THREE.Group(), g = this.group; root.position.set(x, 0, z); inner.position.set(-x, 0, -z); root.add(inner); g.add(root); this.group = inner; build(); this.group = g;
    const it = { id: o.id ?? `b${this.items.length}`, kind, name, root, x, z, r: 0, w, d, gone: false, home: [x, z, 0], solid: o.solid !== false, place: o.place, added: !!o.added }; root.userData.item = it; root.traverse(m => { m.userData.item = it; }); this.items.push(it); return it;
  }
  add(geo, mat, { cast = true, recv = true, parent = this.group } = {}) { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = recv; parent.add(m); return m; }
  /** Dựng lại vùng va chạm theo vị trí hiện tại của đồ đạc. */
  refreshNav() { const b = this.nav.boxes; b.length = 0; b.push(...this.fixed); for (const it of this.items) if (!it.gone && it.solid) b.push(this.boxOf(it)); this.nav.grid = null; for (const it of this.items) if (it.place) { const p = this.places[it.place], h = this._home ??= {}, o = h[it.place] ??= { dx: p.x - it.home[0], dz: p.z - it.home[1], h: p.h }, c = Math.cos(it.r), s = Math.sin(it.r); p.x = it.x + o.dx * c + o.dz * s; p.z = it.z - o.dx * s + o.dz * c; p.h = o.h + it.r; p.gone = it.gone; } }
  /** Chỗ trống gần nhất quanh một điểm, dùng khi đồ vừa được đặt trúng chỗ nhân vật đứng. */
  nearest(x, z) { const n = this.nav; for (let r = 0; r < 4; r += 0.1) for (let a = 0; a < 24; a++) { const u = x + Math.sin(a * Math.PI / 12) * r, v = z + Math.cos(a * Math.PI / 12) * r; if (n.isFree(u, v)) return [u, v]; } return null; }
  boxOf(it, x = it.x, z = it.z, r = it.r) { const c = Math.abs(Math.cos(r)), s = Math.abs(Math.sin(r)), w = (it.w * c + it.d * s) / 2, d = (it.w * s + it.d * c) / 2, ox = (it.off ?? 0) * Math.sin(r), oz = (it.off ?? 0) * Math.cos(r); return { x0: x + ox - w, x1: x + ox + w, z0: z + oz - d, z1: z + oz + d, kind: it.kind }; }
  /** Đặt món đồ. */
  put(it, x, z, r = it.r, gone = it.gone) { Object.assign(it, { x, z, r, gone }); it.root.position.set(x, 0, z); it.root.rotation.y = r; it.root.visible = !gone; }
  /** Tìm món đồ từ kết quả bắn tia. */
  itemOf(hit) { return hit.object.userData.item ?? null; }
  setOutside() {}
}

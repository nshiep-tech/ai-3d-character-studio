import * as THREE from 'three';
import { validWear } from './Wardrobe.js';
import { Costume } from './Costume.js';
let mold = null;
/** Tủ đồ của nhân vật anime: mọi món đã có sẵn trong mô hình nên đổi ngay, không phải tải thêm. */
export class AnimeWardrobe {
  constructor(asset, ch, url) { this.a = asset; this.ch = ch; this.url = url; this.job = 0; this.now = {}; this.glass = this._glasses(); asset.bones.Head.add(this.glass); }
  _glasses() {
    if (mold) { const g = mold.clone(), m = this.frame = new THREE.MeshBasicMaterial(); g.traverse(o => { if (o.isMesh) o.material = m; }); return g; } // lưới gọng kính dùng chung
    const g = new THREE.Group(), m = new THREE.MeshBasicMaterial(); this.frame = m;
    for (const kind of ['round', 'square']) { const k = new THREE.Group(); k.name = kind; for (const s of [-1, 1]) { const c = new THREE.CatmullRomCurve3(Array.from({ length: 24 }, (_, i) => { const a = i / 24 * Math.PI * 2, p = kind === 'round' ? 1 : 0.45, f = v => Math.sign(v) * Math.abs(v) ** p; return new THREE.Vector3(s * 0.039 + f(Math.cos(a)) * 0.0275, f(Math.sin(a)) * (kind === 'round' ? 0.0275 : 0.0215), -((s * 0.039 + f(Math.cos(a)) * 0.0275) ** 2) * 4.2); }), true); k.add(new THREE.Mesh(new THREE.TubeGeometry(c, 48, 0.0011, 6, true), m)); const x = s * 0.0665, z = -(0.0665 ** 2) * 4.2; k.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(x, 0.004, z), new THREE.Vector3(s * 0.078, 0.004, z - 0.03), new THREE.Vector3(s * 0.08, 0, -0.105)]), 12, 0.001, 5), m)); }
      k.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-0.0115, 0.003, 0), new THREE.Vector3(0, 0.0065, 0.002), new THREE.Vector3(0.0115, 0.003, 0)]), 10, 0.001, 5), m)); g.add(k); }
    g.position.set(0, 0.058, 0.098); return mold = g;
  }
  depth() {}
  async apply(want) {
    const w = validWear(want), id = ++this.job, ch = this.ch; if (w.who !== 'linh' && ch.costume?.id !== w.who) { let c; try { c = (this.kept ??= {})[w.who] ??= await Costume.make(ch, w.who, this.url); } catch (e) { console.error(e); return false; } if (id !== this.job) return true; ch.costume?.show(false); ch.costume = c; } const own = w.who !== 'linh'; const { sets: S, tint: t, phys, skirt } = this.a, set = { long: 'long', bob: 'bob', pony: 'twin' }[w.hair]; for (const k of ['long', 'bob', 'twin']) for (const p of ['hair_', 'clip_']) for (const o of S[p + k] ?? []) o.visible = k === set;
    if (phys.on !== set) { phys.on = set; phys.sets[set]?.reset(); } t.hair.value.set(w.hairC); t.hairShade?.value.set(w.hairC).multiplyScalar(0.55); t.top.value.set(w.topC); t.vest.value = w.top === 'vest' ? 1 : 0; t.shoe.value.set(w.shoeC); this.frame.color.set(w.frameC);
    for (const o of S.bow ?? []) o.visible = w.bow === 'on'; if (skirt) skirt.morphTargetInfluences[skirt.morphTargetDictionary.long] = w.bottom === 'longskirt' ? 1 : 0; for (const k of this.glass.children) k.visible = k.name === w.glasses; this.now = w;
    if (own || this.hid) for (const k in S) for (const o of S[k]) { if (own) o.visible = false; else if (!/^(hair|clip)_|^bow$/.test(k)) o.visible = true; } this.hid = own; this.glass.visible = !own; ch.costume?.show(own); return true;
  }
}

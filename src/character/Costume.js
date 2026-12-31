import { ownMips } from '../core/Mips.js';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MToonMaterial } from '@pixiv/three-vrm-materials-mtoon';
/** Nhân vật có hình riêng, dùng chung bộ xương với Linh nên diễn được mọi động tác. Mã, tên, tệp, tỉ lệ người so với Linh. */
export const PEOPLE = { ngoc: { name: 'Ngọc', file: 'models/ngoc.glb', size: 0.97, note: 'kính tròn, hai bím tóc, áo len xanh ngọc' },
  // mô hình riêng, không khoác lên khung của Linh: world/avatar.js tự nạp
  chinh: { name: 'Nữ chính', file: 'models/nu-chinh.glb', size: 1, note: 'tóc đen dài, đồng phục hè, nơ đỏ' },
  // từ dự án Digital Human (kho xlths); vai rộng hơn khung chung 2,2 cm mỗi bên
  han: { name: 'Hân', file: 'models/han.glb', size: 1, real: true, shoulder: 0.022, note: 'tóc búi, áo thun tím, quần tập xám, giày thể thao' } };
export const nameOf = who => PEOPLE[who]?.name ?? 'Linh';
/** Việc tự làm khi đứng yên, và vật cầm tay của từng động tác. */
export const EXTRAS = ['AdjustGlasses', 'ReadStand', 'LookAround', 'HoldBook', 'Write'], PROPS = { ReadStand: ['PROP_BookOpen'], HoldBook: ['PROP_BookClosed'], HoldBookSide: ['PROP_BookClosed'], Write: ['PROP_BookOpen', 'PROP_Pen'] };
export const DOWN = ['ReadStand', 'Write'];
const SAFE = n => THREE.PropertyBinding.sanitizeNodeName(n), cache = {}, C = v => new THREE.Color(v);
const load = (url, id) => cache[id] ??= new GLTFLoader().loadAsync(url(PEOPLE[id].file)).catch(e => { delete cache[id]; throw e; });
function toon(name, map, line) {
  const face = /face/.test(name), m = new MToonMaterial({ name, map, shadeMultiplyTexture: map, color: C('#ffffff'), shadeColorFactor: C(face ? '#fbe6e2' : '#b9b0cc'), shadingToonyFactor: face ? 0.92 : 0.86, shadingShiftFactor: face ? 0.12 : -0.02, giEqualizationFactor: 0.9, side: THREE.DoubleSide, alphaTest: 0.4 });
  if (m.uniforms.alphaTest) m.uniforms.alphaTest.value = 0.4; else m.uniforms.alphaTest = { value: 0.4 };
  m.parametricRimColorFactor = C(face ? '#000000' : '#2a2c38'); m.parametricRimFresnelPowerFactor = 6; m.rimLightingMixFactor = 1; m.name = name; m.customProgramCacheKey = () => `ngoc-${face}-${line}`;
  if (line) { m.isOutline = true; m.side = THREE.BackSide; m.outlineWidthMode = 'worldCoordinates'; m.outlineWidthFactor = 0.0013; m.outlineColorFactor = C('#2a1a26'); m.outlineLightingMixFactor = 0; } return m;
}
/** Nhân vật dáng người thật: màu da, tóc lấy từ ảnh nên chỉ đổ bóng nhẹ, không viền. */
function soft(name, map) {
  const hair = name === 'toc', wisp = name === 'soi', cut = hair ? 0.3 : 0, m = new MToonMaterial({ name, map, shadeMultiplyTexture: map, color: C(name === 'giay_l' ? '#cfcdd2' : '#e0d8d7'), shadeColorFactor: C(/toc|bui|soi/.test(name) ? '#b9b2c0' : '#dcc3bd'), shadingToonyFactor: 0.35, shadingShiftFactor: 0.1, giEqualizationFactor: 0.9, side: THREE.DoubleSide, alphaTest: cut, transparent: wisp, depthWrite: !wisp, transparentWithZWrite: false });
  if (cut) { if (m.uniforms.alphaTest) m.uniforms.alphaTest.value = cut; else m.uniforms.alphaTest = { value: cut }; } m.parametricRimColorFactor = C('#000000'); m.name = name; m.userData.soft = true; m.customProgramCacheKey = () => `han-${hair}-${wisp}`; return m;
}
/** Một bộ hình gắn lên xương của nhân vật có sẵn. */
export class Costume {
  static async make(ch, id, url) { return new Costume(ch, id, await load(url, id)); }
  constructor(ch, id, src) {
    this.ch = ch; this.id = id; this.size = PEOPLE[id].size; this.real = !!PEOPLE[id].real; this.meshes = []; this.props = {}; this.skirts = []; this.faces = []; this.shoulders = []; this.on = false; const K = 1 / this.size, scene = src.scene, by = n => ch.root.getObjectByName(n), all = []; scene.traverse(o => { if (o.isBone) all.push(o); }); scene.updateMatrixWorld(true);
    // xương phụ ở hông, gối, vai, khuỷu: cùng chỗ với khớp thật, mỗi khung hình quay nửa góc của khớp đó
    this.halves = []; const rig = ch.root.getObjectByProperty('isSkinnedMesh', true).skeleton;
    for (const b of all) if (b.name.startsWith('Half_') && !by(b.name)) { const j = by(b.name.replace('Half_', 'Bip01_')), c = new THREE.Bone(), i = rig.bones.indexOf(j), up = rig.bones.indexOf(j.parent); c.name = b.name; new THREE.Matrix4().copy(rig.boneInverses[up]).multiply(new THREE.Matrix4().copy(rig.boneInverses[i]).invert()).decompose(p, q, a); c.position.copy(j.position); c.quaternion.copy(q); j.parent.add(c); this.halves.push([c, j, q.clone()]); }
    // khớp riêng (bím tóc, sách) mắc thêm vào xương sẵn có
    for (const b of all) if (!by(b.name)) { const c = new THREE.Bone(); c.name = b.name; c.position.copy(b.position).multiplyScalar(K); c.quaternion.copy(b.quaternion); const p = by(b.parent.name); (p ?? ch.root).add(c); }
    const grow = new THREE.Matrix4().makeScale(K, K, K), host = ch.root.getObjectByProperty('isSkinnedMesh', true).parent, list = []; scene.traverse(o => { if (o.isSkinnedMesh) list.push(o); });
    for (const o of list) {
      const bones = o.skeleton.bones.map(b => by(b.name)); if (bones.some(b => !b)) throw new Error('Nhân vật không khớp bộ xương'); const sk = new THREE.Skeleton(bones, o.skeleton.boneInverses.map(m => grow.clone().multiply(m))), prop = o.name.startsWith('PROP_'), map = o.material.map; map.anisotropy = 8; ownMips(map);
      const add = line => { const m = new THREE.SkinnedMesh(o.geometry, this.real ? soft(o.material.name, map) : toon(o.name, map, line)); if (o.material.name === 'soi') m.renderOrder = 2; m.name = `${id}_${o.name}${line ? '_line' : ''}`; m.bind(sk, o.bindMatrix); if (o.morphTargetDictionary) { m.morphTargetDictionary = o.morphTargetDictionary; m.morphTargetInfluences = o.morphTargetInfluences.map(() => 0); } m.frustumCulled = false; m.visible = false; m.castShadow = !line; m.receiveShadow = !line && /body/.test(o.name); m.userData.line = line; host.add(m); return m; };
      const m = add(false), l = !this.real && /body|PROP_/.test(o.name) ? add(true) : null; if (l && m.morphTargetInfluences) { l.morphTargetInfluences = m.morphTargetInfluences; l.morphTargetDictionary = m.morphTargetDictionary; }
      if (prop) this.props[o.name] = [m, l]; else this.meshes.push(...[m, l].filter(Boolean)); if (m.morphTargetDictionary?.sit !== undefined) this.skirts.push(m); if (m.morphTargetDictionary?.[this.real ? 'jawOpen' : 'blink'] !== undefined) this.faces.push(m); if (m.morphTargetDictionary?.vai_l !== undefined) this.shoulders.push(m);
    }
    this.braids = this.real ? [] : ['L', 'R'].map(s => braid(scene, ch.root, s, K)); this.wide = []; const w = PEOPLE[id].shoulder; if (w) { const sk = host.children.find(x => x.isSkinnedMesh).skeleton; for (const [s, x] of [['L', w], ['R', -w]]) { const i = sk.bones.findIndex(b => b.name === SAFE(`Bip01 ${s} Clavicle`)), arm = by(SAFE(`Bip01 ${s} UpperArm`)); this.wide.push([arm, arm.position.clone(), arm.position.clone().add(new THREE.Vector3(x, 0, 0).applyMatrix3(new THREE.Matrix3().setFromMatrix4(sk.boneInverses[i])))]); } } const have = ch.anim.actions, hip = SAFE('Bip01 Pelvis');
    for (const c of src.animations) if (!have[c.name]) { const k = c.clone(); for (const t of k.tracks) if (t.name.endsWith('.position')) t.values = t.values.map(v => v * K); have[c.name] = ch.anim.mixer.clipAction(k); } void hip;
  }
  show(v) { this.on = v; for (const [b, thin, wide] of this.wide) b.position.copy(v ? wide : thin); for (const m of this.meshes) m.visible = v; if (!v) for (const p of Object.values(this.props)) for (const m of p) if (m) m.visible = false; for (const b of this.braids) b.fresh = true; }
  get extras() { return this.real ? [] : EXTRAS; }
  /** Vật cầm tay, độ phủ váy và bím tóc; gọi sau khi xương đã vào tư thế. */
  update(dt, clip, sit) {
    const want = PROPS[clip] ?? []; for (const n in this.props) for (const m of this.props[n]) if (m) m.visible = want.includes(n);
    this.bend();
    const p = this.ch.bones.Pelvis; p.getWorldQuaternion(q0); v0.set(0, 1, 0).applyQuaternion(q0); const h = this.ch.heading, pitch = Math.atan2(v0.x * Math.sin(h) + v0.z * Math.cos(h), v0.y), k = THREE.MathUtils.clamp((pitch + 0.552) / 0.945, 0, 1);
    for (const m of this.skirts) { const D = m.morphTargetDictionary, I = m.morphTargetInfluences; I[D.sit] = sit * (1 - k); I[D.bend] = sit * k; } for (const b of this.braids) sway(b, dt);
  }
  /** Quay xương phụ theo khớp; giơ tay cao thì bật hình sửa nách. */
  bend() {
    for (const [c, j, rest] of this.halves) { c.position.copy(j.position); c.quaternion.copy(rest).slerp(j.quaternion, 0.5); c.scale.setScalar(1 / Math.cos(Math.acos(Math.min(1, Math.abs(rest.dot(j.quaternion)))) / 2)); }
    if (!this.shoulders.length) return; const at = n => this.ch.root.getObjectByName(SAFE(`Bip01 ${n}`)); this.arms ??= [at('Spine2'), at('Neck'), ['L', 'R'].map(s => [at(`${s} UpperArm`), at(`${s} Forearm`)])];
    const [chest, neck, arms] = this.arms; neck.getWorldPosition(v0); chest.getWorldPosition(b); v0.sub(b).normalize().negate();
    arms.forEach(([u, f], i) => { f.getWorldPosition(a); u.getWorldPosition(p); const k = THREE.MathUtils.clamp((a.sub(p).angleTo(v0) - 0.5) / 1.5, 0, 1) ** 1.5; for (const m of this.shoulders) m.morphTargetInfluences[m.morphTargetDictionary[i ? 'vai_r' : 'vai_l']] = k; });
  }
  /** Đổi nét mặt của Linh sang bộ biến hình riêng. */
  face(val, blink, vow, joy) {
    const g = n => val[n] ?? 0, open = Math.min(1, vow.reduce((a, b) => a + b, 0)), eye = blink * (1 - joy * 0.6) + joy * 0.35, W = this.real ? { eyeBlink_L: eye, eyeBlink_R: eye, jawOpen: Math.min(0.7, vow[0] * 0.6 + vow[3] * 0.4 + vow[4] * 0.35 + vow[1] * 0.2 + g('ALL_Surprised') * 0.25), stretch: vow[1] * 0.5 + vow[3] * 0.3, funnel: vow[4] * 0.7, pucker: vow[2] * 0.7, smile: Math.min(0.9, g('ALL_Joy') * 0.8 + g('MTH_Fun') * 0.45 + g('ALL_Fun') * 0.4) * (1 - open * 0.6), browUp: Math.min(1, g('ALL_Surprised') + g('BRW_Surprised')) } : { vui: Math.min(1, g('ALL_Joy') * 1.15), ngacNhien: Math.min(1, g('ALL_Surprised') * 1.25), buon: Math.min(1, g('BRW_Sorrow') * 1.1 + g('BRW_Angry') * 0.5), ngaiNgung: 0, phaCach: 0, aa: Math.min(1, vow[0] + vow[3] * 0.6 + vow[1] * 0.35), oo: Math.min(1, vow[2] * 0.8 + vow[4]), mim: g('MTH_Fun') * (1 - open), blink: blink * (1 - joy) };
    for (const m of this.faces) for (const n in W) { const i = m.morphTargetDictionary[n]; if (i !== undefined) m.morphTargetInfluences[i] = W[n]; }
  }
}
// ---- bím tóc: chuỗi khớp có quán tính, luôn bị kéo về chỗ nằm trên thân nên không xuyên áo (theo sway.ts của Interactive 3D Campus)
const v0 = new THREE.Vector3(), q0 = new THREE.Quaternion(), a = new THREE.Vector3(), b = new THREE.Vector3(), p = new THREE.Vector3(), q = new THREE.Quaternion(), STEP = 1 / 60, PULL = [0.3, 0.18, 0.14, 0.12], HANG = [0, 0.35, 0.7, 0.95];
function braid(scene, root, s, K) {
  const names = [0, 1, 2, 3, 4].map(i => `Braid_${s}${i}`), src = names.map(n => scene.getObjectByName(n)), an = SAFE('Bip01 Spine2'), from = scene.getObjectByName(an);
  return { bones: names.map(n => root.getObjectByName(n)), anchor: root.getObjectByName(an), rest: src.map(o => from.worldToLocal(o.getWorldPosition(new THREE.Vector3())).multiplyScalar(K)), dir: src.slice(1).map(o => o.position.clone().normalize()), len: src.slice(1).map(o => o.position.length() * K), now: src.map(() => new THREE.Vector3()), old: src.map(() => new THREE.Vector3()), left: 0, fresh: true };
}
function sway(c, dt) {
  c.anchor.updateWorldMatrix(true, false); c.bones[0].updateWorldMatrix(true, false); c.left = Math.min(c.left + dt, 0.1); const steps = Math.floor(c.left / STEP); c.left -= steps * STEP; c.bones[0].getWorldPosition(c.now[0]); const jump = c.fresh || c.now[0].distanceTo(c.old[0]) > 0.8; c.old[0].copy(c.now[0]); c.fresh = false;
  if (jump) for (let i = 1; i < 5; i++) { c.anchor.localToWorld(c.now[i].copy(c.rest[i])); c.old[i].copy(c.now[i]); }
  for (let k = 0; k < steps; k++) for (let i = 1; i < 5; i++) {
    const n = c.now[i], o = c.old[i]; a.copy(n).sub(o).multiplyScalar(0.86); o.copy(n); n.add(a); n.y -= 0.0012; c.anchor.localToWorld(b.copy(c.rest[i])); p.copy(c.rest[i]).sub(c.rest[i - 1]).applyQuaternion(c.anchor.getWorldQuaternion(q)).add(c.now[i - 1]); b.lerp(p, HANG[i - 1]); n.lerp(b, PULL[i - 1]);
    a.copy(n).sub(b); const max = 0.012 + 0.014 * i; if (a.length() > max) n.copy(b).add(a.setLength(max)); c.anchor.worldToLocal(a.copy(n)); if (a.z < c.rest[i].z - 0.004) { a.z = c.rest[i].z - 0.004; n.copy(c.anchor.localToWorld(a)); }
  }
  for (let i = 0; i < 4; i++) { const j = c.bones[i]; j.parent.updateWorldMatrix(false, false); j.updateWorldMatrix(false, false); j.getWorldPosition(p); a.copy(c.now[i + 1]).sub(p); if (a.lengthSq() < 1e-10) continue; a.normalize().applyQuaternion(j.parent.getWorldQuaternion(q).invert()); j.quaternion.setFromUnitVectors(c.dir[i], a); j.updateWorldMatrix(false, false); j.localToWorld(b.copy(c.dir[i]).multiplyScalar(c.len[i])); if (steps) c.now[i + 1].copy(b); }
}

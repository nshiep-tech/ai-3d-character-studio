// Nhân vật chính theo ảnh mẫu đã duyệt (docs/NHAN_VAT_CHINH.md).
import * as THREE from 'three';
import { loadAnime } from '../character/AnimeLoader.js';
import { AnimationManager } from '../character/AnimationManager.js';
import { FaceManager } from '../character/FaceManager.js';
import { addMoves } from '../world/moves.js';
import { addHeroineMoves, makeCamera } from './moves.js';
import { Skirt } from './skirt.js';
import { strands } from './strands.js';
/** Gió ngoài trời, dùng chung cho mọi nhân vật: hướng trong thế giới và sức gió 0..1. Trong nhà thì k = 0. */
export const AIR = { x: 0.35, z: -0.94, k: 0 };
/** Gió tại một thời điểm: thổi từng cơn, lúc mạnh lúc lơi. */
export const gale = t => AIR.k * (0.5 + 0.28 * Math.sin(t * 0.8) + 0.22 * Math.sin(t * 1.9 + 1) + 0.12 * Math.sin(t * 4.3));
/** Màu khóa theo ảnh mẫu. */
const LOOK = { hair: '#ffffff', hairShade: '#c4b8d0', bow: '#c62d3d', skirt: '#23284c', shirt: '#f4f0fd' };
/** Nét mặt riêng của nhân vật: [biến hình], nghiêng đầu. */
export const FACES = { smile: { MTH_Fun: 0.5, MTH_Up: 0.2, BRW_Fun: 0.25 }, joy: { MTH_A: 0.55, MTH_Joy: 0.6, BRW_Joy: 0.4 }, wink: { EYE_Joy: 1, MTH_Fun: 0.75, MTH_Up: 0.2, BRW_Joy: 0.5 }, surprise: { MTH_O: 0.9, EYE_Surprised: 0.35, BRW_Surprised: 0.7 }, sad: { BRW_Sorrow: 0.9, MTH_Down: 0.5, EYE_Sorrow: 0.35 }, angry: { BRW_Angry: 0.95, MTH_Down: 0.55 }, shy: { BRW_Sorrow: 0.6, MTH_Down: 0.2, MTH_U: 0.15 } };
const q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), ax = new THREE.Vector3(), p3 = new THREE.Vector3();
/** Phần dùng chung của phòng xem và thế giới: màu khóa, váy mô phỏng, tóc theo gió, dáng nghiêng. */
export class HeroineBody {
  constructor(a) {
    this.cloth = new Skirt(a.sets.skirt, a.bones); this.asset = a; this.root = a.root; this.bones = a.bones; this.morphs = a.morphs; this.phys = a.phys; this.time = 0;
    for (const s of ['hair_bob', 'clip_bob', 'hair_twin', 'clip_twin']) for (const o of a.sets[s] ?? []) o.visible = false;
    a.tint.vest.value = 0; a.tint.hair.value.set(LOOK.hair); a.tint.hairShade?.value.set(LOOK.hairShade); a.tint.bow.value.set(LOOK.bow); a.outfit.cSkirt.value.set(LOOK.skirt); a.outfit.cShirt.value.set(LOOK.shirt);
    for (const o of Object.values(a.sets).flat()) if (o.userData.line && /hair|gear/.test(o.material.name)) o.material.outlineWidthFactor = o.material.name === 'gear' ? 0.0008 : 0.0007; else if (o.userData.line && o.material.name === 'face') o.material.outlineWidthFactor = 0.0008; else if (/^hair/.test(o.material.name)) { o.material.parametricRimColorFactor.set('#8a5f86'); o.material.emissive.set('#8c7f90'); o.material.emissiveIntensity = 0.7; } a.tint.shoe.value.set('#ffffff').multiply(new THREE.Color().setRGB(1.55, 0.98, 1.1)); a.tint.line.value.set('#9aa6e0');
    for (const o of Object.values(a.sets).flat()) if (!o.userData.line) { const m = o.material; if (/^(lash|eyeline)$/.test(m.name)) m.color.set('#1f1219'); if (m.name === 'face') m.shadingShiftFactor = 0.45; if (/^bang/.test(m.name)) { (this.side ??= {})[m.name] = o; m.transparent = true; m.depthWrite = true; m.alphaTest = 0.04; m.uniforms.alphaTest.value = 0.04; o.renderOrder = m.name === 'bang' ? 5 : 6; m.shadeColorFactor.set('#cfc6d4'); m.shadingShiftFactor = 0.4; m.needsUpdate = true; } if (m.name === 'body') { o.receiveShadow = false; m.shadingShiftFactor = 0.25; } if (/^hair/.test(m.name)) { m.parametricRimColorFactor.set('#40303f'); m.parametricRimFresnelPowerFactor = 4; } }
    const long = a.sets.hair_long?.find(o => !o.userData.line); this.locks = long ? strands(long, a.root, /iP(hone|ad|od)|Android/.test(navigator.userAgent) ? 220 : 440) : null;
    this.go = this.gust = 0; this.breeze = false; this.strands = [...a.phys.sets.long.joints].filter(j => /^HairM/.test(j.bone.name)).map(j => ({ set: j.settings, ph: +j.bone.name.split('_')[1] * 1.7, k: +j.bone.name.split('_')[2] / 4, lag: +j.bone.name.split('_')[2] * 0.6 }));
    // tính quán tính tóc theo người, không theo quãng đường đi: máy chậm hay nhanh tóc vẫn bay như nhau, không bị kéo thẳng thành tấm
    for (const j of a.phys.sets.long.joints) if (/^HairM/.test(j.bone.name)) j.center = a.root; a.root.updateMatrixWorld(true); a.phys.sets.long.setInitState();
  }
  /** Tính tóc theo bước nhỏ đều nhau để máy chậm cũng mượt như máy nhanh. */
  _blow(dt, n) { const k = Math.min(4, Math.max(1, Math.ceil(dt * 40))), end = this.time; for (let i = 1; i <= k; i++) { this.time = end - dt + dt * i / k; this._wind(dt / k, n); this.phys.update(dt / k); } this.time = end; }
  /** Gió: trời lặng chỉ lay nhẹ; đi, chạy thì tóc bay về sau; bật gió biển thì thổi ngang theo từng cơn. */
  _wind(dt, n) {
    const go = n === 'SitBike' ? 0.5 : n === 'Walk' ? 0.3 : n === 'Run' ? 1 : n === 'Leap' ? 0.6 : 0; this.go += (go - this.go) * (1 - Math.exp(-dt * 3)); this.gust += ((this.breeze ? 1 : 0) - this.gust) * (1 - Math.exp(-dt * 2));
    const t = this.time, yaw = this.root.rotation.y, s = Math.sin(yaw), c = Math.cos(yaw), g = this.gust * (0.75 + 0.3 * Math.sin(t * 0.9) + 0.2 * Math.sin(t * 2.3)), m = this.go;
    // xoay người thì tóc văng trễ về phía ngược lại
    const d = Math.atan2(Math.sin(yaw - (this.yaw0 ?? yaw)), Math.cos(yaw - (this.yaw0 ?? yaw))); this.yaw0 = yaw; this.spin = (this.spin ?? 0) + (Math.max(-0.6, Math.min(0.6, dt > 0 ? -d / dt * 0.12 : 0)) - (this.spin ?? 0)) * (1 - Math.exp(-dt * 8));
    // gió trời: quy về hướng của người, phần thổi ra trước mặt thì bớt để tóc không phủ mặt
    const b = gale(t), side = 0.03 * Math.sin(t * 1.1) + g * 0.85 + (AIR.x * c - AIR.z * s) * b * 0.6 + this.spin, back = 0.02 * Math.sin(t * 0.7) + m * (0.9 + 0.1 * Math.sin(t * 1.7)) + g * 0.5 + Math.max(-0.12, -(AIR.x * s + AIR.z * c) * b) * 0.55;
    // gốc tóc gần như đứng yên, càng về đuôi càng bay; sóng chạy dọc từ gốc xuống đuôi, mỗi lọn một nhịp; trọng lực kéo đuôi võng xuống
    for (const { set, ph, k, lag } of this.strands) { const e = 0.35 + 0.65 * k, w = 0.85 + 0.3 * Math.sin(t * 3.1 + ph - lag) + b * 0.45 * Math.sin(t * 2.3 - ph * 1.7), v = m * (0.35 + k), lift = v * (0.34 * Math.sin(t * 8.5 + ph * 0.45 - lag * 1.5) + 0.12 * Math.sin(t * 13 + ph * 1.3 - lag * 2)), sway = v * 0.2 * Math.sin(t * 5.2 + ph * 1.6 - lag * 1.3), S = side * (m > 0.1 ? e : 1) * w + sway, B = back * (e + (1 - e) * (1 - Math.min(1, m * 3))) * w;
      ax.set(S * c - B * s, -0.015 - m * 0.34 + lift + (g + b) * 0.12 * Math.sin(t * 4 + ph - lag), -S * s - B * c); const L = ax.length() || 1e-6; set.gravityDir.copy(ax).divideScalar(L); set.gravityPower = L; }
  }
  /** Dáng nghiêng (tools/heroine/nghieng.py): trộn theo góc máy quay so với đầu, gọi ngay trước khi vẽ. */
  turn(camera) {
    const h = this.bones.Head; h.getWorldQuaternion(q); ax.copy(camera.position).sub(h.getWorldPosition(p3)).applyQuaternion(q.invert());
    const a = Math.atan2(ax.x, ax.z), d = Math.abs(a) * 180 / Math.PI, k = THREE.MathUtils.smoothstep(d, 46, 70) * (1 - THREE.MathUtils.smoothstep(d, 132, 162)), V = { NGHIENG: k, NG_P: a < 0 ? k : 0, NG_T: a > 0 ? k : 0 }, S = this.side, shut = this.asset.morphs.reduce((s, m) => { const D = m.morphTargetDictionary; return Math.max(s, ...['EYE_Joy', 'EYE_Close'].map(n => D[n] === undefined ? 0 : m.morphTargetInfluences[D[n]])); }, 0);
    V.NG_M = k * (1 - Math.min(1, shut)); V.NG_K = k * Math.min(1, shut);
    // hai lớp tóc trước đổi cho nhau trong 0,18 giây ở góc 66 độ (có khoảng trễ), nên đứng yên góc nào cũng không thấy bóng chồng
    const w = this.lop ??= { on: false, v: 0, t: 0, d }; w.on = w.on ? d > 62 && d < 142 : d > 68 && d < 136; const dt = this.time - w.t; w.v = Math.abs(d - w.d) > 20 ? +w.on : THREE.MathUtils.clamp(w.v + (w.on ? 1 : -1) * dt / 0.18, 0, 1); w.t = this.time; w.d = d;
    const near = Math.min(1, w.v * 2), far = Math.min(1, 2 - w.v * 2); for (const [n, v] of [['bangp', a < 0 ? near : 0], ['bangt', a > 0 ? near : 0], ['bang', far]]) { S[n].visible = v > 0.01; S[n].material.opacity = v; S[n].material.uniforms.opacity.value = v; }
    for (const m of this.morphs) for (const n in V) { const i = m.morphTargetDictionary[n]; if (i !== undefined) m.morphTargetInfluences[i] = V[n]; }
  }
}
export class Heroine extends HeroineBody {
  static async make(file = 'nu-chinh') { return new Heroine(await loadAnime(`./models/${file}.glb`, () => {})); }
  constructor(a) {
    addMoves(a); addHeroineMoves(a); super(a); this.cam = makeCamera(); this.cam.visible = false; a.root.add(this.cam); this.hair = a.hair; this.anime = true; this.heading = 0;
    const sk = Object.values(a.sets).flat().find(o => o.skeleton).skeleton, at = b => { const k = sk.bones.indexOf(b); return k < 0 ? null : new THREE.Vector3().setFromMatrixPosition(sk.boneInverses[k].clone().invert()); }; // thế gốc lấy từ khung xương, vì lúc nạp xong các khớp đã theo dáng thở
    this.level = Object.entries(a.bones).filter(([n]) => /Pelvis|Spine|Neck|Head|Thigh|Calf|Foot|Toe|Clavicle/.test(n)).map(([, b]) => { const p = at(b), o = at(b.parent); return p && [b, o ? p.sub(o) : p]; }).filter(Boolean);
    this.anim = new AnimationManager(a.root, a.clips); this.anim.play('Idle'); this.face = new FaceManager(this); this.face.gaze = false; this.want = 'smile'; this.val = {}; this.play('Pose'); this.anim.update(1);
    this.rest = {}; for (const s of 'LR') for (const n of ['UpperArm', 'Forearm', 'Hand', 'Thigh', 'Calf', 'Foot']) this.rest[`${s}_${n}`] = 0;
  }
  play(k) { this.pose = k === 'Pose'; this.anim.play(this.pose ? 'Idle' : k, { fade: 0.2, restart: true }); }
  mood(k) { this.want = k; }
  wind(on) { this.breeze = on; }
  /** Chậu, lưng, bàn chân về thế thẳng để gấu váy ngang và đế giày chạm sàn. */
  _level() { for (const [b, p] of this.level) { b.quaternion.identity(); b.position.copy(p); } }
  /** Đặt hướng một đốt tay, chân trong hệ của nhân vật. */
  _aim(b, c, dir) { b.updateWorldMatrix(true, false); b.getWorldQuaternion(q); const to = ax.fromArray(dir).normalize().clone(), from = c.position.clone().normalize().applyQuaternion(q); q2.setFromUnitVectors(from, to); q.premultiply(q2); b.parent.getWorldQuaternion(q2); b.quaternion.copy(q2.invert().multiply(q)); }
  _stand() { this._level(); // dáng Front trong ảnh mẫu: tay dang nhẹ, hai chân tách, gối thẳng
    const B = this.bones; for (const [s, k] of [['L', 1], ['R', -1]]) { this._aim(B[`${s}_UpperArm`], B[`${s}_Forearm`], [k * 0.23, -1, 0.02]); this._aim(B[`${s}_Forearm`], B[`${s}_Hand`], [k * 0.36, -1, 0.17]); this._aim(B[`${s}_Thigh`], B[`${s}_Calf`], [k * -0.012, -1, 0.01]); this._aim(B[`${s}_Calf`], B[`${s}_Foot`], [k * 0.004, -1, -0.045]); const f = B[`${s}_Foot`]; f.parent.getWorldQuaternion(q); this.root.getWorldQuaternion(q2); f.quaternion.copy(q.invert().multiply(q2)); }
  }
  update(dt) {
    this.time += dt; this.face.restore(); this.anim.update(dt); if (this.pose) this._stand(); this.face.mood = 'neutral'; this.face.update(dt, null); this._mood(dt); this._blow(dt, this.anim.name);
    this.root.updateMatrixWorld(true); this.cloth.floor = this.root.position.y; this.cloth.update(dt); this.cam.visible = this.anim.name === 'HPhoto'; if (this.cam.visible) { this.bones.L_Hand.getWorldPosition(this.cam.position); this.cam.position.add(this.bones.R_Hand.getWorldPosition(ax)).multiplyScalar(0.5); this.cam.position.y += 0.030; this.cam.position.z += 0.022; }
  }
  _mood(dt) {
    const to = FACES[this.want] ?? {}, k = 1 - Math.exp(-dt * 8); for (const n of new Set([...Object.keys(this.val), ...Object.keys(to)])) this.val[n] = (this.val[n] ?? 0) + ((to[n] ?? 0) - (this.val[n] ?? 0)) * k;
    const shut = this.val.EYE_Joy ?? 0; for (const m of this.morphs) { const D = m.morphTargetDictionary, I = m.morphTargetInfluences; for (const n in this.val) if (n in D) I[D[n]] = this.val[n]; if ('EYE_Close' in D) I[D.EYE_Close] *= 1 - Math.min(1, shut); }
  }
}

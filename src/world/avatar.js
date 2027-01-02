import { lid } from './wet.js';
import * as THREE from 'three';
// Một nhân vật trong thế giới: mình hoặc khách. Dùng lại mô hình, tủ đồ và hoạt ảnh của studio.
import { loadAnime } from '../character/AnimeLoader.js';
import { AnimeWardrobe } from '../character/AnimeWardrobe.js';
import { AnimationManager } from '../character/AnimationManager.js';
import { validWear } from '../character/Wardrobe.js';
import { addHeroineMoves, makeCamera } from '../heroine/moves.js';
import { AIR as WIND, gale, HeroineBody, FACES } from '../heroine/heroine.js';
import { FaceManager } from '../character/FaceManager.js';
import { GYM_SPEED, dumbbells } from './gym.js';
import { addMoves, SITTING, AIR, IDLES } from './moves.js';
import { unpackWear } from '../online/shared/protocol.ts';

const SPEED = Object.assign(GYM_SPEED, { Walk: 1.214, Run: 2.269 }), GAIT = /^(Walk|Run)G$/; // tốc độ gốc của hai hoạt ảnh (tools/loco.json)
const v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), Q0 = new THREE.Quaternion();
const hex = (v, d) => (/^#[0-9a-f]{6}$/i.test(v ?? '') ? v : d);
/** Bộ đồ đang dùng ở studio, để sang thế giới vẫn là nhân vật ấy. */
export const savedWear = () => { let w = {}; try { w = JSON.parse(localStorage.getItem('a3cs-wear-anime')) ?? {}; if (!localStorage.getItem('a3cs-nu-chinh')) { localStorage.setItem('a3cs-nu-chinh', '1'); w.who = 'chinh'; } if (w.who === 'han') w.who = 'chinh'; /* Hân đã bỏ */ } catch { w.who ??= 'chinh'; } return w; }; // lần đầu sau khi có nữ chính thì ai cũng gặp nữ chính, sau đó giữ lựa chọn
export const saveWear = w => { try { localStorage.setItem('a3cs-wear-anime', JSON.stringify(w)); } catch { /* chế độ riêng tư */ } };

/** Quầng tối mềm dưới chân: chỗ bàn chân chạm đất, mờ dần ra ngoài; nhấc người lên khỏi đất thì nhạt đi. */
const PATCH = new THREE.CircleGeometry(0.46, 24).rotateX(-Math.PI / 2); PATCH.userData.shared = true; let patchM = null;
const patchMat = () => (patchM ??= new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2, vertexShader: 'varying vec2 vP; void main() { vP = position.xz / .46; vec4 p = modelMatrix * vec4(position, 1.); p.y += .012; gl_Position = projectionMatrix * viewMatrix * p; }', fragmentShader: 'varying vec2 vP; void main() { float d = length(vP * vec2(1., 1.15)); gl_FragColor = vec4(.10, .10, .24, .36 * pow(max(0., 1. - d), 1.5)); }' }));
const QS = new THREE.Quaternion(); // độ còng lưng, ngồi xuống thì bớt
/** Mỗi thân hình một tệp mô hình và một bộ xương; Ngọc khoác lên khung của Linh. */
const BODY = { linh: 'models/anime.glb', chinh: 'models/nu-chinh.glb' }, MINE = { ...FACES, neutral: {}, serious: FACES.angry }, KIT = ['who', 'asset', 'root', 'bones', 'morphs', 'hair', 'bells', 'patch', 'anim', 'ward', 'face', 'her', 'moods', 'cam'];
export class Avatar {
  static async make(url, who = 'linh') { return new Avatar(await loadAnime(url(BODY[who] ?? BODY.linh), () => {}), url, BODY[who] ? who : 'linh'); }
  /** Cư dân: cùng nhân vật nhưng lưới nhẹ, chỉ giữ một kiểu tóc. */
  static async lite(url, form) { return new Avatar(await loadAnime(url('models/anime.glb'), () => {}, form), url, 'linh', true); }
  constructor(asset, url, who = 'linh', lite = false) {
    this.url = url; this.lite = lite; this.kits = {}; this.anime = true; this.heading = 0; this.wearing = {}; this._body(asset, who); this.y = 0; this.lift = 0; this.act = null; this.still = 0; this.sitW = 0;
  }
  /** Dựng một thân hình và dùng nó. */
  _body(asset, who) {
    addMoves(asset); if (!this.lite) { addHeroineMoves(asset); this.cam = makeCamera(); this.cam.visible = false; asset.root.add(this.cam); } const her = who === 'chinh' ? new HeroineBody(asset) : null; if (her) for (const o of Object.values(asset.sets).flat()) if (/^(hair|bang)/.test(o.material.name) && !o.userData.line) { const m = o.material; m.parametricRimColorFactor?.set('#1c1a22'); if (m.name === 'hair') { m.emissiveIntensity = 0.35; asset.tint.hair.value.set('#c9d4c6'); asset.tint.hairShade.value.set('#97a09c'); } else { m.color.set('#dfe6dc'); m.shadeColorFactor.set('#a9b0ac'); } } // trời ngoài thế giới xanh tím hơn phòng xem, kéo tóc về màu đen của ảnh mẫu
    Object.assign(this, { who, asset, her, moods: her ? MINE : undefined, root: asset.root, bones: asset.bones, morphs: asset.morphs, hair: asset.hair, bells: dumbbells(asset.bones), patch: new THREE.Mesh(PATCH, patchMat()), anim: new AnimationManager(asset.root, asset.clips) }); this.root.add(this.patch); lid(this.root, this.bones.Pelvis);
    this.anim.play('Idle'); this.ward = her ? { now: {}, async apply(w) { this.now = validWear(w); return true; } } : new AnimeWardrobe(asset, this, this.url); this.face = new FaceManager(this); this.kits[who] = Object.fromEntries(KIT.map(k => [k, this[k]]));
  }
  /** Đổi sang thân hình khác tại chỗ, giữ nguyên động tác đang làm. */
  async _swap(who) {
    const id = this.job = (this.job ?? 0) + 1; if (who === this.who) return true; let asset; if (!this.kits[who]) try { asset = await loadAnime(this.url(BODY[who]), () => {}); } catch (e) { console.error(e); return false; } if (id !== this.job || this.gone) return null;
    const { root: old, anim: was, face } = this, up = old.parent; if (this.kits[who]) Object.assign(this, this.kits[who]); else this._body(asset, who);
    const r = this.root; r.name = old.name; r.visible = old.visible; r.position.copy(old.position); r.rotation.copy(old.rotation); old.removeFromParent(); up?.add(r); this.asset.phys.reset(); this.her?.cloth.reset();
    const c = was.current; this.anim.play(this.anim.actions[was.name] ? was.name : 'Idle', { fade: 0, once: c.loop === THREE.LoopOnce, restart: true, speed: c.timeScale }); this.anim.current.time = Math.min(c.time, this.anim.current.getClip().duration); this.anim.seq = was.seq; this.face.mood = face.mood; this.sitW = 0; return true;
  }
  /** Gọi ngay trước khi vẽ: nét nghiêng của nữ chính tùy góc máy quay. */
  turn(camera) { if (this.root.visible) this.her?.turn(camera); }
  /** Mặc đồ: đối tượng, hoặc chuỗi nhận từ phòng chung. */
  async wear(w) {
    if (typeof w === 'string') w = unpackWear(w); const ok = await this._swap(w.who === 'chinh' ? 'chinh' : 'linh'); if (!ok) return ok === null; const o = this.asset.outfit, skirt = hex(w.skirt, '#3b3e4c');
    this.wearing = { ...w, shirt: hex(w.shirt, '#fafaff'), skirt }; if (this.her) { this.her.style(w.mane); return this.ward.apply(w); } o.cShirt.value.set(this.wearing.shirt); o.cSkirt.value.set(skirt); this.asset.tint.bow.value.set(skirt);
    return this.ward.apply(w);
  }
  get packed() { return { ...this.ward.now, ...(this.her && { who: this.who }), ...(this.wearing.mane === 'soi' && { mane: 'soi' }), shirt: this.wearing.shirt, skirt: this.wearing.skirt }; }
  /** Bắt đầu một động tác. loop: giữ tới khi bước đi. */
  perform(clip, { loop = false, mood = 'smile', lift = 0 } = {}) {
    if (this.act && this.seated && !SITTING.test(clip)) { this.then = [clip, { loop, mood, lift }]; this.rise(); return true; } // đang ngồi thì đứng lên đã
    if (/^Sit(Ground|Chair|Lie|Sun)$/.test(clip)) { if (this.seated) return true; this.act = { clip: clip + 'In', next: clip, mood, air: false }; this.lift = lift; this.anim.play(clip + 'In', { fade: 0.2, once: true, restart: true }); return true; }
    if (!this.anim.actions[clip]) return false; const air = AIR.test(clip); this.act = { clip, loop, mood, air }; this.lift = lift;
    this.anim.play(clip, { fade: air ? 0.07 : 0.25, once: !loop, restart: true }); return true;
  }
  /** Đứng lên từ từ. */
  rise() { const a = this.act; if (!a || a.out || !this.seated) return; const base = a.next ?? a.clip, from = a.next ? this.anim.progress() : 1; if (!this.anim.actions[base + 'Out']) { this.stop(); const t = this.then; this.then = null; if (t) this.perform(...t); return; } this.act = { clip: base + 'Out', out: true, mood: a.mood, air: false }; this.lift = 0; this.anim.play(base + 'Out', { fade: 0.12, once: true, restart: true }); this.anim.current.time = (1 - from) * this.anim.current.getClip().duration; }
  get rising() { return !!this.act?.out; }
  /** Đã lùi vào ghế bao nhiêu, 0..1, khớp với bàn chân trong clip. */
  get sunk() { const a = this.act; if (!a || !/^SitChair/.test(a.clip)) return 0; if (!a.next && !a.out) return 1; const u = Math.min(1, this.anim.progress()), s = u * u * (3 - 2 * u); return a.out ? 1 - s : s; }
  /** Đổi giữa đi và chạy thì giữ nguyên nhịp chân, không bị khựng. */
  gait(clip, o) { const a = this.anim, u = GAIT.test(clip) && GAIT.test(a.name) && clip !== a.name ? a.progress() : null; a.play(clip, o); if (u !== null) a.current.time = u * a.current.getClip().duration; }
  /** Đang bay thì chưa nhảy tiếp được. */
  get airborne() { return !!this.act?.air; }
  get seated() { return !!this.act && SITTING.test(this.act.clip); }
  stop() { this.act = null; this.lift = 0; this.still = 0; }
  /** Nhân vật của mình: tự chọn động tác theo tốc độ đi (m/s) và việc đang làm. */
  place(dt, x, y, z, heading, speed, look) {
    const a = this.act, moving = speed >= 0.15; if (a) { const c = this.anim.current, left = c.getClip().duration - c.time; if (a.next) { if (left < 0.02) { this.act = { clip: a.next, loop: true, mood: a.mood, air: false }; this.anim.play(a.next, { fade: 0.1, restart: true }); } } else if (a.out) { if (left < 0.04) { this.stop(); const t = this.then; this.then = null; if (t) this.perform(...t); } } else if (this.seated) { if (moving) this.rise(); } else if (moving && !a.air || !a.loop && (left < 0.22 || !c.isRunning())) this.stop(); }
    if (!this.act) {
      if (moving) { this.still = 0; const clip = speed > (this.anim.name === 'Run' ? 1.7 : 2) ? 'Run' : 'Walk'; this.anim.play(clip, { fade: 0.24, speed: Math.max(0.35, speed / SPEED[clip]) }); }
      else if (!IDLES.includes(this.anim.name)) { this.anim.play('Idle', { fade: 0.32 }); this.still = 0; }
      else if ((this.still += dt) > 9) { this.still = 0; const l = IDLES.filter(n => n !== this.anim.name); this.anim.play(l[Math.floor(Math.random() * l.length)], { fade: 0.9 }); }
    }
    this.face.mood = this.act?.mood ?? this.mood ?? 'smile'; this._pose(dt, x, y, z, heading, look);
  }
  /** Nhân vật của người khác: diễn lại đúng clip họ gửi. */
  mirror(dt, x, y, z, heading, p, look) {
    if (this.anim.actions[p.clip]) { const speed = SPEED[p.clip] ? p.speed / 20 / SPEED[p.clip] : p.speed / 20, fresh = p.clip !== this.anim.name || p.once && p.clipSeq !== this.seq; if (fresh) this.gait(p.clip, { fade: AIR.test(p.clip) ? 0.07 : 0.25, once: p.once, speed, restart: true }); else this.anim.current.timeScale = speed; this.seq = p.clipSeq; }
    this.lift = SITTING.test(p.clip) ? p.slide / 100 : 0; this.face.mood = p.mood || 'smile'; this._pose(dt, x, y, z, heading, look);
  }
  _pose(dt, x, y, z, heading, look) {
    const p = this.root.position, dy = y - this.y, far = Math.hypot(x - p.x, z - p.z) > 0.6; this.y += dy * (Math.abs(dy) > 1 ? 1 : 1 - Math.exp(-dt * 16)); this.h = (this.h ?? 0) + (this.lift - (this.h ?? 0)) * (1 - Math.exp(-dt * 8)); this.heading = heading;
    p.set(x, this.y + this.h, z); this.root.rotation.set(0, heading, 0); const own = this.ward.now.who !== 'linh'; this.root.scale.setScalar(own && this.costume ? this.costume.size : 1);
    this.face.restore(); if (this.stoop) { this.bent ??= ['Spine', 'Spine1', 'Neck'].map((n, i) => [this.bones[n], new THREE.Quaternion().setFromAxisAngle(v0.set(1, 0, 0), this.stoop * [0.75, 0.55, -0.7][i]), this.bones[n].quaternion.clone()]); for (const [b, , q] of this.bent) b.quaternion.copy(q); } this.her?.untuck(); this.anim.update(dt); if (this.stoop) for (const [b, r, q] of this.bent) { q.copy(b.quaternion); b.quaternion.multiply(QS.identity().slerp(r, 1 - 0.8 * this.sitW)); } for (const b of this.bells) b.visible = this.anim.name === 'Curl'; this.face.weight = /^(Look|Think|Bow|Yawn|Spin|HPhoto|HPeace|HShy)/.test(this.anim.name) ? 0 : this.anim.name === 'SitBike' ? 0.6 : 1; this.face.update(dt, look); this._cloth(dt, far); this._shoot(); if (own) this.costume?.update(dt, this.anim.name, this.sitW);
  }
  /** Tóc và váy lò xo; ngồi thì váy phủ lên đùi. */
  _cloth(dt, far) {
    const { skirt: S, sets, phys } = this.asset, B = this.bones; let w = 0;
    if (/^H?Sit|Squat/.test(this.anim.name) || this.sitW > 0.01) { let k = 0; for (const s of ['L', 'R']) { B[`${s}_Thigh`].getWorldPosition(v0); B[`${s}_Calf`].getWorldPosition(v1); k += Math.acos(THREE.MathUtils.clamp((v0.y - v1.y) / Math.max(1e-4, v0.distanceTo(v1)), -1, 1)); } w = THREE.MathUtils.smoothstep(k / 2, 0.35, 1.35); }
    if (this.her) return this._hers(dt, far, w);
    if (S && w !== this.sitW) { S.morphTargetInfluences[S.morphTargetDictionary.sit] = w; const l = sets.skirt?.find(o => o.userData.line); if (l) l.visible = w < 0.3 && this.ward.now.who === 'linh'; } this.sitW = w;
    this._breeze(dt); if (far) phys.reset(); phys.update(dt); if (w > 0.01) for (const b of phys.skirt) { b.quaternion.slerp(Q0, w); b.traverse(c => { if (c !== b && c.isBone) c.quaternion.slerp(Q0, w); }); }
  }
  /** Gió trời cho mái tóc của các nhân vật khác; phần thổi ra trước mặt thì bớt đi. */
  _breeze(dt) {
    const M = this.asset.phys.sets[this.asset.phys.on]; if (!M) return; if (this.airM !== M) { this.airM = M; this.airJ = [...M.joints].filter(j => !/Skirt/.test(j.bone.name)).map((j, i) => ({ s: j.settings, ph: i * 1.3 })); } const t = this.airT = (this.airT ?? Math.random() * 9) + dt, b = gale(t), h = this.root.rotation.y, s = Math.sin(h), c = Math.cos(h), f = Math.min(0.02, (WIND.x * s + WIND.z * c) * b), l = (WIND.x * c - WIND.z * s) * b;
    for (const j of this.airJ) { const k = 0.36 + 0.24 * Math.sin(t * 2.7 + j.ph) * (b > 0.01 ? 1 : 0); v0.set((l * c + f * s) * k, -0.04, (-l * s + f * c) * k); const L = v0.length(); j.s.gravityPower = L; j.s.gravityDir.copy(v0).divideScalar(L); }
  }
  /** Máy ảnh nằm giữa hai bàn tay khi chụp. */
  _shoot() { const c = this.cam; if (!c || !(c.visible = this.anim.name === 'HPhoto')) return; this.root.updateMatrixWorld(true); this.bones.L_Hand.getWorldPosition(v0).add(this.bones.R_Hand.getWorldPosition(v1)).multiplyScalar(0.5); this.root.worldToLocal(v0); c.position.set(v0.x, v0.y + 0.030, v0.z + 0.022); }
  /** Nữ chính: váy mô phỏng từng ly, tóc theo gió khi đi, chạy, đạp xe. */
  _hers(dt, far, w) {
    const h = this.her, p = this.root.position, was = this.at ??= p.clone(), d = v0.copy(p).sub(was), sp = d.length() / Math.max(dt, 1e-3); this.sitW = w; if (far) { this.asset.phys.reset(); h.cloth.reset(); } else if (sp > 2.6) h.cloth.carry(d.multiplyScalar(1 - 2.6 / sp)); was.copy(p);
    h.time += dt; h.clear(dt, this.anim.name); h.cloth.saddle = this.anim.name === 'SitBike' ? this.root : null; h._blow(dt, this.anim.name); this.root.updateMatrixWorld(true); h.cloth.floor = p.y; h.cloth.seat = w > 0.5 && /^Sit(Chair|Cabin|Desk|$)/.test(this.anim.name); h.cloth.update(dt);
  }
  /** Tốc độ gửi đi: đi và chạy là m/s, còn lại là nhịp của clip. */
  get speed() { const a = this.anim; return (SPEED[a.name] ?? 1) * a.current.timeScale; }
  dispose() { this.gone = true; for (const k of Object.values(this.kits)) { k.anim.mixer.stopAllAction(); k.root.removeFromParent(); k.her?.locks?.geometry.dispose(); k.her?.toon?.geometry.dispose(); k.her?.cloth.pos && k.asset.sets.skirt[0].geometry.dispose(); k.root.traverse(o => { if (o.isMesh) [].concat(o.material).forEach(m => m.dispose()); }); } }
}

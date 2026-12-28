import * as THREE from 'three';
// Một nhân vật trong thế giới: mình hoặc khách. Dùng lại mô hình, tủ đồ và hoạt ảnh của studio.
import { loadAnime } from '../character/AnimeLoader.js';
import { AnimeWardrobe } from '../character/AnimeWardrobe.js';
import { AnimationManager } from '../character/AnimationManager.js';
import { FaceManager } from '../character/FaceManager.js';
import { GYM_SPEED, dumbbells } from './gym.js';
import { addMoves, SITTING, AIR, IDLES } from './moves.js';
import { unpackWear } from '../online/shared/protocol.ts';

const SPEED = Object.assign(GYM_SPEED, { Walk: 1.214, Run: 2.269 }), GAIT = /^(Walk|Run)G$/; // tốc độ gốc của hai hoạt ảnh (tools/loco.json)
const v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), Q0 = new THREE.Quaternion();
const hex = (v, d) => (/^#[0-9a-f]{6}$/i.test(v ?? '') ? v : d);
/** Bộ đồ đang dùng ở studio, để sang thế giới vẫn là nhân vật ấy. */
export const savedWear = () => { try { return JSON.parse(localStorage.getItem('a3cs-wear-anime')) ?? {}; } catch { return {}; } };
export const saveWear = w => { try { localStorage.setItem('a3cs-wear-anime', JSON.stringify(w)); } catch { /* chế độ riêng tư */ } };

/** Quầng tối mềm dưới chân: chỗ bàn chân chạm đất, mờ dần ra ngoài; nhấc người lên khỏi đất thì nhạt đi. */
const PATCH = new THREE.CircleGeometry(0.46, 24).rotateX(-Math.PI / 2); PATCH.userData.shared = true; let patchM = null;
const patchMat = () => (patchM ??= new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2, vertexShader: 'varying vec2 vP; void main() { vP = position.xz / .46; vec4 p = modelMatrix * vec4(position, 1.); p.y += .012; gl_Position = projectionMatrix * viewMatrix * p; }', fragmentShader: 'varying vec2 vP; void main() { float d = length(vP * vec2(1., 1.15)); gl_FragColor = vec4(.10, .10, .24, .36 * pow(max(0., 1. - d), 1.5)); }' }));
const QS = new THREE.Quaternion(); // độ còng lưng, ngồi xuống thì bớt
export class Avatar {
  static async make(url) { return new Avatar(await loadAnime(url('models/anime.glb'), () => {}), url); }
  /** Cư dân: cùng nhân vật nhưng lưới nhẹ, chỉ giữ một kiểu tóc. */
  static async lite(url, form) { return new Avatar(await loadAnime(url('models/anime.glb'), () => {}, form), url); }
  constructor(asset, url) {
    addMoves(asset); this.bells = dumbbells(asset.bones); this.asset = asset; this.root = asset.root; this.bones = asset.bones; this.morphs = asset.morphs; this.hair = asset.hair; this.anime = true; this.heading = 0; this.wearing = {}; this.root.add(this.patch = new THREE.Mesh(PATCH, patchMat())); this.y = 0; this.lift = 0; this.act = null; this.still = 0; this.sitW = 0;
    this.anim = new AnimationManager(asset.root, asset.clips); this.anim.play('Idle'); this.ward = new AnimeWardrobe(asset, this, url); this.face = new FaceManager(this);
  }
  /** Mặc đồ: đối tượng, hoặc chuỗi nhận từ phòng chung. */
  async wear(w) {
    if (typeof w === 'string') w = unpackWear(w); const o = this.asset.outfit, skirt = hex(w.skirt, '#3b3e4c');
    this.wearing = { ...w, shirt: hex(w.shirt, '#fafaff'), skirt }; o.cShirt.value.set(this.wearing.shirt); o.cSkirt.value.set(skirt); this.asset.tint.bow.value.set(skirt);
    return this.ward.apply(w);
  }
  get packed() { return { ...this.ward.now, shirt: this.wearing.shirt, skirt: this.wearing.skirt }; }
  /** Bắt đầu một động tác. loop: giữ tới khi bước đi. */
  perform(clip, { loop = false, mood = 'smile', lift = 0 } = {}) {
    if (this.act && this.seated && !SITTING.test(clip)) { this.then = [clip, { loop, mood, lift }]; this.rise(); return true; } // đang ngồi thì đứng lên đã
    if (/^Sit(Ground|Chair|Lie|Sun)$/.test(clip)) { if (this.seated) return true; this.act = { clip: clip + 'In', next: clip, mood, air: false }; this.lift = lift; this.anim.play(clip + 'In', { fade: 0.2, once: true, restart: true }); return true; }
    if (!this.anim.actions[clip]) return false; const air = AIR.test(clip); this.act = { clip, loop, mood, air }; this.lift = lift;
    this.anim.play(clip, { fade: air ? 0.07 : 0.25, once: !loop, restart: true }); return true;
  }
  /** Đứng lên từ từ. */
  rise() { const a = this.act; if (!a || a.out || !this.seated) return; const base = a.next ?? a.clip, from = a.next ? this.anim.progress() : 1; this.act = { clip: base + 'Out', out: true, mood: a.mood, air: false }; this.lift = 0; this.anim.play(base + 'Out', { fade: 0.12, once: true, restart: true }); this.anim.current.time = (1 - from) * this.anim.current.getClip().duration; }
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
    p.set(x, this.y + this.h, z); this.root.rotation.y = heading; const own = this.ward.now.who !== 'linh'; this.root.scale.setScalar(own && this.costume ? this.costume.size : 1);
    this.face.restore(); if (this.stoop) { this.bent ??= ['Spine', 'Spine1', 'Neck'].map((n, i) => [this.bones[n], new THREE.Quaternion().setFromAxisAngle(v0.set(1, 0, 0), this.stoop * [0.75, 0.55, -0.7][i]), this.bones[n].quaternion.clone()]); for (const [b, , q] of this.bent) b.quaternion.copy(q); } this.anim.update(dt); if (this.stoop) for (const [b, r, q] of this.bent) { q.copy(b.quaternion); b.quaternion.multiply(QS.identity().slerp(r, 1 - 0.8 * this.sitW)); } for (const b of this.bells) b.visible = this.anim.name === 'Curl'; this.face.weight = /^(Look|Think|Bow|Yawn|Spin)/.test(this.anim.name) ? 0 : 1; this.face.update(dt, look); this._cloth(dt, far); if (own) this.costume?.update(dt, this.anim.name, this.sitW);
  }
  /** Tóc và váy lò xo; ngồi thì váy phủ lên đùi. */
  _cloth(dt, far) {
    const { skirt: S, sets, phys } = this.asset, B = this.bones; let w = 0;
    if (/^Sit|Squat/.test(this.anim.name) || this.sitW > 0.01) { let k = 0; for (const s of ['L', 'R']) { B[`${s}_Thigh`].getWorldPosition(v0); B[`${s}_Calf`].getWorldPosition(v1); k += Math.acos(THREE.MathUtils.clamp((v0.y - v1.y) / Math.max(1e-4, v0.distanceTo(v1)), -1, 1)); } w = THREE.MathUtils.smoothstep(k / 2, 0.35, 1.35); }
    if (S && w !== this.sitW) { S.morphTargetInfluences[S.morphTargetDictionary.sit] = w; const l = sets.skirt?.find(o => o.userData.line); if (l) l.visible = w < 0.3 && this.ward.now.who === 'linh'; } this.sitW = w;
    if (far) phys.reset(); phys.update(dt); if (w > 0.01) for (const b of phys.skirt) { b.quaternion.slerp(Q0, w); b.traverse(c => { if (c !== b && c.isBone) c.quaternion.slerp(Q0, w); }); }
  }
  /** Tốc độ gửi đi: đi và chạy là m/s, còn lại là nhịp của clip. */
  get speed() { const a = this.anim; return (SPEED[a.name] ?? 1) * a.current.timeScale; }
  dispose() { this.anim.mixer.stopAllAction(); this.root.removeFromParent(); this.root.traverse(o => { if (o.isMesh) [].concat(o.material).forEach(m => m.dispose()); }); }
}

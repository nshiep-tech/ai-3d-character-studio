import * as THREE from 'three';
const MOODS = {
  neutral: { mouthPressLeft: 0.05, mouthPressRight: 0.05 },
  smile: { mouthSmileLeft: 0.3, mouthSmileRight: 0.28, cheekSquintLeft: 0.2, cheekSquintRight: 0.2 },
  surprise: { browInnerUp: 0.65, browOuterUpLeft: 0.5, browOuterUpRight: 0.5, eyeWideLeft: 0.55, eyeWideRight: 0.55, jawOpen: 0.2, mouthFunnel: 0.18 },
  serious: { browDownLeft: 0.3, browDownRight: 0.3, mouthPressLeft: 0.25, mouthPressRight: 0.25, eyeSquintLeft: 0.1, eyeSquintRight: 0.1 },
};
/** Nét mặt anime: biến hình của VRoid. */
const ANIME_MOODS = { neutral: {}, smile: { MTH_Fun: 0.55, BRW_Fun: 0.4, EYE_Joy: 0.06 }, surprise: { ALL_Surprised: 0.75, BRW_Surprised: 0.3 }, serious: { BRW_Angry: 0.5, MTH_Down: 0.25 }, joy: { ALL_Joy: 0.85 }, wink: { EYE_Joy: 1, MTH_Fun: 0.75, BRW_Joy: 0.5 }, shy: { BRW_Sorrow: 0.5, MTH_U: 0.15 }, sad: { BRW_Sorrow: 0.8, MTH_Sorrow: 0.35, EYE_Sorrow: 0.3 } };
const VOWEL = ['MTH_A', 'MTH_I', 'MTH_U', 'MTH_E', 'MTH_O'];
const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qp = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), v = new THREE.Vector3();
/** Biểu cảm, chớp mắt, hướng nhìn của đầu và mắt, quán tính tóc. Chạy sau AnimationMixer. */
export class FaceManager {
  constructor(ch) {
    this.ch = ch; this.val = {}; this.mood = 'smile'; this.blinkT = 2; this.blink = 0; this.yaw = 0; this.pitch = 0; this.manual = null; this.gaze = true; this.weight = 1; this.sac = [0, 0]; this.sacT = 0; this.talk = 0; this.time = 0;
    this.hp = new THREE.Vector3(); this.hq = 0; this.sv = new THREE.Vector3(); this.first = true; this.base = {}; for (const n of ['Neck', 'Head', 'LEye', 'REye']) this.base[n] = ch.bones[n].quaternion.clone();
  }
  /** Mixer chỉ ghi khi giá trị đổi, nên phải trả xương về tư thế gốc trước mỗi khung để góc xoay không cộng dồn. */
  restore() { const b = this.ch.bones; for (const n in this.base) b[n].quaternion.copy(this.base[n]); }
  /** Miệng đổi khẩu hình a, i, u, e, o theo độ to của tiếng; đang cười híp mắt thì không chớp. */
  _anime(names, bl, tk, dt) {
    this.vT = (this.vT ?? 0) - dt; if (this.vT <= 0) { this.vT = 0.09 + Math.random() * 0.09; this.vw = [0, 0, 1, 2, 3, 3, 4][Math.floor(Math.random() * 7)]; } this.vv ??= [0, 0, 0, 0, 0]; const k = 1 - Math.exp(-dt * 20), open = Math.min(1, tk * 2.6);
    for (let i = 0; i < 5; i++) this.vv[i] += ((i === this.vw ? open : 0) - this.vv[i]) * k; const joy = Math.min(1, (this.val.ALL_Joy ?? 0) + (this.val.EYE_Joy ?? 0) * ((this.val.EYE_Joy ?? 0) > 0.5 ? 1 : 0.5)), talk = Math.min(1, open * 1.5);
    for (const m of this.ch.morphs) { const D = m.morphTargetDictionary, I = m.morphTargetInfluences; for (const n of names) if (n in D) I[D[n]] = this.val[n] * (n.startsWith('MTH_') ? 1 - 0.7 * talk : 1); if ('EYE_Close' in D) I[D.EYE_Close] = bl * (1 - joy); VOWEL.forEach((n, i) => { if (n in D) I[D[n]] = this.vv[i]; }); }
    if (this.ch.costume?.on) this.ch.costume.face(this.val, bl, this.vv, joy);
  }
  /** Nét mặt thoáng qua, hết giờ thì trở lại nét mặt đang chọn. */
  brief(mood, s = 2.5) { this.flash = mood; this.flashT = s; }
  /** Gật hoặc lắc đầu nhẹ khi đang ngồi. */
  async gesture(k, wait) { for (let i = 0; i < 2; i++) { this.nudge = k === 'nod' ? [0, 0.2] : [0.26, 0]; await wait(0.22); this.nudge = k === 'nod' ? [0, -0.05] : [-0.26, 0]; await wait(0.24); } this.nudge = null; }
  look(dir) { this.manual = dir === 'camera' ? null : { left: [0.95, 0], right: [-0.95, 0], up: [0, -0.32], down: [0, 0.34] }[dir]; this.gaze = true; this.manualT = 4.5; }
  _bone(b, yaw, pitch) { // xoay quanh trục thế giới
    if (!b) return; b.parent.getWorldQuaternion(qp); const h = this.ch.heading; qa.setFromEuler(e.set(pitch, 0, 0)); qb.setFromAxisAngle(v.set(0, 1, 0), h); qa.premultiply(qb).multiply(qb.invert()); qb.setFromAxisAngle(v.set(0, 1, 0), yaw); qa.premultiply(qb);
    b.quaternion.premultiply(qp).premultiply(qa).premultiply(qp.invert()); b.updateMatrixWorld(true); }
  update(dt, camera) {
    const { bones, morphs, hair, root } = this.ch; this.time += dt; for (const n in this.base) this.base[n].copy(bones[n].quaternion); root.updateMatrixWorld(true);
    // --- hướng nhìn
    let ty = 0, tp = 0; const w = this.weight;
    if (this.manual) { [ty, tp] = this.manual; this.manualT -= dt; if (this.manualT <= 0) this.manual = null; }
    else if (this.gaze && camera) { bones.Head.getWorldPosition(v); const dx = camera.position.x - v.x, dz = camera.position.z - v.z, dy = camera.position.y - (v.y + 0.08); let a = Math.atan2(dx, dz) - this.ch.heading; a = Math.atan2(Math.sin(a), Math.cos(a)); const over = Math.abs(a) > 1.5; ty = over ? 0 : THREE.MathUtils.clamp(a, -0.85, 0.85); tp = over ? 0 : THREE.MathUtils.clamp(-Math.atan2(dy, Math.hypot(dx, dz)), -0.3, 0.3); }
    if (this.nudge) { ty += this.nudge[0]; tp += this.nudge[1]; }
    const k = 1 - Math.exp(-dt * (this.nudge ? 11 : 4.2)); this.yaw += (ty * w - this.yaw) * k; this.pitch += (tp * w - this.pitch) * k;
    this._bone(bones.Neck, this.yaw * 0.32, this.pitch * 0.3); this._bone(bones.Head, this.yaw * 0.44, this.pitch * 0.4);
    this.sacT -= dt; if (this.sacT < 0) { this.sacT = 0.5 + Math.random() * 1.8; this.sac = [(Math.random() - 0.5) * 0.09, (Math.random() - 0.5) * 0.05]; }
    for (const n of ['LEye', 'REye']) this._bone(bones[n], this.yaw * 0.2 + this.sac[0], this.pitch * 0.25 + this.sac[1]);
    // --- chớp mắt và biểu cảm
    if (this.flash && (this.flashT -= dt) <= 0) this.flash = null;
    this.blinkT -= dt; if (this.blinkT < 0) { this.blinkT = 2.2 + Math.random() * 3.6; this.blink = 1; }
    this.blink = Math.max(0, this.blink - dt * 5.5); this.shut = (this.shut ?? 0) + ((this.ch.asleep ? 1 : 0) - (this.shut ?? 0)) * (1 - Math.exp(-dt * 1.6)); const bl = Math.max(this.shut, Math.sin(Math.min(1, this.blink) * Math.PI) ** 0.7);
    const anime = this.ch.anime, M = this.ch.moods ?? (anime ? ANIME_MOODS : MOODS), target = M[this.flash ?? this.mood] ?? M[this.mood] ?? {}, ks = 1 - Math.exp(-dt * 6), names = new Set([...Object.keys(this.val), ...Object.keys(target)]);
    for (const n of names) this.val[n] = (this.val[n] ?? 0) + ((target[n] ?? 0) - (this.val[n] ?? 0)) * ks;
    const tk = this.speech && this.level != null ? (this.lv = (this.lv ?? 0) + (this.level - (this.lv ?? 0)) * Math.min(1, dt * 22)) * 0.42 : this.talk || this.speech ? Math.max(0, Math.sin(this.time * 11) * 0.5 + Math.sin(this.time * 17.3) * 0.35 + 0.15) * 0.34 : 0;
    if (anime) this._anime(names, bl, tk, dt); else for (const m of morphs) { const D = m.morphTargetDictionary, I = m.morphTargetInfluences; for (const n of names) if (n in D) I[D[n]] = this.val[n]; I[D.eyeBlinkLeft] = I[D.eyeBlinkRight] = bl; I[D.jawOpen] = Math.max(this.val.jawOpen ?? 0, tk); }
    // --- quán tính tóc (lò xo tắt dần), trong hệ toạ độ nhân vật
    bones.Head.getWorldPosition(v); const hy = this.ch.heading + this.yaw; if (this.first || v.distanceTo(this.hp) > 0.5) { this.hp.copy(v); this.hq = hy; this.first = false; }
    const inv = 1 / Math.max(dt, 1e-3), vx = (v.x - this.hp.x) * inv, vz = (v.z - this.hp.z) * inv, vy = (v.y - this.hp.y) * inv; let dq = hy - this.hq; dq = Math.atan2(Math.sin(dq), Math.cos(dq)) * inv; this.hp.copy(v); this.hq = hy;
    const s = Math.sin(this.ch.heading), c = Math.cos(this.ch.heading), S = hair.uSway.value, gx = -(vx * c - vz * s) * 0.05 - dq * 0.018, gz = -(vx * s + vz * c) * 0.034, gy = -vy * 0.03, h = Math.min(dt, 0.033);
    for (const [ax, g] of [['x', gx], ['y', gy], ['z', gz]]) { this.sv[ax] += ((g - S[ax]) * 60 - this.sv[ax] * 7) * h; S[ax] = THREE.MathUtils.clamp(S[ax] + this.sv[ax] * h, -0.07, 0.07); }
    S.z = Math.max(S.z, -0.05); hair.uTime.value = this.time;
  }
}

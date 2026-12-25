import * as THREE from 'three';
import { AnimationManager } from './AnimationManager.js';
import { FaceManager } from './FaceManager.js';
import { PLACES, SEAT, SEATS, seatAt } from '../environment/Space.js';
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const STANDING = ['Idle', 'IdleLong', 'Idle2', 'Idle3', 'Idle4', 'Idle5', 'Wait', 'MoveLeg'], DESK = ['SitRelax', 'SitWait', 'SitBreathe'], pick = l => l[Math.floor(Math.random() * l.length)], v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), Q0 = new THREE.Quaternion();
const WALK = 1.214, RUN = 2.269; // tốc độ thật của motion capture (m/s) để chân không trượt
/**
 * Máy trạng thái của nhân vật: stand | loco | sitting | seated | rising | gesture.
 * Mọi hành động là Promise và nhận `signal` để dừng giữa chừng; `tick()` chờ khung hình kế tiếp.
 */
export class CharacterController {
  constructor(asset, room) {
    Object.assign(this, asset); this.room = room; this.nav = room.nav; this.pos = new THREE.Vector3(PLACES.center.x, 0, PLACES.center.z); this.heading = 0; this.state = 'stand'; this.slide = 0; this.speed = 0; this.ticks = []; this.seat = SEAT;
    this.anim = new AnimationManager(this.root, this.clips); this.face = new FaceManager(this); this.idleT = 0; this.anim.play('Idle', { fade: 0 }); this._apply();
  }
  get seated() { return this.state === 'seated' || this.state === 'sitting'; }
  bodyPosition() { const k = this.sitK ?? 0; return this._bp ??= new THREE.Vector3(), this._bp.set(this.pos.x - Math.sin(this.heading) * this.seat.back * k, 0, this.pos.z - Math.cos(this.heading) * this.seat.back * k); }
  setOutfit(shirt, skirt) { this.outfit.cShirt.value.set(shirt); this.outfit.cSkirt.value.set(skirt); this.tint?.bow?.value.set(skirt); }
  /** Mở đầu ở tư thế ngồi chống cằm như ảnh mẫu. */
  startSeated() { const p = seatAt(SEAT, SEAT.slide); this.seat = SEAT; this.pos.set(p.x, 0, p.z); this.slide = SEAT.slide; this.room.setChairSlide(SEAT.slide); this.heading = SEAT.heading; this.state = 'seated'; this.sitK = 1; this.anim.play('Chin', { fade: 0 }); this._apply(); }
  _apply() { this.root.position.copy(this.pos); this.root.position.y += (this.seat.lift ?? 0) * (this.sitK ?? 0); this.root.rotation.y = this.heading; }
  /** Tư thế ngồi nền: có bàn thì tay để trên bàn, ngồi giường thì tay để trên đùi. */
  get sitBase() { return this.seat.free ? 'Sit' : 'SitDesk'; }
  tick() { return new Promise(r => this.ticks.push(r)); }
  idle(fade = 0.35) { this.state = 'stand'; this.speed = 0; this.anim.play('Idle', { fade }); this.idleT = 0; }
  // ---------- cập nhật mỗi khung hình
  update(dt, camera) {
    const t = this.ticks; this.ticks = []; for (const r of t) r(dt);
    if (this.state === 'stand') { this.idleT += dt; if (this.idleT > (this.nextIdle ?? 6)) { this.idleT = 0; this.nextIdle = 8 + Math.random() * 6; const l = this._have(STANDING).filter(n => n !== this.anim.name); if (l.length) this.anim.play(pick(l), { fade: 1 }); } }
    const ks = this.seated ? 1 : 0; this.sitK = (this.sitK ?? 0) + (ks - (this.sitK ?? 0)) * (1 - Math.exp(-dt * 2.2));
    if (this.state === 'seated') { this.deskT = (this.deskT ?? 0) + dt; if (this.anim.name === this.sitBase || DESK.includes(this.anim.name)) { if (this.deskT > 11) { this.deskT = 0; const l = this._have([this.sitBase, ...DESK]).filter(n => n !== this.anim.name); if (l.length) this.anim.play(pick(l), { fade: 1.1 }); } } else this.deskT = 0; }
    this.face.restore(); this.anim.update(dt); this.face.weight = this.anim.name === 'Look' ? 0 : this.anim.name === 'Chin' ? 0.85 : 1; this._apply(); this.face.update(dt, camera); if (this.phys) this._cloth(dt);
  }
  _have(l) { return l.filter(n => this.anim.actions[n]); }
  /** Tóc và váy lò xo; khi ngồi thì váy phủ lên đùi theo góc gập của chân. */
  _cloth(dt) {
    const B = this.bones; let k = 0; for (const s of ['L', 'R']) { B[`${s}_Thigh`].getWorldPosition(v0); B[`${s}_Calf`].getWorldPosition(v1); k += Math.acos(THREE.MathUtils.clamp((v0.y - v1.y) / Math.max(1e-4, v0.distanceTo(v1)), -1, 1)); } const w = this.seated || this.state === 'rising' ? THREE.MathUtils.smoothstep(k / 2, 0.35, 1.35) : 0;
    const S = this.skirt; if (S) { S.morphTargetInfluences[S.morphTargetDictionary.sit] = w; const l = this.sets.skirt.find(o => o.userData.line); if (l) l.visible = w < 0.3; }
    if (this.jump && this.jump.distanceTo(this.pos) > 0.6) this.phys.reset(); (this.jump ??= new THREE.Vector3()).copy(this.pos); this.root.updateMatrixWorld(true); this.phys.update(dt); if (w > 0.01) for (const b of this.phys.skirt) { b.quaternion.slerp(Q0, w); b.traverse(c => { if (c !== b && c.isBone) c.quaternion.slerp(Q0, w); }); }
  }
  // ---------- điều khiển tay, gọi liên tục khi giữ phím
  drive(dt, dx, dz, run) {
    if (this.state === 'seated') { if (!this.rising) { this.rising = true; this.stand({}).finally(() => { this.rising = false; }); } return; }
    if (this.state !== 'stand' && this.state !== 'loco' && this.state !== 'gesture') return;
    const want = Math.atan2(dx, dz); this._turn(want, dt, 7.5); this._step(dt, run ? RUN : WALK, run, Math.max(0.15, Math.cos(wrap(want - this.heading))));
  }
  driveStop() { if (this.state === 'loco') this.idle(0.28); }
  _turn(want, dt, rate = 5) { const d = wrap(want - this.heading), s = Math.sign(d) * Math.min(Math.abs(d), rate * dt); this.heading = wrap(this.heading + s); return Math.abs(d) - Math.abs(s); }
  _step(dt, v, run, k = 1) {
    this.state = 'loco'; this.speed += (v * k - this.speed) * (1 - Math.exp(-dt * 7)); const s = this.speed * dt; const [x, z] = this.nav.slide(this.pos.x, this.pos.z, Math.sin(this.heading) * s, Math.cos(this.heading) * s);
    const moved = Math.hypot(x - this.pos.x, z - this.pos.z); this.pos.x = x; this.pos.z = z; const clip = run ? 'Run' : 'Walk'; this.anim.play(clip, { fade: 0.28, speed: Math.max(0.45, this.speed / (run ? RUN : WALK)) }); return moved;
  }
  // ---------- hành động có kết thúc
  async turnTo(want, signal, { still = false } = {}) {
    if (this.seated) await this.stand(signal); if (Math.abs(wrap(want - this.heading)) < 0.04) return; if (!still) { this.state = 'loco'; this.anim.play('Walk', { fade: 0.22, speed: 0.75 }); }
    for (;;) { const dt = await this.tick(); if (signal?.aborted) return this._halt(); if (this._turn(want, dt, 3.1) < 0.02) break; } this.idle(0.3);
  }
  turnBy(deg, signal) { return this.turnTo(wrap(this.heading + deg * Math.PI / 180), signal); }
  _halt() { if (this.state === 'loco' || this.state === 'gesture') this.idle(0.28); }
  async walkTo(x, z, signal, { run = false, final = null } = {}) {
    if (this.seated) await this.stand(signal); if (signal?.aborted) return; const path = this.nav.findPath(this.pos.x, this.pos.z, x, z); if (!path) throw new Error('Không tìm được đường đi tới đó');
    let first = true;
    for (const [i, [px, pz]] of path.entries()) {
      const want0 = Math.atan2(px - this.pos.x, pz - this.pos.z); if (first && Math.abs(wrap(want0 - this.heading)) > 1.1 && Math.hypot(px - this.pos.x, pz - this.pos.z) > 0.15) { this.state = 'loco'; this.anim.play('Walk', { fade: 0.25, speed: 0.75 }); for (;;) { const dt = await this.tick(); if (signal?.aborted) return this._halt(); if (this._turn(want0, dt, 3.4) < 0.5) break; } } first = false;
      let stuck = 0, last = Infinity;
      for (;;) {
        const dt = await this.tick(); if (signal?.aborted) return this._halt(); const dx = px - this.pos.x, dz = pz - this.pos.z, d = Math.hypot(dx, dz), end = i === path.length - 1; if (d < (end ? 0.045 : 0.13)) break;
        this._turn(Math.atan2(dx, dz), dt, d < 0.3 ? 12 : 5.5); const V = run ? RUN : WALK; this._step(dt, end ? Math.min(V, 0.35 + d * 2.2) : V, run && !(end && d < 0.7), Math.max(0.1, Math.cos(wrap(Math.atan2(dx, dz) - this.heading))));
        if (end && d > last + 0.002 && d < 0.12) break; if (d > last - 0.0005) { if ((stuck += dt) > 1.2) { this.idle(); throw new Error('Bị vật cản chặn đường'); } } else stuck = 0; last = d;
      }
    }
    if (final !== null) await this.turnTo(final, signal); else this.idle(0.3);
  }
  async move(dir, d, run, signal) {
    if (this.seated) await this.stand(signal); const a = this.heading + { forward: 0, left: Math.PI / 2, right: -Math.PI / 2, back: Math.PI }[dir]; let r = d; while (r > 0.12 && !this.nav.lineFree(this.pos.x, this.pos.z, this.pos.x + Math.sin(a) * r, this.pos.z + Math.cos(a) * r)) r -= 0.06; if (r <= 0.12) throw new Error('Phía đó có vật cản');
    if (dir === 'back') { this.state = 'loco'; let left = r; this.anim.play('Walk', { fade: 0.25, speed: -0.6 }); while (left > 0) { const dt = await this.tick(); if (signal?.aborted) return this._halt(); const s = Math.min(left, WALK * 0.6 * dt); this.pos.x += Math.sin(a) * s; this.pos.z += Math.cos(a) * s; left -= s; } return this.idle(); }
    await this.walkTo(this.pos.x + Math.sin(a) * r, this.pos.z + Math.cos(a) * r, signal, { run });
  }
  async goto(place, signal, run, camera) {
    if (place === 'seat' && this.seated && this.seat === SEAT) return; if (place === 'camera') { const c = camera.position, d = Math.hypot(c.x - this.pos.x, c.z - this.pos.z), a = Math.atan2(c.x - this.pos.x, c.z - this.pos.z), r = Math.max(0, d - 1.5); if (r > 0.2) await this.walkTo(this.pos.x + Math.sin(a) * r, this.pos.z + Math.cos(a) * r, signal, { run }); return; }
    const p = PLACES[place]; if (p.gone) throw new Error(`Trong phòng không còn ${p.name}`); await this.walkTo(p.x, p.z, signal, { run, final: p.h });
  }
  /** at: 'desk' hoặc 'bed'; phòng ngủ mặc định ngồi giường, chống cằm thì cần bàn. */
  async sit(signal, chin = false, at = null) {
    const S = SEATS[at] ?? (this.state === 'seated' && !(chin && this.seat.free) ? this.seat : (!chin && SEATS.bed) || SEAT);
    if (this.state === 'seated' && this.seat === S) { this.anim.play(chin ? 'Chin' : this.sitBase, { fade: 0.8 }); return; }
    if (Math.hypot(this.pos.x - S.x, this.pos.z - S.standZ) > 0.06 || Math.abs(wrap(this.heading - S.heading)) > 0.06 || this.seated) await this.walkTo(S.x, S.standZ, signal, { final: S.heading }); if (signal?.aborted) return;
    this.seat = S; this.pos.x = S.x; this.pos.z = S.standZ; this.heading = S.heading; this.state = 'sitting'; const o = this.anim.once('SitDown', { fade: 0.25, early: 0.45, speed: 1.35 }); while (!o.done) await this.tick();
    this.anim.play(chin ? 'Chin' : this.sitBase, { fade: chin ? 1.0 : 0.7 }); if (S.slide) await this._slideTo(S.slide, 0.95); this.state = 'seated'; // không ngắt giữa lúc ngồi để tránh tư thế dở dang
  }
  async _slideTo(v, dur) { const a = this.slide; let t = 0; while (t < 1) { t = Math.min(1, t + (await this.tick()) / dur); const e = t * t * (3 - 2 * t); this.slide = a + (v - a) * e; const p = seatAt(this.seat, this.slide); this.pos.x = p.x; this.pos.z = p.z; this.room.setChairSlide(this.slide); } }
  async stand(signal) {
    if (this.state === 'sitting') while (this.state === 'sitting') await this.tick(); if (this.state !== 'seated') return; this.state = 'sitting'; this.anim.play('Sit', { fade: 0.5 }); if (this.seat.slide) await this._slideTo(0, 0.85);
    this.state = 'rising'; const o = this.anim.once('StandUp', { fade: 0.3, early: 0.3, speed: 1.2 }); while (!o.done) await this.tick(); this.idle(0.35); void signal;
  }
  async gesture(name, signal) {
    if (this.seated || this.state === 'rising') await this.stand(signal); if (signal?.aborted) return; this.state = 'gesture'; const o = this.anim.once(name, { fade: 0.35, early: 0.4 }); if (name === 'Talk' && !this.face.speech) this.face.talk = 1;
    while (!o.done) { await this.tick(); if (signal?.aborted || this.state !== 'gesture') { this.face.talk = 0; if (this.state === 'gesture') this.idle(); return; } } this.face.talk = 0; this.idle(0.45);
  }
  /** Cử chỉ khi đang ngồi bàn: phát rồi trở lại tư thế ngồi. */
  async deskGesture(name, signal) { const o = this.anim.once(name, { fade: 0.4, early: 0.4 }); while (!o.done && !signal?.aborted && this.state === 'seated') await this.tick(); if (this.state === 'seated') this.anim.play(this.sitBase, { fade: 0.6 }); }
  async wait(s, signal) { while (s > 0 && !signal?.aborted) s -= await this.tick(); }
}

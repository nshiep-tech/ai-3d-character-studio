import * as THREE from 'three';
import { AnimationManager } from './AnimationManager.js';
import { addPoses, CLOSED, READING } from './Poses.js';
import { Blanket } from './Blanket.js';
import { FaceManager } from './FaceManager.js';
import { PLACES, SEAT, SEATS, LIE, seatAt } from '../environment/Space.js';
import { DOWN } from './Costume.js';
const keyOf = s => s.key ?? Object.keys(SEATS).find(k => SEATS[k] === s) ?? 'desk', wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const STANDING = ['Idle', 'IdleLong', 'Idle2', 'Idle3', 'Idle4', 'Idle5', 'Wait', 'MoveLeg'], DESK = ['SitRelax', 'SitWait', 'SitBreathe'], pick = l => l[Math.floor(Math.random() * l.length)], v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), Q0 = new THREE.Quaternion();
const WALK = 1.214, RUN = 2.269; // tốc độ thật của motion capture (m/s) để chân không trượt
/**
 * Máy trạng thái của nhân vật: stand | loco | sitting | seated | rising | gesture.
 * Mọi hành động là Promise và nhận `signal` để dừng giữa chừng; `tick()` chờ khung hình kế tiếp.
 */
export class CharacterController {
  constructor(asset, room) {
    Object.assign(this, asset); this.room = room; this.nav = room.nav; this.pos = new THREE.Vector3(PLACES.center.x, 0, PLACES.center.z); this.heading = 0; this.state = 'stand'; this.slide = 0; this.speed = 0; this.ticks = []; this.seat = SEAT;
    addPoses(this); if (LIE && room._mat) { this.blanket = new Blanket(room); this.root.add(this.blanket.mesh); } this.anim = new AnimationManager(this.root, this.clips); this.face = new FaceManager(this); this.idleT = 0; this.anim.play('Idle', { fade: 0 }); this._apply();
  }
  get seated() { return this.state === 'seated' || this.state === 'sitting' || this.onBed; }
  /** Đang ở trên giường: nằm, đọc sách hoặc đang chuyển tư thế. */
  get views() { return this.onBed ? LIE.views : this.seat.views; }
  get onBed() { return this.state === 'lying' || this.state === 'turning'; }
  bodyPosition() { if (this.body) return this.body; const k = this.sitK ?? 0; return this._bp ??= new THREE.Vector3(), this._bp.set(this.pos.x - Math.sin(this.heading) * this.seat.back * k, 0, this.pos.z - Math.cos(this.heading) * this.seat.back * k); }
  setOutfit(shirt, skirt) { this.outfit.cShirt.value.set(shirt); this.outfit.cSkirt.value.set(skirt); this.tint?.bow?.value.set(skirt); }
  /** Mở đầu ở tư thế ngồi chống cằm như ảnh mẫu. */
  startSeated() { const p = seatAt(SEAT, SEAT.slide); this.seat = SEAT; this.pos.set(p.x, 0, p.z); this.slide = SEAT.slide; this.room.setChairSlide(SEAT.slide); this.heading = SEAT.heading; this.state = 'seated'; this.sitK = 1; this.anim.play('Chin', { fade: 0 }); this._apply(); }
  _apply() { this.root.position.copy(this.pos); const k = this.costume?.on ? this.costume.size : 1; this.root.scale.setScalar(k); this.root.position.y += (this.seat.lift ?? 0) * (this.sitK ?? 0) + (1 - k) * 0.48 * (this.sitK ?? 0); this.root.rotation.y = this.heading; }
  /** Tư thế ngồi nền: có bàn thì tay để trên bàn, ngồi giường thì tay để trên đùi. */
  get sitBase() { return !this.seat.free ? 'SitDesk' : this.seat.lift ? 'SitBed' : 'SitChair'; }
  get sitMore() { return this.seat.lift ? ['SitBed', 'SitBed2'] : ['SitChair', 'SitChair2']; }
  _usable(S) { return !S.gone && this.nav.isFree(S.x, S.standZ, 0.16); }
  tick() { return new Promise(r => this.ticks.push(r)); }
  idle(fade = 0.35) { this.state = 'stand'; this.speed = 0; this.anim.play('Idle', { fade }); this.idleT = 0; }
  // ---------- cập nhật mỗi khung hình
  update(dt, camera) {
    const t = this.ticks; this.ticks = []; for (const r of t) r(dt);
    if (this.state === 'stand') { this.idleT += dt; if (this.idleT > (this.nextIdle ?? 6)) { this.idleT = 0; this.nextIdle = 8 + Math.random() * 6; const X = this.costume?.on && this.costume.extras.length && !this.didX ? this.costume.extras : null; this.didX = !!X; if (X) { this.xi = ((this.xi ?? -1) + 1) % X.length; const n = X[this.xi], a = this.anim.play(n, { fade: 0.7 }); if (/Glasses|Around/.test(n)) this.nextIdle = a.getClip().duration - 0.6; } const l = X ? [] : this._have(STANDING).filter(n => n !== this.anim.name); if (l.length) this.anim.play(pick(l), { fade: 1 }); } }
    const ks = this.seated ? 1 : 0; this.sitK = (this.sitK ?? 0) + (ks - (this.sitK ?? 0)) * (1 - Math.exp(-dt * 2.2));
    if (this.state === 'seated') { this.deskT = (this.deskT ?? 0) + dt; if (this.anim.name === this.sitBase || /^Sit(Bed|Chair)/.test(this.anim.name) || DESK.includes(this.anim.name)) { if (this.deskT > 11) { this.deskT = 0; const l = this._have(this.seat.free ? this.sitMore : [this.sitBase, ...DESK]).filter(n => n !== this.anim.name); if (l.length) this.anim.play(pick(l), { fade: 1.1 }); } } else this.deskT = 0; }
    this.face.restore(); this.anim.update(dt); this._props(dt); this.face.weight = /^Look/.test(this.anim.name) || DOWN.includes(this.anim.name) || CLOSED.includes(this.anim.name) || READING.includes(this.anim.name) ? 0 : this.anim.name === 'Chin' ? 0.85 : 1; this._apply(); this.face.update(dt, camera); if (this.phys) this._cloth(dt); if (this.costume?.on) this.costume.update(dt, this.anim.name, this.sitW ?? 0);
  }
  /** Sách, giày và mắt nhắm theo tư thế đang diễn. */
  _props(dt) { const n = this.anim.name; this.asleep = CLOSED.includes(n); if (this.book) this.book.visible = READING.includes(n); if (this.blanket) this.blanket.mesh.position.y = this.costume?.on ? 0.035 : 0; this.blanket?.update(dt, !!this.cover && (CLOSED.includes(n) || READING.includes(n)), READING.includes(n)); }
  _have(l) { return l.filter(n => this.anim.actions[n]); }
  /** Tóc và váy lò xo; khi ngồi thì váy phủ lên đùi theo góc gập của chân. */
  _cloth(dt) {
    const B = this.bones; let k = 0; for (const s of ['L', 'R']) { B[`${s}_Thigh`].getWorldPosition(v0); B[`${s}_Calf`].getWorldPosition(v1); k += Math.acos(THREE.MathUtils.clamp((v0.y - v1.y) / Math.max(1e-4, v0.distanceTo(v1)), -1, 1)); } const w = this.anim.name === 'Lie' ? (this.lieW = Math.max(0, (this.lieW ?? 1) - dt * 1.2)) : (this.lieW = 1) && (this.seated || this.puppetSit || this.state === 'rising') ? THREE.MathUtils.smoothstep(k / 2, 0.35, 1.35) : 0;
    const S = this.skirt; if (S) { S.morphTargetInfluences[S.morphTargetDictionary.sit] = w; const l = this.sets.skirt.find(o => o.userData.line); if (l) l.visible = w < 0.3 && !this.costume?.on; }
    this.sitW = w; if (this.jump && this.jump.distanceTo(this.pos) > 0.6) this.phys.reset(); (this.jump ??= new THREE.Vector3()).copy(this.pos); this.root.updateMatrixWorld(true); this.phys.update(dt); if (w > 0.01) for (const b of this.phys.skirt) { b.quaternion.slerp(Q0, w); b.traverse(c => { if (c !== b && c.isBone) c.quaternion.slerp(Q0, w); }); }
  }
  /** Hoán đổi tư thế qua mạng: bản của người khác chỉ diễn lại những gì máy họ gửi. */
  snapshot() { const a = this.anim.current; return { x: this.pos.x, z: this.pos.z, heading: this.heading, slide: this.slide, clip: this.anim.name, seq: this.anim.seq, once: a?.loop === THREE.LoopOnce, speed: a?.timeScale ?? 1, mood: this.face.flash ?? this.face.mood }; }
  puppet(dt, camera, s) {
    this.pos.set(s.x, 0, s.z); this.heading = s.heading; const lie = s.seat === 'lie'; this.seat = SEATS[lie ? 'bed' : s.seat] ?? SEAT; this.state = lie ? 'lying' : s.seat ? 'seated' : 'puppet'; this.body = lie ? (this._lb ??= new THREE.Vector3()).copy(this.pos) : null; this.sitK = (this.sitK ?? 0) + ((s.seat ? 1 : 0) - (this.sitK ?? 0)) * (1 - Math.exp(-dt * 2.2));
    if (this.anim.actions[s.clip] && (s.clip !== this.anim.name || s.seq !== this.seenSeq)) this.anim.play(s.clip, { fade: 0.35, once: s.once, speed: s.speed, restart: true }); else if (this.anim.current) this.anim.current.timeScale = s.speed; this.seenSeq = s.seq; this.face.mood = s.mood || 'smile';
    this.face.restore(); this.anim.update(dt); this._props(dt); this.face.weight = /^(Look|LookAround|ReadStand|Write|Lie|ReadBed)$/.test(this.anim.name) ? 0 : 1; this._apply(); this.face.update(dt, camera); if (this.phys) this._cloth(dt); if (this.costume?.on) this.costume.update(dt, this.anim.name, this.sitW ?? 0);
  }
  /** Đặt lại vào tư thế đứng ở một chỗ, dùng khi vào phòng nhiều người. */
  place(x, z, heading) { this.state = 'stand'; this.body = null; this.sitK = 0; if (this.slide) this.room.setChairSlide(0); this.slide = 0; this.seat = SEAT; this.pos.set(x, 0, z); this.heading = heading; this.idle(0); this._apply(); this.phys?.reset(); }
  // ---------- điều khiển tay, gọi liên tục khi giữ phím
  drive(dt, dx, dz, run) {
    if (this.state === 'seated' || this.state === 'lying') { if (!this.rising) { this.rising = true; this.stand({}).finally(() => { this.rising = false; }); } return; }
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
  async sit(signal, chin = false, at = null, spot = null) {
    if (this.onBed) { await this._getUp(); if (signal?.aborted) return; }
    let S = SEATS[at] ?? (this.state === 'seated' && !(chin && this.seat.free) ? this.seat : (chin ? SEAT : this._nearSeat())); if (chin && S.free) chin = false; if (S.lift && this.room.bedSpots && !S.gone) { if (this.state === 'seated' && this.seat.lift && !spot) S = this.seat; else if (S.key === undefined) { S = this._bedSeat(spot); if (!S) throw new Error('Mép giường đang bị vướng đồ hoặc đã có người, chưa ngồi được'); } } if (S.gone) throw new Error(S.lift ? 'Giường đang được cất đi' : 'Ghế đang được cất đi'); if (!(this.state === 'seated' && this.seat === S) && !this._usable(S)) throw new Error(S.lift ? 'Mép giường đang bị vướng đồ, chưa ngồi được' : 'Trước ghế đang bị vướng, dời hoặc xoay ghế ra một chút nhé');
    if (this.state === 'seated' && this.seat === S) { this.anim.play(chin ? 'Chin' : this.sitBase, { fade: 0.8 }); return; }
    if (Math.hypot(this.pos.x - S.x, this.pos.z - S.standZ) > 0.06 || Math.abs(wrap(this.heading - S.heading)) > 0.06 || this.seated) await this.walkTo(S.x, S.standZ, signal, { final: S.heading }); if (signal?.aborted) return;
    if (this.claim && !await this.claim(keyOf(S))) { let other = null; for (const k of S.lift ? (at === 'bed2' ? [] : ['bed2', ...(at ? [] : ['desk', 'g1', 'g2', 'g3'])]) : at ? [] : ['g1', 'g2', 'g3', 'bed', 'bed2']) if (SEATS[k] && this._usable(SEATS[k]) && await this.claim(k)) { other = k; break; } if (!other) throw new Error('Chỗ đó đang có người'); S = S.lift && /^bed/.test(other) ? { ...S, key: other } : SEATS[other]; await this.walkTo(S.x, S.standZ, signal, { final: S.heading }); if (signal?.aborted) { this.claim(''); return; } }
    this.seat = S; this.pos.x = S.x; this.pos.z = S.standZ; this.heading = S.heading; this.state = 'sitting'; const o = this.anim.once('SitDown', { fade: 0.25, early: 0.45, speed: 1.35 }); while (!o.done) await this.tick();
    this.anim.play(chin ? 'Chin' : this.sitBase, { fade: chin ? 1.0 : 0.7 }); if (S.slide) await this._slideTo(S.slide, 0.95); this.state = 'seated'; // không ngắt giữa lúc ngồi để tránh tư thế dở dang
  }
  /** Chọn chỗ trên mép giường. want: 'next' (chỗ khác), mã mép, { x, z } là điểm vừa chạm, hoặc trống thì ngẫu nhiên quanh chỗ gần nhất. */
  _bedSeat(want) {
    const hip = s => [s.x - Math.sin(s.heading) * 0.45, s.standZ - Math.cos(s.heading) * 0.45], others = this.others?.() ?? []; let l = this.room.bedSpots().filter(s => { const [x, z] = hip(s); return others.every(o => Math.hypot(o[0] - x, o[1] - z) > 0.55 && Math.hypot(o[0] - s.x, o[1] - s.standZ) > 0.45); }); if (!l.length) return null;
    const far = (s, x, z) => Math.hypot(s.x - x, s.standZ - z); let s;
    if (want?.x !== undefined) s = l.reduce((a, b) => { const p = hip(a), q = hip(b); return Math.hypot(q[0] - want.x, q[1] - want.z) < Math.hypot(p[0] - want.x, p[1] - want.z) ? b : a; });
    else { if (want === 'next') { const m = l.filter(s => far(s, this.seat.x, this.seat.standZ) > 0.7); if (m.length) l = m; } else if (want?.edge || typeof want === 'string') { const m = l.filter(s => s.edge === (want.edge ?? want) && (want.along === undefined || Math.abs(s.along - want.along) < 0.45)); if (!m.length) return null; l = m; } else { const d = Math.min(...l.map(s => far(s, this.pos.x, this.pos.z))); l = l.filter(s => far(s, this.pos.x, this.pos.z) < d + 0.9); } s = pick(l); }
    return { ...SEATS.bed, x: s.x, standZ: s.standZ, heading: s.heading, edge: s.edge, key: 'bed' };
  }
  /** Phòng ngủ: chỗ ngồi gần nhất còn dùng được. */
  _nearSeat() { if (!SEATS.bed) return SEAT; let b = null, d = 1e9; for (const k in SEATS) { const s = SEATS[k], q = Math.hypot(s.x - this.pos.x, s.standZ - this.pos.z); if (k !== 'bed2' && q < d && this._usable(s)) { d = q; b = s; } } return b ?? SEATS.bed; }
  /** Đồ vừa đặt trúng chỗ đứng thì bước sang chỗ trống gần nhất. */
  unstick() { if (this.seated || this.nav.isFree(this.pos.x, this.pos.z, 0.12)) return; const p = this.room.nearest(this.pos.x, this.pos.z); if (p) { [this.pos.x, this.pos.z] = p; this._apply(); this.phys?.reset(); } }
  async _slideTo(v, dur) { const a = this.slide; let t = 0; while (t < 1) { t = Math.min(1, t + (await this.tick()) / dur); const e = t * t * (3 - 2 * t); this.slide = a + (v - a) * e; const p = seatAt(this.seat, this.slide); this.pos.x = p.x; this.pos.z = p.z; if (this.seat === SEAT) this.room.setChairSlide(this.slide); } }
  /** Lên giường: ngồi mép giường, nhấc chân lên, rồi tựa gối đọc sách hoặc nằm. */
  async lie(signal, read = false, side = null) {
    if (!LIE) throw new Error('Phòng này không có giường'); if (LIE.gone) throw new Error('Giường đang được cất đi'); const clip = read ? 'ReadBed' : 'Lie', want = typeof side === 'object' && side ? this.room.sideOf(side.x, side.z) : side; if (this.state === 'lying' && this.anim.name === clip && (!want || want === this.lane?.side)) return; if (this.onBed && want && want !== this.lane?.side) await this.stand(signal); if (signal?.aborted) return;
    if (this.state !== 'lying') { const on = this.state === 'seated' && this.seat.lift, mine = on ? this.seat.edge ?? 'room' : null;
      if (!on || (want && mine !== 'foot' && mine !== want)) { const near = s => ({ edge: s, along: -1.25 }), first = want ?? pick(['room', 'win']), l = [first, ...(want ? [] : [first === 'room' ? 'win' : 'room'])].find(s => this._bedSeat(near(s))); if (!l && want) throw new Error('Bên đó đang bị vướng, chưa lên giường được'); this.lane = this.room.lane(l ?? 'room'); await this.sit(signal, false, 'bed', l ? near(l) : null); } else this.lane = this.room.lane(want ?? (mine === 'foot' ? this.room.sideOf(this.bodyPosition().x, this.bodyPosition().z) : mine)); if (signal?.aborted || this.state !== 'seated') return; }
    if (this.claim && !await this.claim('lie')) throw new Error('Trên giường đang có người'); const L = this.lane ??= this.room.lane('room'), at = read ? L.read : L.rest, b = this.bodyPosition(), seated = this.state === 'seated'; this.state = 'turning';
    if (seated) { this.body = new THREE.Vector3(b.x, 0, b.z); await this._shift([this.pos.x, this.pos.z, this.heading], [L.up[0], L.up[1], LIE.heading], 'BedUp', 1.5); }
    await this._shift([this.pos.x, this.pos.z, this.heading], [at[0], at[1], LIE.heading], clip, 1.4); this.state = 'lying';
  }
  /** Dời gốc nhân vật song song với việc hòa tư thế. */
  async _shift(a, b, clip, dur) { this.anim.play(clip, { fade: dur * 0.9 }); const c = this.body.clone(), end = clip === 'SitBed' ? seatAt(this.seat, -this.seat.back) : { x: b[0], z: b[1] }; let t = 0; while (t < 1) { t = Math.min(1, t + (await this.tick()) / dur); const e = t * t * (3 - 2 * t); this.pos.x = a[0] + (b[0] - a[0]) * e; this.pos.z = a[1] + (b[1] - a[1]) * e; this.heading = a[2] + wrap(b[2] - a[2]) * e; this.body.set(c.x + (end.x - c.x) * e, 0, c.z + (end.z - c.z) * e); } }
  async _getUp() { while (this.state === 'turning') await this.tick(); if (this.state !== 'lying') return; this.state = 'turning'; if (this.claim) await this.claim(keyOf(this.seat)); const p = seatAt(this.seat), u = this.lane?.up ?? LIE.up; await this._shift([this.pos.x, this.pos.z, this.heading], [u[0], u[1], LIE.heading], 'BedUp', 1.2); await this._shift([this.pos.x, this.pos.z, this.heading], [p.x, p.z, this.seat.heading], 'SitBed', 1.4); this.body = null; this.sitK = 1; this.state = 'seated'; }
  async stand(signal) {
    if (this.onBed) await this._getUp();
    if (this.state === 'sitting') while (this.state === 'sitting') await this.tick(); if (this.state !== 'seated') return; this.state = 'sitting'; this.anim.play('Sit', { fade: 0.5 }); if (this.seat.slide) await this._slideTo(0, 0.85);
    this.state = 'rising'; const o = this.anim.once('StandUp', { fade: 0.3, early: 0.3, speed: 1.2 }); while (!o.done) await this.tick(); this.idle(0.35); this.claim?.(''); void signal;
  }
  async gesture(name, signal) {
    if (this.seated || this.state === 'rising') await this.stand(signal); if (signal?.aborted) return; this.state = 'gesture'; const o = this.anim.once(name, { fade: 0.35, early: 0.4 }); if (name === 'Talk' && !this.face.speech) this.face.talk = 1;
    while (!o.done) { await this.tick(); if (signal?.aborted || this.state !== 'gesture') { this.face.talk = 0; if (this.state === 'gesture') this.idle(); return; } } this.face.talk = 0; this.idle(0.45);
  }
  /** Cử chỉ khi đang ngồi bàn: phát rồi trở lại tư thế ngồi. */
  async deskGesture(name, signal) { if (this.onBed || this.seat.free) return this.wait(1.5, signal); const o = this.anim.once(name, { fade: 0.4, early: 0.4 }); while (!o.done && !signal?.aborted && this.state === 'seated') await this.tick(); if (this.state === 'seated') this.anim.play(this.sitBase, { fade: 0.6 }); }
  /** Bước qua cửa: đi thẳng theo một hướng, không xét vật cản, cho tới khi trang chuyển phòng. */
  async leave(heading, d = 1.1) { this.state = 'loco'; this.anim.play('Walk', { fade: 0.25, speed: 1 }); while (d > 0) { const dt = await this.tick(); this._turn(heading, dt, 6); const s = Math.min(d, WALK * dt); this.pos.x += Math.sin(heading) * s; this.pos.z += Math.cos(heading) * s; d -= s; } this.idle(); }
  async wait(s, signal) { while (s > 0 && !signal?.aborted) s -= await this.tick(); }
}

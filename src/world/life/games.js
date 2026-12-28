// Trò chơi có bóng thật: bóng chuyền, đá bóng, đuổi bắt. Bóng bay theo trọng lực, người chạy tới đúng chỗ bóng rơi rồi mới đỡ.
import * as THREE from 'three';
import { NET } from '../props.js';
import { groundHeight as gh } from '../terrain.js';
import { ballMesh } from './physics.js';
const G = 9.8, R = Math.random, LEAD = { Bump: 0.36, Set: 0.36, Spike: 0.52, Kick: 0.32 }, REACH = { Bump: 0.95, Set: 1.72, Spike: 2.2, Kick: 0.13 };
const to = (a, b) => Math.atan2(b.x - a.x, b.z - a.z), any = l => l[Math.floor(R() * l.length)];

export class Rally {
  constructor(w, s) {
    Object.assign(this, { w, s, foot: s.game === 'football', t: 1, state: 'wait', holder: null, goals: new Map(), n: 0, score: [0, 0] }); this.r = this.foot ? 0.12 : 0.115; this.ball = ballMesh(this.foot ? 'football' : 'volley', this.r); w.group.add(this.ball); this.ball.visible = false; this.p = new THREE.Vector3(); this.v = new THREE.Vector3(); this.cx = s.pts.reduce((q, p) => q + p[0], 0) / s.pts.length; this.cz = s.pts.reduce((q, p) => q + p[1], 0) / s.pts.length;
  }
  side(b) { return this.foot ? 0 : this.s.who.indexOf(b.f.id) < 2 ? 0 : 1; }
  /** Một điểm trong phần sân của đội. */
  area(k, close) { if (this.foot) { const a = R() * 6.283, d = 1.5 + R() * 3.2; return { x: this.cx + Math.sin(a) * d, z: this.cz + Math.cos(a) * d }; } const m = k ? 1 : -1; return { x: NET.x + m * (close ? 1.15 : 1.9 + R() * 2.5), z: 68 + R() * 4.2 }; }
  launch(from, C, T) { this.v.set((C.x - from.x) / T, (C.y - from.y + 0.5 * G * T * T) / T, (C.z - from.z) / T); this.p.copy(from); this.t = T; this.C = C; this.state = 'fly'; this.hit = false; }
  /** Người b vừa chạm bóng: chọn người kế tiếp, kiểu chạm và chỗ bóng tới. */
  pass(b, P) {
    this.w.sfx?.(this.foot ? 'kick' : 'volley', this.p.x, this.p.z, this.kind === 'Spike' ? 1 : 0.6); const k = this.side(b); let kind = 'Kick', team = 0, close = false; if (!this.foot) { this.n = this.kind === 'Spike' || !this.kind ? 0 : this.n + 1; const over = this.kind === 'Spike' || !this.kind || this.n > 2; team = over ? 1 - k : k; kind = over ? 'Bump' : this.kind === 'Bump' ? 'Set' : 'Spike'; close = kind === 'Spike'; }
    const list = P.filter(q => q !== b && this.side(q) === team), next = any(list.length ? list : P.filter(q => q !== b)); if (!next) { this.state = 'wait'; this.t = 1; this.holder = b; return; } const a = this.area(team, close), fail = R() < (this.foot ? 0.07 : 0.1); this.to = next; this.kind = kind; const d = Math.hypot(a.x - this.p.x, a.z - this.p.z), T = this.foot ? Math.max(0.75, d / 6.5) : kind === 'Bump' ? (this.last === 'Spike' ? 0.85 : 1.35) : 1.3; this.last = kind;
    this.launch(this.p.clone(), { x: a.x + (fail ? 1.7 * (R() < 0.5 ? -1 : 1) : 0), z: a.z, y: gh(a.x, a.z) + REACH[kind] * (kind === 'Kick' ? 1 : next.form.size) }, T); this.fail = fail; const h = to(a, this.p); this.goals.clear(); this.goals.set(next, { x: a.x - Math.sin(h) * 0.42, z: a.z - Math.cos(h) * 0.42, run: true }); for (const q of P) if (q !== next && (this.foot || R() < 0.6)) this.goals.set(q, { ...this.area(this.side(q)), run: false });
    if (R() < 0.12) this.w.say(next, any(this.s.say));
  }
  update(dt) {
    const w = this.w, P = w.bodies.filter(b => b.f && b.here && !b.scene && !b.talking && b.spotNow === this.s && b.game), near = Math.hypot(this.cx - w.player.x, this.cz - w.player.z) < 70, on = near && P.length > 1; this.ball.visible = on && P.some(b => b.me.root.visible); if (!on) { this.state = 'wait'; this.holder = null; this.t = 0.5; this.kind = null; return; }
    if (this.holder && !P.includes(this.holder)) { this.holder = null; } if (this.state === 'fly' && !P.includes(this.to)) { this.state = 'wait'; this.holder = null; }
    const p = this.p, v = this.v; this.t -= dt;
    if (this.state === 'wait') {
      const b = this.holder ??= P[0]; p.set(b.x + Math.sin(b.h) * (this.foot ? 0.34 : 0.3), b.gy + (this.foot ? this.r : 1.05 * b.form.size), b.z + Math.cos(b.h) * (this.foot ? 0.34 : 0.3)); this.kind = null; this.n = 0;
      const lead = this.foot ? LEAD.Kick : LEAD.Bump; if (this.t < lead && !this.serve) { this.serve = true; b.me.perform(this.foot ? 'Kick' : 'Bump', { mood: 'smile' }); } if (this.t <= 0) { this.serve = false; this.holder = null; if (!this.foot) this.kind = 'Spike'; this.pass(b, P); }
    } else if (this.state === 'fly') {
      v.y -= G * dt; p.addScaledVector(v, dt); const b = this.to, g = gh(p.x, p.z) + this.r; if (p.y < g) { p.y = g; v.y = Math.abs(v.y) * 0.45; }
      if (!this.hit && this.t < LEAD[this.kind] && !this.fail) { this.hit = true; b.me.perform(this.kind, { mood: this.kind === 'Spike' ? 'joy' : 'smile' }); }
      if (this.t <= 0) { if (!this.fail && Math.hypot(b.x - p.x, b.z - p.z) < 1.5) this.pass(b, P); else { this.state = 'drop'; this.t = 2.4; const lose = this.side(b); if (!this.foot) this.score[1 - lose]++; for (const q of P) if (!this.foot && this.side(q) !== lose) q.me.perform(any(['HopJoy', 'Clap']), { mood: 'joy' }); else if (q === b) q.me.perform('Shrug', { mood: 'neutral' }); w.say(this.foot ? b : P.find(q => this.side(q) !== lose) ?? b, this.foot ? 'Ối, trượt rồi!' : `Ăn điểm! ${this.score[1 - lose]} - ${this.score[lose]}`); } }
    } else { // bóng rơi: nảy, lăn chậm dần, người gần nhất ra nhặt
      const g = gh(p.x, p.z) + this.r; if (p.y > g + 0.01 || v.y > 0.4) v.y -= G * dt; else { v.y = 0; v.multiplyScalar(Math.exp(-dt * 1.6)); } p.addScaledVector(v, dt); if (p.y < g) { if (v.y < -1) w.sfx?.('bounce', p.x, p.z, Math.min(1, -v.y / 6)); p.y = g; v.y = v.y < -1 ? -v.y * 0.55 : 0; v.x *= 0.85; v.z *= 0.85; }
      if (this.t < 0) { const b = P.reduce((a, q) => (Math.hypot(q.x - p.x, q.z - p.z) < Math.hypot(a.x - p.x, a.z - p.z) ? q : a)); this.goals.clear(); this.goals.set(b, { x: p.x, z: p.z, run: true }); if (Math.hypot(b.x - p.x, b.z - p.z) < 0.6 || this.t < -7) { this.holder = b; this.state = 'wait'; this.t = 1.6; this.goals.set(b, this.area(this.side(b))); } }
    }
    this.ball.position.copy(p); this.ball.rotation.x += v.z * dt / this.r * 0.5; this.ball.rotation.z -= v.x * dt / this.r * 0.5;
  }
  drive(b, dt) { const g = this.goals.get(b), face = to(b, this.p), d = b.steer(dt, g?.x ?? b.x, g?.z ?? b.z, g?.run ? 3.4 : 1.4, face); if (d < 0.25 && !b.me.act && !this.foot) b.me.perform('Ready', { loop: true }); }
}

export class Tag {
  constructor(w, s) { Object.assign(this, { w, s, it: 0, rest: 1 }); }
  update(dt) { this.P = this.w.bodies.filter(b => b.f && b.here && !b.scene && !b.talking && b.spotNow === this.s && b.game); this.rest -= dt; }
  drive(b, dt) {
    const P = this.P ?? [], { s } = this, it = P[this.it % (P.length || 1)]; if (P.length < 2) { b.steer(dt, b.x, b.z, 1, b.h); if (!b.me.act && R() < dt * 0.3) b.me.perform(any(['HopJoy', 'Look']), { mood: 'joy' }); return; }
    if (this.rest > 0) { b.steer(dt, b.x, b.z, 1, to(b, b === it ? P.find(q => q !== it) : it)); if (!b.me.act && b !== it) b.me.perform(any(['LaughLoud', 'HopJoy']), { mood: 'joy' }); return; }
    if (b === it) { const q = P.filter(k => k !== it).sort((a, c) => Math.hypot(a.x - b.x, a.z - b.z) - Math.hypot(c.x - b.x, c.z - b.z))[0]; if (Math.hypot(q.x - b.x, q.z - b.z) < 0.75) { this.it = P.indexOf(q); this.rest = 1.8; this.w.say(b, any(s.say)); this.w.sfx?.('giggle', b.x, b.z); return; } b.steer(dt, q.x, q.z, 3.1, to(b, q)); return; }
    const dx = b.x - it.x, dz = b.z - it.z, d = Math.hypot(dx, dz) || 1, cx = s.cx - b.x, cz = s.cz - b.z, c = Math.hypot(cx, cz), e = Math.max(0, c / s.r - 0.55) * 2.6, side = b.f.i % 2 ? 1 : -1, near = d < 4 ? 1 : 0.35; const vx = dx / d * near - cz / (c || 1) * 0.55 * side + cx / (c || 1) * e, vz = dz / d * near + cx / (c || 1) * 0.55 * side + cz / (c || 1) * e, l = Math.hypot(vx, vz) || 1; b.steer(dt, b.x + vx / l * 2, b.z + vz / l * 2, d < 4 ? 2.75 : 1.5, b.h);
  }
}
export const gameOf = (w, s) => (s.game === 'tag' ? new Tag(w, s) : new Rally(w, s));

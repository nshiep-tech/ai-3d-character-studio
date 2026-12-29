// Thỉnh thoảng có một người chạy tới chào thật to rồi đi tiếp việc của mình.
const R = Math.random, one = l => l[Math.floor(R() * l.length)], face = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const HEY = { child: ['Chào anh chị ạ!!!', 'A! Có người mới kìa! Chào!!!', 'Xin chào!!! Em chạy nhanh không?'], elder: ['Chào cháu! Khỏe chứ!', 'Ồ, chào cháu nhé!'], any: ['Xin chàooo!!!', 'Chào bạn!!! Hôm nay đẹp trời quá!', 'Hello!!! Gặp bạn vui quá!', 'Này! Chào mừng tới đảo!!!'] }, BYE = ['Mình đi đây, gặp lại sau nhé!', 'Tạm biệt nha!', 'Hẹn gặp lại!', 'Mình phải chạy tiếp đây!'];
export class Greet {
  constructor(w) { this.w = w; this.next = 65 + R() * 50; this.s = null; this.count = 0; }
  _free(b) { return b.f && !b.scene && !b.talking && !(b.follow > 0) && !b.wet && !b.halt && !b.me.seated && !b.me.rising && !b.me.act?.air && !b.dog && !b.spotNow?.chair && !b.spotNow?.via && !b.spotNow?.seller && !b.f.p?.home && b.f.age !== 'elder' && b.d > 9 && b.d < 42 && Math.abs(b.gy - this.w.player.y) < 4; }
  _end() { const b = this.s?.b; this.s = null; this.next = 75 + R() * 95; if (b?.scene === this) { b.scene = null; b.at = -1; b.here = false; b.me.stop(); b.rush = 5; } }
  update(dt) {
    const w = this.w, P = w.player, s = this.s;
    if (!s) { if ((this.next -= dt) > 0) return; this.next = 6; if (P.busy || P.ride || w.quarrel.s) return; const l = w.bodies.filter(b => this._free(b)), b = one(l); if (!b) return; this.s = { b, t: 0, phase: 'run' }; b.scene = this; b.walk = null; b.way = null; b.ask = 0; b.me.stop(); return; }
    const { b } = s; s.t += dt; if (!w.bodies.includes(b) || !b.f || b.scene !== this) { this.s = null; this.next = 60; return; } const d = Math.hypot(P.x - b.x, P.z - b.z);
    if (s.phase === 'run') { if (d < 2.3) { s.phase = 'hi'; s.t = 0; this.count++; b.met = true; b.me.perform('Wave', { mood: 'joy' }); w.quiet?.(b); w.say(b, one(HEY[b.f.age] ?? HEY.any), 3); w.sfx?.('voice', b.x, b.z, 1.5, b.f); w.mute = 3; } else if (s.t > 16 || d > 55) this._end(); return; }
    if (s.t > 2.9 && !s.bye) { s.bye = true; b.me.stop(); b.me.perform(R() < 0.5 ? 'HopJoy' : 'Wave', { mood: 'joy' }); w.say(b, one(BYE), 2.4); w.sfx?.('voice', b.x, b.z, 0.9, b.f); } if (s.t > 4.8) this._end();
  }
  drive(b, dt) { const P = this.w.player; if (this.s?.b !== b) { b.scene = null; return; } if (this.s.phase === 'run') b.approach(dt, P.x, P.z, 3.6, 2.1); else b.steer(dt, b.x, b.z, 1, face(b, P)); }
}

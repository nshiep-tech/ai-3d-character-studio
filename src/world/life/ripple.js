// Việc người chơi làm lan ra xung quanh: một người đáp lại, người đứng cạnh thấy vui cũng làm theo, rồi tới người kế tiếp. Xô người thì người thân chạy tới hỏi, chuyện được kể lại khắp làng.
import { bond } from './meet.js';
const R = Math.random, one = l => l[Math.floor(R() * l.length)];
/** Động tác của người chơi: [động tác đáp lại, câu nói, có lan tiếp không]. */
const ECHO = {
  Wave: [['Wave'], ['Chào bạn!', 'Hello!', 'Chào nhé!'], 0], HopJoy: [['HopJoy', 'Cheer', 'Clap'], ['Vui thế!', 'Có chuyện gì vui vậy?', 'Yeah!'], 1], Cheer: [['Cheer', 'Clap'], ['Hoan hô!', 'Cố lên!'], 1], Clap: [['Clap'], ['Hay quá!'], 1], Dance: [['Clap', 'Dance', 'Cheer'], ['Nhảy đẹp ghê!', 'Mình nhảy với!', 'Lại đây xem này!'], 1], Spin: [['Clap', 'Spin'], ['Xoay nữa đi!'], 1], LaughLoud: [['LaughLoud', 'Laugh'], ['Ha ha, cười lây rồi!'], 1], Laugh: [['Laugh'], [], 1], Bow: [['Bow'], ['Dạ, chào bạn.'], 0],
  Yawn: [['Yawn'], ['Oáp... lây sang mình rồi.'], 1], Stretch: [['Stretch'], [], 1], TaiChi: [['TaiChi'], ['Tập cùng nhé!'], 0], Pray: [['Bow'], [], 0], Shrug: [['Shrug'], [], 0], JumpSquat: [['Cheer', 'JumpSquat'], ['Khỏe ghê!'], 1], Squat: [['Squat', 'Clap'], ['Mình tập với!'], 0], Curl: [['Clap'], ['Khỏe quá!'], 0],
};
export class Ripple {
  constructor(w) { this.w = w; this.q = []; this.n = 0; this.wary = 0; }
  _near(x, z, r, skip) { return this.w.bodies.filter(b => b.f && b !== skip && b.me.root.visible && !b.scene && !b.talking && !b.game && !b.deep && Math.hypot(b.x - x, b.z - z) < r); }
  /** Người chơi vừa diễn một động tác. */
  react(clip) {
    if (!this.w.on) return; const P = this.w.player, e = ECHO[clip]; if (clip === 'Bow') { const l = this._near(P.x, P.z, 6), S = this.w.story, hurt = l.filter(b => S?.forgive(b.f)); if (hurt.length) { hurt.forEach((b, i) => { b.hits = 0; this.q.push({ t: .9 + i * .5, b, clip: 'Nod2', say: i ? 'Ừ, không sao đâu.' : 'Thôi, bạn xin lỗi là mình vui rồi.', hop: 9 }); }); return; } }
    if (!e) return; const l = this._near(P.x, P.z, 9).sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z)); let k = 0; for (const b of l) { const y = b.f.pers[0] * .35 + (this.w.story?.heard(b.f)?.k === 'bad' ? -.6 : 0); if (R() < .72 + y && k < 4) this.q.push({ t: .5 + k++ * .45 + R() * .3, b, clip: one(e[0]), say: k < 3 && e[1].length ? one(e[1]) : null, hop: e[2] ? 0 : 9, look: P }); }
  }
  /** Bị người chơi xô mạnh hoặc xô nhiều lần. */
  hurt(b, strong) {
    const w = this.w, S = w.story, L = this._near(b.x, b.z, 12, b).filter(q => !q.me.seated && !q.halt && q.f.age !== 'child'), by = k => L.find(q => bond(w.town, q.f, b.f, S) === k), h = by('kin') ?? by('friend') ?? (strong ? by('known') : null); if (strong || (b.hits ?? 0) > 1) { S?.rumor(b.f, 'bad', b.id, 'xô'); for (const q of L.slice(0, 3)) if (q !== h) { S?.rumor(q.f, 'bad', b.id, 'xô', 1); this.q.push({ t: 1.2 + R(), b: q, clip: null, say: one(['Ôi, sao lại xô người ta thế!', 'Đi đứng kiểu gì vậy?', 'Có người ngã kìa!']), hop: 9, look: b }); } }
    if (h && !(this.wait > 0)) { this.wait = 14; this.q.push({ t: strong ? 3.2 : 1.9, run: () => { if (h.f && b.f && !h.scene && !b.scene) w.meet.start(h, b, [`${b.f.name}, có sao không?`, strong ? 'Hơi đau thôi, cảm ơn nhé.' : 'Mình không sao, cảm ơn nhé.', 'Đi chậm thôi, mình đi cùng cho.'], 'help'); } }); }
  }
  /** Người chơi đứng trên ray lúc tàu tới. */
  danger() { if (this.alarm > 0) return; this.alarm = 9; const P = this.w.player; this._near(P.x, P.z, 16).slice(0, 3).forEach((b, i) => this.q.push({ t: i * .5, b, clip: b.me.seated ? null : 'Stop', say: one(['Coi chừng tàu!', 'Tránh ra, tàu tới kìa!', 'Lùi lại đi bạn ơi!']), hop: 9, look: P })); }
  update(dt) {
    this.wait -= dt; this.alarm -= dt; for (let i = this.q.length - 1; i >= 0; i--) { const e = this.q[i]; if ((e.t -= dt) > 0) continue; this.q.splice(i, 1); if (e.run) e.run(); else this._do(e); }
    if ((this.wary -= dt) > 0) return; this.wary = .5; const P = this.w.player, S = this.w.story; if (!S) return; for (const b of this._near(P.x, P.z, 3.2)) { const h = S.heard(b.f); if (!h || b.tip === h.t) continue; b.tip = h.t; if (h.w === b.id) continue; if (h.k === 'bad') { this.w.say(b, one(['Ấy, để mình tránh sang bên.', 'Bạn đừng xô mình nhé.']), 2.4); b.shy = [2, P]; } else { b.hail = 2; if (!b.me.seated && !b.loop) b.me.perform('Wave', { mood: 'joy' }); this.w.say(b, `Bạn là người đã ${h.what} ${S.name(h.w)} à? Quý quá!`, 2.8); } }
  }
  _do({ b, clip, say, hop, look }) {
    if (!b.f || b.scene || b.talking || !b.me.root.visible) return; this.n++; if (say) this.w.say(b, say, 2.4); b.me.face.brief?.(clip === 'Stop' ? 'surprise' : 'joy', 2.5); if (clip && !b.me.seated && !b.me.rising && !b.me.act?.air && b.me.anim.actions[clip]) { b.hail = 2.6; if (look) b.h = Math.atan2(look.x - b.x, look.z - b.z); if (b.me.act) b.me.stop(); b.me.perform(clip, { mood: 'joy' }); if (/Laugh/.test(clip)) this.w.sfx?.('giggle', b.x, b.z, .6, b.f); else if (say) this.w.sfx?.('voice', b.x, b.z, .5, b.f); }
    if (hop > 2 || !clip) return; let k = 0; for (const q of this._near(b.x, b.z, 6, b)) if (!q.lit || q.lit < performance.now()) { if (k > 1 || R() > .5 + q.f.pers[0] * .3 - hop * .12) continue; q.lit = performance.now() + 9000; this.q.push({ t: .5 + k++ * .4 + R() * .4, b: q, clip, say: null, hop: hop + 1, look: b }); }
  }
}

// Khung nói chuyện với cư dân và việc đang nhận. Chỉ là giao diện; luật nằm ở story.js.
import { lore } from './words.js';
import { Tale, TALE } from './tale.js';
const $ = id => document.getElementById(id);
export class Talk {
  constructor(people, player, { bubble }) {
    Object.assign(this, { people, player, bubble, who: null, last: '' }); people.talk = this; this.steps = TALE.length; $('kclose').onclick = () => this.close(); $('quest').querySelector('button').onclick = () => { const S = this.people.story; if (S?.s.quest) S.drop(); else this.tale?.hide(true); this.tick(0); };
    addEventListener('keydown', e => { if (e.key === 'Escape') this.close(); }); addEventListener('pagehide', () => people.life?.save());
  }
  open(b) {
    const S = this.people.story, f = b.f; b.hail = 6; if (!b.me.seated && !b.loop && !b.deep) b.h = Math.atan2(this.player.x - b.x, this.player.z - b.z); b.me.face.brief?.('joy', 4); if (!S) { this.bubble('cu-dan-' + b.id, this.people.tell(f), 9); return; }
    if (this.who) this.who.talking = false; this.who = b; b.talking = true; { const t = this.tale.now; if (t?.who === f.id && !S.s.quest) { S.greet(f); this.read(f.name, t); return; } } const done = S.deliver(f); this.say(done ? `${done.text} (+${done.pay} xu)` : S.greet(f)); if (done) b.me.act || b.me.perform('Cheer', { mood: 'joy' }); this.menu(); $('talk').hidden = false; document.body.classList.add('talking');
  }
  /** Tiến độ cốt truyện; chơi chung hoặc tắt cư dân thì tạm nghỉ. */
  get tale() { const S = this.people.story; if (!S) return null; if (this._t?.story !== S) this._t = new Tale(S); return this._t; }
  /** Kể một bước của cốt truyện, bấm Tiếp tới hết rồi mới sang bước sau. */
  read(name, step) {
    let n = 0; const T = this.tale, show = () => { const last = n === step.lines.length - 1; this.say(step.lines[n]); $('kname').textContent = name; $('klove').textContent = step.ch; const e = document.createElement('button'); e.type = 'button'; e.textContent = last ? (step.end ? 'Kết' : 'Đi tiếp') : 'Tiếp'; e.onclick = () => { if (this.who) this.who.hail = 9; if (!last) { n++; show(); return; } T.next(); this.begun?.(TALE[T.i]); this.close(); this.tick(0); }; $('kask').replaceChildren(e); if (step.end && n === 1) this.finale?.(); };
    this.telling = step; show(); $('talk').hidden = false; document.body.classList.add('talking');
  }
  /** Đang đứng ở chỗ của bước này thì hiện nút. */
  here() { const t = this.people.story?.s.quest ? null : this.tale?.now; return t?.at && !this.telling && Math.hypot(t.at[0] - this.player.x, t.at[1] - this.player.z) < (t.r ?? 2) ? t : null; }
  say(t) { $('ktext').textContent = t; }
  menu(q) {
    const S = this.people.story, b = this.who, f = b.f, y = S.you(f), L = q ? [['Nhận lời', () => { S.accept(q); this.say(`Cảm ơn bạn! Theo mũi tên là gặp ${S.name(q.to)}.`); this.menu(); this.tick(0); }], ['Để lúc khác', () => { this.say('Không sao, khi nào rảnh nhé.'); this.menu(); }]] : [
      ['Đang làm gì đấy?', () => this.say(this.people.tell(f))], ['Tâm sự', () => this.say(lore(f))], ['Dạo này thế nào?', () => this.say(S.recall(f))], ['Gia đình, bạn bè', () => this.say(S.circle(f))],
      ['Cần giúp gì không?', () => { const a = S.ask(f); if (a) { this.say(a.text); this.menu(a); } else this.say(S.s.quest ? 'Bạn đang dở việc của người khác rồi, xong việc đó đã nhé.' : 'Giờ thì mình ổn, cảm ơn bạn.'); }],
      ['Tặng bánh (10 xu)', () => { this.say(S.gift(f)); this.menu(); }], [b.follow ? 'Thôi, chia tay nhé' : 'Đi cùng mình nhé', () => { if (b.follow) { b.follow = .01; this.say('Hẹn gặp lại bạn!'); } else if (y.love < 1) this.say('Mình chưa quen bạn lắm. Giúp mình một việc hoặc tặng bánh đã nhé.'); else { b.follow = 240; this.say('Được thôi, đi nào!'); } this.menu(); }]];
    $('kname').textContent = f.name; $('klove').textContent = `${y.love ? 'Quý bạn ' + '♥'.repeat(Math.min(5, y.love)) : f.role}. Bạn có ${S.s.coins} xu`; $('kask').replaceChildren(...L.map(([t, go]) => { const e = document.createElement('button'); e.type = 'button'; e.textContent = t; e.onclick = () => { if (this.who) this.who.hail = 6; go(); }; return e; }));
  }
  close() { if (this.who) this.who.talking = false; this.who = null; this.telling = null; $('talk').hidden = true; document.body.classList.remove('talking'); }
  /** yaw: hướng máy quay, để mũi tên chỉ đúng phía. */
  tick(yaw) {
    const b = this.who, S = this.people.story, P = this.player; if (b && (!S || !b.f || !this.people.bodies.includes(b) || Math.hypot(b.x - P.x, b.z - P.z) > 4.5)) this.close();
    const q = S?.s.quest, st = q ? null : this.tale?.now, at = q ? this.people.where(q.to) : st ? st.at ?? this.people.where(st.who) : null; this.step = st; if (st && !at && !this.called) { this.called = true; void this.people.set(true, Math.max(20, this.people.max)); } $('quest').hidden = !at; if (!at) { this.at = null; return; } this.at = at; const dx = at[0] - P.x, dz = at[1] - P.z, t = `${st ? st.todo : { sorry: 'Chuyển lời xin lỗi tới', meet: 'Giới thiệu bạn mới cho', send: 'Mang ' + q.what + ' cho' }[q.k] + ' ' + S.name(q.to)}, còn ${Math.round(Math.hypot(dx, dz))} m`; if (t !== this.last) $('quest').querySelector('span').textContent = this.last = t; const c = -Math.sin(yaw), d = -Math.cos(yaw), fwd = dx * c + dz * d, side = dx * -d + dz * c; $('quest').querySelector('i').style.transform = `rotate(${Math.atan2(side, fwd) * 180 / Math.PI + 90}deg)`;
  }
}

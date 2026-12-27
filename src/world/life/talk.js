// Khung nói chuyện với cư dân và việc đang nhận. Chỉ là giao diện; luật nằm ở story.js.
const $ = id => document.getElementById(id);
export class Talk {
  constructor(people, player, { bubble }) {
    Object.assign(this, { people, player, bubble, who: null, last: '' }); $('kclose').onclick = () => this.close(); $('quest').querySelector('button').onclick = () => { this.people.story?.drop(); this.tick(0); };
    addEventListener('keydown', e => { if (e.key === 'Escape') this.close(); }); addEventListener('pagehide', () => people.life?.save());
  }
  open(b) {
    const S = this.people.story, f = b.f; b.hail = 6; if (!b.me.seated && !b.loop && !b.deep) b.h = Math.atan2(this.player.x - b.x, this.player.z - b.z); b.me.face.brief?.('joy', 4); if (!S) { this.bubble('cu-dan-' + b.id, this.people.tell(f), 9); return; }
    if (this.who) this.who.talking = false; this.who = b; b.talking = true; const done = S.deliver(f); this.say(done ? `${done.text} (+${done.pay} xu)` : S.greet(f)); if (done) b.me.act || b.me.perform('Cheer', { mood: 'joy' }); this.menu(); $('talk').hidden = false; document.body.classList.add('talking');
  }
  say(t) { $('ktext').textContent = t; }
  menu(q) {
    const S = this.people.story, b = this.who, f = b.f, y = S.you(f), L = q ? [['Nhận lời', () => { S.accept(q); this.say(`Cảm ơn bạn! Theo mũi tên là gặp ${S.name(q.to)}.`); this.menu(); this.tick(0); }], ['Để lúc khác', () => { this.say('Không sao, khi nào rảnh nhé.'); this.menu(); }]] : [
      ['Đang làm gì đấy?', () => this.say(this.people.tell(f))], ['Kể chuyện đi', () => this.say(S.recall(f))], ['Gia đình, bạn bè', () => this.say(S.circle(f))],
      ['Cần giúp gì không?', () => { const a = S.ask(f); if (a) { this.say(a.text); this.menu(a); } else this.say(S.s.quest ? 'Bạn đang dở việc của người khác rồi, xong việc đó đã nhé.' : 'Giờ thì mình ổn, cảm ơn bạn.'); }],
      ['Tặng bánh (10 xu)', () => { this.say(S.gift(f)); this.menu(); }], [b.follow ? 'Thôi, chia tay nhé' : 'Đi cùng mình nhé', () => { if (b.follow) { b.follow = .01; this.say('Hẹn gặp lại bạn!'); } else if (y.love < 1) this.say('Mình chưa quen bạn lắm. Giúp mình một việc hoặc tặng bánh đã nhé.'); else { b.follow = 240; this.say('Được thôi, đi nào!'); } this.menu(); }]];
    $('kname').textContent = f.name; $('klove').textContent = `${y.love ? 'Quý bạn ' + '♥'.repeat(Math.min(5, y.love)) : f.role}. Bạn có ${S.s.coins} xu`; $('kask').replaceChildren(...L.map(([t, go]) => { const e = document.createElement('button'); e.type = 'button'; e.textContent = t; e.onclick = () => { if (this.who) this.who.hail = 6; go(); }; return e; }));
  }
  close() { if (this.who) this.who.talking = false; this.who = null; $('talk').hidden = true; document.body.classList.remove('talking'); }
  /** yaw: hướng máy quay, để mũi tên chỉ đúng phía. */
  tick(yaw) {
    const b = this.who, S = this.people.story, P = this.player; if (b && (!S || !b.f || !this.people.bodies.includes(b) || Math.hypot(b.x - P.x, b.z - P.z) > 4.5)) this.close();
    const q = S?.s.quest, at = q && this.people.where(q.to); $('quest').hidden = !at; if (!at) { this.at = null; return; } this.at = at; const dx = at[0] - P.x, dz = at[1] - P.z, t = `${{ sorry: 'Chuyển lời xin lỗi tới', meet: 'Giới thiệu bạn mới cho', send: 'Mang ' + q.what + ' cho' }[q.k]} ${S.name(q.to)}, còn ${Math.round(Math.hypot(dx, dz))} m`; if (t !== this.last) $('quest').querySelector('span').textContent = this.last = t; const c = -Math.sin(yaw), d = -Math.cos(yaw), fwd = dx * c + dz * d, side = dx * -d + dz * c; $('quest').querySelector('i').style.transform = `rotate(${Math.atan2(side, fwd) * 180 / Math.PI + 90}deg)`;
  }
}

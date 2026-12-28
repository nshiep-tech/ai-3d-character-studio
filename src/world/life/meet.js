// Gặp nhau trên đường. Người nhà thì gọi và dặn dò, bạn bè dừng lại chuyện trò, người quen gật đầu, người lạ đi qua, đang giận thì ngoảnh mặt.
// Chỉ là phần diễn trên từng máy; quan hệ lấy từ KIN, PALS và mạng quen biết của cộng đồng.
import { tie } from './story.js';
import { PALS } from './roles.js';
const R = Math.random, one = l => l[Math.floor(R() * l.length)], pal = new Set(PALS.flatMap(([a, b]) => [a + b, b + a]));

/** Quan hệ của a với b: kin, mad, friend, known, stranger. */
export function bond(town, a, b, story = null) { if (story?.mad(a.i, b.i)) return 'mad'; if (tie(a.id, b.id)) return 'kin'; const r = town.rel[a.i]?.[b.i] ?? 0; return pal.has(a.id + b.id) || r > .3 ? 'friend' : r > .06 || a.zone === b.zone ? 'known' : 'stranger'; }

/** Người nói gọi người nghe thế nào cho đúng vai vế. */
export function hail(me, to) {
  const t = tie(me.id, to.id), up = to.sex === 'm'; if (t) { if (/bố/.test(t)) return 'Bố ơi!'; if (/^mẹ/.test(t)) return 'Mẹ ơi!'; if (/^ông/.test(t)) return 'Ông ơi!'; if (/^bà/.test(t)) return 'Bà ơi!'; if (/^chị/.test(t)) return 'Chị ơi!'; if (/^anh/.test(t)) return 'Anh ơi!'; if (/^vợ/.test(t)) return 'Mình ơi!'; if (/^chồng/.test(t)) return 'Mình ơi!'; if (/^người yêu/.test(t)) return `${to.name} ơi!`; if (/^em/.test(t)) return `${to.name}, đi đâu đấy em?`; return `${to.name.replace(/^(Bác|Chú|Cô|Thầy|Bà|Ông|Cụ) /, '')} ơi, con đi đâu đấy?`.replace('con đi', /cháu/.test(t) ? 'cháu đi' : 'con đi'); }
  const gap = to.years - me.years, kid = /child|teen/.test(me.age); if (/^Thầy/.test(to.name) && kid) return 'Em chào thầy ạ!'; if (gap > 35 && to.years > 58) return `${kid || me.years < 40 ? 'Cháu' : 'Con'} chào ${up ? 'ông' : 'bà'} ạ!`; if (gap > 14 && kid) return `Cháu chào ${up ? 'chú' : 'cô'} ạ!`; if (gap > 9) return `Em chào ${up ? 'anh' : 'chị'}!`; return gap < -20 ? `Chào ${/child/.test(to.age) ? 'cháu' : 'em'} nhé!` : `Chào ${to.name}!`;
}
/** Vài câu qua lại, chọn theo quan hệ, giờ, ngày thường hay ngày nghỉ, tính cách. Câu lẻ của a, câu chẵn của b. */
export function lines(kind, a, b, { hour, off }) {
  if (kind === 'kin') {
    const t = tie(a.id, b.id) ?? '', young = /^(con|cháu|em)/.test(t) ? b : /^(con|cháu|em)/.test(tie(b.id, a.id) ?? '') ? a : null, first = hail(a, b), couple = /vợ|chồng|người yêu/.test(t);
    const eve = hour > 16.4, L = couple ? (eve ? [['Tối nay ăn gì mình nhỉ?', 'Em nấu canh cá, về sớm nhé!'], ['Mình đợi tôi về cùng nhé.', 'Ừ, đi chậm thôi.']] : off ? [['Lát mình ra biển đi!', 'Hay đấy, để tôi gọi cả nhà.']] : [['Đi làm cẩn thận nhé!', 'Ừ, chiều gặp lại nhà mình.']])
      : young === a ? (eve ? [['Tối nay nhà mình ăn gì ạ?', 'Có món con thích đấy!']] : off ? [['Cho con đi chơi với nhé!', 'Ừ, đi thì đi cả nhà cho vui.']] : [['Con đi học đây ạ!', 'Nhớ ăn trưa đúng giờ nhé.'], ['Hôm nay con được điểm mười!', 'Giỏi quá, tối thưởng kem nhé!']])
        : eve ? [['Về ăn cơm thôi!', 'Vâng, con về ngay đây ạ!']] : off ? [['Hôm nay nghỉ, đi chơi vui nhé!', 'Vâng, chiều con về sớm ạ.']] : [['Học hành chăm chỉ nhé!', 'Vâng ạ!'], ['Đi đường nhớ nhìn tàu đấy.', 'Con nhớ rồi mà!']];
    const [x, y] = one(L), elder = q => (young ? q : q.replace(/\bcon\b/g, 'em')); return [first, hail(b, a) === first ? 'Ơi!' : hail(b, a), elder(x), elder(y)];
  }
  if (kind === 'friend') {
    const kid = a.age === 'child' || b.age === 'child', old = a.years > 55 && b.years > 55; const L = kid ? [['Ra bãi cát chơi đi!', 'Đi, đứa nào tới sau thua!'], ['Tớ mới nhặt được vỏ ốc này!', 'Đẹp thế, cho tớ xem với!']] : old ? [['Chiều nay làm ván cờ không?', 'Sẵn sàng, hôm qua tôi nhường ông đấy!'], ['Dạo này lưng đỡ đau chưa?', 'Tập dưỡng sinh thấy nhẹ hẳn.']]
      : hour > 18 ? [['Tối nay sao nhiều ghê.', 'Ra bờ biển ngắm đi!'], ['Về muộn thế?', 'Mình vừa tan làm, mệt mà vui.']] : off ? [['Được nghỉ rồi, đi đâu chơi không?', 'Lên đài ngắm cảnh đi, gió mát lắm!'], ['Phố hôm nay đông ghê!', 'Ngày nghỉ mà, qua uống trà sữa đi.']] : a.age === 'teen' ? [['Bài tập làm xong chưa?', 'Còn câu cuối, tí cho tớ hỏi nhé.'], ['Lát ra chơi gặp ở gốc anh đào nhé!', 'Ừ, tớ mang bánh ra.']] : [['Công việc thế nào rồi?', 'Bận lắm, mong tới cuối tuần ghê.'], ['Trưa đi ăn chung không?', 'Đi chứ, quán của Long nhé!']];
    const [x, y] = one(L); return [hail(a, b), hail(b, a), x, y, one(['Thôi mình đi nhé!', 'Gặp lại sau nha!']), one(['Ừ, tạm biệt!', 'Đi cẩn thận nhé!'])];
  }
  if (kind === 'known') return [hail(a, b), hail(b, a)]; return a.pers[0] > .4 ? [one(['Xin chào!', 'Chào nhé!', 'Trời đẹp ghê!']), b.pers[0] > .1 ? 'Chào bạn!' : 'À, chào.'] : [];
}

export class Meet {
  constructor(w) { this.w = w; this.list = []; this.seen = new Map(); this.t = 2; this.count = {}; this.trip = 9; }
  _free(b) { return b.f && b.me.root.visible && b.d < 24 && !b.me.seated && !b.me.rising && !b.wet && !b.talking && !(b.follow > 0) && !b.scene && !b.halt && !b.game && !b.me.act?.air; }
  update(dt) {
    for (const s of [...this.list]) this._play(s, dt); if ((this.trip -= dt) < 0) { this.trip = 22 + R() * 26; this.visit(); } if ((this.t -= dt) > 0) return; this.t = .4; const w = this.w, B = w.bodies.filter(b => this._free(b)), now = performance.now() / 1000;
    for (let i = 0; i < B.length; i++) for (let j = 0; j < i; j++) {
      let a = B[i], b = B[j]; if (!a.walk && !b.walk || a.scene || b.scene || a.f.cur === b.f.cur) continue; const d = Math.hypot(a.x - b.x, a.z - b.z); if (d > 3 || Math.abs(a.gy - b.gy) > .8) continue; const k = a.id < b.id ? a.id + b.id : b.id + a.id; if (this.seen.get(k) > now) continue; this.seen.set(k, now + 110 + R() * 60);
      if (!a.walk || b.f.pers[0] > a.f.pers[0] && b.walk) [a, b] = [b, a]; const kind = bond(w.town, a.f, b.f, w.story); this.count[kind] = (this.count[kind] ?? 0) + 1; const run = a.spotNow?.jog || b.spotNow?.jog;
      if (kind === 'mad') { for (const [p, q] of [[a, b], [b, a]]) { p.shy = [1.6, q]; p.me.face.brief?.('serious', 2); } w.say(a, 'Hừ!', 1.6); continue; }
      const dog = (b.dog && a.f.age !== 'elder' && !a.dog) ? b : (a.dog && b.f.age !== 'elder' && !b.dog) ? a : null; if (dog && !run && (kind !== 'kin') && R() < (dog === b ? a : b).f.pers[0] * .4 + .5) { const g = dog === a ? b : a; this.start(g, dog, [`${dog.dog.name} ngoan quá, cho mình vuốt nhé?`, 'Được chứ, bạn ấy hiền lắm!', 'Lông mềm ghê!'], 'dog'); continue; }
      if (kind === 'stranger' && R() > .4) continue; if (run || kind === 'stranger' || kind === 'known' && R() < .45) { const l = lines(run && kind !== 'stranger' ? 'known' : kind, a.f, b.f, this._at()); if (l.length) { w.say(a, l[0], 1.9); a.me.face.brief?.('smile', 2); b.later = [1, l[1]]; b.me.face.brief?.('smile', 2); w.sfx?.('voice', a.x, a.z, .35, a.f); } continue; } // chào mà không dừng bước
      if (this.list.length > 2) continue; const l = lines(kind, a.f, b.f, this._at()), h = kind === 'known' ? null : w.story?.pass(a.f, b.f) ?? null; if (h) l.splice(2, 2, h.k === 'good' ? `Biết gì chưa? Có bạn mới tới vừa ${h.what} ${w.story.name(h.w)}!` : 'Cẩn thận nhé, có người hay xô người khác đấy.', h.k === 'good' ? 'Thế à? Dễ thương ghê!' : 'Vậy à? Để mình đi tránh ra.'); this.start(a, b, l, kind);
    }
  }
  /** Đang rảnh tay thì ghé qua chỗ người nhà hoặc bạn ở gần để hỏi thăm, rồi quay về chỗ cũ. */
  visit() {
    const w = this.w, now = performance.now() / 1000, B = w.bodies.filter(b => this._free(b) && b.here && !b.walk); let best = null, top = 0; if (this.list.length > 1) return; for (const a of B) for (const b of B) { if (a === b || a.spotNow?.seller || a.spotNow?.loop && a.spotNow?.duty || a.f.age === 'child' && b.f.age !== 'child' && !tie(a.id, b.id)) continue; const d = Math.hypot(a.x - b.x, a.z - b.z); if (d < 2 || d > 17 || Math.abs(a.gy - b.gy) > 1) continue; const kind = bond(w.town, a.f, b.f, w.story), k = a.id < b.id ? a.id + b.id : b.id + a.id; if (kind !== 'kin' && kind !== 'friend' || this.seen.get(k) > now) continue; const v = R() * (1 + a.f.pers[0] * .5) + (kind === 'kin' ? .2 : 0); if (v > top) { top = v; best = [a, b, kind, k]; } }
    if (!best) return; const [a, b, kind, k] = best; this.seen.set(k, now + 170); this.count.visit = (this.count.visit ?? 0) + 1; const l = lines(kind, a.f, b.f, this._at()); this.start(a, b, l, kind).far = 14;
  }
  _at() { return { hour: this.w.hour, off: this.w.town.off }; }
  /** Hai người dừng lại nói vài câu rồi ai đi đường nấy. */
  start(a, b, l, kind) { const s = { a, b, lines: l, kind, n: 0, wait: .5, t: 0, drive: null }; s.drive = (q, dt) => this._drive(s, q, dt); this.list.push(s); for (const q of [a, b]) { q.scene = s; if (q.me.act && !q.me.act.air) q.me.stop(); } return s; }
  _end(s) { this.list.splice(this.list.indexOf(s), 1); for (const q of [s.a, s.b]) if (q.scene === s) { q.scene = null; if (q.me.act?.loop) q.me.stop(); const p = q.here && !q.walk && !q.game ? q.spot() : null; if (p && Math.hypot(p[0] - q.x, p[1] - q.z) > .5) { q.at = -1; q.here = false; } } if (s.kind !== 'dog' && s.kind !== 'help') this.w.story?.remember(s.a.f, 'with', s.b.id, 5); }
  _play(s, dt) {
    const { a, b } = s, w = this.w; s.t += dt; if (![a, b].every(q => q.scene === s && q.f && w.bodies.includes(q)) || s.t > 24 + (s.far ?? 0)) { this._end(s); return; } const d = Math.hypot(a.x - b.x, a.z - b.z); if (d > (s.kind === 'dog' ? 1.6 : 1.45) && s.t < 5 + (s.far ?? 0)) return; if ((s.wait -= dt) > 0) return;
    if (s.n >= s.lines.length) { this._end(s); return; } const q = s.n % 2 ? b : a, o = q === a ? b : a, t = s.lines[s.n]; w.quiet?.(o); w.say(q, t, 2.4); w.sfx?.('voice', q.x, q.z, .55, q.f); const last = s.n >= s.lines.length - 2 && s.lines.length > 4;
    if (!q.me.act?.air) q.me.perform(s.kind === 'dog' && q === a ? 'Bow' : s.n < 2 ? (/ạ!|ạ\b/.test(t) ? 'Bow' : 'Wave') : last ? 'Wave' : one(['Talk', 'Talk2', 'Talk4', 'Nod2']), { mood: 'smile' }); if (s.kind !== 'help' && s.n === 3 && R() < .5) o.me.face.brief?.('joy', 3); s.n++; s.wait = 1.5 + Math.min(1.3, t.length * .03);
  }
  _drive(s, q, dt) { const o = q === s.a ? s.b : s.a, d = Math.hypot(o.x - q.x, o.z - q.z), gap = s.kind === 'dog' ? 1.35 : 1.15; if (d > gap + .15 && (q === s.a || s.kind !== 'help' && !s.far)) q.approach(dt, o.x, o.z, s.kind === 'help' ? 2.4 : 1.2, gap); else q.steer(dt, q.x, q.z, 1, Math.atan2(o.x - q.x, o.z - q.z)); }
}

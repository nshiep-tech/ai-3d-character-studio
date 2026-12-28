// Chuyện đời của cộng đồng: gia đình, trí nhớ lâu dài, giận và làm lành, rủ nhau đi chơi, việc cư dân nhờ người chơi.
// Bộ não chung vẫn chọn việc; phần này là luật xã hội đặt lên trên và lưu lại qua các lần mở trang. Không đụng tới hình ảnh.
import { ACTS, ACT, TICK, TICKS } from './minds.js';
import { PALS } from './roles.js';
import { WEEK, weekday, isOff } from './calendar.js';
const KEY = 'the-gioi:chuyen-lang', KEEP = 24, pair = (a, b) => (a < b ? a + '|' + b : b + '|' + a);
/** Gia đình trong làng: [người này, người kia, người kia là gì của người này, và ngược lại]. */
export const KIN = [
  ['binh', 'hoa', 'vợ', 'chồng'], ['binh', 'mai', 'con gái', 'bố'], ['hoa', 'mai', 'con gái', 'mẹ'], ['binh', 'bong', 'con gái út', 'bố'], ['hoa', 'bong', 'con gái út', 'mẹ'], ['mai', 'bong', 'em gái', 'chị'],
  ['sau', 'phuong', 'vợ', 'chồng'], ['sau', 'dung', 'con trai', 'bố'], ['phuong', 'dung', 'con trai', 'mẹ'], ['phuong', 'van', 'mẹ', 'con gái'], ['van', 'dung', 'cháu ngoại', 'bà ngoại'],
  ['hai', 'dao', 'vợ', 'chồng'], ['hai', 'bin', 'con trai', 'bố'], ['dao', 'bin', 'con trai', 'mẹ'], ['tam', 'hai', 'con trai', 'bố'], ['tam', 'bin', 'cháu nội', 'ông nội'],
  ['tuan', 'cuc', 'vợ', 'chồng'], ['tuan', 'long', 'con trai', 'bố'], ['cuc', 'long', 'con trai', 'mẹ'], ['long', 'nga', 'vợ', 'chồng'],
  ['quan', 'thu', 'em gái', 'anh trai'], ['son', 'ngan', 'em gái', 'anh trai'],
  ['hong', 'na', 'con gái', 'mẹ'], ['tai', 'sen', 'vợ', 'chồng'], ['tai', 'kien', 'con trai', 'bố'], ['sen', 'kien', 'con trai', 'mẹ'], ['tho', 'lanh', 'vợ', 'chồng'], ['tho', 'mit', 'cháu nội', 'ông nội'], ['lanh', 'mit', 'cháu nội', 'bà nội'], ['thuy', 'mit', 'con gái', 'mẹ'],
  ['muoi', 'ti', 'con trai', 'bố'], ['bay', 'tu', 'vợ', 'chồng'], ['duong', 'soc', 'con trai', 'bố'], ['kha', 'truc', 'em gái', 'anh trai'], ['phuc', 'bon', 'con trai', 'bố'], ['loc', 'my', 'con gái', 'bố'], ['ngoc', 'khai', 'em trai', 'chị'],
  ['vu', 'chau', 'người yêu', 'người yêu'], ['khoa', 'yen', 'người yêu', 'người yêu'],
];
/** Người kia là gì của người này: 'con gái', 'bố'..., hoặc undefined. Tra được cả khi chơi chung. */
const TIE = new Map(KIN.flatMap(([a, b, ab, ba]) => [[a + '>' + b, ab], [b + '>' + a, ba]]));
export const tie = (a, b) => TIE.get(a + '>' + b);
const DID = { rest: 'ngồi nghỉ', eat: 'ăn', study: 'học bài', work: 'làm việc', shop: 'đi mua sắm', chat: 'trò chuyện', stroll: 'đi dạo', exercise: 'tập thể dục', read: 'đọc sách', view: 'ngắm cảnh', fish: 'câu cá', garden: 'chăm hoa' };
const did = (a, how) => (how === 'Swim' ? 'tắm biển' : DID[ACTS[a][0]]), dist2 = (p, q) => p.reduce((s, v, i) => s + (v - q[i]) ** 2, 0);

export class Story {
  /** store: nơi lưu { get(), set(chuỗi) }; rand: nguồn ngẫu nhiên, thay được khi kiểm thử. */
  constructor(store, rand = Math.random) {
    this.store = store; this.rand = rand; let s = null; try { s = JSON.parse(store.get()); } catch { /* chưa có hoặc hỏng */ }
    this.s = s?.v === 1 ? s : { v: 1, seed: 1 + Math.floor(rand() * 1e6), n: 0, epoch: 0, rel: {}, need: {}, mem: {}, grudge: {}, you: {}, feed: [], coins: 0, helped: 0, quest: null };
  }
  /** Gắn vào một cộng đồng vừa dựng: trả lại quan hệ và nhu cầu lần trước, người nhà thì thân sẵn. */
  attach(town) {
    this.town = town; const F = town.folk, S = this.s; this.by = new Map(F.map(f => [f.id, f])); this.kin = F.map(() => new Map()); this.plan = new Map(); town.n = S.n;
    for (const [a, b, ab, ba] of KIN) { const f = this.by.get(a), g = this.by.get(b); if (f && g) { this.kin[f.i].set(g.i, ab); this.kin[g.i].set(f.i, ba); } }
    for (const f of F) { if (S.need[f.id]) f.need = S.need[f.id].slice(); for (let j = 0; j < f.i; j++) { const r = S.rel[pair(f.id, F[j].id)], pal = PALS.some(([a, b]) => a === f.id && b === F[j].id || b === f.id && a === F[j].id), base = r ?? (pal ? .5 : S.n ? 0 : town.rel[f.i][j]); this._rel(f.i, j, r === undefined && this.kin[f.i].has(j) ? .6 : base); } }
    this.friends = new Set(); for (const f of F) for (let j = 0; j < f.i; j++) if (town.rel[f.i][j] > .3) this.friends.add(pair(f.id, F[j].id));
  }
  _rel(i, j, v) { this.town.rel[i][j] = this.town.rel[j][i] = Math.max(0, Math.min(1, v)); }
  /** Số nhịp phải tới lúc now; lần đầu và khi vắng lâu thì sống bù một ngày của làng, nên ai cũng có chuyện để kể. */
  want(now) { const S = this.s; if (!S.epoch || (now - S.epoch) / TICK - S.n > TICKS || now < S.epoch) S.epoch = now - (S.n + TICKS) * TICK; return Math.floor((now - S.epoch) / TICK); }
  get day() { return Math.floor(this.s.n / TICKS) + 1; }
  get weekday() { return WEEK[weekday(this.day - 1)]; }
  mad(i, j) { const F = this.town.folk; return this.s.grudge[pair(F[i].id, F[j].id)] > this.town.n; }
  /** Cộng vào điểm bộ não chấm cho một chỗ: tránh người đang giận, theo người đã hẹn, bữa tối ngồi với người nhà, trẻ nhỏ theo người lớn. */
  bias(f, k, hour) {
    let v = 0; const p = this.plan.get(f.i), kin = this.kin[f.i]; for (const g of this.town.at[k]) { if (g === f) continue; if (this.mad(f.i, g.i)) v -= 2; if (p?.w === g.i && p.until > this.town.n) v += 1; if (kin.has(g.i)) { if (hour > 17.5 && this.town.ax[k] === ACT.eat) v += .6; if (f.age === 'child' && g.age !== 'child') v += .4; } } return v;
  }
  remember(f, k, w, a, how) { const m = this.s.mem[f.id] ??= [], t = this.town.n, l = m[0]; if (l && l.k === k && l.w === w && l.a === a && t - l.t < 40) return; m.unshift({ t, k, w, a, how }); if (m.length > KEEP) { let i = m.length - 1; while (i > 8 && !/with/.test(m[i].k)) i--; m.splice(i, 1); } } // chuyện thường quên trước, chuyện lớn nhớ lâu
  news(text) { this.s.feed.unshift({ t: this.town.n, text }); this.s.feed.length = Math.min(20, this.s.feed.length); }
  /** Vừa nghĩ ra việc muốn làm thì rủ bạn thân hoặc người nhà đang rảnh gần đó. */
  invite(f) {
    let g = null, b = .4; for (const q of this.town.folk) if (q !== f && !this.plan.has(q.i) && !this.mad(f.i, q.i)) { const r = this.town.rel[f.i][q.i] - Math.hypot(q.x - f.x, q.z - f.z) / 200; if (r > b) { b = r; g = q; } }
    if (!g || this.rand() > b || !this.town.reach[g.i].some(k => this.town.ax[k] === f.goal)) return; g.goal = f.goal; g.due = f.due; this.plan.set(g.i, { w: f.i, until: this.town.n + 14 });
  }
  /** Sau mỗi nhịp: ghi nhớ, cãi nhau, làm lành, thành bạn. */
  after() {
    const T = this.town, F = T.folk, S = this.s; S.n = T.n; for (const [i, p] of this.plan) if (p.until <= T.n) this.plan.delete(i);
    for (const f of F) {
      if (!f.there || !f.company.length) continue; const a = T.ax[f.cur], best = f.company.reduce((q, j) => (T.rel[f.i][j] > T.rel[f.i][q] ? j : q)); if (f.el === 3) this.remember(f, 'with', F[best].id, a, T.spots[f.cur].how);
      if (a === ACT.chat) for (const j of f.company) if (j < f.i && !this.mad(f.i, j)) { const g = F[j], heat = dist2(f.pers, g.pers) / 8 * (.4 + f.need[0] + g.need[0]) * (1 - (f.pers[4] + g.pers[4]) * .4); if (this.rand() < .006 * heat) { S.grudge[pair(f.id, g.id)] = T.n + 50 + Math.floor(this.rand() * 90); this._rel(f.i, j, T.rel[f.i][j] * .55); this.remember(f, 'fight', g.id); this.remember(g, 'fight', f.id); this.news(`${f.name} và ${g.name} giận nhau.`); } }
    }
    for (const [k, t] of Object.entries(S.grudge)) if (t <= T.n) this._peace(k);
    for (const f of F) for (let j = 0; j < f.i; j++) { const g = F[j], k = pair(f.id, g.id), r = T.rel[f.i][j]; if (this.kin[f.i].has(j)) { if (r < .45 && !this.mad(f.i, j)) this._rel(f.i, j, .45); continue; } if (r > .3 && !this.friends.has(k)) { this.friends.add(k); if (!this.mad(f.i, j)) { this.remember(f, 'friend', g.id); this.remember(g, 'friend', f.id); this.news(`${f.name} và ${g.name} thành bạn thân.`); } } else if (r < .22) this.friends.delete(k); }
    this._gossip(); if (T.n % 10 === 0) this.save();
  }
  /** Lời đồn về người chơi: k là 'good' hoặc 'bad', w là người được giúp hoặc bị xô, what là việc đã làm. Ai kể thì người nghe nhớ, rồi kể tiếp. */
  rumor(f, k, w, what, hop = 0) {
    const H = this.s.heard ??= {}, h = H[f.id]; if (h && h.k === k && this.town.n - h.t < 30) return false; H[f.id] = { k, w, what, hop, t: this.town.n };
    const n = Object.values(H).filter(q => q.k === k).length; if (n === 5) this.news(k === 'good' ? `Cả làng đang kể nhau nghe chuyện bạn ${what} ${this.name(w)}.` : `Có lời đồn trong làng rằng bạn hay xô người khác.`); return true;
  }
  heard(f) { const h = this.s.heard?.[f.id]; return h && this.town.n - h.t < 2 * TICKS ? h : null; } // hai ngày thì chuyện nhạt đi
  /** Một người kể cho người kia nghe chuyện mới nhất mình biết. Trả về chuyện vừa kể, hoặc null. */
  pass(f, g) { const h = this.heard(f), o = this.heard(g); if (!h || h.hop > 3 || h.w === g.id || o && o.t >= h.t) return null; return this.rumor(g, h.k, h.w, h.what, h.hop + 1) ? h : null; }
  _gossip() { const F = this.town.folk.filter(f => f.there); for (const f of F) if (this.heard(f) && this.rand() < .12 + .1 * f.pers[0]) { const l = F.filter(g => g !== f && Math.hypot(g.x - f.x, g.z - f.z) < 11); if (l.length) this.pass(f, l[Math.floor(this.rand() * l.length)]); } } // đứng gần nhau thì chuyện mới tới tai
  /** Người chơi xin lỗi: người này và ai đang nghĩ xấu ở quanh đó bỏ qua. */
  forgive(f) { const h = this.s.heard?.[f.id]; if (h?.k !== 'bad') return false; delete this.s.heard[f.id]; this.rumor(f, 'good', f.id, 'xin lỗi'); return true; }
  /** Kết quả một lần cãi nhau thấy tận mắt. by: 'you' là người chơi can, hoặc hồ sơ người hòa giải. */
  quarrel(f, g, peace, by) {
    const k = pair(f.id, g.id), S = this.s; if (peace) { if (!S.grudge[k]) S.grudge[k] = this.town.n + 1; this._peace(k, by === 'you'); if (by === 'you') { S.coins += 10; S.helped++; for (const q of [f, g]) { this.you(q).love++; this.remember(q, 'you'); } this.rumor(f, 'good', g.id, 'giảng hòa cho'); } }
    else { S.grudge[k] = this.town.n + 50 + Math.floor(this.rand() * 60); this._rel(f.i, g.i, this.town.rel[f.i][g.i] * .7); this.remember(f, 'fight', g.id); this.remember(g, 'fight', f.id); this.news(`${f.name} và ${g.name} giận nhau.`); } this.save();
  }
  _peace(k, helped) { delete this.s.grudge[k]; const [f, g] = k.split('|').map(q => this.by.get(q)); if (!f || !g) return; this._rel(f.i, g.i, this.town.rel[f.i][g.i] + (helped ? .25 : .08)); this.remember(f, 'peace', g.id); this.remember(g, 'peace', f.id); this.news(`${f.name} và ${g.name} đã làm lành${helped ? ' nhờ bạn' : ''}.`); }
  save() { const T = this.town, S = this.s; if (!T) return; for (const f of T.folk) { S.need[f.id] = f.need.map(v => +v.toFixed(2)); for (let j = 0; j < f.i; j++) { const k = pair(f.id, T.folk[j].id), r = +T.rel[f.i][j].toFixed(2); if (r > .02) S.rel[k] = r; else delete S.rel[k]; } } try { this.store.set(JSON.stringify(S)); } catch { /* hết chỗ hoặc chế độ riêng tư */ } }
  // ---- nói chuyện với người chơi
  ago(t) { const d = this.town.n - t; return d < 6 ? 'vừa nãy' : d < 60 ? 'lúc nãy' : d < TICKS ? 'hôm nay' : d < 2 * TICKS ? 'hôm qua' : `${Math.floor(d / TICKS)} ngày trước`; }
  name(id) { return this.by.get(id)?.name ?? 'một người bạn'; }
  /** Một kỷ niệm đáng kể nhất, kể bằng lời. */
  recall(f) {
    const m = this.s.mem[f.id]; if (!m?.length) return 'Mình chưa có chuyện gì để kể.'; const big = m.find(q => q.k !== 'with' && this.town.n - q.t < 3 * TICKS), q = big && this.rand() < .6 ? big : m[Math.floor(this.rand() * Math.min(4, m.length))], t = this.ago(q.t), w = this.name(q.w), T = t[0].toUpperCase() + t.slice(1);
    return { with: `${T} mình ${did(q.a ?? 0, q.how)} cùng ${w}.`, fight: `${T} mình với ${w} cãi nhau, nghĩ lại vẫn buồn.`, peace: `${T} mình với ${w} làm lành rồi, nhẹ cả người.`, friend: `${T} mình với ${w} thành bạn thân đấy.`, you: `Mình vẫn nhớ ${t} bạn đã giúp mình.` }[q.k];
  }
  /** Gia đình, bạn thân, người đang giận. */
  circle(f) {
    const kin = [...this.kin[f.i]].map(([j, n]) => `${n} là ${this.town.folk[j].name}`), F = this.town.folk, pal = F.filter(g => g !== f && !this.kin[f.i].has(g.i) && this.town.rel[f.i][g.i] > .3).sort((a, b) => this.town.rel[f.i][b.i] - this.town.rel[f.i][a.i]).slice(0, 2).map(g => g.name), mad = F.filter(g => g !== f && this.mad(f.i, g.i)).map(g => g.name);
    return `${kin.length ? `Nhà mình có ${kin.join(', ')}. ` : 'Mình sống một mình ở đây. '}${pal.length ? `Mình thân với ${pal.join(' và ')}.` : 'Ngoài ra mình chưa thân với ai.'}${mad.length ? ` Mình đang giận ${mad.join(', ')}.` : ''}`;
  }
  you(f) { return this.s.you[f.id] ??= { met: 0, love: 0, last: -1e9, ask: -1e9 }; }
  /** Câu chào, nhớ những lần gặp trước. */
  greet(f) { const y = this.you(f), was = y.last, far = this.town.n - was; if (far > 20) y.met++; y.last = this.town.n; if (y.met <= 1) return `Chào bạn, mình là ${f.name}, ${f.role}.`; { const h = this.heard(f); if (h && h.w !== f.id) return h.k === 'good' ? `A, bạn là người đã ${h.what} ${this.name(h.w)} phải không? Mình nghe kể rồi.` : `Mình nghe nói bạn hay xô người khác... Bạn đi đứng nhẹ nhàng nhé.`; } if (y.helped) return `A, bạn đây rồi! Cảm ơn bạn lần trước đã giúp mình.`; return far > TICKS ? `Lâu rồi không gặp! Lần thứ ${y.met} mình gặp nhau rồi đấy.` : 'Lại gặp bạn rồi!'; }
  /** Việc người này đang cần nhờ, sinh từ hoàn cảnh thật: giận ai, cô đơn, hay nhớ người thân. */
  ask(f) {
    if (this.s.quest || this.town.n - this.you(f).ask < 40) return null; const F = this.town.folk.filter(g => g !== f), rel = g => this.town.rel[f.i][g.i], mad = F.find(g => this.mad(f.i, g.i)); if (mad) return { k: 'sorry', from: f.id, to: mad.id, pay: 30, text: `Mình lỡ cãi nhau với ${mad.name}. Bạn chuyển giúp mình lời xin lỗi được không?` };
    if (!F.some(g => rel(g) > .3)) { const g = F.reduce((a, b) => (dist2(f.pers, a.pers) < dist2(f.pers, b.pers) ? a : b)); return { k: 'meet', from: f.id, to: g.id, pay: 25, text: `Mình chưa có bạn. Nghe nói ${g.name} hợp tính mình, bạn giới thiệu giúp nhé?` }; }
    const near = F.filter(g => rel(g) > .3).sort((a, b) => Math.hypot(b.x - f.x, b.z - f.z) - Math.hypot(a.x - f.x, a.z - f.z))[0], what = f.habit === 'fish' ? 'con cá tươi' : f.habit === 'garden' ? 'bó hoa' : f.habit === 'read' ? 'quyển sách' : 'hộp cơm'; return { k: 'send', from: f.id, to: near.id, pay: 15, what, text: `Bạn mang giúp mình ${what} này cho ${near.name} nhé?` };
  }
  accept(q) { this.s.quest = q; this.you(this.by.get(q.from)).ask = this.town.n; this.save(); }
  drop() { this.s.quest = null; this.save(); }
  /** Đang nói chuyện với đúng người cần tìm thì xong việc: quan hệ của hai người thay đổi thật. */
  deliver(g) {
    const q = this.s.quest; if (!q || q.to !== g.id) return null; const f = this.by.get(q.from); this.s.quest = null; this.s.coins += q.pay; this.s.helped++; this.you(g).love++; if (f) { const y = this.you(f), k = pair(f.id, g.id); y.love++; y.helped = 1; this.remember(f, 'you'); this.rumor(g, 'good', f.id, 'giúp'); if (q.k === 'sorry' && this.s.grudge[k]) this._peace(k, true); else this._rel(f.i, g.i, this.town.rel[f.i][g.i] + (q.k === 'meet' ? .35 : .12)); if (q.k === 'meet') { this.plan.set(g.i, { w: f.i, until: this.town.n + 20 }); this.news(`Bạn giới thiệu ${f.name} với ${g.name}.`); } } this.save();
    const n = this.name(q.from); return { pay: q.pay, text: { sorry: `${n} nhờ bạn xin lỗi à? Thôi, mình cũng hết giận rồi.`, meet: `${n} muốn làm quen với mình à? Hay quá, để mình qua chơi.`, send: `${(q.what ?? '').replace(/^./, c => c.toUpperCase())} của ${n} à? Mình vui quá, cảm ơn bạn!` }[q.k] };
  }
  gift(f) { if (this.s.coins < 10) return 'Bạn chưa đủ xu. Giúp mọi người một việc là có thôi.'; this.s.coins -= 10; this.you(f).love++; f.need[1] = Math.max(0, f.need[1] - .4); f.mood = Math.min(1, f.mood + .4); this.remember(f, 'you'); this.rumor(f, 'good', f.id, 'tặng bánh cho'); this.save(); return 'Bánh ngon quá, cảm ơn bạn nhé!'; }
  /** Nhịp sống của làng trong vài con số. */
  sum() { return { day: this.day, week: this.weekday, off: isOff(this.day - 1), mad: Object.values(this.s.grudge).filter(t => t > this.town.n).length, coins: this.s.coins, helped: this.s.helped }; }
}
export const localStore = { get: () => localStorage.getItem(KEY), set: v => localStorage.setItem(KEY, v) };

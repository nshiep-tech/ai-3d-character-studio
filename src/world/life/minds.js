// Đời sống bên trong của cộng đồng: nhu cầu, tính cách, trí nhớ, quan hệ, mục tiêu. Bản JavaScript của ai_lab/sim.py, không đụng tới hình ảnh.
// Mỗi quãng BLOCK giây bắt đầu lại từ một hạt giống tính theo giờ thực, nên máy nào mở trang cũng thấy cùng một cộng đồng.
import { isOff } from './calendar.js';
export const NEEDS = ['energy', 'hunger', 'social', 'fun', 'curiosity', 'duty'], NEED_NAMES = ['Mệt', 'Đói', 'Muốn gặp bạn', 'Buồn chán', 'Tò mò', 'Việc phải làm'];
export const TRAITS = ['sociable', 'active', 'curious', 'diligent', 'calm'], TRAIT_NAMES = [['kín đáo', 'cởi mở'], ['thong thả', 'năng động'], ['thích quen thuộc', 'tò mò'], ['tùy hứng', 'chăm chỉ'], ['sôi nổi', 'điềm tĩnh']];
/** [mã, tên việc, mức giảm từng nhu cầu, độ hợp tính cách, ngoài trời, giờ mở, giờ đóng]: giống hệt ACTS trong sim.py. */
export const ACTS = [
  ['rest', 'nghỉ ngơi', [.16, 0, 0, .02, 0, 0], [-.3, -.6, -.2, -.3, .8], 0, 0, 24], ['eat', 'ăn uống', [.03, .30, .02, .02, 0, 0], [.2, 0, 0, 0, .1], 0, 7, 22],
  ['study', 'học bài', [-.02, 0, 0, 0, .03, .14], [-.3, -.3, .3, .9, .2], 0, 7, 19], ['work', 'làm việc', [-.03, 0, .01, 0, 0, .16], [0, .3, -.3, .9, -.1], 1, 7, 20],
  ['shop', 'mua sắm', [-.01, .02, .02, .11, .05, 0], [.5, .1, .3, -.2, -.3], 0, 9, 21], ['chat', 'trò chuyện', [0, 0, .20, .06, .01, 0], [1, 0, .1, -.3, -.4], 1, 7, 22],
  ['stroll', 'đi dạo', [-.01, 0, .01, .06, .06, 0], [0, .4, .2, -.1, .5], 1, 5, 22], ['exercise', 'tập thể dục', [-.04, -.01, .01, .13, 0, .01], [.1, 1, 0, .1, -.5], 1, 5, 21],
  ['read', 'đọc sách', [.03, 0, -.01, .07, .07, .02], [-.7, -.6, .4, .3, .9], 0, 7, 23], ['view', 'ngắm cảnh', [.03, 0, 0, .05, .11, 0], [-.2, -.1, .8, -.2, .6], 1, 5, 22],
  ['fish', 'câu cá', [.01, .05, -.01, .08, 0, .02], [-.5, 0, -.1, .3, .9], 1, 5, 19], ['garden', 'chăm hoa', [-.02, 0, 0, .05, .03, .09], [-.2, .3, .1, .6, .5], 1, 6, 18]];
export const ACT = Object.fromEntries(ACTS.map((a, i) => [a[0], i])), TICK = 12, BLOCK = 1800, TICKS = 144;
const A = ACTS.length, NN = 6, NT = 5, TALKY = [.7, 1, .5, .4, .8, 0, .6, .6, .1, .8, .3, .5], RATE = [.012, .014, .012, .016, .012, .012], PACE = 1.3 * TICK, FAR = 60 / PACE / 100, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
export const mulberry = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

/** Tuổi tác đổi nhịp của từng nhu cầu (mệt, đói, gặp bạn, chán, tò mò, việc phải làm) và việc không hợp tuổi. Giới tính không đổi hành vi. */
/** Ngày nghỉ thì bớt làm, bớt học, thích đi chơi hơn; ngày thường thì ngược lại một chút. */
const LEAN = { off: { work: -.7, study: -.6, stroll: .2, eat: .2, chat: .25, view: .2, shop: .2, exercise: .1 }, work: { work: .15, study: .15 } };
export const VITAL = { child: [.85, 1.25, 1.15, 1.35, 1.3, .7], teen: [.8, 1.2, 1.15, 1.2, 1.1, 1], adult: [1, 1, 1, 1, 1, 1.1], middle: [1.1, .95, .95, .85, .9, 1.25], elder: [1.35, .8, 1.05, .75, .8, .7] };
const BAR = { child: ['work', 'fish'], elder: ['study'] }, MILD = { child: 1, elder: 1 }; // trẻ nhỏ và người già không tự leo núi

export class Community {
  /** folk: hồ sơ [{ name, pers, home: [x, z], range }]; spots: [{ act, x, z, cap }]; hour(): giờ trong ngày của thế giới. */
  constructor(brain, folk, spots, hour) { this.brain = brain; this.spots = spots; this.hourOf = hour; this.folk = folk.map((f, i) => ({ ...f, i })); this.ax = spots.map(s => ACT[s.act]); this.reach = folk.map(f => spots.map((s, k) => k).filter(k => !spots[k].duty && !(spots[k].steep && MILD[f.age]) && !(BAR[f.age] ?? []).includes(spots[k].act) && Math.hypot(spots[k].x - f.home[0], spots[k].z - f.home[1]) < (f.range ?? 80)));
    this.folk.forEach((f, i) => { if (f.habit !== 'swim') return; const l = this.reach[i], sea = l.filter(k => spots[k].how === 'Swim'); if (sea.length) this.reach[i] = l.filter(k => spots[k].act !== 'exercise' || spots[k].how === 'Swim'); }); // người thích tắm biển thì vận động là ra biển
    this.block = -1; }
  /** Chỗ theo vai lúc này, -1 là đang rảnh. duty: [[từ giờ, tới giờ, chỗ]...]. */
  post(f, hour) { const day = this.off ? 'off' : 'work'; for (const [a, b, k, d] of f.duty ?? []) if (hour >= a && hour < b && (!d || d === day)) return k; return -1; }
  /** Ngày thứ mấy của làng (từ 0). Chơi chung thì mỗi lượt nửa giờ là một ngày, máy nào cũng tính ra như nhau. */
  get date() { return this.story ? this.story.day - 1 : this.block; }
  /** Mốc bắt đầu (giây) do chủ phòng định; 0 là theo đồng hồ chung. */
  since = 0;
  get off() { return isOff(this.date); }
  begin(block) { this.job = null;
    this.at = null;     this.block = block; this.n = 0; const r = this.r = mulberry(block * 7919 + 17), N = this.folk.length;
    this.rel = Array.from({ length: N }, () => new Float32Array(N)); for (let i = 0; i < N; i++) for (let j = 0; j < i; j++) if (r() < .3) this.rel[i][j] = this.rel[j][i] = r() * .5;
    for (const f of this.folk) { f.taste = Array.from({ length: A }, () => clamp((r() + r() + r() - 1.5) * 2, -2, 2) * .5); { const h = ACT[f.habit === 'swim' ? 'exercise' : f.habit]; if (h !== undefined) f.taste[h] = 1; } f.like = ACTS.map((a, k) => dot(f.pers, a[3]) * .5 + f.taste[k]); f.vit = VITAL[f.age ?? 'adult']; f.need = NEEDS.map(() => r() * .7); f.h = new Float32Array(this.brain.H); f.fam = new Float32Array(this.spots.length); f.trace = new Float32Array(A); f.cur = this.reach[f.i][Math.floor(r() * this.reach[f.i].length)]; { const k = this.post(f, this.hourOf()); if (k >= 0) f.cur = k; } f.slot = 0; f.cool = 0; const s = this.spots[f.cur]; f.x = s.x; f.z = s.z; f.there = 1; f.el = 0; f.mood = 0; f.log = []; f.met = 0; this._wish(f); }
    this._slots();
  }
  _wish(f) { const p = f.pers, w = ACTS.map((a, k) => Math.exp(dot(p, a[3]) * .9 + f.taste[k] * 1.2 + (k === ACT[f.habit === 'swim' ? 'exercise' : f.habit] ? 1.2 : 0))); let u = this.r() * w.reduce((a, b) => a + b); f.goal = w.findIndex(v => (u -= v) <= 0); if (f.goal < 0) f.goal = 0; f.due = 30 + Math.floor(this.r() * 40); }
  /** Chạy tới thời điểm now (giây). Trả về số nhịp đã chạy; mỗi lần gọi chạy tối đa `max` nhịp để không khựng. */
  catchUp(now, max = 6, ms = 0) { const st = this.story; if (st && this.block < 0) { this.begin(st.s.seed); st.attach(this); } const S = this.since, gone = S ? Math.max(0, now - S) : now, b = st ? this.block : Math.floor(S / BLOCK) * (S ? 1 : 0) + Math.floor(gone / BLOCK); if (b !== this.block) this.begin(b); const want = st ? st.want(now) : Math.floor(gone % BLOCK / TICK); let k = 0; if (ms && this.n < want) k = this.sip(ms) ? 1 : 0; else while (this.n < want && k < max) { this.tick(); k++; } this.late = want - this.n; return k; }
  crowd(k, f) { let n = 0, pal = 0; for (const g of this.at?.[k] ?? this.folk) if (g !== f && g.cur === k) { n++; pal += this.rel[f.i][g.i]; } return [n, pal]; }
  sense(f, hour) {
    const ang = hour * Math.PI / 12, no = this.brain.abl, P = no.includes('personality') ? 0 : 1, M = no.includes('memory') ? 0 : 1, C = no.includes('social') ? 0 : 1, [here] = this.crowd(f.cur, f);
    const S = [...f.need, ...f.pers.map(v => v * P), Math.sin(ang), Math.cos(ang), 0, .4, f.there, clamp(f.el / 12, 0, 2), f.mood, clamp(f.due / 60), clamp(here / 5) * C];
    const O = this.reach[f.i].map(k => { const s = this.spots[k], a = this.ax[k], D = ACTS[a], [n, pal] = this.crowd(k, f), o = new Float32Array(A + NN + 14); o[a] = 1; for (let i = 0; i < NN; i++) o[A + i] = D[2][i] * f.need[i] * 8; const cur = k === f.cur ? 1 : 0;
      o.set([Math.hypot(f.x - s.x, f.z - s.z) * FAR, clamp(n / s.cap, 0, 2), 0, a === ACT.chat && !n && f.cool > 0 ? -1 : hour >= D[5] && hour < D[6] ? 1 : 0, f.taste[a] * P, dot(f.pers, D[3]) * .5 * P, f.fam[k] * M, f.trace[a] * M, clamp(pal, 0, 2) * C, (n > 0 ? 1 : 0) * C, cur, cur * f.there, a === f.goal && (a !== ACT.chat || n > 0) ? 1 : 0, 0], A + NN); return o; }); return [S, O];
  }
  /** Ai đang ở hoặc đang tới từng chỗ: đông người vẫn tính nhanh. */
  _index() { this.at = this.spots.map(() => []); for (const f of this.folk) this.at[f.cur].push(f); }
  tick() { this.job ??= this._tick(); while (!this.job.next().done); this.job = null; }
  /** Chạy dần: mỗi khung hình chỉ nghĩ hộ vài người trong `ms` mili giây, để 100 cư dân cũng không làm khựng hình. Trả về true khi xong một nhịp. */
  sip(ms = 2) { this.job ??= this._tick(); const end = performance.now() + ms; do { if (this.job.next().done) { this.job = null; return true; } } while (performance.now() < end); return false; }
  *_tick() {
    const hour = this.hourOf(), F = this.folk; this._index(); const go = []; for (const f of F) { go.push((() => { const [S, O] = this.sense(f, hour); f.h = this.brain.state(S, f.h); const y = this.brain.score(f.h, O); if (this.story) for (let i = 0; i < y.length; i++) y[i] += this.story.bias(f, this.reach[f.i][i], hour); { const l = LEAN[this.off ? 'off' : 'work']; for (let i = 0; i < y.length; i++) y[i] += l[ACTS[this.ax[this.reach[f.i][i]]][0]] ?? 0; } let b = 0; for (let i = 1; i < y.length; i++) if (y[i] > y[b]) b = i; const k = this.post(f, hour); return k >= 0 ? k : this.reach[f.i][b]; })()); yield; }
    F.forEach((f, i) => { if (go[i] !== f.cur) { f.el = 0; f.there = 0; f.cur = go[i]; } const s = this.spots[f.cur], d = Math.hypot(s.x - f.x, s.z - f.z), u = d > PACE ? PACE / d : 1; f.x += (s.x - f.x) * u; f.z += (s.z - f.z) * u; f.there = d <= PACE ? 1 : 0; }); this._index();
    for (const f of F) {
      const s = this.spots[f.cur], a = this.ax[f.cur], D = ACTS[a], [n] = this.crowd(f.cur, f), pals = this.at[f.cur].filter(g => g !== f && g.there && f.there), chat = a === ACT.chat, comp = Math.min(1.5, pals.reduce((q, g) => q + .4 + this.rel[f.i][g.i], 0));
      let on = f.there * (hour >= D[5] && hour < D[6] ? 1 : 0) * (n >= s.cap ? .4 : 1); if (chat && !comp) on = 0; const p = f.pers, k = [p[1], p[1] * .5, p[0], -p[4] * .6, p[2], p[3]];
      for (let i = 0; i < NN; i++) { let e = D[2][i] * on * (chat ? .5 + .5 * Math.min(1, comp) : 1); if (i === 2) e += .06 * comp * on * TALKY[a]; f.need[i] = clamp(f.need[i] + RATE[i] * (1 + .5 * k[i]) * f.vit[i] - e + (f.el > 9 && (i === 3 || i === 4) ? .02 : 0)); }
      f.el += f.there; f.cool = chat && f.there && !n && f.el >= 2 ? 12 : Math.max(0, f.cool - 1); f.on = on; f.company = pals.map(g => g.i); f.met += pals.length ? 1 : 0; f.mood = clamp(.9 * f.mood + .1 * clamp(.15 - .3 * f.need.reduce((q, v) => q + v * v, 0) + .34 * f.like[a] * on + (chat ? .2 * comp * on : 0), -1, 1), -1, 1);
      for (let i = 0; i < f.fam.length; i++) f.fam[i] *= .992; if (f.there) f.fam[f.cur] = Math.max(f.fam[f.cur], Math.min(1, f.el / 4)); for (let i = 0; i < A; i++) f.trace[i] *= .975; f.trace[a] = Math.min(1, f.trace[a] + .12 * on);
      if (f.el === 1 && f.log[0]?.[1] !== f.cur) { f.log.unshift([this.n, f.cur]); f.log.length = Math.min(6, f.log.length); } f.due--; if (a === f.goal && on > .5 && f.el >= 2) { f.won = (f.won ?? 0) + 1; this._wish(f); this.story?.invite(f); } else if (f.due <= 0) this._wish(f);
    }
    yield;
    for (const f of F) for (let j = 0; j < f.i; j++) { const g = F[j]; let r = this.rel[f.i][j] * .998; if (f.company.includes(j)) { const d = f.pers.reduce((q, v, i) => q + (v - g.pers[i]) ** 2, 0); r += (this.ax[f.cur] === ACT.chat ? .045 * (1.6 * Math.exp(-d * .45) + .15) : .004 * TALKY[this.ax[f.cur]] * (1.6 * Math.exp(-d * .45) + .15)) + (r < .25 ? .003 : 0); } this.rel[f.i][j] = this.rel[j][f.i] = Math.min(1, r); } // gặp mặt thành quen, trò chuyện thành bạn, xa nhau thì nhạt
    this.n++; this._slots(); this.story?.after();
  }
  /** Mỗi người ở một chỗ có một vị trí riêng, ai tới trước giữ chỗ trước. */
  _slots() { const used = new Map(); for (const f of this.folk) if (f.at === f.cur) used.set(`${f.cur}:${f.slot}`, f); for (const f of this.folk) if (f.at !== f.cur) { let k = 0; while (used.has(`${f.cur}:${k}`)) k++; f.slot = k; f.at = f.cur; used.set(`${f.cur}:${k}`, f); } }
  /** Bức tranh chung: số cặp bạn, nhóm bạn lớn nhất, người chưa có bạn, việc đông người nhất. */
  survey(min = .3) {
    const N = this.folk.length, lab = [...Array(N).keys()]; let pairs = 0; for (let k = 0; k < N; k++) for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if (this.rel[i][j] > min) lab[i] = Math.min(lab[i], lab[j]); for (let i = 0; i < N; i++) for (let j = 0; j < i; j++) if (this.rel[i][j] > min) pairs++;
    const size = {}; for (const l of lab) size[l] = (size[l] ?? 0) + 1; const doing = {}; for (const f of this.folk) { const a = this.ax[f.cur]; doing[a] = (doing[a] ?? 0) + 1; } return { pairs, group: Math.max(...Object.values(size)), alone: this.folk.filter(f => !this.rel[f.i].some(v => v > min)).length, doing: Object.entries(doing).map(([a, n]) => [ACTS[a][1], n]).sort((a, b) => b[1] - a[1]), mood: this.folk.reduce((q, f) => q + f.mood, 0) / N };
  }
}

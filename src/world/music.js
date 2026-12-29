// Nhạc chỉ vang ở hai nơi: ven biển và đường lên đèo; chỗ khác để tiếng gió, nước, chim. Hai bản viết riêng cho thế giới này, máy tự chơi từng nốt nên không tải tệp nào.
// Người dùng có thể thay bằng bài của mình; tệp chỉ nằm trong trình duyệt của họ (IndexedDB), không gửi đi đâu.
const hz = m => 440 * 2 ** ((m - 69) / 12), KEY = 'the-gioi:nhac-ven-bien', VOL = { low: .45, mid: 1, high: 1.7 };
/** Bản nào vang ở chỗ này: từ chân dốc lên tới đài ngắm cảnh là bản đèo, dải ven biển từ mũi đất tới bến cá là bản biển, còn lại không có nhạc (null). */
export function placeOf(x, z, y) { if (x > 101 && z > 16 && y > -3.4 && (z < 62 || x > 118)) return 'deo'; return z > 57 && x < 112 ? 'bien' : null; }
export const SLOTS = { bien: ['Sóng vỗ hiên nhà', 'ven biển'], deo: ['Gió trên đèo', 'đường lên đèo'] };

/* Mỗi bản: nhịp mỗi phút, hợp âm từng ô nhịp (nốt MIDI, nốt đầu là bè trầm), giai điệu từng ô [phách, nốt, độ dài tính theo phách]. */
export const PIECES = {
  // Mi thứ, chậm và rộng: tiếng ngân như người hát thầm, dàn dây dâng dần theo con dốc
  deo: { bpm: 76, beats: 4, chords: [[40, 59, 64, 67], [36, 60, 64, 67], [43, 59, 62, 67], [38, 57, 62, 66], [40, 59, 64, 71], [33, 57, 60, 64], [36, 60, 64, 71], [47, 59, 63, 66], [36, 60, 64, 67], [38, 57, 62, 69], [43, 62, 67, 71], [40, 59, 64, 67], [33, 57, 60, 67], [36, 60, 64, 67], [38, 57, 62, 66], [40, 59, 64, 67]],
    tune: [[[0, 71, 2.5], [3, 74, 1]], [[0, 76, 3], [3, 74, .5], [3.5, 72, .5]], [[0, 74, 2], [2.5, 67, 1.5]], [[0, 69, 3.6]], [[0, 71, 1.5], [1.5, 76, 1], [2.5, 79, 1.5]], [[0, 76, 2], [2, 72, 2]], [[0, 71, 1.5], [1.5, 67, 2.5]], [[0, 66, 2], [2, 71, 2]], [[0, 79, 2.5], [2.5, 76, 1.5]], [[0, 78, 1], [1, 74, 3]], [[0, 79, 1], [1, 83, 2], [3, 81, 1]], [[0, 79, 3.6]], [[0, 72, 1.5], [1.5, 76, 2.5]], [[0, 74, 1], [1, 72, 1], [2, 67, 2]], [[0, 69, 2], [2, 66, 2]], [[0, 64, 3.8]]] },
};

/* Các bản dưới đây viết gọn: hợp âm theo tên, giai điệu theo chuỗi "nốt:độ dài", dấu - là nghỉ. */
const N = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, midi = t => { const m = /^([A-G])([#b]?)(\d)$/.exec(t); return 12 * (+m[3] + 1) + N[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); };
const KIND = { '': [0, 4, 7], m: [0, 3, 7], 7: [4, 7, 10], maj7: [4, 7, 11], m7: [3, 7, 10], sus: [0, 5, 7], add9: [4, 7, 14], 6: [4, 7, 9] };
function chord(t) { const [, r, k] = /^([A-G][#b]?)(.*)$/.exec(t), root = midi(r + '2'), v = KIND[k].map(i => { let n = root + 12 + i; while (n < 55) n += 12; while (n > 69) n -= 12; return n; }).sort((a, b) => a - b); return [root, ...v]; }
const song = (bpm, beats, chords, tune, o) => ({ bpm, beats, chords: chords.trim().split(/\s+/).map(chord), tune: tune.trim().split('|').map(b => { let t = 0; const out = []; for (const w of b.trim().split(/\s+/)) { if (!w) continue; const [n, d] = w.split(':'); if (n !== '-') out.push([t, midi(n), +d]); t += +d; } return out; }), ...o });
Object.assign(PIECES, {
  // Biển: nhịp ba đung đưa như sóng, đàn ghi ta rải và tiếng sáo
  bien: song(92, 3, 'G D Em C G Bm C D Em Bm C G Am7 D7 G G', 'D5:1.5 B4:.5 D5:1 | F#5:2 E5:1 | G5:1.5 F#5:.5 E5:1 | E5:2 -:1 | D5:1 G5:1 B5:1 | A5:2 F#5:1 | E5:1 G5:1 E5:1 | D5:3 | G5:1.5 A5:.5 B5:1 | D6:2 B5:1 | C6:1 B5:1 G5:1 | B5:2.6 -:.4 | A5:1 C6:1 E5:1 | F#5:1.5 E5:.5 F#5:1 | G5:3 | -:3', { lead: 'flute', comp: 'guitar' }),
});
const PNO1 = [[1, .7], [2, .24], [3, .1], [4.02, .05]];
/** Tiếng của bè giai điệu: [bội âm, cách phát, độ to, độ dài so với nốt, dịch nốt]. */
const LEAD = {
  flute: { parts: [[1, .85], [2, .14], [3, .04]], attack: .09, vib: 14, vol: .085 }, reed: { parts: [[1, .4, -6], [1, .4, 6], [2, .1]], type: 'sawtooth', attack: .06, cut: 1500, vol: .05 }, glock: { parts: [[1, .7], [2.76, .22], [5.4, .08]], vol: .1, len: 1.1 }, clarinet: { parts: [[1, .7], [3, .2], [5, .07]], attack: .05, vib: 6, vol: .075 }, bamboo: { parts: [[1, .9], [2, .07], [3.01, .03]], attack: .16, vib: 26, vol: .09 }, soft: { parts: [[1, .8], [2, .1]], attack: .08, vib: 9, vol: .08 }, kalimba: { parts: [[1, .8], [2.9, .12], [5.2, .05]], vol: .13, len: 1.5 }, ocarina: { parts: [[1, .95], [2, .04]], attack: .06, vib: 16, vol: .09 }, felt: { parts: PNO1, vol: .13, len: 1.5 },
};

export class Music {
  constructor(sound) { this.sound = sound; this.own = {}; this.now = null; this.g = {}; try { this.on = localStorage.getItem(KEY) !== '0'; } catch { this.on = true; } try { this.vol = localStorage.getItem(KEY + '-to') ?? 'mid'; } catch { /* chế độ riêng tư */ } if (!(this.vol in VOL)) this.vol = 'mid'; void this._load(); }
  /** Nhạc to nhỏ riêng, không phụ thuộc tiếng môi trường. */
  setVol(v) { this.vol = v in VOL ? v : 'mid'; try { localStorage.setItem(KEY + '-to', this.vol); } catch { /* chế độ riêng tư */ } }
  toggle() { this.on = !this.on; try { localStorage.setItem(KEY, this.on ? '1' : '0'); } catch { /* chế độ riêng tư */ } return this.on; }
  // ---- kho bài riêng
  _db() { return new Promise((ok, no) => { if (!globalThis.indexedDB) return no(new Error('không có IndexedDB')); const r = indexedDB.open('the-gioi-nhac', 1); r.onupgradeneeded = () => r.result.createObjectStore('bai'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); }
  async _tx(mode, fn) { const db = await this._db(); try { return await new Promise((ok, no) => { const t = db.transaction('bai', mode), q = fn(t.objectStore('bai')); t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => no(t.error); }); } finally { db.close(); } }
  async _load() { for (const k of Object.keys(SLOTS)) { try { const f = await this._tx('readonly', s => s.get(k)); if (f) this.own[k] = f; } catch { /* chưa có hoặc bị chặn */ } } this.changed?.(); }
  /** Đặt bài riêng cho một nơi; f là null thì trở về bản viết sẵn. Trả về câu báo cho người dùng. */
  async use(k, f) {
    if (!SLOTS[k]) return ''; if (f && !/^audio\//.test(f.type) && !/\.(mp3|m4a|aac|ogg|wav|flac)$/i.test(f.name)) return 'Tệp này không phải tệp nhạc.'; if (f && f.size > 40e6) return 'Tệp lớn quá 40 MB, bạn chọn tệp nhỏ hơn nhé.'; this._stop(k); if (f) this.own[k] = f; else delete this.own[k]; let kept = true; try { await this._tx('readwrite', s => (f ? s.put(f, k) : s.delete(k))); } catch { kept = false; } this.changed?.(); return !f ? 'Đã trở về bản viết sẵn.' : kept ? 'Đã nhận bài của bạn, lưu trong trình duyệt này.' : 'Dùng được bài này cho lần mở hiện tại; trình duyệt không cho lưu.';
  }
  /** iPhone chỉ cho tệp nhạc phát sau một cái chạm: gọi trong lúc chạm để mở khóa sẵn, tới nơi là vang. */
  prime() { if (!this.on || !this.sound.ac) return; for (const k of Object.keys(this.own)) { const g = this._bus(k); if (!g.el || g.ready || g.asking) continue; g.asking = true; g.el.play().then(() => { g.ready = true; if (!g.want) g.el.pause(); }).catch(() => {}).finally(() => { g.asking = false; }); } }
  _stop(k) { const g = this.g[k]; if (!g) return; g.el?.pause(); if (g.src) URL.revokeObjectURL(g.src); g.gain.disconnect(); delete this.g[k]; }
  /** Đường tiếng của một nơi: âm lượng riêng, có vang. */
  _bus(k) {
    if (this.g[k]) return this.g[k]; const a = this.sound.ac, gain = a.createGain(), g = this.g[k] = { gain, bar: 0, at: 0, pass: 0 }; gain.gain.value = 0; gain.connect(this.sound.tap);
    if (this.own[k]) { const el = g.el = new Audio(g.src = URL.createObjectURL(this.own[k])); el.loop = true; el.setAttribute('playsinline', ''); a.createMediaElementSource(el).connect(gain); return g; }
    const wet = a.createGain(); wet.gain.value = .42; if (!this.room) { const n = Math.floor(a.sampleRate * 2.6), b = a.createBuffer(2, n, a.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let l = 0; for (let i = 0; i < n; i++) { l += ((Math.random() * 2 - 1) - l) * .45; d[i] = l * (1 - i / n) ** 2.6; } } this.room = b; } const v = a.createConvolver(); v.buffer = this.room; v.connect(wet).connect(gain); g.dry = a.createGain(); g.dry.gain.value = { deo: 2.3, bien: 2 }[k]; g.dry.connect(gain); g.dry.connect(v); return g;
  }
  /** Một nốt có nhiều bội âm. parts: [bội số, độ to, độ dài]. */
  _tone(g, m, t, len, vol, { parts, attack = .006, type = 'sine', vib = 0, cut = 0 }) {
    const a = this.sound.ac, e = a.createGain(), end = t + len; e.connect(g.dry); let into = e; if (cut) { into = a.createBiquadFilter(); into.type = 'lowpass'; into.frequency.value = cut; into.connect(e); } e.gain.setValueAtTime(.0001, t); e.gain.linearRampToValueAtTime(vol, t + attack); e.gain.exponentialRampToValueAtTime(vol * (vib || cut ? .7 : .18) + .0001, t + Math.max(attack + .05, len * .6)); e.gain.exponentialRampToValueAtTime(.0001, end + .5);
    parts.forEach(([k, v, det = 0], i) => { const o = a.createOscillator(), h = a.createGain(); o.type = type; o.frequency.value = hz(m) * k; o.detune.value = det; h.gain.value = v; if (vib) { const l = a.createOscillator(), d = a.createGain(); l.frequency.value = 5.1; d.gain.setValueAtTime(0, t); d.gain.linearRampToValueAtTime(vib, t + Math.min(.7, len * .6)); l.connect(d).connect(o.detune); l.start(t); l.stop(end + .6); } o.connect(h).connect(into); o.start(t); o.stop(end + .6); if (!i) o.onended = () => { e.disconnect(); into.disconnect(); }; });
  }
  _bar(k, g, t) {
    const P = PIECES[k], n = P.chords.length, i = g.bar % n, turn = Math.floor(g.bar / n), q = 60 / P.bpm, C = P.chords[i], T = P.tune[i], lift = Math.min(1, .45 + g.bar / 16 * .35), PNO = { parts: [[1, .7], [2, .24], [3, .1], [4.02, .05]], type: 'sine' };
    if (P.comp) { this._folk(g, P, C, T, t, q, i, turn, lift, PNO); return; }
    { // đèo: dây nền dâng, đàn hạc rải, tiếng ngân thay giọng người
      for (const m of [C[0] + 12, ...C.slice(1)]) this._tone(g, m, t, q * 4.1, .02 * lift, { parts: [[1, .5, -7], [1, .5, 7]], type: 'sawtooth', attack: q * 1.4, cut: 700 + 900 * lift }); this._tone(g, C[0], t, q * 3.8, .1 * lift, { parts: [[1, .8], [2, .2]], attack: .05 }); [1, 2, 3, 2, 3, 1, 2, 3].forEach((c, j) => this._tone(g, C[c] + (j > 3 ? 12 : 0), t + j * q * .5, q * 1.4, .034, PNO));
      if (turn || i > 1) for (const [b, m, l] of T) { this._tone(g, m, t + b * q, l * q * .96, .075, { parts: [[1, .8], [2, .16], [3, .07]], type: 'sine', attack: .16, vib: 16 }); if (turn % 2) this._tone(g, m - 12, t + b * q, l * q * .96, .03, { parts: [[1, .6, -6], [1, .6, 6]], type: 'sawtooth', attack: .3, cut: 1300 }); }
    }
  }
  /** Bản biển: ghi ta rải làm nền, sáo giữ giai điệu. */
  _folk(g, P, C, T, t, q, i, turn, lift, PNO) {
    const B = P.beats, on = (m, b, l, v, o) => this._tone(g, m, t + b * q + Math.random() * .01, l * q, v, o), pluck = { parts: [[1, .6], [2, .3], [3, .16], [4, .07]] }, warm = (m, v, cut = 800) => this._tone(g, m, t, q * B * 1.05, v * lift, { parts: [[1, .5, -6], [1, .5, 6]], type: 'sawtooth', attack: q * 1.3, cut });
    on(C[0] + 12, 0, B * .8, .1, pluck); [1, 2, 3, 2, 3].forEach((c, j) => on(C[c], (j + 1) * .5, 1.3, .04 + (j === 1 ? .012 : 0), pluck));
    if (turn % 2) for (const m of C.slice(1)) warm(m, .009); if (!turn && i < 2) return; const L = LEAD[P.lead], rest = turn % 3 === 2 && i < 8; if (rest) return; // lượt thứ ba để bè đệm một mình tám ô cho tai nghỉ
    for (const [b, m, l] of T) { this._tone(g, m, t + b * q + Math.random() * .012, (L.len ? Math.max(l, L.len) : l * .94) * q, L.vol, L); if (turn % 2 && l >= 2 && L.len) this._tone(g, m + 12, t + (b + 1) * q, q, L.vol * .3, L); }
  }
  /** Gọi mỗi khung hình; tới nơi thì nhạc dâng lên, rời đi thì nhỏ dần rồi nghỉ. */
  update(dt, x, z, y) {
    const a = this.sound.ac, here = this.on && this.sound.on ? placeOf(x, z, y) : null; if (here !== this.next) { this.next = here; this.held = 0; } else this.held = (this.held ?? 0) + dt; if (!this.now || !here && this.held > 1.2 || this.held > 2.5) this.now = here; const k = this.now; // đi sát ranh giới hai khu thì nhạc không nhảy qua nhảy lại
    if (!a || a.state !== 'running') return; const t = a.currentTime;
    for (const s of Object.keys(SLOTS)) { if (s !== k && !this.g[s]) continue; const g = this._bus(s), want = s === k ? { off: 0, low: .32, mid: .75, high: 1.2 }[this.sound.level] * VOL[this.vol] : 0; if (g.want !== want) { g.want = want; g.gain.gain.setTargetAtTime(want * (g.el ? .7 : 1), t, want ? 1.4 : 1.1); g.quiet = 0; } if (!want) { g.quiet += dt; if (g.quiet > 6) { if (g.el && !g.el.paused) g.el.pause(); g.at = 0; } }
      if (g.el) { if (want && g.el.paused && !((g.try = (g.try ?? 0) - dt) > 0)) { g.try = 2; g.el.play().catch(() => {}); } continue; } if (g.quiet > 6) continue; if (g.at < t) { g.at = t + .15; if (g.bar % 8) g.bar -= g.bar % 8; } while (g.at < t + .5) { this._bar(s, g, g.at); g.at += PIECES[s].beats * 60 / PIECES[s].bpm; g.bar++; } }
  }
}

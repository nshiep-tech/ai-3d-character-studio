// Nhạc theo nơi: hai bản viết riêng cho thế giới này, máy tự chơi từng nốt nên không tải tệp nào.
// Người dùng có thể thay bằng bài của mình; tệp chỉ nằm trong trình duyệt của họ (IndexedDB), không gửi đi đâu.
import { ZONES } from './layout.js';
const F = ZONES.find(z => z.id === 'flower'), hz = m => 440 * 2 ** ((m - 69) / 12), KEY = 'the-gioi:nhac';
/** Bản nào vang ở chỗ này: 'deo' khi lên đèo và đài ngắm, 'hoa' trong vườn hoa. */
export function placeOf(x, z, y) { if (x > 107 && z > 16 && y > -1.2) return 'deo'; if (x > F.x[0] - 2 && x < F.x[1] + 2 && z > 3 && z < F.z[1] + 1) return 'hoa'; return null; }
export const SLOTS = { deo: ['Gió trên đèo', 'đường lên đèo và đài ngắm cảnh'], hoa: ['Cánh hoa rơi', 'vườn hoa anh đào'] };

/* Mỗi bản: nhịp mỗi phút, hợp âm từng ô nhịp (nốt MIDI, nốt đầu là bè trầm), giai điệu từng ô [phách, nốt, độ dài tính theo phách]. */
export const PIECES = {
  // Mi thứ, chậm và rộng: tiếng ngân như người hát thầm, dàn dây dâng dần theo con dốc
  deo: { bpm: 76, beats: 4, chords: [[40, 59, 64, 67], [36, 60, 64, 67], [43, 59, 62, 67], [38, 57, 62, 66], [40, 59, 64, 71], [33, 57, 60, 64], [36, 60, 64, 71], [47, 59, 63, 66], [36, 60, 64, 67], [38, 57, 62, 69], [43, 62, 67, 71], [40, 59, 64, 67], [33, 57, 60, 67], [36, 60, 64, 67], [38, 57, 62, 66], [40, 59, 64, 67]],
    tune: [[[0, 71, 2.5], [3, 74, 1]], [[0, 76, 3], [3, 74, .5], [3.5, 72, .5]], [[0, 74, 2], [2.5, 67, 1.5]], [[0, 69, 3.6]], [[0, 71, 1.5], [1.5, 76, 1], [2.5, 79, 1.5]], [[0, 76, 2], [2, 72, 2]], [[0, 71, 1.5], [1.5, 67, 2.5]], [[0, 66, 2], [2, 71, 2]], [[0, 79, 2.5], [2.5, 76, 1.5]], [[0, 78, 1], [1, 74, 3]], [[0, 79, 1], [1, 83, 2], [3, 81, 1]], [[0, 79, 3.6]], [[0, 72, 1.5], [1.5, 76, 2.5]], [[0, 74, 1], [1, 72, 1], [2, 67, 2]], [[0, 69, 2], [2, 66, 2]], [[0, 64, 3.8]]] },
  // Rê trưởng, dương cầm thong thả: nốt rơi từng cánh, có khoảng lặng
  hoa: { bpm: 66, beats: 4, chords: [[43, 59, 62, 66], [45, 57, 61, 64], [42, 57, 61, 66], [47, 59, 62, 66], [40, 59, 62, 67], [45, 57, 62, 64], [38, 57, 62, 66], [38, 57, 60, 66], [43, 59, 62, 69], [45, 61, 64, 69], [46, 58, 61, 66], [47, 59, 62, 66], [40, 59, 62, 67], [42, 57, 61, 64], [43, 59, 62, 66], [38, 57, 62, 66]],
    tune: [[[.5, 78, .5], [1, 81, 1], [2.5, 74, 1.5]], [[0, 76, 1.5], [2, 73, 2]], [[.5, 73, .5], [1, 69, 1], [2, 78, 2]], [[0, 74, 3]], [[.5, 71, .5], [1, 74, 1], [2, 79, 1], [3, 78, 1]], [[0, 76, 2], [2.5, 69, 1.5]], [[0, 78, 1], [1.5, 74, 2.5]], [], [[0, 83, 1.5], [1.5, 81, .5], [2, 78, 2]], [[0, 76, 1], [1, 81, 3]], [[0, 82, 1], [1, 78, 1], [2, 73, 2]], [[0, 74, 1.5], [2, 78, 2]], [[.5, 79, .5], [1, 78, 1], [2, 74, 2]], [[0, 73, 1], [1, 69, 3]], [[0, 71, 1], [1, 74, 1], [2, 76, 2]], [[0, 74, 3.6]]] },
};

export class Music {
  constructor(sound) { this.sound = sound; this.own = {}; this.now = null; this.g = {}; try { this.on = localStorage.getItem(KEY) !== '0'; } catch { this.on = true; } void this._load(); }
  toggle() { this.on = !this.on; try { localStorage.setItem(KEY, this.on ? '1' : '0'); } catch { /* chế độ riêng tư */ } return this.on; }
  // ---- kho bài riêng
  _db() { return new Promise((ok, no) => { if (!globalThis.indexedDB) return no(new Error('không có IndexedDB')); const r = indexedDB.open('the-gioi-nhac', 1); r.onupgradeneeded = () => r.result.createObjectStore('bai'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); }
  async _tx(mode, fn) { const db = await this._db(); try { return await new Promise((ok, no) => { const t = db.transaction('bai', mode), q = fn(t.objectStore('bai')); t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => no(t.error); }); } finally { db.close(); } }
  async _load() { for (const k of Object.keys(SLOTS)) { try { const f = await this._tx('readonly', s => s.get(k)); if (f) this.own[k] = f; } catch { /* chưa có hoặc bị chặn */ } } this.changed?.(); }
  /** Đặt bài riêng cho một nơi; f là null thì trở về bản viết sẵn. Trả về câu báo cho người dùng. */
  async use(k, f) {
    if (!SLOTS[k]) return ''; if (f && !/^audio\//.test(f.type) && !/\.(mp3|m4a|aac|ogg|wav|flac)$/i.test(f.name)) return 'Tệp này không phải tệp nhạc.'; if (f && f.size > 40e6) return 'Tệp lớn quá 40 MB, bạn chọn tệp nhỏ hơn nhé.'; this._stop(k); if (f) this.own[k] = f; else delete this.own[k]; let kept = true; try { await this._tx('readwrite', s => (f ? s.put(f, k) : s.delete(k))); } catch { kept = false; } this.changed?.(); return !f ? 'Đã trở về bản viết sẵn.' : kept ? 'Đã nhận bài của bạn, lưu trong trình duyệt này.' : 'Dùng được bài này cho lần mở hiện tại; trình duyệt không cho lưu.';
  }
  _stop(k) { const g = this.g[k]; if (!g) return; g.el?.pause(); if (g.src) URL.revokeObjectURL(g.src); g.gain.disconnect(); delete this.g[k]; }
  /** Đường tiếng của một nơi: âm lượng riêng, có vang. */
  _bus(k) {
    if (this.g[k]) return this.g[k]; const a = this.sound.ac, gain = a.createGain(), g = this.g[k] = { gain, bar: 0, at: 0, pass: 0 }; gain.gain.value = 0; gain.connect(this.sound.tap);
    if (this.own[k]) { const el = g.el = new Audio(g.src = URL.createObjectURL(this.own[k])); el.loop = true; el.setAttribute('playsinline', ''); a.createMediaElementSource(el).connect(gain); return g; }
    const wet = a.createGain(); wet.gain.value = .42; if (!this.room) { const n = Math.floor(a.sampleRate * 2.6), b = a.createBuffer(2, n, a.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let l = 0; for (let i = 0; i < n; i++) { l += ((Math.random() * 2 - 1) - l) * .45; d[i] = l * (1 - i / n) ** 2.6; } } this.room = b; } const v = a.createConvolver(); v.buffer = this.room; v.connect(wet).connect(gain); g.dry = a.createGain(); g.dry.gain.value = k === 'deo' ? 2.3 : 1.6; g.dry.connect(gain); g.dry.connect(v); return g;
  }
  /** Một nốt có nhiều bội âm. parts: [bội số, độ to, độ dài]. */
  _tone(g, m, t, len, vol, { parts, attack = .006, type = 'sine', vib = 0, cut = 0 }) {
    const a = this.sound.ac, e = a.createGain(), end = t + len; e.connect(g.dry); let into = e; if (cut) { into = a.createBiquadFilter(); into.type = 'lowpass'; into.frequency.value = cut; into.connect(e); } e.gain.setValueAtTime(.0001, t); e.gain.linearRampToValueAtTime(vol, t + attack); e.gain.exponentialRampToValueAtTime(vol * (vib || cut ? .7 : .18) + .0001, t + Math.max(attack + .05, len * .6)); e.gain.exponentialRampToValueAtTime(.0001, end + .5);
    parts.forEach(([k, v, det = 0], i) => { const o = a.createOscillator(), h = a.createGain(); o.type = type; o.frequency.value = hz(m) * k; o.detune.value = det; h.gain.value = v; if (vib) { const l = a.createOscillator(), d = a.createGain(); l.frequency.value = 5.1; d.gain.setValueAtTime(0, t); d.gain.linearRampToValueAtTime(vib, t + Math.min(.7, len * .6)); l.connect(d).connect(o.detune); l.start(t); l.stop(end + .6); } o.connect(h).connect(into); o.start(t); o.stop(end + .6); if (!i) o.onended = () => { e.disconnect(); into.disconnect(); }; });
  }
  _bar(k, g, t) {
    const P = PIECES[k], n = P.chords.length, i = g.bar % n, turn = Math.floor(g.bar / n), q = 60 / P.bpm, C = P.chords[i], T = P.tune[i], lift = Math.min(1, .45 + g.bar / 16 * .35), PNO = { parts: [[1, .7], [2, .24], [3, .1], [4.02, .05]], type: 'sine' };
    if (k === 'hoa') { // dương cầm: bè trầm, rải hợp âm, giai điệu rơi xuống từng nốt; lượt sau thêm bè dây mỏng
      this._tone(g, C[0], t, q * 3.6, .13, PNO); [C[1], C[2], C[3], C[2] + (i % 4 === 3 ? 12 : 0), C[3], C[2]].forEach((m, j) => this._tone(g, m, t + q * (.5 + j * .5) + Math.random() * .012, q * 1.7, .05 + (j === 2 ? .012 : 0), PNO)); for (const [b, m, l] of T) { this._tone(g, m, t + b * q + Math.random() * .014, Math.max(1.2, l * q * 1.2), .15, PNO); if (turn % 2 && l >= 2) this._tone(g, m + 12, t + (b + .5) * q, 1.1, .035, PNO); }
      if (turn || i > 7) for (const m of C.slice(1)) this._tone(g, m, t, q * 4, .011 * lift, { parts: [[1, .5, -5], [1, .5, 6]], type: 'sawtooth', attack: q * 1.2, cut: 900 });
    } else { // đèo: dây nền dâng, đàn hạc rải, tiếng ngân thay giọng người
      for (const m of [C[0] + 12, ...C.slice(1)]) this._tone(g, m, t, q * 4.1, .02 * lift, { parts: [[1, .5, -7], [1, .5, 7]], type: 'sawtooth', attack: q * 1.4, cut: 700 + 900 * lift }); this._tone(g, C[0], t, q * 3.8, .1 * lift, { parts: [[1, .8], [2, .2]], attack: .05 }); [1, 2, 3, 2, 3, 1, 2, 3].forEach((c, j) => this._tone(g, C[c] + (j > 3 ? 12 : 0), t + j * q * .5, q * 1.4, .034, PNO));
      if (turn || i > 1) for (const [b, m, l] of T) { this._tone(g, m, t + b * q, l * q * .96, .075, { parts: [[1, .8], [2, .16], [3, .07]], type: 'sine', attack: .16, vib: 16 }); if (turn % 2) this._tone(g, m - 12, t + b * q, l * q * .96, .03, { parts: [[1, .6, -6], [1, .6, 6]], type: 'sawtooth', attack: .3, cut: 1300 }); }
    }
  }
  /** Gọi mỗi khung hình; tới nơi thì nhạc dâng lên, rời đi thì nhỏ dần rồi nghỉ. */
  update(dt, x, z, y) {
    const a = this.sound.ac, k = this.on && this.sound.on ? placeOf(x, z, y) : null; this.now = k; if (!a || a.state !== 'running') return; const t = a.currentTime;
    for (const s of Object.keys(SLOTS)) { if (s !== k && !this.g[s]) continue; const g = this._bus(s), want = s === k ? { off: 0, low: .32, mid: .75, high: 1.2 }[this.sound.level] ?? .75 : 0; if (g.want !== want) { g.want = want; g.gain.gain.setTargetAtTime(want * (g.el ? .7 : 1), t, want ? 1.4 : 1.1); g.quiet = 0; } if (!want) { g.quiet += dt; if (g.quiet > 6) { if (g.el && !g.el.paused) g.el.pause(); g.at = 0; } }
      if (g.el) { if (want && g.el.paused && !((g.try = (g.try ?? 0) - dt) > 0)) { g.try = 2; g.el.play().catch(() => {}); } continue; } if (g.quiet > 6) continue; if (g.at < t) { g.at = t + .15; if (g.bar % 8) g.bar -= g.bar % 8; } while (g.at < t + .5) { this._bar(s, g, g.at); g.at += PIECES[s].beats * 60 / PIECES[s].bpm; g.bar++; } }
  }
}

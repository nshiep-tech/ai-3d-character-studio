// Nhạc theo nơi: mười một bản viết riêng cho thế giới này, máy tự chơi từng nốt nên không tải tệp nào.
// Người dùng có thể thay bằng bài của mình; tệp chỉ nằm trong trình duyệt của họ (IndexedDB), không gửi đi đâu.
import { ZONES } from './layout.js';
const F = ZONES.find(z => z.id === 'flower'), hz = m => 440 * 2 ** ((m - 69) / 12), KEY = 'the-gioi:nhac', VOL = { low: .45, mid: 1, high: 1.7 };
/** Bản nào vang ở chỗ này: mỗi khu một bản, khu nhỏ nằm trong khu lớn thì khu nhỏ được ưu tiên. */
export function placeOf(x, z, y) {
  if (x > 107 && z > 16 && y > -1.2) return 'deo'; if (x > F.x[0] - 2 && x < F.x[1] + 2 && z > 3 && z < F.z[1] + 1) return 'hoa'; if (x > 100 && z < 16) return 'dong'; if (x > 54 && z < 1) return 'rung'; if (z > 57) return x > 54 ? 'ben' : 'bien'; if (x > 35 && x < 57) return 'song'; if (x > -44 && x < 36 && z > 10 && z < 36) return 'pho'; if (x > -28 && z < -4) return 'truong'; if (x < -51 && z > 4 && z < 42) return 'cong'; return 'nha';
}
export const SLOTS = { deo: ['Gió trên đèo', 'đường lên đèo và đài ngắm cảnh'], hoa: ['Cánh hoa rơi', 'vườn hoa anh đào'], bien: ['Sóng vỗ hiên nhà', 'bãi biển'], ben: ['Thuyền về bến', 'bến cá và cầu tàu'], pho: ['Phố đèn lồng', 'phố thương mại'], truong: ['Tiếng chuông tan học', 'trường học'], cong: ['Mặt hồ lặng', 'công viên Nhật'], song: ['Cá chép qua cầu', 'bờ sông'], rung: ['Lối rêu lên chùa', 'đồi rừng và thác nước'], dong: ['Lúa hát', 'cánh đồng sau núi'], nha: ['Chiều về ngõ nhỏ', 'khu dân cư'] };

/* Mỗi bản: nhịp mỗi phút, hợp âm từng ô nhịp (nốt MIDI, nốt đầu là bè trầm), giai điệu từng ô [phách, nốt, độ dài tính theo phách]. */
export const PIECES = {
  // Mi thứ, chậm và rộng: tiếng ngân như người hát thầm, dàn dây dâng dần theo con dốc
  deo: { bpm: 76, beats: 4, chords: [[40, 59, 64, 67], [36, 60, 64, 67], [43, 59, 62, 67], [38, 57, 62, 66], [40, 59, 64, 71], [33, 57, 60, 64], [36, 60, 64, 71], [47, 59, 63, 66], [36, 60, 64, 67], [38, 57, 62, 69], [43, 62, 67, 71], [40, 59, 64, 67], [33, 57, 60, 67], [36, 60, 64, 67], [38, 57, 62, 66], [40, 59, 64, 67]],
    tune: [[[0, 71, 2.5], [3, 74, 1]], [[0, 76, 3], [3, 74, .5], [3.5, 72, .5]], [[0, 74, 2], [2.5, 67, 1.5]], [[0, 69, 3.6]], [[0, 71, 1.5], [1.5, 76, 1], [2.5, 79, 1.5]], [[0, 76, 2], [2, 72, 2]], [[0, 71, 1.5], [1.5, 67, 2.5]], [[0, 66, 2], [2, 71, 2]], [[0, 79, 2.5], [2.5, 76, 1.5]], [[0, 78, 1], [1, 74, 3]], [[0, 79, 1], [1, 83, 2], [3, 81, 1]], [[0, 79, 3.6]], [[0, 72, 1.5], [1.5, 76, 2.5]], [[0, 74, 1], [1, 72, 1], [2, 67, 2]], [[0, 69, 2], [2, 66, 2]], [[0, 64, 3.8]]] },
  // Rê trưởng, dương cầm thong thả: nốt rơi từng cánh, có khoảng lặng
  hoa: { bpm: 66, beats: 4, chords: [[43, 59, 62, 66], [45, 57, 61, 64], [42, 57, 61, 66], [47, 59, 62, 66], [40, 59, 62, 67], [45, 57, 62, 64], [38, 57, 62, 66], [38, 57, 60, 66], [43, 59, 62, 69], [45, 61, 64, 69], [46, 58, 61, 66], [47, 59, 62, 66], [40, 59, 62, 67], [42, 57, 61, 64], [43, 59, 62, 66], [38, 57, 62, 66]],
    tune: [[[.5, 78, .5], [1, 81, 1], [2.5, 74, 1.5]], [[0, 76, 1.5], [2, 73, 2]], [[.5, 73, .5], [1, 69, 1], [2, 78, 2]], [[0, 74, 3]], [[.5, 71, .5], [1, 74, 1], [2, 79, 1], [3, 78, 1]], [[0, 76, 2], [2.5, 69, 1.5]], [[0, 78, 1], [1.5, 74, 2.5]], [], [[0, 83, 1.5], [1.5, 81, .5], [2, 78, 2]], [[0, 76, 1], [1, 81, 3]], [[0, 82, 1], [1, 78, 1], [2, 73, 2]], [[0, 74, 1.5], [2, 78, 2]], [[.5, 79, .5], [1, 78, 1], [2, 74, 2]], [[0, 73, 1], [1, 69, 3]], [[0, 71, 1], [1, 74, 1], [2, 76, 2]], [[0, 74, 3.6]]] },
};

/* Các bản dưới đây viết gọn: hợp âm theo tên, giai điệu theo chuỗi "nốt:độ dài", dấu - là nghỉ. */
const N = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, midi = t => { const m = /^([A-G])([#b]?)(\d)$/.exec(t); return 12 * (+m[3] + 1) + N[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); };
const KIND = { '': [0, 4, 7], m: [0, 3, 7], 7: [4, 7, 10], maj7: [4, 7, 11], m7: [3, 7, 10], sus: [0, 5, 7], add9: [4, 7, 14], 6: [4, 7, 9] };
function chord(t) { const [, r, k] = /^([A-G][#b]?)(.*)$/.exec(t), root = midi(r + '2'), v = KIND[k].map(i => { let n = root + 12 + i; while (n < 55) n += 12; while (n > 69) n -= 12; return n; }).sort((a, b) => a - b); return [root, ...v]; }
const song = (bpm, beats, chords, tune, o) => ({ bpm, beats, chords: chords.trim().split(/\s+/).map(chord), tune: tune.trim().split('|').map(b => { let t = 0; const out = []; for (const w of b.trim().split(/\s+/)) { if (!w) continue; const [n, d] = w.split(':'); if (n !== '-') out.push([t, midi(n), +d]); t += +d; } return out; }), ...o });
Object.assign(PIECES, {
  // Biển: nhịp ba đung đưa như sóng, đàn ghi ta rải và tiếng sáo
  bien: song(92, 3, 'G D Em C G Bm C D Em Bm C G Am7 D7 G G', 'D5:1.5 B4:.5 D5:1 | F#5:2 E5:1 | G5:1.5 F#5:.5 E5:1 | E5:2 -:1 | D5:1 G5:1 B5:1 | A5:2 F#5:1 | E5:1 G5:1 E5:1 | D5:3 | G5:1.5 A5:.5 B5:1 | D6:2 B5:1 | C6:1 B5:1 G5:1 | B5:2.6 -:.4 | A5:1 C6:1 E5:1 | F#5:1.5 E5:.5 F#5:1 | G5:3 | -:3', { lead: 'flute', comp: 'guitar' }),
  // Bến cá: bè trầm nhún, đàn gió kéo khúc dân chài
  ben: song(104, 4, 'Dm C Bb A Dm F C Dm Bb F Gm A Dm C Bb Dm', 'A4:1 D5:1 F5:1.5 E5:.5 | E5:1 C5:1 G4:2 | F5:1 E5:1 D5:1 Bb4:1 | C#5:3 -:1 | A4:1 D5:1 F5:1 A5:1 | G5:1.5 F5:.5 C5:2 | E5:1 G5:1 F5:1 E5:1 | D5:3 -:1 | F5:1 G5:.5 F5:.5 D5:2 | A5:2 F5:1 C5:1 | Bb5:1 A5:1 G5:1 F5:1 | E5:3 -:1 | F5:1 A5:1 D6:1 A5:1 | G5:1.5 E5:.5 C5:2 | D5:1 F5:1 E5:1 D5:1 | D5:3 -:1', { lead: 'reed', comp: 'oom' }),
  // Phố: nhanh, nảy, chuông gõ và bè trầm bật
  pho: song(118, 4, 'Cmaj7 A7 Dm7 G7 Cmaj7 Em7 F6 G7 Am7 D7 Fmaj7 G7 Em7 A7 Dm7 G7', 'E5:.5 G5:.5 C6:1 B5:.5 G5:.5 E5:1 | C#5:.5 E5:.5 A5:1.5 -:1.5 | F5:.5 A5:.5 D6:1 C6:.5 A5:.5 F5:1 | B5:1 D6:.5 B5:.5 G5:2 | E5:.5 G5:.5 C6:1 D6:.5 C6:.5 G5:1 | B5:1.5 G5:.5 E5:2 | A5:.5 C6:.5 A5:.5 F5:.5 D5:1 F5:1 | G5:1 A5:1 B5:1 -:1 | C6:1 E6:.5 D6:.5 C6:1 A5:1 | F#5:.5 A5:.5 D6:1 C6:2 | A5:1 C6:.5 B5:.5 A5:1 E5:1 | D5:1 F5:1 G5:2 | G5:.5 B5:.5 E6:1 D6:.5 B5:.5 G5:1 | A5:1 G5:.5 E5:.5 C#5:2 | D5:.5 F5:.5 A5:.5 C6:.5 B5:1 G5:1 | C6:2 -:2', { lead: 'glock', comp: 'pizz' }),
  // Trường học: trong sáng, hộp nhạc và kèn gỗ, có tiếng chuông mở đầu
  truong: song(100, 4, 'F C Dm Am Bb F Gm7 C7 F Am Bb C Dm Bb C7 F', 'A5:1 F5:1 G5:1 C5:1 | C5:1 G5:1 A5:1 F5:1 | F5:1.5 E5:.5 D5:1 A5:1 | C6:2 A5:2 | Bb5:1 A5:1 G5:1 F5:1 | A5:1.5 G5:.5 F5:2 | G5:1 Bb5:1 D6:1 C6:1 | G5:3 -:1 | C6:1 A5:.5 C6:.5 F6:2 | E6:1 C6:1 A5:2 | D6:1 Bb5:1 F5:1 Bb5:1 | C6:3 -:1 | A5:1 D6:1 C6:1 A5:1 | Bb5:1 G5:1 D5:1 G5:1 | E5:1 G5:1 Bb5:1 G5:1 | F5:3 -:1', { lead: 'clarinet', comp: 'box' }),
  // Công viên: thang âm Nhật, đàn tranh gảy thưa và tiếng sáo trúc
  cong: song(58, 4, 'Dsus Dsus Gm Dsus Bbmaj7 Asus Gm Dsus Dsus Ebmaj7 Gm Dsus Bbmaj7 Asus Dsus Dsus', 'D5:1.5 Eb5:.5 G5:2 | A5:3 -:1 | Bb5:1 A5:1 G5:2 | D5:3 -:1 | -:1 F5:1 A5:1 Bb5:1 | A5:4 | G5:1 Eb5:1 D5:2 | -:4 | D6:1.5 Bb5:.5 A5:2 | G5:2 Eb5:2 | D5:1 G5:1 Bb5:2 | A5:4 | F5:1 A5:1 D6:2 | Eb6:1 D6:1 A5:2 | D5:4 | -:4', { lead: 'bamboo', comp: 'koto' }),
  // Sông: nhịp sáu, đàn hạc chảy liền một mạch
  song: song(74, 3, 'Amaj7 E F#m7 Dmaj7 A C#m7 D E F#m C#m D A Bm7 E7 Amaj7 A', 'C#5:1 E5:.5 A5:1.5 | G#5:2 E5:1 | A5:1 C#6:1 E6:1 | D6:1.5 C#6:.5 A5:1 | E5:1 A5:1 C#6:1 | B5:2 G#5:1 | F#5:1 A5:1 D6:1 | B5:3 | C#6:1.5 B5:.5 A5:1 | G#5:1 E5:1 C#5:1 | F#5:1.5 A5:.5 F#5:1 | E5:3 | D5:1 F#5:1 B5:1 | A5:1 G#5:1 D5:1 | C#5:3 | -:3', { lead: 'soft', comp: 'harp' }),
  // Rừng: điệu đô ri, đàn gỗ thưa thớt trên nền dây trầm
  rung: song(66, 4, 'Dm7 Em7 Dm7 C Bbmaj7 Am7 Gm7 Asus Dm7 F C G Bbmaj7 C Dm7 Dm7', '-:1 A5:.5 C6:.5 D6:2 | B5:1 G5:1 E5:2 | -:1.5 F5:.5 A5:1 D6:1 | E6:3 -:1 | D6:1 A5:1 F5:2 | E5:1 G5:1 C6:2 | Bb5:1 A5:.5 G5:.5 D5:2 | A5:3 -:1 | F5:1 A5:1 D6:1 E6:1 | F6:2 C6:2 | E6:1 D6:.5 C6:.5 G5:2 | B5:3 -:1 | A5:1 D6:1 F6:1 E6:1 | D6:1 C6:1 G5:2 | A5:4 | -:4', { lead: 'kalimba', comp: 'pad' }),
  // Đồng lúa: ngũ cung thênh thang, sáo đất và ghi ta
  dong: song(84, 4, 'Bb F Gm Eb Bb Dm Eb F Gm Dm Eb Bb Cm7 F Bb Bb', 'F5:1.5 G5:.5 Bb5:2 | C6:1 A5:1 F5:2 | G5:1 Bb5:1 D6:1.5 C6:.5 | Bb5:3 -:1 | D6:1 C6:1 Bb5:1 G5:1 | F5:1.5 A5:.5 D5:2 | G5:1 Bb5:1 C6:1 Bb5:1 | C6:3 -:1 | D6:1.5 F6:.5 D6:2 | C6:1 A5:1 F5:2 | G5:1 F5:.5 G5:.5 Bb5:2 | D5:1 F5:1 Bb5:2 | Eb5:1 G5:1 C6:1 Eb6:1 | D6:1 C6:1 A5:2 | Bb5:4 | -:4', { lead: 'ocarina', comp: 'guitar' }),
  // Ngõ nhỏ: dương cầm khẽ như lời ru cuối ngày
  nha: song(70, 4, 'Ebmaj7 Bb Cm7 Gm Abmaj7 Ebmaj7 Fm7 Bb7 Ebmaj7 G7 Cm Bbm Abmaj7 Abm Ebmaj7 Eb', 'G5:1.5 F5:.5 Eb5:2 | D5:1 F5:1 Bb4:2 | Eb5:1 G5:1 Bb5:1.5 Ab5:.5 | G5:3 -:1 | C6:1.5 Bb5:.5 G5:2 | Bb5:1 G5:1 Eb5:2 | Ab5:1 G5:1 F5:1 C5:1 | D5:3 -:1 | G5:1.5 Bb5:.5 Eb6:2 | D6:1 B5:1 G5:2 | C6:1 Eb6:1 D6:1 C6:1 | Bb5:2 Db6:2 | C6:1.5 Ab5:.5 Eb5:2 | Cb6:1 Ab5:1 Eb5:2 | G5:1 F5:1 Eb5:2 | -:4', { lead: 'felt', comp: 'felt' }),
});
const PNO1 = [[1, .7], [2, .24], [3, .1], [4.02, .05]];
/** Tiếng của bè giai điệu: [bội âm, cách phát, độ to, độ dài so với nốt, dịch nốt]. */
const LEAD = {
  flute: { parts: [[1, .85], [2, .14], [3, .04]], attack: .09, vib: 14, vol: .085 }, reed: { parts: [[1, .4, -6], [1, .4, 6], [2, .1]], type: 'sawtooth', attack: .06, cut: 1500, vol: .05 }, glock: { parts: [[1, .7], [2.76, .22], [5.4, .08]], vol: .1, len: 1.1 }, clarinet: { parts: [[1, .7], [3, .2], [5, .07]], attack: .05, vib: 6, vol: .075 }, bamboo: { parts: [[1, .9], [2, .07], [3.01, .03]], attack: .16, vib: 26, vol: .09 }, soft: { parts: [[1, .8], [2, .1]], attack: .08, vib: 9, vol: .08 }, kalimba: { parts: [[1, .8], [2.9, .12], [5.2, .05]], vol: .13, len: 1.5 }, ocarina: { parts: [[1, .95], [2, .04]], attack: .06, vib: 16, vol: .09 }, felt: { parts: PNO1, vol: .13, len: 1.5 },
};

export class Music {
  constructor(sound) { this.sound = sound; this.own = {}; this.now = null; this.g = {}; try { this.on = localStorage.getItem(KEY) === '1'; } catch { this.on = false; } try { this.vol = localStorage.getItem(KEY + '-to') ?? 'mid'; } catch { /* chế độ riêng tư */ } if (!(this.vol in VOL)) this.vol = 'mid'; void this._load(); }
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
  _stop(k) { const g = this.g[k]; if (!g) return; g.el?.pause(); if (g.src) URL.revokeObjectURL(g.src); g.gain.disconnect(); delete this.g[k]; }
  /** Đường tiếng của một nơi: âm lượng riêng, có vang. */
  _bus(k) {
    if (this.g[k]) return this.g[k]; const a = this.sound.ac, gain = a.createGain(), g = this.g[k] = { gain, bar: 0, at: 0, pass: 0 }; gain.gain.value = 0; gain.connect(this.sound.tap);
    if (this.own[k]) { const el = g.el = new Audio(g.src = URL.createObjectURL(this.own[k])); el.loop = true; el.setAttribute('playsinline', ''); a.createMediaElementSource(el).connect(gain); return g; }
    const wet = a.createGain(); wet.gain.value = .42; if (!this.room) { const n = Math.floor(a.sampleRate * 2.6), b = a.createBuffer(2, n, a.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let l = 0; for (let i = 0; i < n; i++) { l += ((Math.random() * 2 - 1) - l) * .45; d[i] = l * (1 - i / n) ** 2.6; } } this.room = b; } const v = a.createConvolver(); v.buffer = this.room; v.connect(wet).connect(gain); g.dry = a.createGain(); g.dry.gain.value = { deo: 2.3, ben: 3, pho: 2.4, truong: 2.6, song: 2.3, rung: 2.4, cong: 2, bien: 2 }[k] ?? 1.7; g.dry.connect(gain); g.dry.connect(v); return g;
  }
  /** Một nốt có nhiều bội âm. parts: [bội số, độ to, độ dài]. */
  _tone(g, m, t, len, vol, { parts, attack = .006, type = 'sine', vib = 0, cut = 0 }) {
    const a = this.sound.ac, e = a.createGain(), end = t + len; e.connect(g.dry); let into = e; if (cut) { into = a.createBiquadFilter(); into.type = 'lowpass'; into.frequency.value = cut; into.connect(e); } e.gain.setValueAtTime(.0001, t); e.gain.linearRampToValueAtTime(vol, t + attack); e.gain.exponentialRampToValueAtTime(vol * (vib || cut ? .7 : .18) + .0001, t + Math.max(attack + .05, len * .6)); e.gain.exponentialRampToValueAtTime(.0001, end + .5);
    parts.forEach(([k, v, det = 0], i) => { const o = a.createOscillator(), h = a.createGain(); o.type = type; o.frequency.value = hz(m) * k; o.detune.value = det; h.gain.value = v; if (vib) { const l = a.createOscillator(), d = a.createGain(); l.frequency.value = 5.1; d.gain.setValueAtTime(0, t); d.gain.linearRampToValueAtTime(vib, t + Math.min(.7, len * .6)); l.connect(d).connect(o.detune); l.start(t); l.stop(end + .6); } o.connect(h).connect(into); o.start(t); o.stop(end + .6); if (!i) o.onended = () => { e.disconnect(); into.disconnect(); }; });
  }
  _bar(k, g, t) {
    const P = PIECES[k], n = P.chords.length, i = g.bar % n, turn = Math.floor(g.bar / n), q = 60 / P.bpm, C = P.chords[i], T = P.tune[i], lift = Math.min(1, .45 + g.bar / 16 * .35), PNO = { parts: [[1, .7], [2, .24], [3, .1], [4.02, .05]], type: 'sine' };
    if (P.comp) { this._folk(g, P, C, T, t, q, i, turn, lift, PNO); return; }
    if (k === 'hoa') { // dương cầm: bè trầm, rải hợp âm, giai điệu rơi xuống từng nốt; lượt sau thêm bè dây mỏng
      this._tone(g, C[0], t, q * 3.6, .13, PNO); [C[1], C[2], C[3], C[2] + (i % 4 === 3 ? 12 : 0), C[3], C[2]].forEach((m, j) => this._tone(g, m, t + q * (.5 + j * .5) + Math.random() * .012, q * 1.7, .05 + (j === 2 ? .012 : 0), PNO)); for (const [b, m, l] of T) { this._tone(g, m, t + b * q + Math.random() * .014, Math.max(1.2, l * q * 1.2), .15, PNO); if (turn % 2 && l >= 2) this._tone(g, m + 12, t + (b + .5) * q, 1.1, .035, PNO); }
      if (turn || i > 7) for (const m of C.slice(1)) this._tone(g, m, t, q * 4, .011 * lift, { parts: [[1, .5, -5], [1, .5, 6]], type: 'sawtooth', attack: q * 1.2, cut: 900 });
    } else { // đèo: dây nền dâng, đàn hạc rải, tiếng ngân thay giọng người
      for (const m of [C[0] + 12, ...C.slice(1)]) this._tone(g, m, t, q * 4.1, .02 * lift, { parts: [[1, .5, -7], [1, .5, 7]], type: 'sawtooth', attack: q * 1.4, cut: 700 + 900 * lift }); this._tone(g, C[0], t, q * 3.8, .1 * lift, { parts: [[1, .8], [2, .2]], attack: .05 }); [1, 2, 3, 2, 3, 1, 2, 3].forEach((c, j) => this._tone(g, C[c] + (j > 3 ? 12 : 0), t + j * q * .5, q * 1.4, .034, PNO));
      if (turn || i > 1) for (const [b, m, l] of T) { this._tone(g, m, t + b * q, l * q * .96, .075, { parts: [[1, .8], [2, .16], [3, .07]], type: 'sine', attack: .16, vib: 16 }); if (turn % 2) this._tone(g, m - 12, t + b * q, l * q * .96, .03, { parts: [[1, .6, -6], [1, .6, 6]], type: 'sawtooth', attack: .3, cut: 1300 }); }
    }
  }
  /** Bản có bè đệm riêng: ghi ta, đàn gió, hộp nhạc, đàn tranh, đàn hạc, dây trầm... */
  _folk(g, P, C, T, t, q, i, turn, lift, PNO) {
    const B = P.beats, on = (m, b, l, v, o) => this._tone(g, m, t + b * q + Math.random() * .01, l * q, v, o), pluck = { parts: [[1, .6], [2, .3], [3, .16], [4, .07]] }, warm = (m, v, cut = 800) => this._tone(g, m, t, q * B * 1.05, v * lift, { parts: [[1, .5, -6], [1, .5, 6]], type: 'sawtooth', attack: q * 1.3, cut });
    ({ guitar: () => { on(C[0] + 12, 0, B * .8, .1, pluck); (B === 3 ? [1, 2, 3, 2, 3] : [2, 3, 1, 3, 2, 3, 2]).forEach((c, j) => on(C[c], (j + 1) * .5, 1.3, .04 + (j === 1 ? .012 : 0), pluck)); }, oom: () => { on(C[0], 0, .8, .15, PNO); on(C[0] + 7, 2, .8, .12, PNO); for (const b of [1, 3]) for (const m of C.slice(1)) on(m, b, .32, .02, { parts: [[1, .5, -5], [1, .5, 5]], type: 'sawtooth', attack: .02, cut: 1100 }); },
      pizz: () => { [0, 7, 12, 7].forEach((d, b) => on(C[0] + d, b, .4, .14, { parts: [[1, .8], [2, .15]] })); for (const b of [.5, 1.5, 2.5, 3.5]) for (const m of C.slice(1)) on(m + 12, b, .16, .018, pluck); }, box: () => { on(C[0] + 12, 0, 3.4, .07, PNO); [1, 2, 3, 2, 1, 2, 3, 2].forEach((c, j) => on(C[c] + 12, j * .5, .9, .03, LEAD.glock)); }, koto: () => { if (i % 2 === 0) on(C[0] + 12, 0, 3, .08, pluck); const n = [1, 2, 3, 3]; n.forEach((c, j) => on(C[c] + (j === 3 ? 12 : 0), (i % 3 ? 1 : 2) + j * (.12 + .1 * j), 2, .045, pluck)); },
      harp: () => { on(C[0] + 12, 0, 2.6, .08, PNO); [1, 2, 3, 1, 2, 3, 3, 2, 1, 3, 2, 1].slice(0, B * 4).forEach((c, j) => on(C[c] + (j > 2 && j < 9 ? 12 : 0), j * .25, 1.2, .024, PNO)); }, pad: () => { warm(C[0] + 12, .026, 500); for (const m of C.slice(1)) warm(m, .016, 700); if (i % 2) on(C[2] + 12, 2.5, 1.6, .025, LEAD.kalimba); }, felt: () => { on(C[0] + 12, 0, 3.4, .09, PNO); [C[1], C[2], C[3], C[2]].forEach((m, j) => on(m, .5 + j * .75, 1.6, .036, PNO)); } })[P.comp]();
    if (turn % 2 && P.comp !== 'pad') for (const m of C.slice(1)) warm(m, .009); if (!turn && i < 2) return; const L = LEAD[P.lead], rest = turn % 3 === 2 && i < 8; if (rest) return; // lượt thứ ba để bè đệm một mình tám ô cho tai nghỉ
    for (const [b, m, l] of T) { this._tone(g, m, t + b * q + Math.random() * .012, (L.len ? Math.max(l, L.len) : l * .94) * q, L.vol, L); if (turn % 2 && l >= 2 && L.len) this._tone(g, m + 12, t + (b + 1) * q, q, L.vol * .3, L); }
  }
  /** Gọi mỗi khung hình; tới nơi thì nhạc dâng lên, rời đi thì nhỏ dần rồi nghỉ. */
  update(dt, x, z, y) {
    this.sound.hush = this.on; const a = this.sound.ac, here = this.on && this.sound.on ? placeOf(x, z, y) : null; if (here !== this.next) { this.next = here; this.held = 0; } else this.held = (this.held ?? 0) + dt; if (!here || !this.now || this.held > 2.5) this.now = here; const k = this.now; // đi sát ranh giới hai khu thì nhạc không nhảy qua nhảy lại
    if (!a || a.state !== 'running') return; const t = a.currentTime;
    for (const s of Object.keys(SLOTS)) { if (s !== k && !this.g[s]) continue; const g = this._bus(s), want = s === k ? { off: 0, low: .32, mid: .75, high: 1.2 }[this.sound.level] * VOL[this.vol] : 0; if (g.want !== want) { g.want = want; g.gain.gain.setTargetAtTime(want * (g.el ? .7 : 1), t, want ? 1.4 : 1.1); g.quiet = 0; } if (!want) { g.quiet += dt; if (g.quiet > 6) { if (g.el && !g.el.paused) g.el.pause(); g.at = 0; } }
      if (g.el) { if (want && g.el.paused && !((g.try = (g.try ?? 0) - dt) > 0)) { g.try = 2; g.el.play().catch(() => {}); } continue; } if (g.quiet > 6) continue; if (g.at < t) { g.at = t + .15; if (g.bar % 8) g.bar -= g.bar % 8; } while (g.at < t + .5) { this._bar(s, g, g.at); g.at += PIECES[s].beats * 60 / PIECES[s].bpm; g.bar++; } }
  }
}

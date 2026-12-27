// Âm thanh nền theo khu, tổng hợp bằng Web Audio nên không cần tệp nào: sóng, gió, suối, chim, ve, dế, chuông gió, đàn koto, chuông chùa, chuông trường, chắn tàu.
import { ZONES, WATER, HILL, HEADLAND, SCHOOL_COURT, shoreline } from './layout.js';
import { FOUNTAIN, PAGODA } from './props.js';

/** Từng loại tiếng bật tắt riêng: [mã, tên, các lớp trong mixAt]. */
export const SOUNDS = [['sea', 'Sóng biển', ['sea']], ['wind', 'Gió thổi', ['wind']], ['leaves', 'Lá rơi xào xạc', ['leaves']], ['gulls', 'Hải âu', ['gulls']], ['train', 'Tàu điện', ['train', 'gates']], ['birds', 'Chim hót', ['birds']], ['insects', 'Ve, dế', ['cicada', 'crickets']], ['stream', 'Suối, sông', ['stream']], ['town', 'Phố, chuông, đàn', ['town', 'music', 'school', 'temple']]];
export const LEVELS = [['off', 'Tắt'], ['low', 'Nhỏ'], ['mid', 'Vừa'], ['high', 'To']];
const VOL = { off: 0, low: 0.4, mid: 1, high: 1.9 }, KEY = 'the-gioi:am-thanh', MUTE = 'the-gioi:am-tat', clamp = v => Math.max(0, Math.min(1, v));
const near = (id, x, z) => { const q = ZONES.find(k => k.id === id), dx = Math.max(q.x[0] - x, 0, x - q.x[1]), dz = Math.max(q.z[0] - z, 0, z - q.z[1]); return Math.exp(-Math.hypot(dx, dz) / 7); };
const by = (x, z, p, r) => Math.exp(-((Math.hypot(x - p.x, z - p.z) / r) ** 2));
/** Độ to 0..1 của từng lớp tiếng tại một điểm. Hàm thuần để kiểm thử. */
export function mixAt(x, z, night = false) {
  const sea = Math.exp(-Math.max(0, shoreline(x) - z) / 20), forest = near('forest', x, z), park = near('park', x, z), garden = near('flower', x, z), school = near('school', x, z), shop = near('shopping', x, z), home = Math.max(near('residential', x, z), near('house', x, z)), river = z < 44 ? Math.exp(-Math.max(0, Math.abs(x - WATER.river.center(z)) - 5) / 6) : 0, green = Math.max(forest, park * 0.8, garden * 0.7, home * 0.55, school * 0.4, river * 0.6);
  return { sea, wind: clamp(0.12 + 0.6 * by(x, z, HILL, 22) + 0.45 * by(x, z, HEADLAND, 24)), stream: clamp(river + 0.7 * by(x, z, FOUNTAIN, 7) + 0.3 * by(x, z, WATER.pond, 12)),
    leaves: clamp(0.95 * Math.max(forest, park * 0.9, garden * 0.7, school * 0.7, home * 0.5, river * 0.6) + 0.25 * by(x, z, HILL, 24)), birds: night ? 0 : green, cicada: night ? 0 : Math.max(forest * 0.8, park * 0.45, school * 0.25), crickets: night ? Math.max(green, 0.25 * (1 - sea)) : 0, gulls: night ? 0 : sea, town: shop, music: Math.max(shop, park * 0.7), school, temple: by(x, z, PAGODA, 34) };
}
const IN = [293.66, 311.13, 392, 440, 466.16, 587.33, 622.25, 783.99]; // thang âm Nhật (in-sen)

export class Ambience {
  constructor() { try { this.level = localStorage.getItem(KEY) ?? 'mid'; } catch { this.level = 'mid'; } if (!(this.level in VOL)) this.level = 'mid'; this.wait = {}; this.phase = 0; this.off = new Set(); try { this.off = new Set(JSON.parse(localStorage.getItem(MUTE) ?? '[]')); this.last = this.level === 'off' ? 'mid' : this.level; } catch { this.last = 'mid'; } }
  get on() { return this.level !== 'off'; }
  /** Nút loa: tắt hết hoặc trở về mức đang dùng. */
  toggle() { this.set(this.on ? 'off' : this.last ?? 'mid'); return this.level; }
  /** Bật tắt một loại tiếng. Trả về true nếu đang bật. */
  layer(id) { this.off.has(id) ? this.off.delete(id) : this.off.add(id); try { localStorage.setItem(MUTE, JSON.stringify([...this.off])); } catch { /* trình duyệt chặn lưu */ } this.start(); return !this.off.has(id); }
  /** iPhone gạt nút im lặng thì Safari tắt tiếng Web Audio; khai là phát nhạc thì vẫn nghe. mic: đang nói chuyện. */
  session(mic = false) { try { if (navigator.audioSession) navigator.audioSession.type = mic ? 'play-and-record' : 'playback'; else if (!this.hush && /iP(hone|ad|od)/.test(navigator.userAgent)) { const n = 4000, b = new DataView(new ArrayBuffer(44 + n)), w = (o, t) => [...t].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0))); w(0, 'RIFF'); b.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, 8000, true); b.setUint32(28, 8000, true); b.setUint16(32, 1, true); b.setUint16(34, 8, true); w(36, 'data'); b.setUint32(40, n, true); for (let i = 0; i < n; i++) b.setUint8(44 + i, 128); const e = this.hush = new Audio(URL.createObjectURL(new Blob([b.buffer], { type: 'audio/wav' }))); e.loop = true; e.setAttribute('playsinline', ''); } if (this.hush?.paused) this.hush.play().catch(() => {}); } catch { /* máy không hỗ trợ */ } }
  set(level) { this.level = level; if (level !== 'off') this.last = level; try { localStorage.setItem(KEY, level); } catch { /* trình duyệt chặn lưu */ } if (VOL[level]) this.start(); else if (this.ac) this.out.gain.setTargetAtTime(0, this.ac.currentTime, 0.12); }
  /** Trình duyệt chỉ cho phát sau khi người dùng chạm hoặc bấm phím. */
  start() {
    if (!VOL[this.level]) return; if (!this.mic) this.session(); if (this.ac) { if (this.ac.state !== 'running' && !document.hidden) this.ac.resume().catch(() => {}); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const a = this.ac = new AC(), n = a.sampleRate * 5, buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0); let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; b0 = 0.997 * b0 + w * 0.0299; b1 = 0.963 * b1 + w * 0.0783; b2 = 0.57 * b2 + w * 0.198; d[i] = (b0 + b1 + b2 + w * 0.08) * 0.55; }
    for (let i = 0, m = 4000; i < m; i++) { const t = i / m; d[i] = d[i] * t + d[n - m + i] * (1 - t); } this.len = (n - 4000) / a.sampleRate; // nối vòng không lụp bụp
    this.out = a.createGain(); this.out.gain.value = 0; this.wall = a.createBiquadFilter(); this.wall.type = 'lowpass'; this.wall.frequency.value = 16000; const lim = a.createDynamicsCompressor(); this.wall.connect(this.out).connect(lim).connect(a.destination); this.tap = lim;
    const layer = (type, f, q, amp, lfo = 0, depth = 0) => { const s = a.createBufferSource(), k = a.createBiquadFilter(), g = a.createGain(), v = a.createGain(); s.buffer = buf; s.loop = true; s.loopEnd = this.len; s.playbackRate.value = 0.9 + Math.random() * 0.2; k.type = type; k.frequency.value = f; k.Q.value = q; g.gain.value = 0; v.gain.value = amp; s.connect(k).connect(v).connect(g).connect(this.wall); s.start(0, Math.random() * 4); if (lfo) { const o = a.createOscillator(), h = a.createGain(); o.frequency.value = lfo; h.gain.value = amp * depth; o.connect(h).connect(v.gain); o.start(0); } return g; };
    this.bed = { sea: [layer('lowpass', 520, 0.4, 0.8, 0.11, 0.55), layer('bandpass', 950, 0.5, 0.75, 0.11, 0.8), layer('bandpass', 2700, 0.5, 0.5, 0.083, 0.9)], wind: [layer('bandpass', 420, 0.9, 0.9, 0.07, 0.65), layer('bandpass', 880, 2.2, 0.4, 0.13, 0.85)], leaves: [layer('bandpass', 3600, 0.7, 0.55, 0.19, 0.9), layer('highpass', 5200, 0.5, 0.32, 0.31, 0.9)], stream: [layer('bandpass', 1300, 0.7, 0.42, 0.9, 0.2), layer('highpass', 3200, 0.4, 0.12, 2.3, 0.3)], cicada: [layer('bandpass', 5200, 9, 0.3, 23, 0.9), layer('bandpass', 4300, 11, 0.24, 17, 0.9)], town: [layer('bandpass', 420, 0.9, 0.16, 0.31, 0.4)], train: [layer('lowpass', 260, 0.8, 1.6, 7, 0.3), layer('bandpass', 1150, 0.9, 0.6, 11, 0.4)] };
    document.addEventListener('visibilitychange', () => { document.hidden ? a.suspend() : VOL[this.level] && a.resume().catch(() => {}); }); a.resume().catch(() => {});
  }
  /** Một nốt: tần số trượt f0 -> f1, tắt dần. */
  note({ f, to = f, t = 0, len = 0.3, vol = 0.1, type = 'sine', attack = 0.01, pan = 0, hold = 0 }) { vol *= 1.6;
    const a = this.ac, s = a.currentTime + 0.02 + t, o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(f, s); if (to !== f) o.frequency.exponentialRampToValueAtTime(to, s + len); g.gain.setValueAtTime(0.0001, s); g.gain.linearRampToValueAtTime(vol, s + attack); if (hold) g.gain.setValueAtTime(vol, s + attack + hold); g.gain.exponentialRampToValueAtTime(0.0001, s + Math.max(len, attack + hold + 0.03)); o.connect(g);
    const p = a.createStereoPanner?.(); if (p) { p.pan.value = pan; g.connect(p).connect(this.wall); } else g.connect(this.wall); o.start(s); o.stop(s + len + 0.1); o.onended = () => { g.disconnect(); p?.disconnect(); };
  }
  /** Gọi fn trung bình mỗi `gap` giây, thưa dần khi lớp tiếng nhỏ. */
  every(id, dt, gap, w, fn) { if (w < 0.08) return; this.wait[id] = (this.wait[id] ?? gap * (0.2 + 0.5 * Math.random())) - dt * (0.4 + 0.6 * w); if (this.wait[id] <= 0) { this.wait[id] = gap * (0.6 + Math.random() * 0.8); fn(w); } }
  update(dt, { x, z, night, inside, gates = 0, train = 0 }) {
    if (!this.ac || this.ac.state !== 'running') return; const a = this.ac, now = a.currentTime, r = Math.random, m = mixAt(x, z, night), pan = () => r() * 1.4 - 0.7;
    this.out.gain.setTargetAtTime(VOL[this.level] * (inside ? 0.45 : 1) * 1.3, now, 0.4); this.wall.frequency.setTargetAtTime(inside ? 1100 : 16000, now, 0.3); m.train = train; for (const [id, , ks] of SOUNDS) if (this.off.has(id)) for (const k of ks) m[k] = 0; if (this.off.has('train')) gates = 0; this.mix = m;
    for (const [k, gs] of Object.entries(this.bed)) for (const g of gs) g.gain.setTargetAtTime(m[k] * 0.62, now, 0.5);
    this.every('bird', dt, 2.6, m.birds, w => { const p = pan(), f = 2300 + r() * 1700, v = 0.05 * w; for (let i = 0, n = 2 + Math.floor(r() * 4); i < n; i++) this.note({ f: f * (1 + r() * 0.12), to: f * (r() < 0.5 ? 1.35 : 0.78), t: i * 0.13, len: 0.09, vol: v, pan: p }); });
    this.every('uguisu', dt, 17, m.birds, w => { const p = pan(), v = 0.07 * w; this.note({ f: 1080, to: 1100, len: 1, hold: 0.75, attack: 0.25, vol: v, pan: p }); this.note({ f: 1500, to: 2500, t: 1.02, len: 0.12, vol: v, pan: p }); this.note({ f: 2700, to: 1700, t: 1.17, len: 0.14, vol: v, pan: p }); this.note({ f: 1500, to: 2100, t: 1.34, len: 0.3, vol: v, pan: p }); }); // chim oanh Nhật
    this.every('leaf', dt, 3.4, m.leaves, w => { const p = pan(); for (let i = 0, n = 5 + Math.floor(r() * 7); i < n; i++) this.note({ f: 2600 + r() * 3800, to: 1500 + r() * 1500, t: i * 0.06 + r() * 0.05, len: 0.03 + r() * 0.03, vol: 0.012 * w, type: 'square', attack: 0.002, pan: p }); }); // lá khô chạm nhau
    if (m.train > 0.1 && (this.clack = (this.clack ?? 0) - dt) <= 0) { this.clack = 0.62; for (const t of [0, 0.13]) this.note({ f: 190, to: 90, t, len: 0.08, vol: 0.13 * m.train, type: 'triangle', attack: 0.002 }); } // bánh tàu qua mối ray
    if (m.train > 0.25 && !this.horned) { this.horned = true; for (const f of [440, 554]) this.note({ f, len: 1.1, hold: 0.7, attack: 0.06, vol: 0.05 * m.train, type: 'triangle' }); } else if (m.train < 0.05) this.horned = false;
    this.every('gull', dt, 6.5, m.gulls, w => { const p = pan(); for (let i = 0, n = 2 + Math.floor(r() * 3); i < n; i++) { this.note({ f: 1250 + r() * 120, to: 760, t: i * 0.34, len: 0.28, vol: 0.034 * w, type: 'sawtooth', attack: 0.05, pan: p }); this.note({ f: 1900, to: 1200, t: i * 0.34, len: 0.26, vol: 0.032 * w, attack: 0.05, pan: p }); } });
    this.every('cricket', dt, 1.1, m.crickets, w => { const p = pan(), f = 4100 + Math.floor(r() * 3) * 260; for (let i = 0; i < 9; i++) this.note({ f, t: i * 0.055, len: 0.045, vol: 0.02 * w, attack: 0.012, pan: p }); });
    this.every('furin', dt, 5, m.town, w => { const p = pan(), f = 2350 + r() * 900; for (const [k, v] of [[1, 0.05], [2.76, 0.022], [5.4, 0.008]]) this.note({ f: f * k, len: 2.2 / k ** 0.4, vol: v * w, attack: 0.002, pan: p }); });
    this.every('koto', dt, 11, m.music, w => { let i = Math.floor(r() * 5); const p = pan() * 0.5; for (let k = 0, t = 0, n = 4 + Math.floor(r() * 4); k < n; k++) { for (const [q, v] of [[1, 0.06], [2, 0.025], [3, 0.012]]) this.note({ f: IN[i] * q, t, len: 1.8 / q, vol: v * w, type: q === 1 ? 'triangle' : 'sine', attack: 0.004, pan: p }); i = Math.max(0, Math.min(7, i + [-2, -1, 1, 1, 2][Math.floor(r() * 5)])); t += [0.3, 0.45, 0.6][Math.floor(r() * 3)]; } });
    this.every('temple', dt, 32, m.temple, w => { for (const [k, v, l] of [[1, 0.2, 7], [2.02, 0.1, 5], [2.74, 0.07, 3.4], [4.1, 0.04, 1.8]]) this.note({ f: 98 * k, len: l, vol: v * w, attack: 0.012 }); });
    if (!night) this.every('school', dt, 75, m.school * (0.5 + 0.5 * by(x, z, SCHOOL_COURT, 40)), w => { [[659.3, 0], [523.3, 0.7], [587.3, 1.4], [392, 2.1], [392, 3.5], [587.3, 4.2], [659.3, 4.9], [523.3, 5.6]].forEach(([f, t]) => { this.note({ f, t, len: 1.7, vol: 0.055 * w, attack: 0.01 }); this.note({ f: f * 2, t, len: 1.1, vol: 0.018 * w }); }); });
    this.every('horn', dt, 70, m.sea * (x > 50 ? 1 : 0.4), w => { for (const f of [146, 184]) this.note({ f, len: 2.2, hold: 1.4, attack: 0.25, vol: 0.045 * w, type: 'triangle', pan: -0.3 }); });
    if (gates > 0.05 && (this.phase -= dt) <= 0) { this.phase = 0.42; this.flip = !this.flip; const f = this.flip ? 705 : 748; for (const [k, v] of [[1, 0.07], [2.4, 0.03]]) this.note({ f: f * k, len: 0.36, vol: v * gates, attack: 0.003 }); } // chắn tàu: keng keng
  }
}

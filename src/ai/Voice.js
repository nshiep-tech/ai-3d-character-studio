// Nghe (nhận dạng giọng nói) và nói (đọc văn bản) bằng khả năng có sẵn của trình duyệt.
const SR = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null;
export const splitSpeech = t => (t.match(/[^.!?]+[.!?]*/g) ?? [t]).map(s => s.trim()).filter(Boolean);
/** Chia câu trả lời thành tối đa vài đoạn để đoạn đầu phát sớm mà không tốn nhiều lượt gọi. */
export const chunkSpeech = (t, n = 170) => { const o = []; for (const s of splitSpeech(t)) { const l = o.length - 1; if (l >= 0 && o[l].length + s.length < n) o[l] += ' ' + s; else o.push(s); } return o; };
/** WAV có đầu RIFF thì để trình duyệt giải mã; PCM trần 16 bit thì tự đổi. */
export function pcmToFloat(bytes) { const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), f = new Float32Array(bytes.byteLength >> 1); for (let i = 0; i < f.length; i++) f[i] = v.getInt16(i * 2, true) / 32768; return f; }
export class Voice {
  constructor(on) { this.on = on; this.sound = true; this.hands = false; this.listening = false; this.speaking = false; this.voice = null; this.job = 0; this.canListen = !!SR; this.syn = typeof speechSynthesis !== 'undefined' ? speechSynthesis : null; const f = () => { this.voice = this.syn?.getVoices().find(v => /^vi([-_]|$)/i.test(v.lang)) ?? null; }; f(); this.syn?.addEventListener?.('voiceschanged', f); this.find = f; }
  /**
   * Mở âm thanh. Gọi trong mọi sự kiện chạm hoặc bấm: trình duyệt điện thoại chỉ cho phép sau khi ngón tay nhấc lên, và có thể tắt lại khi chuyển ứng dụng.
   */
  unlock() {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* chỉ có trên Safari mới */ } // iPhone: vẫn phát khi gạt nút im lặng
    try { this.ac ??= new (window.AudioContext || window.webkitAudioContext)(); if (this.ac.state !== 'running') { const p = this.ac.resume(); p?.then?.(() => { if (this.ac.state === 'running') this.on.audio?.(true); }, () => {}); const b = this.ac.createBuffer(1, 1, 22050), s = this.ac.createBufferSource(); s.buffer = b; s.connect(this.ac.destination); s.start(0); } } catch { /* máy không có âm thanh */ }
    if (this.syn && !this.primed && !this.speaking && (navigator.userActivation?.isActive ?? true)) { this.primed = true; try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; this.syn.speak(u); } catch { /* bỏ qua */ } }
  }
  /** Chờ âm thanh mở, không chờ quá `ms`. */
  async _awake(ms = 700) { if (!this.ac) return false; if (this.ac.state === 'running') return true; await Promise.race([Promise.resolve(this.ac.resume()).catch(() => {}), new Promise(r => setTimeout(r, ms))]); return this.ac.state === 'running'; }
  /** Có thể đọc bằng giọng máy: có giọng Việt, hoặc máy chưa chịu liệt kê giọng (hay gặp trên Android). */
  get canSpeak() { return !!this.syn && (!!this.voice || this.syn.getVoices().length === 0); }
  /** Vì sao chưa nghe thấy tiếng. */
  why() { if (!this.sound) return 'Tiếng nói đang tắt.'; if (this.ac && this.ac.state !== 'running') return 'Trình duyệt đang chặn âm thanh. Hãy chạm vào màn hình một lần.'; if (!this.synth?.ready() && !this.canSpeak) return 'Máy chưa có giọng đọc tiếng Việt và chưa kết nối khóa Gemini, nên chỉ hiện phụ đề.'; return ''; }
  tone(f = 660, d = 0.12, v = 0.05) { if (!this.sound || !this.ac) return; const o = this.ac.createOscillator(), g = this.ac.createGain(), t = this.ac.currentTime; o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(1e-4, t + d); o.connect(g).connect(this.ac.destination); o.start(); o.stop(t + d); }
  step(run) { if (!this.sound || !this.ac) return; const a = this.ac, n = Math.floor(a.sampleRate * 0.07), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3; const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); s.buffer = b; f.type = 'lowpass'; f.frequency.value = 480 + Math.random() * 160; g.gain.value = run ? 0.16 : 0.09; s.connect(f).connect(g).connect(a.destination); s.start(); }
  /** Âm lượng tức thời 0..1 khi dùng giọng Gemini; null khi dùng giọng máy. */
  level() { if (!this.speaking || !this.cloud) return null; if (!this.src) return 0; const d = this.wave ??= new Uint8Array(this.an.fftSize); this.an.getByteTimeDomainData(d); let s = 0; for (const x of d) s += ((x - 128) / 128) ** 2; return Math.min(1, Math.sqrt(s / d.length) * 5.5); }
  async _buffer(text) {
    const k = `${this.synth.id()}|${text}`, c = (this.cache ??= new Map()); if (c.has(k)) return c.get(k); const { bytes, mime } = await this.synth.make(text); let b;
    if (bytes[0] === 82 && bytes[1] === 73 && bytes[2] === 70 && bytes[3] === 70) b = await this.ac.decodeAudioData(bytes.slice().buffer); else { const f = pcmToFloat(bytes); b = this.ac.createBuffer(1, f.length, +(mime.match(/rate=(\d+)/)?.[1] ?? 24000)); b.copyToChannel(f, 0); }
    c.set(k, b); if (c.size > 40) c.delete(c.keys().next().value); return b;
  }
  _play(b) { return new Promise(r => { if (!this.an) { this.an = this.ac.createAnalyser(); this.an.fftSize = 512; this.an.connect(this.ac.destination); } const s = this.src = this.ac.createBufferSource(), t = setTimeout(() => s.onended?.(), b.duration * 1000 + 2500); s.buffer = b; s.connect(this.an); s.onended = () => { clearTimeout(t); s.onended = null; if (this.src === s) this.src = null; r(); }; s.start(); }); }
  /** Giọng Gemini: tạo đoạn sau trong lúc phát đoạn trước. Trả về phần chưa đọc được nếu lỗi. */
  async _cloud(text, id) {
    const parts = chunkSpeech(text); if (!await this._awake()) return text; let next = this._buffer(parts[0]); next.catch(() => {});
    for (let i = 0; i < parts.length; i++) { let b; try { b = await next; } catch (e) { if (id === this.job) this.synth.fail(e); return parts.slice(i).join(' '); } if (id !== this.job) return ''; if (i + 1 < parts.length) { next = this._buffer(parts[i + 1]); next.catch(() => {}); } await this._play(b); if (id !== this.job) return ''; }
    return '';
  }
  /** Đọc câu trả lời. Không có giọng tiếng Việt hoặc đã tắt tiếng thì vẫn hiện phụ đề và cử động môi theo độ dài câu. */
  async say(text) {
    const id = ++this.job; this.syn?.cancel(); this._pause(); if (!this.voice) this.find(); this.speaking = true; this.cloud = !!(this.sound && this.ac && this.synth?.ready()); this.on.speak(true, text); if (this.cloud) { text = await this._cloud(text, id); if (id !== this.job) return; this.cloud = false; }
    if (text) for (const s of splitSpeech(text)) { if (id !== this.job) return; await (this.sound && this.canSpeak ? this._utter(s) : new Promise(r => setTimeout(r, 350 + s.length * 58))); }
    if (id !== this.job) return; this.speaking = false; const w = this.why(); if (w) this.on.mute?.(w); this.on.speak(false, text); if (this.hands) setTimeout(() => this.hands && !this.speaking && this.listen(), 250);
  }
  _utter(s) { return new Promise(r => { const u = new SpeechSynthesisUtterance(s); if (this.voice) u.voice = this.voice; u.lang = this.voice?.lang ?? 'vi-VN'; u.onstart = () => { this.spoke = true; }; u.rate = 1.03; u.pitch = 1.08; const t = setTimeout(r, 2500 + s.length * 160); u.onend = u.onerror = () => { clearTimeout(t); r(); }; this.utter = u; setTimeout(() => { this.syn.resume?.(); this.syn.speak(u); }, this.syn.speaking || this.syn.pending ? 120 : 30); }); }
  hush() { this.job++; this.cloud = false; const s = this.src; this.src = null; if (s) { const f = s.onended; s.onended = null; try { s.stop(); } catch { /* đã dừng */ } f?.(); } this.syn?.cancel(); if (this.speaking) { this.speaking = false; this.on.speak(false, ''); } }
  toggle() { if (this.listening || this.hands) { this.setHands(false); this._pause(); } else { this.hush(); this.listen(); } }
  setHands(v) { this.hands = v && this.canListen; this.on.hands(this.hands); if (this.hands && !this.listening && !this.speaking) this.listen(); if (!v) this._pause(); return this.hands; }
  _pause() { const r = this.rec; this.rec = null; if (r) { r.onend = r.onresult = r.onerror = null; try { r.abort(); } catch { /* đã dừng */ } } if (this.listening) { this.listening = false; this.on.listen(false); } }
  listen() {
    if (!SR) { this.on.error('Trình duyệt này chưa hỗ trợ nghe giọng nói. Hãy dùng Chrome, Edge hoặc Safari, hoặc gõ câu.'); return false; } this._pause();
    const r = this.rec = new SR(); r.lang = 'vi-VN'; r.interimResults = true; r.maxAlternatives = 1; r.continuous = false; let heard = '';
    r.onresult = e => { let s = '', fin = false; for (const x of e.results) { s += x[0].transcript; fin = x.isFinal; } heard = s.trim(); this.on.hear(heard, false); if (fin) { this._pause(); if (heard) this.on.hear(heard, true); } };
    r.onerror = e => { const m = { 'not-allowed': 'Trang chưa được phép dùng micro. Hãy cho phép micro trong cài đặt trình duyệt.', 'service-not-allowed': 'Trình duyệt đang chặn nhận dạng giọng nói.', network: 'Nhận dạng giọng nói cần có mạng.', 'audio-capture': 'Không tìm thấy micro.', 'language-not-supported': 'Máy này chưa hỗ trợ nghe tiếng Việt.' }[e.error]; if (m) { this.setHands(false); this._pause(); this.on.error(m); } else if (e.error === 'no-speech' && !this.hands) { this._pause(); this.on.error('Mình chưa nghe thấy gì. Bấm micro và nói lại nhé.'); } };
    r.onend = () => { if (this.rec !== r) return; this.rec = null; this.listening = false; this.on.listen(false); if (heard) this.on.hear(heard, true); else if (this.hands && !this.speaking) setTimeout(() => this.hands && !this.speaking && !this.listening && this.listen(), 400); };
    try { r.start(); this.listening = true; this.on.listen(true); this.tone(); return true; } catch { this._pause(); this.on.error('Chưa bật được micro. Bạn thử lại nhé.'); return false; }
  }
}

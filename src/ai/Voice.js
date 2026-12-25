// Nghe (nhận dạng giọng nói) và nói (đọc văn bản) bằng khả năng có sẵn của trình duyệt.
const SR = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null;
export const splitSpeech = t => (t.match(/[^.!?]+[.!?]*/g) ?? [t]).map(s => s.trim()).filter(Boolean);
export class Voice {
  constructor(on) { this.on = on; this.sound = true; this.hands = false; this.listening = false; this.speaking = false; this.voice = null; this.job = 0; this.canListen = !!SR; this.syn = typeof speechSynthesis !== 'undefined' ? speechSynthesis : null; const f = () => { this.voice = this.syn?.getVoices().find(v => /^vi([-_]|$)/i.test(v.lang)) ?? null; }; f(); this.syn?.addEventListener?.('voiceschanged', f); this.find = f; }
  /** iOS chỉ cho phát tiếng sau khi người dùng chạm; gọi hàm này trong sự kiện chạm. */
  unlock() { if (this.ok) return; this.ok = true; try { this.ac = new (window.AudioContext || window.webkitAudioContext)(); this.ac.resume?.(); if (this.syn && !this.speaking) { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; this.syn.speak(u); } } catch { /* máy không có âm thanh */ } }
  tone(f = 660, d = 0.12, v = 0.05) { if (!this.sound || !this.ac) return; const o = this.ac.createOscillator(), g = this.ac.createGain(), t = this.ac.currentTime; o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(1e-4, t + d); o.connect(g).connect(this.ac.destination); o.start(); o.stop(t + d); }
  step(run) { if (!this.sound || !this.ac) return; const a = this.ac, n = Math.floor(a.sampleRate * 0.07), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3; const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); s.buffer = b; f.type = 'lowpass'; f.frequency.value = 480 + Math.random() * 160; g.gain.value = run ? 0.16 : 0.09; s.connect(f).connect(g).connect(a.destination); s.start(); }
  /** Đọc câu trả lời. Không có giọng tiếng Việt hoặc đã tắt tiếng thì vẫn hiện phụ đề và cử động môi theo độ dài câu. */
  async say(text) {
    const id = ++this.job; this.syn?.cancel(); this._pause(); if (!this.voice) this.find(); this.speaking = true; this.on.speak(true, text);
    for (const s of splitSpeech(text)) { if (id !== this.job) return; await (this.sound && this.voice ? this._utter(s) : new Promise(r => setTimeout(r, 350 + s.length * 58))); }
    if (id !== this.job) return; this.speaking = false; this.on.speak(false, text); if (this.hands) setTimeout(() => this.hands && !this.speaking && this.listen(), 250);
  }
  _utter(s) { return new Promise(r => { const u = new SpeechSynthesisUtterance(s); u.voice = this.voice; u.lang = this.voice.lang; u.rate = 1.03; u.pitch = 1.08; const t = setTimeout(r, 2500 + s.length * 160); u.onend = u.onerror = () => { clearTimeout(t); r(); }; this.utter = u; this.syn.speak(u); }); }
  hush() { this.job++; this.syn?.cancel(); if (this.speaking) { this.speaking = false; this.on.speak(false, ''); } }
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

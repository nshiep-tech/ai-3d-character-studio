// Nhiệm vụ "Ngày đầu ở ICTU": năm bước, mỗi bước là một việc làm được thật; xong thì mở cửa sân thượng C1. Lưu trong trình duyệt.
export const KEY = 'the-gioi-2:hanh-trinh';
export const PETALS = [[-62.3, -24.5], [-41.2, 29.3], [-8, 42.6], [46.7, 22], [-90, 34], [64, 40.5], [-47.5, 70], [30, -33.2], [-70, 24], [52.5, -4]];
export const STEPS = [
  { id: 'tin', text: 'Đọc bảng tin trên đường từ cổng vào', at: [-53.6, 55] },
  { id: 'mai', text: 'Hỏi chuyện Mai Anh đang đọc sách bên hồ', at: [-40.9, -6.4] },
  { id: 'anh', text: 'Chụp ba góc đẹp: bờ hồ, sân trường, hành lang tầng 5', need: 3 },
  { id: 'hoa', text: 'Nhặt năm bông phượng rơi quanh trường', need: 5 },
  { id: 've', text: 'Kể lại cho Mai Anh nghe', at: [-40.9, -6.4] },
];
export const SHOOT = { ho: [-44, 33, 9], san: [-66, 22, 12], 'hanh-lang': [12, -41.3, 14] };
export class Quest {
  constructor(store) { this.store = store; this.s = { step: 0, shots: [], got: [] }; try { const q = JSON.parse(store.getItem(KEY)); if (q && Number.isInteger(q.step) && Array.isArray(q.shots) && Array.isArray(q.got)) this.s = { ...this.s, ...q }; } catch { /* chuỗi hỏng thì bắt đầu lại */ } }
  save(more) { Object.assign(this.s, more); try { this.store.setItem(KEY, JSON.stringify(this.s)); return true; } catch { return false; } }
  get done() { return this.s.step >= STEPS.length; } get now() { return STEPS[this.s.step] ?? null; }
  /** Dòng hiện trên màn hình. */
  get line() { const n = this.now; if (!n) return null; const c = n.id === 'anh' ? this.s.shots.length : n.id === 'hoa' ? Math.min(5, this.s.got.length) : null; return n.text + (c === null ? '' : ` (${c}/${n.need})`); }
  _next() { const n = this.now; if (n?.id === 'anh' && this.s.shots.length < 3 || n?.id === 'hoa' && this.s.got.length < 5) { this.save(); return false; } this.s.step++; if (this.now?.id === 'hoa' && this.s.got.length >= 5) this.s.step++; this.save(); return true; }
  read() { return this.now?.id === 'tin' && this._next(); }
  talk(who) { return who === 'mai' && /^(mai|ve)$/.test(this.now?.id) && this._next(); }
  photo(x, z, y) { if (this.now?.id !== 'anh') return null; for (const [k, [a, b, r]] of Object.entries(SHOOT)) if (!this.s.shots.includes(k) && Math.hypot(x - a, z - b) < r && (k === 'hanh-lang') === (y > 12)) { this.s.shots.push(k); this._next(); return k; } return null; }
  pick(i) { if (this.s.got.includes(i)) return false; this.s.got.push(i); this.now?.id === 'hoa' ? this._next() : this.save(); return true; }
}

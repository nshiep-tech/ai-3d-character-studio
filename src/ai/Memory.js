// Trí nhớ dài hạn của nhân vật, lưu trên máy người dùng: điều cần nhớ và vài lượt trò chuyện gần nhất.
import { strip } from './CommandParser.js';
const SECRET = /AIza[\w-]{10}|\d[\d .-]{7,}\d|mật khẩu|mat khau|password|mã pin|\botp\b|khóa api|api key|số thẻ|căn cước|cccd|cmnd|hộ chiếu/i;
// Câu "không biết" của bộ não có sẵn: không giữ, kẻo Gemini đọc lại rồi bắt chước.
const CANNED = /^(Câu này mình chưa biết trả lời|Mình chưa hiểu ý này|Mình không nối mạng để tra|Bạn có thể bảo mình đi đến bảng)|^(Không kết nối được|Đã hết lượt miễn phí của|Khóa) ?Gemini|^Gemini (báo lỗi|trả lời (quá lâu|sai)|từ chối|chưa cho phép)/;
const STOP = new Set('la va co khong gi cua minh ban toi anh em chi rang thi ma duoc cho voi nhung cac mot nay do hay da dang se roi nhe a oi ve nho'.split(' '));
const words = s => strip(s).split(/[ .,]+/).filter(w => w.length > 1 && !STOP.has(w));
export class Memory {
  constructor(store = null) { this.store = store; let o = {}; try { o = JSON.parse(store?.get('mem') || '{}'); } catch { /* dữ liệu hỏng: bắt đầu lại */ } this.facts = (Array.isArray(o.f) ? o.f : []).filter(x => typeof x === 'string').slice(0, 40); this.log = (Array.isArray(o.l) ? o.l : []).filter(x => ['user', 'model'].includes(x?.[0]) && typeof x[1] === 'string').slice(-24); const L = this.log; this.log = L.filter((x, i) => !CANNED.test(x[1]) && !(x[0] === 'user' && L[i + 1]?.[0] === 'model' && CANNED.test(L[i + 1][1]))); this.on = null; }
  save() { this.store?.set('mem', JSON.stringify({ f: this.facts, l: this.log })); this.on?.(); }
  /** Ghi một điều. Trả về 'ok' | 'dup' | 'secret' | 'empty'. */
  add(text) {
    const t = String(text ?? '').replace(/\s+/g, ' ').trim().replace(/[.!]+$/, '').slice(0, 160); if (t.length < 3) return 'empty'; if (SECRET.test(t)) return 'secret';
    const w = words(t), i = this.facts.findIndex(f => { const a = words(f), n = a.filter(x => w.includes(x)).length; return n && n / Math.max(a.length, w.length) >= 0.75; }); if (i >= 0) { const same = strip(this.facts[i]) === strip(t); this.facts.splice(i, 1); this.facts.push(t); this.save(); return same ? 'dup' : 'ok'; }
    this.facts.push(t); if (this.facts.length > 40) this.facts.shift(); this.save(); return 'ok';
  }
  remove(i) { this.facts.splice(i, 1); this.save(); }
  /** Quên điều khớp nhất với câu nói. */
  forget(q) { const w = words(q); let b = -1, s = 0; this.facts.forEach((f, i) => { const n = words(f).filter(x => w.includes(x)).length; if (n > s) { s = n; b = i; } }); if (b < 0) return null; const [f] = this.facts.splice(b, 1); this.save(); return f; }
  find(q) { const w = words(q); return this.facts.map(f => [words(f).filter(x => w.includes(x)).length, f]).filter(x => x[0]).sort((a, b) => b[0] - a[0]).map(x => x[1]); }
  turn(role, text) { if (SECRET.test(text)) return; this.log.push([role, text.slice(0, 700)]); while (this.log.length > 24 || this.log[0]?.[0] === 'model') this.log.shift(); this.save(); }
  clear() { this.facts = []; this.log = []; this.save(); }
}

import { me } from './Me.js';
import { BED } from '../environment/Space.js';
// Bộ não hội thoại chạy ngay trên máy: hiểu câu nói, nhớ tên và chủ đề, trả lời kèm hành động. Không gọi mạng.
import { strip, parseCommand, isOrder, isQuestion } from './CommandParser.js';
import { FACTS, QUIZ, JOKES } from './Knowledge.js';
const W = { khong: 0, mot: 1, hai: 2, ba: 3, bon: 4, nam: 5, lam: 5, sau: 6, bay: 7, tam: 8, chin: 9 };
const fmt = n => (Math.round(n * 1000) / 1000).toLocaleString('vi-VN', { maximumFractionDigits: 3 });
/** Đổi số đọc bằng chữ (0 đến 99) sang chữ số. */
export function digits(t) {
  return t.replace(/\b(?:(mot|hai|ba|bon|nam|sau|bay|tam|chin) )?muoi(?: (mot|hai|ba|bon|tu|nam|lam|sau|bay|tam|chin))?\b/g, (_, a, b) => String((a ? W[a] : 1) * 10 + (b ? (b === 'tu' ? 4 : W[b]) : 0))).replace(/\b(khong|mot|hai|ba|bon|nam|sau|bay|tam|chin)\b(?= (cong|tru|nhan|chia|von|vol|om|ohm|ampe)\b)|(?<=\b(cong|tru|nhan|chia|chia cho|nhan voi) )(khong|mot|hai|ba|bon|nam|sau|bay|tam|chin)\b/g, m => String(W[m]));
}
/** Tính biểu thức + - * / với thứ tự ưu tiên, không dùng eval. */
export function calc(raw) {
  let t = raw.toLowerCase().normalize('NFC').replace(/(\d),(\d)/g, '$1.$2').replace(/[×✕]/g, '*').replace(/÷/g, '/').replace(/(\d)\s*x\s*(?=\d)/g, '$1*').replace(/(\d)\s*([+*/-])\s*(?=\d)/g, '$1 @$2 ');
  t = t.replace(/@\+/g, ' cong ').replace(/@-/g, ' tru ').replace(/@\*/g, ' nhan ').replace(/@\//g, ' chia '); t = digits(strip(t)).replace(/\bnhan voi\b/g, 'nhan').replace(/\bchia cho\b/g, 'chia');
  const m = t.match(/\d+(?:\.\d+)?(?: +(?:cong|tru|nhan|chia) +\d+(?:\.\d+)?)+/); if (!m) return null;
  const k = m[0].split(/ +/); let sum = 0, cur = +k[0], sg = 1;
  for (let i = 1; i < k.length; i += 2) { const o = k[i], v = +k[i + 1]; if (o === 'nhan') cur *= v; else if (o === 'chia') { if (!v) return NaN; cur /= v; } else { sum += sg * cur; sg = o === 'cong' ? 1 : -1; cur = v; } }
  return sum + sg * cur;
}
const num = (t, u) => { const m = t.match(new RegExp(`(\\d+(?:\\.\\d+)?)\\s*(k|ki lo|kilo|m|mili|mi li)?\\s*(?:${u})\\b`)); return m ? +m[1] * (/^k/.test(m[2] ?? '') ? 1e3 : /^m/.test(m[2] ?? '') ? 1e-3 : 1) : null; };
/** Bài toán định luật Ôm: cho hai đại lượng, tính đại lượng còn lại. */
export function ohm(raw) {
  const t = digits(strip(raw.replace(/Ω/g, ' ohm ').replace(/(\d),(\d)/g, '$1.$2'))), U = num(t, 'von|vol|volt|v'), R = num(t, 'om|ohm'), I = num(t, 'ampe|am pe|a');
  if (U != null && R) { const i = U / R; return `Dòng điện bằng ${fmt(U)} chia ${fmt(R)}, tức là ${i < 0.1 ? `${fmt(i * 1000)} mili ampe` : `${fmt(i)} ampe`}.`; }
  if (U != null && I) return `Điện trở bằng ${fmt(U)} chia ${fmt(I)}, tức là ${fmt(U / I)} ôm.`; if (R != null && I != null) return `Điện áp bằng ${fmt(R)} nhân ${fmt(I)}, tức là ${fmt(R * I)} vôn.`; return null;
}
const vn = (d, o) => new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', ...o }).format(d);
const A = (type, p = {}) => ({ type, ...p });
export class Brain {
  constructor({ mem = null, store = null, now = () => new Date(), rnd = Math.random } = {}) { this.now = now; this.mem = mem; this.rnd = rnd; this.store = store; this.name = store?.get('name') || ''; this.last = {}; this.quiz = null; this.score = 0; this.turns = 0; this.topic = null; }
  pick(k, a) { let i = Math.floor(this.rnd() * a.length); if (a.length > 1 && i === this.last[k]) i = (i + 1) % a.length; this.last[k] = i; return a[i]; }
  get you() { return this.name || 'bạn'; }
  setName(n) { this.name = n; this.store?.set('name', n); }
  /** online = true: có Gemini. Chỉ giữ lại an toàn, trí nhớ, đố vui, phép tính gọn và lệnh ngắn; mọi câu khác đánh dấu open để Gemini trả lời, câu có sẵn chỉ để dự phòng. */
  reply(raw, online = false) {
    if (online && this.quiz && isQuestion(raw)) this.quiz = null; const r = this._reply(raw); if (!online) return r; this.askName = false; const n = strip(raw).split(' ').length;
    const local = r.cmd ? isOrder(raw) : r.fix ? !(r.fix === 'name' && n > 7) : calc(raw) !== null && n <= 9 && strip(raw).replace(/\b(cong|tru|nhan|chia|voi|cho|bang|may|bao|nhieu|muoi|mot|hai|ba|bon|nam|sau|bay|tam|chin|x)\b|[\d.,]+/g, '').trim().split(/ +/).filter(Boolean).length <= 2; return { ...r, open: !local };
  }
  /** Trả về { say, act, mood }: câu nói, danh sách hành động, biểu cảm. */
  _reply(raw) {
    const t = strip(raw), nfc = raw.normalize('NFC'), dia = /[^\x00-\x7f]/.test(nfc), V = (s, r) => (dia ? new RegExp(`(?<!\\p{L})(?:${s})(?!\\p{L})`, 'iu').test(nfc) : r.test(t)), K = (say, act = [], mood = 'smile', fix = true) => ({ say, act, mood, fix }), has = r => r.test(t), R = (say, act = [], mood = 'smile') => ({ say, act, mood }), O = (...a) => ({ ...R(...a), open: true }); this.turns++; if (!t) return R('Mình chưa nghe rõ. Bạn nói lại giúp mình nhé.', [], 'neutral');
    if (has(/\b(tu sat|muon chet|khong muon song|tu lam dau minh)\b/) || V('tự tử|tự hại|chán sống|kết liễu', /\b(tu tu|tu hai|chan song|ket lieu)\b/)) return K(`Mình rất tiếc khi ${this.you} đang phải chịu đựng như vậy. Mình chỉ là nhân vật ảo nên không giúp được đủ. ${this.you[0].toUpperCase() + this.you.slice(1)} hãy gọi ngay cho một người thân tin cậy. Nếu đang gặp nguy hiểm, hãy gọi 115.`, [], 'serious');
    // --- đang đố
    if (this.quiz && !has(/\b(dung lai|thoi|nghi|khong choi)\b/)) { const q = this.quiz; this.quiz = null; if (q.a.test(t)) { this.score++; return K(`Chính xác! Đáp án là ${q.s}. ${this.you[0].toUpperCase() + this.you.slice(1)} được ${this.score} điểm rồi. Nói "đố tiếp" để chơi câu nữa nhé.`, [A('clap')]); } if (!parseCommand(raw).intents.length) return K(`Chưa đúng. Đáp án là ${q.s}. Không sao, nói "đố tiếp" để thử câu khác nhé.`, [A('shake')], 'neutral'); }
    else if (this.quiz) { this.quiz = null; return K('Được, mình dừng trò đố ở đây nhé.', [A('nod')]); }
    if (V('đố tiếp|đố vui|đố (?:mình|tôi|anh|em|chị)|câu đố|kiểm tra kiến thức', /\b(do tiep|do vui|cau do|kiem tra kien thuc)\b/)) { this.quiz = this.pick('quiz', QUIZ); return K(`Câu hỏi đây. ${this.quiz.q}`, [A('think')]); }
    // --- trí nhớ dài hạn
    if (this.mem) {
      const M = this.mem, N = raw.normalize('NFC').trim(), k = N.match(/(?:hãy |em |bạn |linh )?(?:nhớ|ghi nhớ)(?: giúp| hộ| cho)?(?: (?:mình|anh|em|tôi|chị))?(?: (?:rằng|là|nhé))\s*[:,]?\s+(.{3,})/iu) ?? N.match(/^(?:hãy |em |linh )?(?:nhớ|ghi nhớ) (?:giúp|hộ)(?: (?:mình|anh|em|tôi|chị))?\s*[:,]?\s*(.{3,})/iu);
      if (has(/\b(quen het|xoa (het )?tri nho|xoa bo nho)\b/)) { M.clear(); this.setName(''); return { ...K('Mình đã quên hết những điều đã nhớ.', [A('nod')]), wipe: true }; }
      const fg = N.match(/quên (?:chuyện|việc|điều|rằng|là)\s+(.+?)(?: đi| nhé)?[.!]?$/iu); if (fg) { const f = M.forget(fg[1]); return K(f ? `Mình đã quên điều này: ${f}.` : 'Mình không thấy điều đó trong trí nhớ.', [A(f ? 'nod' : 'shrug')]); }
      if (k && !/\?$/.test(N) && !has(/\b(co nho|nho khong|nho gi)\b/)) { const r = M.add(k[1][0].toUpperCase() + k[1].slice(1)); return K(r === 'secret' ? 'Điều này có vẻ là thông tin bí mật nên mình không lưu, để giữ an toàn cho bạn.' : r === 'dup' ? 'Điều này mình nhớ rồi.' : `Mình nhớ rồi: ${k[1].replace(/[.!]+$/, '')}.`, [A(r === 'secret' ? 'shake' : 'nod')]); }
      if (has(/\b(nho gi|nho nhung gi|biet gi) ve (minh|toi|anh|em|chi)\b/)) return R(M.facts.length || this.name ? `${this.name ? `Bạn là ${this.name}. ` : ''}${M.facts.length ? `Mình nhớ: ${M.facts.slice(-4).join('; ')}.` : ''}` : 'Mình chưa nhớ điều gì về bạn. Bạn nói "nhớ giúp mình rằng" rồi thêm điều cần nhớ nhé.', [A('think')]);
      const own = N.match(/^(?:mình|tôi|anh|em|chị) (?:rất )?((?:thích|ghét|đang học|đang làm|đang nghiên cứu|dạy|muốn học|sắp thi) .{2,100})$/iu); if (own && !/\?$/.test(N) && !has(/\b(gi|nao|khong)\b/)) M.add(own[1][0].toUpperCase() + own[1].slice(1));
      if (has(/\b(minh|toi|anh|em|chi) (thich|ghet|dang hoc|dang lam|dang nghien cuu|day|sap thi) (gi|mon gi|mon nao|cai gi)\b/)) { const f = M.find(t.replace(/\b(gi|nao|mon)\b/g, ''))[0]; if (f) return R(`Mình nhớ bạn từng nói: ${f}.`, [A('nod')]); }
    }
    // --- tên và trí nhớ
    if (has(/\b(quen ten|xoa ten)\b/)) { this.setName(''); return K('Mình đã xóa tên bạn khỏi trình duyệt này.', [A('nod')]); }
    if (has(/\b(ten (toi|minh|anh|em|chi|tui) la gi|nho ten|biet (toi|minh|anh|em|chi) la ai)\b/)) return R(this.name ? `Mình nhớ chứ, bạn là ${this.name}.` : 'Bạn chưa cho mình biết tên. Bạn tên là gì?', [A(this.name ? 'nod' : 'shrug')]);
    const nm = raw.normalize('NFC').match(/(?:tên (?:tôi|mình|anh|em|chị|tui) là|(?:tôi|mình|anh|em|chị|tui) tên là|(?:tôi|mình|anh|em|chị|tui) tên|(?:hãy )?gọi (?:tôi|mình|anh|em|chị|tui) là)\s+([\p{L}]+(?:\s+[\p{L}]+){0,3})/iu);
    if (nm && !/^(gì|chi)\b/i.test(nm[1])) { const n = nm[1].replace(/\s+(nhé|nha|ạ|đấy|đó)$/iu, '').split(/\s+/).map(w => w[0].toUpperCase() + w.slice(1)).join(' '); this.setName(n); return K(`Rất vui được gặp ${n}. Mình là ${me.name}.`, [A('bow')], 'smile', 'name'); }
    if (has(/\b(ban|em|co|chi|linh|ngoc|han) (ten (la )?gi|la ai)\b|\bten (ban|em|linh|ngoc|han) la gi\b|\bgioi thieu (ban than|ve ban|ve em)\b/)) return O(`Mình là ${me.name}, nhân vật 3D trong studio của thầy Nguyễn Sỹ Hiệp. Mình nghe, nói, đi lại trong phòng và trả lời vài kiến thức điện tử, lập trình.`, [A('present')]);
    if (has(/\b(bao nhieu tuoi|may tuoi)\b/)) return R('Mình là nhân vật ảo trưởng thành nên không có tuổi thật. Mình mới được tạo trong tháng 12 năm 2026 thôi.', [A('shrug')]);
    if (has(/\b(nguoi that|nguoi may|robot|nhan vat ao|chatgpt|co y thuc)\b/)) return O('Mình là nhân vật ảo, không phải người thật. Câu trả lời của mình đến từ bộ hội thoại chạy ngay trong trình duyệt.', [A('nod')]);
    if (has(/\b(lam duoc gi|biet lam gi|giup duoc gi|tro giup|huong dan|co the lam gi)\b/)) return R(`Bạn có thể bảo mình đi đến ${BED ? 'gương, ngồi lên giường, tắt đèn' : 'bảng, ngồi xuống'}, vỗ tay, cúi chào. Bạn cũng có thể hỏi định luật Ôm, nhờ tính toán, hỏi giờ, hoặc nói "đố vui".`, [A('present')]);
    const asked = this.askName; this.askName = false;
    if (asked && /^[\p{L}]+(\s[\p{L}]+){0,3}[.!]?$/u.test(raw.trim()) && !parseCommand(raw).intents.length && !has(/\b(gi|khong|sao|ai|la|chao|cam on|co|vang|u|uh|ok|do|hoi|may|biet)\b/)) { const n = raw.trim().replace(/[.!]$/, '').split(/\s+/).map(w => w[0].toUpperCase() + w.slice(1)).join(' '); this.setName(n); return R(`Rất vui được gặp ${n}. Mình là ${me.name}.`, [A('bow')]); }
    // --- giao tiếp thường ngày
    if (V('yêu (?:em|bạn|linh)|làm người yêu|hôn (?:em|mình|nhau)|cưới (?:em|mình) nhé|cưới anh|gợi cảm|sexy|cởi đồ|cởi áo(?! (?:khoác|len))', /\b(yeu (em|ban|linh)|lam nguoi yeu|hon nhau|goi cam|sexy|coi do|coi ao(?! (khoac|len)))\b/)) return K('Mình là trợ giảng ảo nên mình xin phép không nói chuyện theo hướng đó. Mình cùng bạn học hoặc trò chuyện vui nhé.', [A('shake')], 'neutral');
    if (has(/\b(tam biet|bye|hen gap lai)\b/)) return R(`Tạm biệt ${this.you}, hẹn gặp lại nhé!`, [A('wave')]);
    if (has(/^(xin |em |anh |minh |toi |chi )?chao\b|\b(hello|hi|hey|alo)\b|^chao\b/) && !has(/\bcui chao\b/)) { const h = +vn(this.now(), { hour: 'numeric', hour12: false }).replace(/\D/g, ''); this.askName = !this.name; return R(`Chào ${h < 11 ? 'buổi sáng' : h < 14 ? 'buổi trưa' : h < 18 ? 'buổi chiều' : 'buổi tối'}, ${this.you}! ${this.name ? 'Hôm nay mình cùng học gì nào?' : 'Mình là Linh. Bạn tên là gì?'}`, [A('wave')]); }
    if (has(/\bcam on\b/)) return O(this.pick('ty', ['Không có gì đâu!', 'Rất vui vì giúp được bạn.']), [A('nod')]);
    if (has(/\bxin loi\b/)) return R('Không sao đâu mà.', [A('nod')]);
    if (has(/\b(khoe khong|the nao roi|on khong)\b/)) return O(`Mình ổn, cảm ơn ${this.you}. Còn bạn hôm nay thế nào?`, [A('nod')]);
    if (/(buồn|mệt|áp lực|căng thẳng|chán|nản)/i.test(raw.normalize('NFC')) || has(/\b(buon qua|met qua|met moi|ap luc|cang thang)\b/)) return O(`Nghe có vẻ ${this.you} đang mệt. Nghỉ một chút, uống nước và vươn vai cùng mình nhé.`, [A('stretch')], 'neutral');
    if (has(/\b(vui qua|toi vui|minh vui|anh vui|tuyet voi|gioi qua|gioi lam|hay qua)\b/)) return O(this.pick('joy', ['Tuyệt quá, mình cũng vui lây!', 'Cảm ơn bạn, nghe thích thật!']), [A('cheer')]);
    if (has(/\b(ke chuyen cuoi|chuyen cuoi|noi dua|chuyen vui|hai huoc)\b/)) return O(this.pick('joke', JOKES), [A('laugh')]);
    if (has(/\b(xinh|dep gai|de thuong|dep qua)\b/)) return R(`Cảm ơn ${this.you} đã khen!`, [A('bow')]);
    // --- giờ, ngày, tính toán
    if (has(/\b(may gio|gio roi)\b/)) return R(`Bây giờ là ${vn(this.now(), { hour: 'numeric', hour12: false }).replace(/\D/g, '')} giờ ${vn(this.now(), { minute: 'numeric' }).replace(/\D/g, '')} phút, giờ Việt Nam.`);
    if (has(/\b(ngay may|thu may|hom nay la ngay|ngay bao nhieu)\b/)) return R(`Hôm nay là ${vn(this.now(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}.`);
    const c = calc(raw); if (c !== null) return R(Number.isFinite(c) ? `Kết quả là ${fmt(c)}.` : 'Không chia được cho 0 đâu nhé.', [A(Number.isFinite(c) ? 'nod' : 'shake')]);
    const o = ohm(raw); if (o) return R(o, [A('present')]);
    if (has(/\b(thoi tiet|tin tuc|gia vang|ti gia|bong da)\b/)) return O('Mình không nối mạng để tra tin mới, nên không dám trả lời bừa câu này.', [A('shake')], 'neutral');
    // --- kiến thức và câu lệnh
    const cmd = parseCommand(raw), ask = has(/\b(la gi|the nao|tai sao|vi sao|giai thich|noi ve|cho biet|nghia la|hoat dong|dung de)\b/) || /\?\s*$/.test(raw), f = FACTS.find(([r]) => r.test(t));
    if (f && (ask || !cmd.intents.length)) { this.topic = f; return O(f[1], [A('present')]); }
    if (cmd.intents.length && !(ask && has(/\b(la gi|tai sao|vi sao)\b/))) return { say: cmd.unknown.length ? `Mình làm phần hiểu được, còn "${cmd.unknown[0]}" thì chưa rõ.` : this.pick('ok', ['Được rồi.', 'Mình làm ngay.', 'Vâng, xem mình nhé.']), act: cmd.intents, mood: null, cmd: true, unknown: cmd.unknown };
    if (this.topic && has(/\b(noi lai|nhac lai|chua hieu)\b/)) return O(`Mình nhắc lại nhé. ${this.topic[1]}`, [A('present')]);
    if (has(/^(co|vang|u|uh|dung|dung roi|ok|duoc)$/)) return O('Vâng, bạn muốn mình làm gì tiếp?', [A('nod')]);
    return O(this.pick('dk', ['Câu này mình chưa biết trả lời. Bạn thử hỏi về điện tử, lập trình, hoặc nói "bạn làm được gì" nhé.', 'Mình chưa hiểu ý này, và không muốn đoán bừa. Bạn nói cách khác giúp mình được không?']), [A('shrug')], 'neutral');
  }
}
/** Kịch bản hành vi: chuỗi hành động và lời nói. */
const ROOMS = {
  read: ['Đọc sách', [A('goto', { place: 'shelf' }), A('think'), A('say', { text: 'Hôm nay đọc tiếp cuốn này nhé.' }), A('lie', { read: true })]], // kịch bản riêng của phòng ngủ
  tour: ['Tham quan', [A('stand'), A('say', { text: 'Đi theo mình xem phòng nhé.' }), A('goto', { place: 'window' }), A('say', { text: 'Cửa sổ lớn nhìn ra thành phố, sáng nào cũng có nắng.' }), A('goto', { place: 'shelf' }), A('faceCam'), A('say', { text: 'Đây là tủ sách của mình.' }), A('goto', { place: 'mirror' }), A('clip', { name: 'TouchHair', label: 'vuốt tóc' }), A('sit', { at: 'bed' }), A('say', { text: 'Còn đây là chỗ mình nghỉ ngơi.' })]],
  night: ['Chuẩn bị nghỉ', [A('mood', { mood: 'night' }), A('switch', { what: 'pc', on: false }), A('sit', { at: 'bed' }), A('say', { text: 'Muộn rồi, bạn cũng nhớ nghỉ sớm nhé.' }), A('lie')]],
};
const ALL = {
  intro: ['Giới thiệu', [A('goto', { place: 'center' }), A('faceCam'), A('bow'), A('say', { text: 'Xin chào! Mình là {tên}, trợ giảng ảo trong studio của thầy Nguyễn Sỹ Hiệp.' }), A('present'), A('say', { text: 'Bạn có thể nói chuyện với mình bằng tiếng Việt, hoặc bảo mình di chuyển trong phòng.' }), A('wave')]],
  teach: ['Giảng bài', [A('goto', { place: 'board' }), A('faceRoom'), A('say', { text: 'Hôm nay mình nói về dao động tắt dần, đúng đồ thị trên bảng này.' }), A('present'), A('say', { text: 'Biên độ giảm dần theo hàm mũ, còn phần sin tạo ra dao động.' }), A('talk2'), A('say', { text: 'Ví dụ, chiếc xích đu khi không ai đẩy sẽ đu nhỏ dần rồi dừng.' }), A('nod'), A('say', { text: 'Bạn có câu hỏi nào không?' })]],
  tour: ['Tham quan', [A('stand'), A('say', { text: 'Đi theo mình tham quan lớp học nhé.' }), A('goto', { place: 'shelf' }), A('faceRoom'), A('say', { text: 'Đây là kệ sách.' }), A('goto', { place: 'board' }), A('faceRoom'), A('say', { text: 'Đây là bảng, nơi mình giảng bài.' }), A('goto', { place: 'window' }), A('lookAround'), A('say', { text: 'Cạnh cửa sổ sáng và thoáng nhất lớp.' })]],
  study: ['Tự học', [A('sit', { at: 'desk' }), A('sitThink'), A('say', { text: 'Để mình suy nghĩ bài này một chút.' }), A('look', { dir: 'down' }), A('sitThink'), A('say', { text: 'À, mình hiểu rồi.' }), A('chin')]],
  break: ['Giải lao', [A('stand'), A('say', { text: 'Học lâu rồi, mình cùng vươn vai nhé.' }), A('stretch'), A('look', { dir: 'left' }), A('look', { dir: 'right' }), A('stretch'), A('say', { text: 'Xong! Tỉnh táo hơn rồi.' }), A('cheer')]],
  cheer: ['Cổ vũ', [A('stand'), A('clap'), A('say', { text: 'Bạn làm tốt lắm, cố lên nhé!' }), A('cheer')]],
};
const { teach: _, ...COMMON } = ALL;
export const SCENES = BED ? { ...COMMON, ...ROOMS } : ALL;

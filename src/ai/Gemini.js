// Bộ não Gemini: gọi thẳng từ trình duyệt bằng khóa do người dùng tự nhập. Khóa không nằm trong mã nguồn và chỉ gửi tới máy chủ Google.
export const MODELS = ['gemini-3.5-flash-lite', 'gemini-3.8-flash'];
// Giọng nói: Flash-Lite trả lời nhanh, Flash tự nhiên hơn nhưng chậm hơn.
export const TTS = ['gemini-3.8-flash-lite-tts', 'gemini-3.8-flash-tts'], VOICES = [['Sulafat', 'Ấm áp'], ['Achernar', 'Mềm mại'], ['Vindemiatrix', 'Dịu dàng'], ['Aoede', 'Nhẹ nhàng'], ['Kore', 'Rõ ràng']];
const STYLE = 'Giọng nữ trưởng thành, tiếng Việt, thân thiện và tự nhiên như đang trò chuyện trực tiếp, nhịp vừa phải';
const API = 'https://generativelanguage.googleapis.com/v1beta/models/';
export const ACTIONS = ['nod', 'shake', 'bow', 'clap', 'laugh', 'think', 'shrug', 'present', 'stretch', 'cheer', 'wave', 'sit', 'stand', 'chin', 'lookAround', 'goto'], SPOTS = ['seat', 'board', 'window', 'shelf', 'plant', 'center'], MOODS = ['neutral', 'smile', 'surprise', 'serious'];
const SCHEMA = { type: 'OBJECT', properties: { say: { type: 'STRING' }, mood: { type: 'STRING', enum: MOODS }, actions: { type: 'ARRAY', items: { type: 'OBJECT', properties: { type: { type: 'STRING', enum: ACTIONS }, place: { type: 'STRING', enum: SPOTS } }, required: ['type'] } } }, required: ['say', 'mood', 'actions'] };
export const system = c => `Bạn là Linh, nhân vật ảo trưởng thành, làm trợ giảng trong lớp học 3D của thầy Nguyễn Sỹ Hiệp, Trường Đại học Công nghệ Thông tin và Truyền thông, Đại học Thái Nguyên.
Cách nói: tiếng Việt tự nhiên, thân thiện, xưng "mình", gọi người dùng là "${c.name || 'bạn'}". Tối đa 3 câu ngắn vì câu trả lời được đọc thành tiếng. Chỉ dùng chữ thường, không markdown, không biểu tượng, không đường dẫn. Khi giảng kiến thức, thêm một ví dụ đời thường.
Trung thực: bạn là nhân vật ảo, không phải người thật. Không chắc thì nói không chắc. Bạn không tra được tin tức, thời tiết, giá cả hiện tại.
Giới hạn: từ chối lịch sự mọi chuyện yêu đương, tình dục hoặc bình phẩm cơ thể, rồi chuyển sang chuyện học. Không chẩn đoán bệnh, không khuyên đầu tư. Nếu người dùng có ý tự hại, hãy ân cần, khuyên gọi ngay người thân hoặc 115.
Hành động: chọn 0 đến 2 hành động hợp với câu nói; đang ngồi thì chỉ đứng lên hay đi khi được yêu cầu. "goto" cần place: seat bàn học, board bảng, window cửa sổ, shelf kệ sách, plant cây xanh, center giữa phòng.
Hiện tại: ${c.time}, giờ Việt Nam. Bạn ${c.where}.`;
export class GeminiError extends Error { constructor(kind, message) { super(message); this.kind = kind; } }
const MSG = { key: 'Khóa Gemini không đúng hoặc chưa được phép dùng.', quota: 'Đã hết lượt miễn phí của Gemini lúc này. Mình tạm dùng bộ não có sẵn.', net: 'Không kết nối được Gemini. Mình tạm dùng bộ não có sẵn.', region: 'Gemini chưa cho phép dùng khóa này ở khu vực của bạn.', block: 'Gemini từ chối trả lời câu này.', bad: 'Gemini trả lời sai định dạng.' };
const fail = k => new GeminiError(k, MSG[k]);
/** Lọc câu trả lời của mô hình: chỉ nhận trường và hành động nằm trong danh sách cho phép. */
export function clean(raw) {
  let o; try { o = typeof raw === 'string' ? JSON.parse(raw.replace(/^```(?:json)?\s*|\s*```$/g, '')) : raw; } catch { throw fail('bad'); }
  let say = String(o?.say ?? '').replace(/https?:\/\/\S+/g, '').replace(/[*_#`<>]/g, '').replace(/\p{Extended_Pictographic}/gu, '').replace(/\s+/g, ' ').trim(); if (!say) throw fail('bad');
  if (say.length > 600) { const cut = say.slice(0, 600), e = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('! '), cut.lastIndexOf('? ')); say = e > 80 ? cut.slice(0, e + 1) : cut; }
  const act = (Array.isArray(o.actions) ? o.actions : []).filter(a => ACTIONS.includes(a?.type) && (a.type !== 'goto' || SPOTS.includes(a.place))).slice(0, 2).map(a => (a.type === 'goto' ? { type: 'goto', place: a.place } : { type: a.type }));
  return { say, act, mood: MOODS.includes(o.mood) ? o.mood : 'smile' };
}
export class Gemini {
  constructor({ fetcher = (...a) => fetch(...a), local = null, session = null, timeout = 15000 } = {}) { this.fetch = fetcher; this.local = local; this.session = session; this.timeout = timeout; this.log = []; this.model = 0; this.key = session?.get('gkey') || local?.get('gkey') || ''; this.kept = !!local?.get('gkey'); }
  get on() { return !!this.key; }
  /** keep = true: nhớ trên máy này; false: chỉ đến khi đóng thẻ. */
  setKey(k, keep = false) { this.key = k; this.kept = keep && !!k; this.local?.set('gkey', this.kept ? k : ''); this.session?.set('gkey', this.kept ? '' : k); if (!k) this.log = []; }
  remember(role, text) { this.log.push({ role, parts: [{ text }] }); while (this.log.length > 16 || this.log[0]?.role === 'model') this.log.shift(); }
  async _call(path, body, key = this.key) {
    const c = new AbortController(), t = setTimeout(() => c.abort(), this.timeout); let r, j;
    try { r = await this.fetch(API + path, { method: body ? 'POST' : 'GET', headers: { 'x-goog-api-key': key, ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body && JSON.stringify(body), signal: c.signal, referrerPolicy: 'strict-origin-when-cross-origin' }); j = await r.json().catch(() => ({})); } catch { throw fail('net'); } finally { clearTimeout(t); }
    if (r.ok) return j; const m = `${j?.error?.status ?? ''} ${j?.error?.message ?? ''}`;
    if (/location is not supported/i.test(m)) throw fail('region'); if (r.status === 401 || r.status === 403 || /api.?key/i.test(m)) throw fail('key'); if (r.status === 429) throw fail('quota'); const e = fail('net'); e.status = r.status; e.retry = r.status === 404 || r.status >= 500; throw e;
  }
  /** Kiểm tra khóa mà không tốn lượt sinh văn bản. */
  async check(key) { let last; for (const m of MODELS) try { await this._call(m, null, key); return true; } catch (e) { last = e; if (!e.retry) throw e; } throw last; }
  /** Tạo giọng nói. Trả về { bytes, mime }. Hết lượt ở mô hình này thì thử mô hình kia. */
  async speak(text, voice = VOICES[0][0], best = false) {
    let last; for (const m of best ? [...TTS].reverse() : TTS) try {
      const body = old => ({ contents: [{ role: 'user', parts: [old ? { text } : { text, speechMetadata: { style: STYLE } }] }], generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: old ? { prebuiltVoiceConfig: { voiceName: voice } } : { voice } } } });
      const j = await this._call(`${m}:generateContent`, body(this.oldTts)).catch(e => { if (e.status !== 400 || e.kind !== 'net' || this.oldTts) throw e; this.oldTts = true; return this._call(`${m}:generateContent`, body(true)); });
      const p = j.candidates?.[0]?.content?.parts?.find(x => x.inlineData?.data)?.inlineData; if (!p) throw fail('block'); const b = atob(p.data), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return { bytes: a, mime: p.mimeType ?? '' };
    } catch (e) { last = e; if (!e.retry && e.kind !== 'quota') throw e; }
    throw last;
  }
  async ask(text, ctx) {
    const contents = [...this.log, { role: 'user', parts: [{ text: text.slice(0, 1000) }] }]; let last;
    for (let i = 0; i < MODELS.length; i++) {
      const m = (this.model + i) % MODELS.length;
      try {
        const j = await this._call(`${MODELS[m]}:generateContent`, { systemInstruction: { parts: [{ text: system(ctx) }] }, contents, safetySettings: [{ category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_LOW_AND_ABOVE' }], generationConfig: { temperature: 0.8, maxOutputTokens: 800, responseMimeType: 'application/json', responseSchema: SCHEMA, thinkingConfig: { thinkingLevel: m === 0 ? 'MINIMAL' : 'LOW' } } });
        const c = j.candidates?.[0]; if (!c || j.promptFeedback?.blockReason || ['SAFETY', 'PROHIBITED_CONTENT', 'BLOCKLIST'].includes(c.finishReason)) throw fail('block');
        const r = clean((c.content?.parts ?? []).filter(p => !p.thought).map(p => p.text ?? '').join('')); this.model = m; this.remember('user', text); this.remember('model', r.say); return r;
      } catch (e) { last = e; if (!e.retry) throw e; }
    }
    throw last;
  }
}

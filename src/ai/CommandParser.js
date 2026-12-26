// Nhận dạng ý định từ câu lệnh tiếng Việt (có dấu hoặc không dấu), chạy hoàn toàn cục bộ.
export const strip = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9.,\s]/g, ' ').replace(/\s+/g, ' ').trim();

const NUM = { mot: 1, hai: 2, ba: 3, bon: 4, nam: 5, sau: 6, bay: 7, tam: 8, chin: 9, muoi: 10, nua: 0.5 };
const PLACES = [
  ['bed', /\bgiuong\b/], ['wardrobe', /\b(tu (quan )?ao|tu do)\b/], ['mirror', /\bguong\b/], ['door', /\b(cua ra vao|cua phong|cua chinh)\b/],
  ['seat', /\b(ghe|cho ngoi|ban hoc|cai ban|chiec ban|den ban|toi ban|ra ban)\b/],
  ['board', /\b(bang|bang den|bang xanh)\b/], ['window', /\bcua so\b/],
  ['shelf', /\b(ke sach|gia sach|tu sach|ke)\b/], ['plant', /\b(cay|chau cay|cay xanh)\b/],
  ['center', /\b(giua phong|giua lop|trung tam|vi tri ban dau|ve cho cu)\b/], ['camera', /\b(lai day|lai gan|den day|toi day|gan toi|gan day)\b/],
];
const amount = (t, unit) => {
  const m = t.match(new RegExp(`(\\d+(?:[.,]\\d+)?|${Object.keys(NUM).join('|')})\\s*(?:${unit})`));
  return m ? (NUM[m[1]] ?? parseFloat(m[1].replace(',', '.'))) : null;
};
const dist = t => { const m = amount(t, 'met|m\\b'); if (m != null) return Math.min(m, 8); const b = amount(t, 'buoc'); return b != null ? Math.min(b * 0.72, 8) : null; };

const ASK = /\?\s*$|(?<!\p{L})(gì|đâu|sao|không|chưa|thế nào|bao nhiêu|mấy|là ai|hay là)(?!\p{L})/iu, ASK0 = /\b(la gi|gi|o dau|tai sao|vi sao|the nao|bao nhieu|hay khong)\b/;
/** Câu có phải câu hỏi không; "đứng lên được không" là nhờ vả nên không tính. */
export const isQuestion = raw => { const s = raw.normalize('NFC').replace(/(được|nhé|đi) (không|chưa)\s*\??\s*$/iu, ''); return ASK.test(s) || (!/[^\x00-\x7f]/.test(s) && ASK0.test(strip(s))); };
/** Câu chỉ là mệnh lệnh ngắn, hiểu trọn vẹn: làm ngay, khỏi hỏi Gemini. */
export const isOrder = (raw, cmd = parseCommand(raw)) => cmd.intents.length > 0 && !cmd.unknown.length && !isQuestion(raw) && strip(raw).split(' ').length <= 4 + 4 * cmd.intents.length;
/** Câu bảo thay đồ: "đeo kính vuông", "mặc áo len", "buộc tóc đuôi ngựa", "cởi áo khoác". */
export function parseWear(raw) {
  const t = strip(raw), h = r => r.test(t), w = {}; if (/\?/.test(raw) || h(/\b(khong|chua|co nen|tai sao|vi sao|the nao|thich)\b/)) return null; const on = h(/\b(deo|mang|mac|di|xo|thay|doi|chuyen|de|buoc|cot|xoa|cat|dung)\b/), off = h(/\b(bo|thao|coi|cat)\b/); if (!on && !off) return null;
  if (h(/\bkinh\b/) && !h(/\bcua kinh\b/)) w.glasses = off ? 'none' : h(/\bvuong\b/) ? 'square' : 'round';
  if (h(/\btoc\b|\bduoi ngua\b/)) { const v = h(/\b(duoi ngua|buoc|cot)\b/) ? 'pony' : h(/\bngan\b/) ? 'bob' : h(/\b(dai|xoa)\b/) ? 'long' : null; if (v) w.hair = v; }
  if (h(/\bao (len|gi le)\b/)) w.top = off ? 'shirt' : 'vest'; else if (h(/\bao khoac\b/)) w.top = off ? 'shirt' : 'jacket'; else if (on && h(/\bso mi\b/)) w.top = 'shirt';
  if (on && /quần/i.test(raw.normalize('NFC')) || on && h(/\bquan (dai|tay)\b/)) w.bottom = 'pants'; else if (on && h(/\bvay\b/) && !h(/\bvay tay\b/)) w.bottom = h(/\bvay dai\b/) ? 'longskirt' : 'skirt';
  if (on && h(/\bgiay\b/)) { if (h(/\bgiay (luoi|da|tay)\b/)) w.shoes = 'loafer'; else if (h(/\bgiay (the thao|trang)\b/)) w.shoes = 'sneaker'; } if (/(^|\s)nơ(\s|$)/i.test(raw.normalize('NFC'))) w.bow = off ? 'off' : 'on';
  return Object.keys(w).length ? w : null;
}
export function parseOne(raw) {
  const t = strip(raw); if (!t) return null;
  const has = r => r.test(t), I = (type, p = {}) => ({ type, ...p, text: raw.trim() });
  { // máy quay, chăn, sang phòng khác: xét trước để "máy quay đứng yên" không bị hiểu là dừng
    const cam = has(/\b(may quay|camera|goc quay|goc nhin)\b/) && !has(/\b(nhin (vao |toi |ve )?(may quay|camera)|(den|toi) (may quay|camera))\b/); if (cam) { if (has(/\b(o day|tai day|cho nay)\b/)) return I('cam', { here: true }); if (has(/\b(co dinh|dung yen|dung (mot|1) cho|(mot|1) cho|dung im)\b/)) return I('cam', { mode: 'stay' }); if (has(/\b(di theo|bam theo|chay theo|theo)\b/)) return I('cam', { mode: 'follow' }); if (has(/\b(bao quat|toan canh|ca phong)\b/)) return I('cam', { dist: 'wide' }); if (has(/\b(xa|rong|lui)\b/)) return I('cam', { step: 1 }); if (has(/\bgan\b/)) return I('cam', { step: -1 }); }
    if (has(/\bngoi\b.*\b(cuoi|chan) giuong\b/)) return I('sit', { at: 'bed', spot: 'foot' });
    if (/chăn/i.test(raw.normalize('NFC')) || has(/\bdap chan\b/)) { if (has(/\b(bo|khong|keo|coi|thao|lat|cat|dung)\b/)) return I('cover', { on: false }); if (has(/\b(dap|phu|trum|keo chan len)\b/)) return I('cover', { on: true }); }
    if (has(/\b(sang|qua|ve|vao|den|toi|ra)\b.*\b(phong hoc|lop hoc)\b/)) return I('cross', { to: 'class' }); if (has(/\b(sang|qua|ve|vao|den|toi|ra)\b.*\bphong ngu\b/)) return I('cross', { to: 'bedroom' }); if (has(/\b(ra khoi phong|ra ngoai phong|sang phong (khac|kia|ben))\b/)) return I('cross');
  }
  if (has(/\b(dung lai|dung ngay|dung di|dung yen|ngung|stop)\b/) || /^(khoan|thoi)( da| nhe| di| em| nao| du roi)*$/.test(t) && !/thời|khoản/i.test(raw.normalize('NFC')) || t === 'dung' && /ừ/i.test(raw.normalize('NFC'))) return I('stop');
  if (has(/\b(tiep tuc|lam tiep)\b/)) return I('resume');
  if (has(/\b(huy|bo qua)\b/)) return I('cancel');
  { // công tắc trong phòng: đèn, đèn LED, máy tính, cửa, ngày đêm
    const on = has(/\b(bat|mo|thap)\b/), off = has(/\b(tat|dong|khep)\b/); if (on !== off) { if (has(/\btu\b/) && /(^|\s)tủ(\s|$)/i.test(raw.normalize('NFC')) || has(/\btu (quan )?ao\b/)) return I('closet', { on }); const w = has(/\bled\b/) ? 'led' : has(/\b(den|den ngu|den ban)\b/) && !/(^|\s)đến(\s|$)/i.test(raw.normalize('NFC')) ? 'lamp' : has(/\b(may tinh|man hinh)\b/) ? 'pc' : has(/\bcua\b/) && !has(/\bcua so\b/) ? 'door' : null; if (w) return I('switch', { what: w, on }); }
    if (has(/\b(chuyen|doi|sang|bat)\b/) && has(/\bban (dem|ngay)\b/)) return I('mood', { mood: has(/\bban dem\b/) ? 'night' : 'day' });
  }
  { const own = [[/\b(chinh|sua|day) (lai )?(gong )?kinh\b/, 'AdjustGlasses', 'chỉnh kính'], [/\bdung doc sach\b/, 'ReadStand', 'đứng đọc sách'], [/\b(ghi chep|ghi bai|viet bai)\b/, 'Write', 'ghi chép'], [/\bom (quyen )?sach\b/, 'HoldBook', 'ôm sách']].find(x => has(x[0])); if (own) return I('clip', { name: own[1], label: own[2] }); }
  const wear = parseWear(raw); if (wear) return I('wear', { wear });
  if (has(/\b(chong cam|chong tay|tua cam)\b/)) return I('chin');
  if (has(/\b(dung len|dung day|dung thang)\b/) || t === 'dung') return I('stand');
  if (has(/\b(cui chao|cui dau|cui nguoi)\b/)) return I('bow');
  if (has(/\bgat dau\b/)) return I('nod');
  if (has(/\blac dau\b/)) return I('shake');
  if (has(/\bvuot toc\b/)) return I('clip', { name: 'TouchHair', desk: 'Hair', label: 'vuốt tóc' }); if (/(^|\s)ngáp(\s|$)/i.test(raw.normalize('NFC'))) return I('clip', { name: 'Yawn', desk: 'Yawn', label: 'ngáp' }); if (has(/\bxoay co\b/)) return I('clip', { name: 'RollHead', label: 'xoay cổ' });
  if (has(/\b(vo tay|hoan ho)\b/)) return I('clap');
  if (has(/\bnhun vai\b/)) return I('shrug');
  if (has(/\b(suy nghi|nghi ngoi suy|tram tu)\b/)) return I('think');
  if (has(/\b(vuon vai|duoi tay|the duc)\b/)) return I('stretch');
  if (has(/\b(reo ho|reo mung|an mung|co vu)\b/)) return I('cheer');
  if (has(/\b(cuoi to|cuoi lon|cuoi thanh tieng)\b/)) return I('laugh');
  if (has(/\b(trinh bay|thuyet trinh)\b/)) return I('present');
  if (has(/\blang nghe\b/)) return I('listen');
  if (has(/\b(vay tay|gio tay|chao)\b/)) return I('wave');
  if (has(/\b(nhin quanh|nhin xung quanh|ngo quanh)\b/)) return I('lookAround');
  if (has(/\b(nhin toi|nhin camera|nhin thang|nhin vao toi|nhin em|nhin anh)\b/)) return I('look', { dir: 'camera' });
  if (has(/\b(quay dau|nhin|ngo)\b/)) {
    const dir = has(/\btrai\b/) ? 'left' : has(/\bphai\b/) ? 'right' : has(/\b(len|tren)\b/) ? 'up' : has(/\b(xuong|duoi)\b/) ? 'down' : null;
    return I(dir ? 'look' : 'lookAround', dir ? { dir } : {});
  }
  if (has(/\b(cuoi|mim cuoi)\b/)) return I('face', { mood: 'smile' });
  if (has(/\bngac nhien\b/)) return I('face', { mood: 'surprise' });
  if (has(/\b(nghiem tuc|nghiem nghi)\b/)) return I('face', { mood: 'serious' });
  if (has(/\b(noi chuyen|gioi thieu|thuyet trinh|giang bai|noi di)\b/)) return I('talk');
  const side = has(/\b(phia|ben|canh) cua so\b/) ? { side: 'win' } : has(/\b(phia trong|ben trong|phia ngoai|ben ngoai|phia trong phong)\b/) ? { side: 'room' } : {};
  if (has(/\bdoc sach\b/) && !has(/\b(ban|ke)\b/)) return I('lie', { read: true, ...side });
  if (/(^|\s)(nằm|đi ngủ|ngủ đi|ngủ một)(\s|$)/i.test(raw.normalize('NFC')) || !/[^\x00-\x7f]/.test(raw) && has(/\b(nam (len|xuong|nghi|ngu)|di ngu)\b/)) return I('lie', side);
  if (has(/\b(ngoi (sang )?cho khac|doi cho( ngoi)?|ngoi (vi tri|ben) khac)\b/)) return I('sit', { at: 'bed', spot: 'next' });
  if (has(/\bngoi\b/) && has(/\bgiuong\b/)) return I('sit', { at: 'bed', ...(has(/\b(cuoi|chan) giuong\b/) ? { spot: 'foot' } : side.side ? { spot: side.side } : {}) });
  if (has(/\bsoi guong\b/)) return I('goto', { place: 'mirror' });
  const run = has(/\bchay\b/);
  const go = has(/\b(di|den|toi|ra|lai|ve|chay|buoc|tien|qua)\b/);
  if (go) for (const [place, r] of PLACES) if (r.test(t)) return I('goto', { place, run });
  if (has(/\bngoi\b/)) return I('sit', has(/\bban\b/) && /bàn|(^|\s)ban(\s|$)/i.test(raw.normalize('NFC')) && !/(^|\s)bạn/i.test(raw.normalize('NFC')) ? { at: 'desk' } : {});
  if (has(/\b(quay|xoay)\b/)) {
    const deg = amount(t, 'do\\b');
    if (has(/\b(lai|nguoc|dang sau|phia sau|ra sau)\b/) && !has(/\b(trai|phai)\b/)) return I('turn', { deg: 180 });
    if (has(/\btrai\b/)) return I('turn', { deg: deg ?? 90 });
    if (has(/\bphai\b/)) return I('turn', { deg: -(deg ?? 90) });
  }
  const d = dist(t) ?? (run ? 2.5 : 1.2);
  if (has(/\b(lui|phia sau|ve sau|dang sau|ra sau)\b/)) return I('move', { dir: 'back', d: dist(t) ?? 0.8, run: false });
  if (has(/\b(sang|qua|ben|re)\b/) && has(/\btrai\b/)) return I('move', { dir: 'left', d, run });
  if (has(/\b(sang|qua|ben|re)\b/) && has(/\bphai\b/)) return I('move', { dir: 'right', d, run });
  if (has(/\b(tien|phia truoc|len truoc|ve truoc|di thang|di bo|buoc|di tiep)\b/) || t === 'di' || run) return I('move', { dir: 'forward', d, run });
  return null;
}
/** Tách câu ghép: "đi đến ghế rồi ngồi xuống sau đó vẫy tay" → nhiều ý định theo thứ tự. */
export function parseCommand(raw) {
  const parts = raw.split(/\s*(?:,|;|\.(?!\d)|\brồi\b|\broi\b|sau đó|sau do|tiếp theo|\bxong\b)\s*/iu).filter(s => s && s.trim());
  const intents = [], unknown = [];
  for (const p of parts) { const i = parseOne(p); i ? intents.push(i) : unknown.push(p.trim()); }
  return { intents, unknown };
}

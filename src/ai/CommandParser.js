// Nhận dạng ý định từ câu lệnh tiếng Việt (có dấu hoặc không dấu), chạy hoàn toàn cục bộ.
export const strip = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9.,\s]/g, ' ').replace(/\s+/g, ' ').trim();

const NUM = { mot: 1, hai: 2, ba: 3, bon: 4, nam: 5, sau: 6, bay: 7, tam: 8, chin: 9, muoi: 10, nua: 0.5 };
const PLACES = [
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

export function parseOne(raw) {
  const t = strip(raw); if (!t) return null;
  const has = r => r.test(t), I = (type, p = {}) => ({ type, ...p, text: raw.trim() });
  if (has(/\b(dung lai|dung ngay|dung di|dung yen|ngung|stop|khoan|thoi)\b/) || t === 'dung' && /ừ/i.test(raw.normalize('NFC'))) return I('stop');
  if (has(/\b(tiep tuc|lam tiep)\b/)) return I('resume');
  if (has(/\b(huy|bo qua)\b/)) return I('cancel');
  if (has(/\b(chong cam|chong tay|tua cam)\b/)) return I('chin');
  if (has(/\b(dung len|dung day|dung thang)\b/) || t === 'dung') return I('stand');
  if (has(/\b(cui chao|cui dau|cui nguoi)\b/)) return I('bow');
  if (has(/\bgat dau\b/)) return I('nod');
  if (has(/\blac dau\b/)) return I('shake');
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
  const run = has(/\bchay\b/);
  const go = has(/\b(di|den|toi|ra|lai|ve|chay|buoc|tien|qua)\b/);
  if (go) for (const [place, r] of PLACES) if (r.test(t)) return I('goto', { place, run });
  if (has(/\bngoi\b/)) return I('sit');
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

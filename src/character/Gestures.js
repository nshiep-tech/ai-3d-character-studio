import { strip } from '../ai/CommandParser.js';
/** Chọn cử chỉ hợp với nội dung câu nói. Mỗi nhóm: [mẫu câu, động tác, nét mặt thoáng qua]. */
const RULES = [
  [/\b(xin loi|rat tiec|buon|chia buon|kho khan|met moi|dang tiec)\b/, ['TalkSad', 'Talk'], 'sad'],
  [/\b(chuc mung|tuyet voi|gioi qua|chinh xac|vui qua|hay qua|co len|thich qua)\b/, ['Talk8', 'Talk3'], 'joy'],
  [/\b(vi du|thu nhat|thu hai|buoc|cong thuc|dinh luat|nghia la|vi vay|do do|gom)\b/, ['PresentR', 'Present2', 'Present', 'TalkSure'], null],
  [/\b(khong chac|khong biet|co le|chua ro)\b/, ['Shrug', 'Talk5'], null],
  [/\?\s*$/, ['Talk6', 'Talk4', 'TalkCool'], null],
];
const COMMON = ['Talk', 'Talk2', 'Talk3', 'Talk4', 'Talk5', 'Talk6', 'Talk7', 'TalkSure', 'TalkCool'];
/** has(tên) cho biết nhân vật có động tác đó không; last tránh lặp lại ngay. */
export function chooseTalk(text, has, last = null, rnd = Math.random) {
  const t = strip(text) + (/\?\s*$/.test(text) ? '?' : ''), r = RULES.find(x => x[0].test(t)); for (const l of [r?.[1] ?? [], COMMON]) { const c = l.filter(n => has(n) && n !== last); if (c.length) return { clip: c[Math.floor(rnd() * c.length)], mood: r?.[2] ?? null }; } return { clip: 'Talk', mood: null };
}

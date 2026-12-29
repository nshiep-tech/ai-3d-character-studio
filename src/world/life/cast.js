// Cư dân và chỗ sinh hoạt. Thuần dữ liệu để kiểm thử đọc được. Trục và đơn vị như layout.js; hướng: độ, 0 là nhìn về nam (+z).
import { BENCHES } from '../props.js';
const V = '#2f3950', P = Math.PI / 180;
/** Thói quen: việc mỗi người hay làm. Mã là tên việc trong ACTS, riêng 'swim' là tắm biển. */
export const HABITS = [['swim', 'tắm biển'], ['stroll', 'đi dạo'], ['read', 'đọc sách'], ['fish', 'câu cá'], ['garden', 'chăm hoa'], ['exercise', 'tập thể dục'], ['view', 'ngắm cảnh'], ['shop', 'mua sắm'], ['chat', 'trò chuyện'], ['eat', 'ăn vặt'], ['study', 'học bài'], ['work', 'làm việc']];
const HABIT = { mai: 'chat', binh: 'study', dung: 'exercise', thu: 'read', hoa: 'work', long: 'work', nga: 'shop', quan: 'view', bin: 'swim', tam: 'fish', ngan: 'swim', hai: 'work', sau: 'stroll', cuc: 'garden', dao: 'view', son: 'exercise', van: 'stroll', phuong: 'chat', bong: 'exercise', tuan: 'read' };
export const ageOf = y => (y < 13 ? 'child' : y < 19 ? 'teen' : y < 41 ? 'adult' : y < 60 ? 'middle' : 'elder');
/** [mã, tên, tuổi, giới, vai, khu, nhà [x, z], tính cách (cởi mở, năng động, tò mò, chăm chỉ, điềm tĩnh), đồ mặc, đồ đeo]. Với nam, `skirt` là màu quần. */
export const FOLK = [
  ['mai', 'Mai', 16, 'f', 'học sinh', 'school', [14, -46], [.8, .3, .4, -.2, -.5], { hair: 'pony', hairC: '#5a3b2e', top: 'vest', topC: V, skirt: '#3b4a78', bow: 'on' }, ['bag']],
  ['binh', 'Thầy Bình', 47, 'm', 'giáo viên', 'school', [20, -40], [.4, -.2, .5, .8, .5], { hairC: '#34333c', top: 'vest', topC: '#5a4a3a', skirt: '#3a3a44', glasses: 'square' }, []],
  ['dung', 'Dũng', 17, 'm', 'vận động viên', 'school', [-7, -20], [.2, .95, .1, .3, -.6], { hairC: '#2a2530', top: 'shirt', shirt: '#dff1ff', skirt: '#2f6fa8' }, ['band']],
  ['thu', 'Thu', 15, 'f', 'học sinh', 'school', [4, -50], [-.6, -.4, .6, .8, .7], { hair: 'bob', hairC: '#23222f', top: 'vest', topC: V, skirt: '#3b4a78', bow: 'on', glasses: 'round' }, ['bag']],
  ['hoa', 'Cô Hoa', 45, 'f', 'bán bánh', 'shopping', [-20, 17], [.7, .1, -.3, .8, .1], { hair: 'bob', hairC: '#6b4030', top: 'shirt', shirt: '#fff0e0', skirt: '#a8554a', bottom: 'longskirt', bow: 'off' }, ['apron']],
  ['long', 'Long', 30, 'm', 'chủ quán', 'shopping', [5, 23], [.6, .2, .2, .7, 0], { hairC: '#4a3226', top: 'shirt', shirt: '#fafaff', skirt: '#4a4a52' }, ['apron']],
  ['nga', 'Nga', 27, 'f', 'đi mua sắm', 'shopping', [-32, 20], [.9, 0, .7, -.7, -.6], { hair: 'long', hairC: '#c08a5a', top: 'shirt', shirt: '#ffd9e4', skirt: '#7a4a78', bow: 'on' }, ['tote']],
  ['quan', 'Quân', 34, 'm', 'họa sĩ', 'shopping', [22, 30], [-.4, -.3, .95, .1, .5], { hairC: '#6a5040', top: 'vest', topC: '#7a5a3a', skirt: '#4a4038', glasses: 'round' }, ['beret']],
  ['bin', 'Bin', 8, 'm', 'em bé', 'seaside', [-20, 70], [.7, .95, .8, -.8, -.9], { hairC: '#3a2a24', top: 'shirt', shirt: '#fff3b8', skirt: '#2f8a9a', beach: true }, ['cap']],
  ['tam', 'Ông Tâm', 72, 'm', 'câu cá', 'seaside', [64, 68], [-.5, -.4, 0, .4, .95], { hairC: '#d8d8de', top: 'vest', topC: '#5a6a4a', skirt: '#4a5a6a' }, ['straw']],
  ['ngan', 'Ngân', 25, 'f', 'khách du lịch', 'seaside', [0, 68], [.3, .2, .95, -.4, .1], { hair: 'long', hairC: '#4a3a5a', top: 'vest', shirt: '#ffffff', topC: '#2fa8a0', skirt: '#24707a', beach: true, bow: 'off' }, []],
  ['hai', 'Hải', 36, 'm', 'người bến cá', 'seaside', [80, 68], [.4, .6, -.2, .8, -.1], { hairC: '#22222a', top: 'shirt', shirt: '#cfe4f2', skirt: '#2f4a6a' }, ['apron', 'band']],
  ['sau', 'Bác Sáu', 55, 'm', 'người giữ hải đăng', 'seaside', [-76, 52], [-.3, .3, .5, .7, .6], { hairC: '#6a6a74', top: 'vest', topC: '#2f4a7a', skirt: '#2a3040' }, []],
  ['cuc', 'Bà Cúc', 68, 'f', 'người làm vườn', 'flower', [76, 14], [-.1, .2, .1, .9, .6], { hair: 'bob', hairC: '#c8c8d0', top: 'shirt', shirt: '#f4ecd8', skirt: '#6a7a4a', bottom: 'longskirt', bow: 'off' }, ['straw', 'apron']],
  ['dao', 'Đào', 32, 'f', 'khách ngắm hoa', 'flower', [90, 21], [.5, -.4, .7, -.3, .6], { hair: 'long', hairC: '#9a5a6a', top: 'shirt', shirt: '#ffe6ee', skirt: '#b85a7a', bottom: 'longskirt', bow: 'on' }, []],
  ['son', 'Sơn', 29, 'm', 'người leo núi', 'forest', [71, -14], [0, .9, .8, .1, 0], { hairC: '#4a3a2a', top: 'vest', topC: '#b0552f', skirt: '#5a5a42' }, ['bag', 'cap']],
  ['van', 'Cụ Vân', 80, 'f', 'người kể chuyện xưa', 'park', [-80, 11], [-.4, -.7, .4, .3, .95], { hair: 'bob', hairC: '#e6e6ec', top: 'shirt', shirt: '#f6f0e6', skirt: '#7a4038', bottom: 'longskirt', bow: 'off' }, []],
  ['phuong', 'Cô Phương', 50, 'f', 'hàng xóm', 'residential', [-46, -20], [.7, -.3, -.2, .5, .2], { hair: 'bob', hairC: '#5a3a3a', top: 'shirt', shirt: '#e8e0f6', skirt: '#5a5a7a', bottom: 'longskirt', bow: 'off' }, ['tote']],
  ['bong', 'Bống', 7, 'f', 'em bé', 'park', [-62, 12], [.6, .9, .9, -.8, -.9], { hair: 'pony', hairC: '#3a2a2a', top: 'shirt', shirt: '#fff3b8', skirt: '#e06a6a', bow: 'on' }, ['cap']],
  ['tuan', 'Ông Tuấn', 70, 'm', 'người đọc sách', 'park', [-80, 12], [-.5, -.6, .5, .4, .9], { hairC: '#b8b8c0', top: 'vest', topC: '#6a4a4a', skirt: '#4a4a5a', glasses: 'round' }, []],
].map(([id, name, years, sex, role, zone, home, pers, wear, gear]) => ({ id, name, years, sex, age: ageOf(years), role, zone, home, pers, wear, gear, habit: HABIT[id] }));

/** Ghế dài thành chỗ ngồi: hai người một ghế. */
const benchAt = (x, z) => { const b = BENCHES.find(q => q[1] === x && q[2] === z), h = b[3] * P; return { seats: [-.42, .42].map(s => [x + Math.cos(h) * s + Math.sin(h) * .42, z - Math.sin(h) * s + Math.cos(h) * .42]), rot: b[3], x, z, cap: 2 }; };
const s = (act, x, z, rot, cap, o) => ({ act, x, z, rot, cap, ...o }), bench = (act, x, z) => ({ act, ...benchAt(x, z) }), ring = (x, z, r, n = 8) => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * 6.283) * r, z + Math.sin(i / n * 6.283) * r]);
/** how: động tác riêng của chỗ đó; path: vòng đi dạo; ground: ngồi bệt. */
export const SPOTS = [
  // trường học
  bench('rest', 7.9, -14), bench('read', 7.9, -20.5), bench('study', 7.9, -36), s('study', 21.8, -49.6, 0, 3), s('chat', 5.4, -48.6, 0, 4), s('work', 20.6, -7.6, 180, 1, { how: 'Sweep' }), s('exercise', -7, -27, 90, 4), s('exercise', -7, -14, 90, 3, { path: ring(-7, -27.5, 11.4, 10), run: true }), s('stroll', 14, -30, 180, 3, { path: [[14, -32], [14, -8], [14, -32], [5, -51.5], [26, -51.5]] }), s('eat', 2, -51.5, 0, 3), s('garden', 10.6, -38.6, -90, 2), s('view', 24, -47.6, 180, 2),
  // phố thương mại
  s('work', -24.6, 16.9, 0, 2, { how: 'Present' }), s('work', 1.2, 23, 180, 2, { how: 'Sweep' }), s('shop', -12.2, 18.4, 180, 3), s('shop', -29.4, 21.6, 0, 3), s('shop', 23, 17.1, 180, 3), s('shop', -38, 17.1, 180, 3), s('eat', 5, 21.6, 0, 3), s('eat', 23, 22.9, 0, 3), s('chat', 6.6, 18.2, 0, 4), bench('rest', -10, 34.4), bench('read', 18.4, 34.4), bench('rest', -31, 34.4), s('view', 4.8, 33.4, 0, 2), s('stroll', -8, 20, 90, 3, { path: [[-38, 19.6], [8, 20.4], [34, 19.6], [8, 20.4]] }), s('garden', 9, 23.1, 0, 2), s('study', 1, 32.8, 0, 2),
  // ven biển, bến cá, mũi hải đăng
  s('chat', -14, 71.5, 0, 4), s('rest', -24, 72, 10, 3, { ground: true }), s('view', -40, 72.5, 0, 2), s('exercise', -30, 63.5, 0, 3), s('stroll', -12, 71.4, 90, 3, { path: [[-26, 72.5], [-8, 71.2], [18, 71], [-8, 71.2]] }), bench('rest', -18, 62.3), bench('read', -36, 62.3), bench('eat', 8, 62.3), s('work', 84, 67.6, 0, 3, { how: 'Present' }), s('work', 78, 67, 90, 2, { how: 'Sweep' }), s('fish', 63.3, 87, 0, 2), s('fish', 77.3, 87, 0, 2), s('fish', 91.3, 86, 0, 2), s('chat', 72, 68, 0, 4), s('eat', 84, 68.6, 180, 3), s('rest', 68.2, 67.4, 0, 2, { ground: true }), s('view', 70, 71, 0, 2), s('shop', 92.8, 69.4, 180, 3), s('view', -66, 64, 0, 2), s('work', -70, 57, 0, 2, { how: 'Sweep' }), s('stroll', -80, 52, 90, 2, { path: [[-68, 53], [-75, 50.5], [-84, 53], [-91, 61], [-84, 53]] }),
  s('exercise', -20, 74, 0, 4, { how: 'Swim', sea: ring(-20, 86.2, 1.9, 7) }), s('exercise', -33, 74, 0, 4, { how: 'Swim', sea: ring(-33, 86.4, 1.9, 7) }), s('exercise', 4, 75, 0, 4, { how: 'Swim', sea: ring(4, 88.2, 1.8, 7) }),
  s('rest', -72, 65, 45, 2, { ground: true }), s('eat', -56, 57, 0, 2), s('read', -93, 60, -60, 2),
  // vườn hoa
  s('garden', 72, 19, -90, 2), s('garden', 84.6, 23.4, 90, 2), s('garden', 78, 14.6, 90, 2), s('view', 92, 21, 180, 2), s('stroll', 78, 16.5, 0, 3, { path: ring(78, 21, 4.6, 8) }), s('chat', 78, 28.6, 0, 4), s('rest', 68, 24, 40, 2, { ground: true }), s('read', 97, 21, -90, 2), s('eat', 100.4, 21, -90, 2),
  // đồi rừng (steep: dốc cao, không dành cho người già và trẻ nhỏ)
  s('view', 90, -26, -20, 2, { steep: true }), s('stroll', 68, -14, 180, 3, { steep: true, path: [[71, -8], [64, -24], [60, -40], [64, -24]] }), s('exercise', 73, 5.6, 0, 2), s('rest', 90, -52.6, 180, 2, { ground: true, steep: true }), s('read', 84, -57.4, 180, 2, { steep: true }), s('work', 76, -57.6, 180, 1, { how: 'Sweep', steep: true }), s('eat', 93, -50.6, 200, 2, { steep: true }),
  // khu dân cư
  s('chat', -44.2, -31.4, 0, 4), s('garden', -50.2, -16.6, -90, 2), s('work', -43.6, -5.4, 90, 2, { how: 'Sweep' }), s('stroll', -44, -32.4, 180, 3, { path: [[-44, -10], [-44, -32.4], [-30, -32.4], [-44, -35.6], [-44, -56]] }), s('eat', -48.4, -31.6, 90, 2), s('rest', -43.2, -39, 90, 2),
  // công viên và bờ sông
  bench('read', -80, 8.4), bench('rest', -86, 8.4), bench('rest', -63.2, 34.8), bench('eat', -82, 34.8), s('chat', -61.6, 12.6, 0, 4), s('exercise', -70, 7.4, 0, 3), s('view', -72, 14.4, 180, 2), s('stroll', -76, 33, 90, 3, { path: [[-60, 12], [-60, 31], [-74, 33], [-92, 31], [-92, 12], [-76, 10]] }), s('study', -92, 26, 90, 2), s('garden', -57, 24, 90, 2),
  bench('view', 36, 12), bench('rest', 36, -14), s('stroll', 37.5, 10, 0, 2, { path: [[37.5, -20], [37.5, 40]] }),
];

/** Nhà ở theo khu, dùng cho người sinh thêm và người do người chơi tạo. */
export const HOMES = { school: ['Trường học', 12, -36], shopping: ['Phố thương mại', -4, 24], seaside: ['Bãi biển', -16, 68], harbor: ['Bến cá', 78, 68], flower: ['Vườn hoa', 82, 18], forest: ['Đồi rừng', 74, -22], residential: ['Khu dân cư', -46, -24], park: ['Công viên', -74, 18] };
const GIVEN = { f: ['An', 'Linh', 'Chi', 'Diệp', 'Hà', 'Hạnh', 'Khánh', 'Lan', 'Loan', 'Ly', 'My', 'Nhi', 'Oanh', 'Quỳnh', 'Tâm', 'Thảo', 'Trang', 'Tú', 'Uyên', 'Yến'], m: ['Anh', 'Bảo', 'Cường', 'Đức', 'Giang', 'Hùng', 'Huy', 'Khoa', 'Lâm', 'Minh', 'Nam', 'Phong', 'Phúc', 'Quang', 'Thành', 'Tiến', 'Trung', 'Tùng', 'Việt', 'Vinh'] };
const HAIR = ['#23222f', '#34333c', '#3a2a24', '#5a3b2e', '#6b4030', '#8a5a3a'], CLOTH = ['#ffffff', '#dff1ff', '#ffe6ee', '#fff3b8', '#e2f3df', '#e8e0f6'], KNIT = ['#2f4a7a', '#5a4a3a', '#b0552f', '#5a6a4a', '#6a4a4a', '#3f6f78'], LOWER = ['#3b4a78', '#4a4a52', '#7a4a78', '#a8554a', '#2f6fa8', '#5a5a42', '#d08a5a'];
/** Người thứ k ngoài 20 người đầu: sinh từ số thứ tự nên máy nào cũng ra cùng một người. */
export function born(k) {
  let a = k * 2654435761 >>> 0; const r = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }, one = l => l[Math.floor(r() * l.length)]; r();
  const sex = k % 2 ? 'm' : 'f', years = Math.round([7 + r() * 5, 13 + r() * 5, 19 + r() * 21, 19 + r() * 21, 41 + r() * 18, 60 + r() * 22][Math.floor(r() * 6)]), age = ageOf(years), zone = Object.keys(HOMES)[k % 8], [, x, z] = HOMES[zone], title = age === 'elder' ? (sex === 'm' ? 'Ông ' : 'Bà ') : age === 'middle' ? (sex === 'm' ? 'Chú ' : 'Cô ') : '', name = GIVEN[sex][(k >> 1) % 20], again = Math.floor(k / 40), top = one(['shirt', 'vest']);
  const habits = HABITS.map(h => h[0]).filter(h => !(age === 'child' && /work|fish/.test(h)) && !(age === 'elder' && h === 'study') && !(h === 'swim' && zone !== 'seaside') && !(h === 'fish' && zone !== 'harbor')), habit = zone === 'seaside' && r() < .5 ? 'swim' : one(habits);
  return { id: 'them-' + k, name: title + name + (again ? ' ' + 'BCDE'[again - 1] : ''), years, age, sex, role: { child: 'em bé', teen: 'học sinh', adult: 'cư dân mới', middle: 'hàng xóm', elder: 'người cao tuổi' }[age], zone, home: [x + (r() - .5) * 8, z + (r() - .5) * 8], pers: Array.from({ length: 5 }, () => +(r() * 2 - 1).toFixed(2)), habit, gear: [],
    wear: { hair: one(['long', 'bob', 'pony']), hairC: age === 'elder' ? '#d0d0d8' : one(HAIR), top, shirt: one(CLOTH), topC: one(KNIT), skirt: one(LOWER), bottom: years > 18 ? 'longskirt' : undefined, bow: r() < .5 ? 'on' : 'off', glasses: r() < .2 ? 'round' : undefined } };
}
/** Người do người chơi tạo: { id, name, years, sex, zone, pers, habit, hair, hairC, shirt, skirt }. Chỉ nhận giá trị hợp lệ. */
export function custom(c) {
  const hex = (v, d) => (/^#[0-9a-f]{6}$/i.test(v) ? v : d), zone = HOMES[c.zone] ? c.zone : 'seaside', [, x, z] = HOMES[zone], years = Math.max(5, Math.min(95, Math.round(+c.years) || 25)), habit = HABITS.some(h => h[0] === c.habit) ? c.habit : 'stroll';
  return { id: String(c.id), mine: true, name: String(c.name ?? '').trim().slice(0, 16) || 'Bạn mới', years, age: ageOf(years), sex: c.sex === 'm' ? 'm' : 'f', role: 'người do bạn tạo', zone, home: [x, z], pers: Array.from({ length: 5 }, (_, i) => Math.max(-1, Math.min(1, +c.pers?.[i] || 0))), habit, gear: [],
    wear: { hair: ['long', 'bob', 'pony'].includes(c.hair) ? c.hair : 'bob', hairC: hex(c.hairC, '#3a2a24'), top: 'shirt', shirt: hex(c.shirt, '#ffffff'), skirt: hex(c.skirt, '#3b4a78'), bottom: years > 18 ? 'longskirt' : undefined, bow: 'off' } };
}

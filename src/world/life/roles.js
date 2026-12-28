// Vai và lịch trong ngày: ai bán hàng, ai đi học, ai câu cá, ai chơi trên bãi biển. Thuần dữ liệu để kiểm thử đọc được.
// Trong giờ có vai thì người đó theo lịch viết sẵn ở đây; hết giờ thì bộ não chung chọn việc như những người khác.
import { ageOf, SPOTS, FOLK } from './cast.js';
import { moduleById, toWorld } from '../layout.js';
import { STALLS } from '../props.js';

/** Dân cư có nghề, có chỗ: cùng cách ghi với FOLK trong cast.js. */
const V = '#2f3950', NAVY = '#3b4a78', uni = (hair, hairC, o) => ({ hair, hairC, top: 'vest', topC: V, skirt: NAVY, bow: 'on', ...o }), tee = (hair, hairC, shirt, skirt, o) => ({ hair, hairC, top: 'shirt', shirt, skirt, bow: 'off', ...o });
/** Chó đi cùng chủ: tên, màu lông lưng, màu lông bụng, cỡ, kiểu tai (dựng hoặc cụp). */
export const DOGS = { phuc: { name: 'Mực', back: '#3a2f2c', belly: '#c99a66', size: 1, ear: 'up' }, my: { name: 'Bông', back: '#fdf6ea', belly: '#ffffff', size: .72, ear: 'down' } };
export const CREW = [
  // trường học
  ['vy', 'Vy', 16, 'f', 'học sinh', 'school', [10, -40], [.7, .2, .3, .3, -.2], uni('long', '#2a2530'), ['bag'], 'chat'],
  ['hieu', 'Hiếu', 15, 'm', 'học sinh', 'school', [6, -44], [.2, .3, .7, .4, .1], uni('bob', '#34333c', { glasses: 'square' }), ['bag'], 'study'],
  ['ngoc', 'Ngọc', 17, 'f', 'lớp trưởng', 'school', [18, -44], [.4, -.1, .4, .9, .4], uni('pony', '#3a2a24'), [], 'read'],
  ['kien', 'Kiên', 16, 'm', 'học sinh', 'school', [-4, -34], [.8, .8, .1, -.4, -.8], tee('bob', '#23222f', '#ffffff', '#2f6fa8'), [], 'exercise'],
  ['khai', 'Khải', 17, 'm', 'thủ môn', 'school', [-10, -38], [.1, .8, -.1, .3, .2], tee('bob', '#4a3226', '#ffd56b', '#33405e'), ['band'], 'exercise'],
  ['tram', 'Trâm', 16, 'f', 'học sinh', 'school', [0, -40], [.6, .9, .3, .1, -.5], tee('pony', '#6b4030', '#ffffff', '#2f6fa8'), [], 'exercise'],
  ['duong', 'Thầy Dương', 38, 'm', 'dạy thể dục', 'school', [-14, -20], [.6, .9, 0, .6, -.2], tee('bob', '#2a2530', '#e2574c', '#33405e'), ['cap'], 'exercise'],
  // phố thương mại
  ['loc', 'Bác Lộc', 52, 'm', 'bán cá', 'shopping', [-29, 24], [.8, .3, -.2, .7, -.4], tee('bob', '#5a5a64', '#cfe4f2', '#33405e'), ['apron', 'band'], 'work'],
  ['sen', 'Cô Sen', 42, 'f', 'bán hoa', 'shopping', [5, 16], [.6, -.1, .3, .6, .4], tee('long', '#4a3226', '#ffe6ee', '#5fa463', { bottom: 'longskirt' }), ['apron'], 'garden'],
  ['tai', 'Chú Tài', 48, 'm', 'bán rau quả', 'shopping', [-12, 16], [.9, .2, 0, .6, -.1], tee('bob', '#3a3a44', '#e2f3df', '#5a4a3a'), ['apron', 'straw'], 'work'],
  ['kim', 'Kim', 20, 'f', 'bán trà sữa', 'shopping', [-12, 24], [.9, .5, .5, .3, -.5], tee('pony', '#c08a5a', '#fff3b8', '#a566a8'), ['apron'], 'chat'],
  ['thuy', 'Thủy', 33, 'f', 'nội trợ', 'shopping', [-20, 22], [.3, .1, .2, .5, .1], tee('bob', '#3a2a24', '#e8e0f6', '#7a4a78', { bottom: 'longskirt' }), ['tote'], 'shop'],
  ['duy', 'Duy', 24, 'm', 'sinh viên', 'shopping', [0, 20], [.5, .4, .8, -.5, -.3], tee('bob', '#5a3b2e', '#dff1ff', '#4a4a52', { glasses: 'round' }), ['bag'], 'eat'],
  // bãi biển
  ['dat', 'Đạt', 22, 'm', 'chơi bóng chuyền', 'seaside', [8, 69], [.6, .95, .2, 0, -.6], tee('bob', '#3a2a24', '#ff9f43', '#2f4a6a', { top: 'vest', topC: '#ff8a3c', beach: true }), ['band'], 'swim'],
  ['han', 'Hân', 21, 'f', 'chơi bóng chuyền', 'seaside', [10, 69], [.8, .9, .3, 0, -.4], tee('pony', '#4a3226', '#ffffff', '#e2574c', { top: 'vest', topC: '#e2574c', beach: true }), [], 'swim'],
  ['kha', 'Kha', 23, 'm', 'chơi bóng chuyền', 'seaside', [12, 71], [.2, .9, .1, .2, -.9], tee('bob', '#23222f', '#7fc4ea', '#33405e', { top: 'vest', topC: '#2f8fd0', beach: true }), [], 'swim'],
  ['truc', 'Trúc', 22, 'f', 'chơi bóng chuyền', 'seaside', [7, 72], [.5, .85, .4, .1, 0], tee('bob', '#6b4030', '#fff3b8', '#3f86b8', { top: 'vest', topC: '#ffd23f', beach: true }), ['cap'], 'swim'],
  ['ti', 'Tí', 9, 'm', 'em bé', 'seaside', [-16, 71], [.8, .95, .6, -.7, -.9], tee('bob', '#23222f', '#ff9d8a', '#3f86b8', { beach: true }), [], 'exercise'],
  ['na', 'Na', 6, 'f', 'em bé', 'seaside', [-11, 72], [.4, .5, .9, -.3, 0], tee('pony', '#3a2a24', '#ffd9e4', '#ff7fa8', { bow: 'on' }), ['straw'], 'view'],
  ['soc', 'Sóc', 8, 'm', 'em bé', 'seaside', [-18, 72], [.6, .9, .7, -.6, -.7], tee('bob', '#5a3b2e', '#9fdcc0', '#5a4a3a', { beach: true }), ['cap'], 'exercise'],
  ['hong', 'Hồng', 34, 'f', 'mẹ của Na', 'seaside', [-10, 70], [.5, 0, .3, .5, .5], tee('long', '#4a3a5a', '#ffffff', '#ff9d8a', { bottom: 'longskirt' }), ['straw'], 'rest'],
  ['bach', 'Bách', 38, 'm', 'khách tắm nắng', 'seaside', [3, 70], [-.2, -.5, .1, -.6, .8], tee('bob', '#3a3a44', '#fff3b8', '#3fae7a', { beach: true }), [], 'swim'],
  ['tin', 'Tín', 26, 'm', 'cứu hộ bãi biển', 'seaside', [-22, 72], [.4, .9, 0, .7, .3], tee('bob', '#2a2530', '#ffffff', '#e2453c', { top: 'vest', topC: '#e2453c', beach: true }), ['band'], 'swim'],
  ['muoi', 'Chú Mười', 50, 'm', 'bán kem', 'seaside', [-3, 66], [.9, .1, .1, .5, 0], tee('bob', '#6a6a74', '#ffffff', '#4a5a6a'), ['apron', 'straw'], 'work'],
  // bến cá
  ['bay', 'Ông Bảy', 66, 'm', 'dân chài', 'seaside', [78, 72], [.1, -.2, 0, .5, .9], tee('bob', '#c8c8d0', '#cfe4f2', '#33405e'), ['straw'], 'fish'],
  ['nam5', 'Chú Năm', 54, 'm', 'dân chài', 'seaside', [92, 70], [.5, .1, .1, .6, -.5], tee('bob', '#4a4a52', '#ffe0b8', '#4a5a6a'), ['band'], 'fish'],
  ['tu', 'Bà Tư', 63, 'f', 'bán hải sản', 'seaside', [86, 68], [.8, .1, -.1, .8, -.3], tee('bob', '#9a9aa4', '#f4ecd8', '#5a6a8a', { bottom: 'longskirt' }), ['apron', 'straw'], 'work'],
  // công viên
  ['lanh', 'Bà Lành', 69, 'f', 'dạy dưỡng sinh', 'park', [-68, 9], [.5, .3, .1, .6, .9], tee('bob', '#d8d8de', '#ffffff', '#c86a7a', { bottom: 'longskirt' }), [], 'exercise'],
  ['tho', 'Ông Thọ', 74, 'm', 'kỳ thủ', 'park', [-84, 11], [.2, -.4, .3, .4, .8], tee('bob', '#e6e6ec', '#f4ecd8', '#5a4a3a', { glasses: 'round' }), [], 'read'],
  ['mit', 'Mít', 6, 'f', 'em bé', 'park', [-64, 14], [.7, .9, .8, -.6, -.8], tee('bob', '#4a3226', '#fff3b8', '#3fae7a', { bow: 'on' }), [], 'exercise'],
  ['bon', 'Bon', 8, 'm', 'em bé', 'park', [-66, 12], [.6, .9, .5, -.7, -.8], tee('bob', '#2a2530', '#7fc4ea', '#b0552f'), ['cap'], 'exercise'],
  // đồi chùa, vườn hoa
  ['thanh', 'Thanh', 24, 'f', 'trông chùa', 'forest', [77, -52], [-.1, -.2, .2, .9, .8], tee('long', '#1f1e2a', '#ffffff', '#d8402f', { bottom: 'longskirt' }), [], 'work'],
  ['phat', 'Phát', 27, 'm', 'người leo núi', 'forest', [72, -10], [.6, .9, .9, 0, 0], tee('bob', '#4a3a2a', '#fff3b8', '#5a6a4a'), ['bag', 'cap'], 'view'],
  ['vu', 'Vũ', 26, 'm', 'đang hẹn hò', 'flower', [82, 17], [.5, .1, .4, 0, .3], tee('bob', '#3a2a24', '#dff1ff', '#4a5a6a'), [], 'stroll'],
  ['chau', 'Châu', 25, 'f', 'đang hẹn hò', 'flower', [83, 17], [.6, 0, .6, 0, .3], tee('long', '#6b4030', '#ffffff', '#ff9cc0', { bow: 'on' }), [], 'stroll'],
  // người chạy bộ, dắt chó, đi làm bằng tàu
  ['khoa', 'Khoa', 28, 'm', 'chạy bộ mỗi ngày', 'residential', [-44, 34], [.3, .95, .2, .7, 0], tee('bob', '#2a2530', '#ff8a5c', '#2b3550'), ['band'], 'exercise'],
  ['yen', 'Yến', 27, 'f', 'chạy bộ mỗi ngày', 'residential', [-46, 36], [.6, .9, .3, .5, .1], tee('pony', '#5a3b2e', '#7fe0d0', '#33405e'), ['cap'], 'exercise'],
  ['phuc', 'Phúc', 41, 'm', 'nuôi chó Mực', 'residential', [-44, -12], [.5, .3, .1, .3, .6], tee('bob', '#34333c', '#e2f3df', '#4a5a6a'), [], 'stroll'],
  ['my', 'My', 19, 'f', 'nuôi chó Bông', 'residential', [-50, 6], [.8, .6, .5, -.1, 0], tee('long', '#8a5a3a', '#ffe6ee', '#4a5a8a', { bow: 'on' }), [], 'stroll'],
  ['lam', 'Lâm', 35, 'm', 'nhân viên văn phòng', 'seaside', [20, 58], [-.3, -.1, .1, .9, .4], uni('bob', '#2a2530', { topC: '#3a4152', skirt: '#2b2f3a', bow: 'off' }), ['bag'], 'read'],
].map(([id, name, years, sex, role, zone, home, pers, wear, gear, habit]) => ({ id, name, years, sex, age: ageOf(years), role, zone, home, pers, wear, gear, habit, dog: DOGS[id] }));
export const NAMED = [...FOLK, ...CREW];
for (const f of NAMED) if (f.sex === 'f' && f.years >= 20 && !f.wear.beach && !f.wear.legs) { if (/chạy bộ/.test(f.role)) f.wear.legs = 'pants'; else f.wear.bottom = 'longskirt'; } // người lớn không mặc váy ngắn kiểu học sinh

/** Nhóm bạn, người nhà của dân mới: thân sẵn khi làng bắt đầu. */
export const PALS = [['hong', 'na'], ['vu', 'chau'], ['dat', 'kha'], ['han', 'truc'], ['kien', 'khai'], ['mai', 'vy'], ['ti', 'soc'], ['ti', 'bin'], ['bong', 'mit'], ['van', 'lanh'], ['tho', 'tuan'], ['bay', 'tam'], ['khoa', 'yen'], ['my', 'tram'], ['phuc', 'binh'], ['lam', 'long'], ['ngoc', 'thu'], ['vy', 'ngoc'], ['kien', 'dung'], ['tai', 'loc'], ['nga', 'thuy']];

/** Một chỗ có vai. pts: chỗ của từng người theo thứ tự trong who, [x, z, hướng]. h: [[từ giờ, tới giờ, 'work' hay 'off']...], bỏ trống mục thứ ba là ngày nào cũng vậy. via: cửa ra vào. */
const st = (act, who, h, pts, o) => ({ act, who, h, pts, x: pts[0][0], z: pts[0][1], rot: pts[0][2] ?? 0, cap: 20, duty: true, ...o });
const wk = (a, b) => [a, b, 'work'], off = (a, b) => [a, b, 'off'];
const DAY = [[7, 17.9]], SHOP = [[7, 23]], MORN = [off(7, 12.8)], room = moduleById('classroom'), inRoom = (x, z, turn) => [...toWorld(room, x, z), turn + room.rotationY], desk = (x, z, k) => { const p = inRoom(x + k * .29, z + .455, 180); return p; };
/** Từ một chỗ trong lớp ra tới cửa, men theo lối trống giữa các dãy bàn. */
const AISLE = (x, z) => [...(x > 27 ? [] : z < -60 ? [[x, -59.95], [27.6, -59.95]] : [[x, -58.1]]), ...(x > 27 || z < -60 ? [[27.6, -58.1]] : []), [19, -58.1], [19, -56.2], [20.1, -56.2]];
const lesson = (students, h) => [
  st('study', students, h, [desk(-.75, -2.6, -1), desk(-.75, -2.6, 1), desk(1.1, -2.6, -1), desk(-.75, -1.05, 1), desk(1.1, -1.05, 1)].slice(0, students.length), { chair: true, via: [20.1, -53.6], aisle: AISLE, doing: 'ngồi học trong lớp', say: ['Em thưa thầy, em hiểu rồi ạ!', 'Bài này khó ghê.', 'Cho mình mượn bút với.'] }),
  st('work', ['binh'], h, [inRoom(.4, -3.75, 180)], { list: ['Write', 'Present', 'Write', 'TalkSure'], via: [20.1, -53.6], aisle: AISLE, doing: 'giảng bài', say: ['Cả lớp chú ý lên bảng nào.', 'Bạn nào trả lời được câu này?', 'Sóng biển là dao động lan truyền đấy các em.'] })];
const A = ['mai', 'vy', 'hieu', 'ngoc', 'thu'], B = ['dung', 'kien', 'khai', 'tram'], P = [[-10, -31], [-4, -31], [-4, -24], [-10, -24]], around = (x, z, r, n, face = 0) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return [x + Math.sin(a) * r, z + Math.cos(a) * r, a * 180 / Math.PI + face]; });
const SELL = { bread: ['hoa', ['Bánh mới ra lò đây!', 'Mời bạn ăn thử miếng này nhé.']], greens: ['tai', ['Rau sớm nay còn đẫm sương!', 'Dưa ngọt lắm, mua đi bạn ơi.']], flowers: ['sen', ['Hoa tươi đây, bó nào cũng thơm.', 'Mua tặng ai một bó không bạn?']], fish: ['loc', ['Cá tươi vừa lên bến đây!', 'Bớt cho một nửa, mua hết nhé!']], food: ['long', ['Bánh nướng nóng hổi đây!', 'Vào ăn đi bạn, thơm lắm!']], tea: ['kim', ['Trà sữa mát lạnh đây!', 'Mua hai tặng một nha!']] };
const front = (s, d) => { const f = s.rot === 0 ? 1 : -1; return [s.x, s.z + f * d, s.rot === 0 ? 180 : 0]; }, stall = id => STALLS.find(s => s.id === id), visit = (...ids) => ids.map((id, i) => { const [x, z, r] = front(stall(id), .95); return [x + (i % 2 ? .4 : -.4), z, r]; });

export const STAGE = [
  // ---- trường: hai nhóm đổi nhau giữa lớp học và sân bóng, nên lúc nào cũng có người ở cả hai nơi
  ...lesson(A, [wk(7, 12.5)]), ...lesson(B, [wk(12.5, 16.5)]),
  st('exercise', B, [wk(7, 12.5), wk(16.5, 18.6), off(8, 11.6)], P, { game: 'football', doing: 'đá bóng', say: ['Chuyền đây, chuyền đây!', 'Sút đi!', 'Đẹp quá!', 'Trượt mất rồi!'] }),
  st('exercise', ['hieu', 'ngoc', 'thu'], [wk(12.5, 17.9)], around(-7, -28, 3.6, 3), { game: 'football', doing: 'tập chuyền bóng', say: ['Đỡ nhé!', 'Tới lượt mình!', 'Ối, xin lỗi!'] }),
  st('chat', ['mai', 'vy'], [wk(12.5, 17.9)], [[11.4, -24.2, 60], [12.3, -23.6, 240]], { loop: 'SitGround', doing: 'ngồi tám chuyện dưới gốc anh đào', say: ['Kể tiếp đi, rồi sao nữa?', 'Thật á? Trời ơi!', 'Cuối tuần ra biển nhé.'] }),
  st('work', ['duong'], [wk(7, 18.6)], [[-7, -19.6, 180]], { list: ['Whistle', 'ArgueWide', 'Clap', 'Look'], doing: 'dạy thể dục', say: ['Chạy lên nào!', 'Chuyền bóng nhanh hơn!', 'Tốt lắm, giữ nhịp nhé!'] }),
  // ---- phố: mỗi quầy một người bán, khách đi từng quầy
  ...STALLS.map(s => st('work', [SELL[s.id][0]], s.id === 'bread' ? [wk(7, 23), ...MORN] : SHOP, [[s.x, s.z + (s.rot === 0 ? -.62 : .62), s.rot]], { list: ['CallOut', 'Present', 'Serve', 'Bow', 'Idle3', 'PresentR'], doing: 'bán hàng', say: SELL[s.id][1], seller: true })),
  st('shop', ['thuy'], [[8, 20]], visit('bread', 'greens', 'fish'), { tour: visit('bread', 'greens', 'fish', 'flowers', 'tea'), doing: 'đi chợ', say: ['Cái này bao nhiêu ạ?', 'Cho chị lấy hai phần nhé.'] }),
  st('eat', ['duy'], [[8, 22.5]], visit('food'), { tour: visit('food', 'tea', 'bread', 'flowers'), treat: true, doing: 'ăn quà vặt', say: ['Ngon quá, thêm phần nữa đi!', 'Nóng, nóng quá!'] }),
  st('shop', ['nga'], [[9, 13]], visit('flowers', 'tea', 'greens'), { tour: visit('flowers', 'tea', 'fish', 'bread', 'food'), doing: 'dạo các quầy', say: ['Dễ thương ghê!', 'Bớt chút đi anh ơi.'] }),
  // ---- bãi biển
  st('exercise', ['dat', 'han', 'kha', 'truc'], DAY, [[6.2, 68.4, 90], [6.2, 71.8, 90], [12, 71.8, -90], [12, 68.4, -90]], { game: 'volley', doing: 'chơi bóng chuyền', say: ['Của mình!', 'Đập đi!', 'Đỡ đẹp!', 'Ăn điểm rồi!'] }),
  st('exercise', ['ti', 'soc', 'bin'], [wk(7, 17.9), ...MORN], around(-17, 74, 2.4, 3), { game: 'tag', r: 4.6, cx: -17, cz: 74, doing: 'chơi đuổi bắt', say: ['Bắt được rồi nhé!', 'Đố cậu đuổi kịp!', 'Ha ha, trượt rồi!'] }),
  st('rest', ['na', 'hong'], DAY, [[-10.1, 76.1, 200], [-11.7, 75.9, 110]], { loop: ['Dig', 'SitGround'], doing: 'xây lâu đài cát', say: ['Mẹ xem lâu đài của con này!', 'Đắp thêm cái tháp nữa đi.', 'Sóng tới, sóng tới kìa!'] }),
  st('rest', ['ngan', 'bach'], DAY, [[2.9, 71.3, 177], [21.6, 71.6, 178]], { loop: 'SitSun', doing: 'nằm ghế tắm nắng', say: ['Nắng đẹp quá...', 'Nằm thêm chút nữa thôi.'] }),
  st('work', ['tin'], DAY, [[-23.4, 74.6, 0]], { tour: [[-23.4, 74.6, 0], [-14, 77, 0], [-4, 76.4, 0], [4, 74.6, 0]], doing: 'đi tuần cứu hộ', say: ['Mọi người đừng bơi ra xa nhé!', 'Nhớ bôi kem chống nắng nha.'] }),
  st('work', ['muoi'], DAY, [[-5.6, 65.7, 20]], { list: ['CallOut', 'Serve', 'Present', 'Idle3'], doing: 'bán kem', say: ['Kem dừa mát lạnh đây!', 'Một cây kem chứ bạn nhỏ?'], seller: true }),
  st('stroll', ['vu', 'chau'], [[7, 12.5]], [[-20, 77.2], [-20, 76.4]], { path: [[-22, 76.4], [-3, 78], [16, 76.2], [-3, 78]], pair: true, doing: 'đi dạo mép nước', say: ['Nước mát ghê!', 'Mình chụp chung tấm hình đi.'] }),
  // tối: đốt lửa trại trên cát
  st('chat', ['dat', 'han', 'kha', 'truc', 'ngan', 'tin'], [[18.2, 23]], around(-17, 72.6, 1.75, 6, 180), { loop: 'SitGround', doing: 'quây quần bên lửa trại', say: ['Kể chuyện ma đi!', 'Khoai chín chưa nhỉ?', 'Nghe tiếng sóng thích thật.'] }),
  // ---- bến cá: ba cầu tàu đều có người câu, có quầy hải sản
  st('fish', ['tam', 'bay', 'nam5'], [[5, 19.7]], [[63.3, 88.6, 0], [77.3, 88.6, 0], [92.2, 84, 90]], { doing: 'câu cá', say: ['Suỵt, cá đang rỉa mồi.', 'Con này phải hai cân!', 'Sáng nay biển êm thật.'] }),
  st('work', ['hai', 'tu'], [wk(6, 19.7), off(6, 12.8)], [[87.2, 67.45, 0], [92.8, 67.45, 0]], { list: ['CallOut', 'Serve', 'Present', 'Bow'], doing: 'bán hải sản', say: ['Tôm tươi nhảy tanh tách đây!', 'Mực một nắng đây bà con ơi!'], seller: true }),
  st('fish', ['bay', 'nam5'], [[19.7, 23]], [[63.3, 88.6, 0], [77.3, 88.6, 0]], { doing: 'câu đêm', say: ['Đêm nay mực lên nhiều đấy.'] }),
  // ---- công viên
  st('exercise', ['lanh', 'van', 'cuc'], [[5, 11.6]], [[-68.4, 15.4, 90], [-70.3, 14, 90], [-70.6, 11.8, 90]], { loop: 'TaiChi', doing: 'tập dưỡng sinh', say: ['Hít vào thật sâu... thở ra...', 'Vai thả lỏng nhé.'] }),
  st('chat', ['van', 'lanh'], [[11.6, 18]], [[-80.42, 8.4, 0], [-79.58, 8.4, 0]], { chair: true, doing: 'ngồi ghế đá nói chuyện', say: ['Hồi trẻ tôi hay ra biển lắm.', 'Mấy đứa nhỏ chạy vui quá.'] }),
  st('study', ['tho', 'tuan'], [[8, 18]], [[-86.6, 11.95, 90], [-85.2, 11.95, -90]], { loop: 'SitGround', doing: 'đánh cờ', say: ['Chiếu tướng!', 'Khoan, cho tôi đi lại nước này.', 'Ông tính lâu quá!'] }),
  st('exercise', ['bong', 'mit', 'bon'], [wk(7, 18), ...MORN], around(-63.8, 19, 2, 3), { game: 'tag', r: 3.6, cx: -63.8, cz: 19, doing: 'chơi đuổi bắt', say: ['Một, hai, ba, chạy!', 'Tớ thấy cậu rồi!', 'Không tính, không tính!'] }),
  // ---- vườn hoa, đồi chùa
  st('garden', ['cuc'], [[11.6, 18]], [[84.2, 20.2, 180]], { doing: 'tưới hoa', say: ['Cánh hoa còn non, đừng ngắt nhé.'] }),
  st('work', ['quan'], [[8, 18]], [[74.6, 26.6, 148.7]], { loop: 'Paint', doing: 'vẽ tranh đài phun nước', say: ['Ánh sáng lúc này đẹp quá.', 'Đứng yên một chút, mình vẽ bạn luôn.'] }),
  st('view', ['dao'], [wk(8, 18), off(8, 12.8)], [[81, 17.4, 30]], { tour: [[81, 17.4, 30], [84.2, 22, 60], [90, 20.3, 180], [75, 17.4, -40]], list: ['Photo'], doing: 'chụp ảnh hoa', say: ['Lên hình đẹp quá!', 'Bông này màu lạ ghê.'] }),
  st('stroll', ['vu', 'chau'], [[12.5, 18]], [[78, 16.5], [79, 16.5]], { path: [[78, 16.2], [82.8, 21], [78, 25.8], [73.2, 21]], pair: true, doing: 'hẹn hò trong vườn hoa', say: ['Hoa này hợp với em đấy.', 'Mai mình lại tới nhé.'] }),
  st('work', ['thanh'], [[6, 18]], [[74.6, -57, 180]], { tour: [[74.6, -57, 180], [77.6, -57.2, 180], [76, -56.6, 0]], list: ['Sweep', 'Pray'], doing: 'quét sân chùa', say: ['Mời bạn vào thắp nén hương.'] }),
  st('view', ['phat', 'son'], [[7, 18]], [[71, -8, 0], [70, -9, 0]], { path: [[71, -6], [64, -24], [60, -40], [68, -57.4], [84, -57.4], [68, -57.4], [60, -40], [64, -24]], pair: true, doing: 'leo núi', say: ['Cố lên, sắp tới đỉnh rồi!', 'Trên này gió mát thật.'] }),
  // ---- ngày nghỉ: cả nhà đi chơi, bạn bè rủ nhau dạo phố, ngắm hoa
  st('eat', ['binh', 'hoa', 'mai', 'bong'], [off(12.8, 17.9)], around(-64, 24, 1.5, 4, 180), { loop: 'SitGround', doing: 'dã ngoại cùng cả nhà', say: ['Cả nhà ăn đi cho nóng!', 'Tuần này con học giỏi lắm.', 'Bố ơi, lát chơi cầu lông nhé!', 'Lâu lắm nhà mình mới đông đủ.'] }),
  st('rest', ['hai', 'dao', 'bin'], [off(12.8, 17.9)], around(-28, 75, 1.4, 3, 180), { loop: ['Dig', 'SitGround', 'Dig'], doing: 'xây lâu đài cát cùng cả nhà', say: ['Bố đắp tường, con đào hào!', 'Để mẹ chụp cho hai bố con một tấm.', 'Cao thêm chút nữa đi bố!'] }),
  st('shop', B, [off(12.8, 17.9)], visit('tea', 'food', 'bread', 'flowers'), { tour: visit('tea', 'food', 'bread', 'flowers', 'greens'), doing: 'dạo phố ngày nghỉ', say: ['Uống trà sữa không, tớ mời!', 'Nghỉ hai ngày sướng ghê.', 'Mai còn bài tập đấy nhé.'] }),
  st('shop', ['mai', 'vy', 'ngoc'], [off(8, 12.6)], visit('flowers', 'tea', 'bread'), { tour: visit('flowers', 'tea', 'bread', 'food'), doing: 'dạo phố ngày nghỉ', say: ['Bộ kia xinh quá kìa!', 'Mua bó hoa tặng mẹ nhé.', 'Lát ra vườn hoa đi.'] }),
  st('chat', ['vy', 'ngoc', 'hieu', 'thu'], [off(12.8, 17.9)], around(86, 28, 1.5, 4, 180), { loop: 'SitGround', doing: 'ngồi ngắm hoa cùng bạn', say: ['Hoa rơi đẹp quá.', 'Chụp chung tấm nào!', 'Giá mà ngày nào cũng nghỉ.'] }),
  st('stroll', ['sau', 'phuong'], [off(14, 17.9)], [[-20, 51.4], [-21, 51.4]], { path: [[-40, 51.4], [28, 51.4], [-10, 51.4]], pair: true, doing: 'đi dạo cùng nhau', say: ['Mình già rồi mà vẫn thích đi thế này.', 'Gió biển hôm nay dễ chịu ghê.'] }),
  st('view', ['sau'], [wk(8, 16.5)], [[-84, 56.5, 0]], { tour: [[-84, 56.5, 0], [-88, 66, -40], [-83.2, 60, 90]], list: ['Look', 'Think', 'Look2', 'Stretch'], doing: 'trông hải đăng', say: ['Tàu cá về đông đấy.', 'Đèn này tôi lau mỗi sáng.'] }),
  // ---- chạy bộ, dắt chó, đi làm: có đi ngang đường tàu nên phải chờ tàu qua
  st('exercise', ['khoa', 'yen'], [[5, 11.8], [16.2, 19.6]], [[-20, 51.4], [-21, 51.4]], { path: [[14, 51.4], [14, 63.8], [-16, 63.5], [-44.2, 63.2], [-43.9, 51.4], [-16, 51.4]], run: true, pair: true, jog: true, doing: 'chạy bộ ven biển', say: ['Giữ nhịp thở nhé!', 'Thêm một vòng nữa thôi!'] }),
  st('stroll', ['phuc'], [[5, 11.8], [15.8, 20]], [[-43.9, 22]], { path: [[-43.9, 22], [-43.9, 50], [-44, 63.5], [-20, 64], [14, 63.8], [14, 40], [-20, 20]], doing: 'dắt chó Mực đi dạo', say: ['Mực, đi chậm thôi!', 'Ngoan lắm, đi tiếp nào.'] }),
  st('stroll', ['my'], [[6, 12], [15.5, 19.6]], [[-40, 20]], { path: [[-40, 20], [8, 20], [14, 9], [-20, 2.3], [-60, 3], [-60, 12]], doing: 'dắt chó Bông đi dạo', say: ['Bông ơi, đừng kéo chị!', 'Bông chào mọi người đi nào.'] }),
  st('rest', ['lam'], [wk(6, 9.3), wk(16.2, 18.7)], [[24, 61.2, 180]], { list: ['Look', 'Idle2', 'Think', 'Yawn'], doing: 'đợi tàu ở ga', say: ['Tàu sắp tới rồi.', 'Hôm nay họp lúc chín giờ...'] }),
];
export const ALL_SPOTS = [...SPOTS, ...STAGE];
/** Chỗ có vai của một người lúc `hour`, tính theo thứ tự trong ALL_SPOTS; -1 là rảnh. */
const by = {}; STAGE.forEach((s, i) => { for (const id of s.who) for (const [a, b, d] of s.h) (by[id] ??= []).push([a, b, SPOTS.length + i, d]); });
export const dutyOf = id => by[id] ?? null;

// Mặt bằng phòng ngủ 5 × 6 × 2,9 m. Cửa sổ ở phía −Z, cửa ra vào ở phía +Z, giường bên trái, bàn học bên phải.
const Q = Math.PI / 2;
export const ROOM = { minX: -2.5, maxX: 2.5, minZ: -3, maxZ: 3, height: 2.9 };
/** Vùng camera được phép đứng khi quay theo nhân vật, tránh chui vào tủ và bàn. */
export const CAM = { minX: -2.5, maxX: 2.0, minZ: -2.85, maxZ: 3.05, top: 2.7 };
export const SEAT = { x: 1.66, standZ: -1.74, back: 0.45, slide: 0.43, heading: Q, item: 'chair', text: 'Ngồi ở bàn học', views: { hero: [-1.75, 1.3, 0.14], portrait: [-1.2, 1.16, 0.3], front: [-2.3, 1.35, -0.35], threeq: [-1.9, 1.5, -1.5], full: [-2.9, 1.5, -1.1], back: [-0.9, 1.6, -2.3] } };
export const BEDSEAT = { x: -0.98, standZ: 0.62, back: 0.45, slide: 0, heading: 0, lift: 0.07, free: true, item: 'bed', text: 'Ngồi trên giường' };
export const SEATS = { desk: SEAT, bed: BEDSEAT, bed2: { ...BEDSEAT, x: -1.55 } };
/** Ba mép giường ngồi được: mép trong phòng, cuối giường, mép cửa sổ. from, to: khoảng ngồi dọc theo mép. */
export const EDGES = [{ id: 'room', axis: 'x', from: -1.72, to: -0.62, fix: 0.62, heading: 0 }, { id: 'foot', axis: 'z', from: -1.1, to: 0, fix: -0.02, heading: Q }, { id: 'win', axis: 'x', from: -1.72, to: -0.62, fix: -1.72, heading: Math.PI }];
/** Hai bên nằm được: bên trong phòng và bên cửa sổ; giữa giường là chỗ của thỏ bông. */
export const LANES = { room: -0.12, win: -1.02 };
/** Trên giường: chỗ co chân lên, chỗ tựa gối đọc sách, chỗ nằm; chân hướng về cuối giường (+x). */
export const LIE = { heading: Q, up: [-1.3, -0.08], read: [-1.6, -0.12], rest: [-1.3, -0.12], text: 'Trên giường', views: { hero: [-1.9, 1.75, 1.5], portrait: [-1.35, 1.35, 0.75], front: [-0.7, 1.6, 3], threeq: [-2.4, 1.6, 0.6], full: [-2.7, 1.9, 1.8], back: [-1.6, 1.9, -0.9] } };
export const PLACES = {
  seat: { x: SEAT.x, z: SEAT.standZ, h: Q, name: 'bàn học' }, window: { x: -0.15, z: -2.45, h: Math.PI, name: 'cửa sổ' }, bed: { x: BEDSEAT.x, z: 0.75, h: 0, name: 'giường' }, shelf: { x: 1.72, z: 1.45, h: Q, name: 'kệ sách' }, wardrobe: { x: 1.2, z: 0.66, h: Q, name: 'tủ áo' },
  mirror: { x: 0.28, z: 2.1, h: 0, name: 'gương' }, plant: { x: -1.5, z: 1.95, h: -Q, name: 'cây xanh' }, door: { x: 1.1, z: 2.2, h: 0, name: 'cửa ra vào' }, center: { x: 0.5, z: -0.1, h: 0, name: 'giữa phòng' },
};
/** Đồ dời được: mã, tên, loại, chân đế [x0, x1, z0, z1], chiều cao, tùy chọn {place: chỗ đi tới gắn theo món, flat: không chắn đường, step: góc xoay mỗi lần}. */
export const ITEMS = [
  ['bed', 'Giường', 'bed', [-2.5, -0.3, -1.44, 0.34], 1.17, { place: 'bed', step: 90 }], ['ns1', 'Tủ đầu giường', 'box', [-2.5, -2.03, -1.88, -1.44], 1.1, {}], ['ns2', 'Tủ đầu giường có hoa', 'box', [-2.5, -2.03, 0.34, 0.8], 1.1, {}],
  ['plant1', 'Cây lá to', 'plant', [-2.4, -1.82, -2.8, -2.24], 1.6, {}], ['plant2', 'Chậu cây', 'plant', [-2.42, -1.9, 1.8, 2.3], 1.35, { place: 'plant' }], ['plant3', 'Cây góc phòng', 'plant', [1.95, 2.4, 2.45, 2.87], 1.2, {}],
  ['desk', 'Bàn học', 'desk', [1.88, 2.5, -2.66, -0.67], 1.35, { step: 90 }], ['chair', 'Ghế', 'chair', [0.94, 1.4, -1.98, -1.5], 1.25, { place: 'seat', seat: 'desk' }], ['tower', 'Kệ đèn LED', 'tall', [2.14, 2.5, -0.67, -0.34], 2.4, {}],
  ['wardrobe', 'Tủ quần áo', 'tall', [1.88, 2.5, -0.34, 1.2], 2.42, { place: 'wardrobe', step: 90 }], ['case', 'Tủ sách', 'tall', [2.14, 2.5, 1.2, 1.72], 2.4, { place: 'shelf' }], ['low', 'Tủ thấp', 'box', [-1.66, -0.28, 2.58, 3], 1.15, { step: 90 }],
  ['mirror', 'Gương đứng', 'tall', [0.02, 0.54, 2.8, 3], 1.75, { place: 'mirror' }], ['rug', 'Thảm', 'rug', [-0.13, 1.37, -0.6, 1.45], 0.02, { flat: true, step: 90 }],
];
/** Đồ gắn tường [x0, x1, z0, z1, độ cao]: món cao hơn thì không đặt lọt vào dưới được. */
export const WALL = [[2.18, 2.5, -2.8, -0.7, 1.44], [-2.5, -2.22, -2, -0.6, 2.18], [-1.55, -0.42, 2.76, 3, 1.5], [2.34, 2.5, 1.9, 2.3, 1.1]];
/** Vật cản [x0, x1, z0, z1] khi mọi thứ ở chỗ cũ, chưa tính ghế. */
export const SOLID = ITEMS.filter(i => !i[5].flat && i[0] !== 'chair').map(i => i[3]);
export const CHAIR = [0.94, 1.4, -1.98, -1.5], CLOSET = { x: 1.905, hinges: [[-0.33, -1], [0.1767, -1], [1.19, 1]], open: 1.75, boxes: [[1.42, 1.9, -0.37, -0.29], [1.42, 1.9, 0.14, 0.21], [1.42, 1.9, 1.15, 1.24]] }, DOOR = { to: 'class', walk: [1.12, 1.55], step: [1.12, 2.62], out: 0, inside: ([x, z]) => x > 0.72 && x < 1.52 && z > 2.6, near: ([x, z]) => x > 0.6 && x < 1.65 && z > 1.25, x: 1.614, z: 3.03, open: -1.46, box: [1.54, 1.7, 2.1, 3], keep: [0.7, 1.72, 2.08, 3] };
/** Tám góc nhìn cố định: tên, máy quay, điểm nhìn, góc mở ngang. */
export const SHOTS = [
  ['Lối vào', [0.95, 1.5, 2.8], [-0.42, 0.98, -2], 76], ['Giường', [1.55, 1.45, 1.05], [-2.2, 0.92, -0.75], 74], ['Bàn học', [0.3, 1.5, -2.62], [2.5, 1.12, -1.36], 74], ['Tủ áo', [-1.35, 1.4, 0.75], [2.5, 1.12, 0.7], 72],
  ['Cửa sổ', [-0.3, 1.45, 1.35], [0.1, 1.2, -3], 72], ['Góc đối diện', [1.7, 1.6, -2.55], [-1.15, 0.92, 1], 80], ['Từ trên cao', [0.1, 8.1, 3], [0.05, 0, 0.12], 46], ['Cận cảnh', [1.35, 1.75, -1.2], [2.5, 1.66, -0.98], 48],
];
/** Đồ vật bấm được: mã, tên, mô tả, hộp [x0,y0,z0,x1,y1,z1], công tắc. */
export const HOT = [
  ['door', 'Cửa ra vào', '', [0.7, 0, 2.94, 1.64, 2.1, 3.08], 'door'],
  ['lamp1', 'Đèn đầu giường', '', [-2.42, 0.53, -1.72, -2.18, 0.94, -1.48], 'lamp'], ['lamp2', 'Đèn đầu giường', '', [-2.44, 0.53, 0.32, -2.2, 0.94, 0.56], 'lamp'], ['lamp3', 'Đèn bàn học', '', [2.07, 0.74, -2.43, 2.33, 1.18, -2.17], 'lamp'], ['lamp4', 'Đèn trên tủ thấp', '', [-0.61, 0.67, 2.69, -0.37, 1.08, 2.93], 'lamp'], ['lamp5', 'Đèn trần', '', [0.1, 2.8, -0.15, 0.6, 2.9, 0.35], 'lamp'],
  ['pc', 'Màn hình máy tính', '', [2.2, 0.82, -2.2, 2.34, 1.3, -1.28], 'pc'], ['pc2', 'Thùng máy', '', [1.99, 0.74, -1.13, 2.42, 1.17, -0.91], 'pc'],
  ['tower', 'Kệ đèn LED', '', [2.2, 0.55, -0.66, 2.5, 2.4, -0.35], 'led'],
  ['poster', 'Tranh lớn: Linh dưới mưa hoa', 'Chân dung Linh, tóc dài và áo len, vẽ lại từ chính nhân vật trong studio.', [-2.5, 1.24, -0.12, -2.46, 2.2, 0.56]],
  ['pics', 'Góc ảnh nhỏ', 'Năm khung nhỏ: hoa, đồi chiều, mèo và hai ảnh Linh đổi kiểu tóc.', [-2.5, 1.38, -1.12, -2.46, 2.14, -0.24]],
  ['bunny', 'Thỏ bông', 'Bạn thỏ tròn nằm trên giường, món Linh hay ôm nhất.', [-1.96, 0.5, -0.78, -1.46, 1.05, -0.28]],
  ['bed', 'Giường', 'Giường 1,6 m khung gỗ sồi, chăn hồng hoa anh đào.', [-2.5, 0, -1.5, -0.28, 1.09, 0.4]],
  ['books1', 'Kệ sách trên bàn, tầng dưới', 'Sách, khung ảnh, thỏ bông và dây trầu bà, có dải đèn LED phía dưới.', [2.2, 1.46, -2.8, 2.5, 1.8, -0.7]], ['books2', 'Kệ sách trên bàn, tầng trên', 'Sách và đồ sưu tập, hai chậu trầu bà rủ hai bên.', [2.2, 1.97, -2.8, 2.5, 2.35, -0.7]], ['books3', 'Kệ trên giường', 'Vài cuốn sách, thỏ nhỏ và hai chậu cây rủ.', [-2.5, 2.2, -2, -2.24, 2.66, -0.6]],
  ['case', 'Tủ sách', 'Sáu tầng sách và đồ trang trí, tầng giữa có gấu bông màu nâu nhạt.', [2.14, 0, 1.2, 2.5, 2.4, 1.72]], ['wardrobe', 'Tủ quần áo', '', [1.88, 0, -0.34, 2.5, 2.42, 1.2], 'closet'],
  ['flower1', 'Bình hoa đầu giường', 'Hoa hồng nhạt cắm bình sứ trắng.', [-2.4, 0.53, 0.56, -2.08, 0.96, 0.82]], ['flower2', 'Bình hoa trên bàn', 'Hoa hồng nhạt cắm bình sứ.', [2.1, 0.74, -2.64, 2.42, 1.18, -2.43]], ['flower3', 'Bình hoa trên tủ thấp', 'Hoa hồng nhạt cắm bình sứ trắng.', [-1.6, 0.67, 2.66, -1.28, 1.12, 2.97]],
  ['headset', 'Tai nghe', 'Tai nghe hồng treo trên giá.', [2, 0.74, -1.34, 2.12, 0.98, -1.13]], ['bag', 'Túi xách', 'Túi nâu quai mảnh treo trên móc gỗ.', [2.36, 1.15, 1.93, 2.5, 1.76, 2.28]], ['mirror', 'Gương đứng', 'Gương soi toàn thân. Bảo Linh "đi đến gương" để xem Linh soi gương.', [0.02, 0, 2.82, 0.54, 1.74, 3]],
  ['plant1', 'Cây lớn bên cửa sổ', 'Chậu cây lá to đón nắng cửa sổ.', [-2.45, 0, -2.85, -1.72, 1.6, -2.15]], ['plant2', 'Chậu cây', 'Cây lá xanh trong chậu sứ trắng.', [-2.48, 0, 1.75, -1.85, 1.35, 2.35]], ['desk', 'Bàn học', 'Bàn trắng dài 1,9 m có ba ngăn kéo, bàn phím và lót chuột hồng.', [1.88, 0, -2.66, 2.5, 0.8, -0.68]],
];
/** Trạng thái ánh sáng: ban ngày, đêm trăng, đèn vàng, đèn LED. */
export const LIGHT = { day: { day: 1.32, night: 0, lamp: 0.45, led: 0.6 }, night: { day: 0, night: 2.6, lamp: 2.3, led: 2.2 } };

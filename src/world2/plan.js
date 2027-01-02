// Quy hoạch World 2: một nguồn số liệu duy nhất cho địa hình, đường, sông, công trình, bản đồ và tài liệu.
// Mét, +Y lên, +X đông, +Z nam. Gốc tọa độ là giữa hồ trường ICTU.
export const SIZE = 1000; // nửa cạnh bản đồ: 2 km x 2 km
export const BOUNDS = { x: [-960, 960], z: [-960, 960] };
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Sông Cầu: chảy từ núi phía bắc xuống nam, uốn hai khúc. */
export const RIVER = { half: 44, level: -7, bed: -11, x: z => 372 + 96 * Math.sin(z * 0.0042 + 0.5) + 26 * Math.sin(z * 0.0115 + 1.2) };

/** Mười hai khu. done: đã dựng chi tiết; không có done là mới có khối nền, đường và địa hình. */
export const ZONES = [
  { id: 'ictu', n: 1, name: 'Trường ICTU', x: -14, z: 16, r: 130, done: true },
  { id: 'downtown', n: 2, name: 'Trung tâm', x: 640, z: -60, r: 170 },
  { id: 'old', n: 3, name: 'Phố cổ', x: 545, z: 400, r: 120 },
  { id: 'river', n: 4, name: 'Bờ sông Cầu', x: 290, z: 20, r: 90 },
  { id: 'home', n: 5, name: 'Khu dân cư', x: 20, z: 300, r: 170 },
  { id: 'shop', n: 6, name: 'Phố mua sắm', x: 660, z: 190, r: 90 },
  { id: 'rail', n: 7, name: 'Ga tàu', x: 205, z: 290, r: 70 },
  { id: 'park', n: 8, name: 'Công viên', x: 110, z: -250, r: 90 },
  { id: 'night', n: 9, name: 'Chợ đêm', x: 560, z: 620, r: 80 },
  { id: 'tea', n: 10, name: 'Đồi chè Tân Cương', x: -620, z: 170, r: 240 },
  { id: 'mount', n: 11, name: 'Phố núi', x: -120, z: -640, r: 110 },
  { id: 'sky', n: 12, name: 'Đài quan sát', x: -430, z: -800, r: 60 },
];

/** Đường: [loại, bề rộng, các điểm]. main: có vạch sơn và vỉa hè; lane: đường nhỏ. */
export const ROADS = [
  { id: 'z115', name: 'Đường Z115', w: 11, kind: 'main', pts: [[-470, 120], [-330, 104], [-200, 104], [-46, 104], [100, 104], [205, 104], [300, 104], [470, 104], [560, 98], [800, 92]] },
  { id: 'bac-nam', name: 'Đại lộ Bắc Nam', w: 13, kind: 'main', pts: [[136, 700], [140, 500], [150, 300], [150, 104], [146, -60], [152, -200], [170, -380], [120, -470]] },
  { id: 'dong', name: 'Đại lộ bờ đông', w: 13, kind: 'main', pts: [[560, -420], [556, -260], [552, -100], [560, 98], [600, 260], [610, 420], [590, 600], [540, 760]] },
  { id: 've-song', name: 'Đường ven sông', w: 8, kind: 'main', pts: [[168, -330], [214, -200], [290, -60], [330, 30], [318, 104], [300, 200], [268, 300], [250, 420], [262, 560]] },
  { id: 'doi-che', name: 'Đường lên đồi chè', w: 7, kind: 'lane', pts: [[-470, 120], [-540, 90], [-590, 130], [-560, 200], [-610, 250], [-680, 220], [-720, 150], [-690, 70], [-740, 10]] },
  { id: 'deo', name: 'Đường đèo', w: 7, kind: 'lane', pts: [[120, -470], [60, -520], [-20, -500], [-60, -560], [-110, -620], [-190, -650], [-250, -610], [-320, -650], [-300, -720], [-370, -760], [-430, -778]] },
  { id: 'dan-cu-1', w: 6, kind: 'lane', pts: [[-170, 190], [-60, 186], [60, 190], [150, 192]] },
  { id: 'dan-cu-2', w: 6, kind: 'lane', pts: [[-170, 290], [-50, 284], [60, 288], [150, 290]] },
  { id: 'dan-cu-3', w: 6, kind: 'lane', pts: [[-160, 390], [-40, 392], [70, 388], [148, 390]] },
  { id: 'dan-cu-a', w: 5, kind: 'lane', pts: [[-110, 104], [-106, 190], [-112, 290], [-104, 390]] },
  { id: 'dan-cu-b', w: 5, kind: 'lane', pts: [[30, 104], [26, 188], [34, 286], [28, 390]] },
  { id: 'tay-truong', w: 6, kind: 'lane', pts: [[-200, 104], [-206, 20], [-198, -80], [-150, -170], [-40, -190], [80, -186], [152, -200]] },
  { id: 'tt-1', w: 9, kind: 'main', pts: [[470, -40], [552, -44], [700, -50], [830, -40]] },
  { id: 'tt-2', w: 9, kind: 'main', pts: [[552, -180], [700, -184], [820, -170]] },
  { id: 'tt-3', w: 9, kind: 'main', pts: [[700, -300], [700, -184], [702, -50], [706, 95], [700, 250]] },
  { id: 'pho-co-1', w: 5, kind: 'lane', pts: [[498, 340], [540, 338], [604, 340]] },
  { id: 'pho-co-2', w: 5, kind: 'lane', pts: [[500, 430], [540, 428], [610, 420]] },
  { id: 'pho-co-3', w: 5, kind: 'lane', pts: [[540, 300], [540, 428], [536, 520]] },
];
export const RAIL = { x: 205, pts: [[222, 760], [214, 640], [205, 480], [205, 100], [214, -120], [196, -300], [188, -420]] };
/** Cầu đường bộ, cầu đi bộ: [z, bề rộng, tên]. */
export const BRIDGES = [{ id: 'cau-gia-bay', name: 'Cầu qua sông Cầu', z: 104, w: 14, kind: 'road' }, { id: 'cau-di-bo', name: 'Cầu đi bộ', z: 380, w: 4.5, kind: 'foot' }];

/** Khuôn viên trường: mặt bằng phẳng ở cao độ 0. Bố cục tham khảo ảnh chụp thật (xem WORLD2_ARCHITECTURE.md). */
export const CAMPUS = { x: [-132, 92], z: [-72, 92] };
export const LAKE = { x: [-38, 38], z: [-26, 26], level: -0.95, bed: -2.8 };
/** C1 nhìn xuống hồ: mặt tiền z = -40. Toàn bộ tọa độ dưới đây là góc công trình. */
export const C1 = { x0: -6, bays: 13, bay: 4, front: -40, depth: 13, floors: 5, H: 3.7, base: 0.45, tower: 7 };
export const LIB = { x: -112, z: 2, w: 46, d: 16, base: 0.3 }; // nhìn sang đông
export const HALL = { x: -84, z: -52, base: 0 };
export const CANTEEN = { x: [54, 80], z: [-20, 2], base: 0.15 };
export const DORMS = [{ x: -2, z: 48, n: 'K1' }, { x: 26, z: 66, n: 'K2' }]; // mái ngói xanh, ba tầng
export const PARKING = { x: [52, 80], z: [14, 34] };
export const COURT = { x: [56, 86], z: [44, 62] };
export const GATE = { x: -50, z: 90 };
export const PLAZA = { x: [-96, -58], z: [-36, 40] };

/** Góc nhìn điện ảnh và điểm tới: [x, z, hướng nhân vật, hướng máy, nghiêng, khoảng cách]. hướng: 0 nhìn về +Z. */
const D = Math.PI;
export const SPOTS = [
  { id: 'cong', name: 'Cổng trường', x: -50, z: 97.5, h: D, pitch: 0.05, dist: 5.2 },
  { id: 'ho', name: 'Góc chéo bờ hồ', x: -44, z: 33, h: D - 0.74, pitch: 0.06, dist: 5 },
  { id: 'hanh-lang', name: 'Hành lang tầng 5', x: 12, z: -41.3, y: C1.base + C1.H * 4, h: 0.25, pitch: 0.24, dist: 3 },
  { id: 'san', name: 'Sân trường', x: -66, z: 22, h: D + 0.95, pitch: 0.06, dist: 5 },
  { id: 'hang-cay', name: 'Hàng hoàng yến', x: -45, z: 27, h: D, pitch: 0.04, dist: 4.6 },
  { id: 'lop', name: 'Lớp học C1', x: 16.1, z: -41.6, h: D, pitch: 0.1, dist: 3, y: C1.base },
  { id: 'dai', name: 'Đài quan sát', x: -430, z: -789, h: 0.62, pitch: 0.16, dist: 6 },
];
export const SPAWN = SPOTS[0];
export const inCampus = (x, z, pad = 0) => x > CAMPUS.x[0] - pad && x < CAMPUS.x[1] + pad && z > CAMPUS.z[0] - pad && z < CAMPUS.z[1] + pad;
export const campusK = (x, z) => { const dx = Math.max(CAMPUS.x[0] - x, 0, x - CAMPUS.x[1]), dz = Math.max(CAMPUS.z[0] - z, 0, z - CAMPUS.z[1]); return 1 - smooth(0, 55, Math.hypot(dx, dz)); };

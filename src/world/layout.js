// MASTER_WORLD_LAYOUT: một hệ tọa độ cho cả thế giới. Đơn vị mét, +Y lên, +X đông, +Z nam.
// Thuần dữ liệu (không phụ thuộc Three.js) để trình duyệt và kiểm thử cùng đọc.
import CAMPUS from './campus/map.json' with { type: 'json' };
import HALL from './campus/modules.json' with { type: 'json' };
import HALL_ITEMS from './campus/instances.json' with { type: 'json' };
import { ROOM as BEDROOM } from '../environment/BedroomPlan.js';

/** Gốc của khuôn viên trường (tâm sân trường campus) trong thế giới. */
export const CAMPUS_ORIGIN = [0, 0, -160];
const onCampus = ([x, z]) => [x + CAMPUS_ORIGIN[0], z + CAMPUS_ORIGIN[2]];

const zone = (id, name, x, z, elevation) => ({ id, name, x, z, elevation });
export const ZONES = [
  zone('house', 'Khu nhà chính', [-45, -6], [-28, 30], 'phẳng 0 m'),
  zone('residential', 'Khu dân cư', [6, 140], [-55, 52], 'thoải lên 1,5 m về phía đông'),
  zone('park', 'Công viên Nhật Bản', [-182, -55], [-58, 58], 'phẳng 0 m, hồ sâu 1,6 m'),
  zone('shopping', 'Phố thương mại', [-110, 135], [66, 116], 'phẳng 0 m'),
  zone('forest', 'Đồi rừng', [-295, -132], [-258, -62], 'đỉnh đồi 16 m'),
  zone('school', 'Trường học', [-120, 120], [-250, -70], 'phẳng 0 m'),
  zone('riverside', 'Bờ sông', [-295, 295], [132, 212], 'lòng sông sâu 2,5 m'),
  zone('flower', 'Vườn hoa bốn mùa', [155, 285], [-68, 95], 'gò thoải 1,2 m'),
];

const road = (id, width, points) => ({ id, width, points });
export const ROADS = [
  road('main-axis', 6, [[0, -70], [0, 156]]),
  road('house-path', 2, [[-18.83, 4.45], [-18.83, 12], [0, 12]]),
  road('east-road', 4, [[0, -14], [170, -14]]),
  road('residential-loop', 3, [[40, -14], [40, 36], [100, 36], [100, -14]]),
  road('west-road', 4, [[0, 40], [-80, 40]]),
  road('park-loop', 3, [[-80, 40], [-80, -40], [-175, -40], [-175, 40], [-80, 40]]),
  road('pond-west', 3, [[-175, 0], [-157, 0]]),
  road('pond-east', 3, [[-97, 0], [-80, 0]]),
  road('forest-trail', 2.4, [[-175, -40], [-180, -80], [-200, -102], [-238, -122], [-256, -158], [-242, -188], [-222, -172]]),
  road('school-forest', 2.5, [[-80, -160], [-130, -160], [-170, -136], [-200, -102]]),
  road('shopping-street', 8, [[-110, 90], [132, 90]]),
  road('park-shopping', 4, [[-80, 40], [-80, 90]]),
  road('garden-link', 3, [[132, 90], [170, 70], [170, -14]]),
  road('garden-loop', 3, [[170, -14], [170, -50], [260, -50], [260, 70], [170, 70]]),
  road('riverside-walk', 3, [[-240, 150], [240, 150]]),
  road('south-bank-link', 3, [[0, 188], [0, 200]]),
  road('south-bank', 3, [[-200, 200], [200, 200]]),
  road('hall-apron', 3, [[-7, -219], [7, -219]]),
  ...CAMPUS.paths.map(p => road('campus-' + p.id, p.width, p.points.map(onCampus))),
];
export const PLAZAS = [
  ...CAMPUS.open_areas.map(a => ({ id: a.id, x: a.x, z: a.z.map(z => z + CAMPUS_ORIGIN[2]) })),
  { id: 'station-square', x: [-12, 12], z: [70, 84] },
];
/** Ô đất campus đã duyệt nhưng chưa xây: vùng phát triển mở rộng. */
export const RESERVED = CAMPUS.building_pads.filter(p => !['lecture-hall', 'classrooms'].includes(p.id))
  .map(p => ({ id: p.id, name: p.name, x: p.x, z: p.z.map(z => z + CAMPUS_ORIGIN[2]) }));

export const WATER = {
  river: { z: [158, 186], depth: 2.5, level: -0.9 },
  pond: { x: -127, z: 0, rx: 28, rz: 20, depth: 1.6, level: -0.45 },
  stream: [[-235, -190], [-264, -140], [-270, -80], [-264, 0], [-256, 80], [-250, 160]],
};
export const HILL = { x: -222, z: -172, r: 80, top: 9, height: 16 };

const box = (id, x, z, y, when) => ({ id, x, z, y, ...(when && { when }) });
const R = BEDROOM;
const bedroomShell = [
  box('tuong_bac', [-2.7, 2.7], [-3.35, -3], [0, 3]),
  box('tuong_tay', [-2.7, R.minX], [-3.35, 3.35], [0, 3]), box('tuong_dong', [R.maxX, 2.7], [-3.35, 3.35], [0, 3]),
  box('tuong_nam_trai', [-2.7, 0.7], [3, 3.35], [0, 3]), box('tuong_nam_phai', [1.66, 2.7], [3, 3.35], [0, 3]),
  box('cua_dong', [0.7, 1.66], [3, 3.2], [0, 2.1], 'door:closed'),
];
const classroomShell = [
  box('tuong_bang', [-4.8, 4.8], [-4.8, -4.25], [0, 3.3]), box('tuong_sau', [-4.8, 4.8], [5.4, 5.55], [0, 3.3]),
  box('tuong_cua_so', [-4.8, -4.6], [-4.8, 5.55], [0, 3.3]),
  box('tuong_cua_a', [4.6, 5.03], [-4.8, 3.42], [0, 3.3]), box('tuong_cua_b', [4.6, 5.03], [4.38, 5.55], [0, 3.3]),
  box('cua_dong', [4.6, 4.7], [3.42, 4.38], [0, 2.15], 'door:closed'),
];

export const MODULES = [
  {
    id: 'bedroom', name: 'Phòng ngủ', zone: 'house', position: [-20, 0.03, 0], rotationY: 0, loadRadius: 40, unloadRadius: 55,
    local: { x: [R.minX, R.maxX], y: [0, R.height], z: [R.minZ, R.maxZ] }, footprint: { x: [-2.8, 2.8], z: [-3.45, 3.45] },
    connectors: [{ id: 'door', local: [1.17, 3.4], road: 'house-path' }],
    colliders: bedroomShell, floors: [{ x: [-2.5, 2.5], z: [-3, 3.35], y: 0 }], states: { door: 'closed' },
    studio: 'index.html?space=bedroom',
  },
  {
    id: 'classroom', name: 'Lớp học', zone: 'school', position: [-68.6, 0.03, -222], rotationY: -90, loadRadius: 45, unloadRadius: 60,
    local: { x: [-4.6, 4.6], y: [0, 3.2], z: [-4.6, 5.4] }, footprint: { x: [-4.85, 5.1], z: [-4.85, 5.7] },
    connectors: [{ id: 'door', local: [5.1, 3.9], road: 'campus-north-corridor' }],
    colliders: classroomShell, floors: [{ x: [-4.6, 5.05], z: [-4.6, 5.4], y: 0 }], states: { door: 'closed' },
    studio: 'index.html?space=class',
  },
  {
    id: 'auditorium', name: 'Hội trường 160 chỗ', zone: 'school', position: [0, 0, -230], rotationY: 0, loadRadius: 70, unloadRadius: 90,
    local: { x: [-9, 9], y: [0, 5], z: [-8, 8] }, footprint: { x: [-9.3, 9.3], z: [-8.3, 9] },
    connectors: [{ id: 'door-west', local: [-6, 8.2], road: 'hall-apron' }, { id: 'door-east', local: [6, 8.2], road: 'hall-apron' }],
    colliders: hallColliders(), floors: HALL['lecture-hall'].floors,
    states: Object.fromEntries(HALL['lecture-hall'].interactive_nodes.map(n => [n.node, 'closed'])),
  },
  {
    id: 'empty-land', name: 'Bãi đất trống (nền campus)', zone: 'school', position: CAMPUS_ORIGIN, rotationY: 0, loadRadius: Infinity, unloadRadius: Infinity,
    local: { x: CAMPUS.bounds.x, y: [0, 0], z: CAMPUS.bounds.z }, footprint: null, connectors: [{ id: 'gate', local: [0, 90], road: 'main-axis' }],
    colliders: [], floors: [], states: {},
  },
];

/** Tường giảng đường lấy nguyên từ module.json; ghế, bục, bảng tính theo kích thước như campus (ghế gập chỉ cản nửa sau). */
function hallColliders() {
  const walls = HALL['lecture-hall'].colliders.map(c => box(c.id, c.x, c.z, c.y, c.when && `${c.when.object}:${c.when.state}`));
  const items = HALL_ITEMS.filter(i => i.module !== 'lecture-hall').map(i => {
    const m = HALL[i.module], [sx, sy, sz] = m.size_m, fold = (m.interactive_nodes ?? []).some(n => n.action === 'toggle_seat');
    const r = toWorldRect({ position: [i.at[0], 0, i.at[2]], rotationY: i.rot }, [-sx / 2, sx / 2], [-sz / 2, fold ? 0 : sz / 2]);
    return box(i.id, r.x, r.z, [i.at[1], i.at[1] + sy]);
  });
  return [...walls, ...items];
}

/** Đổi điểm trong tọa độ module sang thế giới. Góc xoay là bội của 90 độ. */
export function toWorld(m, x, z) {
  const q = ((Math.round(m.rotationY / 90) % 4) + 4) % 4, [px, , pz] = m.position;
  return q === 0 ? [px + x, pz + z] : q === 1 ? [px + z, pz - x] : q === 2 ? [px - x, pz - z] : [px - z, pz + x];
}
export function toWorldRect(m, x, z) {
  const [a, b] = toWorld(m, x[0], z[0]), [c, d] = toWorld(m, x[1], z[1]);
  return { x: [Math.min(a, c), Math.max(a, c)], z: [Math.min(b, d), Math.max(b, d)] };
}
export const moduleById = id => MODULES.find(m => m.id === id);

export const MASTER_WORLD_LAYOUT = Object.freeze({
  version: '0.1.0', unit: 'm', up: '+Y', east: '+X', south: '+Z',
  bounds: { x: [-298, 298], z: [-266, 214] },
  spawn: { module: 'bedroom', local: [0.5, -0.1], heading: 0 },
  zones: ZONES, roads: ROADS, plazas: PLAZAS, reserved: RESERVED, water: WATER, hill: HILL, modules: MODULES,
});

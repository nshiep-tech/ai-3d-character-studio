// MASTER_WORLD_LAYOUT: một hệ tọa độ cho cả thế giới. Đơn vị mét, +Y lên, +X đông, +Z nam.
// Thuần dữ liệu (không phụ thuộc Three.js) để trình duyệt và kiểm thử cùng đọc.
import HALL from './campus/modules.json' with { type: 'json' };
import HALL_ITEMS from './campus/instances.json' with { type: 'json' };
import { ROOM as BEDROOM } from '../environment/BedroomPlan.js';

// Khu thử 60 x 60 m: đủ bốn module, một ít cảnh quan, nhẹ cho máy yếu.
const zone = (id, name, x, z, elevation) => ({ id, name, x, z, elevation });
export const ZONES = [
  zone('school', 'Khu trường học', [-30, 11], [-30, -5], 'phẳng 0 m'),
  zone('viewpoint', 'Gò ngắm cảnh', [11, 30], [-30, -5], 'đỉnh gò 1,2 m'),
  zone('house', 'Khu nhà chính', [-30, -10.5], [-5, 30], 'phẳng 0 m'),
  zone('garden', 'Vườn ao', [-10.5, 7.5], [-5, 30], 'ao sâu 1,2 m'),
  zone('lot', 'Bãi đất trống', [7.5, 30], [-5, 30], 'phẳng 0 m'),
];

const road = (id, width, points) => ({ id, width, points });
export const ROADS = [
  road('main', 3, [[-23, -6.5], [23, -6.5]]),
  road('classroom-path', 1.6, [[-22.9, -6.5], [-22.9, -11.1]]),
  road('spine', 2.4, [[-12, -6.5], [-12, 15]]),
  road('house-path', 1.6, [[-16.83, 12.6], [-16.83, 15], [-12, 15]]),
  road('south', 2, [[-12, 15], [6, 15]]),
  road('east', 2, [[6, -6.5], [6, 15]]),
  road('pond-west', 2, [[-12, 15], [-12, 22], [-11, 22]]),
  road('pond-east', 2, [[5, 22], [6, 22], [6, 15]]),
  road('lot-path', 2, [[6, 4.5], [18, 4.5]]),
  road('viewpoint-path', 1.8, [[13, -6.5], [13, -13], [18, -18]]),
];
export const PLAZAS = [{ id: 'hall-front', x: [-8, 8], z: [-9, -7.5] }];
/** Ô đất trống để thử đặt công trình mới. */
export const RESERVED = [{ id: 'lot', name: 'Bãi đất trống', x: [10, 26], z: [7, 23] }];

export const WATER = { pond: { x: -3, z: 22, rx: 6, rz: 4.5, depth: 1.2, level: -0.35 } };
export const HILL = { x: 19, z: -19, r: 8.5, top: 3, height: 1.2 };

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
    id: 'bedroom', name: 'Phòng ngủ', zone: 'house', position: [-18, 0.03, 8], rotationY: 0, loadRadius: 12, unloadRadius: 18,
    local: { x: [R.minX, R.maxX], y: [0, R.height], z: [R.minZ, R.maxZ] }, footprint: { x: [-2.8, 2.8], z: [-3.45, 3.45] },
    connectors: [{ id: 'door', local: [1.17, 3.4], road: 'house-path' }],
    colliders: bedroomShell, floors: [{ x: [-2.5, 2.5], z: [-3, 3.35], y: 0 }], states: { door: 'closed' },
    studio: 'index.html?space=bedroom',
  },
  {
    id: 'classroom', name: 'Lớp học', zone: 'school', position: [-19, 0.03, -17], rotationY: -90, loadRadius: 12, unloadRadius: 18,
    local: { x: [-4.6, 4.6], y: [0, 3.2], z: [-4.6, 5.4] }, footprint: { x: [-4.85, 5.1], z: [-4.85, 5.7] },
    connectors: [{ id: 'door', local: [5.1, 3.9], road: 'classroom-path' }],
    colliders: classroomShell, floors: [{ x: [-4.6, 5.05], z: [-4.6, 5.4], y: 0 }], states: { door: 'closed' },
    studio: 'index.html?space=class',
  },
  {
    id: 'auditorium', name: 'Hội trường 160 chỗ', zone: 'school', position: [0, 0, -18], rotationY: 0, loadRadius: 100, unloadRadius: 120,
    local: { x: [-9, 9], y: [0, 5], z: [-8, 8] }, footprint: { x: [-9.3, 9.3], z: [-8.3, 9] },
    connectors: [{ id: 'door-west', local: [-6, 8.2], road: 'main' }, { id: 'door-east', local: [6, 8.2], road: 'main' }],
    colliders: hallColliders(), floors: HALL['lecture-hall'].floors,
    states: Object.fromEntries(HALL['lecture-hall'].interactive_nodes.map(n => [n.node, 'closed'])),
  },
  {
    id: 'empty-land', name: 'Bãi đất trống', zone: 'lot', position: [18, 0, 15], rotationY: 0, loadRadius: Infinity, unloadRadius: Infinity,
    local: { x: [-8, 8], y: [0, 0], z: [-8, 8] }, footprint: null, connectors: [{ id: 'gate', local: [0, -9], road: 'lot-path' }],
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
  version: '0.2.0', unit: 'm', up: '+Y', east: '+X', south: '+Z',
  bounds: { x: [-30, 30], z: [-30, 30] },
  spawn: { module: 'bedroom', local: [0.5, -0.1], heading: 0 },
  zones: ZONES, roads: ROADS, plazas: PLAZAS, reserved: RESERVED, water: WATER, hill: HILL, modules: MODULES,
});

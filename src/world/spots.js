// Những nơi tới ngay được từ danh sách: at: [x, z, hướng nhân vật], view: [độ nghiêng máy quay, khoảng cách]].
import { MASTER_WORLD_LAYOUT as W, toWorld } from './layout.js';
const HOME = W.modules.find(m => m.id === 'bedroom');
export const SPOTS = [
  { id: 'ngu', name: 'Phòng ngủ', at: [...toWorld(HOME, ...W.spawn.local), 0], view: [0.16, 2.6], ic: '<path d="M3 18v-9M3 14h18v4M21 14v-1.500a3 3 0 00-3-3h-7V14"/><circle cx="7" cy="11" r="1.600"/>' },
  { id: 'deo', name: 'Đỉnh đèo', at: [157, 31, 0], view: [0.06, 5], ic: '<path d="M2.500 19.500l6.500-11 4 6.500 2.500-4 6 8.500z"/><path d="M9 4.500v4M9 4.500l3 1.200-3 1.200"/>' },
  { id: 'hai-dang', name: 'Hải đăng', at: [-84, 72, -0.9], view: [-0.02, 5.5], ic: '<path d="M9.500 9h5l1.500 11.500H8zM9 9V6.500L12 4l3 2.500V9M8.800 14.500h6.400M3 6l3 1M21 6l-3 1"/>' },
  { id: 'nui', name: 'Đỉnh núi', at: [80, -34, -0.9], view: [0.1, 5], ic: '<path d="M2.500 19.500L11 5l10.500 14.500z"/><path d="M8 10.200l1.800 1.500 1.700-1.300 1.700 1.500 1.500-1.300"/>' },
  { id: 'hen', name: 'Điểm hẹn', at: [14, 6, Math.PI], view: [0.1, 5], ic: '<path d="M12 21s6.500-6 6.500-11a6.500 6.500 0 00-13 0c0 5 6.500 11 6.500 11z"/><path d="M12 12.700s-2.600-1.500-2.600-3.200c0-1.500 2-1.900 2.600-.5.6-1.400 2.600-1 2.600.5 0 1.700-2.600 3.200-2.600 3.200z"/>' },
  { id: 'cua-bien', name: 'Cửa biển', at: [51.5, 76.5, -0.74], view: [0.06, 5], ic: '<path d="M4 6.500c2.500-1 13.500-1 16 0M6 10h12M8 6.500V15M16 6.500V15M2.500 19c1.600-1.300 3.200-1.300 4.800 0s3.200 1.300 4.700 0 3.200-1.300 4.800 0 3.100 1.300 4.700 0"/>' },
];
/** Cảnh mở đầu: đứng ở mép nước bãi biển, máy quay thấp ngước lên trời, núi Phú Sĩ bên trái. */
export const OPENING = { x: -5, z: 80.6, h: -0.36, view: [-0.415, 4.3], plane: { a: [6.8, 105, 172.1], b: [-99.4, 105, 173.2], lead: 0.6 } };

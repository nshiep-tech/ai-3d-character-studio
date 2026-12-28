// Loại bề mặt và màu đất tại một điểm. Mặt đất vẽ tay, cỏ, hoa dại và địa hình xa cùng hỏi một chỗ này.
import * as THREE from 'three';
import { LAKE, ZONES, RESERVED, WATER, HILL, HEADLAND, LEVEL, RAIL, MASTER_WORLD_LAYOUT as MW, LOOKOUT, PADDY, TUNNEL, shoreline, TRACK, SCHOOL_COURT, inGutter } from './layout.js';
import { rawHeight, slope } from './terrain.js';
import { inRect, roadGap, moduleRects, HOUSES, houseRect, BUILDINGS, SEASONS } from './props.js';

const area = id => ZONES.find(z => z.id === id), RES = area('residential'), F = area('flower');
const PAVED = [{ x: [-43.4, 34.4], z: [15.8, 24.2] }, { x: [57, 104], z: [56, 72] }, { x: [-60, 36], z: [49.6, 57] }, { x: [57, 104], z: [49.6, 57] }, { x: [-21, 32], z: [-54.8, -49.4] }];
/** Trong đường chạy hình bầu dục, nới thêm pad mét. */
export const onTrack = (x, z, pad = 0) => Math.hypot(x - TRACK.x, Math.max(0, Math.abs(z - TRACK.z) - (TRACK.rz - TRACK.rx))) < TRACK.rx + pad;
export function surface(x, z) {
  const inside = x > -108 && x < MW.bounds.x[1] && z > -74 && z < 98, steep = inside && (z > 44 && x < -58 || x > 107) ? slope(x, z) : 0;
  if (!inside && z < 34 && rawHeight(x, z) < LAKE.level + 0.55 && Math.abs(x - 46) + Math.abs(z + 74) > 14) return 'shore';
  if (steep > 0.95) return Math.abs(z - TUNNEL.z) < 12 && x > 98 && x < 116 ? 'forest' : 'rock';
  if (inRect(x, z, PADDY) && PADDY.plots.some(p => inRect(x, z, p))) return 'paddy';
  if (x > 107 && x < 214 && z > -30) { const h = rawHeight(x, z); if (Math.hypot(x - LOOKOUT.x, z - LOOKOUT.z) < LOOKOUT.r) return 'pave'; return h < LEVEL.sea + 1.6 && z > 60 ? 'sand' : steep > 0.62 ? 'forest' : 'grass'; }
  const head = Math.hypot(x - HEADLAND.x, z - HEADLAND.z) < HEADLAND.r * 1.02, h = rawHeight(x, z);
  if (Math.abs(z - RAIL.z) < 1.9 && x > RAIL.x[0] && x < 108) return 'gravel';
  if (PAVED.some(q => inRect(x, z, q))) return 'pave';
  if (Math.abs(x - WATER.river.center(z)) < 7 && z < 98 && h < (z > 38 ? -3.6 : -0.7)) return 'mud';
  if (z > 60.5 && !(head && h > -2.6) && (Math.abs(x) < 108 || z > shoreline(x) - 14)) return 'sand';
  if (inRect(x, z, RESERVED[0])) return 'lawn';
  if (onTrack(x, z, 0.6) || Math.hypot(x - SCHOOL_COURT.x, z - SCHOOL_COURT.z) < SCHOOL_COURT.r) return 'pave';
  const p = WATER.pond; if (Math.hypot((x - p.x) / p.rx, (z - p.z) / p.rz) < 1.06) return 'mud';
  if (inRect(x, z, RES) && HOUSES.some(q => q.zone === 'residential' && inRect(x, z, houseRect(q), 1.6))) return 'soil';
  if (Math.hypot(x - HILL.x, z - HILL.z) < HILL.r + 3) return 'forest';
  return 'grass';
}
const COLOR = { shore: '#d9c096', grass: '#6c984c', forest: '#54784b', paddy: '#8a8a4a', sand: '#f6e8c6', wet: '#d9c096', deep: '#5fa5a8', rock: '#8f8b9c', pave: '#d8d2d0', gravel: '#b9aeb0', soil: '#dcc79a', lawn: '#5f8a4e', mud: '#8d9474' }, K = Object.fromEntries(Object.entries(COLOR).map(([k, v]) => [k, new THREE.Color(v)]));
const wave = (x, z) => Math.sin(x * 0.11 + 1.3 * Math.sin(z * 0.07)) * Math.sin(z * 0.13 + Math.sin(x * 0.05));
export function groundColor(x, z, out = new THREE.Color()) {
  const s = surface(x, z), w = wave(x, z); out.copy(K[s]);
  if (s === 'shore') { const d = rawHeight(x, z) - LAKE.level; out.copy(K.wet).lerp(K.sand, 0.35 + 0.3 * w); if (d < -0.2) out.lerp(K.deep, Math.min(1, (-0.2 - d) / 1.4)); }
  else if (s === 'sand') { const d = rawHeight(x, z) - LEVEL.sea; out.lerp(K.wet, 1 - THREE.MathUtils.smoothstep(d, 0.02, 0.32)); if (d < -0.8) out.lerp(K.deep, Math.min(1, (-0.8 - d) / 2)); }
  else if (s === 'grass' || s === 'forest') out.lerp(K[w > 0 ? 'soil' : 'forest'], Math.abs(w) * (w > 0 ? 0.12 : 0.4));
  return out;
}
/** Chỗ trống mọc được cỏ, hoa. */
const solid = [...moduleRects, ...BUILDINGS, ...HOUSES.map(houseRect)];
export const grassy = (x, z, pad = 0.15) => { const s = surface(x, z); return (s === 'grass' || s === 'forest') && roadGap(x, z) > pad && !inGutter(x, z, 0.16 + pad * 0.5) && !solid.some(q => inRect(x, z, q, pad)) && !(inRect(x, z, F) && SEASONS.some(q => inRect(x, z, q, 0.2))); };

// Dưới chân là gì: hỏi đường, sàn cầu, sàn nhà, rồi mới tới mặt đất. Hàm thuần để kiểm thử và để chọn tiếng bước chân.
import { ROADS, WATER, LEVEL, RAIL, STATION, FALLS } from './layout.js';
import { surface } from './ground.js';
import { groundHeight } from './terrain.js';
import { PLAZAS } from './layout.js';
export const SURFACES = { asphalt: 'đường nhựa', stone: 'lát đá', wood: 'sàn gỗ', sand: 'cát khô', wet: 'cát ướt', water: 'nước', grass: 'cỏ', trail: 'đường đất', gravel: 'sỏi', leaf: 'lá rừng', floor: 'sàn trong nhà', mud: 'bùn' };
const HULL = ROADS.map(r => { const x = r.points.map(p => p[0]), z = r.points.map(p => p[1]), w = r.width / 2; return [Math.min(...x) - w, Math.max(...x) + w, Math.min(...z) - w, Math.max(...z) + w]; });
const RANK = { asphalt: 3, stone: 2, board: 2, trail: 1 };
function onRoad(x, z) { let best = null; ROADS.forEach((r, k) => { const h = HULL[k]; if (x < h[0] || x > h[1] || z < h[2] || z > h[3] || best && RANK[best] >= RANK[r.kind]) return; for (let i = 1; i < r.points.length; i++) { const [ax, az] = r.points[i - 1], [bx, bz] = r.points[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(ax + dx * t - x, az + dz * t - z) < r.width / 2) { best = r.kind; return; } } }); return best; }
export function underfoot(x, z, y, inside = false) {
  if (inside) return 'floor'; const g = groundHeight(x, z); if (y - g > 0.09) { if (x > STATION.x[0] && x < STATION.x[1] && z > STATION.z[0] - 1 && z < STATION.z[1] + 1) return 'stone'; return Math.abs(z) < 3.4 || Math.abs(z - 53.5) < 3 ? 'asphalt' : 'wood'; } // sàn cao hơn đất: cầu, cầu tàu, hiên nhà
  if (z > 60 && y < LEVEL.sea - 0.02 || Math.hypot(x - FALLS.x, z - FALLS.z) < FALLS.basin && y < 9) return 'water'; const r = onRoad(x, z); if (Math.abs(z - RAIL.z) < 1.5 && x > RAIL.x[0] && x < RAIL.x[1] && r !== 'asphalt' && r !== 'stone') return 'gravel'; if (r) return r === 'board' ? 'wood' : r; if (PLAZAS.some(p => x > p.x[0] && x < p.x[1] && z > p.z[0] && z < p.z[1])) return 'stone';
  const s = surface(x, z); if (s === 'sand') return y < LEVEL.sea + 0.3 ? 'wet' : 'sand'; return { pave: 'stone', gravel: 'gravel', rock: 'stone', forest: 'leaf', mud: 'mud', shore: 'wet', soil: 'trail', paddy: 'mud', lawn: 'grass' }[s] ?? 'grass';
}

// Nhịp ra ngoài của cả làng: ai đang ở trong nhà, ai đang ra ngoài, và người ở xa đi tới đâu.
// Mọi người ra vào qua cửa nhà thật, đi bộ tới nơi cần tới, không hiện ra giữa đường.
import { HOUSES } from '../props.js';
import { SPOTS, OPENING } from '../spots.js';
import { RAIL } from '../layout.js';

/** Phần dân làng ở ngoài trời theo giờ, nối thẳng giữa các mốc. */
const DAY = [[0, 0.04], [5, 0.12], [6.5, 0.4], [8, 0.66], [10, 0.8], [12.5, 0.58], [14, 0.72], [16.5, 1], [18.3, 0.92], [20, 0.5], [22, 0.16], [24, 0.04]];
export function share(h) { h = ((h % 24) + 24) % 24; for (let i = 1; i < DAY.length; i++) if (h <= DAY[i][0]) { const [a, p] = DAY[i - 1], [b, q] = DAY[i]; return p + (q - p) * (h - a) / (b - a); } return DAY[0][1]; }
/** Số riêng 0..1 của một người, máy nào cũng tính ra như nhau. */
export function hash(id, salt = 0) { let h = 2166136261 ^ salt; for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h = Math.imul(h ^ h >>> 15, 2246822507); return ((h ^ h >>> 13) >>> 0) / 4294967296; }
export const START = { share: 0.14, full: 300, beach: 60, spread: 170 }; // giây: lúc nào đủ người, bao lâu thì có người đầu tiên ra biển
/** Bãi biển phía nam đường tàu. */
export const beachy = (x, z) => z > RAIL.z + 1.5 && x > -58 && x < 60;
/** Chỗ ngắm cảnh đẹp: không ai đứng chắn trong tầm này. */
export const QUIET = [...SPOTS.filter(s => s.id !== 'ngu').map(s => [s.at[0], s.at[1]]), [OPENING.x, OPENING.z]], CLEAR = 8.5;

/** Cửa của một căn nhà: at là chỗ đứng trước cửa, into là phía sau cánh cửa. */
export function doorOf(h) { const a = h.rot * Math.PI / 180, s = Math.sin(a), c = Math.cos(a), sea = h.zone === 'seaside', e = sea ? -(h.v > 0.5 ? 1 : -1) * h.w * 0.29 : 0, p = d => [h.x + c * e + s * d, h.z - s * e + c * d]; return { at: p(sea ? 5.9 : h.d / 2 + 1.1), into: p(h.d / 2 - 0.7) }; }
const DOORS = HOUSES.map(doorOf);
/** Nhà của một người: một trong ba căn gần nơi ở nhất. */
export function homeOf(f) { return [...DOORS].sort((a, b) => Math.hypot(a.at[0] - f.home[0], a.at[1] - f.home[1]) - Math.hypot(b.at[0] - f.home[0], b.at[1] - f.home[1]))[Math.floor(hash(f.id, 5) * 3)]; }

export class Presence {
  constructor() { this.t = 0; this.map = new Map(); this.first = true; }
  of(f) {
    let p = this.map.get(f.id); if (!p) { const door = homeOf(f); this.map.set(f.id, p = { id: f.id, out: false, x: door.at[0], z: door.at[1], h: 0, y: 0, door, at: -1, slot: 0, r: hash(f.id), late: START.beach + hash(f.id, 9) * START.spread, need: 0, walk: null, i: 0, sit: 0 }); }
    return p;
  }
  /** Người này lúc này có muốn ở ngoài không. duty: đang có việc theo lịch. */
  wants(p, hour, duty, shared) {
    if (p.need > this.t) return true; const ramp = shared ? 1 : START.share + (1 - START.share) * Math.min(1, this.t / START.full), sway = shared ? 0 : Math.sin(this.t / 97 + p.r * 40) * 0.06;
    return p.r * (duty ? 0.7 : 1) + sway + (shared ? 0 : p.out ? -0.03 : 0.03) < share(hour) * ramp;
  }
  /** Chưa tới lúc ra biển: bãi biển còn vắng khi vừa vào. */
  hold(p, s, shared) { return !shared && !(p.need > this.t) && this.t < p.late && beachy(s.x, s.z); }
  get count() { let n = 0; for (const p of this.map.values()) if (p.out) n++; return n; }
}

// Tìm đường đi bộ trên lưới 1 m: ưu tiên đường và lối đi, tránh nhà, nước, dốc gắt.
import { RAIL } from '../layout.js';
const CROSS = [-46, 14, 66]; // băng qua đường ray ở lối có vạch, không trèo bừa
export class Paths {
  constructor(nav, bounds, roads) { this.nav = nav; this.x0 = Math.floor(bounds.x[0]); this.z0 = Math.floor(bounds.z[0]); this.w = Math.ceil(bounds.x[1]) - this.x0; this.h = Math.ceil(bounds.z[1]) - this.z0; const n = this.w * this.h; this.cost = new Uint8Array(n); this.y = new Float32Array(n); this.row = 0; this.roads = roads; this.g = new Float32Array(n); this.from = new Int32Array(n); this.mark = new Uint32Array(n); this.run = 0; }
  get ready() { return this.row >= this.h; }
  /** Dựng lưới dần, mỗi lần vài hàng để không khựng. */
  build(rows = 6) {
    for (let e = Math.min(this.h, this.row + rows); this.row < e; this.row++) for (let i = 0, z = this.z0 + this.row + .5; i < this.w; i++) { const x = this.x0 + i + .5, k = this.row * this.w + i, y = this.y[k] = this.nav.floorAt(x, z, 1e3); this.cost[k] = this.nav.isFree(x, z, y) ? (Math.abs(z - RAIL.z) < 1.2 && !CROSS.some(c => Math.abs(x - c) < 2.4) && x < 107 ? 60 : this.onRoad(x, z) ? 1 : 3) : 0; }
    return this.ready;
  }
  onRoad(x, z) { for (const r of this.roads) for (let i = 1; i < r.points.length; i++) { const [ax, az] = r.points[i - 1], [bx, bz] = r.points[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(ax + dx * t - x, az + dz * t - z) < r.width / 2 + .3) return true; } return false; }
  cell(x, z) { return Math.max(0, Math.min(this.h - 1, Math.floor(z - this.z0))) * this.w + Math.max(0, Math.min(this.w - 1, Math.floor(x - this.x0))); }
  /** Ô đi được gần nhất quanh một điểm. */
  open(x, z) { const c = this.cell(x, z); if (this.cost[c]) return c; const i0 = c % this.w, j0 = (c - i0) / this.w; let best = -1, bd = 1e9; for (let j = Math.max(0, j0 - 5); j <= Math.min(this.h - 1, j0 + 5); j++) for (let i = Math.max(0, i0 - 5); i <= Math.min(this.w - 1, i0 + 5); i++) if (this.cost[j * this.w + i]) { const d = (i - i0) ** 2 + (j - j0) ** 2; if (d < bd) { bd = d; best = j * this.w + i; } } return best; }
  floor(x, z) { return this.nav.floorAt(x, z, this.y[this.cell(x, z)] + .3); }
  free(x, z) { return this.cost[this.cell(x, z)] > 0; }
  /** Đường từ a tới b: mảng [x, z], hoặc null. */
  find(ax, az, bx, bz) {
    const { w, cost, y, g, from, mark } = this, s = this.open(ax, az), t = this.open(bx, bz); if (s < 0 || t < 0) return null; const run = ++this.run, ti = t % w, tj = (t - ti) / w, H = k => { const i = k % w, dx = Math.abs(i - ti), dz = Math.abs((k - i) / w - tj); return Math.max(dx, dz) + .414 * Math.min(dx, dz); };
    const heap = [[H(s), s]], push = e => { heap.push(e); let i = heap.length - 1; while (i) { const p = i - 1 >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } }, pop = () => { const r = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break; [heap[i], heap[c]] = [heap[c], heap[i]]; i = c; } } return r; };
    g[s] = 0; mark[s] = run; from[s] = -1; let n = 0;
    while (heap.length && n++ < 40000) { const [f, k] = pop(); if (k === t) break; if (f > g[k] + H(k) + 1e-3) continue; const i = k % w; for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { if (!di && !dj || i + di < 0 || i + di >= w) continue; const q = k + dj * w + di; if (q < 0 || q >= cost.length || !cost[q] || Math.abs(y[q] - y[k]) > (di && dj ? .75 : .55) || di && dj && (!cost[k + di] || !cost[k + dj * w])) continue; const c = g[k] + (di && dj ? 1.414 : 1) * cost[q]; if (mark[q] !== run || c < g[q] - 1e-4) { mark[q] = run; g[q] = c; from[q] = k; push([c + H(q), q]); } } }
    if (mark[t] !== run) return null; const out = []; for (let k = t; k >= 0; k = from[k]) { const i = k % w; out.push([this.x0 + i + .5, this.z0 + (k - i) / w + .5]); } out.reverse(); out[0] = [ax, az]; out.push([bx, bz]);
    return out.filter((p, i) => !i || i === out.length - 1 || Math.abs((p[0] - out[i - 1][0]) * (out[i + 1][1] - p[1]) - (p[1] - out[i - 1][1]) * (out[i + 1][0] - p[0])) > 1e-6); // bỏ điểm thẳng hàng
  }
}

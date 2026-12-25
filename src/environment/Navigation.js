// Va chạm (vòng tròn với hộp) và tìm đường A* trên lưới. Không phụ thuộc Three.js để kiểm thử được.
export class Navigation {
  constructor({ minX, maxX, minZ, maxZ, radius = 0.2, cell = 0.12 }) {
    Object.assign(this, { minX, maxX, minZ, maxZ, radius, cell });
    this.boxes = [];
    this.w = Math.ceil((maxX - minX) / cell) + 1;
    this.h = Math.ceil((maxZ - minZ) / cell) + 1;
    this.grid = null;
  }
  addBox(x, z, w, d) { this.boxes.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 }); this.grid = null; }
  isFree(x, z, r = this.radius) {
    if (x < this.minX + r || x > this.maxX - r || z < this.minZ + r || z > this.maxZ - r) return false;
    for (const b of this.boxes) {
      const dx = x - Math.max(b.x0, Math.min(x, b.x1)), dz = z - Math.max(b.z0, Math.min(z, b.z1));
      if (dx * dx + dz * dz < r * r) return false;
    }
    return true;
  }
  /** Bước đi có trượt dọc vật cản. Trả về vị trí mới. */
  slide(x, z, dx, dz) {
    if (this.isFree(x + dx, z + dz)) return [x + dx, z + dz];
    if (this.isFree(x + dx, z)) return [x + dx, z];
    if (this.isFree(x, z + dz)) return [x, z + dz];
    return [x, z];
  }
  lineFree(ax, az, bx, bz) {
    const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.05) || 1;
    for (let i = 0; i <= n; i++) if (!this.isFree(ax + (bx - ax) * i / n, az + (bz - az) * i / n)) return false;
    return true;
  }
  _build() {
    this.grid = new Uint8Array(this.w * this.h);
    for (let j = 0; j < this.h; j++) for (let i = 0; i < this.w; i++)
      this.grid[j * this.w + i] = this.isFree(this.minX + i * this.cell, this.minZ + j * this.cell) ? 1 : 0;
  }
  _nearest(x, z) {
    const ci = Math.round((x - this.minX) / this.cell), cj = Math.round((z - this.minZ) / this.cell);
    let best = -1, bd = Infinity;
    for (let r = 0; r < 14 && best < 0; r++)
      for (let j = cj - r; j <= cj + r; j++) for (let i = ci - r; i <= ci + r; i++) {
        if (i < 0 || j < 0 || i >= this.w || j >= this.h || !this.grid[j * this.w + i]) continue;
        const d = (i - ci) ** 2 + (j - cj) ** 2; if (d < bd) { bd = d; best = j * this.w + i; }
      }
    return best;
  }
  /** Trả về danh sách điểm [x,z] từ a tới b, hoặc null khi không có đường. */
  findPath(ax, az, bx, bz) {
    if (!this.grid) this._build();
    if (this.lineFree(ax, az, bx, bz)) return [[bx, bz]];
    const s = this._nearest(ax, az), t = this._nearest(bx, bz);
    if (s < 0 || t < 0) return null;
    const { w, h, grid } = this, g = new Float32Array(w * h).fill(Infinity), from = new Int32Array(w * h).fill(-1);
    const tx = t % w, tz = (t / w) | 0, open = [[0, s]]; g[s] = 0;
    while (open.length) {
      let k = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[k][0]) k = i;
      const [f, c] = open[k]; open[k] = open[open.length - 1]; open.pop();
      if (c === t) break;
      const cx = c % w, cz = (c / w) | 0;
      if (f > g[c] + Math.hypot(cx - tx, cz - tz) + 1e-3) continue;
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dz) continue;
        const nx = cx + dx, nz = cz + dz; if (nx < 0 || nz < 0 || nx >= w || nz >= h) continue;
        const n = nz * w + nx; if (!grid[n]) continue;
        if (dx && dz && (!grid[cz * w + nx] || !grid[nz * w + cx])) continue;
        const ng = g[c] + Math.hypot(dx, dz);
        if (ng < g[n]) { g[n] = ng; from[n] = c; open.push([ng + Math.hypot(nx - tx, nz - tz), n]); }
      }
    }
    if (from[t] < 0 && s !== t) return null;
    const pts = []; for (let c = t; c >= 0; c = from[c]) pts.push([this.minX + (c % w) * this.cell, this.minZ + ((c / w) | 0) * this.cell]);
    pts.reverse(); if (this.isFree(bx, bz)) pts.push([bx, bz]);
    const out = []; let cur = [ax, az], i = 0;          // kéo thẳng đường gấp khúc
    while (i < pts.length) {
      let j = pts.length - 1; while (j > i && !this.lineFree(cur[0], cur[1], pts[j][0], pts[j][1])) j--;
      out.push(pts[j]); cur = pts[j]; i = j + 1;
    }
    return out;
  }
}

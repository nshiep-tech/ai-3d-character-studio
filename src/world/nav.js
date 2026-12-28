// Va chạm ngoài trời và trong nhà: vòng tròn va với hộp, trượt dọc vật cản, sàn theo bậc, địa hình và nước.
// Cùng cách làm với shared/nav.ts của Interactive 3D Campus, thêm địa hình và nhóm hộp thay được khi nạp module.
export const BODY = 1.7, RADIUS = 0.2, STEP_UP = 0.2, DROP = 0.4;
const CELL = 8, key = (i, j) => (i + 512) * 1024 + (j + 512);

export class WorldNav {
  constructor({ bounds, ground, water = () => -Infinity, under = () => null, stateOf = () => '' }) {
    Object.assign(this, { bounds, ground, water, under, stateOf }); this.groups = new Map(); this.dirty = true;
  }
  /** Thay toàn bộ hộp chắn và sàn của một nhóm (một module, cây cối, cầu...). */
  setGroup(id, boxes = [], slabs = []) { this.groups.set(id, { boxes, slabs }); this.dirty = true; }
  _build() {
    const grid = (pick, pad) => {
      const cells = new Map();
      for (const g of this.groups.values()) for (const it of pick(g)) for (let i = Math.floor((it.x[0] - pad) / CELL); i <= Math.floor((it.x[1] + pad) / CELL); i++) for (let j = Math.floor((it.z[0] - pad) / CELL); j <= Math.floor((it.z[1] + pad) / CELL); j++) {
        const k = key(i, j), c = cells.get(k); if (c) c.push(it); else cells.set(k, [it]);
      }
      return (x, z) => cells.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) ?? [];
    };
    this.boxAt = grid(g => g.boxes, RADIUS); this.slabAt = grid(g => g.slabs, 0); this.dirty = false;
  }
  floorAt(x, z, y) {
    if (this.dirty) this._build();
    let best = this.ground(x, z); const u = this.under(x, z); if (u !== null && best > u && y < u + 1.2) best = u; // trong lòng hầm
    for (const s of this.slabAt(x, z)) if (x >= s.x[0] && x <= s.x[1] && z >= s.z[0] && z <= s.z[1] && s.y <= y + STEP_UP + 1e-9 && s.y > best) best = s.y;
    return best;
  }
  /** Hộp đang cản tại điểm, hoặc null. */
  hit(x, z, y0, y1, r = RADIUS) {
    if (this.dirty) this._build();
    for (const c of this.boxAt(x, z)) {
      if (c.y[1] <= y0 || c.y[0] >= y1) continue;
      const dx = x - Math.max(c.x[0], Math.min(x, c.x[1])), dz = z - Math.max(c.z[0], Math.min(z, c.z[1]));
      if (dx * dx + dz * dz < r * r && (!c.when || this.stateOf(c) === c.when.split(':')[1])) return c;
    }
    return null;
  }
  isFree(x, z, y) {
    const b = this.bounds;
    if (x < b.x[0] + RADIUS || x > b.x[1] - RADIUS || z < b.z[0] + RADIUS || z > b.z[1] - RADIUS) return false;
    const f = this.floorAt(x, z, y);
    if (f - y > STEP_UP + 1e-9 || y - f > DROP) return false; // dốc đứng, bậc cao, mép vực
    if (f < this.water(x, z) - 0.05) return false;            // nước
    for (const s of this.slabAt(x, z)) if (x >= s.x[0] && x <= s.x[1] && z >= s.z[0] && z <= s.z[1] && s.y > y + STEP_UP + 1e-9 && s.y < y + BODY) return false;
    return !this.hit(x, z, y + STEP_UP, y + BODY);
  }
  /** Một bước đi. Trả về [x, z, y]. Bước dài được chia nhỏ để không xuyên tường mỏng. */
  move(x, z, y, dx, dz) {
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.1)); dx /= n; dz /= n;
    for (let i = 0; i < n; i++) {
      if (this.isFree(x + dx, z + dz, y)) { x += dx; z += dz; }
      else if (dx && this.isFree(x + dx, z, y)) x += dx;
      else if (dz && this.isFree(x, z + dz, y)) z += dz;
      else if (!this.isFree(x, z, y)) { x += dx; z += dz; } // đang kẹt (cửa vừa đóng) thì cho đi ra
      else break;
      y = this.floorAt(x, z, y);
    }
    return [x, z, y];
  }
}

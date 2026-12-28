// Xe đạp và thuyền máy nhỏ để đi lại. Mô hình tự dựng, chỉ dùng khi đi một mình (người chơi chung chưa thấy được xe).
import * as THREE from 'three';
import { Kit, buildingMaterial } from './kit.js';
import { R, AXLE, frame, wheel, crank, stand } from './bike.js';
import { rowboat } from './boats.js';
import { groundHeight } from './terrain.js';
import { LEVEL } from './layout.js';

const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), PAINT = ['#8fd3c4', '#f2857a', '#6fa8dc', '#ffd27a', '#b9a3e3', '#f7f1e6'];
export const BIKES = [[-24, 55.5, 1.57], [10.5, 11.5, 1.57], [-58, 9.5, 0.6], [66.5, 63.5, 1.57], [74, 13, 0], [-42, -10, 0], [99, 50.2, 1.4], [152, 29.4, 2.4]], SKIFFS = [[63.3, 92.2, 1.57], [-16, 81.5, -1.57]];
const FLEET = [[59.6, 80, 90], [67.2, 84, 90], [73.6, 79, 90], [81.2, 85, 90], [87.6, 81, 90], [95.4, 84, 90]], POSTS = [[6.3, 97], [14.7, 97]], PIERS = [62, 76, 90];

function skiff(k) { rowboat(k, false); k.box(0.42, 0.08, 1.1, -0.95, 0.44, 0, 'plank', '#c99a6c'); for (const s of [-1, 1]) k.box(0.36, 0.4, 0.07, -0.95, 0.06, s * 0.45, 'plank', '#b98a5c'); k.box(0.34, 0.42, 0.34, -2.35, 0.42, 0, 'plain', '#e2574c'); k.box(0.12, 0.95, 0.14, -2.35, -0.5, 0, 'plain', '#dfe7ec'); k.tube([[-2.2, 0.72, 0], [-1.35, 0.78, -0.24]], 0.025, '#3a3548', 6); k.tube([[1.75, 0.6, 0], [1.75, 1.25, 0]], 0.025, '#8a5a3c', 5); k.cyl(0.09, 0.13, 0.22, 1.75, 1.02, 0, '#ffd98a', 8); }

export class Ride {
  constructor({ scene, nav, actor, me, people, inside }) {
    Object.assign(this, { nav, actor, me, people, inside }); this.on = null; this.v = 0; this.lean = 0; this.turn = 0; this.t = 0; const mat = buildingMaterial(), root = new THREE.Group(); scene.add(root);
    const mesh = fn => { const k = new Kit(); fn(k); const m = new THREE.Mesh(k.geometry(), mat); m.castShadow = true; return m; }, W = mesh(wheel).geometry, C = mesh(crank).geometry, L = mesh(stand).geometry, body = PAINT.map(c => mesh(k => frame(k, c)).geometry);
    this.list = [...BIKES.map(([x, z, h], i) => { const g = new THREE.Group(); const f = new THREE.Mesh(body[i % 6], mat), leg = new THREE.Mesh(L, mat); f.castShadow = true; g.add(f, leg); const w = [-AXLE, AXLE].map(a => { const m = new THREE.Mesh(W, mat); m.position.set(0, R, a); g.add(m); return m; }), c = new THREE.Mesh(C, mat); c.position.set(0, 0.3, 0.02); g.add(c); return { kind: 'bike', g, w, c, leg, x, z, h, y: 0 }; }),
      ...SKIFFS.map(([x, z, h]) => { const g = new THREE.Group(), m = mesh(skiff); m.rotation.y = -Math.PI / 2; g.add(m); return { kind: 'boat', g, x, z, h, y: LEVEL.sea + 0.05 }; })];
    const foam = new THREE.BufferGeometry(); foam.setAttribute('position', new THREE.Float32BufferAttribute([0.3, 0, 1.6, 0.75, 0, 1.2, 2.3, 0, -6, 0.75, 0, 1.2, 2.9, 0, -6, 2.3, 0, -6, -0.3, 0, 1.6, -2.3, 0, -6, -0.75, 0, 1.2, -0.75, 0, 1.2, -2.3, 0, -6, -2.9, 0, -6], 3)); this.foam = new THREE.Mesh(foam, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })); this.foam.visible = false; root.add(this.foam);
    for (const r of this.list) { if (r.kind === 'bike') { const p = this._spot(r.x, r.z, 6); if (p) [r.x, r.z] = p; } root.add(r.g); this._park(r); }
  }
  /** Chỗ đứng được gần (x, z) nhất trong bán kính r. */
  _spot(x, z, r) { for (let d = 0; d <= r; d += 0.4) for (let i = 0; i < (d ? 16 : 1); i++) { const a = i * Math.PI / 8, px = x + Math.sin(a) * d, pz = z + Math.cos(a) * d, y = this.nav.floorAt(px, pz, this.on ? this.actor.y + 2.5 : 1e3); if (this.nav.isFree(px, pz, y)) return [px, pz, y]; } return null; }
  _park(r) { r.g.position.set(r.x, r.kind === 'bike' ? this.nav.floorAt(r.x, r.z, r.y || 1e3) + 0.01 : r.y, r.z); r.g.rotation.set(0, r.h, r.kind === 'bike' ? 0.09 : 0, 'YXZ'); if (r.leg) r.leg.visible = true; r.y = r.g.position.y; }
  /** Xe hoặc thuyền ở ngay cạnh. */
  near() { let b = null, m = 1; for (const r of this.list) { const d = Math.hypot(r.x - this.actor.x, r.z - this.actor.z) / (r.kind === 'bike' ? 1.5 : 4); if (d < m && Math.abs(r.y - this.actor.y) < 3.5) { m = d; b = r; } } return b; }
  mount(r) { this.on = r; if (r.leg) r.leg.visible = false; this.v = 0; this.me.stop(); Object.assign(this.actor, { x: r.x, z: r.z, y: r.y, heading: r.h }); this.me.perform(r.kind === 'bike' ? 'SitBike' : 'SitBoat', { loop: true, mood: 'joy' }); }
  /** Xuống: xe thì dựng tại chỗ, thuyền thì phải gần bến hoặc bờ. Trả về false nếu chưa xuống được. */
  leave() {
    const r = this.on, A = this.actor; if (!r) return true; const p = r.kind === 'bike' ? this._spot(r.x + Math.cos(r.h) * 0.6, r.z - Math.sin(r.h) * 0.6, 1.6) : this._spot(r.x, r.z, 4.2); if (!p) return false;
    this.on = null; this.v = 0; this.foam.visible = false; this.me.stop(); this.me.root.rotation.z = 0; Object.assign(A, { x: p[0], z: p[1], y: p[2] }); if (r.kind === 'bike') this._park(r); return true;
  }
  /** Bỏ xe lại khi dịch chuyển đi nơi khác. */
  drop() { const r = this.on; if (!r) return; this.on = null; this.v = 0; this.foam.visible = false; this.me.stop(); this.me.root.rotation.z = 0; if (r.kind === 'bike') this._park(r); }
  _sea(x, z) {
    if (x < -104 || x > 176 || z > 150 || groundHeight(x, z) > LEVEL.sea - 0.45) return false; if (POSTS.some(([a, b]) => Math.hypot(x - a, z - b) < 1.9)) return false; if (PIERS.some(p => x > p - 1 && x < p + 3.6 && z < 91)) return false;
    for (let t = 0; t <= 1.05; t += 0.07) if (Math.hypot(x - 106 + t * t * 22, z - 74 - t * 32) < 4.6) return false; // đê chắn sóng và đèn đỏ
    if (FLEET.some(([a, b]) => Math.abs(x - a) < 2 && Math.abs(z - b) < 4.4)) return false; return !this.people.bodies.some(b => b.f && Math.hypot(b.x - x, b.z - z) < 1.8);
  }
  /** gx, gz: hướng muốn đi (đơn vị); n: mức ga 0..1; fast: đang giữ chạy. */
  drive(dt, gx, gz, n, fast, look) {
    const r = this.on, A = this.actor, me = this.me, bike = r.kind === 'bike', top = (bike ? (fast ? 7.5 : 5) : fast ? 9 : 6) * Math.min(1, n), want = n > 0.12 ? Math.atan2(gx, gz) : r.h, off = wrap(want - r.h), go = n > 0.12 ? top * Math.max(0.25, Math.cos(off) * 0.8 + 0.2) : 0; this.t += dt;
    this.v += Math.max(-dt * (bike ? 6 : 3), Math.min(dt * (bike ? 3.5 : 2.4), go - this.v)); const rate = (bike ? 2.6 : 1.5) * Math.min(1, this.v / 1.2), w = Math.max(-rate, Math.min(rate, off * 4)); r.h = wrap(r.h + w * dt); this.turn += (w * this.v - this.turn) * (1 - Math.exp(-dt * 6));
    const dx = Math.sin(r.h) * this.v * dt, dz = Math.cos(r.h) * this.v * dt; let hit = 0;
    if (bike) { const [x, z, y] = this.nav.move(r.x, r.z, A.y, dx, dz), d = Math.hypot(x - r.x, z - r.z); hit = d < Math.hypot(dx, dz) * 0.5; Object.assign(r, { x, z }); A.y = y; } else for (const [a, b] of [[dx, dz], [dx, 0], [0, dz]]) { if ((a || b) && this._sea(r.x + a + Math.sin(r.h) * 0.9, r.z + b + Math.cos(r.h) * 0.9) && this._sea(r.x + a, r.z + b)) { r.x += a; r.z += b; hit = a !== dx || b !== dz ? 1 : 0; break; } hit = 1; } if (hit) this.v *= Math.exp(-dt * 5);
    this.lean += ((bike ? -Math.max(-0.32, Math.min(0.32, this.turn * 0.05)) : Math.max(-0.12, Math.min(0.12, this.turn * 0.014))) - this.lean) * (1 - Math.exp(-dt * 6)); let y = A.y, tip = 0;
    if (bike) { const f = this.nav.floorAt(r.x + Math.sin(r.h) * 0.5, r.z + Math.cos(r.h) * 0.5, y), b = this.nav.floorAt(r.x - Math.sin(r.h) * 0.5, r.z - Math.cos(r.h) * 0.5, y); tip = -Math.max(-0.4, Math.min(0.4, Math.atan2(f - b, 1))); r.tip = (r.tip ?? 0) + (tip - (r.tip ?? 0)) * (1 - Math.exp(-dt * 10)); r.gy = (r.gy ?? y) + (y - (r.gy ?? y)) * (1 - Math.exp(-dt * 14)); y = r.gy + 0.01; tip = r.tip; const u = this.v * dt / R; for (const m of r.w) m.rotation.x += u; r.c.rotation.x = -2 * Math.PI * me.anim.progress(); }
    else { y = LEVEL.sea + 0.05 + Math.sin(this.t * 1.5) * 0.05; tip = -Math.min(0.09, this.v * 0.012) + Math.sin(this.t * 1.1) * 0.015; A.y = y; this.foam.visible = this.v > 0.6; this.foam.position.set(r.x, LEVEL.sea + 0.12, r.z); this.foam.rotation.y = r.h; this.foam.scale.set(1, 1, Math.min(1.3, this.v / 5)); this.foam.material.opacity = Math.min(0.5, this.v / 12); }
    r.y = y; r.g.position.set(r.x, y, r.z); r.g.rotation.set(tip, r.h, this.lean, 'YXZ'); const back = bike ? 0 : -0.95; A.heading = r.h; A.x = r.x; A.z = r.z; me.anim.current.timeScale = bike ? Math.min(1.9, this.v / 3.2) : 1; me.pace = 0; me.y = y;
    me.place(dt, r.x + Math.sin(r.h) * back, y + (bike ? 0 : 0.09), r.z + Math.cos(r.h) * back, r.h, 0, look); me.root.rotation.set(tip, r.h, this.lean, 'YXZ'); if (bike && this.inside(r.x, r.z)) this.leave();
  }
  /** Thuyền đậu nhấp nhô. */
  idle(t) { for (const r of this.list) if (r.kind === 'boat' && r !== this.on) { r.g.position.y = LEVEL.sea + 0.05 + Math.sin(t * 1.3 + r.x) * 0.05; r.g.rotation.z = Math.sin(t + r.x) * 0.03; } }
}

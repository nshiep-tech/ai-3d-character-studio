// Xe đạp và thuyền máy nhỏ để đi lại. Mô hình tự dựng, chỉ dùng khi đi một mình (người chơi chung chưa thấy được xe).
import * as THREE from 'three';
import { Kit, buildingMaterial } from './kit.js';
import { rowboat } from './boats.js';
import { groundHeight } from './terrain.js';
import { LEVEL } from './layout.js';

const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), R = 0.33, AXLE = 0.52;
export const BIKES = [[-24, 55.5, 1.57], [10.5, 11.5, 1.57], [-58, 9.5, 0.6], [66.5, 63.5, 1.57], [74, 13, 0], [-42, -10, 0]], SKIFFS = [[63.3, 92.2, 1.57], [-16, 81.5, -1.57]];
const FLEET = [[59.6, 80, 90], [67.2, 84, 90], [73.6, 79, 90], [81.2, 85, 90], [87.6, 81, 90], [95.4, 84, 90]], POSTS = [[6.3, 97], [14.7, 97]], PIERS = [62, 76, 90];

function frame(k, color) { // +Z là phía trước
  const t = (a, b, r = 0.02, c = color) => k.tube([a, b], r, c, 6), bb = [0, 0.3, 0.02], seat = [0, 0.8, -0.22], head = [0, 0.86, 0.36], low = [0, 0.7, 0.4];
  t(bb, seat, 0.022); t(bb, low, 0.024); t([0, 0.62, -0.14], head, 0.02); t(head, low, 0.026); t(seat, [0, 0.9, -0.25], 0.014, '#c9ced8'); k.box(0.15, 0.06, 0.26, 0, 0.9, -0.26, 'plain', '#5a4038');
  for (const s of [-1, 1]) { t(bb, [s * 0.05, R, -AXLE], 0.012); t([0, 0.7, -0.19], [s * 0.05, R, -AXLE], 0.011); t(low, [s * 0.05, R, AXLE], 0.015); k.tube([[0, 1, 0.33], [s * 0.2, 1.03, 0.3], [s * 0.27, 1.01, 0.16]], 0.013, '#c9ced8', 6); t([s * 0.27, 1.01, 0.18], [s * 0.27, 1, 0.07], 0.019, '#5a4038'); }
  t(head, [0, 1, 0.33], 0.016, '#c9ced8'); const A = Array.from({ length: 7 }, (_, i) => i / 6 * 2 + 0.6); for (const c of [-AXLE, AXLE]) k.tube(A.map(a => [0, R + Math.sin(a) * (R + 0.05), c + Math.cos(a) * (R + 0.05)]), 0.02, color, 5); // chắn bùn
  k.box(0.32, 0.2, 0.24, 0, 0.8, 0.5, 'plank', '#c99a6c'); k.cyl(0.035, 0.045, 0.06, 0, 0.72, 0.56, '#fff6d8', 8);
}
function wheel(k) { const ring = r => Array.from({ length: 21 }, (_, i) => [0, Math.sin(i * Math.PI / 10) * r, Math.cos(i * Math.PI / 10) * r]); k.tube(ring(R - 0.02), 0.021, '#3a3548', 5); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 6; k.tube([[0, Math.sin(a) * R * 0.92, Math.cos(a) * R * 0.92], [0, -Math.sin(a) * R * 0.92, -Math.cos(a) * R * 0.92]], 0.004, '#dfe3ea', 3); } k.box(0.09, 0.05, 0.05, 0, -0.025, 0, 'plain', '#c9ced8'); }
function crank(k) { for (const s of [-1, 1]) { k.box(0.02, 0.17, 0.03, s * 0.07, s > 0 ? 0 : -0.17, 0, 'plain', '#c9ced8'); k.box(0.1, 0.025, 0.08, s * 0.12, s > 0 ? 0.16 : -0.18, 0, 'plain', '#3a3548'); } }
function skiff(k) { rowboat(k, false); k.box(0.42, 0.08, 1.1, -0.95, 0.44, 0, 'plank', '#c99a6c'); for (const s of [-1, 1]) k.box(0.36, 0.4, 0.07, -0.95, 0.06, s * 0.45, 'plank', '#b98a5c'); k.box(0.34, 0.42, 0.34, -2.35, 0.42, 0, 'plain', '#e2574c'); k.box(0.12, 0.95, 0.14, -2.35, -0.5, 0, 'plain', '#dfe7ec'); k.tube([[-2.2, 0.72, 0], [-1.35, 0.78, -0.24]], 0.025, '#3a3548', 6); k.tube([[1.75, 0.6, 0], [1.75, 1.25, 0]], 0.025, '#8a5a3c', 5); k.cyl(0.09, 0.13, 0.22, 1.75, 1.02, 0, '#ffd98a', 8); }

export class Ride {
  constructor({ scene, nav, actor, me, people, inside }) {
    Object.assign(this, { nav, actor, me, people, inside }); this.on = null; this.v = 0; this.lean = 0; this.turn = 0; this.t = 0; const mat = buildingMaterial(), root = new THREE.Group(); scene.add(root);
    const mesh = fn => { const k = new Kit(); fn(k); const m = new THREE.Mesh(k.geometry(), mat); m.castShadow = true; return m; }, W = mesh(wheel).geometry, C = mesh(crank).geometry;
    this.list = [...BIKES.map(([x, z, h], i) => { const g = new THREE.Group(); g.add(mesh(k => frame(k, ['#3f86b8', '#e2574c', '#5fa463', '#f0a63a'][i % 4]))); const w = [-AXLE, AXLE].map(a => { const m = new THREE.Mesh(W, mat); m.position.set(0, R, a); g.add(m); return m; }), c = new THREE.Mesh(C, mat); c.position.set(0, 0.3, 0.02); g.add(c); return { kind: 'bike', g, w, c, x, z, h, y: 0 }; }),
      ...SKIFFS.map(([x, z, h]) => { const g = new THREE.Group(), m = mesh(skiff); m.rotation.y = -Math.PI / 2; g.add(m); return { kind: 'boat', g, x, z, h, y: LEVEL.sea + 0.05 }; })];
    const foam = new THREE.BufferGeometry(); foam.setAttribute('position', new THREE.Float32BufferAttribute([0.3, 0, 1.6, 0.75, 0, 1.2, 2.3, 0, -6, 0.75, 0, 1.2, 2.9, 0, -6, 2.3, 0, -6, -0.3, 0, 1.6, -2.3, 0, -6, -0.75, 0, 1.2, -0.75, 0, 1.2, -2.3, 0, -6, -2.9, 0, -6], 3)); this.foam = new THREE.Mesh(foam, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })); this.foam.visible = false; root.add(this.foam);
    for (const r of this.list) { if (r.kind === 'bike') { const p = this._spot(r.x, r.z, 6); if (p) [r.x, r.z] = p; } root.add(r.g); this._park(r); }
  }
  /** Chỗ đứng được gần (x, z) nhất trong bán kính r. */
  _spot(x, z, r) { for (let d = 0; d <= r; d += 0.4) for (let i = 0; i < (d ? 16 : 1); i++) { const a = i * Math.PI / 8, px = x + Math.sin(a) * d, pz = z + Math.cos(a) * d, y = this.nav.floorAt(px, pz, this.on ? this.actor.y + 2.5 : 1e3); if (this.nav.isFree(px, pz, y)) return [px, pz, y]; } return null; }
  _park(r) { r.g.position.set(r.x, r.kind === 'bike' ? this.nav.floorAt(r.x, r.z, r.y || 1e3) + 0.01 : r.y, r.z); r.g.rotation.set(0, r.h, r.kind === 'bike' ? 0.14 : 0, 'YXZ'); r.y = r.g.position.y; }
  /** Xe hoặc thuyền ở ngay cạnh. */
  near() { let b = null, m = 1; for (const r of this.list) { const d = Math.hypot(r.x - this.actor.x, r.z - this.actor.z) / (r.kind === 'bike' ? 1.5 : 4); if (d < m && Math.abs(r.y - this.actor.y) < 3.5) { m = d; b = r; } } return b; }
  mount(r) { this.on = r; this.v = 0; this.me.stop(); Object.assign(this.actor, { x: r.x, z: r.z, y: r.y, heading: r.h }); this.me.perform(r.kind === 'bike' ? 'SitBike' : 'SitBoat', { loop: true, mood: 'joy' }); }
  /** Xuống: xe thì dựng tại chỗ, thuyền thì phải gần bến hoặc bờ. Trả về false nếu chưa xuống được. */
  leave() {
    const r = this.on, A = this.actor; if (!r) return true; const p = r.kind === 'bike' ? this._spot(r.x + Math.cos(r.h) * 0.6, r.z - Math.sin(r.h) * 0.6, 1.6) : this._spot(r.x, r.z, 4.2); if (!p) return false;
    this.on = null; this.v = 0; this.foam.visible = false; this.me.stop(); this.me.root.rotation.z = 0; Object.assign(A, { x: p[0], z: p[1], y: p[2] }); if (r.kind === 'bike') this._park(r); return true;
  }
  /** Bỏ xe lại khi dịch chuyển đi nơi khác. */
  drop() { const r = this.on; if (!r) return; this.on = null; this.v = 0; this.foam.visible = false; this.me.stop(); this.me.root.rotation.z = 0; if (r.kind === 'bike') this._park(r); }
  _sea(x, z) {
    if (x < -104 || x > 104 || z > 150 || groundHeight(x, z) > LEVEL.sea - 0.45) return false; if (POSTS.some(([a, b]) => Math.hypot(x - a, z - b) < 1.9)) return false; if (PIERS.some(p => x > p - 1 && x < p + 3.6 && z < 91)) return false;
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

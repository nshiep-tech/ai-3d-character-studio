// Xe đạp và thuyền máy nhỏ để đi lại. Mô hình tự dựng, xe đạp dùng được cả khi chơi chung, thuyền và cáp treo thì chỉ khi đi một mình.
import * as THREE from 'three';
import { Kit, buildingMaterial } from './kit.js';
import { R, AXLE, STYLES, frame, wheel, crank, pedal, stand } from './bike.js';
import { moored } from './fleet.js';
import { paveLift } from './props.js';
import { rowboat } from './boats.js';
import { groundHeight, riverLevel } from './terrain.js';
import { LEVEL, LAKE, WATER, DOCKS, ROUTE, KENH, kenhGap } from './layout.js';
import { LINES, cablePoint, cableAt, HANG } from './cable.js';
import { cabinGeometry, cabinGlass, glassMaterial, seatAt } from './cabin.js';

/** Mặt đường thật (đã cộng lớp nhựa, lát đá) để bánh xe tựa đúng lên trên. */
export const floorTop = (nav, x, z, y) => { const f = nav.floorAt(x, z, y); return Math.abs(f - groundHeight(x, z)) < 0.01 ? f + paveLift(x, z) : f; };
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
/** Năm chiếc rải khắp đảo, theo thứ tự trong STYLES: lối ván sau bãi biển, chân đèo, phố thương mại, cổng trường, làng chài. */
export const BIKES = [[-36.5, 64.4, 1.9], [102.4, 50.4, 1.4], [-25.2, 17.2, 1.57], [19.4, -2.6, 0.5], [71.5, 67.6, 1.2]], SKIFFS = [[63.3, 92.2, 1.57], [-16, 81.5, -1.57]];
const RV = WATER.river, inRiver = (x, z) => Math.abs(x - RV.center(z)) < RV.half + 0.5 && z > -67 && z < 74, inKenh = (x, z) => x > 50 && kenhGap(x, z) < 3.6;
/** Mực nước chỗ (x, z): sông, kênh hay biển. */
export const surface = (x, z) => (inRiver(x, z) ? riverLevel(z) : inKenh(x, z) ? KENH.level : LEVEL.sea);
const POSTS = [[6.3, 97], [14.7, 97]], PIERS = [62, 76, 90];

function skiff(k) { rowboat(k, false); k.box(0.42, 0.08, 1.1, -0.95, 0.44, 0, 'plank', '#c99a6c'); for (const s of [-1, 1]) k.box(0.36, 0.4, 0.07, -0.95, 0.06, s * 0.45, 'plank', '#b98a5c'); k.box(0.34, 0.42, 0.34, -2.35, 0.42, 0, 'plain', '#e2574c'); k.box(0.12, 0.95, 0.14, -2.35, -0.5, 0, 'plain', '#dfe7ec'); k.tube([[-2.2, 0.72, 0], [-1.35, 0.78, -0.24]], 0.025, '#3a3548', 6); k.tube([[1.75, 0.6, 0], [1.75, 1.25, 0]], 0.025, '#8a5a3c', 5); k.cyl(0.09, 0.13, 0.22, 1.75, 1.02, 0, '#ffd98a', 8); }

/** Các dáng ngồi trong cabin, tự đổi lần lượt. */
export const CABIN = ['SitCabin', 'SitCabinChin', 'SitCabinRest'];
export class Ride {
  constructor({ scene, nav, actor, me, people, inside }) {
    Object.assign(this, { nav, actor, me, people, inside }); this.on = null; this.v = 0; this.lean = 0; this.turn = 0; this.t = 0; const mat = buildingMaterial(), root = new THREE.Group(); scene.add(root);
    const mesh = fn => { const k = new Kit(); fn(k); const m = new THREE.Mesh(k.geometry(), mat); m.castShadow = true; return m; }, glass = cabinGlass(), pane = glassMaterial(), C = mesh(crank).geometry, L = mesh(stand).geometry, D = [1, -1].map(s => mesh(k => pedal(k, s)).geometry);
    this.list = [...BIKES.map(([x, z, h], i) => { const S = STYLES[i], W = mesh(k => wheel(k, S)).geometry, g = new THREE.Group(), f = new THREE.Mesh(mesh(k => frame(k, S)).geometry, mat), leg = new THREE.Mesh(L, mat); f.castShadow = true; g.add(f, leg); const w = [-AXLE, AXLE].map(a => { const m = new THREE.Mesh(W, mat); m.position.set(0, R, a); g.add(m); return m; }), c = new THREE.Mesh(C, mat); c.position.set(0, 0.3, 0.02); g.add(c); D.forEach((d, i) => { const m = new THREE.Mesh(d, mat); m.position.y = i ? -0.17 : 0.17; c.add(m); }); return { kind: 'bike', id: i, name: S.name, g, w, c, leg, x, z, h, y: 0 }; }),
      ...SKIFFS.map(([x, z, h]) => { const g = new THREE.Group(), m = mesh(skiff); m.rotation.y = -Math.PI / 2; g.add(m); return { kind: 'boat', g, x, z, h, y: LEVEL.sea + 0.05, home: [x, z, h] }; }),
      ...DOCKS.map(d => { const g = new THREE.Group(), m = mesh(skiff); m.rotation.y = -Math.PI / 2; g.add(m); const [x, z, a] = d.boat, h = a * Math.PI / 180; return { kind: 'boat', g, x, z, h, y: surface(x, z) + 0.05, home: [x, z, h], route: true }; }),
      ...LINES.flatMap((line, i) => [1, -1].map(side => { const g = new THREE.Group(), m = new THREE.Mesh(cabinGeometry([[['#e8604c', '#ffd27a'], ['#3f9ab8', '#ffe6b0']], [['#eda23a', '#fff0c4'], ['#4f86d0', '#ffd9e2']], [['#ea7fa4', '#ffe9ef'], ['#58ab86', '#fff0c4']]][i][side > 0 ? 0 : 1]), mat); m.castShadow = true; g.add(m); const w = new THREE.Mesh(glass, pane); w.renderOrder = 4; g.add(w); return { kind: 'lift', line, side, g, x: 0, z: 0, y: 0, h: 0 }; }))];
    const foam = new THREE.BufferGeometry(); foam.setAttribute('position', new THREE.Float32BufferAttribute([0.3, 0, 1.6, 0.75, 0, 1.2, 2.3, 0, -6, 0.75, 0, 1.2, 2.9, 0, -6, 2.3, 0, -6, -0.3, 0, 1.6, -2.3, 0, -6, -0.75, 0, 1.2, -0.75, 0, 1.2, -2.3, 0, -6, -2.9, 0, -6], 3)); this.foam = new THREE.Mesh(foam, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })); this.foam.visible = false; root.add(this.foam);
    for (const r of this.list) { if (r.kind === 'bike') { const p = this._spot(r.x, r.z, 6); if (p) [r.x, r.z] = p; } root.add(r.g); this._park(r); }
  }
  /** Chỗ đứng được gần (x, z) nhất trong bán kính r. */
  _spot(x, z, r) { for (let d = 0; d <= r; d += 0.4) for (let i = 0; i < (d ? 16 : 1); i++) { const a = i * Math.PI / 8, px = x + Math.sin(a) * d, pz = z + Math.cos(a) * d, y = this.nav.floorAt(px, pz, this.on ? this.actor.y + 2.5 : 1e3); if (this.nav.isFree(px, pz, y)) return [px, pz, y]; } return null; }
  _park(r) { r.g.position.set(r.x, r.kind === 'bike' ? floorTop(this.nav, r.x, r.z, r.y || 1e3) : r.y, r.z); r.g.rotation.set(0, r.h, r.kind === 'bike' ? 0.09 : 0, 'YXZ'); if (r.leg) r.leg.visible = true; r.y = r.g.position.y; }
  /** Xe hoặc thuyền ở ngay cạnh. */
  near(shared) { let b = null, m = 1; for (const r of this.list) { if (r.guest || shared && r.kind !== 'bike') continue; if (r.kind === 'lift') { const d = Math.hypot(r.x - this.actor.x, r.z - this.actor.z) / 4.4; if (r.docked && r.left > 1 && d < m && Math.abs(r.y - this.actor.y) < 1) { m = d; b = r; } continue; } const d = Math.hypot(r.x - this.actor.x, r.z - this.actor.z) / (r.kind === 'bike' ? 2.2 : 4); if (d < m && Math.abs(r.y - this.actor.y) < 3.5) { m = d; b = r; } } return b; }
  mount(r) { this.on = r; this.idleT = 9; this.way = 0; if (r.kind === 'lift') { this.from = r.u; if (r.left > 2.5) r.line.clk += r.left - 2.5; r.line.go = 1; /* có khách mới chạy */ this.v = 0; this.me.stop(); this.seat = this._side(r); this.look = -1; this.settle(); return; } if (r.leg) r.leg.visible = false; this.v = 0; this.me.stop(); Object.assign(this.actor, { x: r.x, z: r.z, y: r.y, heading: r.h }); this.me.perform(r.kind === 'bike' ? 'SitBike' : 'SitBoat', { loop: true, mood: 'joy' }); }
  /** Đổi dáng ngồi trong cabin: gác cằm lên bệ cửa, chống cằm, ngả lưng. */
  settle() { this.look = (this.look + 1) % CABIN.length; this.lookT = 15; this.me.perform(CABIN[this.look], { loop: true, mood: 'smile' }); }
  /** Xuống: xe thì dựng tại chỗ, thuyền thì phải gần bến hoặc bờ. Trả về false nếu chưa xuống được. */
  leave() {
    const r = this.on, A = this.actor; if (!r) return true; if (r.kind === 'lift') { if (!r.docked) return false; const g = r.u > 0.5 ? r.line.b : r.line.a, p = this._spot(r.x - g.dir[0] * 2.6, r.z - g.dir[1] * 2.6, 1.6); if (!p) return false; this.on = null; this.me.stop(); Object.assign(A, { x: p[0], z: p[1], y: p[2], heading: Math.atan2(-g.dir[0], -g.dir[1]) }); return true; } const p = r.kind === 'bike' ? this._spot(r.x + Math.cos(r.h) * 0.6, r.z - Math.sin(r.h) * 0.6, 1.6) : this._spot(r.x, r.z, 4.2); if (!p) return false;
    this.on = null; this.v = 0; this.foam.visible = false; this.me.stop(); this.me.root.rotation.z = 0; Object.assign(A, { x: p[0], z: p[1], y: p[2] }); if (r.kind === 'bike') this._park(r); return true;
  }
  /** Bạn chơi chung đang đạp chiếc số id: xe chạy theo người ấy; thôi đạp thì xe đứng lại ở đó. */
  guest(id, who, x, y, z, h, v, dt) { const r = this.list.find(q => q.kind === 'bike' && q.id === id); if (!r || r === this.on) return; r.guest = who; Object.assign(r, { x, z, h, y }); r.g.position.set(x, y, z); r.g.rotation.set(0, h, 0, 'YXZ'); r.leg.visible = false; for (const m of r.w) m.rotation.x += v * dt / R; }
  /** Bàn đạp lấy góc từ chính nhịp chân của người đang đạp, sau khi chân đã vào thế của khung hình này. */
  pedal(r, body) { if (typeof r === 'number') r = this.list.find(q => q.kind === 'bike' && q.id === r); if (r && body.anim.name === 'SitBike') { r.c.rotation.x = 2 * Math.PI * body.anim.progress(); for (const m of r.c.children) m.rotation.x = 0.12 - r.c.rotation.x; } }
  release(who) { for (const r of this.list) if (r.guest === who) { r.guest = null; this._park(r); } }
  /** Bỏ xe lại khi dịch chuyển đi nơi khác. */
  drop() { const r = this.on; if (!r) return; this.on = null; this.v = 0; this.foam.visible = false; this.me.stop(); this.me.root.rotation.z = 0; if (r.kind === 'bike') this._park(r); }
  _sea(x, z, from) {
    if (z < 58 || inRiver(x, z)) { const y = surface(x, z); if (x > 262 || z < -190 || x < -215 || groundHeight(x, z) > y - 0.42) return false; if (from !== undefined && z < from && from > 34.5 && z < 43) return false; /* đập nước: chỉ xuôi, không ngược */ if (Math.abs(x - LAKE.gate.x) > 3 && Math.abs(x - LAKE.gate.x) < 10 && Math.abs(z - LAKE.gate.z) < 3) return false; return inRiver(x, z) && !inKenh(x, z) ? Math.abs(x - RV.center(z)) < 4.6 : true; }
    if (x < -215 || x > 262 || z > 190 || groundHeight(x, z) > LEVEL.sea - 0.45) return false; if (POSTS.some(([a, b]) => Math.hypot(x - a, z - b) < 1.9)) return false; if (PIERS.some(p => x > p - 1 && x < p + 3.6 && z < 91)) return false;
    for (let t = 0; t <= 1.05; t += 0.07) if (Math.hypot(x - 106 + t * t * 22, z - 74 - t * 32) < 4.6) return false; // đê chắn sóng và đèn đỏ
    if (moored.some(b => b && Math.abs(x - b.x) < 2 && Math.abs(z - b.z) < 4.4)) return false; return !this.people.bodies.some(b => b.f && Math.hypot(b.x - x, b.z - z) < 1.8);
  }
  /** gx, gz: hướng muốn đi (đơn vị); n: mức ga 0..1; fast: đang giữ chạy. */
  drive(dt, gx, gz, n, fast, look) {
    if (this.on.kind === 'lift') return this._lift(dt);
    if (this.on.route && this.on.kind === 'boat') { this.idleT = n > 0.12 ? 0 : (this.idleT ?? 9) + dt; if (this.idleT > 2.5) { const w = this._steer(this.on); if (w) { [gx, gz] = w; n = w[2] ?? 1; fast = n === 1; } } }
    const r = this.on, A = this.actor, me = this.me, bike = r.kind === 'bike', top = (bike ? (fast ? 7.5 : 5) : fast ? 10.5 : 6) * Math.min(1, n), want = n > 0.12 ? Math.atan2(gx, gz) : r.h, off = wrap(want - r.h), go = n > 0.12 ? top * Math.max(0.25, Math.cos(off) * 0.8 + 0.2) : 0; this.t += dt;
    this.v += Math.max(-dt * (bike ? 6 : 3), Math.min(dt * (bike ? 3.5 : 2.4), go - this.v)); const rate = (bike ? 2.6 : 1.5) * Math.min(1, this.v / 1.2), w = Math.max(-rate, Math.min(rate, off * 4)); r.h = wrap(r.h + w * dt); this.turn += (w * this.v - this.turn) * (1 - Math.exp(-dt * 6));
    const dx = Math.sin(r.h) * this.v * dt, dz = Math.cos(r.h) * this.v * dt; let hit = 0;
    if (bike) { const [x, z, y] = this.nav.move(r.x, r.z, A.y, dx, dz), d = Math.hypot(x - r.x, z - r.z); hit = d < Math.hypot(dx, dz) * 0.5; Object.assign(r, { x, z }); A.y = y; } else for (const [a, b] of [[dx, dz], [dx, 0], [0, dz]]) { if ((a || b) && this._sea(r.x + a + Math.sin(r.h) * 0.9, r.z + b + Math.cos(r.h) * 0.9) && this._sea(r.x + a, r.z + b, r.z)) { r.x += a; r.z += b; hit = a !== dx || b !== dz ? 1 : 0; break; } hit = 1; } if (hit) this.v *= Math.exp(-dt * 5);
    this.lean += ((bike ? -Math.max(-0.32, Math.min(0.32, this.turn * 0.05)) : Math.max(-0.12, Math.min(0.12, this.turn * 0.014))) - this.lean) * (1 - Math.exp(-dt * 6)); let y = A.y, tip = 0;
    if (bike) { const f = this.nav.floorAt(r.x + Math.sin(r.h) * 0.5, r.z + Math.cos(r.h) * 0.5, y), b = this.nav.floorAt(r.x - Math.sin(r.h) * 0.5, r.z - Math.cos(r.h) * 0.5, y); tip = -Math.max(-0.4, Math.min(0.4, Math.atan2(f - b, 1))); r.tip = (r.tip ?? 0) + (tip - (r.tip ?? 0)) * (1 - Math.exp(-dt * 10)); r.gy = (r.gy ?? y) + (y - (r.gy ?? y)) * (1 - Math.exp(-dt * 14)); y = r.gy + (r.pl = (r.pl ?? 0) + (floorTop(this.nav, r.x, r.z, A.y) - this.nav.floorAt(r.x, r.z, A.y) - (r.pl ?? 0)) * (1 - Math.exp(-dt * 14))); tip = r.tip; const u = this.v * dt / R; for (const m of r.w) m.rotation.x += u; }
    else { const w0 = surface(r.x, r.z), wf = surface(r.x + Math.sin(r.h) * 1.6, r.z + Math.cos(r.h) * 1.6), wb = surface(r.x - Math.sin(r.h) * 1.6, r.z - Math.cos(r.h) * 1.6), fall = Math.abs(wf - wb) < 3.2 ? Math.atan2(wb - wf, 3.2) : 0; r.dip = (r.dip ?? 0) + (fall - (r.dip ?? 0)) * (1 - Math.exp(-dt * 7)); if (fall > 0.05) this.v = Math.min(13, this.v + dt * 9 * Math.sin(fall)); y = Math.max((wf + wb) / 2, w0 - 0.1) + 0.05 + Math.sin(this.t * 1.5) * 0.05; tip = r.dip - Math.min(0.09, this.v * 0.012) + Math.sin(this.t * 1.1) * 0.015; A.y = y; this.foam.visible = this.v > 0.6; this.foam.position.set(r.x, y + 0.07, r.z); this.foam.rotation.y = r.h; this.foam.scale.set(1, 1, Math.min(1.3, this.v / 5)); this.foam.material.opacity = Math.min(0.5, this.v / 12); }
    r.y = y; r.g.position.set(r.x, y, r.z); r.g.rotation.set(tip, r.h, this.lean, 'YXZ'); const back = bike ? 0 : -0.95; A.heading = r.h; A.x = r.x; A.z = r.z; me.anim.current.timeScale = bike ? Math.min(1.9, this.v / 3.2) : 1; me.pace = 0; me.y = y;
    me.place(dt, r.x + Math.sin(r.h) * back, y + (bike ? 0 : 0.09), r.z + Math.cos(r.h) * back, r.h, 0, look); if (bike) this.pedal(r, me); me.root.rotation.set(tip, r.h, this.lean, 'YXZ'); if (bike && this.inside(r.x, r.z)) this.leave();
  }
  /** Hướng tự lái theo tuyến: từ chỗ đang đứng, bám điểm gần nhất phía trước rồi đi tiếp ra biển. */
  _steer(r) {
    const P = ROUTE.map(([x, z]) => [x === 'sông' ? RV.center(z) : x, z]); if (inRiver(r.x, r.z)) { const z = Math.min(88, r.z + 7); if (r.z < 73) return this._to(r, RV.center(z), z); this.way = P.length - 3; }
    if (!this.way) { if (!inKenh(r.x, r.z) && r.z < 60) return null; { let b = 1e9; P.forEach(([x, z], i) => { const d = Math.hypot(x - r.x, z - r.z); if (d < b) { b = d; this.way = i + 1; } }); this.way = Math.max(1, this.way - 1); } }
    while (this.way < P.length && Math.hypot(P[this.way][0] - r.x, P[this.way][1] - r.z) < 6) this.way++; if (this.way < P.length - 1) return this._to(r, ...P[this.way]); const [x, z] = P[P.length - 1], d = Math.hypot(x - r.x, z - r.z); return d < 3 ? null : [...this._to(r, x, z), Math.max(0.2, Math.min(0.9, d / 16))]; // gần cầu tàu thì giảm ga
  }
  _to(r, x, z) { const d = Math.hypot(x - r.x, z - r.z) || 1; return [(x - r.x) / d, (z - r.z) / d]; }
  /** Ngồi cạnh cửa sổ: bên nhìn ra biển và làng, không quay lưng vào vách núi. */
  _side(r) { const { a, b } = r.line, yaw = Math.atan2(b.x - a.x, b.z - a.z), k = -Math.sin(yaw) - 0.3 * Math.cos(yaw); return k > 0 ? 1 : -1; }
  /** Hướng nhìn ra ngoài cửa sổ của người đang ngồi. */
  get outlook() { return (this.on?.yaw ?? 0) + this.seat * Math.PI / 2; }
  _lift(dt) { if ((this.lookT -= dt) <= 0) this.settle(); const r = this.on, A = this.actor, me = this.me, [sx, sz, sh] = seatAt(this.seat), c = Math.cos(r.yaw), s = Math.sin(r.yaw), x = r.x + sx * c + sz * s, z = r.z - sx * s + sz * c; Object.assign(A, { x, z, y: r.y, heading: r.yaw + sh }); me.pace = 0; me.y = r.y; me.place(dt, x, r.y, z, A.heading, 0, null); /* nghiêng theo cabin để tay luôn nằm trên bệ cửa */ me.root.position.set(sx, 0, sz).applyQuaternion(r.g.quaternion).add(r.g.position); me.root.rotation.order = 'YXZ'; me.root.rotation.x = r.g.rotation.x * Math.cos(sh); me.root.rotation.z = r.g.rotation.z * Math.cos(sh); if (r.docked && Math.abs(r.u - this.from) > 0.5) this.leave(); }
  /** Đứng ở ga mà cabin chưa về: số giây còn chờ. */
  wait() { const A = this.actor; for (const l of LINES) for (const [g, end] of [[l.a, 0], [l.b, 1]]) { const d = g.deck; if (A.x < d.x[0] - 0.6 || A.x > d.x[1] + 0.6 || A.z < d.z[0] - 0.6 || A.z > d.z[1] + 0.6 || Math.abs(A.y - g.y) > 1) continue; const two = this.list.filter(r => r.line === l); if (two.some(r => r.docked && Math.abs(r.u - end) < 0.5)) return null; this.line = l; return Math.ceil(Math.min(...two.map(r => r.left)) / (this.rush === l ? 4 : 1)); } return null; }
  /** Cabin này sắp đi tới đâu. */
  goal(r) { return (r.u < 0.5 ? r.line.b : r.line.a).name; }
  /** Lời nhắc khi chưa xuống được. */
  why() { return this.on?.kind === 'lift' ? 'Cabin đang chạy, tới ga rồi mới xuống được' : 'Vào gần bến hoặc bờ cát để lên bờ'; }
  /** Cabin chạy theo giờ; thuyền đậu nhấp nhô, thuyền bỏ lại xa thì tự về bến. */
  idle(t) { const step = Math.min(0.1, Math.max(0, t - (this.last ?? t))); this.last = t; for (const l of LINES) { l.clk ??= 0; if (!l.go) continue; /* không khách thì hai cabin đỗ yên ở hai ga */ l.clk += step; const dock = cableAt(l, l.clk, 1)[1]; if (!dock) l.go = 2; else if (l.go === 2) { l.go = 0; this.rush = null; } } for (const r of this.list) { if (r.kind === 'lift') { const [u, docked, left] = cableAt(r.line, r.line.clk, r.side), p = cablePoint(r.line, u, r.side, r.p ??= new THREE.Vector3()), q = cablePoint(r.line, u > 0.995 ? u - 0.012 : u + 0.012, r.side, r.q ??= new THREE.Vector3()), a = docked ? 0.004 : 0.03, e = u > 0.995 ? -1 : 1, yaw = Math.atan2((q.x - p.x) * e, (q.z - p.z) * e); r.yaw = r.yaw === undefined || docked && Math.abs(wrap(yaw - r.yaw)) > 1 ? yaw : r.yaw + wrap(yaw - r.yaw) * (1 - Math.exp(-step * 1.6)); Object.assign(r, { u, docked, left, x: p.x, z: p.z, y: p.y - HANG }); r.g.position.set(p.x, r.y, p.z); r.g.rotation.set(Math.sin(t * 1.1 + r.side) * a, r.yaw, Math.sin(t * 0.8) * a * 0.7, 'YXZ'); } else if (r.home && r !== this.on && Math.hypot(r.x - r.home[0], r.z - r.home[1]) > 6 && Math.hypot(r.x - this.actor.x, r.z - this.actor.z) > 70) [r.x, r.z, r.h] = r.home; }
    for (const r of this.list) if (r.kind === 'boat' && r !== this.on) { r.y = surface(r.x, r.z) + 0.05; r.g.position.set(r.x, r.y + Math.sin(t * 1.3 + r.x) * 0.05, r.z); r.g.rotation.set(0, r.h, Math.sin(t + r.x) * 0.03); } }
}

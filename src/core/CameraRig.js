import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
/** Khoảng cách máy quay: hệ số lùi xa và hệ số mở rộng ống kính. */
export const DIST = { near: [0.75, 0.95], mid: [1, 1], far: [1.25, 1.3], wide: [1.5, 1.75] };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
/** Góc nhìn tính theo hướng nhân vật: offset = [phải, cao, trước], target = độ cao điểm nhìn. */
export const VIEWS = {
  hero: { off: [0.45, 1.35, 3.0], at: 1.08, sit: [0.1, 1.2, 2.5], sitAt: 0.92, fov: 32 },
  portrait: { off: [0.25, 1.52, 1.75], at: 1.42, sit: [0.05, 1.2, 1.75], sitAt: 1.04, fov: 28 },
  front: { off: [0, 1.25, 4.1], at: 0.88, sit: [0, 1.25, 3.3], sitAt: 0.78, fov: 34 },
  threeq: { off: [2.0, 1.4, 3.3], at: 0.95, sit: [-1.6, 1.35, 2.5], sitAt: 0.84, fov: 34 },
  full: { off: [0.4, 1.2, 4.8], at: 0.82, sit: [1.1, 1.35, 3.8], sitAt: 0.68, fov: 34 },
  back: { off: [-1.1, 1.5, -3.3], at: 0.95, sit: [-1.9, 1.65, -2.1], sitAt: 0.85, fov: 38 },
};
export class CameraRig {
  constructor(dom, bounds, room = bounds) {
    this.camera = new THREE.PerspectiveCamera(34, 1, 0.22, 60);
    const c = this.controls = new OrbitControls(this.camera, dom);
    c.enableDamping = true; c.dampingFactor = 0.08; c.enablePan = false; c.minDistance = 1.0; c.maxDistance = 6.5; c.minPolarAngle = 0.5; c.maxPolarAngle = 1.62; c.rotateSpeed = 0.7;
    this.bounds = bounds; this.room = room; this.shot = null; this.view = 'hero'; this.tween = null; this.follow = V(0, 0, 0); this.pad = { l: 0, r: 0, t: 0, b: 0 };
    this.custom = false; this.wasSeated = false; this.mode = 'follow'; this.dist = 'far'; this.pin = null; this.at = V(0, 1.8, 0); this.aim = null; this.hold = this.quiet = this.rest = this.turn = 0; this.base = 34; this.dragging = false; this.driving = false;
    c.addEventListener('start', () => { this.tween = null; this.aim = null; this.custom = true; this.dragging = true; }); c.addEventListener('end', () => { this.dragging = false; this.hold = 9; const P = this.camera.position, T = c.target; if (this.mode === 'stay' && !this.shot && !this.editing) this.at = this.pin = P.clone(); else { this.want = Math.max(0.8, Math.hypot(P.x - T.x, P.z - T.z)); this.rise = P.y - T.y; } });
  }
  /** Góc nhìn từ trên xuống để sắp xếp phòng: kéo chỗ trống để dời khung hình, chụm để phóng to. */
  plan(on, ch) {
    const c = this.controls; this.editing = on; this.tween = null; c.enableRotate = !on; c.enablePan = on; c.minPolarAngle = on ? 0 : 0.5; c.minDistance = on ? 5 : 1.0; c.maxDistance = on ? 60 : 6.5; c.mouseButtons.LEFT = on ? THREE.MOUSE.PAN : THREE.MOUSE.ROTATE; c.touches.ONE = on ? THREE.TOUCH.PAN : THREE.TOUCH.ROTATE; if (!on) { this.setView(this.view, ch, true); return; }
    const b = this.room, f = 34, t = Math.tan(f * Math.PI / 360), fw = this.w - this.pad.l - this.pad.r, fh = this.h - this.pad.t - this.pad.b, d = 1.08 * Math.max((b.maxZ - b.minZ) / 2 / t / (fh / this.h), (b.maxX - b.minX) / 2 / (t * this.w / this.h) / (fw / this.w)), z = (b.minZ + b.maxZ) / 2;
    this.camera.fov = f; c.target.set(0, 0, z); this.camera.position.set(0, d, z + d * 0.12); this.camera.updateProjectionMatrix(); c.update();
  }
  resize(w, h, pad = this.pad) {
    this.w = w; this.h = h; this.pad = pad; const c = this.camera; c.aspect = w / h;
    // dời tâm khung hình vào vùng không bị bảng điều khiển che
    c.setViewOffset(w, h, (pad.r - pad.l) / 2, (pad.b - pad.t) / 2, w, h); c.updateProjectionMatrix();
  }
  /** Khung hình hẹp cần lùi xa hơn để đủ người. */
  _fit() { const fw = this.w - this.pad.l - this.pad.r, fh = this.h - this.pad.t - this.pad.b; return Math.max(1, Math.min(2.3, (this.h / fh) * 1.04)) * Math.max(1, 0.62 / (fw / fh)); }
  /** Đặt một camera phụ (ảnh xem trước) theo góc nhìn có sẵn. */
  place(cam, name, ch, k = 1) { const v = VIEWS[name], [x, y, z] = ch.seated ? ch.views?.[name] ?? v.sit : v.off, at = ch.seated ? v.sitAt : v.at, s = Math.sin(ch.heading), c = Math.cos(ch.heading), b = ch.bodyPosition(), t = V(b.x, at, b.z), p = V(b.x + (c * x + s * z) * k, at + (y - at) * k, b.z + (-s * x + c * z) * k); { const a = Math.atan2(p.x - t.x, p.z - t.z), r = Math.hypot(p.x - t.x, p.z - t.z); if (this._room(t, a, r) < 1.3) for (const o of [0.6, -0.6, 1.1, -1.1, 1.6, -1.6]) if (this._room(t, a + o, r) > 1.5) { p.x = t.x + Math.sin(a + o) * r; p.z = t.z + Math.cos(a + o) * r; break; } } this._clamp(p, t); cam.position.copy(p); cam.lookAt(t); cam.fov = v.fov; cam.updateProjectionMatrix(); }
  setView(name, ch, instant = false) {
    const v = VIEWS[name]; if (!v) return; if (this.shot) this._release(); if (this.mode === 'stay') { this.view = name; if (instant) { this.at = this.pin ?? this._corner(ch); const q = ch.bodyPosition(); this.controls.target.set(q.x, 1, q.z); this.cut = true; } return; } const [far0, open] = name === 'portrait' ? [1, 1] : DIST[this.dist]; this.aim = null; this.hold = this.quiet = 0; this.rest = 1.5; this.base = Math.atan(Math.tan(v.fov * Math.PI / 360) * open) * 360 / Math.PI; this.view = name; this.custom = false; this.wasSeated = ch.seated; const sit = ch.seated;
    const [x, y, z] = sit ? ch.views?.[name] ?? v.sit : v.off, at = sit ? v.sitAt : v.at, k = this._fit() * far0, s = Math.sin(ch.heading), c = Math.cos(ch.heading), b = ch.bodyPosition();
    const target = V(b.x, at, b.z), pos = V(b.x + (c * x + s * z) * k, at + (y - at) * k, b.z + (-s * x + c * z) * k);
    this.want = Math.hypot(pos.x - target.x, pos.z - target.z); const far = pos.distanceTo(target); { const a = Math.atan2(pos.x - target.x, pos.z - target.z); if (this._room(target, a, this.want) < Math.min(1.9, this.want * 0.65) && name !== 'back' || (name !== 'back' && this._hidden(target, pos.x, pos.y, pos.z))) { const T0 = this.controls.target.clone(); this.controls.target.copy(target); const n = this.best(ch, this.want); this.controls.target.copy(T0); if (n !== null) pos.set(b.x + Math.sin(n) * this.want, pos.y, b.z + Math.cos(n) * this.want); } } this.rise = Math.min(0.75, Math.max(0.1, y - at)) + (far0 > 1 ? 0.12 : 0); this._clamp(pos, target); pos.y = Math.max(pos.y, target.y + this.rise * 0.8); const fov = Math.min(66, Math.max(this.base, Math.atan(Math.tan(this.base * Math.PI / 360) * Math.min(1.9, far / Math.max(0.01, pos.distanceTo(target)))) * 360 / Math.PI)); // chạm tường thì mở rộng góc nhìn thay vì dí sát mặt
    if (instant) { this.camera.position.copy(pos); this.controls.target.copy(target); this.camera.fov = fov; this.camera.updateProjectionMatrix(); this.follow.copy(b); this.controls.update(); return; }
    this.tween = { t: 0, p0: this.camera.position.clone(), q0: this.controls.target.clone(), p1: pos, q1: target, f0: this.camera.fov, f1: fov };
  }
  /** Góc máy cố định trong phòng, không chạy theo nhân vật; vẫn xoay và phóng to được. */
  room8(shot, instant = false) {
    const [, p, t, h] = shot, c = this.controls, a = this.w / this.h, high = p[1] > this.room.height, wide = Math.tan(h * Math.PI / 360) / a, fov = Math.min(high ? 60 : 72, Math.max(high ? 34 : 40, Math.atan(wide) * 360 / Math.PI)), q1 = V(...t), p1 = V(...p); if (high) p1.sub(q1).multiplyScalar(Math.max(1, wide / Math.tan(fov * Math.PI / 360)) * (a < 1 ? 1 : 1.02)).add(q1);
    this.shot = shot; this.custom = true; c.minDistance = 0.4; c.maxDistance = 14; c.minPolarAngle = 0.12; const near = high ? q1 : p1.clone().lerp(q1, Math.min(1, 1.9 / p1.distanceTo(q1))); // tâm xoay gần máy quay để xoay nhìn quanh phòng cho tự nhiên
    if (instant) { this.camera.position.copy(p1); c.target.copy(near); this.camera.fov = fov; this.camera.updateProjectionMatrix(); c.update(); return; }
    this.tween = { t: 0, p0: this.camera.position.clone(), q0: c.target.clone(), p1, q1: near, f0: this.camera.fov, f1: fov, fixed: true };
  }
  _release() { const c = this.controls; this.shot = null; c.minDistance = 1.0; c.maxDistance = 6.5; c.minPolarAngle = 0.5; }
  _clamp(p, target) {
    const b = this.bounds; let k = 1; const d = p.clone().sub(target);
    for (const [ax, lo, hi] of [['x', b.minX + 0.2, b.maxX - 0.2], ['z', b.minZ + 0.2, b.maxZ - 0.2], ['y', 0.2, b.top ?? 3.0]]) {
      if (p[ax] < lo) k = Math.min(k, (lo - target[ax]) / d[ax]); if (p[ax] > hi) k = Math.min(k, (hi - target[ax]) / d[ax]);
    }
    if (k < 1) p.copy(target).addScaledVector(d, Math.max(0.12, k));
  }
  update(dt, ch) {
    if (this.editing) { const c = this.controls, T = c.target, x = Math.max(-4, Math.min(4, T.x)), z = Math.max(-4, Math.min(5, T.z)); this.camera.position.x += x - T.x; this.camera.position.z += z - T.z; T.set(x, 0, z); c.update(dt); this.follow.copy(ch.bodyPosition()); this.wasSeated = ch.seated; return; }
    if (this.shot) { // máy quay cố định
      this.follow.copy(ch.bodyPosition()); this.wasSeated = ch.seated; const w = this.tween, P = this.camera.position, T = this.controls.target;
      if (w) { w.t = Math.min(1, w.t + dt / 1.3); const e = w.t < 0.5 ? 4 * w.t ** 3 : 1 - (-2 * w.t + 2) ** 3 / 2; P.lerpVectors(w.p0, w.p1, e); T.lerpVectors(w.q0, w.q1, e); this.camera.fov = w.f0 + (w.f1 - w.f0) * e; this.camera.updateProjectionMatrix(); if (w.t >= 1) this.tween = null; this.camera.lookAt(T); return; }
      this.controls.update(dt); if (P.y < this.room.height) { const b = this.room; P.set(Math.max(b.minX + 0.15, Math.min(b.maxX - 0.15, P.x)), Math.max(0.15, P.y), Math.max(b.minZ + 0.15, Math.min(b.maxZ - 0.15, P.z))); this.camera.lookAt(T); } return;
    }
    if (this.mode === 'stay') { this._watch(dt, ch); return; }
    this.quiet += dt; this.hold = Math.max(0, this.hold - dt); if (ch.seated !== this.wasSeated) { this.wasSeated = ch.seated; if (this.hold <= 0) this.setView(this.view, ch); } // ngồi hay đứng thì lấy lại khung hình
    const b = ch.bodyPosition(), dx = (b.x - this.follow.x), dz = (b.z - this.follow.z), moved = Math.hypot(dx, dz) > 1e-4; this.follow.copy(b); if (moved) this.quiet = 0;
    if (this.tween) {
      const w = this.tween; for (const v of [w.p1, w.q1]) { v.x += dx; v.z += dz; }
      w.t = Math.min(1, w.t + dt / 1.1); const e = w.t < 0.5 ? 4 * w.t ** 3 : 1 - (-2 * w.t + 2) ** 3 / 2;
      this.camera.position.lerpVectors(w.p0, w.p1, e); this.controls.target.lerpVectors(w.q0, w.q1, e); this.camera.fov = w.f0 + (w.f1 - w.f0) * e; this.camera.updateProjectionMatrix();
      if (w.t >= 1) this.tween = null; this.camera.lookAt(this.controls.target); return;
    }
    const T = this.controls.target, P = this.camera.position; T.x += dx; T.z += dz; P.x += dx; P.z += dz; this.controls.update(dt); if (this.dragging) { this.want = Math.hypot(P.x - T.x, P.z - T.z); this._clamp(P, T); return; }
    const want = this.want ?? 3, d = P.clone().sub(T), a = Math.atan2(d.x, d.z), ahead = this._ahead(T, dx, dz, dt), room = Math.min(this._room(T, a, want), this._room(ahead, a, want)), hid = this._hidden(T, P.x, P.y, P.z), away = Math.cos(a - ch.heading) < 0.1 && this.view !== 'back' && !this.driving && this.quiet > 0.9;
    // sát tường, hoặc nhân vật đứng yên mà chỉ thấy lưng: tìm hướng thoáng và thấy mặt rồi lượn vòng tới đó
    if (this.aim === null && this.hold <= 0 && (room < Math.min(1.9, want * 0.62) || away || (hid && this.quiet > 0.5)) && ((this.rest -= dt) <= 0 || room < 1.4)) { const k = this.best(ch, want); if (k !== null && Math.abs(wrap(k - a)) > 0.25) this.aim = k; else this.rest = 1.5; }
    let n = a; if (this.aim !== null) { const e = this._way(T, a, this.aim, want), v = Math.min(room < 1.4 ? 3 : 1.5, 0.25 + Math.abs(e) * 1.6) * dt; if (Math.abs(e) <= v) { n = this.aim; this.aim = null; this.rest = 1.2; } else n = a + Math.sign(e) * v; }
    const h = Math.max(0.35, Math.min(want, this._room(T, n, want))), y = T.y + (this.rise ?? 0.3) + Math.max(0, 1.7 - h) * 0.7, q = V(T.x + Math.sin(n) * h, Math.min(this.bounds.top ?? 3, y), T.z + Math.cos(n) * h); if (this.hold > 0) q.y = P.y; else this.rise ??= P.y - T.y;
    const k = 1 - Math.exp(-dt * 7), r0 = Math.hypot(P.x - T.x, P.z - T.z), r = r0 + (h - r0) * k; P.set(T.x + Math.sin(n) * r, P.y + (q.y - P.y) * k, T.z + Math.cos(n) * r); this.camera.lookAt(T);
    const f = Math.min(66, Math.atan(Math.tan(this.base * Math.PI / 360) * Math.min(1.9, Math.max(1, want / Math.max(0.3, r)))) * 360 / Math.PI); if (Math.abs(f - this.camera.fov) > 0.02) { this.camera.fov += (f - this.camera.fov) * (1 - Math.exp(-dt * 3)); this.camera.updateProjectionMatrix(); }
  }
  /** Chỗ nhân vật sẽ tới sau gần một giây, để máy lùi hoặc lượn trước khi bị đi thẳng vào. */
  _ahead(T, dx, dz, dt) { const k = dt > 0 ? Math.min(1, dt * 8) : 0, v = this.vel ??= V(0, 0, 0); v.x += (dx / Math.max(dt, 1e-3) - v.x) * k; v.z += (dz / Math.max(dt, 1e-3) - v.z) * k; return V(T.x + v.x * 0.9, T.y, T.z + v.z * 0.9); }
  /** Có món đồ nào chắn giữa máy quay và nhân vật không. */
  _hidden(T, x, y, z) { for (const b of this.things?.() ?? []) { if (T.x > b.x0 - 0.05 && T.x < b.x1 + 0.05 && T.z > b.z0 - 0.05 && T.z < b.z1 + 0.05) continue; let t0 = 0, t1 = 1; for (const [o, d, lo, hi] of [[T.x, x - T.x, b.x0, b.x1], [T.y - 0.15, y - T.y + 0.15, 0, b.h], [T.z, z - T.z, b.z0, b.z1]]) { if (Math.abs(d) < 1e-6) { if (o < lo || o > hi) t1 = -1; continue; } const u = (lo - o) / d, w = (hi - o) / d; t0 = Math.max(t0, Math.min(u, w)); t1 = Math.min(t1, Math.max(u, w)); } if (t0 < t1) return true; } return false; }
  /** Khoảng trống theo phương ngang từ điểm nhìn ra hướng a, tới vùng máy quay được đứng. */
  _room(T, a, want) { const b = this.bounds, s = Math.sin(a), c = Math.cos(a), k = (v, d, lo, hi) => (d > 1e-5 ? (hi - v) / d : d < -1e-5 ? (lo - v) / d : 99); return Math.max(0, Math.min(want, k(T.x, s, b.minX + 0.2, b.maxX - 0.2), k(T.z, c, b.minZ + 0.2, b.maxZ - 0.2))); }
  /** Chiều lượn vòng: tránh phía sát tường, nơi máy phải chui qua trước mặt nhân vật. */
  _way(T, a, to, want) { const e = wrap(to - a), o = e - Math.sign(e || 1) * 2 * Math.PI, low = x => { let m = want; for (let i = 1; i < 10; i++) m = Math.min(m, this._room(T, a + x * i / 10, want)); return m; }; if (this.turn && Math.abs(e) > 0.3) return Math.sign(e) === this.turn ? e : o; const r = Math.abs(o) < 5 && low(o) > low(e) + 0.5 ? o : e; this.turn = Math.sign(r); return r; }
  /** Hướng đặt máy tốt nhất: đủ xa, thấy mặt, ít phải xoay. */
  best(ch, want) { this.turn = 0; const T = this.controls.target, P = this.camera.position, a = Math.atan2(P.x - T.x, P.z - T.z); let b = null, m = -1e9; for (const o of [25, -25, 50, -50, 75, -75, 100, -100, 130, -130, 155, -155, 180]) { const n = ch.heading + o * Math.PI / 180, r = this._room(T, n, want), s = Math.min(1, r / Math.min(want, 2.6)) * 1.7 + (this.driving ? 0 : Math.cos(n - ch.heading) * 0.95) - (this._hidden(T, T.x + Math.sin(n) * r, T.y + (this.rise ?? 0.3), T.z + Math.cos(n) * r) ? 1.1 : 0) - Math.abs(wrap(n - a)) * (this.driving ? 0.45 : 0.1) - (r < 1.3 ? 1.2 : 0); if (s > m) { m = s; b = n; } } return b; }
  /** Máy đứng một chỗ, chỉ xoay nhìn theo. Nhân vật tới quá gần thì cắt sang góc phòng khác, đi xa rồi thì trở lại chỗ đã đặt. */
  _watch(dt, ch) {
    const b = ch.bodyPosition(), c = this.controls, T = c.target, P = this.camera.position, y = ch.onBed ? 0.7 : ch.seated ? 0.85 : 1.0; this.follow.copy(b); this.wasSeated = ch.seated; const keep = P.clone(); this.controls.update(dt); if (!this.dragging) P.copy(keep); else this._clamp(P, T);
    const D = p => Math.hypot(p.x - b.x, p.z - b.z); if (!this.dragging) { this.blind = this._hidden(T, P.x, P.y, P.z) ? (this.blind ?? 0) + dt : 0; if (D(this.at) < 1.35 || (this.blind > 1.2 && !this.pin)) { this.blind = -6; this.at = this._corner(ch); T.set(b.x, y, b.z); this.cut = true; } else if (this.pin && this.at !== this.pin && D(this.pin) > 2) { this.at = this.pin; T.set(b.x, y, b.z); this.cut = true; } if (this.cut) P.copy(this.at); }
    const k = 1 - Math.exp(-dt * 3.5); T.x += (b.x - T.x) * k; T.z += (b.z - T.z) * k; T.y += (y - T.y) * k; this.camera.lookAt(T); const d = Math.max(0.6, P.distanceTo(T)), H = { near: 1.9, mid: 2.7, far: 3.7 }[this.dist], f = H ? Math.min(66, Math.max(22, Math.atan(H / 2 / d) * 360 / Math.PI)) : 66; this.camera.fov = this.cut ? f : this.camera.fov + (f - this.camera.fov) * k; this.cut = false; this.camera.updateProjectionMatrix();
  }
  /** Góc phòng nhìn nhân vật rõ nhất. */
  _corner(ch) { const b = this.bounds, p = ch.bodyPosition(), l = [[b.minX + 0.4, b.minZ + 0.4], [b.maxX - 0.4, b.minZ + 0.4], [b.minX + 0.4, b.maxZ - 0.4], [b.maxX - 0.4, b.maxZ - 0.4]].map(([x, z]) => { const d = Math.hypot(x - p.x, z - p.z), a = Math.atan2(x - p.x, z - p.z); return [Math.min(d, 4) * 0.35 + Math.cos(a - ch.heading) * 0.6 - (d < 1.8 ? 3 : 0) - (this._hidden(V(p.x, ch.seated ? 0.85 : 1, p.z), x, 1.85, z) ? 1 : 0), V(x, 1.85, z)]; }); return l.sort((u, v) => v[0] - u[0])[0][1]; }
  /** 'follow': đi theo nhân vật; 'stay': đứng một chỗ. here: lấy đúng chỗ máy đang đứng. */
  setMode(m, ch, here = false) { if (this.shot) this._release(); const was = this.mode; this.mode = m; this.tween = null; this.aim = null; if (m === 'follow') { this.pin = null; if (was !== m) this.setView(this.view, ch, true); return; } const p = this.camera.position.clone(), b = this.bounds, H = () => p.set(Math.max(b.minX + 0.2, Math.min(b.maxX - 0.2, p.x)), Math.max(0.4, Math.min(b.top ?? 3, p.y)), Math.max(b.minZ + 0.2, Math.min(b.maxZ - 0.2, p.z))); if (here) { this.pin = H(); this.at = this.pin; } else { this.pin = null; this.at = this._corner(ch); } const q = ch.bodyPosition(); this.controls.target.set(q.x, 1, q.z); this.controls.minDistance = 0.8; this.controls.maxDistance = 14; this.cut = true; }
  setDist(k, ch) { this.dist = k; if (this.shot) this._release(); if (this.mode === 'follow') this.setView(this.view === 'portrait' ? 'hero' : this.view, ch); }
}

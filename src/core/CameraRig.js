import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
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
    this.camera = new THREE.PerspectiveCamera(34, 1, 0.05, 60);
    const c = this.controls = new OrbitControls(this.camera, dom);
    c.enableDamping = true; c.dampingFactor = 0.08; c.enablePan = false; c.minDistance = 0.7; c.maxDistance = 6.5; c.minPolarAngle = 0.5; c.maxPolarAngle = 1.62; c.rotateSpeed = 0.7;
    this.bounds = bounds; this.room = room; this.shot = null; this.view = 'hero'; this.tween = null; this.follow = V(0, 0, 0); this.pad = { l: 0, r: 0, t: 0, b: 0 };
    this.custom = false; this.wasSeated = false; c.addEventListener('start', () => { this.tween = null; this.custom = true; });
  }
  /** Góc nhìn từ trên xuống để sắp xếp phòng: kéo chỗ trống để dời khung hình, chụm để phóng to. */
  plan(on, ch) {
    const c = this.controls; this.editing = on; this.tween = null; c.enableRotate = !on; c.enablePan = on; c.minPolarAngle = on ? 0 : 0.5; c.minDistance = on ? 5 : 0.7; c.maxDistance = on ? 60 : 6.5; c.mouseButtons.LEFT = on ? THREE.MOUSE.PAN : THREE.MOUSE.ROTATE; c.touches.ONE = on ? THREE.TOUCH.PAN : THREE.TOUCH.ROTATE; if (!on) { this.setView(this.view, ch, true); return; }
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
  place(cam, name, ch, k = 1) { const v = VIEWS[name], [x, y, z] = ch.seated ? ch.seat?.views?.[name] ?? v.sit : v.off, at = ch.seated ? v.sitAt : v.at, s = Math.sin(ch.heading), c = Math.cos(ch.heading), b = ch.bodyPosition(), t = V(b.x, at, b.z), p = V(b.x + (c * x + s * z) * k, at + (y - at) * k, b.z + (-s * x + c * z) * k); this._clamp(p, t); cam.position.copy(p); cam.lookAt(t); cam.fov = v.fov; cam.updateProjectionMatrix(); }
  setView(name, ch, instant = false) {
    const v = VIEWS[name]; if (!v) return; if (this.shot) this._release(); this.view = name; this.custom = false; this.wasSeated = ch.seated; const sit = ch.seated;
    const [x, y, z] = sit ? ch.seat?.views?.[name] ?? v.sit : v.off, at = sit ? v.sitAt : v.at, k = this._fit(), s = Math.sin(ch.heading), c = Math.cos(ch.heading), b = ch.bodyPosition();
    const target = V(b.x, at, b.z), pos = V(b.x + (c * x + s * z) * k, at + (y - at) * k, b.z + (-s * x + c * z) * k);
    this.want = Math.hypot(pos.x - target.x, pos.z - target.z); const far = pos.distanceTo(target); this._clamp(pos, target); const fov = Math.min(58, Math.max(v.fov, Math.atan(Math.tan(v.fov * Math.PI / 360) * Math.min(1.9, far / Math.max(0.01, pos.distanceTo(target)))) * 360 / Math.PI)); // chạm tường thì mở rộng góc nhìn thay vì dí sát mặt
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
  _release() { const c = this.controls; this.shot = null; c.minDistance = 0.7; c.maxDistance = 6.5; c.minPolarAngle = 0.5; }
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
    if (ch.seated !== this.wasSeated) { this.wasSeated = ch.seated; if (!this.custom) this.setView(this.view, ch); else { const v = VIEWS[this.view], d = ch.seated ? v.sitAt - v.at : v.at - v.sitAt; this.tween = { t: 0, p0: this.camera.position.clone(), q0: this.controls.target.clone(), p1: this.camera.position.clone().add(V(0, d * 0.8, 0)), q1: this.controls.target.clone().add(V(0, d, 0)), f0: this.camera.fov, f1: this.camera.fov }; } } // ngồi hay đứng thì lấy lại khung hình
    const b = ch.bodyPosition(), dx = (b.x - this.follow.x), dz = (b.z - this.follow.z); this.follow.copy(b);
    if (this.tween) {
      const w = this.tween; for (const v of [w.p1, w.q1]) { v.x += dx; v.z += dz; }
      w.t = Math.min(1, w.t + dt / 1.1); const e = w.t < 0.5 ? 4 * w.t ** 3 : 1 - (-2 * w.t + 2) ** 3 / 2;
      this.camera.position.lerpVectors(w.p0, w.p1, e); this.controls.target.lerpVectors(w.q0, w.q1, e); this.camera.fov = w.f0 + (w.f1 - w.f0) * e; this.camera.updateProjectionMatrix();
      if (w.t >= 1) this.tween = null; this.camera.lookAt(this.controls.target); return;
    }
    this.controls.target.x += dx; this.controls.target.z += dz; this.camera.position.x += dx; this.camera.position.z += dz;
    this.controls.update(dt); const T = this.controls.target, P = this.camera.position, moved = Math.abs(dx) + Math.abs(dz) > 1e-5;
    if (moved || !this.custom) { // gần tường: xoay dần camera về phía giữa phòng thay vì dí sát nhân vật
      const d = P.clone().sub(T), r = Math.hypot(d.x, d.z), want = this.want ?? r, q = T.clone().add(d.setLength(d.length() * Math.max(1, want / Math.max(r, 0.01)))), before = q.distanceTo(T); this._clamp(q, T);
      if (q.distanceTo(T) < before * 0.97) { const a = Math.atan2(P.x - T.x, P.z - T.z), c = Math.atan2(0.2 - T.x, 0.8 - T.z), e = Math.atan2(Math.sin(c - a), Math.cos(c - a)), n = a + Math.sign(e) * Math.min(Math.abs(e), 1.3 * dt), h = Math.hypot(q.x - T.x, q.z - T.z); q.x = T.x + Math.sin(n) * h; q.z = T.z + Math.cos(n) * h; }
      P.lerp(q, 1 - Math.exp(-dt * 6)); this.camera.lookAt(T);
    } else this.want = Math.hypot(P.x - T.x, P.z - T.z);
    this._clamp(P, T);
  }
}

// Vật lý nhẹ: bóng lăn, nảy, nổi trên nước; cọc tiêu, xô, thùng bị húc thì đổ; người chạm người thì dạt ra, lảo đảo.
// Tính trên từng máy, không gửi qua phòng chung.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { toon } from '../anime.js';
import { LEVEL } from '../layout.js';
const G = 9.8, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), COL = { beach: ['#ff6b7a', '#ffffff', '#ffd23f', '#ffffff', '#4f9be0', '#ffffff'], volley: ['#ffd23f', '#4f86c6', '#fffdf4'], football: ['#ffffff'], basket: ['#ef8a3c'] }, geo = {}; let mat = null;
const M = () => (mat ??= toon('#ffffff', { vertexColors: true }));
const paintAll = (g, c) => { const q = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) q.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
/** Bóng: hình cầu tô màu theo múi; bóng đá có mảng đen. Lưới dùng chung. */
export function ballMesh(kind, r) {
  geo[kind] ??= (() => { const g = new THREE.IcosahedronGeometry(1, 5), p = g.attributes.position, a = new Float32Array(p.count * 3), c = new THREE.Color(), L = COL[kind], v = new THREE.Vector3(), f = (1 + Math.sqrt(5)) / 2, V = [[0, 1, f], [0, -1, f], [0, 1, -f], [0, -1, -f], [1, f, 0], [-1, f, 0], [1, -f, 0], [-1, -f, 0], [f, 0, 1], [f, 0, -1], [-f, 0, 1], [-f, 0, -1]].map(q => new THREE.Vector3(...q).normalize());
    for (let i = 0; i < p.count; i += 3) { v.set(0, 0, 0); for (let k = 0; k < 3; k++) v.add(new THREE.Vector3().fromBufferAttribute(p, i + k)); v.normalize(); if (kind === 'football') c.set(V.some(q => q.dot(v) > 0.945) ? '#2b2a3a' : '#ffffff'); else if (kind === 'basket') c.set(Math.abs(v.x) < 0.05 || Math.abs(v.y) < 0.05 || Math.abs(Math.abs(v.z) - 0.6) < 0.045 ? '#4a2a1c' : L[0]); else c.set(L[Math.floor((Math.atan2(v.z, v.x) / 6.2832 + 0.5) * L.length * (kind === 'volley' ? 2 : 1)) % L.length]); for (let k = 0; k < 3; k++) c.toArray(a, (i + k) * 3); }
    const n = p.clone(); g.setAttribute('normal', n); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; })();
  const m = new THREE.Mesh(geo[kind], M()); m.scale.setScalar(r); m.castShadow = true; return m;
}
const cyl = (a, b, h, y, c) => paintAll(new THREE.CylinderGeometry(a, b, h, 14).translate(0, y + h / 2, 0), c);
const SHAPES = { cone: () => mergeGeometries([paintAll(new THREE.BoxGeometry(0.36, 0.03, 0.36).translate(0, 0.015, 0), '#ff7a3c'), cyl(0.09, 0.14, 0.2, 0.03, '#ff7a3c'), cyl(0.065, 0.09, 0.12, 0.23, '#ffffff'), cyl(0.02, 0.065, 0.17, 0.35, '#ff7a3c')]), pail: () => mergeGeometries([cyl(0.13, 0.095, 0.22, 0, '#4f9be0'), cyl(0.14, 0.14, 0.03, 0.21, '#ffffff')]), box: () => mergeGeometries([paintAll(new THREE.BoxGeometry(0.42, 0.34, 0.34).translate(0, 0.17, 0), '#d9b07a'), paintAll(new THREE.BoxGeometry(0.424, 0.344, 0.07).translate(0, 0.17, 0), '#f0d9a8')]) };
export const LOOSE = [['beach', 0.21, -4, 73.4], ['beach', 0.21, 17.4, 71], ['beach', 0.2, -25, 73], ['beach', 0.17, -61, 15.5], ['basket', 0.12, 1.5, -21], ['football', 0.11, -14.5, -28],
  ['cone', 0.2, -13.2, -19.4], ['cone', 0.2, -10.6, -18.6], ['cone', 0.2, -2.6, -18.6], ['cone', 0.2, 0.4, -19.4], ['pail', 0.15, -13.4, 76.4], ['pail', 0.15, 1.2, 71.6], ['box', 0.24, 96, 70.2], ['box', 0.24, 96.7, 70.5], ['box', 0.24, 84.4, 70.4]];

export class Loose {
  constructor(w) { this.w = w; this.items = null; }
  _build() { this.items = LOOSE.map(([kind, r, x, z]) => { const round = kind in COL, m = round ? ballMesh(kind, r) : new THREE.Mesh(geo[kind] ??= SHAPES[kind](), M()); m.castShadow = true; m.rotation.order = 'YXZ'; this.w.group.parent.add(m); const y = this.w.nav.floorAt(x, z, 1e3); return { kind, round, r, m, x, z, y: y + (round ? r : 0), home: [x, z], v: new THREE.Vector3(), tilt: 0, fall: 0, down: 0, yaw: (x * 7) % 6 }; }); }
  /** hitters: [{ x, z, y, r, vx, vz }] người chơi và cư dân ở gần. */
  update(dt, hitters) {
    if (!this.items) { if (!this.w.paths.ready) return; this._build(); } const P = this.w.player, nav = this.w.nav;
    for (const o of this.items) {
      const far = Math.hypot(o.x - P.x, o.z - P.z); o.m.visible = far < 60; if (far > 45) { if (far > 70 && (o.x !== o.home[0] || o.down)) { [o.x, o.z] = o.home; o.y = nav.floorAt(o.x, o.z, 1e3) + (o.round ? o.r : 0); o.v.set(0, 0, 0); o.tilt = o.down = 0; } continue; } // đi xa rồi quay lại thì đồ về chỗ cũ
      for (const h of hitters) { const dx = o.x - h.x, dz = o.z - h.z, d = Math.hypot(dx, dz) || 0.01, min = o.r + h.r; if (d > min || o.y - o.r > h.y + 1.3 || h.y > o.y + 0.5) continue; const nx = dx / d, nz = dz / d, push = Math.max(0, (h.vx - o.v.x) * nx + (h.vz - o.v.z) * nz), k = o.round ? 1.55 : 0.75; o.x += nx * (min - d); o.z += nz * (min - d); o.v.x += nx * push * k; o.v.z += nz * push * k; if (push > 0.6) { this.w.sfx?.(o.round ? 'bounce' : 'knock', o.x, o.z, Math.min(1, push / 4)); if (o.round) o.v.y += push * 0.42; else if (push > 1.3 && !o.down) { o.down = 14; o.yaw = Math.atan2(nx, nz); } } }
      const g = nav.floorAt(o.x, o.z, o.y + 0.4) + (o.round ? o.r : 0), sea = LEVEL.sea + o.r * 0.35, wet = o.round && g < sea, floor = wet ? sea + Math.sin(performance.now() / 700 + o.x) * 0.03 : g; const s = o.v.length();
      if (s > 0.02 || o.y > floor + 0.01) { if (o.y > floor + 0.01) o.v.y -= G * dt; const nx = o.x + o.v.x * dt, nz = o.z + o.v.z * dt; if (nav.hit(nx, nz, o.y - o.r * 0.3, o.y + o.r, o.r * 0.9)) { const hx = nav.hit(nx, o.z, o.y - o.r * 0.3, o.y + o.r, o.r * 0.9), hz = nav.hit(o.x, nz, o.y - o.r * 0.3, o.y + o.r, o.r * 0.9); if (hx || !hz) o.v.x *= -0.6; if (hz || !hx) o.v.z *= -0.6; } else { o.x = nx; o.z = nz; } o.y += o.v.y * dt; if (o.y <= floor) { o.y = floor; o.v.y = o.v.y < -0.9 && !wet ? -o.v.y * 0.62 : 0; } const f = Math.exp(-dt * (o.round ? wet ? 1.6 : 0.7 : 6)); o.v.x *= f; o.v.z *= f;
        if (o.round && !wet) { const e = 0.3, sx = nav.floorAt(o.x + e, o.z, o.y + 0.4) - nav.floorAt(o.x - e, o.z, o.y + 0.4), sz = nav.floorAt(o.x, o.z + e, o.y + 0.4) - nav.floorAt(o.x, o.z - e, o.y + 0.4); if (Math.abs(sx) < 0.5 && Math.abs(sz) < 0.5 && s > 0.12) { o.v.x -= sx / (2 * e) * 5 * dt; o.v.z -= sz / (2 * e) * 5 * dt; } } } else { o.v.set(0, 0, 0); if (wet) o.y = floor; } // lăn theo dốc
      if (o.round) { const l = Math.hypot(o.v.x, o.v.z); if (l > 0.01) o.m.quaternion.premultiply(Q.setFromAxisAngle(A.set(o.v.z / l, 0, -o.v.x / l), l * dt / o.r)); o.m.position.set(o.x, o.y, o.z); }
      else { if (o.down && (o.down -= dt) <= 0) o.down = far < 3 ? 1 : 0; const want = o.down ? 1.5 : 0; o.fall += (want - o.tilt) * 60 * dt; o.fall *= Math.exp(-dt * 9); o.tilt = Math.min(1.52, Math.max(0, o.tilt + o.fall * dt)); o.m.rotation.set(o.tilt, o.yaw, 0); o.m.position.set(o.x, o.y + Math.sin(o.tilt) * (o.kind === 'box' ? 0.17 : 0.12), o.z); }
    }
  }
}
const Q = new THREE.Quaternion(), A = new THREE.Vector3(), one = l => l[Math.floor(Math.random() * l.length)];

/** Người với người: không đi xuyên qua nhau; bị húc mạnh thì lảo đảo hoặc ngã, và biết phản ứng. */
export function crowd(w, dt, bodies, me) {
  const solid = b => b.me.seated || b.scene || b.here && b.loop && !b.game || b.talking, B = bodies.filter(b => b.me.root.visible && !b.deep), move = (b, dx, dz) => { if (w.paths.free(b.x + dx, b.z + dz)) { b.x += dx; b.z += dz; } };
  for (let i = 0; i < B.length; i++) { const a = B[i]; a.bump = Math.max(0, (a.bump ?? 0) - dt); for (let j = i + 1; j < B.length; j++) { const b = B[j], dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), min = 0.23 * (a.form.size + b.form.size); if (d > min || d < 1e-3 || Math.abs(a.gy - b.gy) > 1) continue; const sa = solid(a), sb = solid(b); if (sa && sb) continue; const k = (min - d) / d * Math.min(1, dt * 14), u = sa ? 0 : sb ? 1 : 0.5; move(a, -dx * k * u, -dz * k * u); move(b, dx * k * (1 - u), dz * k * (1 - u));
    if (a.walk && b.walk && !a.bump && !b.bump && !a.game && a.v > 0.8 && b.v > 0.8 && Math.abs(wrap(a.h - b.h)) > 1.6) { a.bump = b.bump = 25; w.sfx?.('thud', a.x, a.z, 0.4); a.me.perform('Stagger', { mood: 'serious' }); w.say(a, 'Ối!'); b.later = [0.9, one(['Xin lỗi, mình vô ý quá!', 'Bạn có sao không?', 'Ấy, xin lỗi nhé!'])]; } } }
  if (me.off) return; for (const b of B) {
    const dx = b.x - me.x, dz = b.z - me.z, d = Math.hypot(dx, dz) || 0.01, min = 0.27 + 0.2 * b.form.size + (me.ride ? 0.25 : 0); if (d > min || Math.abs(b.gy - me.y) > 1) continue; const nx = dx / d, nz = dz / d, v = Math.hypot(me.vx, me.vz), into = me.vx * nx + me.vz * nz, k = Math.min(1, dt * 16) * (min - d); if (solid(b)) w.shove?.(-nx * (min - d), -nz * (min - d)); else move(b, nx * k, nz * k);
    if (into > 1.9 && !(b.bump > 0) && !b.me.seated && !b.scene && !b.me.act?.air) { b.bump = 5; b.hits = (b.hits ?? 0) + 1; const strong = into > 3 && /teen|adult/.test(b.f.age) && Math.random() < 0.4; b.hail = 1.6; b.h = Math.atan2(-dx, -dz); b.me.perform(strong ? 'Fall' : 'Stagger', { mood: 'serious' }); w.sfx?.('thud', b.x, b.z, Math.min(1, v / 4)); w.ripple?.hurt(b, strong); w.say(b, strong ? 'Á! Đau quá...' : one(['Ối!', 'Úi, từ từ nào!', 'Ấy, cẩn thận!'])); b.later = [strong ? 3 : 1.6, b.hits > 2 ? 'Bạn cố ý đấy à? Giận rồi đó!' : b.f.age === 'elder' ? 'Cháu đi đứng cẩn thận kẻo ngã nhé.' : one(['Không sao, lần sau nhìn đường nhé.', 'Đi đâu mà vội thế?', 'Mình không sao đâu.']), b.hits > 2 ? 'Argue2' : null]; }
  }
}

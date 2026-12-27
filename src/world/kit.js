// Bộ dựng công trình: một tấm tranh vật liệu vẽ tay dùng chung, và bộ gom hình để mỗi khu chỉ còn một lưới.
import * as THREE from 'three';
import { rng, rampTexture } from './anime.js';
import { LITE } from './quality.js';

const S = 256, N = 5, INK = 'rgba(48,40,70,.85)';
const CELLS = ['plain', 'plaster', 'tile', 'siding', 'window', 'door', 'block', 'shopA', 'shopB', 'classwin', 'clock', 'rock', 'plank', 'awning', 'sign', 'shutter', 'signFlower', 'signBook', 'signTea', 'signFish', 'signSchool', 'brick', 'vend', 'lantern', 'signHall'];

/** Vẽ một ô. glow = true thì vẽ bản phát sáng ban đêm (nền đen, chỉ ô kính và biển sáng). */
function cell(g, name, glow) {
  const r = rng(name.length * 97 + 13), R = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, line = (x, y, w, h, t = 5) => { g.strokeStyle = INK; g.lineWidth = t; g.strokeRect(x, y, w, h); };
  const warm = (x, y, w, h) => { const d = g.createLinearGradient(0, y, 0, y + h); d.addColorStop(0, '#ffe2a0'); d.addColorStop(1, '#ff9d4a'); g.fillStyle = d; g.fillRect(x, y, w, h); };
  const glass = (x, y, w, h) => { if (glow) return warm(x, y, w, h); const d = g.createLinearGradient(x, y, x + w * 0.4, y + h); d.addColorStop(0, '#4d74b0'); d.addColorStop(0.5, '#84b4de'); d.addColorStop(1, '#c9e8f8'); g.fillStyle = d; g.fillRect(x, y, w, h);
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = 'rgba(255,255,255,.35)'; for (const o of [0.15, 0.55]) { g.beginPath(); g.moveTo(x + w * (o + 0.25), y); g.lineTo(x + w * (o + 0.42), y); g.lineTo(x + w * (o + 0.05), y + h); g.lineTo(x + w * (o - 0.12), y + h); g.fill(); } g.restore(); };
  R(glow ? '#000' : '#fff', 0, 0, S, S);
  if (glow && !['vend', 'lantern', 'window', 'door', 'shopA', 'shopB', 'classwin', 'clock'].includes(name) && !name.startsWith('sign')) return;
  const F = (c, ...a) => R(glow ? '#000' : c, ...a);
  if (name === 'plaster') { const d = g.createLinearGradient(0, 0, 0, S); d.addColorStop(0, '#d4d2e6'); d.addColorStop(0.14, '#fafafc'); d.addColorStop(0.8, '#ffffff'); d.addColorStop(1, '#dcd8e0'); g.fillStyle = d; g.fillRect(0, 0, S, S); g.globalAlpha = 0.16; for (let i = 0; i < 40; i++) R(i % 2 ? '#b9b0c4' : '#ffffff', r() * S, r() * S, 10 + r() * 50, 2 + r() * 5); g.globalAlpha = 1; }
  if (name === 'tile') { R('#b9b9c2', 0, 0, S, S); for (let y = 0; y < 8; y++) for (let x = 0; x < 16; x++) { const v = Math.floor(r() * 26), d = g.createLinearGradient(x * 16, 0, x * 16 + 16, 0); d.addColorStop(0, `rgb(${172 + v},${172 + v},${182 + v})`); d.addColorStop(0.45, `rgb(${228 + v},${228 + v},${229 + v})`); d.addColorStop(1, `rgb(${182 + v},${182 + v},${192 + v})`); g.fillStyle = d; g.fillRect(x * 16, y * 32, 16, 32); R('rgba(60,52,88,.4)', x * 16, y * 32 + 28, 16, 4); R('rgba(60,52,88,.28)', x * 16, y * 32, 2, 32); } }
  if (name === 'siding' || name === 'plank') { const v = name === 'plank'; for (let i = 0; i < 8; i++) { const k = r() * 0.16; g.fillStyle = v ? `hsl(${26 + r() * 6},${42}%,${62 + k * 60}%)` : `hsl(${22 + r() * 6},36%,${50 + k * 60}%)`; g.fillRect(i * 32, 0, 32, S); g.globalAlpha = 0.25; for (let q = 0; q < 6; q++) R('#4b2f22', i * 32 + r() * 30, r() * S, 1.5, 30 + r() * 90); g.globalAlpha = 1; R('rgba(52,30,30,.75)', i * 32, 0, 3, S); } }
  if (name === 'window') { F('#5b4a48', 0, 0, S, S); glass(14, 14, 108, 228); glass(134, 14, 108, 228); if (!glow) { g.fillStyle = 'rgba(255,250,238,.75)'; g.fillRect(14, 14, 26, 228); g.fillRect(216, 14, 26, 228); } line(3, 3, 250, 250, 6); line(14, 14, 108, 228, 4); line(134, 14, 108, 228, 4); }
  if (name === 'door') { F('#7a4e34', 0, 0, S, S); if (!glow) for (let i = 0; i < 6; i++) R(i % 2 ? '#8d5c3d' : '#70462f', 20 + i * 24, 14, 24, 242); glass(178, 20, 58, 226); line(3, 3, 250, 260, 7); line(178, 20, 58, 226, 4); F('#f0c869', 152, 118, 8, 42); }
  if (name === 'block') { R('#c3c2cc', 0, 0, S, S); for (let y = 0; y < 4; y++) for (let x = -1; x < 3; x++) { const v = Math.floor(r() * 22); R(`rgb(${196 + v},${194 + v},${203 + v})`, x * 128 + (y % 2) * 64 + 3, y * 64 + 3, 122, 58); } g.globalAlpha = 0.2; for (let i = 0; i < 26; i++) R('#7d8a6a', r() * S, 190 + r() * 60, 12 + r() * 30, 6); g.globalAlpha = 1; }
  if (name === 'shopA' || name === 'shopB') { const b = name === 'shopB'; F(b ? '#4b5a78' : '#8a5a3c', 0, 0, S, S); const w = [[10, 40, 92, 206], [108, 40, 50, 214], [164, 40, 82, 206]]; for (const q of w) { if (glow) warm(...q); else { const d = g.createLinearGradient(0, 40, 0, 250); d.addColorStop(0, '#ffe9b8'); d.addColorStop(1, '#f5b877'); g.fillStyle = d; g.fillRect(...q); } }
    if (!glow) { const cs = b ? ['#7fb069', '#e86a5c', '#f6f1e6', '#6fa8d6'] : ['#d8935a', '#c56f45', '#f2c879', '#a85a3a']; for (const [x, , ww] of [w[0], w[2]]) for (let s = 0; s < 3; s++) { R('#6d4632', x, 104 + s * 48, ww, 5); for (let i = 0; i < ww / 14 - 1; i++) { g.fillStyle = cs[Math.floor(r() * 4)]; g.beginPath(); g.arc(x + 9 + i * 14, 97 + s * 48, 6.5, 0, 6.3); g.fill(); } } }
    F(b ? '#e9eef6' : '#5c3626', 0, 0, S, 32); for (const q of w) line(...q, 5); line(2, 2, 252, 252, 5); }
  if (name === 'classwin') { F('#f3efe8', 0, 0, S, S); F('#cfc9d6', 0, 0, S, 22); for (let i = 0; i < 2; i++) { glass(14 + i * 118, 66, 110, 116); line(14 + i * 118, 66, 110, 116, 4); F('#e6e2e6', 67 + i * 118, 66, 5, 116); } F('#d8d3dc', 6, 184, 244, 9); F('#bdb6c8', 0, 246, S, 10); }
  if (name === 'clock') { F('#f6f2ea', 0, 0, S, S); g.beginPath(); g.arc(128, 128, 112, 0, 6.3); g.fillStyle = glow ? '#fff0c0' : '#fffdf6'; g.fill(); g.lineWidth = 12; g.strokeStyle = '#4b4668'; g.stroke(); g.save(); g.translate(128, 128); for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6); g.fillStyle = '#4b4668'; g.fillRect(-4, -100, 8, i % 3 === 2 ? 24 : 13); } g.rotate(-1.05); g.fillRect(-6, -58, 12, 66); g.rotate(2.2); g.fillRect(-4, -84, 8, 94); g.restore(); }
  if (name === 'rock') { R('#a7a4b4', 0, 0, S, S); for (let i = 0; i < 70; i++) { const x = r() * S, y = r() * S, w = 20 + r() * 50, v = Math.floor(r() * 80); g.fillStyle = `rgba(${130 + v},${126 + v},${146 + v},.75)`; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w * 0.5, y + 14 + r() * 40); g.lineTo(x + w * 0.2, y + 60 + r() * 50); g.lineTo(x - w * 0.4, y + 30); g.fill(); } }
  if (name === 'awning') for (let i = 0; i < 8; i++) R(i % 2 ? '#fffaf0' : '#b9b9b9', i * 32, 0, 32, S);
  if (name.startsWith('sign')) { const [a, b] = { sign: '海風', signFlower: '花屋', signBook: '本屋', signTea: '茶房', signFish: '鮮魚', signSchool: '学校', signHall: '講堂' }[name]; F('#fffdf6', 0, 0, S, S); if (glow) R('#ffe7b0', 8, 8, 240, 240); g.fillStyle = '#4b3a4a'; g.font = '700 84px "Hiragino Sans","Noto Sans JP","Yu Gothic",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(a, 128, 72); g.fillText(b, 128, 180); line(6, 6, 244, 244, 9); }
  if (name === 'brick') { R('#d8b8a4', 0, 0, S, S); for (let y = 0; y < 8; y++) for (let x = -1; x < 4; x++) { const v = Math.floor(r() * 22); R(`rgb(${222 + v},${184 + v},${160 + v})`, x * 64 + (y % 2) * 32 + 2, y * 32 + 2, 60, 28); } }
  if (name === 'vend') { F('#ffffff', 0, 0, S, S); if (glow) R('#ffffff', 16, 16, 224, 120); else R('#dff1ff', 16, 16, 224, 120); const cs = ['#e2574c', '#3f86b8', '#f0a63a', '#5fa463', '#8a5a3c']; if (!glow) for (let y = 0; y < 3; y++) for (let x = 0; x < 9; x++) R(cs[Math.floor(r() * 5)], 24 + x * 24, 24 + y * 38, 14, 26); F('#4b4668', 60, 200, 136, 30); F('#c9c5d2', 200, 150, 24, 36); line(4, 4, 248, 248, 6); }
  if (name === 'lantern') { const d = g.createLinearGradient(0, 0, S, 0); d.addColorStop(0, glow ? '#c23a20' : '#d8483f'); d.addColorStop(0.5, glow ? '#ffb060' : '#ff7a62'); d.addColorStop(1, glow ? '#c23a20' : '#d8483f'); g.fillStyle = d; g.fillRect(0, 0, S, S); g.fillStyle = 'rgba(90,20,20,.35)'; for (let y = 16; y < S; y += 32) g.fillRect(0, y, S, 5); R(glow ? '#200' : '#3a3548', 0, 0, S, 18); R(glow ? '#200' : '#3a3548', 0, S - 18, S, 18); }
  if (name === 'shutter') { R('#d6dbe6', 0, 0, S, S); for (let y = 0; y < 16; y++) R('#aab2c6', 0, y * 16, S, 4); line(2, 2, 252, 252, 5); }
}
const sheet = glow => { const c = document.createElement('canvas'); c.width = c.height = S * N * (LITE ? 0.5 : 1); const g = c.getContext('2d'); g.scale(c.width / S / N, c.width / S / N); CELLS.forEach((n, i) => { g.save(); g.translate((i % N) * S, Math.floor(i / N) * S); g.beginPath(); g.rect(0, 0, S, S); g.clip(); cell(g, n, glow); g.restore(); }); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

let shared;
/** Vật liệu chung cho mọi công trình; emissiveIntensity bật dần khi trời tối. */
export const buildingMaterial = () => (shared ??= new THREE.MeshToonMaterial({ map: sheet(false), emissiveMap: sheet(true), emissive: '#ffffff', emissiveIntensity: 0, gradientMap: rampTexture, vertexColors: true, side: THREE.DoubleSide }));

const uvOf = (name, u, v) => { const i = CELLS.indexOf(name), e = 0.012; return [((i % N) + e + u * (1 - 2 * e)) / N, 1 - (Math.floor(i / N) + 1 - e - v * (1 - 2 * e)) / N]; };
const colors = new Map(), col = c => { if (!colors.has(c)) colors.set(c, new THREE.Color(c)); return colors.get(c); };

export class Kit {
  constructor() { this.p = []; this.n = []; this.uv = []; this.c = []; this.base = new THREE.Matrix4(); }
  /** Đặt gốc tạm: vị trí và góc xoay quanh Y (độ), rồi dựng trong fn. */
  at(x, y, z, rot, fn) { const old = this.base; this.base = old.clone().multiply(new THREE.Matrix4().makeRotationY(rot * Math.PI / 180).setPosition(x, y, z)); fn(this); this.base = old; return this; }
  tri(a, b, c, name, color, ua, ub, uc, nrm) {
    const v = [a, b, c].map(q => new THREE.Vector3(...q)), n = nrm ? new THREE.Vector3(...nrm) : new THREE.Vector3().crossVectors(v[1].clone().sub(v[0]), v[2].clone().sub(v[0])).normalize(), k = col(color);
    n.transformDirection(this.base); [ua, ub, uc].forEach((u, i) => { v[i].applyMatrix4(this.base); this.p.push(v[i].x, v[i].y, v[i].z); this.n.push(n.x, n.y, n.z); this.uv.push(...uvOf(name, u[0], u[1])); this.c.push(k.r, k.g, k.b); });
  }
  /** Tứ giác a, b, c, d ngược chiều kim đồng hồ nhìn từ ngoài; lặp ô nu x nv lần. */
  quad(a, b, c, d, name = 'plain', color = '#ffffff', nu = 1, nv = 1) {
    const f = (s, t) => [0, 1, 2].map(i => (a[i] * (1 - s) + b[i] * s) * (1 - t) + (d[i] * (1 - s) + c[i] * s) * t);
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const p = f(i / nu, j / nv), q = f((i + 1) / nu, j / nv), r = f((i + 1) / nu, (j + 1) / nv), s = f(i / nu, (j + 1) / nv); this.tri(p, q, r, name, color, [0, 0], [1, 0], [1, 1]); this.tri(p, r, s, name, color, [0, 0], [1, 1], [0, 1]); }
  }
  /** Hộp đáy tại y. rep = kích thước một ô (m) để lặp vật liệu; 0 là phủ một lần mỗi mặt. */
  box(w, h, d, x = 0, y = 0, z = 0, name = 'plain', color = '#ffffff', rep = 0) {
    const x0 = x - w / 2, x1 = x + w / 2, y1 = y + h, z0 = z - d / 2, z1 = z + d / 2, k = l => (rep ? Math.max(1, Math.round(l / rep)) : 1), top = name === 'plaster' || name === 'classwin' ? 'plain' : name;
    this.quad([x0, y, z1], [x1, y, z1], [x1, y1, z1], [x0, y1, z1], name, color, k(w), k(h)); this.quad([x1, y, z0], [x0, y, z0], [x0, y1, z0], [x1, y1, z0], name, color, k(w), k(h));
    this.quad([x1, y, z1], [x1, y, z0], [x1, y1, z0], [x1, y1, z1], name, color, k(d), k(h)); this.quad([x0, y, z0], [x0, y, z1], [x0, y1, z1], [x0, y1, z0], name, color, k(d), k(h));
    this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], top, color, k(w), k(d)); this.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], 'plain', color);
    return this;
  }
  cyl(r0, r1, h, x, y, z, color = '#ffffff', seg = 12, name = 'plain') {
    for (let i = 0; i < seg; i++) { const a = i / seg * Math.PI * 2, b = (i + 1) / seg * Math.PI * 2, P = (t, r, yy) => [x + Math.sin(t) * r, yy, z + Math.cos(t) * r]; const nA = [Math.sin((a + b) / 2), (r0 - r1) / h, Math.cos((a + b) / 2)];
      if (r0 > 0) this.tri(P(a, r0, y), P(b, r0, y), P(b, r1, y + h), name, color, [0, 0], [1, 0], [1, 1], nA); if (r1 > 0) { this.tri(P(a, r0, y), P(b, r1, y + h), P(a, r1, y + h), name, color, [0, 0], [1, 1], [0, 1], nA); this.tri(P(a, r1, y + h), P(b, r1, y + h), [x, y + h, z], 'plain', color, [0, 0], [1, 0], [0.5, 1]); } }
    return this;
  }
  /** Mái hông ngói Nhật: bốn mái dốc, diềm, gờ nóc. ridge là chiều dài nóc. */
  hip(w, d, y, rise, over = 0.6, color = '#5d6b8c', x = 0, z = 0) {
    const W = w / 2 + over, D = d / 2 + over, long = w >= d, k = long ? Math.max(0.3, W - D) : 0, m = long ? 0 : Math.max(0.3, D - W), T = y + rise, n = l => Math.max(1, Math.round(l / 4.2)), P = (a, b, c) => [x + a, b, z + c];
    const A = P(-W, y, D), Bq = P(W, y, D), Cq = P(W, y, -D), Dq = P(-W, y, -D), r0 = P(-k, T, m), r1 = P(k, T, m), r2 = P(k, T, -m), r3 = P(-k, T, -m), nv = Math.max(1, Math.round(rise / 1.6));
    const cap = '#6a7090', slope = (a, b, c, e) => this.quad(a, b, c, e, 'tile', color, n(Math.hypot(b[0] - a[0], b[2] - a[2])), nv);
    slope(A, Bq, r1, r0); slope(Bq, Cq, r2, r1); slope(Cq, Dq, r3, r2); slope(Dq, A, r0, r3);
    this.quad(Dq, Cq, Bq, A, 'plain', '#8f7a72'); // mặt dưới mái
    this.box(2 * W + 0.08, 0.13, 0.1, x, y - 0.06, z + D, 'plain', '#efe9df'); this.box(2 * W + 0.08, 0.13, 0.1, x, y - 0.06, z - D, 'plain', '#efe9df'); this.box(0.1, 0.13, 2 * D, x + W, y - 0.06, z, 'plain', '#efe9df'); this.box(0.1, 0.13, 2 * D, x - W, y - 0.06, z, 'plain', '#efe9df');
    this.beam(r0, long ? r1 : r3, 0.22, cap); for (const [a, b] of [[A, r0], [Bq, r1], [Cq, r2], [Dq, r3]]) this.beam(a, b, 0.17, cap);
    return this;
  }
  /** Thanh vuông nối hai điểm. */
  beam(a, b, t, color = '#ffffff', name = 'plain') {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A).normalize(), s = Math.abs(d.y) > 0.95 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0).cross(d).normalize(), u = d.clone().cross(s).normalize(), P = (o, i, j) => o.clone().addScaledVector(s, i * t / 2).addScaledVector(u, j * t / 2).toArray(), q = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (let i = 0; i < 4; i++) { const [e, f] = [q[i], q[(i + 1) % 4]]; this.quad(P(A, ...e), P(A, ...f), P(B, ...f), P(B, ...e), name, color); }
    this.quad(P(B, -1, -1), P(B, 1, -1), P(B, 1, 1), P(B, -1, 1), name, color); this.quad(P(A, -1, 1), P(A, 1, 1), P(A, 1, -1), P(A, -1, -1), name, color); return this;
  }
  /** Ô cửa sổ trên mặt tiền (+Z của gốc hiện tại): khung nổi, bệ, kính. */
  window(x, y, z, w, h, name = 'window') { this.quad([x - w / 2, y, z + 0.05], [x + w / 2, y, z + 0.05], [x + w / 2, y + h, z + 0.05], [x - w / 2, y + h, z + 0.05], name); this.box(w + 0.18, 0.09, 0.2, x, y - 0.09, z + 0.08, 'plain', '#efe9e2'); this.box(w + 0.18, 0.08, 0.14, x, y + h, z + 0.06, 'plain', '#6a5550'); return this; }
  /** Mái vòm: cong theo bề ngang w, chạy dọc theo Z; bịt hai đầu. */
  vault(w, d, y, rise, over, color, x = 0, z = 0) {
    const n = 14, W = w / 2 + over, D = d / 2 + over, P = (i, zz, k = 0) => { const a = Math.PI * i / n; return [x + Math.cos(a) * (W + k), y + Math.sin(a) * (rise + k), z + zz]; };
    for (let i = 0; i < n; i++) { this.quad(P(i, D), P(i, -D), P(i + 1, -D), P(i + 1, D), 'plain', i % 2 ? color : '#a9c3cf', 1, 4); this.tri(P(i, d / 2, -over), P(i + 1, d / 2, -over), [x, y, z + d / 2], 'plain', '#ffffff', [0, 0], [1, 0], [0, 1]); this.tri(P(i + 1, -d / 2, -over), P(i, -d / 2, -over), [x, y, z - d / 2], 'plain', '#ffffff', [0, 0], [1, 0], [0, 1]); this.beam(P(i, D), P(i + 1, D), 0.2, '#f4f0ea'); }
    return this;
  }
  /** Mái hai dốc, nóc dọc theo X, hai đầu hồi có tường. */
  gable(w, d, y, rise, over, color, wallColor = '#ffffff') {
    const W = w / 2 + over, D = d / 2 + over, T = y + rise, n = l => Math.max(1, Math.round(l / 4.2)), e = y - rise * over / (d / 2);
    this.quad([-W, e, D], [W, e, D], [W, T, 0], [-W, T, 0], 'tile', color, n(2 * W), 2); this.quad([W, e, -D], [-W, e, -D], [-W, T, 0], [W, T, 0], 'tile', color, n(2 * W), 2);
    for (const s of [-1, 1]) { this.tri([s * w / 2, y - 0.05, s * d / 2], [s * w / 2, y - 0.05, -s * d / 2], [s * w / 2, T - 0.05, 0], 'plain', wallColor, [0, 0], [1, 0], [0.5, 1]); for (const q of [-1, 1]) this.beam([s * W, e, q * D], [s * W, T, 0], 0.16, '#f4f0ea'); }
    this.beam([-W, T, 0], [W, T, 0], 0.24, '#4a5070'); for (const q of [-1, 1]) this.box(2 * W, 0.12, 0.1, 0, e - 0.06, q * D, 'plain', '#efe9df'); return this;
  }
  /** Dựng với một ma trận bất kỳ (bánh xe, vật nghiêng). */
  with(m, fn) { const old = this.base; this.base = old.clone().multiply(m); fn(this); this.base = old; return this; }
  geometry() { const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', this.p, 3], ['normal', this.n, 3], ['uv', this.uv, 2], ['color', this.c, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); return g; }
}

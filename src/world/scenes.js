// Cảnh điểm nhấn: thác trong rừng, đồng lúa có đường làng, đồi hoa cúc nhìn xuống bến cá, chắn tàu bên biển.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng, uTime, toon, paint, foliage } from './anime.js';
import { wind } from './grass.js';
import { FALLS, PADDY, DAISY, WATER } from './layout.js';
import { FARMS, CROSSING, CAFE, ROSES, roadGap } from './props.js';
import { groundHeight as gh, riverLevel } from './terrain.js';
import { LITE } from './quality.js';

const DARK = '#4a4560';

/** Phần dựng bằng bộ dựng công trình (gộp chung lưới, chung chất liệu). */
export function buildScenes(kit, vines) {
  const q0 = rng(311), leafy = (x, z, y) => vines.push({ x, z, y: y - gh(x, z) });
  // ---- quán ven biển: tường xanh, cửa đỏ, mái bạt sọc, đèn vàng trong cửa kính
  { const k = kit('seaside'), C = CAFE, y = -3.05; k.at(C.x, y, C.z, -90, q => { const f = C.d / 2, B = '#5fa9cf';
      q.box(C.w + 0.3, 2.6, C.d + 0.3, 0, -2.6, 0, 'block', '#dcd8d2', 1.4); q.box(C.w + 1, 0.16, 1.5, 0, -0.1, f + 0.75, 'plank', '#e2c49a', 1); q.box(C.w, 3.1, C.d, 0, 0, 0, 'plain', '#86cdf0'); for (let i = 1; i < 9; i++) q.box(C.w + 0.03, 0.02, C.d + 0.03, 0, i * 0.33, 0, 'plain', '#5fa9cf'); q.box(C.w + 0.06, 0.5, C.d + 0.06, 0, 0, 0, 'plain', '#fffaf0'); q.box(C.w + 0.4, 0.22, C.d + 0.4, 0, 3.1, 0, 'plain', '#fffaf0'); q.box(C.w + 0.1, 0.45, C.d + 0.1, 0, 3.3, 0, 'plain', B);
      q.quad([-2.3, 0.75, f + 0.05], [0.55, 0.75, f + 0.05], [0.55, 2.15, f + 0.05], [-2.3, 2.15, f + 0.05], 'shopA', '#ffffff', 2, 1); q.box(3.1, 0.1, 0.4, -0.88, 0.64, f + 0.15, 'plank', '#c9925e');
      q.box(1.1, 2.2, 0.06, 1.6, 0, f + 0.02, 'plain', '#fffaf0'); q.box(0.92, 2.06, 0.08, 1.6, 0, f + 0.04, 'plain', '#d8443c'); q.quad([1.3, 1.1, f + 0.1], [1.9, 1.1, f + 0.1], [1.9, 1.85, f + 0.1], [1.3, 1.85, f + 0.1], 'window'); q.box(0.05, 0.2, 0.06, 1.25, 0.95, f + 0.1, 'plain', '#ffd56b');
      for (let i = 0; i < 12; i++) { const x = -2.7 + i * 0.45, c = i % 2 ? '#ffffff' : '#ea4f48'; q.quad([x, 2.35, f + 1.25], [x + 0.45, 2.35, f + 1.25], [x + 0.45, 2.95, f], [x, 2.95, f], 'plain', c); q.quad([x, 2.13, f + 1.26], [x + 0.45, 2.13, f + 1.26], [x + 0.45, 2.36, f + 1.25], [x, 2.36, f + 1.25], 'plain', c); }
      q.box(2.2, 0.62, 0.1, -0.7, 3.2, f + 0.12, 'plain', '#fffaf0'); q.quad([-0.98, 3.22, f + 0.18], [-0.42, 3.22, f + 0.18], [-0.42, 3.8, f + 0.18], [-0.98, 3.8, f + 0.18], 'sign'); for (const x of [-2.55, 2.55]) q.cyl(0.14, 0.14, 0.3, x, 1.9, f + 0.2, '#ffffff', 12, 'chochin');
      for (const x of [-2, -1.15, -0.3]) { q.cyl(0.17, 0.17, 0.06, x, 0.62, f + 0.62, '#ea4f48', 14); q.cyl(0.025, 0.025, 0.6, x, 0.04, f + 0.62, DARK, 6); q.cyl(0.15, 0.15, 0.03, x, 0.05, f + 0.62, DARK, 12); }
      for (const s of [-1, 1]) q.at(0, 0, 0, s * 90, u => { u.window(-0.1, 1, C.w / 2, 1.9, 1.15, 'shoji'); }); q.box(0.06, 0.8, 0.5, 2.6, 0.05, f + 1.1, 'plank', '#7a5236'); q.box(0.05, 0.6, 0.42, 2.63, 0.18, f + 1.1, 'plain', '#33403a'); }); }
  // ---- tường cong phủ hồng leo
  { const k = kit('flower'), R = ROSES, n = 16, L = R.x[1] - R.x[0], top = t => R.h * (0.78 + 0.22 * Math.sin(t * 5.2 + 0.6)); for (let i = 0; i < n; i++) { const x = R.x[0] + (i + 0.5) * L / n, h = top(i / n); k.box(L / n + 0.01, h, 0.24, x, 0, R.z, 'plaster', '#fff0d2'); k.box(L / n + 0.01, 0.1, 0.36, x, h, R.z, 'plain', '#e9d6b4'); }
    for (let i = 0; i < 74; i++) { const t = q0(), h = top(t) * (1.05 - q0() * q0() * 0.95); leafy(R.x[0] + t * L, R.z + (i % 2 ? 0.2 : -0.2), h); } }
  // ---- cửa hầm phủ dây leo, đỡ một mảng tường trơ
  for (let i = 0; i < 96; i++) { const a = q0(), drop = 5.3 * (1 - q0() * q0() * 0.72); if (i % 3 === 0) { const z = 55.6 + a * 6.8; leafy(105.5, z, z > 56.8 && z < 61.2 ? 1.6 + q0() * 0.7 : -3 + drop); } else leafy(105.7 + a * 5, 55.3, -3 + drop); }
  // ---- bến cá: thùng cá, cuộn thừng, phao, lưới phơi
  { const k = kit('seaside'), y = -3; for (const [x, z] of [[59.4, 69.6], [73.2, 70.4], [101.6, 69.4]]) k.at(x, y, z, x * 20, q => { for (let i = 0; i < 6; i++) { const X = (i % 3) * 0.66 - 0.6, Y = Math.floor(i / 3) * 0.3; q.box(0.6, 0.28, 0.42, X + Y * 0.3, Y, 0, 'plank', ['#8fc6e0', '#f2c46a', '#e88a72'][i % 3]); } for (let i = 0; i < 4; i++) q.cyl(0.34 - i * 0.02, 0.34 - i * 0.02, 0.07, 1.5, i * 0.07, 0.1, i % 2 ? '#d9b27a' : '#c79a5e', 16); for (const [a, c] of [[-1.5, '#ff7a3c'], [-1.85, '#ffd23f'], [-1.62, '#ffffff']]) { q.cyl(0.1, 0.2, 0.18, a, 0, 0.1 + (a + 1.6), c, 12); q.cyl(0.2, 0.05, 0.2, a, 0.18, 0.1 + (a + 1.6), c, 12); } });
    k.at(95.5, y, 70.2, 0, q => { for (const x of [-2, 0, 2]) q.cyl(0.05, 0.04, 1.9, x, 0, 0, '#9a7450', 6); q.beam([-2.1, 1.85, 0], [2.1, 1.85, 0], 0.05, '#9a7450'); for (let i = 0; i <= 20; i++) { const x = -2 + i * 0.2; q.beam([x, 1.84, 0.02], [x + 0.12, 0.35 + 0.2 * Math.sin(i * 0.9), 0.14], 0.014, '#3f8f8a'); } for (let j = 0; j < 6; j++) q.beam([-2, 1.65 - j * 0.24, 0.05], [2, 1.65 - j * 0.24, 0.05], 0.014, '#3f8f8a'); for (let i = 0; i < 9; i++) q.cyl(0.07, 0.07, 0.1, -1.9 + i * 0.47, 1.84, 0, '#ff9a4a', 8); }); }
  // ---- nhà nông: tường gỗ sẫm, mái ngói nặng, củi xếp hiên
  for (const [x, z, a] of FARMS) kit('wild').at(x, gh(x, z), z, a, k => {
    k.box(9, 0.35, 6.4, 0, -0.1, 0, 'block', '#cfcbd4', 2); k.box(8.4, 2.9, 5.6, 0, 0.2, 0, 'siding', '#a58a80', 1.8); k.box(8.46, 0.7, 5.66, 0, 2.4, 0, 'plaster', '#fff6e6');
    k.quad([-1.7, 0.25, 2.85], [1.5, 0.25, 2.85], [1.5, 2.2, 2.85], [-1.7, 2.2, 2.85], 'shoji', '#ffffff', 2, 1); k.window(3, 1, 2.8, 1.3, 1.1); k.window(-3.1, 1, 2.8, 1.3, 1.1, 'shoji');
    k.box(5, 0.14, 1.1, -0.1, 0.3, 3.3, 'plank', '#d8b79c'); for (const s of [-2.4, 2.2]) k.box(0.13, 2.5, 0.13, s, 0.3, 3.7, 'plain', '#7a5a48'); k.gable(8.4, 7, 3.1, 2.5, 0.8, '#6f7690', '#fff6e6');
    for (let i = 0; i < 24; i++) k.with(new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(3.5 + (i % 6) * 0.17, 0.42 + Math.floor(i / 6) * 0.16, 2.95), q => q.cyl(0.08, 0.08, 0.5, 0, 0, 0, i % 3 ? '#c99a6c' : '#b58658', 7));
  });
  { // bù nhìn và cọc thửa ruộng
    const k = kit('wild'); for (const [x, z, a] of [[134.5, -33, 40], [150, -57, -30]]) k.at(x, gh(x, z), z, a, q => { q.cyl(0.04, 0.04, 1.9, 0, 0, 0, '#9a7450', 6); q.beam([-0.75, 1.35, 0], [0.75, 1.35, 0], 0.05, '#9a7450'); q.cyl(0.32, 0.2, 0.75, 0, 0.72, 0, '#4f79b8', 10); q.cyl(0.16, 0.16, 0.26, 0, 1.5, 0, '#f4e3c2', 10); q.cyl(0.42, 0.03, 0.24, 0, 1.72, 0, '#e2c078', 14); for (const s of [-1, 1]) q.beam([s * 0.15, 1.36, 0], [s * 0.7, 1.3, 0], 0.17, '#4f79b8'); }); }

  kit('forest').at(62.67, gh(62.67, FALLS.z), FALLS.z, -24, k => { for (let i = 0; i < 9; i++) k.box(1.9, 0.09, 0.32, 0, 0.0, -1.5 + i * 0.37, 'plank', i % 2 ? '#e2c49a' : '#d6b488'); for (const s of [-1, 1]) { for (const z of [-1.6, 0, 1.6]) k.box(0.1, 0.8, 0.1, s * 0.98, 0, z, 'plain', '#9a6a48'); k.box(0.07, 0.07, 3.4, s * 0.98, 0.72, 0, 'plain', '#b98a5c'); } }); // cầu ván qua khe suối

  // ---- đồi hoa cúc: hàng rào trắng, thảm dã ngoại
  { const k = kit('sky'), T = DAISY.top, P = i => { const a = -2.35 + i / 11 * 3.1; return [T.x + Math.sin(a) * 4.5, T.z + Math.cos(a) * 4.5]; };
    for (let i = 0; i < 12; i++) { const [x, z] = P(i), y = gh(x, z); k.box(0.1, 1.02, 0.1, x, y - 0.12, z, 'plain', '#ffffff'); if (i < 11) { const [u, w] = P(i + 1), v = gh(u, w); for (const h of [0.38, 0.72]) k.beam([x, y + h, z], [u, v + h, w], 0.065, '#ffffff'); } }
    k.at(T.x + 1.5, T.y, T.z + 0.9, 24, q => { for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) q.quad([-0.9 + i * 0.3, 0.035, -0.45 + j * 0.3], [-0.6 + i * 0.3, 0.035, -0.45 + j * 0.3], [-0.6 + i * 0.3, 0.035, -0.75 + j * 0.3], [-0.9 + i * 0.3, 0.035, -0.75 + j * 0.3], 'plain', (i + j) % 2 ? '#ffffff' : '#ef6f6a');
      q.box(0.5, 0.26, 0.34, 0.45, 0.04, -0.3, 'plank', '#d9a566'); q.box(0.52, 0.05, 0.36, 0.45, 0.3, -0.3, 'plank', '#c48a4e'); q.tube([[0.25, 0.3, -0.3], [0.3, 0.52, -0.3], [0.45, 0.6, -0.3], [0.6, 0.52, -0.3], [0.65, 0.3, -0.3]], 0.018, '#b27a42', 6); q.cyl(0.05, 0.05, 0.24, -0.1, 0.04, -0.35, '#7fc4ea', 10); q.cyl(0.14, 0.17, 0.05, -0.4, 0.04, 0.1, '#ffffff', 14); for (let i = 0; i < 4; i++) q.box(0.1, 0.07, 0.1, -0.44 + (i % 2) * 0.12, 0.08, 0.05 + (i >> 1) * 0.11, 'plain', '#fff1d0'); }); }

  // ---- chắn tàu bên biển: biển chữ X, đèn đỏ, gương cầu, biển báo
  { const k = kit('seaside'), X = CROSSING; for (const [s, dz, rot] of [[-1, -3.6, 180], [1, 3.6, 0]]) { const x = X.x + s * 3.5, z = X.z + dz, y = gh(x, z); k.at(x, y, z, rot, q => {
      for (let i = 0; i < 8; i++) q.cyl(0.075, 0.075, 0.4, 0, i * 0.4, 0, i % 2 ? '#3a3548' : '#ffd23f', 10); q.cyl(0.05, 0.05, 0.5, 0, 3.2, 0, DARK, 8);
      for (const a of [0.78, -0.78]) q.with(new THREE.Matrix4().makeRotationZ(a).setPosition(0, 3.1, 0.1 + (a > 0 ? 0.03 : 0)), u => { for (let i = 0; i < 7; i++) u.box(0.2, 0.2, 0.035, 0, -0.7 + i * 0.2, 0, 'plain', i % 2 ? '#3a3548' : '#ffd23f'); });
      q.box(1, 0.16, 0.12, 0, 2.25, 0.06, 'plain', DARK); for (const e of [-0.34, 0.34]) q.with(new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(e, 2.33, 0.1), u => { u.cyl(0.21, 0.21, 0.05, 0, 0, 0, '#2c2a3a', 18); u.cyl(0.13, 0.12, 0.05, 0, 0.05, 0, '#ff4b3e', 16); }); }); }
    k.at(X.x - 3.9, gh(X.x - 3.9, 47.5), 47.5, 150, q => { q.cyl(0.05, 0.05, 2.7, 0, 0, 0, '#ff8a3c', 8); q.with(new THREE.Matrix4().makeRotationX(Math.PI / 2 + 0.12).setPosition(0, 2.75, 0.05), w => { w.cyl(0.46, 0.46, 0.06, 0, 0, 0, '#ff8a3c', 22); w.cyl(0.4, 0.4, 0.02, 0, 0.06, 0, '#cfeaff', 22); }); });
    k.at(X.x + 3.7, gh(X.x + 3.7, 41), 41, 180, q => { q.cyl(0.04, 0.04, 2.6, 0, 0, 0, '#d9dbe4', 8); q.with(new THREE.Matrix4().makeRotationZ(Math.PI / 4).setPosition(0, 2.55, 0.05), w => { w.box(0.62, 0.62, 0.03, 0, -0.31, 0, 'plain', '#ffd23f'); }); q.box(0.34, 0.16, 0.02, 0, 2.42, 0.075, 'plain', DARK); q.box(0.1, 0.1, 0.02, 0.09, 2.58, 0.075, 'plain', DARK); });
    // tường đá chắn đất hai bên dốc
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const z = 31.2 + i * 1.75, x = X.x + s * 3.25; if (roadGap(x, z) < 0.05 && Math.abs(z - 32.8) < 2) continue; const y = gh(X.x, z); k.box(0.34, 0.62, 1.76, x, y - 0.1, z, 'block', i % 2 ? '#dcd8d2' : '#d2cec9', 1.2); k.box(0.44, 0.1, 1.76, x, y + 0.5, z, 'plain', '#efebe4'); } }
}

/** Phần có chất liệu riêng: nước đổ, bụi nước, lúa. Trả về các chất liệu nước để đổi màu theo giờ. */
export function buildWild(root, inst, stone, boulder) {
  const r = rng(907), F = FALLS, mesh = (g, m) => { const o = new THREE.Mesh(g, m); root.add(o); return o; };
  const flow = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime, uDim: { value: 1 }, uSky: { value: new THREE.Color('#d9f0ff') }, uSunCol: { value: new THREE.Color() }, uT: { value: 0 } },
    vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float uTime, uDim; uniform vec3 uSky; varying vec2 vU; float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
      void main() { float a = n(vec2(vU.x * 9., vU.y * 1.1 - uTime * 1.5)), b = n(vec2(vU.x * 22., vU.y * 2.2 - uTime * 2.4)), k = a * .6 + b * .4; vec3 c = mix(vec3(.38, .72, .88), vec3(.80, .94, .98), smoothstep(.3, .5, k)); c = mix(c, vec3(1.), smoothstep(.52, .6, k));
        float e = smoothstep(0., .16, vU.x + (b - .5) * .14) * smoothstep(1., .84, vU.x + (a - .5) * .14); gl_FragColor = vec4(mix(c, c * uSky, .3) * mix(.3, 1., uDim), e * .93);
        #include <colorspace_fragment>
      }` });
  const sheet = (pts, w) => { const p = [], uv = [], ix = []; let l = 0; pts.forEach(([x, y, z, k = 1], i) => { if (i) l += Math.hypot(x - pts[i - 1][0], y - pts[i - 1][1], z - pts[i - 1][2]); const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, nx = -(b[2] - a[2]) / L, nz = (b[0] - a[0]) / L; for (const s of [-1, 1]) { p.push(x + nx * s * w * k / 2, y, z + nz * s * w * k / 2); uv.push(s / 2 + 0.5, l); } if (i) { const q = i * 2; ix.push(q - 2, q, q - 1, q - 1, q, q + 1); } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return g; };
  // suối trên đỉnh, màn nước đổ hai tầng, rồi khe nước xuống sông
  const brook = Array.from({ length: 8 }, (_, i) => { const x = 62.6 - i * 1.75, z = F.z + 0.5 * Math.sin(i * 0.9); return [x, Math.max(gh(x, z) + 0.05, riverLevel(z) + 0.02), z, 0.75 + 0.12 * Math.sin(i * 2)]; });
  mesh(mergeGeometries([sheet([[74.5, gh(74.5, F.z) + 0.12, F.z], [72, gh(72, F.z) + 0.14, F.z], [70.6, F.top + 0.1, F.z], [69.5, F.top - 0.3, F.z], [69, F.top - 1.4, F.z], [68.7, 7, F.z], [68.4, 6.75, F.z, 1.15], [67.9, 6.4, F.z, 1.25], [67.6, 5.2, F.z, 1.3], [67.4, F.basin + 0.05, F.z, 1.4]], 2.1), sheet(brook, 1.9)]), flow).renderOrder = 2;
  mesh(new THREE.CircleGeometry(2.9, 26).rotateX(-Math.PI / 2).scale(1, 1, 0.92), toon('#4fb3c4', { transparent: true, opacity: 0.86 })).position.set(65.6, F.basin + 0.1, F.z);
  { const foam = []; for (let i = 0; i < 26; i++) { const a = r() * 6.28, d = 0.3 + r() * 1.1; foam.push({ x: 67.1 + Math.cos(a) * d * 0.6, z: F.z + Math.sin(a) * d, s: 0.16 + r() * 0.24 }); } inst(new THREE.IcosahedronGeometry(1, 1), toon('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.12 }), foam, (o, k) => { o.position.set(k.x, F.basin + 0.12, k.z); o.scale.set(k.s, k.s * 0.45, k.s); }); }
  const rocks = []; for (const s of [-1, 1]) { for (let i = 0; i < 9; i++) rocks.push({ x: 71.2 - i * 0.55 + r() * 0.4, z: F.z + s * (1.75 + r() * 1.2 + i * 0.12), y: F.top - i * 0.85 - r() * 0.5, s: 0.95 + r() * 0.75 }); for (let i = 0; i < 9; i++) { const x = 66.6 - i * 1.5, z = F.z + s * (i < 3 ? 2.9 - i * 0.25 : 1.25 + r() * 0.35); if (roadGap(x, z) > 0.25) rocks.push({ x, z, y: gh(x, z), s: 0.35 + r() * 0.4 }); } }
  for (const [x, y, s] of [[70, 5.2, 1.7], [69.6, 7.6, 1.2], [68.5, 4.4, 1.2]]) rocks.push({ x: x + 0.5, y, z: F.z + 0.1, s });
  inst(boulder(9, LITE ? 1 : 2), stone, rocks, (o, k) => { o.position.set(k.x, k.y - k.s * 0.2, k.z); o.rotation.set(Math.sin(k.x * 7) * 0.25, k.z * 3, 0); o.scale.set(k.s, k.s * 1.05, k.s * 1.1); }, { color: (k, i) => ['#e4ece0', '#cfdad0', '#f2f4ea'][i % 3], cast: true });

  // ---- lúa: khóm thẳng hàng, gió lướt; bờ thửa cỏ thấp
  { const B = PADDY, rice = []; for (let x = B.x[0] + 0.5; x < B.x[1]; x += LITE ? 1.05 : 0.8) for (let z = B.z[0] + 0.4; z < B.z[1]; z += LITE ? 0.85 : 0.62) { const u = (x - B.x[0]) % B.cell[0], v = (z - B.z[0]) % B.cell[1]; if (u < 0.9 || v < 0.9 || roadGap(x, z) < 0.7 || FARMS.some(f => Math.hypot(f[0] - x, f[1] - z) < 6.6)) continue; rice.push({ x: x + (r() - 0.5) * 0.16, z: z + (r() - 0.5) * 0.14, s: 0.85 + r() * 0.35 }); }
    const map = paint(128, 128, (g, w, h) => { const q = rng(61); for (let i = 0; i < 46; i++) { const x = 12 + q() * 104, l = 60 + q() * 62, e = (x - 64) * 0.35 + (q() - 0.5) * 26, v = 200 + Math.floor(q() * 55), d = g.createLinearGradient(0, h, 0, h - l); d.addColorStop(0, `rgb(${v - 34},${v - 16},${v - 80})`); d.addColorStop(1, `rgb(${v},${v},${v - 20})`); g.fillStyle = d; g.beginPath(); g.moveTo(64 + (x - 64) * 0.55 - 2.6, h); g.quadraticCurveTo(x - 2, h - l * 0.6, x + e, h - l); g.quadraticCurveTo(x + 3, h - l * 0.5, 64 + (x - 64) * 0.55 + 2.6, h); g.fill(); } });
    const card = mergeGeometries([0, 1.4].map(a => { const g = new THREE.PlaneGeometry(1.02, 0.72).translate(0, 0.34, 0), n = g.attributes.normal; for (let i = 0; i < 4; i++) n.setXYZ(i, 0, 1, 0); return g.rotateY(a + 0.6); })), mat = wind(toon('#ffffff', { map, alphaTest: 0.4, side: THREE.DoubleSide, emissive: '#5a6a10', emissiveIntensity: 0.35 }), 'position.y * position.y * .5', 'rice');
    // chia mảng để mảng khuất tầm nhìn khỏi vẽ
    for (const w of [-1, 1]) inst(card, mat, rice.filter(k => (k.x - B.lane) * w > 0), (o, k) => { o.position.set(k.x, gh(k.x, k.z), k.z); o.rotation.y = Math.sin(k.x * 9 + k.z * 7) * 0.7; o.scale.setScalar(k.s); }, { color: (k, i) => ['#d2f260', '#c2ea52', '#e2f676'][i % 3], to: LITE ? 26 : 46 }); }
  return [flow];
}

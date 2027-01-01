// Cabin cáp treo: thân tròn hai màu, cửa trượt có kính, ghế nệm hai đầu, rèm, đèn lồng nhỏ, tay treo có cụm bánh xe.
// Hệ riêng: +Z là chiều chạy, sàn ở y = 0. Hai chỗ ngồi đối xứng qua tâm, cạnh mỗi chỗ là một ô cửa sổ mở.
import * as THREE from 'three';
import { Kit } from './kit.js';

export const W = 1.06, D = 1.3, SILL = 0.92;
/** Chỗ ngồi thứ s (1 hoặc -1) trong hệ cabin: [x, z, hướng mặt]. Cửa sổ mở nằm bên trái người ngồi. */
export const seatAt = s => [s * 0.66, s * -0.33, s > 0 ? 0 : Math.PI];
const TAU = Math.PI * 2, E = 0.42, CREAM = '#fff8ec', DARK = '#3c4356', STEEL = '#c9d0dc', EAVE = 1.98;
const q = v => Math.sign(v) * Math.abs(v) ** E, plan = (a, k = 1) => [q(Math.cos(a)) * W * k, q(Math.sin(a)) * D * k];
/** Góc theo chu vi chia đều để cạnh thẳng và góc tròn đều mịn. */
const an = v => v * TAU - 0.21 * Math.sin(4 * v * TAU), AN = Array.from({ length: 57 }, (_, i) => an(i / 56));
const loop = (y, k, dy = 0) => AN.map(a => { const [x, z] = plan(a, k); return [x, y + dy, z]; });
const range = n => Array.from({ length: n + 1 }, (_, i) => i / n);

const ROSE = ['#f47fa6', '#ffd3e0', '#fff6f2', '#e8537f'], SUN = ['#ffc83d', '#fff3c9', '#ff9a5a', '#ffffff'], SKY = ['#8fa8f0', '#e6e2ff', '#ffffff', '#b58be0'];
/** Một bó hoa gốc ở (x, y, z), cao chừng 0.5 * size; wrap: có giấy gói và nơ, không thì là hoa cắm lọ. */
function bouquet(k, x, y, z, size, colors, wrap) {
  const M = (px, py, pz, tilt, turn, s = 1) => new THREE.Matrix4().makeTranslation(x + px * size, y + py * size, z + pz * size).multiply(new THREE.Matrix4().makeRotationY(turn)).multiply(new THREE.Matrix4().makeRotationX(tilt)).scale(new THREE.Vector3(s, s, s).multiplyScalar(size)), top = wrap ? 0.33 : 0.13;
  if (wrap) k.with(M(0, 0, 0, 0, 0), g => { for (const f of [1, -1]) g.surf((u, v) => { const a = v * TAU, r = (0.035 + 0.125 * u ** 1.3) * (1 + 0.07 * u * Math.sin(a * 9)) - (f < 0 ? 0.004 : 0); return [Math.cos(a) * r, u * (0.34 + 0.03 * Math.sin(a * 4)), Math.sin(a) * r]; }, range(4), range(27), { color: f > 0 ? '#fff4e6' : '#f1dcc6', flip: f }); g.cyl(0.062, 0.066, 0.03, 0, 0.1, 0, colors[3] === '#ffffff' ? '#f08a4b' : colors[3], 16);
    for (const q of [-1, 1]) g.surf((u, v) => { const a = v * TAU; return [q * (0.01 + u * 0.07), 0.115 + Math.sin(a) * 0.028 * Math.sin(u * 2.9) + u * 0.012, 0.072 + Math.cos(a) * 0.012]; }, range(5), range(8), { color: colors[3] === '#ffffff' ? '#f08a4b' : colors[3], flip: -q }); });
  const leaf = (t, a, l) => k.with(M(0, top - 0.1, 0, t, a), g => { for (const f of [1, -1]) g.surf((u, v) => { const w = 0.03 * Math.sin(Math.PI * u ** 0.8), b = v * 2 - 1; return [b * w, u * l, u * u * 0.03 - Math.abs(b) * w * 0.35]; }, range(3), range(2), { color: f > 0 ? '#5fa35a' : '#7dbb6a', flip: f }); });
  for (let i = 0; i < (wrap ? 11 : 6); i++) leaf(0.55 + 0.25 * (i % 3), i * 2.4, wrap ? 0.24 : 0.2);
  // các bông xếp thành vòm theo góc vàng, mỗi bông là hai lớp cánh cong ôm nhụy
  const n = wrap ? 17 : 6; for (let i = 0; i < n; i++) { const t = Math.sqrt((i + 0.3) / n) * 1.15, a = i * 2.39996, R = wrap ? 0.15 : 0.1, c = colors[i % 7 === 3 ? 3 : i % 3], s = (i % 4 === 1 ? 0.8 : 1) * (wrap ? 1 : 1.15);
    k.with(M(Math.sin(a) * Math.sin(t) * R, top + Math.cos(t) * R * 0.8, Math.cos(a) * Math.sin(t) * R, t, a, s), g => { for (const [r, h, o] of [[0.056, 0.004, 0], [0.036, 0.016, 0.6]]) g.surf((t, v) => { const u = 0.12 + 0.88 * t, b = v * TAU, p = r * u * (0.72 + 0.28 * Math.abs(Math.cos(b * 2.5))); return [Math.cos(b + o) * p, h + u * u * 0.02, Math.sin(b + o) * p]; }, range(2), range(10), { color: o ? c : new THREE.Color(c).multiplyScalar(0.9).getStyle(), flip: -1 }); g.surf((u, v) => { const b = v * TAU, q = 0.15 + u * 1.35; return [Math.cos(b) * Math.sin(q) * 0.014, 0.014 + Math.cos(q) * 0.014, Math.sin(b) * Math.sin(q) * 0.014]; }, range(2), range(6), { color: '#ffdf6b', flip: -1 }); }); }
}
export function cabinGeometry([main, soft]) {
  const k = new Kit(), t = (p, r, c, n = 8) => k.tube(p, r, c, n);
  const band = (rows, c, flip = 1) => k.surf((u, v) => { const i = u * (rows.length - 1), a = Math.min(rows.length - 2, Math.floor(i)), f = i - a, y = rows[a][0] + (rows[a + 1][0] - rows[a][0]) * f, s = rows[a][1] + (rows[a + 1][1] - rows[a][1]) * f, [x, z] = plan(an(v), s); return [x, y, z]; }, range(rows.length - 1), range(56), { color: c, flip });
  // vỏ ngoài: gầm bo tròn, thân màu, dải kem, viền cửa sổ
  band([[-0.2, 0.5], [-0.19, 0.7], [-0.13, 0.86], [-0.03, 0.95], [0.06, 0.985]], DARK); band([[0.06, 0.99], [0.16, 1.005], [0.3, 1.02], [0.44, 1.028]], main); band([[0.44, 1.03], [0.5, 1.034]], CREAM); band([[0.5, 1.03], [0.56, 1.03]], soft); band([[0.56, 1.034], [0.62, 1.034]], CREAM); band([[0.62, 1.028], [0.76, 1.02], [SILL - 0.03, 1.0]], main);
  t(loop(0.03, 1.0), 0.032, STEEL, 7); t(loop(SILL, 0.985), 0.036, CREAM, 8);
  // lòng trong: ốp gỗ sáng, sàn ván
  band([[0.0, 0.9], [0.3, 0.945], [SILL - 0.02, 0.955]], '#f3dfc2', -1); for (let i = 0; i < 9; i++) { const x = -0.8 + i * 0.2, l = D * 0.94 * (1 - Math.min(1, Math.abs(x) / (W * 0.94)) ** (2 / E)) ** (E / 2); k.box(0.19, 0.03, l * 2, x, -0.02, 0, 'plank', i % 2 ? '#d3a77c' : '#c79869'); }
  // cột cửa sổ, vành mái
  for (const a of [0.61, 0.96].flatMap(v => [v, Math.PI - v, Math.PI + v, TAU - v])) { const [x, z] = plan(a, 0.985); t([[x, SILL, z], [x * 0.985, 1.5, z * 0.985], [x * 0.95, EAVE + 0.02, z * 0.95]], 0.027, CREAM, 8); }
  for (const s of [-1, 1]) t([[s * W * 0.985, SILL, 0], [s * W * 0.97, 1.5, 0], [s * W * 0.935, EAVE + 0.02, 0]], 0.03, CREAM, 8);
  t(loop(EAVE - 0.05, 0.945), 0.03, CREAM, 7); t(loop(EAVE + 0.03, 1.03), 0.04, CREAM, 8);
  // mái vòm hai lớp, sống mái, ô thông gió, trần sáng
  band([[EAVE + 0.03, 1.04], [EAVE + 0.1, 1.01], [EAVE + 0.17, 0.93], [EAVE + 0.23, 0.79], [EAVE + 0.265, 0.62]], main); t(loop(EAVE + 0.265, 0.62), 0.018, CREAM, 6); band([[EAVE + 0.265, 0.62], [EAVE + 0.33, 0.56], [EAVE + 0.36, 0.42], [EAVE + 0.375, 0.01]], soft); band([[EAVE - 0.03, 0.95], [EAVE + 0.08, 0.8], [EAVE + 0.13, 0.01]], '#fbeedb', -1);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k.box(0.02, 0.02, 0.16, s * W * 0.595, EAVE + 0.285, -0.3 + i * 0.2, 'plain', DARK);
  // cửa trượt: khung, tay nắm, đường ray; nửa còn lại là cửa sổ mở có rèm buộc
  for (const s of [-1, 1]) { const x = s * W * 1.04, z0 = s * 0.06, z1 = s * 0.92; for (const z of [z0, z1]) t([[x, 0.1, z], [x + s * 0.012, 0.5, z], [x * 0.985, SILL - 0.02, z]], 0.013, CREAM, 6); t([[x, 0.1, z0], [x, 0.1, z1]], 0.013, CREAM, 6); t([[x + s * 0.015, 0.66, z0 + s * 0.1], [x + s * 0.055, 0.68, z0 + s * 0.1], [x + s * 0.055, 0.84, z0 + s * 0.1], [x, 0.86, z0 + s * 0.1]], 0.012, STEEL, 7); t([[s * W * 1.0, EAVE - 0.02, -0.95], [s * W * 1.0, EAVE - 0.02, 0.95]], 0.016, STEEL, 6);
    for (const [z, w] of [[-s * 0.06, 0.1]]) k.surf((u, v) => { const y = EAVE - 0.08 - u * 0.86, g = u < 0.62 ? 1 - 0.62 * (u / 0.62) ** 1.6 : 0.38 + 0.5 * (u - 0.62) / 0.38, side = -s; return [s * W * (0.915 + 0.012 * Math.sin(v * 25)), y, z + side * (0.02 + v * w * 2.1 * g)]; }, range(12), range(16), { color: '#fff3f3', flip: 1 });
    for (const [z, w] of [[-s * 0.06, 0.1]]) k.surf((u, v) => { const y = EAVE - 0.08 - u * 0.86, g = u < 0.62 ? 1 - 0.62 * (u / 0.62) ** 1.6 : 0.38 + 0.5 * (u - 0.62) / 0.38, side = -s; return [s * W * (0.915 + 0.012 * Math.sin(v * 25)), y, z + side * (0.02 + v * w * 2.1 * g)]; }, range(12), range(16), { color: '#fde4e4', flip: -1 });
    t([[s * W * 0.93, EAVE - 0.07, -s * 0.03], [s * W * 0.93, EAVE - 0.07, -s * 0.72]], 0.011, '#c9975c', 6); }
  // ghế nệm hai đầu: bệ gỗ, đệm múi, lưng tựa
  for (const s of [-1, 1]) { const z = s * -0.86; k.box(1.66, 0.36, 0.44, 0, 0, z, 'plank', '#c08a58'); k.box(1.7, 0.03, 0.5, 0, 0.36, z, 'plank', '#e0b483'); for (let i = 0; i < 4; i++) { const x = -0.6 + i * 0.4; k.surf((u, v) => { const a = u * 2 - 1, b = v * 2 - 1, h = (1 - a ** 6) ** 0.5 * (1 - b ** 6) ** 0.5; return [x + a * 0.196, 0.385 + 0.075 * h, z + b * 0.235]; }, range(8), range(8), { color: soft, flip: 1 }); k.surf((u, v) => { const a = u * 2 - 1, b = v * 2 - 1, h = (1 - a ** 6) ** 0.5 * (1 - b ** 6) ** 0.5; return [x + a * 0.19 * 0.93, 0.7 + b * 0.19, s * (-1.15 + 0.07 * h)]; }, range(8), range(8), { color: soft, flip: s }); } }
  // hai đầu: đèn, huy hiệu hoa anh đào, tay vịn
  for (const s of [-1, 1]) { for (const x of [-0.55, 0.55]) k.with(new THREE.Matrix4().makeRotationX(s * Math.PI / 2).setPosition(x, 0.27, s * D * 1.005), g => { g.cyl(0.075, 0.07, 0.05, 0, 0, 0, STEEL, 16); g.cyl(0.055, 0.045, 0.012, 0, 0.05, 0, '#fff3c4', 16); });
    k.with(new THREE.Matrix4().makeRotationX(s * Math.PI / 2).setPosition(0, 0.3, s * D * 1.028), g => { g.cyl(0.15, 0.15, 0.012, 0, 0, 0, CREAM, 24); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, P = (b, r) => [Math.cos(a + b) * r, 0.017, Math.sin(a + b) * r]; for (const [m, n] of [[-0.5, -0.12], [0.12, 0.5]]) { g.tri([0, 0.017, 0], P(n, 0.12), P(m, 0.095), 'plain', '#f58fb2'); } g.tri([0, 0.017, 0], P(0.12, 0.12), P(0, 0.1), 'plain', '#f58fb2'); g.tri([0, 0.017, 0], P(0, 0.1), P(-0.12, 0.12), 'plain', '#f58fb2'); } g.cyl(0.024, 0.02, 0.01, 0, 0.014, 0, '#ffd45e', 10); });
    t([[s * 0.42, EAVE + 0.06, -0.55], [s * 0.42, EAVE - 0.12, -0.5], [s * 0.42, EAVE - 0.12, 0.5], [s * 0.42, EAVE + 0.06, 0.55]], 0.013, STEEL, 7); }
  // đèn lồng giữa trần
  t([[0, EAVE + 0.12, 0], [0, EAVE - 0.03, 0]], 0.006, DARK, 5); k.surf((u, v) => { const a = v * TAU, r = 0.03 + 0.075 * Math.sin(Math.min(1, u * 0.94 + 0.03) * Math.PI) ** 0.6; return [Math.cos(a) * r, EAVE - 0.03 - u * 0.2, Math.sin(a) * r]; }, range(8), range(14), { color: '#ffe9b8', flip: 1 }); for (const y of [0.035, 0.225]) k.cyl(0.04, 0.04, 0.014, 0, EAVE - y, 0, '#8a5a3c', 12);
  // hoa: hai bó gói giấy đặt ở góc ghế trống, và kệ nhỏ có ba lọ hoa ở mỗi đầu cabin
  for (const s of [-1, 1]) { bouquet(k, -s * 0.56, 0.45, -s * 0.84, 1, s > 0 ? ROSE : SUN, true); k.box(0.86, 0.022, 0.13, 0, SILL + 0.005, s * 1.165, 'plank', '#e0b483');
    [-0.3, 0, 0.3].forEach((x, i) => { k.cyl(0.036, 0.046, 0.085, x, SILL + 0.027, s * 1.165, ['#ffffff', '#bfe0ee', '#ffe3b8'][i], 12); bouquet(k, x, SILL + 0.09, s * 1.165, 0.52, [SUN, ROSE, SKY][(i + (s > 0 ? 0 : 1)) % 3], false); }); }
  // tay treo cong và cụm bốn bánh ôm cáp
  k.cyl(0.13, 0.09, 0.07, 0, EAVE + 0.36, 0, STEEL, 14); t([[0, EAVE + 0.4, 0], [0.02, EAVE + 0.56, 0], [0.2, EAVE + 0.72, 0], [0.24, EAVE + 0.88, 0], [0.2, EAVE + 1.0, 0], [0.06, EAVE + 1.03, 0]], 0.045, DARK, 10); for (const z of [-0.17, 0.17]) t([[0, EAVE + 0.38, z * 1.6], [0.01, EAVE + 0.5, z], [0.05, EAVE + 0.6, 0]], 0.02, DARK, 7);
  k.box(0.05, 0.11, 0.86, 0.13, EAVE + 0.98, 0, 'plain', main); for (const z of [-0.33, -0.12, 0.12, 0.33]) k.with(new THREE.Matrix4().makeRotationZ(Math.PI / 2).setPosition(0.12, EAVE + 1.12, z), g => { g.cyl(0.085, 0.085, 0.09, 0, 0, 0, STEEL, 16); g.cyl(0.03, 0.03, 0.12, 0, -0.015, 0, DARK, 8); });
  return k.geometry();
}
/** Kính: hai đầu cong và ô cửa trượt, có vệt sáng chéo. */
export function cabinGlass() {
  const pos = [], uv = [], ix = [], sheet = (a0, a1, n) => { const b = pos.length / 3; for (let i = 0; i <= n; i++) for (const [y, s] of [[SILL, 0.985], [1.45, 0.98], [EAVE - 0.03, 0.947]]) { const [x, z] = plan(a0 + (a1 - a0) * i / n, s); pos.push(x, y, z); uv.push(i / n * 1.6, y); } for (let i = 0; i < n; i++) for (const j of [0, 1]) { const o = b + i * 3 + j; ix.push(o, o + 3, o + 1, o + 1, o + 3, o + 4); } };
  for (const s of [0, Math.PI]) { sheet(s + 0.62, s + Math.PI - 0.62, 20); sheet(s + 0.0001, s + 0.62, 8); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return g;
}
export const glassMaterial = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'varying vec2 vU; varying vec3 vW; void main() { vU = uv; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: `varying vec2 vU; varying vec3 vW; void main() { vec3 v = normalize(cameraPosition - vW); float d = vU.x + vU.y * .7 + v.x * .35, s = smoothstep(.02, .0, abs(fract(d * .8) - .3) - .1) + .7 * smoothstep(.015, .0, abs(fract(d * .8) - .5) - .025); gl_FragColor = vec4(mix(vec3(.74, .90, 1.), vec3(1.), s), .13 + .16 * s);
    #include <colorspace_fragment>
  }` });

// Hồ lớn ngoài ranh giới đi bộ: mặt nước, cổng đỏ giữa hồ, chùa trên đảo, thác ở bờ xa, lau sậy và rào gỗ ven bờ.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { uTime, rng, toon, seaMaterial, paint, softDot } from './anime.js';
import { Kit, buildingMaterial, roofMaterial } from './kit.js';
import { toriiGate, pagoda } from './scenic.js';
import { rowboat } from './boats.js';
import { boulder } from './shapes.js';
import { rawHeight } from './terrain.js';
import { roadGap } from './props.js';
import { LAKE, WATER } from './layout.js';

/** Đoạn rào gỗ và kè đá sát bờ: chỗ dừng chân tự nhiên trước mặt nước. */
const EDGE = [[[-107.2, -30], [-107.2, 26]], [[-100, -73.2], [38, -73.2]], [[54.5, -73.2], [68, -73.2]]];

export function buildLake(root, inst, { light, small }) {
  const r = rng(733), L = LAKE.level, X0 = -330, Z0 = -300, W = 660, D = 340, w = 264, h = 136, d = new Uint16Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) d[j * w + i] = THREE.DataUtils.toHalfFloat(rawHeight(X0 + (i + 0.5) * W / w, Z0 + (j + 0.5) * D / h));
  const t = new THREE.DataTexture(d, w, h, THREE.RedFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; const water = seaMaterial(t, [X0, Z0, W, D], L, true); water.uniforms.uH.value = t;
  const strip = (x0, x1, z0, z1) => new THREE.PlaneGeometry(x1 - x0, z1 - z0, 4, 4).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, L, (z0 + z1) / 2), plane = new THREE.Mesh(mergeGeometries([strip(-300, 300, -290, -74.4), strip(-300, -108.4, -74.4, 33), strip(180.4, 300, -74.4, 33)]), water); plane.renderOrder = 1; root.add(plane);

  const k = new Kit(), stones = [];
  { const G = LAKE.gate; k.at(G.x, L - 0.5, G.z, 0, q => { q.with(q.base.clone().identity().makeScale(2.1, 2.1, 2.1), s => toriiGate(s, 2)); for (const e of [-1, 1]) for (const z of [-1.5, 1.5]) { q.cyl(0.32, 0.26, 4, e * 4.2, -1, z, '#d8402f', 9); q.beam([e * 4.2, 2.2, -1.5], [e * 4.2, 2.2, 1.5], 0.2, '#d8402f'); } }); } // cổng lớn bốn chân phụ, đứng trong nước
  k.at(LAKE.shrine[0], rawHeight(...LAKE.shrine) + 1.6, LAKE.shrine[1], 90, q => pagoda(q));
  for (const [x, z, a] of [[-63, -84, 24], [-114.5, -12, 70], [4, -90, -30], [188, -40, 80]]) k.at(x, L - 0.12, z, a, q => rowboat(q, false));
  // kè đá và rào gỗ thấp: cọc đứng, hai thanh ngang hơi võng
  for (const [a, b] of EDGE) { const len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(len / 2.2); let was = null; for (let i = 0; i <= n; i++) { const x = a[0] + (b[0] - a[0]) * i / n, z = a[1] + (b[1] - a[1]) * i / n, y = rawHeight(x, z); if (Math.abs(x - WATER.river.center(z)) < 8) { was = null; continue; } k.cyl(0.075, 0.065, 1.15, x, y - 0.15, z, i % 2 ? '#a77f5a' : '#b58d66', 7); k.cyl(0.085, 0.03, 0.06, x, y + 1, z, '#8a6350', 7); if (was) for (const u of [0.86, 0.48]) k.beam([was[0], was[1] + u, was[2]], [x, y + u, z], 0.055, '#c39a70'); was = [x, y, z]; } }
  { const [[ax, az], [, bz]] = LAKE.jetty; for (let i = 0; i < 26; i++) k.box(1.9, 0.07, 0.36, ax, -0.25, az - i * 0.4, 'plank', i % 3 ? '#ffffff' : '#ead9c4'); for (let z = az; z >= bz; z -= 2.5) for (const s of [-1, 1]) k.cyl(0.09, 0.08, 4, ax + s * 0.95, -3.4, z, '#8a6350', 7); k.cyl(0.05, 0.05, 2.4, ax + 0.95, 0, bz - 0.1, '#6d5142', 6); k.box(0.3, 0.42, 0.3, ax + 0.95, 2.1, bz - 0.1, 'lantern'); }
  { const g = k.geometry(), m = new THREE.Mesh(g, [buildingMaterial(), roofMaterial()]); if (!g.userData.roof) m.material = buildingMaterial(); g.computeBoundingSphere(); root.add(m); }

  // ---- thác lớn: vách đá ba bậc, màn nước, bụi trắng ở chân
  const F = LAKE.fall, rockM = toon('#ffffff', { vertexColors: true }), put = (o, q) => { o.position.set(q.x, q.y, q.z); o.rotation.set(Math.sin(q.x * 3) * 0.2, q.z * 2.1 + q.x, 0); o.scale.set(q.s * (q.wide ?? 1), q.s * (q.tall ?? 1), q.s); };
  for (let i = 0; i < (light ? 46 : 74); i++) { const s = i % 2 ? 1 : -1, u = r(), up = r(); stones.push({ x: F.x + s * (F.w * 0.5 + 2 + u * 19), z: F.z - 2 - up * 9 + u * 3, y: L + up * F.h * (1 - u * 0.62), s: 3.2 + r() * 2.8, tall: 1.35 }); }
  for (let i = 0; i < 14; i++) stones.push({ x: F.x + (r() - 0.5) * F.w * 1.5, z: F.z - 6 - r() * 2, y: L + i / 13 * (F.h - 2), s: 4.6, wide: 1.2 });
  for (let i = 0; i < 12; i++) stones.push({ x: F.x + (r() - 0.5) * 22, z: F.z + 3 + r() * 5, y: L - 0.4, s: 0.9 + r() * 1.5 });
  inst(boulder(21, light || small ? 1 : 2), rockM, stones, put, { color: (q, i) => ['#d3dcd2', '#bccabf', '#e2e6da'][i % 3], recv: false });
  const flow = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime, uDim: { value: 1 }, uSky: { value: new THREE.Color('#d9f0ff') }, uSunCol: { value: new THREE.Color() }, uT: { value: 0 } }, vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float uTime, uDim; uniform vec3 uSky; varying vec2 vU; float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
      void main() { float a = n(vec2(vU.x * 14., vU.y * 5. + uTime * 1.1)), b = n(vec2(vU.x * 34., vU.y * 9. + uTime * 1.7)), k = a * .6 + b * .4; vec3 c = mix(vec3(.55, .82, .94), vec3(1.), smoothstep(.3, .62, k)); float e = smoothstep(0., .14, vU.x + (b - .5) * .16) * smoothstep(1., .86, vU.x + (a - .5) * .16);
        gl_FragColor = vec4(mix(c, c * uSky, .25) * mix(.3, 1., uDim), e * .96);
        #include <colorspace_fragment>
      }` });
  const sheet = new THREE.PlaneGeometry(F.w, F.h, 1, 10), p = sheet.attributes.position; for (let i = 0; i < p.count; i++) { const v = p.getY(i) / F.h + 0.5; p.setXYZ(i, F.x + p.getX(i) * (1.12 - 0.3 * v), L + v * F.h, F.z + 0.8 - 3.2 * v ** 3); } const fall = new THREE.Mesh(sheet, flow); fall.renderOrder = 2; root.add(fall);
  const mist = new THREE.SpriteMaterial({ map: softDot(), color: '#ffffff', transparent: true, opacity: 0.55, depthWrite: false, fog: false }); for (const [x, y, s] of [[-3, 1.5, 11], [3, 1.2, 12], [0, 3.4, 9]]) { const o = new THREE.Sprite(mist); o.position.set(F.x + x, L + y, F.z + 3); o.scale.set(s, s * 0.6, 1); o.renderOrder = 3; root.add(o); }

  // ---- lau sậy và súng ven bờ, đá cuội mép nước
  const reed = [], peb = [], lily = []; for (let i = 0; i < 5000 && reed.length < (light ? 260 : 620); i++) { const side = r(), x = side < 0.35 ? -108.5 - r() * 9 : side < 0.45 ? 180.5 + r() * 9 : -104 + r() * 280, z = side < 0.45 ? -74 + r() * 100 : -74.5 - r() * 9, y = rawHeight(x, z) - L; if (Math.sin(x * 0.21) + Math.sin(z * 0.17 + 1) < 0.15 || Math.abs(x + 20) < 2.4) continue; if (y > -0.75 && y < 0.35) reed.push({ x, y: y + L, z, s: 0.8 + r() * 0.6 }); else if (y < -1 && lily.length < 240) lily.push({ x, z, s: 0.25 + r() * 0.35 }); if (Math.abs(y) < 0.3 && peb.length < 90) peb.push({ x, y: y + L, z, s: 0.25 + r() * 0.55 }); }
  const map = paint(128, 256, (g, a, b) => { const q = rng(19); for (let i = 0; i < 17; i++) { const x = 20 + q() * 88, l = 130 + q() * 118, e = (x - 64) * 0.5 + (q() - 0.5) * 24, v = Math.floor(q() * 50); g.strokeStyle = `rgb(${110 + v},${150 + v},${66 + v * 0.4})`; g.lineWidth = 4.5; g.beginPath(); g.moveTo(64 + (x - 64) * 0.5, b); g.quadraticCurveTo(x, b - l * 0.6, x + e * 0.4, b - l); g.stroke(); if (i % 4 === 0) { g.strokeStyle = '#8a5a3a'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(x + e * 0.32, b - l * 0.9); g.lineTo(x + e * 0.4, b - l); g.stroke(); } } });
  const card = mergeGeometries([0, 1.57].map(a => { const g = new THREE.PlaneGeometry(1.1, 1.9).translate(0, 0.85, 0), n = g.attributes.normal; for (let i = 0; i < 4; i++) n.setXYZ(i, 0, 1, 0); return g.rotateY(a); }));
  inst(card, toon('#ffffff', { map, alphaTest: 0.4, side: THREE.DoubleSide, emissive: '#4a5a20', emissiveIntensity: 0.25 }), reed, (o, q) => { o.position.set(q.x, q.y - 0.1, q.z); o.rotation.y = q.x * 5; o.scale.setScalar(q.s); }, { recv: false });
  inst(new THREE.CircleGeometry(1, 9, 0.3, 5.7).rotateX(-Math.PI / 2), toon('#ffffff', {}), lily, (o, q) => { o.position.set(q.x, L + 0.035, q.z); o.rotation.y = q.x * 3; o.scale.setScalar(q.s); }, { recv: false, color: (q, i) => ['#6fbf5e', '#86cf68', '#5bab58'][i % 3] });
  inst(new THREE.IcosahedronGeometry(0.16, 1).scale(1, 0.75, 1), toon('#ffffff', {}), lily.filter((q, i) => i % 5 === 0), (o, q) => { o.position.set(q.x, L + 0.14, q.z); }, { recv: false, color: (q, i) => (i % 2 ? '#ffd0e4' : '#ffffff') });
  inst(boulder(9, 1), rockM, peb, put, { recv: false, color: (q, i) => ['#e4ece0', '#cfdad0'][i % 2] });
  return { waters: [water, flow], setTime(k2) { water.uniforms.uSun.value.set(...k2.dir).normalize(); mist.opacity = k2.night ? 0.18 : 0.5; } };
}

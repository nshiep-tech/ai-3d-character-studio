// Núi Phú Sĩ phía bên kia vịnh: nón lõm, miệng núi phẳng, tuyết chảy theo khe, dải mây ngang sườn, chân núi tan vào sương.
import * as THREE from 'three';

export const FUJI = { x: -120, z: 770, r: 470, h: 186, base: -8 };
const VERT = `uniform float uSq; varying vec3 vP, vN; varying float vH; void main() { vP = position; vH = uv.y; vN = normal; vec3 p = position; p.z *= uSq; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`;
const FRAG = `uniform vec3 uSun, uTint, uLow, uMid, uCloud; uniform float uDim, uNight, uTime; varying vec3 vP, vN; varying float vH;
float h1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + 1.), f.x), f.y); }
void main() {
  float a = atan(vP.x, -vP.z), r = length(vP.xz), g = n(vec2(a * 15., r * .012)) * .6 + n(vec2(a * 41., r * .02 + 7.)) * .4, fine = n(vec2(a * 95., r * .05));
  vec3 N = normalize(vN + vec3(cos(a), 0., sin(a)) * (g - .5) * 1.1); vec3 L = normalize(vec3(uSun.x, .42, -.75));
  float lit = smoothstep(.30, .62, dot(N, L)), snow = smoothstep(-.012, .012, vH - (.50 + (g - .5) * .52 + (fine - .5) * .1));
  vec3 rock = mix(vec3(.17, .27, .52), vec3(.34, .50, .76), lit * .8 + .2 * fine), ice = mix(vec3(.60, .72, .93), vec3(1., .995, .985), lit);
  vec3 c = mix(rock, ice, snow) * mix(vec3(1.), uTint, .75) * uDim;
  c = mix(c, mix(uLow, uMid, .25), (1. - smoothstep(.02, .62, vH)) * mix(.72, .5, uNight));
  float band = n(vec2(vP.x * .013 + uTime * .006, vH * 9.)) * .65 + n(vec2(vP.x * .034 - uTime * .004, vH * 24.)) * .35, belt = smoothstep(.50, .60, band) * smoothstep(.13, .20, vH) * smoothstep(.40, .28, vH);
  c = mix(c, uCloud, belt * mix(.85, .4, uNight));
  float veil = smoothstep(.84, 1.02, vH + (band - .5) * .22); c = mix(c, mix(uCloud, uMid, .3), veil * .5); // sương vắt ngang miệng núi
  gl_FragColor = vec4(c, smoothstep(.0, .13, vH) * (1. - .62 * veil));
  #include <colorspace_fragment>
}`;

export function buildFuji(root, uTime) {
  const { r: R, h: H } = FUJI, NA = 120, NR = 34, K = 2.05, top = 0.062, pos = [], uv = [], idx = [];
  const prof = x => (Math.exp(-K * x) - Math.exp(-K)) / (Math.exp(-K * top) - Math.exp(-K));
  for (let j = 0; j <= NR; j++) { const x = j < 3 ? top * (0.4 + 0.3 * j) : top + (1 - top) * ((j - 2) / (NR - 2)) ** 1.35; for (let i = 0; i <= NA; i++) {
    const a = i / NA * Math.PI * 2, rim = 0.02 * Math.sin(a * 3 + 1) + 0.012 * Math.sin(a * 7), rid = 1 + 0.05 * Math.sin(a * 11 + x * 5) * Math.min(1, x * 3) + 0.025 * Math.sin(a * 23), y = j < 2 ? 0.95 + 0.02 * j + rim * 0.5 : Math.max(0, prof(x) + rim * Math.max(0, 1 - (x - top) * 6)); pos.push(Math.sin(a) * x * R * rid, y * H, Math.cos(a) * x * R * rid); uv.push(i / NA, y); } }
  for (let j = 0; j < NR; j++) for (let i = 0; i < NA; i++) { const k = j * (NA + 1) + i; idx.push(k, k + NA + 1, k + 1, k + 1, k + NA + 1, k + NA + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const C = c => ({ value: new THREE.Color(c) }), U = { uSq: { value: 0.34 }, uSun: { value: new THREE.Vector3(0.5, 0.6, 0.5) }, uTint: C('#fff'), uLow: C('#c3ecff'), uMid: C('#3f9cf2'), uCloud: C('#fff'), uDim: { value: 1 }, uNight: { value: 0 }, uTime };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, fog: false }));
  m.name = 'fuji'; m.position.set(FUJI.x, FUJI.base, FUJI.z); m.renderOrder = -1; root.add(m);
  return t => { U.uSun.value.set(...t.dir); U.uTint.value.set(t.sun); U.uLow.value.set(t.low); U.uMid.value.set(t.mid); U.uCloud.value.set(t.cloud); U.uDim.value = t.moon ? 0.34 : t.night ? 0.62 : 1; U.uNight.value = t.moon ? 1 : t.night ? 0.6 : 0; };
}

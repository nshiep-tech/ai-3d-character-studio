// Bầu trời, mây, nắng, sương xa và năm thời điểm trong ngày.
import * as THREE from 'three';
import { SMALL, LITE } from './quality.js';

export const TIMES = {
  dawn: { name: 'Bình minh', top: '#4a72cf', mid: '#a9b4f0', low: '#ffd4bd', cloud: '#fff0e6', shade: '#a893cf', sun: '#ffc9a0', sunI: 2.0, dir: [0.55, 0.17, 0.8], sky: '#cdd4ff', ground: '#b9a08f', hemi: 1.45, fog: '#e8cfd8', exp: 1.0, glow: 0.35, star: 0.12 },
  day: { name: 'Ban ngày', top: '#0f55c8', mid: '#3f9cf2', low: '#c3ecff', cloud: '#ffffff', shade: '#9dbcee', sun: '#fff7e6', sunI: 2.45, dir: [0.45, 0.6, 0.55], sky: '#cfe2ff', ground: '#9cb878', hemi: 1.55, fog: '#c3e2fb', exp: 1.0, glow: 0, star: 0 },
  sunset: { name: 'Hoàng hôn', top: '#2f3f96', mid: '#c66a9e', low: '#ffa255', cloud: '#ffc58a', shade: '#7c4f93', sun: '#ffa868', sunI: 2.3, dir: [-0.5, 0.15, 0.85], sky: '#ffc4b4', ground: '#8a6f8c', hemi: 1.45, fog: '#e59f8e', exp: 1.02, glow: 0.7, star: 0.15 },
  dusk: { name: 'Chạng vạng', top: '#0b1650', mid: '#3b3f9a', low: '#e47f9c', cloud: '#b287c0', shade: '#3c3a78', sun: '#a9b6ff', sunI: 0.9, dir: [0.35, 0.45, 0.7], sky: '#8f9ce8', ground: '#4d4a66', hemi: 1.35, fog: '#63609a', exp: 1.05, glow: 1, star: 1, night: true },
  night: { name: 'Ban đêm', top: '#050b2e', mid: '#142460', low: '#3a5a9c', cloud: '#5d74b4', shade: '#1a2558', sun: '#c4d6ff', sunI: 0.85, dir: [0.16, 0.36, 0.9], sky: '#7f95e0', ground: '#3a4066', hemi: 1.15, fog: '#2c4380', exp: 1.05, glow: 1.1, star: 1.5, night: true, moon: 1 },
};

// Trời kiểu phim hoạt hình: mây tích cao viền gọn ở chân trời, mây mỏng trên cao, sao và dải ngân hà lúc tối.
const FRAG = `uniform vec3 uTop, uMid, uLow, uCloud, uShade, uSunCol, uSun; uniform float uTime, uStar, uMoon; varying vec3 vDir;
float h31(vec3 p) { p = fract(p * .3183099 + vec3(.1, .2, .3)); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z); }
float fbm(vec3 p) { float v = 0., a = .5; for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.07 + 5.3; a *= .5; } return v; }
// Bốn khối mây tháp: góc phương vị, bề rộng, độ cao đỉnh. Hai khối phía nam đứng trên biển.
float lobe(vec2 a, float at, float w, float top) { float k = abs(atan(sin(a.x - at), cos(a.x - at))) / w; return exp(-k * k) * smoothstep(top, top * .55, a.y + .1 * k); }
float cumulus(vec3 d) { vec3 p = d * vec3(3.1, 5.2, 3.1) + vec3(uTime * .004, 0., 0.); float big = noise(d * 2.3 + 4.); vec2 a = vec2(atan(d.x, d.z), d.y);
  float tower = max(max(lobe(a, -.95, .3, .5), lobe(a, .78, .28, .4)), max(lobe(a, 2.75, .5, .4), max(lobe(a, -1.75, .4, .42), lobe(a, 1.7, .3, .3)))); float puff = 1. - abs(noise(d * 11. + 2.) * 2. - 1.);
  return fbm(p) + (big - .5) * .55 - smoothstep(.02, .5, d.y) * .42 - exp(-pow((a.x + .16) / .34, 2.)) * .2 + tower * (.3 + .13 * puff); }
void main() {
  vec3 d = normalize(vDir); float y = max(d.y, 0.); vec3 sun = normalize(uSun);
  vec3 c = mix(uLow, uMid, smoothstep(0., .2, y)); c = mix(c, uTop, smoothstep(.16, .7, y));
  float s = max(dot(d, sun), 0.); c += uSunCol * (pow(s, 1400.) * 2. * (1. - uMoon) + pow(s, 90.) * .35 + pow(s, 8.) * .16);
  float disc = smoothstep(.99915, .99925, s) * uMoon; if (disc > 0.) c = mix(c, vec3(1., .985, .9) * (.93 - .16 * smoothstep(.45, .6, noise(d * 70. + 3.))), disc);
  if (uStar > 0.) { vec3 g = floor(d * 330.), o = fract(d * 330.) - .5; float st = step(.9975, h31(g)) * smoothstep(.5, .1, length(o)) * (.7 + .5 * sin(uTime * 2. + h31(g + 7.) * 40.));
    float band = smoothstep(.35, 0., abs(dot(d, normalize(vec3(.5, .35, -.8))))) * fbm(d * 7.);
    c += (st * vec3(1.) + band * vec3(.28, .3, .55)) * uStar * smoothstep(.02, .25, d.y); }
  if (d.y > .02) { float w = fbm(d / (d.y + .25) * vec3(1.2, 0., 3.6) + vec3(uTime * .004, 3., 0.)); c = mix(c, uCloud, smoothstep(.56, .82, w) * smoothstep(.2, .5, d.y) * .45); }
  float n = cumulus(d), k = smoothstep(.56, .585, n) * smoothstep(-.005, .025, d.y);
  if (k > 0.) { float up = cumulus(normalize(d + vec3(0., .045, 0.) + sun * .03));
    float lit = 1. - smoothstep(-.02, .07, up - n + .01);
    vec3 col = mix(uShade, uCloud, lit * .85 + .15 * smoothstep(.56, .7, n));
    col = mix(col, uLow, smoothstep(.1, 0., d.y) * .6) + uSunCol * pow(s, 5.) * .25;
    c = mix(c, col, k); }
  gl_FragColor = vec4(sqrt(min(c, 1.)), 1.); // lưu dạng căn bậc hai để vùng tối không bị vằn
}`;
const VERT = 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';

export class Sky {
  constructor(scene, renderer) {
    this.scene = scene; this.renderer = renderer;
    const U = this.U = { uTime: { value: 0 }, uStar: { value: 0 }, uMoon: { value: 0 }, uSun: { value: new THREE.Vector3() } }; for (const k of ['uTop', 'uMid', 'uLow', 'uCloud', 'uShade', 'uSunCol']) U[k] = { value: new THREE.Color() };
    // Mây tính nặng nên chỉ vẽ một lần vào sáu mặt hộp trời khi đổi thời điểm; mỗi khung hình chỉ tra ảnh.
    this.box = new THREE.WebGLCubeRenderTarget(LITE ? 512 : SMALL ? 896 : 1536, { depthBuffer: false }); this.cam = new THREE.CubeCamera(1, 2000, this.box);
    this.painter = new THREE.Scene(); this.painter.add(new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false, vertexShader: VERT, fragmentShader: FRAG })));
    const show = tail => new THREE.ShaderMaterial({ uniforms: { uBox: { value: this.box.texture } }, side: THREE.BackSide, depthWrite: false, fog: false, vertexShader: VERT, fragmentShader: `uniform samplerCube uBox; varying vec3 vDir; void main() { vec3 c = textureCube(uBox, vec3(-vDir.x, vDir.yz)).rgb; gl_FragColor = vec4(c * c, 1.);\n${tail} }` });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), show('#include <colorspace_fragment>')); this.dome.renderOrder = 0.5; this.dome.frustumCulled = false; scene.add(this.dome); // vẽ sau vật đặc để khỏi tô chỗ bị che
    const sun = this.sun = new THREE.DirectionalLight(); sun.castShadow = true; sun.shadow.mapSize.setScalar(SMALL ? 1024 : 2048); Object.assign(sun.shadow.camera, { left: -42, right: 42, top: 42, bottom: -42, near: 1, far: 220 }); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.04;
    this.hemi = new THREE.HemisphereLight(); scene.add(sun, sun.target, this.hemi); scene.fog = new THREE.Fog('#ffffff', 140, 900);
    this.pm = new THREE.PMREMGenerator(renderer); this.env = new THREE.Scene(); this.env.add(this.dome.clone());
  }
  set(name) {
    const t = TIMES[name], U = this.U; this.name = name; this.t = t;
    for (const [k, v] of [['uTop', t.top], ['uMid', t.mid], ['uLow', t.low], ['uCloud', t.cloud], ['uShade', t.shade], ['uSunCol', t.sun]]) U[k].value.set(v);
    U.uStar.value = t.star; U.uMoon.value = t.moon ?? 0;
    U.uSun.value.set(...t.dir).normalize(); this.sun.color.set(t.sun); this.sun.intensity = t.sunI; this.hemi.color.set(t.sky); this.hemi.groundColor.set(t.ground); this.base = t.hemi;
    this.scene.fog.color.set(t.fog); this.renderer.toneMappingExposure = t.exp;
    this.cam.update(this.renderer, this.painter); this.rt?.dispose(); this.rt = this.pm.fromScene(this.env, 0.02, 1, 2000); this.scene.environment = this.rt.texture;
  }
  /** indoor 0..1: trong nhà thì tăng ánh sáng tán xạ vì mái che mất nắng. */
  update(dt, camera, focus, indoor) {
    this.dome.position.copy(camera.position);
    this.sun.target.position.set(Math.round(focus.x), focus.y, Math.round(focus.z)); this.sun.position.copy(this.U.uSun.value).multiplyScalar(100).add(this.sun.target.position);
    this.hemi.intensity = this.base * (1 + indoor * 0.7); this.scene.environmentIntensity = 0.45 + indoor * 0.35;
  }
}

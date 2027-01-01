// Bầu trời, mây, nắng, sương xa và tám thời điểm trong ngày.
import * as THREE from 'three';
import { SMALL, LITE } from './quality.js';
import { uSunDir, uSunK } from './anime.js';
import { WET } from './wet.js';
import { cloudSheet, Clouds, CLOUD_EL } from './clouds.js';

// tone là màu nấc giữa của mây; shade là chỗ khuất
export const TIMES = {
  dawn: { name: 'Bình minh', top: '#2f62cf', mid: '#8fb0f4', low: '#ffd0bf', cloud: '#fff3e4', tone: '#ffc3bd', shade: '#8f94d8', sun: '#ffcfa6', sunI: 2.5, dir: [0.55, 0.2, 0.8], sky: '#b9c6ff', ground: '#a89aa6', hemi: 1.2, fog: '#dccfe6', exp: 1.0, glow: 0.35, star: 0.08 },
  morning: { name: 'Buổi sáng', top: '#1f56c8', mid: '#5aa2f2', low: '#e6f3f4', cloud: '#fffaf0', tone: '#d5e2fb', shade: '#86a8ea', sun: '#ffeabf', sunI: 2.9, dir: [0.68, 0.38, 0.5], sky: '#b4ceff', ground: '#93a892', hemi: 1.24, fog: '#c3dcf2', exp: 1.0, glow: 0.04, star: 0 },
  day: { name: 'Ban ngày', top: '#0636b4', mid: '#1a74ea', low: '#a5defc', cloud: '#ffffff', tone: '#b4dbff', shade: '#5a9cee', sun: '#fff3d6', sunI: 3.15, dir: [0.5, 0.62, 0.42], sky: '#a9cbff', ground: '#86a58c', hemi: 1.22, fog: '#a3d3f6', exp: 1.0, glow: 0, star: 0 },
  afternoon: { name: 'Xế chiều', top: '#1140b0', mid: '#4a8ae0', low: '#ffe3b4', cloud: '#fff4da', tone: '#f6cfae', shade: '#7f9ddc', sun: '#ffdc9c', sunI: 3.05, dir: [-0.6, 0.4, 0.55], sky: '#b8c4f2', ground: '#9a9a80', hemi: 1.2, fog: '#d3d3dc', exp: 1.0, glow: 0.08, star: 0 },
  sunset: { name: 'Hoàng hôn', top: '#0c2b9c', mid: '#4a6cd8', low: '#ffa08c', cloud: '#ffe09a', tone: '#ff9a86', shade: '#5c63bd', sun: '#ffb068', sunI: 2.9, dir: [-0.62, 0.2, 0.74], sky: '#c3b4ee', ground: '#86749c', hemi: 1.2, fog: '#d79fb0', exp: 1.02, glow: 0.7, star: 0.1 },
  dusk: { name: 'Chạng vạng', top: '#0a1660', mid: '#3a46a8', low: '#f08aa0', cloud: '#e6a0c4', tone: '#9a78bc', shade: '#3a3f8c', sun: '#a9b6ff', sunI: 0.9, dir: [0.35, 0.45, 0.7], sky: '#8f9ce8', ground: '#4d4a66', hemi: 1.35, fog: '#63609a', exp: 1.05, glow: 1, star: 1, night: true },
  night: { name: 'Ban đêm', top: '#050b34', mid: '#12266c', low: '#3560a8', cloud: '#8ba4e2', tone: '#4663ac', shade: '#1c2c6c', sun: '#c4d6ff', sunI: 0.85, dir: [0.16, 0.36, 0.9], sky: '#7f95e0', ground: '#3a4066', hemi: 1.15, fog: '#2c4380', exp: 1.05, glow: 1.1, star: 1.5, night: true, moon: 1 },
  late: { name: 'Khuya', top: '#02051c', mid: '#0a1644', low: '#1f3a70', cloud: '#6078b4', tone: '#2f4684', shade: '#111d4c', sun: '#a9c0f4', sunI: 0.6, dir: [-0.42, 0.5, 0.75], sky: '#6478c2', ground: '#2a2f50', hemi: 1.0, fog: '#1a2b58', exp: 1.02, glow: 1.15, star: 2, night: true, moon: 1 },
};
const lum = c => c.r * 0.3 + c.g * 0.59 + c.b * 0.11, GREY = new THREE.Color('#8d9db2');
/** Trời mưa của một thời điểm: cùng độ sáng tối nhưng ngả xám, nắng yếu, sương gần, đèn phố bật. */
export function weathered(t, wx) {
  if (wx !== 'rain') return t; const g = (hex, k = 0.86, dim = 0.7) => { const c = new THREE.Color(hex), l = lum(c); return '#' + c.lerp(GREY.clone().multiplyScalar(l / lum(GREY)), k).multiplyScalar(dim).getHexString(); };
  return { ...t, rain: 1, top: g(t.mid, 0.85, 0.62), mid: g(t.mid, 0.85, 0.85), low: g(t.low, 0.82, 0.62), cloud: g(t.tone, 0.8, 0.8), tone: g(t.tone, 0.85, 0.55), shade: g(t.shade, 0.85, 0.6), fog: g(t.low, 0.84, 0.55), sun: g(t.sun, 0.7, 1), sunI: t.sunI * 0.22, sky: g(t.sky, 0.6, 0.95), ground: g(t.ground, 0.5, 0.85), star: 0, glow: Math.max(t.glow, 0.55) };
}

// Trời kiểu phim hoạt hình: mây tích cao viền gọn ở chân trời, mây mỏng trên cao, sao và dải ngân hà lúc tối.
const FRAG = `uniform vec3 uTop, uMid, uLow, uCloud, uTone, uShade, uSunCol, uSun; uniform float uTime, uStar, uMoon, uOver; uniform sampler2D uSheet; varying vec3 vDir;
float h31(vec3 p) { p = fract(p * .3183099 + vec3(.1, .2, .3)); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z); }
float fbm(vec3 p) { float v = 0., a = .5; for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.07 + 5.3; a *= .5; } return v; }
void main() {
  vec3 d = normalize(vDir); float y = max(d.y, 0.); vec3 sun = normalize(uSun);
  vec3 c = mix(uLow, uMid, smoothstep(-.01, .24, y)); c = mix(c, uTop, smoothstep(.14, .62, y));
  float s = max(dot(d, sun), 0.); c += uSunCol * (pow(s, 1400.) * 2. * (1. - uMoon) + pow(s, 90.) * .35 + pow(s, 8.) * mix(.16, .05, uMoon));
  float disc = smoothstep(.99915, .99925, s) * uMoon; if (disc > 0.) c = mix(c, vec3(1., .985, .9) * (.93 - .16 * smoothstep(.45, .6, noise(d * 70. + 3.))), disc);
  if (uStar > 0.) { vec3 g = floor(d * 330.), o = fract(d * 330.) - .5; float st = step(.9975, h31(g)) * smoothstep(.5, .1, length(o)) * (.7 + .5 * sin(uTime * 2. + h31(g + 7.) * 40.));
    float band = smoothstep(.35, 0., abs(dot(d, normalize(vec3(.5, .35, -.8))))) * fbm(d * 7.);
    c += (st * vec3(1.) + band * vec3(.28, .3, .55)) * uStar * smoothstep(.02, .25, d.y); }
  // mây tơ: vệt cọ mảnh, đứt đoạn, mép gọn
  if (d.y > .02) { vec3 q = d / (d.y + .22); float w = fbm(vec3(q.x * 1.1 + q.z * .5, 3., q.z * 5.2 - q.x * 1.2)), m = fbm(vec3(q.x * .8, 9., q.z * .9)); c = mix(c, uCloud, smoothstep(.56, .74, w) * smoothstep(.48, .66, m) * smoothstep(.05, .2, d.y) * .55); }
  vec4 t = texture2D(uSheet, vec2(atan(d.x, d.z) / 6.283185 + .5, asin(clamp(d.y, -1., 1.)) / ${CLOUD_EL.toFixed(3)})); if (d.y < 0. || asin(clamp(d.y, 0., 1.)) > ${CLOUD_EL.toFixed(3)}) t.a = 0.;
  if (t.a > 0.) { vec3 e = normalize(vec3(d.z, 0., -d.x)), u = cross(d, e); vec2 n = (t.rg - .5) * 2.; // e: sang phải của tấm mây, u: hướng lên
    vec3 L = normalize(vec3(dot(sun, e), max(dot(sun, u), 0.) * .7 + .5, .3)); float z = sqrt(max(0., 1. - dot(n, n))), lit = dot(vec3(n, z * .7), L) * .62 + t.b * .66 - .16;
    lit += (noise(d * 90.) - .5) * .05; vec3 col = mix(uShade, uTone, smoothstep(.30, .46, lit)); col = mix(col, uCloud, smoothstep(.50, .62, lit));
    col = mix(col, mix(uLow, uTone, .35), smoothstep(.13, .0, d.y) * .75); col += uSunCol * pow(s, 6.) * mix(.2, .07, uMoon); c = mix(c, col, t.a); }
  if (uOver > 0.) { vec3 q = d / (d.y + .35); float w = smoothstep(.3, .72, fbm(vec3(q.x * 1.5, 4., q.z * 1.5)) * .75 + fbm(vec3(q.x * 4., 8., q.z * 4.)) * .25); c = mix(c, mix(mix(uTop, uMid, w), uLow, smoothstep(.32, .0, y)), uOver * smoothstep(-.02, .12, d.y)); } // trời mưa: mây xám phủ kín
  gl_FragColor = vec4(sqrt(min(c, 1.)), 1.); // lưu dạng căn bậc hai để vùng tối không bị vằn
}`;
const VERT = 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';

const AX = new THREE.Vector3(), AY = new THREE.Vector3();
export class Sky {
  constructor(scene, renderer) {
    this.scene = scene; this.renderer = renderer;
    const U = this.U = { uTime: { value: 0 }, uStar: { value: 0 }, uMoon: { value: 0 }, uOver: { value: 0 }, uSun: { value: new THREE.Vector3() } }; for (const k of ['uTop', 'uMid', 'uLow', 'uCloud', 'uTone', 'uShade', 'uSunCol']) U[k] = { value: new THREE.Color() };
    // Mây tính nặng nên chỉ vẽ một lần vào sáu mặt hộp trời khi đổi thời điểm; mỗi khung hình chỉ tra ảnh.
    this.box = new THREE.WebGLCubeRenderTarget(LITE ? 512 : SMALL ? 768 : 1024, { depthBuffer: false }); WET.uSkyBox.value = this.box.texture; this.cam = new THREE.CubeCamera(1, 2000, this.box);
    this.painter = new THREE.Scene(); this.painter.add(new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false, vertexShader: VERT, fragmentShader: FRAG })));
    const S = cloudSheet(LITE ? 1536 : SMALL ? 2048 : 3072); this.sheet = new THREE.DataTexture(S.data, S.w, S.h); Object.assign(this.sheet, { wrapS: THREE.RepeatWrapping, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, needsUpdate: true }); U.uSheet = { value: this.sheet };
    const show = tail => new THREE.ShaderMaterial({ uniforms: { uBox: { value: this.box.texture }, uTop: U.uTop, uMid: U.uMid, uLow: U.uLow, uSunCol: U.uSunCol, uSun: U.uSun }, side: THREE.BackSide, depthWrite: false, fog: false, vertexShader: VERT, fragmentShader: `uniform samplerCube uBox; uniform vec3 uTop, uMid, uLow, uSunCol, uSun; varying vec3 vDir; void main() { vec3 c = textureCube(uBox, vec3(-vDir.x, vDir.yz)).rgb; c *= c;
      if (!(c.r + c.g + c.b > .0012)) { vec3 d = normalize(vDir); float y = max(d.y, 0.), s = max(dot(d, normalize(uSun)), 0.); c = mix(mix(uLow, uMid, smoothstep(-.01, .24, y)), uTop, smoothstep(.14, .62, y)) + uSunCol * (pow(s, 900.) * 1.5 + pow(s, 8.) * .1); } // hộp trời trống thì tô thẳng, không bao giờ để đen
      gl_FragColor = vec4(min(c, 1.), 1.);\n${tail} }` });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), show('#include <colorspace_fragment>')); this.dome.renderOrder = 0.5; this.dome.frustumCulled = false; scene.add(this.dome); // vẽ sau vật đặc để khỏi tô chỗ bị che
    this.clouds = new Clouds(U, LITE ? 19 : 24, LITE ? 1024 : SMALL ? 1536 : 2048); scene.add(this.clouds.mesh); this.wait = 0;
    const sun = this.sun = new THREE.DirectionalLight(); sun.castShadow = true; const reach = LITE ? 20 : SMALL ? 27 : 34, side = LITE ? 1024 : SMALL ? 2048 : 3072; sun.shadow.intensity = 0.84; this.texel = 2 * reach / side; sun.shadow.mapSize.setScalar(side); sun.shadow.radius = 2; Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 220 }); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.04;
    this.hemi = new THREE.HemisphereLight(); scene.add(sun, sun.target, this.hemi); scene.fog = new THREE.Fog('#ffffff', 140, 900);
    this.pm = new THREE.PMREMGenerator(renderer); this.env = new THREE.Scene(); this.env.add(this.dome.clone());
  }
  set(name, wx = 'clear') {
    const t = weathered(TIMES[name], wx), U = this.U; this.name = name; this.t = t;
    for (const [k, v] of [['uTop', t.top], ['uMid', t.mid], ['uLow', t.low], ['uCloud', t.cloud], ['uTone', t.tone], ['uShade', t.shade], ['uSunCol', t.sun]]) U[k].value.set(v);
    U.uStar.value = t.star; U.uMoon.value = t.rain ? 0 : t.moon ?? 0; U.uOver.value = t.rain ? 0.94 : 0; Object.assign(this.scene.fog, t.rain ? { near: 25, far: 420 } : { near: 140, far: 900 });
    U.uSun.value.set(...t.dir).normalize(); uSunDir.value.copy(U.uSun.value); uSunK.value = t.night || t.rain ? 0 : t.dir[1] < 0.3 ? 0.55 : 1; this.sun.color.set(t.sun); this.sun.intensity = t.sunI; this.hemi.color.set(t.sky); this.hemi.groundColor.set(t.ground); this.base = t.hemi;
    this.scene.fog.color.set(t.fog); this.renderer.toneMappingExposure = t.exp;
    this.paint(); if (this.dark()) this.paint();
  }
  paint() {
    this.sheet.needsUpdate = true; this.cam.update(this.renderer, this.painter); this.sheet.dispose(); // tấm mây chỉ nằm trên card trong lúc tô hộp trời
    this.rt?.dispose(); this.rt = this.pm.fromScene(this.env, 0.02, 1, 2000); this.scene.environment = this.rt.texture;
  }
  /** Hộp trời chỉ tô một lần, mà điện thoại có thể thu lại bộ nhớ của nó lúc nào không hay: soi một điểm ảnh mỗi mặt. */
  dark(face) { const px = this.px ??= new Uint8Array(4), m = this.box.width >> 1; try { for (const f of face === undefined ? [0, 1, 2, 4, 5] : [face]) { px.fill(0); this.renderer.readRenderTargetPixels(this.box, m, m, 1, 1, px, f); if (px[0] + px[1] + px[2] < 5) return true; } } catch { return false; } return false; }
  /** Kiểm lại toàn bộ; mất thì tô lại hộp trời và nạp lại mây. Trả về true nếu vừa phải sửa. */
  check(face) { if (!this.dark(face)) return false; this.mended = (this.mended ?? 0) + 1; if (this.mended > 4) return false; this.paint(); this.clouds.refill(); return true; }
  /** indoor 0..1: trong nhà thì tăng ánh sáng tán xạ vì mái che mất nắng. */
  update(dt, camera, focus, indoor) {
    this.dome.position.copy(camera.position); this.clouds.mesh.position.copy(camera.position); if (Number.isFinite(dt)) this.U.uTime.value = (this.U.uTime.value + dt) % 7200; if ((this.look = (this.look ?? 5) - dt) <= 0) { this.look = 7; this.check([2, 4, 0, 5, 1][this.turn = ((this.turn ?? 0) + 1) % 5]); } if ((this.wait -= dt) <= 0) { this.wait = 0.05; this.clouds.update(Date.now() / 1000 + (this.skip ?? 0)); }
    { // dời vùng bóng đúng từng điểm ảnh của bản đồ bóng để mép bóng không nhảy khi đi; đẩy tâm về phía trước mặt cho bóng ở chỗ đang nhìn nét hơn
      const S = this.U.uSun.value, T = this.sun.target.position, X = AX.set(S.z, 0, -S.x).normalize(), Y = AY.crossVectors(S, X), q = this.texel; camera.getWorldDirection(T); T.set(focus.x + T.x * 9, focus.y, focus.z + T.z * 9); const a = T.dot(X), b = T.dot(Y), c = T.dot(S);
      T.set(0, 0, 0).addScaledVector(X, Math.round(a / q) * q).addScaledVector(Y, Math.round(b / q) * q).addScaledVector(S, c); this.sun.position.copy(S).multiplyScalar(100).add(T); }
    this.hemi.intensity = this.base * (1 + indoor * 0.7); this.scene.environmentIntensity = 0.45 + indoor * 0.35;
  }
}

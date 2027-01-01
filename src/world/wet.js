// Mưa và mặt đường ướt: hạt mưa, vũng nước trên đường, tấm gương soi cảnh thật quanh nhân vật.
import * as THREE from 'three';
import { uTime } from './anime.js';

/** Thời tiết: [mã, tên]. `after`: mưa đã tạnh, nước còn đọng trên đường. */
export const WEATHER = [['clear', 'Khô ráo'], ['rain', 'Đang mưa'], ['after', 'Sau cơn mưa']];
export const isWeather = k => WEATHER.some(w => w[0] === k);
/** Dùng chung cho mọi mặt đường: độ ướt, độ mưa, ảnh gương, [cao độ mặt gương, gương đang bật], hộp trời. */
export const WET = { uWet: { value: 0 }, uRain: { value: 0 }, uMirror: { value: null }, uMirrorM: { value: new THREE.Matrix4() }, uMirrorY: { value: new THREE.Vector2() }, uSkyBox: { value: null } };

const HEAD = `uniform float uWet, uRain; uniform sampler2D uMirror; uniform mat4 uMirrorM; uniform vec2 uMirrorY; uniform samplerCube uSkyBox;
float wh(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float wn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(wh(i), wh(i + vec2(1, 0)), f.x), mix(wh(i + vec2(0, 1)), wh(i + 1.), f.x), f.y); }
vec2 rings(vec2 p) { vec2 g = vec2(0.); for (int k = 0; k < 2; k++) { vec2 q = p * (k == 0 ? 2.1 : 3.3) + float(k) * 7.3, i = floor(q), o = fract(q) - .5 - (vec2(wh(i + 3.), wh(i + 5.)) - .5) * .4; float a = fract(uTime * 1.2 + wh(i + float(k) * 17.)), r = length(o), e = r - a * .42; g += o / max(r, .02) * sin(e * 60.) * smoothstep(.09, 0., abs(e)) * (1. - a) * smoothstep(.5, .38, r); } return g; }
`;
/** Cho một chất liệu mặt đường biết ướt. pool: 1 thì đọng thành vũng, 0 thì chỉ sẫm và bóng nhẹ. Gọi sau cloudShade. */
export function soak(s, pool = 1) {
  Object.assign(s.uniforms, WET); s.fragmentShader = s.fragmentShader.replace('void main() {', HEAD + 'void main() {').replace('#include <opaque_fragment>', `
  if (uWet > .01) {
    vec3 wv = (vec4(-vViewPosition, 0.) * viewMatrix).xyz, wp = cameraPosition + wv, V = normalize(wv); float flatK = smoothstep(.97, .995, abs((vec4(normalize(vNormal), 0.) * viewMatrix).y)), far = length(wv);
    float n = wn(wp.xz * .31) * .62 + wn(wp.xz * .9 + 4.) * .28 + wn(wp.xz * 2.9) * .1, pud = smoothstep(0., .045, n - mix(1., .525, uWet)) * flatK * ${pool.toFixed(1)}, fres = pow(1. - abs(V.y), 4.);
    vec2 d = uRain * rings(wp.xz) * .035 * pud * smoothstep(26., 8., far) + (vec2(wn(wp.xz * 9.), wn(wp.zx * 9. + 5.)) - .5) * mix(.05, .004, pud);
    vec3 R = normalize(vec3(V.x + d.x, abs(V.y) + .02, V.z + d.y)), c = textureCube(uSkyBox, vec3(-R.x, R.yz)).rgb; c *= c;
    vec4 m = uMirrorM * vec4(wp, 1.); c = mix(c, pow(texture2D(uMirror, m.xy / m.w + d).rgb, vec3(2.2)), uMirrorY.y * smoothstep(.75, .3, abs(wp.y - uMirrorY.x)));
    outgoingLight *= (1. - .34 * uWet) * (1. - .3 * pud); outgoingLight = mix(outgoingLight, c * .94, uWet * flatK * mix(.05 + .3 * fres, .5 + .42 * fres, pud));
  }
  #include <opaque_fragment>`);
}

/** Lớp 1: cỏ, hạt mưa, mặt nước không soi. Lớp 2: chỉ gương thấy. */
export const UNSEEN = 1, MIRROR_ONLY = 2;
const LID = new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2), lidMat = new THREE.MeshBasicMaterial({ color: '#141a2c', side: THREE.DoubleSide });
/** Gương nhìn từ dưới lên, nên gấu váy của ai cũng được che kín bằng một tấm sẫm màu; mắt thường không thấy tấm này. Gọi khi người đang đứng thẳng. */
export function lid(root, hips, r = 0.2, drop = 0.24) {
  root.updateMatrixWorld(true); const h = hips.getWorldPosition(new THREE.Vector3()), m = new THREE.Mesh(LID, lidMat); m.layers.set(MIRROR_ONLY); m.name = 'che gấu váy'; m.scale.setScalar(r); m.position.set(h.x, h.y - drop, h.z); m.updateMatrixWorld(true); hips.attach(m); return m;
}

const PLANE = new THREE.Plane(), Q = new THREE.Vector4(), P4 = new THREE.Vector4(), N = new THREE.Vector3(0, 1, 0), DIR = new THREE.Vector3(), UP = new THREE.Vector3(), AT = new THREE.Vector3();
const WARM = 30;
/** Gương phẳng nằm ngang: vẽ cảnh lần nữa từ máy quay lật xuống dưới mặt nước, ở cỡ nhỏ. every: mấy khung hình vẽ một lần. */
export class Mirror {
  constructor(gl, { k = 0.5, every = 1, max = 900 } = {}) { Object.assign(this, { gl, k, every, max }); this.cam = new THREE.PerspectiveCamera(); this.cam.layers.enable(MIRROR_ONLY); this.size = new THREE.Vector2(); this.n = 0; this.warm = 0; this.info = { calls: 0, triangles: 0 }; }
  /** y: cao độ mặt nước. */
  render(scene, camera, y) {
    const warm = this.warm < WARM; if (this.rt && !warm && this.n++ % this.every) return; const { gl, cam } = this; gl.getDrawingBufferSize(this.size); const s = Math.min(this.k, this.max / Math.max(this.size.x, this.size.y)), w = Math.max(64, Math.round(this.size.x * s)), h = Math.max(64, Math.round(this.size.y * s));
    if (!this.rt) { this.rt = new THREE.WebGLRenderTarget(w, h, { samples: 0, colorSpace: THREE.SRGBColorSpace }); this.rt.texture.internalFormat = 'RGBA8'; this.rt.isXRRenderTarget = true; /* cùng kiểu màu với lúc vẽ ra màn hình, nên dùng lại chương trình vẽ sẵn có; khác kiểu thì máy phải dịch lại mấy chục chương trình một lúc và đứng hình */ } else if (this.rt.width !== w || this.rt.height !== h) this.rt.setSize(w, h);
    camera.updateMatrixWorld(); AT.setFromMatrixPosition(camera.matrixWorld); if (AT.y < y + 0.02) { WET.uMirrorY.value.y = 0; return; }
    camera.getWorldDirection(DIR); UP.set(0, 1, 0).transformDirection(camera.matrixWorld); cam.position.set(AT.x, 2 * y - AT.y, AT.z); cam.up.set(UP.x, -UP.y, UP.z).negate(); DIR.y *= -1; cam.lookAt(DIR.add(cam.position)); cam.updateMatrixWorld(); cam.near = camera.near; cam.far = camera.far; cam.projectionMatrix.copy(camera.projectionMatrix);
    WET.uMirrorM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
    // cắt bỏ mọi thứ nằm dưới mặt nước bằng mặt cắt gần nghiêng (Lengyel)
    PLANE.setFromNormalAndCoplanarPoint(N, AT.set(0, y + 0.01, 0)).applyMatrix4(cam.matrixWorldInverse); P4.set(PLANE.normal.x, PLANE.normal.y, PLANE.normal.z, PLANE.constant); const e = cam.projectionMatrix.elements; Q.set((Math.sign(P4.x) + e[8]) / e[0], (Math.sign(P4.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); P4.multiplyScalar(2 / P4.dot(Q)); e[2] = P4.x; e[6] = P4.y; e[10] = P4.z + 1; e[14] = P4.w; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    const auto = gl.shadowMap.autoUpdate, wet = WET.uWet.value; WET.uMirror.value = null; WET.uWet.value = 0; gl.shadowMap.autoUpdate = false;
    // những khung đầu mỗi lần chỉ vẽ một phần nhỏ của cảnh để card đồ họa chuẩn bị dần, không dồn một lúc rồi đứng hình
    const off = []; if (warm) { const ids = this.ids ??= new Map(); scene.traverse(o => { const m = o.material; if (!m) return; const k = [].concat(m)[0].id; if (!ids.has(k)) ids.set(k, ids.size); if (ids.get(k) % WARM !== this.warm) { off.push(o, o.layers.mask); o.layers.mask = 0; } }); this.warm++; }
    try { gl.setRenderTarget(this.rt); gl.clear(); gl.render(scene, cam); Object.assign(this.info, { calls: gl.info.render.calls, triangles: gl.info.render.triangles }); } finally { gl.setRenderTarget(null); gl.shadowMap.autoUpdate = auto; WET.uWet.value = wet; for (let i = 0; i < off.length; i += 2) off[i].layers.mask = off[i + 1]; }
    WET.uMirror.value = this.rt.texture; WET.uMirrorY.value.set(y, warm ? 0 : Math.min(1, (this.show = (this.show ?? 0) + 0.12)));
  }
  /** Máy chậm: gương nhỏ hơn, vẽ thưa hơn, nhưng vẫn soi cảnh thật. */
  ease() { Object.assign(this, { k: 0.2, every: 8, max: 260 }); }
  rest() { WET.uMirrorY.value.y = this.show = 0; this.n = 0; }
}

/** Màn mưa quanh máy quay: vệt mảnh rơi nghiêng, card đồ họa tự tính nên không tốn máy. */
/** Giây để đường khô hẳn sau khi tạnh mưa. */
export const DRY = 180;
export class Rain {
  constructor(scene, count) {
    const g = new THREE.InstancedBufferGeometry(), b = new THREE.PlaneGeometry(1, 1), seed = new Float32Array(count * 4); let a = 9; const r = () => (a = a * 16807 % 2147483647) / 2147483647; for (let i = 0; i < seed.length; i++) seed[i] = r(); g.index = b.index; g.setAttribute('position', b.attributes.position); g.setAttribute('seed', new THREE.InstancedBufferAttribute(seed, 4)); g.instanceCount = count;
    this.U = { uTime, uRain: WET.uRain, uCover: { value: 0 }, uCol: { value: new THREE.Color('#dfe9f6') } };
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.U, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide,
      vertexShader: `attribute vec4 seed; uniform float uTime, uRain, uCover; varying float vA; varying vec2 vQ; const vec3 B = vec3(26., 15., 26.);
        void main() { vec3 fall = vec3(1.1, -11. - seed.w * 4., .5), p = mod(seed.xyz * B + fall * uTime - cameraPosition, B) - B * .5 + cameraPosition; vec3 dir = normalize(fall), eye = p - cameraPosition, side = normalize(cross(dir, eye)); float d = length(eye);
          p += dir * position.y * (.5 + .35 * seed.w) + side * position.x * (.006 + .0011 * d); vQ = position.xy; vA = step(seed.x * .999, uRain) * uRain * smoothstep(.6, 2.2, d) * smoothstep(13., 8., d) * smoothstep(uCover * 7. - 1., uCover * 7. + .5, d + .6); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
      fragmentShader: `uniform vec3 uCol; varying float vA; varying vec2 vQ; void main() { gl_FragColor = vec4(uCol, vA * .42 * (1. - abs(vQ.x) * 2.) * smoothstep(.5, .1, abs(vQ.y)));\n#include <colorspace_fragment>\n }` }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 6; this.mesh.visible = false; this.mesh.name = 'mưa'; this.mesh.layers.set(UNSEEN); scene.add(this.mesh); this.want = 'clear';
  }
  /** k: mã thời tiết. now: vào phòng hay mở trang thì hiện đúng trạng thái ngay, không chờ ướt dần. */
  set(k, now = false) { if (k !== this.want) this.full = false; this.want = k; if (now) { WET.uRain.value = k === 'rain' ? 1 : 0; WET.uWet.value = k === 'clear' ? 0 : 1; } }
  /** covered: đang ở dưới mái, trong nhà, trong hầm. sky: màu trời để nhuộm hạt mưa. */
  update(dt, covered, sky) {
    const to = (u, v, up, down) => { u.value += Math.max(-dt / down, Math.min(dt / up, v - u.value)); }; to(WET.uRain, this.want === 'rain' ? 1 : 0, 3, 5); const wet = WET.uWet, after = this.want === 'after'; if (after && (wet.value > 0.99 || this.was === 'rain')) this.full = true; this.was = this.want;
    to(wet, this.want === 'clear' || after && this.full ? 0 : 1, 14, !after ? 25 : wet.value > 0.55 ? DRY * 1.6 : DRY / 2); // mưa vài giây thì đường ướt dần; tạnh rồi thì vũng nước co lại từ mép vào, vài phút sau khô hẳn
    if (after && this.full && wet.value <= 0) { this.want = 'clear'; this.dried?.(); }
    this.U.uCover.value += ((covered ? 1 : 0) - this.U.uCover.value) * (1 - Math.exp(-dt * 5)); this.U.uCol.value.set(sky.low).lerp(WHITE, 0.45); this.mesh.visible = WET.uRain.value > 0.01;
  }
}
const WHITE = new THREE.Color('#ffffff');

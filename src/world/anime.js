// Chất liệu và hình kiểu hoạt hình vẽ tay: tô bóng phân nấc, tán lá, cỏ lay theo gió, nước lấp lánh. Tất cả sinh bằng code.
import * as THREE from 'three';
import { freeAfter } from '../core/Mips.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** Thời gian chung cho gió, nước, hạt bay. */
export const uTime = { value: 0 };
/** Hướng nắng (hệ thế giới) và độ gắt, sky.js cập nhật khi đổi giờ; lá và bóng mây cùng đọc. */
export const uSunDir = { value: new THREE.Vector3(0.5, 0.62, 0.42).normalize() }, uSunK = { value: 1 };
const C = c => new THREE.Color(c);
/** Bóng mây lớn trôi chậm trên mặt đất: chỉ giảm phần nắng trực tiếp, gần như không tốn thêm sức máy. leaf: lá trong veo khi ngược nắng. */
export function cloudShade(s, leaf = false) {
  s.uniforms.uTime = uTime; s.uniforms.uSunDir = uSunDir; s.uniforms.uSunK = uSunK;
  s.fragmentShader = 'uniform float uTime, uSunK; uniform vec3 uSunDir;\n' + s.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
    { vec3 wv = (vec4(-vViewPosition, 0.) * viewMatrix).xyz; vec2 cq = (cameraPosition + wv).xz * .021 + vec2(uTime * .006, uTime * .0022);
      float cs = sin(cq.x * 1.7 + 1.9 * sin(cq.y * 1.1)) * sin(cq.y * 2.3 + 1.3 * sin(cq.x * .9)) + .32 * sin(cq.x * 5.3 + 2. * sin(cq.y * 3.7)) * sin(cq.y * 6.1);
      reflectedLight.directDiffuse *= 1. - .42 * uSunK * smoothstep(.34, .56, cs);
      ${leaf ? 'float bk = max(dot(normalize(wv), uSunDir), 0.); totalEmissiveRadiance += diffuseColor.rgb * vec3(.62, .55, .16) * bk * bk * uSunK;' : ''} }`);
}
export const rng = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

export const rampTexture = new THREE.DataTexture(new Uint8Array([140, 175, 240, 255]), 4, 1, THREE.RedFormat);
rampTexture.needsUpdate = true;
/** Thang sáng riêng cho lá: bốn mức êm hơn, chỗ tối không bị bệt. */
const leafRamp = new THREE.DataTexture(new Uint8Array([104, 122, 158, 214, 244, 255]), 6, 1, THREE.RedFormat); leafRamp.needsUpdate = true;
const cache = new Map();
export function toon(color, o = {}) {
  const k = color + Object.entries(o).map(([n, v]) => n + ':' + (v?.isTexture ? v.uuid : v)); // không dùng JSON: ảnh sẽ bị nén PNG
  if (!cache.has(k)) { const m = new THREE.MeshToonMaterial({ color, gradientMap: rampTexture, ...o }); m.onBeforeCompile = s => cloudShade(s); m.customProgramCacheKey = () => 'world-toon'; cache.set(k, m); }
  return cache.get(k);
}

/** Vẽ một tấm ảnh bằng canvas làm texture. */
export function paint(w, h, draw, { repeat = false } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return freeAfter(t, [c]);
}

/** Chùm lá (hoặc hoa) màu sáng để màu từng cây nhuộm lên. */
export function leafTexture(kind) {
  const r = rng(kind.length * 53 + 7), big = kind === 'blossom' ? 62 : kind === 'needle' ? 170 : 54;
  return paint(256, 256, g => {
    // cụm lá: lớp sau sẫm, lớp trước sáng; lá ngoài rìa chĩa ra ngoài nên viền tán tơi như vẽ tay
    for (let i = 0; i < big; i++) {
      const t = i / big, a = r() * 6.28, d = Math.sqrt(r()) * (kind === 'blossom' ? 104 : t < 0.55 ? 92 : 70), x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d, v = Math.round(196 + 59 * t * (0.75 + 0.25 * r()));
      g.fillStyle = `rgb(${v},${v},${v})`; g.save(); g.translate(x, y); g.rotate(a + (r() - 0.5) * 1.5); g.beginPath();
      if (kind === 'blossom') { const k = 0.62 + r() * 0.34; for (let p = 0; p < 5; p++) { g.rotate(1.2566); g.ellipse(0, 11 * k, 8 * k, 12 * k, 0, 0, 6.28); } g.fill(); g.fillStyle = `rgb(${v},${v - 34},${v - 22})`; g.beginPath(); g.arc(0, 0, 4.5 * k, 0, 6.28); }
      else if (kind === 'needle') for (let o = 0; o < 7; o++) { const y = (o - 3) * 4, l = 17 + r() * 9 - Math.abs(o - 3) * 2; for (const k of [-1, 1]) { g.moveTo(y, 0); g.lineTo(y + l * 0.62, k * l * 0.6 - 1.4); g.lineTo(y + l * 0.7, k * l * 0.6 + 1.4); g.lineTo(y + 5, 0); g.closePath(); } }
      else { const l = 27 + r() * 10; g.moveTo(-l, 0); g.quadraticCurveTo(-l * 0.2, -l * 0.62, l, 0); g.quadraticCurveTo(-l * 0.2, l * 0.62, -l, 0); }
      g.fill(); g.restore();
    }
  });
}

export const sway = (shader, amount) => {
  shader.uniforms.uTime = uTime;
  shader.vertexShader = 'uniform float uTime;\n' + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    #ifdef USE_INSTANCING
      float ph = instanceMatrix[3].x * .9 + instanceMatrix[3].z * .7;
      float bend = ${amount};
      transformed.x += sin(uTime * 1.7 + ph + position.y * 1.3) * bend;
      transformed.z += cos(uTime * 1.3 + ph + position.x) * bend * .6;
    #endif`);
};

/** Chất liệu tán lá: pháp tuyến hướng ra từ tâm tán cho khối sáng tối mềm, hai mặt như nhau. */
export function foliage(map, cards = true) {
  const m = new THREE.MeshToonMaterial({ map, gradientMap: leafRamp, alphaTest: 0.45, side: THREE.DoubleSide, vertexColors: true, emissive: '#1a2418', emissiveIntensity: 0.2 });
  m.onBeforeCompile = s => {
    sway(s, '.035'); cloudShade(s, true); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);');
    if (cards) s.vertexShader = 'attribute vec4 aC; attribute vec3 aK; varying float vPuff;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = aC.xyz;').replace('#include <project_vertex>', `
      vec4 mvPosition = vec4(transformed, 1.); float big = 1.;
      #ifdef USE_INSTANCING
        { float ph = instanceMatrix[3].x * .9 + instanceMatrix[3].z * .7; mvPosition.x += sin(uTime * 1.3 + ph + aC.y * .9) * .045; mvPosition.z += cos(uTime * 1.1 + ph + aC.x) * .03; }
        mvPosition = instanceMatrix * mvPosition; big = length(instanceMatrix[1].xyz);
      #endif
      mvPosition = modelViewMatrix * mvPosition; float turn = aK.z + (aK.y > 1.05 ? 0. : .09 * sin(uTime * 1.5 + aK.z * 9.)); vec2 card = aK.xy * aC.w * big * smoothstep(1.5, 2.8, -mvPosition.z);
      mvPosition.xy += mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * card; mvPosition.z += aC.w * big * .22; vPuff = (mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * aK.xy).y;
      gl_Position = projectionMatrix * mvPosition;`); // tấm lá luôn quay về máy quay nên tán đầy và tơi, không lộ cạnh giấy
    if (cards) s.fragmentShader = 'varying float vPuff;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n{ float u = smoothstep(-.42, .34, vPuff); diffuseColor.rgb *= mix(vec3(.66, .68, .80), vec3(1.08, 1.06, .98), u); }'); // từng cụm lá: trên hứng sáng, dưới chìm bóng
  };
  m.customProgramCacheKey = () => 'world-foliage' + cards;
  return m;
}

/** Tán: nhiều cụm lá trên mặt các khối tròn. shape(r) trả về điểm [x, y, z] và tâm cụm để lấy pháp tuyến; màu ngả vàng chỗ hứng nắng, ngả lam chỗ khuất. */
export function crown(count, size, shape, seed = 3) {
  const r = rng(seed * 7919 + 1), parts = [], pts = Array.from({ length: count }, () => shape(r)), mid = new THREE.Vector3(), n = new THREE.Vector3(), g = new THREE.Vector3(); let lo = 1e9, hi = -1e9; for (const [p] of pts) { mid.add(g.set(...p)); lo = Math.min(lo, p[1]); hi = Math.max(hi, p[1]); } mid.divideScalar(count); mid.y -= (hi - lo) * 0.2;
  const dim = pts.map(([p]) => { let s = 0; for (const [q] of pts) { const dy = q[1] - p[1]; if (dy > size * 0.35) { const d = Math.hypot(q[0] - p[0] - dy * 0.22, q[2] - p[2] - dy * 0.18); s += Math.max(0, 1 - d / (size * 1.25)); } } return s * 230 / Math.max(60, count); }); // bao nhiêu lá che phía trên
  let at = 0; for (const [p, c, tall = 1] of pts) {
    const w = size * (0.82 + r() * 0.36), q = new THREE.PlaneGeometry(w, w * tall), spin = tall > 1 ? 0 : r() * 6.28; q.rotateZ(spin); q.rotateX((r() - 0.5) * 1.2 * (tall > 1 ? 0.2 : 1)); q.rotateY(r() * 6.28); q.translate(...p);
    n.set(p[0] - c[0], p[1] - c[1], p[2] - c[2]).normalize(); g.set(p[0], p[1], p[2]).sub(mid).normalize(); n.multiplyScalar(0.62).addScaledVector(g, 0.5); n.y += 0.22; n.normalize();
    const open = Math.exp(-dim[at++] * 0.16), t = Math.min(1, Math.max(0, 0.02 + open * 0.62 + n.y * 0.3 + (p[1] - lo) / (hi - lo + 0.01) * 0.16 + (r() - 0.5) * 0.1)), k = t * t * (3 - 2 * t), col = [0.4 + 0.74 * k, 0.47 + 0.63 * k, 0.66 + 0.3 * k];
    const C4 = new Float32Array(16), K3 = new Float32Array(12); for (let v = 0; v < 4; v++) { q.attributes.normal.setXYZ(v, n.x, n.y, n.z); C4.set([p[0], p[1], p[2], w], v * 4); K3.set([v % 2 ? 0.5 : -0.5, (v < 2 ? 0.5 : -0.5) * tall, spin], v * 3); }
    q.setAttribute('color', new THREE.Float32BufferAttribute([0, 1, 2, 3].flatMap(() => col), 3)); q.setAttribute('aC', new THREE.BufferAttribute(C4, 4)); q.setAttribute('aK', new THREE.BufferAttribute(K3, 3)); parts.push(q);
  }
  return mergeGeometries(parts, false);
}
export const ball = (cx, cy, cz, rx, ry = rx) => r => {
  const a = r() * 6.28, u = r() * 2 - 1, d = 0.72 + 0.28 * Math.sqrt(r()), s = Math.sqrt(1 - u * u);
  return [[cx + Math.cos(a) * s * rx * d, cy + u * ry * d, cz + Math.sin(a) * s * rx * d], [cx, cy, cz]];
};

/** Nước sông, hồ: nhìn thẳng xuống thì trong, thấy đáy và cá; nhìn xiên thì soi trời. Mặt gợn là tổng nhiều sóng nhỏ, sóng nào mảnh hơn điểm ảnh thì tự tắt nên không rối hình ở xa.
 *  river: hai bờ cong theo tâm sông, có dòng chảy; oval [x, z, rx, rz]: hồ bầu dục. */
export function waterMaterial({ deep, shallow, opacity = 0.92, river = null, oval = null, run = false }) {
  const bank = river ? `abs(vW.x - (${river.x.toFixed(2)} + ${river.a.toFixed(2)} * sin(vW.z * ${river.k.toFixed(3)}))) / ${river.half.toFixed(2)}` : oval ? `length((vW.xz - vec2(${oval[0].toFixed(2)}, ${oval[1].toFixed(2)})) / vec2(${oval[2].toFixed(2)}, ${oval[3].toFixed(2)}))` : '.4';
  return new THREE.ShaderMaterial({
    transparent: true, fog: true, depthWrite: false,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uDeep: { value: C(deep) }, uShallow: { value: C(shallow) }, uSky: { value: C('#d9f0ff') }, uSunCol: { value: C('#fff3dd') }, uSun: { value: new THREE.Vector3(0.5, 0.62, 0.42).normalize() }, uDim: { value: 1 }, uOpacity: { value: opacity }, uT: { value: 0 } }]),
    vertexShader: `varying vec3 vW;
      #include <fog_pars_vertex>
      void main() { vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: `uniform vec3 uDeep, uShallow, uSky, uSunCol, uSun; uniform float uOpacity, uT, uDim; varying vec3 vW;
      #include <fog_pars_fragment>
      float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
      void main() {
        vec2 q = vW.xz; q.y -= uT * ${river || run ? '.34' : '0.'}; vec3 E = cameraPosition - vW; float far = length(E), px = far * .0016; vec3 v = E / far; vec2 warp = vec2(n(q * .7 + uT * .08), n(q * .7 + 9. - uT * .07)) - .5;
        vec2 sl = vec2(0.); float A = .055, k = 1.9; for (int i = 0; i < 7; i++) { float a = float(i) * 2.4 + .6; vec2 d = vec2(cos(a), sin(a)); sl += d * A * k * cos(dot(d, q + warp * 1.6) * k + uT * sqrt(k) * 1.5 + a * 5.) * (1. - smoothstep(.12, .5, px * k)); A *= .62; k *= 1.55; }
        vec3 N = normalize(vec3(-sl.x, 1., -sl.y)); float fres = .03 + .97 * pow(1. - clamp(dot(v, N), 0., 1.), 4.2);
        float e = clamp(${bank}, 0., 1.05), deepK = 1. - smoothstep(.45, 1., e);
        vec3 c = mix(uShallow, uDeep, deepK * .75 + .2 * (n(q * .35) - .3));
        float w1 = n(q * 1.6 + sl * 2. + uT * .18), w2 = n(q * 2.7 - sl * 2. - uT * .22), web = (1. - abs(w1 * 2. - 1.)) * (1. - abs(w2 * 2. - 1.)); c += vec3(.55, .62, .42) * smoothstep(.62, .95, web) * .42 * (1. - smoothstep(8., 34., far)) * uDim; // lưới nắng dưới đáy
        vec3 R = reflect(-v, N); vec3 sky = mix(uSky * 1.02, uSky * vec3(.42, .62, .92), smoothstep(.05, .75, R.y)); // trời soi: chân trời sáng, đỉnh đầu xanh thẫm
        sky = mix(sky, sky * vec3(.55, .68, .55), smoothstep(.42, .0, R.y) * smoothstep(.45, .95, e) * .6); // bóng cây hai bờ
        c = mix(c * uDim, sky * mix(.5, 1., uDim), fres); float s = max(dot(R, normalize(uSun)), 0.); c += uSunCol * (smoothstep(.985, .996, s) * .9 + pow(s, 60.) * .22) * uDim;
        float ed = smoothstep(.93, 1., e + (n(q * 3.) - .5) * .07) * step(.41, e); c = mix(c, vec3(.95, 1., 1.) * mix(.4, 1., uDim), ed * .35 * step(.45, n(q * 5. + uT * .4)));
        ${river || run ? 'float st = n(vec2(q.x * 3.2, q.y * .5)) * .6 + n(vec2(q.x * 8., q.y * 1.1)) * .4; c = mix(c, vec3(.95, 1., 1.) * mix(.4, 1., uDim), smoothstep(.80, .9, st) * .22);' : ''}
        gl_FragColor = vec4(c, clamp(mix(.2 + .24 * deepK, 1., fres * 1.25 + smoothstep(10., 60., far) * .62), 0., uOpacity + .08));
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
}

/** Biển: màu theo độ sâu thật của đáy, bọt sóng chạy vào bờ, vệt nắng lấp lánh về phía mặt trời.
 *  height là texture cao độ đáy, rect = [x0, z0, rộng, sâu] của texture đó. */
export function seaMaterial(height, rect, level, calm = false) {
  const wave = `uniform sampler2D uH; uniform vec4 uR; uniform float uLevel, uT, uWave;
      float depth(vec2 q) { return uLevel - texture2D(uH, (q - uR.xy) / uR.zw).r; }
      // pha của lớp sóng chạy vào bờ: càng nông càng dày, mỗi đoạn bãi lệch nhịp nhau
      float march(vec2 q, float d) { return sqrt(max(d, 0.)) * 1.75 + uT * .155 + .16 * sin(q.x * .06 + uT * .05) + .07 * sin(q.x * .23 + 2.); }`;
  return new THREE.ShaderMaterial({
    transparent: true, fog: true,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uH: { value: null }, uR: { value: new THREE.Vector4(...rect) }, uLevel: { value: level }, uSun: { value: new THREE.Vector3(0, 1, 0) }, uSky: { value: C('#d9f0ff') }, uSunCol: { value: C('#fff3dd') }, uDim: { value: 1 }, uWave: { value: calm ? 0 : 1 }, uT: { value: 0 } }]),
    vertexShader: `varying vec3 vW; varying float vUp; ${wave}
      #include <fog_pars_vertex>
      void main() { vec4 w = modelMatrix * vec4(position, 1.); float k = smoothstep(260., 120., abs(w.x)) * smoothstep(300., 180., abs(w.z)), d = depth(w.xz); k *= smoothstep(1.2, 5., d);
        float f = fract(march(w.xz, d)), roll = smoothstep(.0, .16, f) * smoothstep(.62, .16, f) * smoothstep(.12, .8, d) * smoothstep(4.2, 1.7, d) * smoothstep(300., 200., abs(w.x)) * uWave;
        vUp = roll; w.y += .3 * roll + k * (.17 * sin(w.z * .33 + uT * 1.1 + w.x * .06) + .09 * sin(w.x * .41 - uT * .9 + w.z * .2)); vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: `uniform vec3 uSun, uSky, uSunCol; uniform float uDim; varying vec3 vW; varying float vUp; ${wave}
      #include <fog_pars_fragment>
      float h(vec2 p) { return fract(sin(dot(mod(p, 1000.), vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
      float web(vec2 p) { float a = 1. - abs(n(p) * 2. - 1.), b = 1. - abs(n(p * 1.7 + 7.3) * 2. - 1.); return smoothstep(.62, .95, a * b * 1.25); } // lưới nắng dưới đáy
      void main() {
        vec2 q = vW.xz; float d = depth(q), far = length(cameraPosition - vW), near = smoothstep(260., 30., far);
        float big = n(q * .11 + uT * .05), mid = n(q * vec2(.42, 1.25) + vec2(uT * .16, -uT * .26)), fine = n(q * vec2(1.5, 3.4) - vec2(uT * .42, uT * .3)), lace = n(q * 2.1 + uT * vec2(.16, .1)) * .6 + n(q * 4.7 - uT * .24) * .4;
        // mép nước dâng rồi rút trên cát, mỗi đoạn một nhịp
        float swash = .15 * sin(uT * .75 + q.x * .09 + sin(q.x * .031) * 2.), e = d + swash + .05 * (mid - .5);
        vec3 c = mix(vec3(.55, .91, .85), vec3(.13, .75, .83), smoothstep(.05, 1.1, e)); c = mix(c, vec3(.02, .43, .78), smoothstep(.9, 2.6, e + big * .7)); c = mix(c, vec3(.01, .21, .62), smoothstep(2.3, 5., e + big * 1.2)); c = mix(c, vec3(.01, .14, .52), smoothstep(80., 380., far) * smoothstep(2., 4.5, d));
        // mảng sáng tối dài theo mặt nước như nét cọ, và lưới nắng ở chỗ nông
        float brush = n(q * vec2(.018, .075) + vec2(uT * .02, 0.)) * .6 + mid * .4; c = mix(c, c * vec3(1.05, 1.2, 1.14) + .025, smoothstep(.5, .56, brush) * .5); c *= 1. - .1 * smoothstep(.42, .36, brush);
        c += vec3(.55, .7, .5) * web(q * 1.15 + vec2(uT * .22, uT * .13) + mid * .5) * smoothstep(2.4, .3, e) * smoothstep(.04, .3, e) * near * .42;
        c = mix(c, c * 1.25 + .03, smoothstep(.56, .62, mid * .55 + fine * .45) * .5 * near);
        vec3 v = normalize(cameraPosition - vW); float fres = pow(1. - clamp(v.y, 0., 1.), 4.);
        // lưng sóng ngả ngọc, trong veo khi có nắng xuyên qua
        c = mix(c, vec3(.32, .90, .84), vUp * .55); c *= uDim; c = mix(c, uSky, fres * .4 * (1. - vUp * .6));
        float a1 = n(q * vec2(.9, 1.6) + uT * vec2(.6, -.4)) - .5, a2 = n(q * vec2(1.3, 2.3) - uT * vec2(.5, .7)) - .5, rough = mix(.5, .2, smoothstep(20., 300., far));
        vec3 N = normalize(vec3(a1 * rough, 1., a2 * rough)), R = reflect(-v, N); float s = max(dot(R, normalize(uSun)), 0.), day = smoothstep(-.02, .1, uSun.y); c += uSunCol * (smoothstep(.965, .985, s) * .85 + pow(s, 24.) * .16) * day;
        // hạt nắng lấp lánh, từng đốm bật tắt riêng
        vec2 g = q * mix(3.2, .55, smoothstep(12., 160., far)), id = floor(g), o = fract(g) - .5; float tw = h(id), blink = smoothstep(.86, 1., sin(uT * (1.2 + tw * 2.) + tw * 40.)), st = smoothstep(.34, .0, abs(o.x) * 1.0 + abs(o.y) * 2.6) * step(.8, h(id + 31.)) * blink; c += uSunCol * st * (.25 + .9 * pow(s, 5.)) * day * smoothstep(.6, 2., d);
        // sóng vỡ: đầu sóng trắng gọn, phía sau là bọt ren thưa dần
        float f = fract(march(q, d)), zone = smoothstep(2.3, 1.1, d) * smoothstep(.0, .14, e), head = smoothstep(.0, .045, f + (lace - .5) * .06) * smoothstep(.2, .1, f + (lace - .5) * .1), tail = smoothstep(.75, .1, f) * smoothstep(.16, .2, f), froth = tail * smoothstep(.44 + .34 * f, .52 + .34 * f, lace);
        float edge = smoothstep(.13, .035, e + (lace - .5) * .1), film = smoothstep(.55, .1, e) * smoothstep(.52, .6, lace) * .75, cap = smoothstep(.74, .79, n(vec2(q.x * .16, q.y * .8 + uT * .5)) * .6 + lace * .4) * smoothstep(2., 4., d) * near;
        c = mix(c, vec3(1., .998, .985) * mix(.42, 1., uDim), clamp(max(max(head, froth * .85) * zone * uWave, max(edge, film * uWave)) + cap * .6 * uWave, 0., 1.));
        gl_FragColor = vec4(c, clamp(smoothstep(-.03, .06, e) * mix(.5, 1., smoothstep(.05, 1.2, e)) + max(head, froth) * zone * uWave * .5 + film * .4 * uWave, 0., 1.));
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
}

/** Hạt sáng tròn mềm (cánh hoa, đom đóm, quầng đèn). */
export function softDot() {
  return paint(64, 64, g => { const d = g.createRadialGradient(32, 32, 0, 32, 32, 32); d.addColorStop(0, 'rgba(255,255,255,1)'); d.addColorStop(0.4, 'rgba(255,255,255,.55)'); d.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = d; g.fillRect(0, 0, 64, 64); });
}

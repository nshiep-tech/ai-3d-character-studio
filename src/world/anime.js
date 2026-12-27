// Chất liệu và hình kiểu hoạt hình vẽ tay: tô bóng phân nấc, tán lá, cỏ lay theo gió, nước lấp lánh. Tất cả sinh bằng code.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** Thời gian chung cho gió, nước, hạt bay. */
export const uTime = { value: 0 };
const C = c => new THREE.Color(c);
export const rng = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

export const rampTexture = new THREE.DataTexture(new Uint8Array([140, 175, 240, 255]), 4, 1, THREE.RedFormat);
rampTexture.needsUpdate = true;
const cache = new Map();
export function toon(color, o = {}) {
  const k = color + Object.entries(o).map(([n, v]) => n + ':' + (v?.isTexture ? v.uuid : v)); // không dùng JSON: ảnh sẽ bị nén PNG
  if (!cache.has(k)) cache.set(k, new THREE.MeshToonMaterial({ color, gradientMap: rampTexture, ...o }));
  return cache.get(k);
}

/** Vẽ một tấm ảnh bằng canvas làm texture. */
export function paint(w, h, draw, { repeat = false } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** Chùm lá (hoặc hoa) màu sáng để màu từng cây nhuộm lên. */
export function leafTexture(kind) {
  const r = rng(kind.length * 53 + 7);
  return paint(128, 128, g => {
    for (let i = 0; i < (kind === 'blossom' ? 38 : 46); i++) {
      const a = r() * 6.28, d = Math.sqrt(r()) * 46, x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d, v = 205 + Math.floor(r() * 50);
      g.fillStyle = `rgb(${v},${v},${v})`; g.save(); g.translate(x, y); g.rotate(r() * 6.28); g.beginPath();
      if (kind === 'blossom') for (let p = 0; p < 5; p++) { g.rotate(1.2566); g.ellipse(0, 6, 4, 6.5, 0, 0, 6.28); }
      else if (kind === 'needle') g.ellipse(0, 0, 3, 14, 0, 0, 6.28);
      else g.ellipse(0, 0, 7, 12, 0, 0, 6.28);
      g.fill(); g.restore();
    }
  });
}

const sway = (shader, amount) => {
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
export function foliage(map) {
  const m = new THREE.MeshToonMaterial({ map, gradientMap: rampTexture, alphaTest: 0.5, side: THREE.DoubleSide, vertexColors: true, emissive: '#1a2418', emissiveIntensity: 0.35 });
  m.onBeforeCompile = s => { sway(s, '.035'); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);'); };
  m.customProgramCacheKey = () => 'world-foliage';
  return m;
}

/** Tán: nhiều tấm lá nhỏ rải trong khối elip hoặc nón. shape(r) trả về điểm [x, y, z] và tâm để lấy pháp tuyến. */
export function crown(count, size, shape, seed = 3) {
  const r = rng(seed * 7919 + 1), parts = [];
  for (let i = 0; i < count; i++) {
    const [p, c, tall = 1] = shape(r), q = new THREE.PlaneGeometry(size, size * tall);
    q.rotateZ(r() * 6.28 * (tall > 1 ? 0 : 1)); q.rotateX((r() - 0.5) * 1.2 * (tall > 1 ? 0.2 : 1)); q.rotateY(r() * 6.28); q.translate(...p);
    const n = new THREE.Vector3(p[0] - c[0], p[1] - c[1] + 0.35, p[2] - c[2]).normalize(), shade = Math.min(1.12, 0.78 + n.y * 0.3 + r() * 0.12);
    for (let v = 0; v < 4; v++) q.attributes.normal.setXYZ(v, n.x, n.y, n.z);
    q.setAttribute('color', new THREE.Float32BufferAttribute(Array(12).fill(shade), 3)); parts.push(q);
  }
  return mergeGeometries(parts, false);
}
export const ball = (cx, cy, cz, rx, ry = rx) => r => {
  const a = r() * 6.28, u = r() * 2 - 1, d = 0.55 + 0.45 * Math.sqrt(r()), s = Math.sqrt(1 - u * u);
  return [[cx + Math.cos(a) * s * rx * d, cy + u * ry * d, cz + Math.sin(a) * s * rx * d], [cx, cy, cz]];
};

/** Bụi cỏ: vài lá nhọn, gốc đậm ngọn sáng. */
export function grassTuft() {
  const pos = [], col = [], nor = [], r = rng(19), base = C('#74b152'), tip = C('#d6ec94');
  for (let i = 0; i < 7; i++) {
    const a = r() * 6.28, d = r() * 0.14, x = Math.cos(a) * d, z = Math.sin(a) * d, h = 0.16 + r() * 0.22, w = 0.022, lean = (r() - 0.5) * 0.16, b = r() * 6.28, dx = Math.cos(b) * w, dz = Math.sin(b) * w;
    pos.push(x - dx, 0, z - dz, x + dx, 0, z + dz, x + lean, h, z + lean * 0.6);
    col.push(...base.toArray(), ...base.toArray(), ...tip.toArray()); for (let k = 0; k < 3; k++) nor.push(0, 1, 0);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return g;
}
export function grassMaterial() {
  const m = new THREE.MeshToonMaterial({ gradientMap: rampTexture, vertexColors: true, side: THREE.DoubleSide });
  m.onBeforeCompile = s => { sway(s, 'position.y * position.y * .9'); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);'); };
  m.customProgramCacheKey = () => 'world-grass';
  return m;
}

/** Nước kiểu vẽ: màu trời phản chiếu, gợn sóng ngang và đốm nắng. */
export function waterMaterial({ deep, shallow, opacity = 0.92 }) {
  return new THREE.ShaderMaterial({
    transparent: opacity < 1, fog: true,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uDeep: { value: C(deep) }, uShallow: { value: C(shallow) }, uSky: { value: C('#d9f0ff') }, uSunCol: { value: C('#fff3dd') }, uDim: { value: 1 }, uOpacity: { value: opacity }, uT: { value: 0 } }]),
    vertexShader: `varying vec3 vW;
      #include <fog_pars_vertex>
      void main() { vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: `uniform vec3 uDeep, uShallow, uSky, uSunCol; uniform float uOpacity, uT, uDim; varying vec3 vW;
      #include <fog_pars_fragment>
      float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
      void main() {
        vec3 v = normalize(cameraPosition - vW); float fres = pow(1. - clamp(v.y, 0., 1.), 2.5);
        float a = n(vW.xz * vec2(.6, 2.2) + vec2(uT * .35, uT * .12)), b = n(vW.xz * vec2(1.4, 4.6) - vec2(uT * .25, -uT * .3));
        vec3 c = mix(uDeep, uShallow, a * .6 + b * .2) * uDim; c = mix(c, uSky, fres * .85);
        c += smoothstep(.72, .8, a * .55 + b * .45) * uSky * .35;
        float far = length(cameraPosition.xz - vW.xz);
        float s = step(.985 - .02 * smoothstep(20., 200., far), h(floor(vW.xz * 7.) + floor(uT * 3. + h(floor(vW.xz * 7.)) * 9.)));
        c += s * uSunCol * .8;
        gl_FragColor = vec4(c, uOpacity);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
}

/** Biển: màu theo độ sâu thật của đáy, bọt sóng chạy vào bờ, vệt nắng lấp lánh về phía mặt trời.
 *  height là texture cao độ đáy, rect = [x0, z0, rộng, sâu] của texture đó. */
export function seaMaterial(height, rect, level) {
  return new THREE.ShaderMaterial({
    transparent: true, fog: true,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uH: { value: null }, uR: { value: new THREE.Vector4(...rect) }, uLevel: { value: level }, uSun: { value: new THREE.Vector3(0, 1, 0) }, uSky: { value: C('#d9f0ff') }, uSunCol: { value: C('#fff3dd') }, uDim: { value: 1 }, uT: { value: 0 } }]),
    vertexShader: `varying vec3 vW; uniform float uT;
      #include <fog_pars_vertex>
      void main() { vec4 w = modelMatrix * vec4(position, 1.); float k = smoothstep(260., 120., abs(w.x)) * smoothstep(84., 105., w.z) * smoothstep(300., 180., w.z);
        w.y += k * (.16 * sin(w.z * .33 + uT * 1.1 + w.x * .06) + .08 * sin(w.x * .41 - uT * .9 + w.z * .2)); vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: `uniform sampler2D uH; uniform vec4 uR; uniform vec3 uSun, uSky, uSunCol; uniform float uLevel, uDim, uT; varying vec3 vW;
      #include <fog_pars_fragment>
      float h(vec2 p) { return fract(sin(dot(mod(p, 1000.), vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
      void main() {
        vec2 q = vW.xz; float d = uLevel - texture2D(uH, (q - uR.xy) / uR.zw).r, far = length(cameraPosition - vW), near = smoothstep(260., 30., far);
        float big = n(q * .11 + uT * .05), mid = n(q * vec2(.5, 1.1) + vec2(uT * .2, -uT * .3)), fine = n(q * vec2(1.7, 3.1) - vec2(uT * .5, uT * .35));
        float e = d + .09 * sin(uT * .7 + q.x * .07) + .07 * (mid - .5);
        vec3 c = mix(vec3(.50, .86, .80), vec3(.10, .62, .78), smoothstep(.1, 1.5, e)); c = mix(c, vec3(.03, .30, .66), smoothstep(1.1, 4.2, e + big)); c = mix(c, vec3(.02, .20, .54), smoothstep(90., 420., far) * smoothstep(2., 4.5, d));
        c = mix(c, c * 1.22 + .02, smoothstep(.52, .6, mid * .6 + fine * .4) * .55); c *= uDim;
        vec3 v = normalize(cameraPosition - vW); float fres = pow(1. - clamp(v.y, 0., 1.), 4.); c = mix(c, uSky, fres * .62);
        // vệt nắng: pháp tuyến gợn, gom thành đốm sáng gọn
        float a1 = n(q * vec2(.9, 1.6) + uT * vec2(.6, -.4)) - .5, a2 = n(q * vec2(1.3, 2.3) - uT * vec2(.5, .7)) - .5; float rough = mix(.5, .2, smoothstep(20., 300., far));
        vec3 N = normalize(vec3(a1 * rough, 1., a2 * rough)), R = reflect(-v, N); float s = max(dot(R, normalize(uSun)), 0.); c += uSunCol * (smoothstep(.965, .985, s) * .85 + pow(s, 24.) * .16) * smoothstep(-.02, .1, uSun.y);
        // bọt: viền nước và ba đợt sóng chạy vào bờ
        float lace = n(q * 2.3 + uT * vec2(.2, .1)) * .6 + n(q * 5.1 - uT * .3) * .4, w = sqrt(max(e, 0.)) * 2.4 + uT * .22 + big * .5, band = abs(fract(w) - .5) * 2.;
        float foam = smoothstep(.2, .05, e + lace * .12), roll = smoothstep(.80, .93, band + lace * .22 - .1) * smoothstep(1.9, .5, e) * smoothstep(.02, .12, e);
        float cap = smoothstep(.74, .8, n(vec2(q.x * .16, q.y * .8 + uT * .5)) * .6 + lace * .4) * smoothstep(2., 4., d) * near;
        c = mix(c, vec3(1., .995, .98) * mix(.45, 1., uDim), clamp(foam * .92 + roll * smoothstep(.25, .6, lace + .15) + cap * .55, 0., 1.));
        gl_FragColor = vec4(c, clamp(smoothstep(-.02, .1, e) * mix(.62, 1., smoothstep(.1, 1.3, e)) + roll * .3, 0., 1.));
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
}

/** Hạt sáng tròn mềm (cánh hoa, đom đóm, quầng đèn). */
export function softDot() {
  return paint(64, 64, g => { const d = g.createRadialGradient(32, 32, 0, 32, 32, 32); d.addColorStop(0, 'rgba(255,255,255,1)'); d.addColorStop(0.4, 'rgba(255,255,255,.55)'); d.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = d; g.fillRect(0, 0, 64, 64); });
}

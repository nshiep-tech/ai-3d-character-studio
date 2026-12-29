// Đá: khối đá góc cạnh có thớ ngang và bề mặt vách vẽ bằng công thức. Mặt đất dốc và đá rời cùng dùng một kiểu tô nên liền nhau.
import * as THREE from 'three';
import { rng, toon, cloudShade } from './anime.js';

/** Hàm GLSL rockTone(vị trí thế giới, pháp tuyến, hướng nắng): vách vỡ thành khối lớn nghiêng mỗi khối một hướng, trong khối lại có mặt nhỏ; khe sâu tối tím, gờ ngang hứng nắng, dưới gờ có bóng.
 *  Trả về màu, và ghi pháp tuyến của mặt đá vào rockN để đèn chiếu đúng từng mặt; rockN.w = 0 là chỗ không phải đá. */
export const ROCK = `
  vec4 rockN = vec4(0.);
  float rh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float rn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(rh(i), rh(i + vec2(1, 0)), f.x), mix(rh(i + vec2(0, 1)), rh(i + 1.), f.x), f.y); }
  vec3 rh3(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
  float rcell(vec3 x, out vec3 id) { vec3 b = floor(x - .5); float d1 = 9., d2 = 9.; id = vec3(0.); for (int i = 0; i < 8; i++) { vec3 c = b + vec3(float(i & 1), float((i >> 1) & 1), float(i >> 2)), h = rh3(c), r = c + .22 + .56 * h - x; float d = dot(r, r); if (d < d1) { d2 = d1; d1 = d; id = h; } else if (d < d2) d2 = d; } return sqrt(d2) - sqrt(d1); }
  vec3 rockTone(vec3 p, vec3 n, vec3 sun) {
    float far = distance(p, cameraPosition), fine = smoothstep(70., 22., far), steep = smoothstep(.93, .7, n.y); vec3 i1, i2, q = p + vec3(rn(p.zy * .45), .7 * rn(p.xz * .3), rn(p.xy * .45)) * .9; q.x += q.y * .16; q.z -= q.y * .1;
    float e1 = rcell(q * vec3(.31, .135, .31), i1), e2 = fine > 0. ? rcell(q * vec3(.95, .58, .95) + 7.3, i2) : .5; if (fine <= 0.) i2 = vec3(.5);
    float y = p.y * .36 + .8 * rn(p.xz * .1) + i1.y * .45, f = fract(y), lip = smoothstep(.74, .95, f) * smoothstep(1., .97, f), under = smoothstep(.0, .3, f);
    vec3 m = n + (i1 - .5) * vec3(1.5, .8, 1.5) * (.35 + .65 * steep) + (i2 - .5) * vec3(.85, .6, .85) * fine * (.4 + .6 * steep); m.y += (lip * .75 - (1. - under) * .4) * steep; m = normalize(m); rockN = vec4(m, 1.);
    float deep = smoothstep(.0, .13, e1), thin = mix(1., smoothstep(.0, .055, e2), fine * .75), k = smoothstep(-.12, .5, dot(m, sun)), top = smoothstep(.35, .8, m.y);
    vec3 a = mix(vec3(.43, .40, .41), vec3(.62, .56, .49), i1.z * .7 + i2.x * .3); a = mix(a, vec3(.57, .46, .36), step(.76, i1.x) * .5); a *= .86 + .26 * rn(vec2((p.x + p.z) * 1.7, p.y * 5.)) * fine + .1 * (i2.z - .5);
    a *= mix(vec3(.50, .50, .72), vec3(1.10, 1.03, .92), k); a *= mix(vec3(.56, .53, .70), vec3(1.), under * steep + 1. - steep); a += vec3(.10, .09, .06) * lip * k * steep;
    float near = smoothstep(130., 45., far); a *= mix(vec3(.20, .18, .32), vec3(1.), mix(1., deep, (.35 + .65 * steep) * mix(.5, 1., near))) * mix(vec3(.52, .49, .62), vec3(1.), thin); a *= .84 + .26 * rn(p.xz * .09 + p.y * .06);
    float moss = smoothstep(.70, .88, m.y + (rn(p.xz * 1.1) - .5) * .5) * (.55 + .45 * rn(p.xz * .23 + 3.)); a = mix(a, mix(vec3(.15, .25, .08), vec3(.30, .41, .13), k * .7 + .3 * rn(p.xz * 3.1)), moss * .85); rockN.w = 1.; return a * (1. - .22 * smoothstep(-3.6, -4.9, p.y)); }
`;
/** Cho đèn chiếu theo mặt đá: chèn sau khi three đã tính pháp tuyến. */
export const rockLight = f => f.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif (rockN.w > 0.) normal = normalize(mix(normal, (viewMatrix * vec4(rockN.xyz, 0.)).xyz, rockN.w));');
/** Khối đá vạt góc: nhiều mặt phẳng lớn, thớ ngang lõm vào, cạnh sắc. Mặt trước hướng +Z. */
export function crag(seed, detail = 1) {
  const r = rng(seed * 211 + 9), g = new THREE.BoxGeometry(2, 2.4, 1.6, 2 + detail * 3, 3 + detail * 4, 2 + detail * 2), p = g.attributes.position, v = new THREE.Vector3(), cuts = Array.from({ length: 9 }, () => [new THREE.Vector3(r() * 2 - 1, r() * 1.1 - 0.35, r() * 2 - 1).normalize(), 0.72 + r() * 0.3]), col = [];
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); for (const [n, d] of cuts) { const o = v.dot(n) - d; if (o > 0) v.addScaledVector(n, -o * 0.9); } const lay = Math.floor((v.y + 1.2) * 2.3 + Math.sin(v.x * 2 + seed) * 0.3), k = 1 + 0.17 * Math.sin(lay * 12.9 + seed * 3) - 0.05 * Math.sin(v.x * 5 + lay * 3); v.x *= k * (1.06 - v.y * 0.1); v.z *= k * (1.06 - v.y * 0.12); v.y += 0.07 * Math.sin(v.x * 4 + seed) * Math.sin(v.z * 3); p.setXYZ(i, v.x, v.y, v.z); }
  g.deleteAttribute('uv'); const f = g.toNonIndexed(); f.computeVertexNormals(); const q = f.attributes.position; for (let i = 0; i < q.count; i++) { const k = 0.6 + 0.4 * THREE.MathUtils.smoothstep(q.getY(i), -1.1, 0.7); col.push(k, k, k * 1.05); } f.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return f;
}
let shared = null;
/** Một chất liệu dùng chung cho mọi đá rời, đá ven suối, đá kè. */
export const stoneMaterial = () => (shared ??= rockMaterial());
/** Chất liệu cho đá rời: màu lấy từ vị trí thật trong thế giới nên hai khối cạnh nhau ăn thớ với nhau. */
export function rockMaterial() {
  const m = toon('#ffffff', { vertexColors: true }).clone(); m.customProgramCacheKey = () => 'world-rock'; m.onBeforeCompile = s => { cloudShade(s);
    s.vertexShader = 'varying vec3 vRk, vRn;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vRk = (modelMatrix * instanceMatrix * vec4(position, 1.)).xyz; vRn = normalize(mat3(instanceMatrix) * normal);
      #else
        vRk = (modelMatrix * vec4(position, 1.)).xyz; vRn = normal;
      #endif`);
    s.fragmentShader = 'varying vec3 vRk, vRn;\n' + ROCK + rockLight(s.fragmentShader).replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= rockTone(vRk, normalize(vRn), uSunDir) * 1.12;'); };
  return m;
}
/** Đất ngoài ranh giới: màu theo đỉnh lưới, chỗ dốc tự thành vách đá. */
export function landMaterial() {
  const m = toon('#ffffff', { vertexColors: true }).clone(); m.customProgramCacheKey = () => 'world-land'; m.onBeforeCompile = s => { cloudShade(s); s.vertexShader = 'varying vec3 vRk, vRn;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRk = position; vRn = normal;');
    s.fragmentShader = 'varying vec3 vRk, vRn;\n' + ROCK + rockLight(s.fragmentShader).replace('#include <color_fragment>', '#include <color_fragment>\n{ vec3 n = normalize(vRn); diffuseColor.rgb *= .78 + .4 * rn(vRk.xz * .7) * (.6 + .6 * rn(vRk.xz * 3.1)); float cl = smoothstep(.80, .66, n.y + (rn(vRk.xz * .8) - .5) * .12); if (cl > 0.) diffuseColor.rgb = mix(diffuseColor.rgb, rockTone(vRk, n, uSunDir), cl); rockN.w *= cl; }'); };
  return m;
}

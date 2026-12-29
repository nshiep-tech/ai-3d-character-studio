// Đá: khối đá góc cạnh có thớ ngang và bề mặt vách vẽ bằng công thức. Mặt đất dốc và đá rời cùng dùng một kiểu tô nên liền nhau.
import * as THREE from 'three';
import { rng, toon, cloudShade } from './anime.js';

/** Hàm GLSL rockTone(vị trí thế giới, pháp tuyến): vách chia thành thớ ngang so le, khe đứng sẫm, mặt ngửa phủ rêu. Trả về màu. */
export const ROCK = `
  float rh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float rn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(rh(i), rh(i + vec2(1, 0)), f.x), mix(rh(i + vec2(0, 1)), rh(i + 1.), f.x), f.y); }
  vec3 rockTone(vec3 p, vec3 n) {
    vec2 f = abs(n.x) > abs(n.z) ? vec2(p.z, p.x) : vec2(p.x, p.z); float far = distance(p, cameraPosition), fine = smoothstep(46., 12., far), u = f.x + .35 * f.y;
    float v = p.y * .72 + .55 * rn(p.xz * .16) * 2. + .28 * rn(vec2(u * .5, p.y * .6)), lay = floor(v), fv = fract(v), w = 1.1 + 1.5 * rh(vec2(lay, 3.)), c = u / w + rh(vec2(lay, 7.)) * 9. + .25 * rn(vec2(u, p.y) * .9), col = floor(c), fc = fract(c), id = rh(vec2(col, lay));
    float seam = min(smoothstep(0., .13, fv) * (.6 + .4 * smoothstep(1., .86, fv)), smoothstep(0., .07, min(fc, 1. - fc)) * .55 + .45), crack = smoothstep(.0, .07, abs(rn(vec2(u * .8, p.y * .35 + 4.)) - .5)), grain = fine > 0. ? rn(vec2(u * 5., p.y * 7.)) * .5 + rn(vec2(u * 13., p.y * 4.)) * .5 : .5;
    vec3 a = mix(vec3(.36, .335, .36), vec3(.60, .56, .52), smoothstep(.15, .9, id * .75 + fv * .35)); a = mix(a, vec3(.50, .43, .36), step(.8, rh(vec2(lay, 11.))) * .45); a *= mix(.86, .8 + .42 * grain, fine);
    a *= mix(vec3(.40, .38, .50), vec3(1.), seam) * mix(vec3(.55, .52, .62), vec3(1.), max(crack, .25)); a *= .82 + .3 * rn(p.xz * .11 + p.y * .05);
    float moss = smoothstep(.55, .86, n.y + (rn(p.xz * .9) - .5) * .5); a = mix(a, mix(vec3(.17, .25, .08), vec3(.29, .38, .13), rn(p.xz * 2.7)), moss * .9); return a * (1. - .22 * smoothstep(-3.6, -4.9, p.y)); }
`;
/** Khối đá vạt góc: nhiều mặt phẳng lớn, thớ ngang lõm vào, cạnh sắc. Mặt trước hướng +Z. */
export function crag(seed, detail = 1) {
  const r = rng(seed * 211 + 9), g = new THREE.BoxGeometry(2, 2.4, 1.6, 2 + detail * 3, 3 + detail * 4, 2 + detail * 2), p = g.attributes.position, v = new THREE.Vector3(), cuts = Array.from({ length: 9 }, () => [new THREE.Vector3(r() * 2 - 1, r() * 1.1 - 0.35, r() * 2 - 1).normalize(), 0.72 + r() * 0.3]), col = [];
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); for (const [n, d] of cuts) { const o = v.dot(n) - d; if (o > 0) v.addScaledVector(n, -o * 0.9); } const lay = Math.floor((v.y + 1.2) * 2.3 + Math.sin(v.x * 2 + seed) * 0.3), k = 1 + 0.17 * Math.sin(lay * 12.9 + seed * 3) - 0.05 * Math.sin(v.x * 5 + lay * 3); v.x *= k * (1.06 - v.y * 0.1); v.z *= k * (1.06 - v.y * 0.12); v.y += 0.07 * Math.sin(v.x * 4 + seed) * Math.sin(v.z * 3); p.setXYZ(i, v.x, v.y, v.z); }
  g.deleteAttribute('uv'); const f = g.toNonIndexed(); f.computeVertexNormals(); const q = f.attributes.position; for (let i = 0; i < q.count; i++) { const k = 0.62 + 0.42 * THREE.MathUtils.smoothstep(q.getY(i), -1.1, 0.7); col.push(k, k, k * 1.02); } f.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return f;
}
/** Chất liệu cho đá rời: màu lấy từ vị trí thật trong thế giới nên hai khối cạnh nhau ăn thớ với nhau. */
export function rockMaterial() {
  const m = toon('#ffffff', { vertexColors: true }); m.customProgramCacheKey = () => 'world-rock'; m.onBeforeCompile = s => { cloudShade(s);
    s.vertexShader = 'varying vec3 vRk, vRn;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vRk = (modelMatrix * instanceMatrix * vec4(position, 1.)).xyz; vRn = normalize(mat3(instanceMatrix) * normal);
      #else
        vRk = (modelMatrix * vec4(position, 1.)).xyz; vRn = normal;
      #endif`);
    s.fragmentShader = 'varying vec3 vRk, vRn;\n' + ROCK + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= rockTone(vRk, normalize(vRn)) * 1.28;'); };
  return m;
}
/** Đất ngoài ranh giới: màu theo đỉnh lưới, chỗ dốc tự thành vách đá. */
export function landMaterial() {
  const m = toon('#ffffff', { vertexColors: true }); m.customProgramCacheKey = () => 'world-land'; m.onBeforeCompile = s => { cloudShade(s); s.vertexShader = 'varying vec3 vRk, vRn;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRk = position; vRn = normal;');
    s.fragmentShader = 'varying vec3 vRk, vRn;\n' + ROCK + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n{ vec3 n = normalize(vRn); diffuseColor.rgb *= .78 + .4 * rn(vRk.xz * .7) * (.6 + .6 * rn(vRk.xz * 3.1)); float cl = smoothstep(.80, .66, n.y + (rn(vRk.xz * .8) - .5) * .12); if (cl > 0.) diffuseColor.rgb = mix(diffuseColor.rgb, rockTone(vRk, n), cl); }'); };
  return m;
}

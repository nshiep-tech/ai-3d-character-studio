// Tóc lọn kiểu anime: lớp lót ôm sọ, lọn chính to chồng lên nhau, lọn phụ, tóc mai, vài lọn mảnh phá viền. Đường tóc và trọng số xương lấy từ strands.js.
import * as THREE from 'three';
const CZ = -0.012, RAD = Math.PI / 180, ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** số lọn, nửa bề rộng (m), độ nổi, ngọn cách đáy (phần chiều dài), độ cong chữ S, chỗ bắt đầu thuôn */
const LAYERS = [
  { n: 17, w: 0.045, lay: 0, up: 0.1, bend: 0.3, taper: 0.7 },
  { n: 9, w: 0.062, lay: 0.7, up: 0, bend: 1, taper: 0.5 },
  { n: 10, w: 0.027, lay: 1.25, up: 0.04, bend: 1.2, taper: 0.42 },
  { n: 5, w: 0.008, lay: 1.6, up: 0.03, bend: 1.4, taper: 0.34 },
];
/** tóc mai hai bên mặt: góc quanh đầu (độ, 0 là phía trước), nửa bề rộng, ngọn cách đỉnh đầu (m), độ nổi */
const SIDE = [[67, 0.0145, 0.325, 1.2], [60, 0.007, 0.27, 1.5], [76, 0.011, 0.30, 0.8]];
const ND = 14, NS = 40, E = [-1, -0.66, -0.33, 0, 0.33, 0.66, 1];

export function clumps({ S, NP, OY, H, low, top, read, at, bones }) {
  const V = [], N = [], T = [], D = [], J4 = [], W4 = [], X = []; let seed = 97; const rn = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const smooth = (path, from) => { for (let p = 0; p < 6; p++) for (let i = p < 2 ? 1 : from; i < path.length - 1; i++) for (let k = 0; k < 3; k++) path[i][k] = (path[i - 1][k] + 2 * path[i][k] + path[i + 1][k]) / 4; };
  /** Áp một điểm lên mặt sọ, giữ độ nổi của đường giữa lọn: các lớp không cắt nhau ở đỉnh đầu. */
  const polar = v => { const y = v.y - OY, z = v.z - CZ, d = Math.hypot(v.x, y, z); return [Math.atan2(v.x, z), Math.min(1, Math.acos(Math.max(-1, Math.min(1, y / d))) / (Math.PI / 2)), d]; }, skull = (A, k) => read(S, NP, A, k * (NP - 4)), P = new THREE.Vector3();
  /** path: [x, y, z, góc, góc nghiêng, chỗ trống ở đỉnh, bán kính]. */
  const ribbon = (path, w, taper, id, L, twist = 0) => {
    const m = path.length, o = V.length / 3, W = path.map(([, y, , A]) => bones(A, y)), K = E.length;
    path.forEach(([x, y, z, A0, p, room, ra, face], i) => { const A = face ?? A0;
      const u = i / (m - 1), hb = Math.min(w, room) * (L > 3 ? ss(0, 0.45, u) : 1) * Math.pow(1 - ss(taper, 1.02, u), 0.85) + 0.0002, B = new Map();
      for (const [k, h0] of [[i, 2], [i - 1, 1], [i + 1, 1]]) if (W[k]) for (const [bn, h] of W[k]) B.set(bn, (B.get(bn) ?? 0) + h * h0);
      const four = [...B].sort((q, r) => r[1] - q[1]).slice(0, 4), sum = four.reduce((q, r) => q + r[1], 0); while (four.length < 4) four.push([0, 0]);
      a.fromArray(path[Math.max(0, i - 1)]); b.fromArray(path[Math.min(m - 1, i + 1)]); const t = b.sub(a).normalize(), sp = Math.sin(p), cp = Math.cos(p);
      a.set(Math.sin(A) * sp, cp, Math.cos(A) * sp); c.crossVectors(t, a).normalize(); if (c.x * Math.cos(A) - c.z * Math.sin(A) < 0) c.negate(); // bề ngang luôn vuông góc với hướng lọn
      const q = twist * ss(0.55, 1, u); a.crossVectors(c, t).normalize(); if (a.x * Math.sin(A) * sp + a.y * cp + a.z * Math.cos(A) * sp < 0) a.negate();
      P.set(x, y, z); const [A1, k1, d1] = polar(P), up = y > OY ? d1 - skull(A1, k1) : 0, wrap = y > OY || L > 3 ? 1 : 1 - 0.85 * ss(0.3, 0.8, (OY - y) / H), Ac = Math.atan2(x, z - CZ), mid = y > OY ? 0 : at(Ac, y), rc = Math.hypot(x, z - CZ);
      for (const e of E) { const arch = (1 - e * e) * hb * (L > 3 ? 0.14 : 0.07 + 0.3 * ss(0.95, 1.57, p)) - e * e * hb * hb / (2 * Math.max(0.05, ra)) + q * e * hb;
        P.set(x + c.x * e * hb + a.x * arch, y + c.y * e * hb + a.y * arch, z + c.z * e * hb + a.z * arch);
        if (y <= OY) { const A2 = Math.atan2(P.x, P.z - CZ), d2 = Math.hypot(P.x, P.z - CZ), m2 = at(A2, y); if (mid && m2 && L < 4) { const want = rc * Math.max(0.8, Math.min(1.25, m2 / mid)) + 0.22 * ss(0, 0.25, (OY - y) / H) * hb * (1 - e * e), q2 = 1 + wrap * (want / d2 - 1); P.x *= q2; P.z = CZ + (P.z - CZ) * q2; } } else { const [A2, k2, d2] = polar(P), want = skull(A2, k2) + up + 0.1 * hb * (1 - e * e), q2 = 1 + wrap * (want / d2 - 1); P.set(P.x * q2, OY + (P.y - OY) * q2, CZ + (P.z - CZ) * q2); } V.push(P.x, P.y, P.z); N.push(a.x + c.x * e * 0.75, a.y + c.y * e * 0.75, a.z + c.z * e * 0.75); T.push(e, top - y, id, L + Math.min(0.999, u) * 0.99); D.push(t.x, t.y, t.z);
        for (const [bn, h] of four) { J4.push(bn); W4.push(h / sum); } } });
    for (let i = 0; i < m - 1; i++) for (let e = 0; e < K - 1; e++) { const s = o + i * K + e; X.push(s, s + K, s + K + 1, s, s + K + 1, s + 1); }
  };
  LAYERS.forEach((Y, L) => { for (let q = 0; q < Y.n; q++) {
    const e0 = Math.max(-1, Math.min(1, (q + 0.5 + (rn() - 0.5) * (L ? 0.5 : 0.1)) / Y.n * 2 - 1)), p0 = (1.5 + L * 1.2 + 2 * rn()) * RAD, edge = Math.abs(e0), y1 = low + H * (Y.up + 0.17 * edge ** 1.8 + (L ? 0.1 : 0.03) * rn()), id = rn(), ph = e0 * 3.1 + (rn() - 0.5) * 1.6, lift = Y.lay * 0.0075 + 0.004 * (L ? (q % 2) + rn() * 0.5 : 0), w = Y.w * (0.72 + 0.56 * rn()), path = [], draw = (L ? 0.2 + 0.12 * rn() : 0.14) + 0.2 * edge ** 2; let r = 0;
    for (let i = 0; i < NS; i++) {
      if (i < ND) { const p = p0 + (Math.PI / 2 - p0) * i / ND, k = p / (Math.PI / 2), A = (180 - e0 * (91 + 12 * (1 - ss(0.72, 1.02, k)) + 16 * (1 - ss(0.1, 0.5, k)))) * RAD, d = read(S, NP, A, k * (NP - 4)) + (L ? 0.003 : -0.007 + 0.009 * ss(0.8, 1, k)) + 0.003 * (1 - ss(0.05, 0.62, k)) - 0.003 * ss(0.55, 0.95, edge) * (1 - ss(0.45, 0.9, k)) + (L > 1 ? 0.009 * ss(0.55, 1, k) : 0) + lift * (0.25 + 0.4 * ss(0, 0.22, p - p0)); path.push([Math.sin(A) * Math.sin(p) * d, OY + Math.cos(p) * d, Math.cos(A) * Math.sin(p) * d + CZ, A, p, d * Math.sin(p) * [5, 4.3, 2.2, 1][L] / Y.n + (L ? 0.002 : 0.006), d]); r = d; continue; }
      const u = (i - ND) / (NS - 1 - ND), y = OY + (y1 - OY) * u, hang = ss(0.15, 0.9, u); let A = (180 - e0 * 91 * (1 - draw * ss(0.45, 1, u))) * RAD, d = at(A, y); for (let k = 0; !d && k < 24; k++) { A += (Math.PI - A) * 0.08; d = at(A, y); } if (!d) break; r += (d - r) * 0.6;
      A += Y.bend * (0.17 * hang * Math.sin(u * 6 + ph) + 0.1 * ss(0.7, 1, u) * Math.sin(ph * 2 + 1)); const ra = r + 0.002 + (L > 1 ? 0.009 + 0.004 * ss(0, 0.25, u) : 0) + lift * (0.65 + 0.35 * ss(0, 0.3, u)) + Y.bend * (hang * 0.011 * Math.sin(u * 6.4 + ph * 1.3 + 1) - 0.006 * ss(0.75, 1, u) * Y.lay) - 0.016 * edge * ss(0.6, 1, u); path.push([Math.sin(A) * ra, y, Math.cos(A) * ra + CZ, A, Math.PI / 2, 1, ra]);
    }
    if (path.length < ND + 8) continue; smooth(path, ND - 2); ribbon(path, w, Y.taper, id, L, (rn() - 0.5) * 0.7 * Y.bend);
  } });
  for (const s of [1, -1]) for (const [deg, w, end, lay] of SIDE) { // tóc mai: men theo thái dương rồi buông trước tai, uốn nhẹ vào cằm
    const id = rn(), path = [], M = 30, ph = rn() * 2 + s; let r = 0, x1 = 0, z1 = 0; for (let i = 0; i < M; i++) { const y = top - 0.03 - (end - 0.03) * i / (M - 1), k = Math.acos(Math.max(-1, Math.min(1, (y - OY) / 0.118))) / (Math.PI / 2), A = s * deg * RAD;
      if (y > OY) { const d = read(S, NP, A, Math.min(1, k) * (NP - 4)) + 0.003 + lay * 0.0025, p = Math.min(1, k) * Math.PI / 2; path.push([x1 = Math.sin(A) * Math.sin(p) * d, OY + Math.cos(p) * d, z1 = Math.cos(A) * Math.sin(p) * d + CZ, A, p, 1, d, s * 48 * RAD]); r = d; continue; }
      const u = (OY - y) / (OY - top + end), wave = Math.sin(u * 5.2 + ph * 0.3); path.push([x1 + s * (0.004 * wave - 0.017 * ss(0, 0.6, u)), y, z1 + 0.006 * Math.sin(u * 4.4 + ph * 0.5) + 0.012 * u, A, Math.PI / 2, 1, r, s * 48 * RAD]); }
    smooth(path, 2); ribbon(path, w, 0.4, id, 4, 0);
  }
  const g = new THREE.BufferGeometry(), F = (k, v, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(v, n)); F('position', V, 3); F('normal', N, 3); F('aToc', T, 4); F('aDoc', D, 3); F('skinWeight', W4, 4); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(J4, 4)); g.setIndex(X); g.normalizeNormals(); return g;
}

const lin = h => { const c = new THREE.Color(h); return `vec3(${c.r.toFixed(5)}, ${c.g.toFixed(5)}, ${c.b.toFixed(5)})`; };
/** Màu tóc dùng chung cho lọn và mái. T: hướng sợi trong hệ máy quay; e: vị trí ngang lọn; id: số của lọn; ao: chỗ khuất; vein: vân dọc. */
const SHADE = `
vec3 hairTone(vec3 n, vec3 T, vec3 v, float e, float id, float ao, float vein, float tip, float dy) {
  vec3 q = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse; float l = min(1., dot(q / max(diffuseColor.rgb, vec3(.02)), vec3(.3, .59, .11))), amb = .3 + .7 * smoothstep(.02, .6, l), sun = .4; vec3 up = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz), L = up, hue = vec3(1.);
  #if NUM_DIR_LIGHTS > 0
  L = directionalLights[0].direction; sun = dot(n, L); hue = directionalLights[0].color / max(.001, max(directionalLights[0].color.r, max(directionalLights[0].color.g, directionalLights[0].color.b)));
  #endif
  float lit = .55 * smoothstep(-.25, .1, sun) + .45 * smoothstep(.25, .7, sun); // ba bậc sáng, ranh mềm
  vec3 c = mix(${lin('#14131F')}, ${lin('#262334')}, lit) * (.92 + .34 * fract(id * 7.3)); c = mix(c, c * 1.28 + vec3(.002, .001, .005), tip);
  c *= mix(.42, 1., ao) * (.94 + .12 * vein);
  vec3 h = normalize(v + normalize(mix(up, L, .45))); // vòng sáng đi theo hướng lọn, đổi theo máy quay và mặt trời
  float a = dot(T, h) + .075 * (fract(id * 5.1) - .5) + .05 * (vein - .5), s = sqrt(max(0., 1. - a * a)), a2 = dot(T, h) + .34 + .1 * (fract(id * 3.7) - .5), s2 = sqrt(max(0., 1. - a2 * a2));
  float face = smoothstep(-.1, .45, dot(n, v));
  float turn = dot(n, v), at = .068 + .045 * dot(v, up) + .018 * dot(L, up) + .016 * turn + .010 * (fract(id * 5.1) - .5), len = .010 + .030 * vein * vein, ring = smoothstep(-.016 - len * .5, -.004, dy - at) * smoothstep(len, .0, dy - at - .002) * smoothstep(.0, .5, turn), soft = pow(s, 26.) * face, low = smoothstep(.5, 1., pow(s2, 60.)) * face * step(.45, fract(id * 9.7)); // vệt thứ hai nằm ở chỗ tóc phồng giữa lưng, chỉ vài lọn có
  float belly = smoothstep(.075 * (.4 + vein), .0, abs(dy - .41 - .12 * (fract(id * 6.1) - .5) - .06 * dot(v, up) - .03 * e)) * step(.55, fract(id * 9.7)) * smoothstep(.95, .2, abs(e - .15)) * smoothstep(.3, .9, turn); low = max(low * .35, belly);
  float mask = (1. - .75 * e * e) * (.35 + .65 * ao) * (.6 + .4 * lit);
  c = mix(c, ${lin('#514B69')}, clamp(.16 * soft, 0., 1.) * mask); c = mix(c, ${lin('#5a5390')}, .62 * low * (.3 + .7 * vein) * mask); c = mix(c, ${lin('#7670b4')}, .9 * ring * (.45 + .55 * vein) * mask);
  float f = pow(1. - clamp(dot(n, v), 0., 1.), 3.); c += f * hue * mix(vec3(.012, .011, .02), vec3(.20, .15, .12), clamp(dot(L, -v) * .5 + .5, 0., 1.) * smoothstep(-.1, .6, dot(n, L))) * ao; // viền nắng, rõ nhất khi ngược sáng
  return c * mix(vec3(1.), hue, .35) * amb * (gl_FrontFacing ? 1. : .38);
}
float hairVein(float x) { return .5 + .25 * sin(x * 11.) + .15 * sin(x * 27. + 1.3) + .1 * sin(x * 53. + .4); }
`;
/** hairTone cần reflectedLight và diffuseColor là biến toàn cục của hàm main, nên đổi chúng thành tham số. */
const fn = () => SHADE.replace('vec3 hairTone(vec3 n', 'vec3 hairTone_(ReflectedLight reflectedLight, vec4 diffuseColor, vec3 n') + '\n#define hairTone(a, b, c, d, e, f, g, h, i) hairTone_(reflectedLight, diffuseColor, a, b, c, d, e, f, g, h, i)\n';
/** Chất tóc của các lọn. */
export function clumpMaterial() {
  const m = new THREE.MeshLambertMaterial({ name: 'strand', toneMapped: false, color: '#ffffff', side: THREE.DoubleSide });
  m.onBeforeCompile = h => {
    h.vertexShader = h.vertexShader.replace('void main() {', 'attribute vec4 aToc; attribute vec3 aDoc; varying vec4 vToc; varying vec3 vDoc;\nvoid main() { vToc = aToc;').replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\nvDoc = normalMatrix * (skinMatrix * vec4(aDoc, 0.)).xyz;');
    h.fragmentShader = h.fragmentShader.replace('void main() {', 'varying vec4 vToc; varying vec3 vDoc;\n' + fn() + '\nvoid main() {').replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
  { float e = vToc.x, L = floor(vToc.w), u = vToc.w - L, v = hairVein(e * (L < 2. ? 1.6 : .8) + vToc.z * 9.), side = smoothstep(1., .55, abs(e)), ao = L < .5 ? .30 : mix(.45, 1., side); ao *= L < 1.5 ? .92 : 1.; ao *= mix(.72, 1., smoothstep(.0, .05, vToc.y));
    float rim = L > .5 ? smoothstep(.62, .80, vToc.x) * smoothstep(1., .9, vToc.x) * smoothstep(.1, .3, vToc.y) : 0.; // mép lọn bắt sáng, mép kia chìm vào bóng lọn bên cạnh
    ao *= L > .5 ? mix(mix(.85, .5, smoothstep(.10, .17, vToc.y)), 1., smoothstep(-1., -.55, vToc.x)) : 1.;
    reflectedLight.directDiffuse = (1. + .9 * rim) * mix(1., mix(.72, .34, smoothstep(.10, .17, vToc.y)), L > .5 && L < 3.5 ? smoothstep(.80, .93, abs(vToc.x)) * smoothstep(.03, .10, vToc.y) : 0.) * hairTone(normal, normalize(vDoc), normalize(vViewPosition), e, vToc.z, ao, v, smoothstep(.55, 1., u), vToc.y); reflectedLight.indirectDiffuse = vec3(0.); }`);
  }; m.customProgramCacheKey = () => 'hair-clump'; return m;
}
/** Lớp mái có sẵn: giữ nguyên đường mái và nét vẽ, chỉ đổi sang cùng màu, cùng vòng sáng với các lọn. */
export function bangMaterial(src, geo) {
  const m = new THREE.MeshLambertMaterial({ name: 'bang-lon', toneMapped: false, color: '#ffffff', map: src.map, transparent: true, depthWrite: true, alphaTest: 0.04, side: THREE.DoubleSide });
  const P = geo.attributes.position; let top = -9; for (let i = 0; i < P.count; i++) top = Math.max(top, P.getY(i));
  m.onBeforeCompile = h => { h.vertexShader = h.vertexShader.replace('void main() {', `varying float vCao;\nvoid main() { vCao = ${(top + 0.012).toFixed(4)} - position.y;`); h.fragmentShader = h.fragmentShader.replace('void main() {', 'varying float vCao;\n' + fn() + '\nvoid main() {').replace('#include <map_fragment>', '#include <map_fragment>\nfloat bangK = dot(diffuseColor.rgb, vec3(.3, .59, .11)); diffuseColor.rgb = vec3(1.);').replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
  { vec3 v = normalize(vViewPosition), d = normalize((viewMatrix * vec4(0., -1., 0., 0.)).xyz), T = normalize(d - normal * dot(d, normal)); float k = smoothstep(.004, .055, bangK);
    vec3 c = hairTone(normal, T, v, 0., .46, mix(.35, 1., k), mix(.15, .85, k), 0., vCao); reflectedLight.directDiffuse = c; reflectedLight.indirectDiffuse = vec3(0.); }`); }; m.customProgramCacheKey = () => 'hair-bang'; return m;
}

// Cỏ và lúa bằng lá thật (mỗi lá là một dải cong thuôn nhọn), không dùng tấm ảnh dựng đứng.
// Chỉ gieo quanh người đi theo ô; ô khuất tầm mắt không gửi lên card đồ họa. Mép vùng gieo lùn dần nên không thấy lá bật ra.
import { UNSEEN } from './wet.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng, rampTexture, uTime, cloudShade } from './anime.js';

/** Chỗ người chơi đứng, để cỏ rạp quanh chân. */
export const uFoot = { value: new THREE.Vector3(0, -99, 0) };

/** Một khóm: n lá mọc trong vòng bán kính spread. seg: số đốt (1 là một tam giác), lean: độ ngả, droop: ngọn cong xuống. */
export function clump({ n, h, w, spread, seg = 2, lean = 0.5, droop = 0.25, seed = 7, vary = 0.45, ear = 0 }) {
  const r = rng(seed * 7919 + 13), pos = [], nor = [], at = [], idx = [];
  for (let i = 0; i < n; i++) {
    const a = r() * 6.283, d = Math.sqrt((i + 0.5) / n) * spread, x = Math.cos(a) * d, z = Math.sin(a) * d, H = h * (1 - vary + vary * 2 * r() * (1 - d / spread * 0.35)), W = w * (0.75 + r() * 0.5);
    const dir = a + (r() - 0.5) * 2.2, L = H * lean * (0.35 + r() * 0.9), face = r() * 6.283, fx = Math.cos(face), fz = Math.sin(face), base = pos.length / 3, tone = r(), grain = ear && r() < ear;
    for (let s = 0; s <= seg; s++) {
      const t = s / seg, y = H * (t - droop * t * t * (grain ? 1.6 : 1)), o = L * t * t, hw = s === seg ? 0 : W / 2 * (1 - t * 0.55), cx = x + Math.cos(dir) * o, cz = z + Math.sin(dir) * o;
      for (const k of s === seg ? [0] : [-1, 1]) { pos.push(cx + fx * hw * k, y, cz + fz * hw * k); nor.push(Math.cos(dir) * 0.25 + fz * k * 0.3, 1, Math.sin(dir) * 0.25 - fx * k * 0.3); at.push(t, tone, grain ? 1 : 0); }
    }
    for (let s = 0; s < seg; s++) { const q = base + s * 2; if (s === seg - 1) idx.push(q, q + 1, q + 2); else idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aB', new THREE.Float32BufferAttribute(at, 3)); g.setIndex(idx); return g;
}

/** Gió thổi thành luồng chạy qua cánh đồng: có đợt mạnh đợt nhẹ, cả vùng cùng rạp rồi đứng lên. */
const GUST = `float gust(vec2 p) { float a = sin(dot(p, vec2(.21, .13)) - uTime * 1.25), b = sin(dot(p, vec2(.53, -.24)) - uTime * 1.9 + a); return .55 + .45 * a * .7 + .3 * b; }`;

/** Chất liệu lá. fade [a, b]: từ a tới b mét lá lùn dần; from [a, b]: gần hơn a thì chưa mọc (lớp xa nhường lớp gần). */
export function bladeMat({ root = 0.6, tip = '#cfd89a', tipK = 0.34, sway = 0.34, fade = [9, 13], from = null, ear = '#ffe58a', thick = 1 }) {
  const m = new THREE.MeshToonMaterial({ color: '#ffffff', gradientMap: rampTexture, side: THREE.DoubleSide });
  m.onBeforeCompile = s => {
    cloudShade(s, true); Object.assign(s.uniforms, { uFoot, uTip: { value: new THREE.Color(tip) }, uEar: { value: new THREE.Color(ear) } });
    s.vertexShader = `attribute vec3 aB; varying vec3 vB; varying float vG; uniform float uTime; uniform vec3 uFoot; ${GUST}\n` + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vB = aB; vec3 at = instanceMatrix[3].xyz; float d = distance(at.xz, cameraPosition.xz), k = 1. - smoothstep(${fade[0].toFixed(1)}, ${fade[1].toFixed(1)}, d)${from ? ` * 1.; k *= smoothstep(${from[0].toFixed(1)}, ${from[1].toFixed(1)}, d)` : ''};
      transformed.y *= k; transformed.xz *= mix(.6, 1., k);
      `).replace('#include <project_vertex>', `
      vec4 mvPosition = instanceMatrix * vec4(transformed, 1.); { float up = aB.x * aB.x * length(instanceMatrix[1].xyz) * k, g = gust(at.xz); vG = g;
        mvPosition.xz += vec2(.86, .5) * up * ${sway.toFixed(3)} * g + vec2(sin(uTime * 3.1 + at.x * 5. + aB.y * 6.), cos(uTime * 2.7 + at.z * 5. + aB.y * 9.)) * up * .035; mvPosition.y -= up * ${(sway * 0.35).toFixed(3)} * g * .4;
        vec2 f = mvPosition.xz - uFoot.xz; float near = length(f), push = smoothstep(.62, .12, near) * step(abs(at.y - uFoot.y), .7) * aB.x; mvPosition.xz += f / max(near, .05) * push * .2; mvPosition.y -= push * .16; }
      mvPosition = modelViewMatrix * mvPosition; gl_Position = projectionMatrix * mvPosition;`);
    s.fragmentShader = `varying vec3 vB; varying float vG; uniform vec3 uTip, uEar;\n` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 c = diffuseColor.rgb; c *= mix(${root.toFixed(2)}, 1.06, smoothstep(0., .75, vB.x)) * (.9 + .2 * vB.y); c = mix(c, uTip * (.55 + .6 * c.g), vB.x * vB.x * ${tipK.toFixed(2)} * (.6 + .55 * vG)); c = mix(c, uEar, vB.z * smoothstep(.45, .8, vB.x)); diffuseColor.rgb = c; }`)
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);');
  };
  m.customProgramCacheKey = () => ['blade', root, tip, tipK, sway, fade, from, ear].join(); return m;
}

const eye = new THREE.Frustum(), proj = new THREE.Matrix4(), box = new THREE.Box3(), dummy = new THREE.Object3D();
/** Một lớp lá gieo quanh người đi. seed(i, j, q, put): gieo ô (i, j) bằng bộ số q, put(x, y, z, góc, cỡ, màu). */
export class Sward {
  constructor(root, { geo, mat, cell, n, per, seed, active = () => true }) {
    Object.assign(this, { cell, n, per, seed, active }); this.half = (n - 1) / 2; this.slots = Array.from({ length: n * n }, () => ({ k: '', c: 0, lo: 0, hi: 0, m: new Float32Array(per * 16), col: new Float32Array(per * 3) }));
    const o = this.mesh = new THREE.InstancedMesh(geo, mat, n * n * per); o.layers.set(UNSEEN); o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * n * per * 3), 3); o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.instanceColor.setUsage(THREE.DynamicDrawUsage); o.frustumCulled = false; o.receiveShadow = true; o.count = 0; root.add(o);
  }
  update(x, z, camera) {
    const { cell, n, half, per } = this, ci = Math.floor(x / cell), cj = Math.floor(z / cell); let fresh = 0;
    if (!this.active(x, z)) { this.mesh.count = 0; this.look = null; return; } if (Math.hypot(x - this.x, z - this.z) > cell * 2) this.look = null; this.x = x; this.z = z;
    for (let i = ci - half; i <= ci + half; i++) for (let j = cj - half; j <= cj + half; j++) {
      const s = this.slots[(((i % n) + n) % n) * n + (((j % n) + n) % n)], k = i + ',' + j; if (s.k === k || fresh > 3 && this.look) continue; s.k = k; s.i = i; s.j = j; s.c = 0; s.lo = 1e9; s.hi = -1e9; fresh++;
      const q = rng(Math.abs(i * 7919 + j * 104729) % 2147483000 + 11); q();
      this.seed(i, j, q, (px, y, pz, a, size, color, tall = 1) => { if (s.c >= per) return; dummy.position.set(px, y, pz); dummy.rotation.set(0, a, 0); dummy.scale.set(size, size * tall, size); dummy.updateMatrix(); dummy.matrix.toArray(s.m, s.c * 16); color.toArray(s.col, s.c * 3); s.c++; s.lo = Math.min(s.lo, y); s.hi = Math.max(s.hi, y); });
    }
    const e = camera.matrixWorld.elements, L = this.look; if (!fresh && L && L[0] * e[8] + L[1] * e[9] + L[2] * e[10] > 0.996 && Math.hypot(L[3] - e[12], L[4] - e[13], L[5] - e[14]) < 0.7) return; this.look = [e[8], e[9], e[10], e[12], e[13], e[14]];
    proj.copy(camera.projectionMatrix); proj.elements[0] *= 0.8; proj.elements[5] *= 0.8; eye.setFromProjectionMatrix(proj.multiply(camera.matrixWorldInverse.copy(camera.matrixWorld).invert()));
    let c = 0; const M = this.mesh.instanceMatrix, K = this.mesh.instanceColor; for (const s of this.slots) { if (!s.c || Math.abs(s.i - ci) > half || Math.abs(s.j - cj) > half) continue; box.min.set(s.i * cell - 0.5, s.lo - 0.3, s.j * cell - 0.5); box.max.set((s.i + 1) * cell + 0.5, s.hi + 1, (s.j + 1) * cell + 0.5); if (!eye.intersectsBox(box)) continue; M.array.set(s.c === per ? s.m : s.m.subarray(0, s.c * 16), c * 16); K.array.set(s.c === per ? s.col : s.col.subarray(0, s.c * 3), c * 3); c += s.c; }
    this.mesh.count = c; for (const [b, w] of [[M, 16], [K, 3]]) { b.clearUpdateRanges(); b.addUpdateRange(0, c * w); b.needsUpdate = true; }
  }
}

/** Bông hoa có cánh thật: cuống, hai lá, 5 tới 8 cánh chụm hình chén quanh nhụy. */
export function flower({ petals = 6, r = 0.075, cup = 0.45, h = 0.34, seed = 1, heads = 1, leaf = true }) {
  const parts = [], q = rng(seed * 331 + 5), tint = (g, c, k) => { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set(c, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.setAttribute('aP', new THREE.BufferAttribute(new Float32Array(n).fill(k), 1)); return g; };
  const tri = (pts, idx) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(), 3)); g.setIndex(idx); const n = new Float32Array(pts.length * 3); for (let i = 0; i < pts.length; i++) n[i * 3 + 1] = 1; g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); return g; };
  for (let b = 0; b < heads; b++) {
    const a0 = q() * 6.28, off = heads > 1 ? 0.07 + q() * 0.05 : 0, X = Math.cos(a0) * off, Z = Math.sin(a0) * off, H = h * (0.75 + q() * 0.35), tx = (q() - 0.5) * 0.7, tz = 0.3 + q() * 0.3, R = r * (0.85 + q() * 0.3);
    parts.push(tint(tri([[X - 0.004, 0, Z], [X + 0.004, 0, Z], [X, H, Z]], [0, 1, 2]), [0.3, 0.56, 0.22], 0));
    if (leaf) for (const s of [-1, 1]) parts.push(tint(tri([[X, 0, Z], [X + s * 0.035, H * 0.35, Z + 0.02], [X + s * 0.09, H * 0.42, Z + 0.03]], [0, 1, 2]), [0.36, 0.64, 0.26], 0));
    const T = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(tz, 0, tx)).setPosition(X, H, Z);
    for (let i = 0; i < petals; i++) { const a = i / petals * 6.283 + a0, w = Math.PI / petals * 1.12, P = (ang, d, y) => [Math.cos(ang) * d, y, Math.sin(ang) * d], up = cup * R; const g = tri([P(a, R * 0.14, 0), P(a - w, R * 0.68, up * 0.72), P(a + w, R * 0.68, up * 0.72), P(a, R, up)], [0, 1, 2, 1, 3, 2]); tint(g, [1, 1, 1], 1); const c = g.attributes.color; c.setXYZ(0, 0.72, 0.62, 0.66); c.setXYZ(3, 1.08, 1.08, 1.08); parts.push(g.applyMatrix4(T)); }
    parts.push(tint(tri([[R * 0.24, R * 0.16, 0], [-R * 0.12, R * 0.16, R * 0.21], [-R * 0.12, R * 0.16, -R * 0.21], [0, R * 0.3, 0]], [0, 3, 1, 1, 3, 2, 2, 3, 0]), [1, 0.78, 0.2], 0).applyMatrix4(T));
  }
  return mergeGeometries(parts, false);
}
/** Màu cánh lấy từ màu từng bông, cuống và nhụy giữ màu riêng. */
export function flowerMat() {
  const m = new THREE.MeshToonMaterial({ gradientMap: rampTexture, side: THREE.DoubleSide, vertexColors: true });
  m.onBeforeCompile = s => { cloudShade(s, true); s.vertexShader = `attribute float aP; uniform float uTime; ${GUST}\n` + s.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n#ifdef USE_INSTANCING_COLOR\nvColor.rgb = mix(color.rgb, vColor.rgb, aP);\n#endif').replace('#include <begin_vertex>', `#include <begin_vertex>
      { vec2 p = instanceMatrix[3].xz; float g = gust(p); transformed.x += position.y * position.y * (.45 * g + .12 * sin(uTime * 3. + p.x * 7.)); transformed.z += position.y * position.y * .25 * sin(uTime * 2.4 + p.y * 6.); }`);
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);'); };
  m.customProgramCacheKey = () => 'flower3d'; return m;
}

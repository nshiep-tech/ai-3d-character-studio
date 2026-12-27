// Khối tự nhiên cho cảnh: đá tảng mòn cạnh, đảo, chim biển. Tất cả bo tròn, không còn mặt hộp.
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng, uTime, rampTexture } from './anime.js';

const C = c => new THREE.Color(c), step = THREE.MathUtils.smoothstep;
/** Đá tảng: khối cầu bị nhiều mặt phẳng ngẫu nhiên vạt bớt rồi làm mềm; đỉnh bám rêu nhạt. */
export function boulder(seed, detail = 2, moss = 0.5) {
  const r = rng(seed * 101 + 7); let g = new THREE.IcosahedronGeometry(1, detail); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g, 1e-4);
  const cut = Array.from({ length: 13 }, () => [new THREE.Vector3(r() * 2 - 1, r() * 1.8 - 0.8, r() * 2 - 1).normalize(), 0.6 + r() * 0.24]), p = g.attributes.position, v = new THREE.Vector3(), col = [];
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); for (const [n, d] of cut) { const o = v.dot(n) - d; if (o > 0) v.addScaledVector(n, -o * 0.88); } v.multiplyScalar(1 + 0.05 * Math.sin(v.x * 9 + seed) * Math.sin(v.y * 11) * Math.sin(v.z * 8)); p.setXYZ(i, v.x * 1.15, v.y * 1.25, v.z * 1.15); }
  g.computeVertexNormals(); const n = g.attributes.normal, green = C('#b9d49a'); for (let i = 0; i < p.count; i++) { const k = 0.66 + 0.34 * step(p.getY(i), -0.7, 0.8) + 0.05 * Math.sin(p.getY(i) * 13 + p.getX(i) * 3), c = new THREE.Color(k, k, k * 1.03).lerp(green, moss * step(n.getY(i), 0.72, 0.95)); col.push(c.r, c.g, c.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g;
}
/** Đảo nhỏ: chân đá, sườn cây rậm lô xô. */
export function island(rad, h, seed) {
  const NA = 72, NR = 22, pos = [], col = [], idx = [], S = (a, k, q) => Math.sin(a * k + seed * q);
  for (let j = 0; j <= NR; j++) for (let i = 0; i <= NA; i++) { const u = j / NR, a = i / NA * 6.2832, e = 1 + 0.16 * S(a, 2, 1) + 0.09 * S(a, 5, 3) + 0.04 * S(a, 13, 2), bump = 1 + 0.1 * Math.sin(a * 17 + u * 21) * Math.sin(u * 27 + seed) * Math.min(1, u * 4), hill = 0.72 * Math.exp(-((u / 0.52) ** 2)) + 0.4 * Math.exp(-(((u * Math.cos(a - seed) - 0.42) / 0.26) ** 2 + ((u * Math.sin(a - seed)) / 0.34) ** 2)), y = u === 1 ? -0.12 : hill * bump * (1 - u ** 8) + 0.05 * step(1 - u, 0, 0.1);
    pos.push(Math.sin(a) * u * rad * e, y * h, Math.cos(a) * u * rad * e); const c = C('#8f97a4').lerp(C('#5f9a72'), step(y, 0.04, 0.12)).lerp(C('#8cc07a'), step(y, 0.3, 0.8)); c.multiplyScalar(0.94 + 0.08 * Math.sin(a * 31 + u * 40)); col.push(c.r, c.g, c.b); }
  for (let j = 0; j < NR; j++) for (let i = 0; i < NA; i++) { const k = j * (NA + 1) + i; idx.push(k, k + NA + 1, k + 1, k + 1, k + NA + 1, k + NA + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/** Mòng biển sải cánh khoảng 1,6 m: thân thon, cánh cong hai khúc, đầu cánh đen. Đầu hướng +Z. */
export function gullGeometry() {
  const pos = [], col = [], idx = [], add = (f, nu, nv, paint) => { const o = pos.length / 3; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { pos.push(...f(i / nu, j / nv)); const c = C(paint(i / nu, j / nv)); col.push(c.r, c.g, c.b); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = o + j * (nu + 1) + i; idx.push(k, k + 1, k + nu + 1, k + 1, k + nu + 2, k + nu + 1); } };
  const rad = t => 0.085 * Math.sin(Math.PI * Math.min(1, t * 0.93 + 0.05)) ** 0.75 * (t > 0.78 ? 1 - (t - 0.78) * 1.6 : 1);
  add((s, t) => [Math.cos(s * 6.2832) * rad(t), Math.sin(s * 6.2832) * rad(t) * 0.92 + (t > 0.75 ? (t - 0.75) * 0.12 : 0), -0.33 + t * 0.66], 10, 14, () => '#ffffff');
  add((s, t) => { const q = 0.017 * (1 - t); return [Math.cos(s * 6.2832) * q, 0.028 + Math.sin(s * 6.2832) * q - t * 0.012, 0.31 + t * 0.085]; }, 6, 2, () => '#f2b33d');
  add((s, t) => [(s - 0.5) * (0.07 + 0.15 * t), 0.012, -0.27 - t * 0.17 + 0.03 * (2 * s - 1) ** 2], 6, 2, () => '#ffffff');
  for (const e of [-1, 1]) add((s, t) => { const c = 0.235 * (1 - 0.35 * s) * Math.sqrt(1 - s ** 3 * 0.985), lead = 0.13 + 0.13 * Math.sin(Math.PI * Math.min(1, s * 1.25)) * 0.7 - 0.3 * Math.max(0, s - 0.45) ** 1.3; return [e * (0.05 + s * 0.78), 0.035 + 0.03 * Math.sin(Math.PI * t) * (1 - s), lead - c * t]; }, 14, 4, (s, t) => (s > 0.86 ? '#454b5c' : t > 0.8 ? '#ffffff' : '#c3cfdd'));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/** Vỗ cánh ngay trên card đồ họa: vỗ vài nhịp rồi lượn, mỗi con một pha. */
export function gullMaterial() {
  const m = new THREE.MeshToonMaterial({ vertexColors: true, side: THREE.DoubleSide, gradientMap: rampTexture, emissive: '#ffffff', emissiveIntensity: 0.22 });
  m.onBeforeCompile = s => { s.uniforms.uTime = uTime; s.vertexShader = 'uniform float uTime; attribute float ph;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    float w = max(0., abs(position.x) - .05), go = smoothstep(.1, .6, sin(uTime * .45 + ph * 3.)), a = sin(uTime * 8. + ph * 5.) * go, b = sin(uTime * 8. + ph * 5. - .9) * go;
    transformed.y += w * (.2 + a * .55) + max(0., w - .33) * (-.42 + b * .75); transformed.x *= 1. - .1 * abs(a); transformed.y -= a * .03;`); };
  m.customProgramCacheKey = () => 'world-gull'; return m;
}

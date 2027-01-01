// Lọn tóc mảnh phủ ngoài khối tóc dài: mỗi lọn sáng tối khác nhau, có vòng bóng trên đỉnh, đuôi tách rời. Cùng cách với kiểu Tóc dài của trang "Đầu nhân vật 3D".
import * as THREE from 'three';
const NA = 90, DY = 0.012, CZ = -0.012, ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
let strandMap = null;
/** Bốn kiểu sợi trong một ảnh: trắng trong suốt, đầu và đuôi tơi ra. */
function sheet() {
  if (strandMap) return strandMap; const W = 256, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); let s = 5; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let k = 0; k < 4; k++) for (let i = 0; i < 26; i++) { const x = k * 64 + 8 + r() * 48, a = r() * 0.06, b = 0.72 + r() * 0.28, v = 150 + r() * 105 | 0, e = (r() - 0.5) * 14; g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = 1.6 + r() * 3.4; g.beginPath(); g.moveTo(x, a * H); g.quadraticCurveTo(x + e * 0.3, H * 0.5, k * 64 + 32 + (x - k * 64 - 32) * 0.8 + e, b * H); g.stroke(); }
  const t = strandMap = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 8; return t;
}
/** hair: lưới tóc dài (có xương), lúc nhân vật đang ở thế gốc. n: số lọn. Trả về một lưới dùng chung bộ xương, một lần vẽ. */
export function strands(hair, root, n = 420) {
  root.updateMatrixWorld(true); const back = root.matrixWorld.clone().invert(), P = hair.geometry.attributes.position, SI = hair.geometry.attributes.skinIndex, SW = hair.geometry.attributes.skinWeight, v = new THREE.Vector3(), pts = []; let top = -9, low = 9;
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); hair.applyBoneTransform(i, v); v.applyMatrix4(hair.matrixWorld).applyMatrix4(back); pts.push(v.x, v.y, v.z); top = Math.max(top, v.y); low = Math.min(low, v.y); }
  // bán kính ngoài cùng của khối tóc theo góc quanh đầu và độ cao, kèm đỉnh gần nhất để mượn trọng số xương
  const NY = Math.ceil((top - low) / DY) + 2, R = new Float32Array(NA * NY), I0 = new Int32Array(NA * NY).fill(-1), cell = (x, y, z) => [((Math.round(Math.atan2(x, z) / (2 * Math.PI) * NA) % NA) + NA) % NA, Math.round((y - low) / DY)];
  for (let i = 0; i < P.count; i++) { const x = pts[i * 3], y = pts[i * 3 + 1], z = pts[i * 3 + 2] - CZ, [a, j] = cell(x, y, z), d = Math.hypot(x, z), k = j * NA + a; if (d > R[k]) { R[k] = d; I0[k] = i; } }
  const R2 = new Float32Array(NA * NY); for (let j = 0; j < NY; j++) for (let a = 0; a < NA; a++) { let m = 0, w = 0; for (let u = -2; u <= 2; u++) for (let t = -2; t <= 2; t++) { const q = R[Math.min(NY - 1, Math.max(0, j + u)) * NA + (a + t + NA) % NA]; if (q) { const k = 1 / (1 + u * u + t * t); m += q * k; w += k; } } R2[j * NA + a] = w > 0.9 ? Math.max(m / w, R[j * NA + a] * 0.985) : 0; }
  const near = (a, j) => { for (let d = 0; d < 9; d++) for (let u = -d; u <= d; u++) for (let t = -d; t <= d; t++) { const J = j + u; if (J < 0 || J >= NY) continue; const k = I0[J * NA + (a + t + NA) % NA]; if (k >= 0) return k; } return 0; };
  const at = (a, y) => { const f = ((a / (2 * Math.PI) * NA) % NA + NA) % NA, g = Math.min(NY - 1.001, Math.max(0, (y - low) / DY)), i = Math.floor(f), j = Math.floor(g), s = f - i, t = g - j, G = (J, A) => R2[J * NA + A % NA], q = [G(j, i), G(j, i + 1), G(j + 1, i), G(j + 1, i + 1)]; return q.some(x => !x) ? Math.max(...q) * (q.filter(Boolean).length > 1 ? 1 : 0) : (q[0] * (1 - s) + q[1] * s) * (1 - t) + (q[2] * (1 - s) + q[3] * s) * t; };
  const V = [], N = [], UV = [], C = [], X = [], J4 = [], W4 = []; let seed = 23; const rn = () => (seed = seed * 16807 % 2147483647) / 2147483647, NS = 18, body = new THREE.Color('#4f3d54'), cool = new THREE.Color('#6f6388'), warm = new THREE.Color('#8d6680'), c = new THREE.Color(), H = top - low;
  for (let q = 0; q < n; q++) {
    const side = rn() < 0.5 ? -1 : 1, a0 = (98 + 82 * rn() ** 0.85) * Math.PI / 180, lay = rn(), y0 = top - 0.012 - 0.1 * rn() ** 2, y1 = low + H * (0.02 + 0.3 * rn() ** 1.6), ph = rn() * 6.28, path = []; let a = a0, r = at(side * a, y0);
    for (let i = 0; i < NS; i++) { const u = i / (NS - 1), y = y0 + (y1 - y0) * u, hang = ss(0.3, 0.8, u); let d = at(side * a, y); for (let k = 0; !d && k < 20 && a < Math.PI; k++) { a += 0.05; d = at(side * a, y); } if (!d) break; r = i ? r + (d - r) * 0.55 : d; const A = side * (a + 0.05 * hang * Math.sin(u * 7 + ph)), ra = Math.max(r, d * 0.99) + 0.0022 + lay * 0.007 + hang * 0.006 * Math.sin(u * 9 + ph) + 0.014 * lay * ss(0.82, 1, u); path.push([Math.sin(A) * ra, y, Math.cos(A) * ra + CZ, A]); }
    if (path.length < 8) continue; for (let p = 0; p < 2; p++) for (let i = 1; i < path.length - 1; i++) for (let k = 0; k < 3; k++) path[i][k] = (path[i - 1][k] + 2 * path[i][k] + path[i + 1][k]) / 4;
    const w = 0.0045 + 0.0055 * rn(), k4 = Math.floor(rn() * 4), tone = 0.45 + 1.5 * rn() ** 2, o = V.length / 3, m = path.length, tint = rn();
    path.forEach(([x, y, z, A], i) => { const u = i / (m - 1), b = w * (0.65 + 0.35 * Math.sin(Math.PI * u)) * (1 - 0.7 * ss(0.72, 1, u)), ring = Math.exp(-(((top - y - 0.095) / 0.024) ** 2)), sheen = Math.exp(-(((top - y - 0.34 - 0.03 * Math.sin(ph)) / 0.06) ** 2)); c.copy(body).lerp(tint < 0.5 ? cool : warm, 0.25 + 0.5 * lay).multiplyScalar(tone * (1 + 1.5 * ring + 1.1 * sheen));
      const [ga, gj] = cell(x, y, z - CZ), h = near(ga, Math.min(NY - 1, Math.max(0, gj))); for (const e of [-1, 0, 1]) { V.push(x + Math.cos(A) * e * b, y, z - Math.sin(A) * e * b); N.push(Math.sin(A) + Math.cos(A) * e * 0.35, 0.18, Math.cos(A) - Math.sin(A) * e * 0.35); UV.push((k4 + 0.5 + e * 0.46) / 4, 0.02 + u * 0.97); C.push(c.r, c.g, c.b); J4.push(SI.getX(h), SI.getY(h), SI.getZ(h), SI.getW(h)); W4.push(SW.getX(h), SW.getY(h), SW.getZ(h), SW.getW(h)); } });
    for (let i = 0; i < m - 1; i++) for (let e = 0; e < 2; e++) { const s = o + i * 3 + e; X.push(s, s + 3, s + 4, s, s + 4, s + 1); }
  }
  // trọng số trơn dọc từng lọn để không gãy khúc khi bay
  const g = new THREE.BufferGeometry(), F = (k, a, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); F('position', V, 3); F('normal', N, 3); F('uv', UV, 2); F('color', C, 3); F('skinWeight', W4, 4); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(J4, 4)); g.setIndex(X); g.normalizeNormals();
  const mat = new THREE.MeshLambertMaterial({ name: 'strand', map: sheet(), emissive: '#241a30', emissiveMap: sheet(), emissiveIntensity: 0.5, vertexColors: true, side: THREE.DoubleSide, alphaTest: 0.35, alphaToCoverage: true }), o = new THREE.SkinnedMesh(g, mat); o.name = 'lọn tóc'; o.frustumCulled = false; root.add(o); o.updateMatrixWorld(true); o.bind(new THREE.Skeleton(hair.skeleton.bones), o.matrixWorld); return o;
}

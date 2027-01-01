// Trang phục Việt cho dân làng: áo dài, áo bà ba, khăn đóng, nón lá, khăn rằn, giỏ cói. Ghi đè lên đồ mặc trong cast.js và roles.js.
import * as THREE from 'three';
/** Áo dài: áo và tà cùng màu, quần lụa dài. Áo bà ba: áo dài tay, quần sẫm. */
const dai = (c, quan = '#fbf7f2') => ({ top: 'shirt', shirt: c, topC: undefined, skirt: quan, legs: 'pants', bottom: undefined, bow: 'off', dai: true }), baba = (c, quan = '#2b2830') => ({ top: 'shirt', shirt: c, topC: undefined, skirt: quan, legs: 'pants', bottom: undefined, bow: 'off' });
export const VIET = {
  ngoc: [dai('#ffffff'), ['bag']], thu: [dai('#ffffff'), ['bag']], vy: [dai('#f4f8ff'), ['bag', 'nonla']], // nữ sinh áo dài trắng
  dao: [dai('#f2a0b8'), []], chau: [dai('#bfe0f4'), []], thanh: [dai('#8a5a3c', '#e8dcc8'), []], nga: [dai('#d8485a'), ['gio', 'man']], lanh: [dai('#c9a0d8'), ['man']], phuong: [dai('#3f8a7a'), ['gio']],
  tuan: [dai('#2f4a8a'), ['khandong']], tho: [dai('#3a3a44'), ['khandong']],
  cuc: [baba('#a890c0'), ['nonla', 'apron']], tu: [baba('#8a5a78'), ['nonla', 'khanran']], van: [baba('#c8b89a'), ['khanran']], sen: [baba('#e88aa6'), ['nonla', 'apron']], thuy: [baba('#7fb8a0'), ['gio', 'nonla']], hoa: [baba('#f2c879'), ['apron', 'khanran']],
  tai: [baba('#6a5a4a'), ['nonla', 'khanran']], loc: [baba('#4a6a8a'), ['apron', 'khanran']], bay: [baba('#3a3a44'), ['nonla', 'khanran']], nam5: [baba('#7a5a44'), ['khanran']], tam: [baba('#8a8a6a'), ['nonla']], muoi: [baba('#f4ecd8'), ['apron', 'nonla']],
};
export const dress = f => { const o = VIET[f.id]; if (o) { f.wear = { ...f.wear, ...o[0] }; f.gear = o[1]; } return f; };
/** Người sinh thêm: chừng một nửa mặc đồ Việt, chọn theo số thứ tự nên máy nào cũng giống nhau. */
export function dressNew(f, k) {
  if (f.years < 13 || k % 4 > 1) return f; const old = f.years > 40, D = ['#ffffff', '#f2a0b8', '#bfe0f4', '#f2d27a', '#a8d0b0', '#c9a0d8'], B = ['#6a5a4a', '#4a6a8a', '#8a5a78', '#7fb8a0', '#3a3a44', '#a87a5a'], n = (k >> 2) % 6, lady = f.sex === 'f' && (!old || n % 2);
  f.wear = { ...f.wear, ...(lady ? dai(f.years < 19 ? '#ffffff' : D[n]) : f.years < 19 ? {} : baba(B[n])) }; f.gear = lady ? (n % 2 ? ['nonla'] : []) : f.years < 19 ? [] : [['nonla'], ['khanran'], ['nonla', 'khanran']][n % 3]; return f;
}
/** Áo dài: thân áo ôm eo liền một mảnh từ ngực xuống hông, rồi xẻ thành hai tà trước sau; cổ đứng. Thân đi theo da gần nhất, tà đi theo hông, đùi, cẳng chân nên bước đi, ngồi xuống đều rủ theo. */
const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, made = new WeakMap();
/** Dáng thân áo theo độ cao: [y, nửa bề ngang, mặt trước, mặt sau]. */
const CUT = [[1.19, 0.094, 0.116, -0.05], [1.165, 0.113, 0.131, -0.066], [1.13, 0.114, 0.135, -0.07], [1.09, 0.112, 0.134, -0.075], [1.05, 0.116, 0.133, -0.087], [1.01, 0.129, 0.132, -0.103], [0.97, 0.144, 0.131, -0.114], [0.92, 0.161, 0.131, -0.123], [0.86, 0.17, 0.136, -0.128], [0.7, 0.175, 0.15, -0.134], [0.26, 0.188, 0.156, -0.15]];
const cut = y => { let i = 1; while (i < CUT.length - 1 && CUT[i][0] > y) i++; const a = CUT[i - 1], b = CUT[i], t = Math.max(0, Math.min(1, (a[0] - y) / (a[0] - b[0]))); return [1, 2, 3].map(k => a[k] + (b[k] - a[k]) * t); };
/** Vạt áo sơ mi nằm gọn bên trong thân áo dài. */
export function fitted(p) { if (p.y > 1.165 || Math.abs(p.x) > 0.19) return; const [w, f, b] = cut(p.y), c = (f + b) / 2, d = (f - b) / 2, e = Math.hypot(p.x / w, (p.z - c) / d), m = 0.95; if (e > m) { p.x *= m / e; p.z = c + (p.z - c) * m / e; } }
export function flaps(g) {
  if (made.has(g)) return made.get(g); const P = g.attributes.position, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight;
  const near = (x, y, z) => { let b = 0, d = 9; for (let i = 0; i < P.count; i++) { const q = (P.getX(i) - x) ** 2 + (P.getY(i) - y) ** 2 + (P.getZ(i) - z) ** 2; if (q < d) { d = q; b = i; } } return b; }, bone = (x, y, z) => { const b = near(x, y, z); let m = 0; for (let c = 1; c < 4; c++) if (SW.getComponent(b, c) > SW.getComponent(b, m)) m = c; return SI.getComponent(b, m); };
  const hip = bone(0, 1, 0.1), neck = bone(0, 1.35, 0.03), T = [bone(0.08, 0.72, 0.03), bone(-0.08, 0.72, 0.03)], K = [bone(0.055, 0.3, 0), bone(-0.055, 0.3, 0)], pos = [], si = [], sw = [], idx = [];
  const put = (x, y, z) => { const th = ss(0.97, 0.78, y), ca = ss(0.56, 0.42, y), l = ss(-0.05, 0.05, x); pos.push(x, y, z); if (y > 0.91) { const v = near(x, y, z); for (let c = 0; c < 4; c++) { si.push(SI.getComponent(v, c)); sw.push(SW.getComponent(v, c)); } return pos.length / 3 - 1; } // tà trước đi theo chân nào gần hơn, chính giữa theo cả hai
    const w = [[hip, 1 - th], [T[0], th * l * (1 - ca)], [T[1], th * (1 - l) * (1 - ca)], [K[0], th * l * ca], [K[1], th * (1 - l) * ca]].sort((a, b) => b[1] - a[1]).slice(0, 4), s = w.reduce((q, r) => q + r[1], 0); for (const [b, v] of w) { si.push(b); sw.push(v / s); } return pos.length / 3 - 1; };
  const Y = [1.0, 0.97, 0.92, 0.86, 0.79, 0.71, 0.62, 0.54, 0.47, 0.4, 0.33, 0.26], A = 13, at = (y, a, t) => { const [w, f, b] = cut(y), c = (f + b) / 2, d = (f - b) / 2; return [Math.sin(a) * (w + t), y, c + Math.cos(a) * (d + t)]; };
  const M = 30, B = [1.19, 1.165, 1.13, 1.09, 1.05, 1.01, 0.97, 0.94]; for (const y of B) for (let j = 0; j < M; j++) { const q = at(y, j / M * Math.PI * 2, 0), v = near(...q); pos.push(...q); for (let c = 0; c < 4; c++) { si.push(SI.getComponent(v, c)); sw.push(SW.getComponent(v, c)); } } for (let i = 0; i < B.length - 1; i++) for (let j = 0; j < M; j++) { const a = i * M + j, b = i * M + (j + 1) % M; idx.push(a, a + M, b, b, a + M, b + M); }
  for (const f of [1, -1]) { const grid = [0.004, -0.001].map(t => Y.map(y => Array.from({ length: A }, (_, j) => { const u = j / (A - 1) * 2 - 1, a = u * 1.4 * (1 - 0.14 * ss(0.95, 0.3, y)), fold = 0.004 * Math.sin(u * 9) * ss(0.9, 0.4, y); const q = at(y, f > 0 ? a : Math.PI - a, t + fold); return put(...q); })));
    const quad = (a, b, c, d, r) => (r ? idx.push(a, c, b, b, c, d) : idx.push(a, b, c, b, d, c)); for (let i = 0; i < Y.length - 1; i++) { for (let j = 0; j < A - 1; j++) { quad(grid[0][i][j], grid[0][i][j + 1], grid[0][i + 1][j], grid[0][i + 1][j + 1], f > 0); quad(grid[1][i][j], grid[1][i][j + 1], grid[1][i + 1][j], grid[1][i + 1][j + 1], f < 0); } } }
  const o = pos.length / 3, N = 16; for (const [y, r] of [[1.325, 0.062], [1.345, 0.055], [1.372, 0.052], [1.372, 0.048], [1.34, 0.046]]) for (let j = 0; j < N; j++) { const a = j / N * Math.PI * 2; pos.push(Math.sin(a) * r, y - 0.008 * Math.cos(a), Math.cos(a) * r - 0.014); si.push(neck, 0, 0, 0); sw.push(1, 0, 0, 0); } for (let i = 0; i < 4; i++) for (let j = 0; j < N; j++) { const a = o + i * N + j, b = o + i * N + (j + 1) % N; idx.push(a, b, a + N, b, b + N, a + N); }
  const n = new THREE.BufferGeometry(); n.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); n.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(si, 4)); n.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); n.setIndex(idx); n.computeVertexNormals(); made.set(g, n); return n;
}

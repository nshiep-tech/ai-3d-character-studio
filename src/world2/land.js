// Cao độ của thành phố. Một lưới thưa dần ra ngoài: hình vẽ, mặt đường và va chạm cùng đọc lưới này nên không lệch nhau và không có khe hở.
import { SIZE, RIVER, ROADS, CAMPUS, LAKE, campusK, ZONES, RAIL } from './plan.js';
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
const hash = (i, j) => { let n = Math.imul(i, 374761393) + Math.imul(j, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967295; };
export const noise = (x, z) => { const i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v) * 2 - 1; };
const fbm = (x, z, n = 4) => { let s = 0, a = 0.5; for (let i = 0; i < n; i++) { s += a * noise(x, z); x = x * 2.03 + 7.1; z = z * 2.03 - 3.7; a *= 0.5; } return s; };
const bump = (x, z, cx, cz, r) => Math.max(0, 1 - ((x - cx) ** 2 + (z - cz) ** 2) / (r * r)) ** 2;
/** Gò đồi chè: [x, z, bán kính, cao]. Nhiều gò tròn chồng nhau như đồi bát úp vùng trung du. */
export const TEA = [[-560, 60, 120, 24], [-640, 190, 150, 38], [-760, 110, 170, 52], [-520, 250, 120, 26], [-700, 320, 150, 40], [-840, 250, 160, 58], [-600, 380, 120, 26], [-820, -20, 150, 50], [-900, 120, 140, 66]];
export const PEAK = { x: -430, z: -800, y: 214 }, TOWN = { x: -130, z: -640, y: 84 };

/** Địa hình tự nhiên, chưa có đường và sông. */
function wild(x, z) {
  let y = 1.6 * fbm(x * 0.006, z * 0.006) + smooth(120, 340, x) * -2.2;
  for (const [cx, cz, r, h] of TEA) y = Math.max(y, 0) + h * bump(x, z, cx, cz, r) * 0.86;
  // núi phía bắc: dốc dần, có sống núi
  const n = smooth(-330, -960, z), ridge = 1 - Math.abs(fbm(x * 0.0036 + 3, z * 0.0036, 4)) * 1.7; y += n * (70 + 120 * ridge + 26 * fbm(x * 0.014, z * 0.014, 3)) * smooth(900, -200, x) + n * 60;
  y += 230 * bump(x, z, PEAK.x, PEAK.z, 260) * 0.5;
  // rìa đông, tây và nam: đồi thấp khép chân trời
  y += smooth(800, 1000, Math.abs(x)) * (34 + 30 * fbm(x * 0.01, z * 0.01)) + smooth(780, 1000, z) * (22 + 26 * fbm(x * 0.008 + 9, z * 0.01));
  const t = Math.hypot(x - TOWN.x, z - TOWN.z); y = mix(TOWN.y + 0.08 * (TOWN.z - z), y, smooth(70, 170, t));
  const p = Math.hypot(x - PEAK.x, z - PEAK.z); y = mix(PEAK.y, y, smooth(24, 100, p));
  if (p > 24) y = Math.min(y, Math.max(48, PEAK.y - 9 - 0.3 * (p - 24)) + 30 * smooth(-760, -900, z) * smooth(60, 200, p) + 190 * smooth(430, 820, p)); // đỉnh này cao nhất: mọi sườn phía thành phố thấp dần để nhìn thấy sông và trường
  return y;
}
const valley = (x, z, y) => { const d = Math.abs(x - RIVER.x(z)), h = RIVER.half; return d > h + 190 ? y : mix(mix(RIVER.bed, -1.6, smooth(h - 6, h + 7, d)), y, smooth(h + 24, h + 190, d)); };
const flat = (x, z) => mix(valley(x, z, wild(x, z)), 0, campusK(x, z));

// ---- mặt đường: cao độ dọc tuyến được làm êm rồi kéo đất hai bên theo
const CELL = 40, marks = new Map(); export const LINES = [];
function lay(r, w, soft) {
  const P = []; for (let i = 0; i < r.pts.length - 1; i++) { const q = k => r.pts[Math.max(0, Math.min(r.pts.length - 1, k))], [a, b, c, d] = [q(i - 1), q(i), q(i + 1), q(i + 2)], n = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 5)); for (let k = 0; k < n; k++) { const t = k / n, f = j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t * 1 + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3); P.push({ x: f(0), z: f(1) }); } } const e = r.pts.at(-1); P.push({ x: e[0], z: e[1] });
  for (const p of P) { const d = Math.abs(p.x - RIVER.x(p.z)); p.y = flat(p.x, p.z); if (d < RIVER.half + 46 && r.cross) p.y = Math.max(p.y, -0.4); }
  for (let k = 0; k < soft; k++) { const Y = P.map(p => p.y); P.forEach((p, i) => { if (i && i < P.length - 1 && campusK(p.x, p.z) < 0.999) p.y = (Y[i - 1] + 2 * Y[i] + Y[i + 1]) / 4; }); }
  const g = r.kind === 'rail' ? 0.025 : r.id === 'deo' ? 0.2 : r.id === 'doi-che' ? 0.14 : 0.07; // dốc tối đa của từng loại đường
  for (let k = 0; k < 4000; k++) { let bad = 0; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], m = g * Math.hypot(b.x - a.x, b.z - a.z), e = b.y - a.y; if (Math.abs(e) > m * 1.001) { bad++; const q = (Math.abs(e) - m) / 2 * Math.sign(e), ca = campusK(a.x, a.z) > 0.99, cb = campusK(b.x, b.z) > 0.99; if (!ca) a.y += cb ? 2 * q : q; if (!cb) b.y -= ca ? 2 * q : q; } } if (!bad) break; }
  LINES.push({ ...r, w, P }); for (let i = 0; i < P.length - 1; i++) { const s = { a: P[i], b: P[i + 1], w: w / 2 }, pad = w / 2 + 26; for (let u = Math.floor((Math.min(s.a.x, s.b.x) - pad) / CELL); u <= Math.floor((Math.max(s.a.x, s.b.x) + pad) / CELL); u++) for (let v = Math.floor((Math.min(s.a.z, s.b.z) - pad) / CELL); v <= Math.floor((Math.max(s.a.z, s.b.z) + pad) / CELL); v++) { const k = u * 4096 + v; marks.has(k) ? marks.get(k).push(s) : marks.set(k, [s]); } }
}
for (const r of ROADS) lay({ ...r, cross: r.id === 'z115' }, r.w, r.kind === 'lane' ? 26 : 50); lay({ id: 'rail', kind: 'rail', pts: RAIL.pts }, 5, 80);
/** Đoạn đường gần nhất: khoảng cách tới mép (âm là đang trên đường) và cao độ mặt đường. */
export function roadAt(x, z) {
  let best = 1e9, y = 0; for (const s of marks.get(Math.floor(x / CELL) * 4096 + Math.floor(z / CELL)) ?? []) { const dx = s.b.x - s.a.x, dz = s.b.z - s.a.z, t = Math.min(1, Math.max(0, ((x - s.a.x) * dx + (z - s.a.z) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(x - s.a.x - dx * t, z - s.a.z - dz * t) - s.w; if (d < best) { best = d; y = s.a.y + (s.b.y - s.a.y) * t; } }
  return { d: best, y };
}
export const onRiver = (x, z, pad = 0) => Math.abs(x - RIVER.x(z)) < RIVER.half + pad;
function exact(x, z) {
  let y = flat(x, z); const r = roadAt(x, z), bank = Math.abs(x - RIVER.x(z)); if (r.d < 26 && bank > RIVER.half + 4) y = mix(r.y - 0.05, y, smooth(3.5, 24, r.d)); // giữa lòng sông thì đường đi trên cầu
  if (x > LAKE.x[0] - 1 && x < LAKE.x[1] + 1 && z > LAKE.z[0] - 1 && z < LAKE.z[1] + 1) y = LAKE.bed; return y;
}

// ---- lưới
const near = (a, b, s) => { const l = []; for (let v = a; v <= b + 1e-6; v += s) l.push(v); return l; };
function axis(lo, hi, fine, grow) { const mid = near(lo, hi, fine), up = [], dn = []; let s = fine, v = hi; while (v < SIZE) { s = Math.min(15, s * grow); v = Math.min(SIZE, v + s); if (SIZE - v < s * 0.5) v = SIZE; up.push(v); } s = fine; v = lo; while (v > -SIZE) { s = Math.min(15, s * grow); v = Math.max(-SIZE, v - s); if (v + SIZE < s * 0.5) v = -SIZE; dn.unshift(v); } return Float64Array.from([...dn, ...mid, ...up]); }
export const GX = axis(-152, 120, 2, 1.05), GZ = axis(-84, 124, 2, 1.05), NX = GX.length, NZ = GZ.length;
export const H = new Float32Array(NX * NZ); for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) H[j * NX + i] = exact(GX[i], GZ[j]);
const table = A => { const T = new Uint16Array(SIZE * 2 + 1); let k = 0; for (let v = 0; v <= SIZE * 2; v++) { while (k < A.length - 2 && A[k + 1] <= v - SIZE) k++; T[v] = k; } return v => { v = Math.max(-SIZE, Math.min(SIZE - 1e-6, v)); let i = T[Math.floor(v + SIZE)]; while (i < A.length - 2 && A[i + 1] <= v) i++; return i; }; };
const ix = table(GX), iz = table(GZ);
/** Cao độ đúng trên mặt tam giác đang vẽ. */
export function ground(x, z) { const i = ix(x), j = iz(z), u = (x - GX[i]) / (GX[i + 1] - GX[i]), v = (z - GZ[j]) / (GZ[j + 1] - GZ[j]), k = j * NX + i, a = H[k], b = H[k + 1], c = H[k + NX], d = H[k + NX + 1]; return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v); }
/** Mực nước cản người: hồ trường và sông. */
export const water = (x, z) => (x > LAKE.x[0] && x < LAKE.x[1] && z > LAKE.z[0] && z < LAKE.z[1] ? LAKE.level : onRiver(x, z, 12) ? RIVER.level : -Infinity);
export const zoneAt = (x, z) => ZONES.find(q => Math.hypot(x - q.x, z - q.z) < q.r) ?? null;
export const teaK = (x, z) => { let k = 0; for (const [cx, cz, r] of TEA) k = Math.max(k, smooth(0.04, 0.16, bump(x, z, cx, cz, r))); return k; };

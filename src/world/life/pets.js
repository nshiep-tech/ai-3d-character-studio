// Chó và mèo: một tấm da liền dựng từ trường khoảng cách (các khối tròn hoà vào nhau, không còn mối nối), có xương và chân gập khớp thật.
// Bàn chân đặt đúng chỗ trước rồi mới tính khớp (hai đoạn xương), nên đi, ngồi, nằm đều chạm đất. Mắt là những lớp mỏng ôm theo mặt.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rampTexture, cloudShade } from '../anime.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), C = c => new THREE.Color(c), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t;
const noise = (x, y, z) => Math.sin(x * 1.7 + Math.sin(y * 2.3 + z)) * Math.sin(y * 1.9 + Math.sin(z * 2.1 + x * 1.3)) * Math.sin(z * 1.5 + Math.sin(x * 2.7));
/** Xương: 0 hông, 1 ngực, 2 cổ, 3 đầu, 4-9 chân trước trái phải, 10-15 chân sau, 16-19 đuôi, 20-21 mắt, 22-23 tai. */
const PARENT = [-1, 0, 1, 2, 1, 4, 5, 1, 7, 8, 0, 10, 11, 0, 13, 14, 0, 16, 17, 18, 3, 3, 3, 3];
/** Khớp ở thế đứng, mét, đầu hướng +z. */
const JOINTS = {
  dog: { hip: [0, .345, -.15], chest: [0, .345, .07], neck: [0, .4, .17], head: [0, .515, .25], sh: [.058, .31, .15], el: [.06, .175, .115], paw: [.06, .03, .15], th: [.056, .32, -.17], kn: [.066, .2, -.12], ho: [.064, .125, -.22], pa: [.064, .026, -.195], eye: [.043, .572, .345], ear: [.062, .63, .262] },
  cat: { hip: [0, .205, -.115], chest: [0, .2, .035], neck: [0, .225, .1], head: [0, .272, .145], sh: [.034, .185, .092], el: [.036, .108, .068], paw: [.036, .016, .092], th: [.034, .19, -.125], kn: [.041, .118, -.088], ho: [.04, .073, -.152], pa: [.04, .015, -.135], eye: [.03, .302, .205], ear: [.04, .345, .155] },
};
const TAILS = { curl: [[0, .4, -.235], [0, .475, -.285], [0, .535, -.255], [0, .53, -.19], [0, .48, -.175]], plume: [[0, .4, -.24], [0, .45, -.3], [0, .5, -.34], [0, .555, -.35], [0, .605, -.33]], cat: [[0, .222, -.19], [0, .225, -.26], [0, .222, -.33], [0, .22, -.4], [0, .222, -.47]] };

const ell = (c, r) => p => { const x = (p.x - c[0]) / r[0], y = (p.y - c[1]) / r[1], z = (p.z - c[2]) / r[2], k = Math.sqrt(x * x + y * y + z * z), X = x / r[0], Y = y / r[1], Z = z / r[2], q = Math.sqrt(X * X + Y * Y + Z * Z); return q < 1e-6 ? -Math.min(...r) : k * (k - 1) / q; };
const cap = (a, b, ra, rb) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = d[0] ** 2 + d[1] ** 2 + d[2] ** 2; return p => { const x = p.x - a[0], y = p.y - a[1], z = p.z - a[2], t = clamp((x * d[0] + y * d[1] + z * d[2]) / l); return Math.hypot(x - d[0] * t, y - d[1] * t, z - d[2] * t) - ra - (rb - ra) * t; }; };
const at = (a, s) => [a[0] * s, a[1], a[2]], add = (a, x, y, z) => [a[0] + x, a[1] + y, a[2] + z];

/** Các khối: [hàm khoảng cách, xương, độ hoà]. */
function flesh(kind, J, T, fluffy) {
  const L = [], f = (g, bone, k = .02) => L.push([g, bone, k]);
  if (kind === 'dog') {
    const w = fluffy ? 1.14 : 1; f(ell([0, .34, .1], [.102 * w, .122 * w, .135]), 1); f(ell([0, .355, -.13], [.083 * w, .09 * w, .12]), 0); f(cap([0, .345, .06], [0, .362, -.12], .088 * w, .078 * w), 0, .03); f(ell([0, .33, .19], [.064 * w, .085, .058]), 1, .03);
    f(cap([0, .39, .15], [0, .5, .235], .092 * w, .08 * w), 2, .035); f(ell([0, .558, .27], [.1, .085, .088]), 3, .022); for (const s of [1, -1]) f(ell([s * .054, .53, .295], [.052, .046, .054]), 3, .024);
    f(cap([0, .533, .34], [0, .525, .388], .043, .033), 3, .016); if (fluffy) { f(ell([0, .625, .285], [.062, .045, .06]), 3); f(ell([0, .49, .345], [.045, .04, .045]), 3); }
  } else {
    f(ell([0, .2, .055], [.056, .067, .085]), 1); f(ell([0, .2, -.1], [.057, .064, .088]), 0); f(cap([0, .2, .04], [0, .2, -.1], .056, .055), 0, .025); f(ell([0, .19, .1], [.04, .052, .034]), 1);
    f(cap([0, .218, .085], [0, .27, .135], .046, .042), 2, .025); f(ell([0, .3, .165], [.066, .056, .055]), 3, .015); for (const s of [1, -1]) { f(ell([s * .036, .281, .177], [.034, .03, .036]), 3, .014); f(ell([s * .0115, .274, .213], [.0165, .0125, .0135]), 3, .007); } f(ell([0, .261, .205], [.014, .01, .014]), 3, .008);
  }
  const u = kind === 'dog' ? 1 : .56, F = fluffy ? 1.3 : 1;
  for (const [s, o] of [[1, 0], [-1, 3]]) {
    f(cap(at(J.sh, s), at(J.el, s), .053 * u, .031 * u * F), 4 + o, .022 * u + .004); f(cap(at(J.el, s), at(J.paw, s), .03 * u * F, .0235 * u * F), 5 + o, .012); f(ell(add(at(J.paw, s), 0, -.006 * u, .018 * u), [.031 * u * F, .023 * u, .04 * u]), 6 + o, .01);
    f(cap(at(J.th, s), at(J.kn, s), .078 * u, .045 * u * F), 10 + o, .024 * u + .004); f(cap(at(J.kn, s), at(J.ho, s), .042 * u * F, .023 * u * F), 11 + o, .014); f(cap(at(J.ho, s), at(J.pa, s), .023 * u * F, .022 * u * F), 12 + o, .01); f(ell(add(at(J.pa, s), 0, -.003 * u, .022 * u), [.031 * u * F, .023 * u, .042 * u]), 12 + o, .01);
  }
  const R = kind === 'cat' ? [.021, .019, .018, .0165, .0145] : fluffy ? [.032, .044, .05, .046, .026] : [.036, .044, .047, .04, .02]; for (let i = 0; i < 4; i++) f(cap(T[i], T[i + 1], R[i], R[i + 1]), 16 + i, .014);
  return L;
}

/** Lưới mặt từ trường khoảng cách: mỗi ô có mặt cắt qua cho một đỉnh, rồi kéo đỉnh về đúng mặt. */
export function skin(L, box, cell, bump) {
  const D = p => { let d = 1e9; for (const [g, , k] of L) { const v = g(p), h = Math.max(k - Math.abs(d - v), 0) / k; d = Math.min(d, v) - h * h * k * .25; } return bump ? d + bump(p) : d; };
  const [lo, hi] = box, n = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / cell) + 1), S = new Float32Array(n[0] * n[1] * n[2]), id = (i, j, k) => (k * n[1] + j) * n[0] + i, p = V(0, 0, 0);
  for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) S[id(i, j, k)] = D(p.set(lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell));
  const vid = new Int32Array(S.length).fill(-1), pos = [], nor = [], idx = [], e = cell * .25, grad = (q, o) => o.set(D(p.set(q.x + e, q.y, q.z)) - D(p.set(q.x - e, q.y, q.z)), D(p.set(q.x, q.y + e, q.z)) - D(p.set(q.x, q.y - e, q.z)), D(p.set(q.x, q.y, q.z + e)) - D(p.set(q.x, q.y, q.z - e))).normalize(), q = V(0, 0, 0), g = V(0, 0, 0);
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
    let c = 0, x = 0, y = 0, z = 0; for (let a = 0; a < 8; a++) for (let b = 0; b < 3; b++) { if (a >> b & 1) continue; const A = [a & 1, a >> 1 & 1, a >> 2 & 1], B = [...A]; B[b] = 1; const u = S[id(i + A[0], j + A[1], k + A[2])], v = S[id(i + B[0], j + B[1], k + B[2])]; if (u < 0 === v < 0) continue; const t = u / (u - v); c++; x += A[0] + (B[0] - A[0]) * t; y += A[1] + (B[1] - A[1]) * t; z += A[2] + (B[2] - A[2]) * t; }
    if (!c) continue; vid[id(i, j, k)] = pos.length / 3; q.set(lo[0] + (i + x / c) * cell, lo[1] + (j + y / c) * cell, lo[2] + (k + z / c) * cell); for (let r = 0; r < 2; r++) { const d = D(q); grad(q, g); q.addScaledVector(g, -clamp(d, -cell / 2, cell / 2)); } grad(q, g); pos.push(q.x, q.y, q.z); nor.push(g.x, g.y, g.z);
  }
  const E = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]; for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) for (let b = 0; b < 3; b++) { const u = S[id(i, j, k)] < 0, w = E[b], v = S[id(i + w[0], j + w[1], k + w[2])] < 0; if (u === v) continue; const s = E[(b + 1) % 3], t = E[(b + 2) % 3], P = (m, o) => vid[id(i - s[0] * m - t[0] * o, j - s[1] * m - t[1] * o, k - s[2] * m - t[2] * o)], Q = [P(0, 0), P(1, 0), P(1, 1), P(0, 1)]; if (Q.some(h => h < 0)) continue; u ? idx.push(Q[0], Q[1], Q[2], Q[0], Q[2], Q[3]) : idx.push(Q[0], Q[2], Q[1], Q[0], Q[3], Q[2]); }
  return { pos, nor, idx, D };
}

/** Màu lông theo điểm trên thân. */
const COATS = {
  // chó Shiba đen vàng: má, ngực, bốn chân màu kem, hai chấm trên mắt
  shiba: (p, n, c, [a, b, w]) => { const x = Math.abs(p.x), head = p.y > .455 && p.z > .16, wob = noise(p.x * 30, p.y * 30, p.z * 30) * .012; if (head) { const mouth = smooth(.34, .365, p.z) * smooth(.56, .54, p.y), cheek = smooth(.548, .528, p.y + wob - (x - .05) * .5) * smooth(.24, .275, p.z), dot = smooth(.017, .009, Math.hypot(x - .037, p.y - .609)) * smooth(.28, .3, p.z); c.copy(a).lerp(b, clamp(Math.max(dot, cheek, smooth(.553, .535, p.y + wob) * smooth(.21, .25, p.z)))); return c.lerp(w, clamp(Math.max(mouth, cheek * smooth(.02, .045, x)))); }
    if (p.z < -.17 && p.y > .4) { const in_ = smooth(-.33, -.2, p.z) * smooth(.42, .47, p.y) * smooth(.52, .49, p.y); return c.copy(a).lerp(b, in_).lerp(w, in_ * .7); } const h = p.y + wob; c.copy(a).lerp(b, clamp(Math.max(smooth(.235, .205, h), smooth(.1, .3, -n.y) * smooth(.3, .27, h), smooth(.16, .2, p.z) * smooth(.085, .06, x) * smooth(.47, .44, p.y)))); return c.lerp(w, clamp(Math.max(smooth(.055, .04, h), smooth(.5, .8, -n.y) * smooth(.3, .26, h) * (h > .2 ? 1 : 0), smooth(.185, .215, p.z) * smooth(.06, .035, x) * smooth(.46, .42, p.y)))); },
  fluffy: (p, n, c, [a, b]) => c.copy(b).lerp(a, clamp(.45 + .5 * n.y + noise(p.x * 40, p.y * 40, p.z * 40) * .5)),
  // mèo vằn cam: vằn ngang thân, chữ M trên trán, mõm và ngực trắng
  tabby: (p, n, c, [a, b, w]) => { const head = p.z > .11 && p.y > .235, s = p.z < -.19 ? Math.sin(p.z * 95) : head ? (p.y > .315 ? Math.sin(p.x * 210 + 1.57) : Math.sin(p.y * 190) * smooth(.045, .06, Math.abs(p.x))) : Math.sin(p.z * 105 + noise(p.x * 20, p.y * 20, 1) * 1.2) * smooth(.17, .215, p.y) + (p.y < .15 ? .55 * Math.sin(p.y * 170) : 0); c.copy(a).lerp(b, smooth(.25, .8, s)); const white = head ? smooth(.196, .206, p.z + .25 * Math.max(0, .29 - p.y)) * smooth(.3, .285, p.y) + smooth(.268, .255, p.y) : Math.max(smooth(.05, .032, p.y), smooth(.085, .11, p.z) * smooth(.24, .2, p.y) * (p.y > .12 ? 1 : 0), smooth(.165, .145, p.y) * smooth(.035, .025, Math.abs(p.x)) * (p.y > .125 ? 1 : 0)); return c.lerp(w, clamp(white)); },
  // mèo đen trắng như mặc lễ phục
  tuxedo: (p, n, c, [a, , w]) => { const head = p.z > .11 && p.y > .24, white = head ? smooth(.03, .014, Math.abs(p.x) - (.3 - p.y) * .55) * smooth(.312, .295, p.y) * smooth(.185, .2, p.z) + smooth(.262, .25, p.y) : Math.max(smooth(.062, .045, p.y), smooth(.09, .108, p.z) * smooth(.25, .22, p.y) * (p.y > .125 ? 1 : 0), smooth(.16, .143, p.y) * (p.y > .125 ? 1 : 0) * smooth(.04, .03, Math.abs(p.x))); return c.copy(a).lerp(w, clamp(white)); },
  // mèo tam thể: nền trắng, mảng cam và mảng nâu đen
  calico: (p, n, c, [a, b, w]) => { const o = noise(p.x * 17 + 2, p.y * 13, p.z * 15 + 1), d = noise(p.x * 15 + 7, p.y * 14 + 3, p.z * 14), up = smooth(.13, .19, p.y), head = p.z > .11 && p.y > .24; c.copy(w); if (head) { c.lerp(a, smooth(.006, .016, p.x) * smooth(.288, .302, p.y)); return c.lerp(b, smooth(-.006, -.016, p.x) * smooth(.292, .306, p.y)); } if (p.z < -.2) return c.copy(Math.sin(p.z * 60) > 0 ? a : b); return c.lerp(a, smooth(.08, .16, o) * up).lerp(b, smooth(.1, .18, d) * up); },
};
export const BREEDS = {
  muc: { kind: 'dog', coat: 'shiba', tail: 'curl', ear: 'up', colors: ['#3a302e', '#d69a5c', '#fff0d8'], iris: '#5a3620', collar: '#e0453c' },
  bong: { kind: 'dog', coat: 'fluffy', tail: 'plume', ear: 'down', fluffy: true, colors: ['#fffaf0', '#e6d6c4', '#ffffff'], iris: '#3a2620', collar: '#4f9be0' },
  cam: { kind: 'cat', coat: 'tabby', tail: 'cat', ear: 'up', colors: ['#f6b06a', '#d97f36', '#fff8ec'], iris: '#7fb23c', collar: '#e0453c' },
  muop: { kind: 'cat', coat: 'tuxedo', tail: 'cat', ear: 'up', colors: ['#3b3847', '#3b3847', '#fffaf4'], iris: '#f2c03a', collar: '#4f9be0' },
  hoa: { kind: 'cat', coat: 'calico', tail: 'cat', ear: 'up', colors: ['#f0a04e', '#4a3c3a', '#fffaf2'], iris: '#4fa8c8', collar: '#ffd23f' },
};

/** Dựng da, tai, mắt, mũi, vòng cổ thành một lưới có xương. fine: cỡ ô lưới nhỏ hơn cho máy khoẻ. */
export function petGeometry(name, fine = true) {
  const B = BREEDS[name], dog = B.kind === 'dog', J = JOINTS[B.kind], T = TAILS[B.tail], L = flesh(B.kind, J, T, B.fluffy), cell = (dog ? .0165 : .0105) * (fine ? 1 : 1.3), col = B.colors.map(C), c = C('#fff'), parts = [];
  const bump = B.fluffy ? p => -.0055 * (1 + noise(p.x * 52, p.y * 52, p.z * 52)) * (Math.abs(p.x) < .05 && p.z > .36 ? .15 : 1) : null, M = skin(L, dog ? [[-.19, -.035, -.46], [.19, .76, .5]] : [[-.1, -.022, -.52], [.1, .39, .26]], cell, bump), sk = dog ? .012 : .007;
  const put = (pos, nor, colors, idx, bone, thin = false) => { if (bone !== null && !thin) { const a = V(0, 0, 0), b = V(0, 0, 0), d = V(0, 0, 0); for (let i = 0; i < idx.length; i += 3) { const [x, y, z] = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3]; a.fromArray(pos, x); b.fromArray(pos, y).sub(a); d.fromArray(pos, z).sub(a); b.cross(d); if (b.x * (nor[x] + nor[y] + nor[z]) + b.y * (nor[x + 1] + nor[y + 1] + nor[z + 1]) + b.z * (nor[x + 2] + nor[y + 2] + nor[z + 2]) < 0) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]]; } } /* mặt nào cũng quay ra ngoài */ const n = pos.length / 3, g = new THREE.BufferGeometry(), si = new Uint8Array(n * 4), sw = new Float32Array(n * 4); if (bone === null) { const p = V(0, 0, 0), w = new Float64Array(24); for (let i = 0; i < n; i++) { p.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); w.fill(0); for (const [f, b] of L) w[b] = Math.max(w[b], Math.exp(-Math.max(-.02, f(p)) / sk)); const o = [...w.keys()].sort((a, b) => w[b] - w[a]).slice(0, 4), s = o.reduce((a, b) => a + w[b], 0); o.forEach((b, k) => { si[i * 4 + k] = b; sw[i * 4 + k] = w[b] / s; }); } } else for (let i = 0; i < n; i++) { si[i * 4] = bone; sw[i * 4] = 1; }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); g.setAttribute('edge', new THREE.Float32BufferAttribute(new Array(n).fill(bone === null || bone > 21 && !thin ? 1 : 0), 1)); g.setIndex(idx); parts.push(g); };
  { const K = [], p = V(0, 0, 0), n = V(0, 0, 0); for (let i = 0; i < M.pos.length; i += 3) { p.fromArray(M.pos, i); n.fromArray(M.nor, i); COATS[B.coat](p, n, c, col); K.push(c.r, c.g, c.b); } put(M.pos, M.nor, K, M.idx, null); }
  const from = (g, color, bone) => { const P = g.attributes.position, K = []; for (let i = 0; i < P.count; i++) { const q = typeof color === 'function' ? color(P.getX(i), P.getY(i), P.getZ(i)) : color; K.push(q.r, q.g, q.b); } put([...P.array], [...g.attributes.normal.array], K, [...(g.index?.array ?? Array(P.count).keys())], bone); };
  /** Miếng mỏng ôm theo mặt: dò từ ngoài vào cho tới khi chạm da. */
  const land = (o, d) => { const p = o.clone(); for (let i = 0; i < 40; i++) { const v = M.D(p); if (v < 1e-4) break; p.addScaledVector(d, v * .8); } return p; };
  const decal = (o, d, rx, ry, color, lift, bone, tilt = 0) => { const u = V(0, 1, 0).cross(d).normalize(), v = d.clone().cross(u).normalize(), P = [], N = [], K = [], ix = [], R = 14; for (let r = 0; r <= 2; r++) for (let i = 0; i < R; i++) { const a = i / R * 6.283, x = Math.cos(a) * rx * r / 2, y = Math.sin(a) * ry * r / 2, X = x * Math.cos(tilt) - y * Math.sin(tilt), Y = x * Math.sin(tilt) + y * Math.cos(tilt), q = land(o.clone().addScaledVector(u, X).addScaledVector(v, Y), d).addScaledVector(d, -lift); P.push(q.x, q.y, q.z); N.push(-d.x, -d.y + .5, -d.z); K.push(color.r, color.g, color.b); if (r) { const b = (r - 1) * R, e = r * R, j = (i + 1) % R; ix.push(b + i, e + i, e + j, b + i, e + j, b + j); } } put(P, N, K, ix, bone); };
  const ink = C('#241c22'), white = C('#ffffff'), iris = C(B.iris), e = J.eye, z = dog ? 1 : .8;
  for (const [s, k] of [[1, 20], [-1, 21]]) { const d = V(-s * (dog ? .42 : .34), 0, -1).normalize(), o = V(s * e[0], e[1], e[2]).addScaledVector(d, -.06);
    if (dog) { decal(o, d, .0155, .0175, ink, .001, k); decal(o.clone().add(V(0, -.003, 0)), d, .0115, .0125, iris, .002, k); decal(o, d, .0075, .009, ink, .0028, k); } else { decal(o, d, .0165, .0162, ink, .0008, k, s * .28); decal(o.clone().add(V(0, -.0012, 0)), d, .0142, .0135, iris, .0015, k); decal(o.clone().add(V(0, -.005, 0)), d, .0105, .0065, iris.clone().lerp(white, .35), .0019, k); decal(o, d, .0055, .0112, ink, .0024, k); }
    decal(o.clone().add(V(.004 * z, .0055 * z, 0)), d, .0044 * z, .0048 * z, white, .0036, k); decal(o.clone().add(V(-.0045 * z, -.006 * z, 0)), d, .002 * z, .002 * z, white, .0036, k); }
  { const nz = dog ? (B.fluffy ? .424 : .422) : .2275, ny = dog ? .542 : .2835, r = dog ? .0165 : .0062, g = new THREE.SphereGeometry(1, 10, 7).scale(r, r * .72, r * .7).translate(0, ny, nz); from(g, dog ? ink : C('#e88f92'), 3); // mũi
    const line = pts => { const Q = pts.map(([x, y]) => land(V(x, y, .6), V(0, 0, -1))), g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Q), 8, dog ? .0021 : .0011, 4); from(g, C('#5a3a3c'), 3); }; const h = dog ? .02 : .0085; line([[0, ny - r * .6], [0, ny - h]]); for (const s of [1, -1]) line([[0, ny - h], [s * h * .55, ny - h * 1.35], [s * h * 1.15, ny - h * 1.02]]);
    if (!dog) for (const s of [1, -1]) for (let i = 0; i < 3; i++) { const a = land(V(s * .021, .277 - i * .004, .4), V(0, 0, -1)), b = V(s * .078, .284 - i * .011, .2); put([a.x, a.y - .0006, a.z, a.x, a.y + .0006, a.z, b.x, b.y, b.z], [0, 1, 0, 0, 1, 0, 0, 1, 0], Array(9).fill(.95), [0, 1, 2, 2, 1, 0], 3, true); }
    else if (!B.fluffy) from(new THREE.SphereGeometry(1, 8, 5).scale(.012, .004, .02).translate(0, .506, .4), C('#e8808a'), 3); }
  // tai: vỏ cong có lòng hồng; tai cụp thì rủ xuống má
  for (const [s, k] of [[1, 22], [-1, 23]]) { const [ex, ey, ez] = J.ear, H = dog ? .078 : .056, W = dog ? .036 : .029, fur = COATS[B.coat](V(s * ex, ey, ez), V(0, 1, 0), C('#fff'), col).clone();
    if (B.ear === 'down') { const g = new THREE.SphereGeometry(1, 12, 9), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const y = P.getY(i), t = (1 - y) / 2; P.setXYZ(i, s * (.096 + .02 * Math.sin(t * 2.4)) + P.getX(i) * .017 * (.7 + t), .612 - t * .118, .272 + P.getZ(i) * .036 * (.55 + .7 * t)); } g.computeVertexNormals(); from(g, (x, y) => c.copy(col[1]).lerp(col[0], smooth(.5, .61, y)).clone(), k); continue; }
    const R = 12, Y = 5, inner = C(dog ? '#e9b7a0' : '#f5b9b4'); for (const face of [0, 1]) { const P = [], N = [], K = [], ix = []; for (let j = 0; j <= Y; j++) for (let i = 0; i <= R; i++) { const t = j / Y, a = (i / R - .5) * Math.PI * 1.06, taper = (1 - t) ** .72 * (1 + .1 * Math.sin(t * 3)), w = W * taper * (face ? .8 : 1), x = Math.sin(a) * w, zz = -Math.cos(a) * w * (face ? .22 : .62) + (face ? .003 : 0), out = s * (.012 + t * (dog ? .012 : .016)), y = -.022 + t * H * (face ? .9 : 1); const yaw = s * .42, X = x * Math.cos(yaw) + zz * Math.sin(yaw), Z = -x * Math.sin(yaw) + zz * Math.cos(yaw); P.push(s * ex + X + out - s * .012, ey + y, ez + Z - t * .006 + .006); const nx = face ? Math.sin(yaw) * .8 : Math.sin(a + yaw), nz = face ? Math.cos(yaw) : -Math.cos(a); N.push(nx, .3, nz); const q = face ? inner : fur; K.push(q.r * (face ? .82 + .2 * t : 1), q.g * (face ? .8 + .2 * t : 1), q.b * (face ? .8 + .2 * t : 1)); if (i < R && j < Y) { const b = j * (R + 1) + i, d = b + R + 1; ix.push(b, b + 1, d, b + 1, d + 1, d); } } if (face) { const m = P.length / 3; for (let i = 0; i < ix.length; i += 3) { const [a, b, d] = [ix[i] * 3, ix[i + 1] * 3, ix[i + 2] * 3], z = (P[b] - P[a]) * (P[d + 1] - P[a + 1]) - (P[b + 1] - P[a + 1]) * (P[d] - P[a]); if (z < 0) [ix[i + 1], ix[i + 2]] = [ix[i + 2], ix[i + 1]]; } void m; } put(P, N, K, ix, k, !!face); } }
  { const a = dog ? V(0, .443, .192) : V(0, .243, .108), R = dog ? .0965 * (B.fluffy ? 1.1 : 1) : .0475, g = new THREE.TorusGeometry(R, dog ? .0085 : .0048, 6, 22).rotateX(Math.PI / 2 + .62).translate(a.x, a.y, a.z); from(g, C(B.collar), 2); const t = V(0, -Math.sin(.62) * R - (dog ? .012 : .006), Math.cos(.62) * R + (dog ? .004 : .002)).add(a); from(new THREE.SphereGeometry(dog ? .013 : .0075, 9, 7).translate(t.x, t.y, t.z), C('#ffcf4a'), 2); }
  const g = mergeGeometries(parts, false); for (const q of parts) q.dispose(); g.userData.pet = name; g.boundingSphere = new THREE.Sphere(V(0, dog ? .35 : .2, 0), dog ? .75 : .55); return g;
}

const built = new Map(); let fur = null, line = null;
const furMat = () => { if (!fur) { fur = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: rampTexture }); fur.onBeforeCompile = s => cloudShade(s); fur.customProgramCacheKey = () => 'pet-fur'; line = new THREE.MeshBasicMaterial({ color: '#2c2028', side: THREE.BackSide }); line.onBeforeCompile = s => { s.vertexShader = 'attribute float edge;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n{ float far = -(modelViewMatrix * vec4(position, 1.)).z; transformed += normal * edge * min(.0052, .0011 + .0009 * far) - normal * (1. - edge) * .004; }'); }; line.customProgramCacheKey = () => 'pet-line'; } return [fur, line]; };
const deg = (a, b) => Math.atan2(b[2] - a[2], a[1] - b[1]); // hướng xương trong mặt phẳng dọc thân: 0 chỉ xuống, dương chỉ ra trước

/** Một con vật đã có xương. pose() nhận dáng và tự tính khớp chân. */
export class Pet {
  constructor(name, fine = true) {
    const key = name + fine, B = BREEDS[name], J = this.J = JOINTS[B.kind], T = TAILS[B.tail]; if (!built.has(key)) built.set(key, petGeometry(name, fine)); this.kind = B.kind; const m = s => [[J.sh, J.el, J.paw], [J.th, J.kn, J.ho]].map(l => l.map(q => at(q, s))), [fl, bl] = m(1), [fr, br] = m(-1);
    const R = this.R = [J.hip, J.chest, J.neck, J.head, ...fl, ...fr, ...bl, ...br, ...T.slice(0, 4), at(J.eye, 1), at(J.eye, -1), at(J.ear, 1), at(J.ear, -1)], bones = this.b = R.map(() => new THREE.Bone()); bones.forEach((b, i) => { const p = PARENT[i]; b.position.set(...R[i]); if (p >= 0) { b.position.sub(V(...R[p])); bones[p].add(b); } });
    this.root = new THREE.Group(); const sk = new THREE.Skeleton(bones, R.map(r => new THREE.Matrix4().makeTranslation(-r[0], -r[1], -r[2]))), [f, l] = furMat(); this.mesh = new THREE.SkinnedMesh(built.get(key), f); this.edge = new THREE.SkinnedMesh(built.get(key), l); this.mesh.castShadow = this.mesh.receiveShadow = true; for (const q of [this.mesh, this.edge]) { q.bind(sk, new THREE.Matrix4()); q.frustumCulled = false; } this.mesh.name = 'pet'; this.root.add(bones[0], this.mesh, this.edge); this.sk = sk;
    this.rest = { fu: deg(J.sh, J.el), fl: deg(J.el, J.paw), hu: deg(J.th, J.kn), hm: deg(J.kn, J.ho), hf: deg(J.ho, J.pa) }; this.len = { fu: dist(J.sh, J.el), fl: dist(J.el, J.paw), hu: dist(J.th, J.kn), hm: dist(J.kn, J.ho) }; this.pose({});
  }
  /** y: hạ hông; pitch: ngẩng thân; bend: gập lưng; feet: bốn bàn chân [z, y] dời khỏi chỗ đứng, theo thứ tự trước trái, trước phải, sau trái, sau phải; hock: góc bàn sau; tail: [gốc, cong, ngang]. */
  pose({ y = 0, z = 0, pitch = 0, bend = 0, neck = 0, head = 0, yaw = 0, roll = 0, feet = [[0, 0], [0, 0], [0, 0], [0, 0]], hock = 0, tail = [0, 0, 0], blink = 0, ear = 0, splay = 0 }) {
    const b = this.b, J = this.J, S = this.rest, L = this.len; b[0].position.set(0, J.hip[1] + y, J.hip[2] + z); b[0].rotation.x = pitch; b[1].rotation.x = bend; b[2].rotation.set(neck, yaw * .4, 0); b[3].rotation.set(head, yaw * .6, roll);
    const turn = (p, o, a) => { const dy = p[1] - o[1], dz = p[2] - o[2], c = Math.cos(a), s = Math.sin(a); return [dy * c - dz * s, dy * s + dz * c]; }, hy = J.hip[1] + y, hz = J.hip[2] + z, [cy, cz] = turn(J.chest, J.hip, pitch), T1 = pitch + bend, [sy, sz] = turn(J.sh, J.chest, T1), [ty, tz] = turn(J.th, J.hip, pitch);
    const ik = (oy, oz, gy, gz, l1, l2, way) => { const dy = gy - oy, dz = gz - oz, d = clamp(Math.hypot(dy, dz), Math.abs(l1 - l2) + 1e-3, l1 + l2 - 1e-4), a = Math.atan2(dz, -dy), k = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), u = a + way * k; return [u, Math.atan2(oz + d * Math.sin(a) - oz - l1 * Math.sin(u), d * Math.cos(a) - l1 * Math.cos(u))]; };
    for (let i = 0; i < 2; i++) { const o = 4 + i * 3, [fz, fy] = feet[i], [u, l] = ik(hy + cy + sy, hz + cz + sz, J.paw[1] + fy, J.paw[2] + fz, L.fu, L.fl, -1), A = S.fu - u, D = S.fl - l; b[o].rotation.set(A - T1, 0, (i ? -1 : 1) * splay); b[o + 1].rotation.x = D - A; b[o + 2].rotation.x = -D; }
    for (let i = 0; i < 2; i++) { const o = 10 + i * 3, [fz, fy] = feet[i + 2], F = hock, r = [J.ho[1] - J.pa[1], J.ho[2] - J.pa[2]], c = Math.cos(F), s = Math.sin(F), gy = J.pa[1] + fy + r[0] * c - r[1] * s, gz = J.pa[2] + fz + r[0] * s + r[1] * c, [u, l] = ik(hy + ty, hz + tz, gy, gz, L.hu, L.hm, 1), A = S.hu - u, D = S.hm - l; b[o].rotation.set(A - pitch, 0, (i ? -1 : 1) * splay * 1.4); b[o + 1].rotation.x = D - A; b[o + 2].rotation.x = F - D; }
    for (let i = 0; i < 4; i++) b[16 + i].rotation.set(tail[0] * (i ? 0 : 1) + tail[1] - (i ? 0 : pitch), tail[2] * (.6 + i * .25), 0); for (const i of [20, 21]) b[i].scale.y = 1 - .92 * blink; for (const [i, s] of [[22, 1], [23, -1]]) b[i].rotation.set(-ear * .5, 0, -s * ear * .5);
  }
  drop() { this.root.removeFromParent(); this.sk.dispose(); }
}
const dist = (a, b) => Math.hypot(a[1] - b[1], a[2] - b[2]), mixPose = (a, b, t) => { const o = {}; for (const k of KEYS) { const u = a[k] ?? ZERO[k], v = b[k] ?? ZERO[k]; o[k] = Array.isArray(u) ? u.map((q, i) => Array.isArray(q) ? q.map((e, j) => lerp(e, v[i][j], t)) : lerp(q, v[i], t)) : lerp(u, v, t); } return o; };
const ZERO = { y: 0, z: 0, pitch: 0, bend: 0, neck: 0, head: 0, yaw: 0, roll: 0, feet: [[0, 0], [0, 0], [0, 0], [0, 0]], hock: 0, tail: [0, 0, 0], blink: 0, ear: 0, splay: 0 }, KEYS = Object.keys(ZERO);
export const blend = mixPose;
/** Các dáng đứng yên. */
export const STILL = {
  dog: { sit: { y: -.225, z: -.02, pitch: -.78, bend: .1, neck: .3, head: .4, feet: [[-.045, 0], [-.045, 0], [.13, .004], [.13, .004]], hock: -1.25, tail: [.75, 0, 0], splay: .06 } },
  cat: {
    sit: { y: -.128, z: -.015, pitch: -.92, bend: .16, neck: .32, head: .46, feet: [[-.052, 0], [-.052, 0], [.1, .003], [.1, .003]], hock: -1.2, tail: [-.12, .02, .62], splay: .05 },
    loaf: { y: -.133, pitch: 0, bend: -.08, neck: -.05, head: .12, feet: [[-.005, .006], [-.005, .006], [.075, .004], [.075, .004]], hock: -1.15, tail: [-.12, .02, .72], splay: .05 },
    stretch: { y: .012, pitch: .36, bend: -.03, neck: -.32, head: -.05, feet: [[.085, 0], [.085, 0], [-.01, 0], [-.01, 0]], tail: [.95, .12, 0] },
  },
};
/** Bước đi: ph là pha, v là tốc độ; chân chéo nhau bước cùng lúc khi chạy nước kiệu, lần lượt từng chân khi đi chậm. */
export function gait(kind, ph, v) {
  const k = kind === 'dog' ? 1 : .6, run = smooth(.7, 1.5, v / k), step = Math.min(.12, .035 + v * .055) * k, off = [0, .5, lerp(.75, .5, run), lerp(.25, 0, run)], duty = lerp(.68, .5, run);
  const feet = off.map(o => { const t = (((ph / 6.283 + o) % 1) + 1) % 1; if (t < duty) return [lerp(step, -step, t / duty), 0]; const u = (t - duty) / (1 - duty); return [lerp(-step, step, u * u * (3 - 2 * u)), Math.sin(u * Math.PI) * (.03 + .03 * run) * k]; });
  return { y: -.006 * k + Math.abs(Math.sin(ph)) * .01 * run * k, feet, pitch: Math.sin(ph * 2) * .012, neck: kind === 'cat' ? .1 : 0, head: Math.sin(ph * 2 + 1) * .03 - (kind === 'cat' ? .08 : 0), tail: kind === 'cat' ? [1.05, .12, Math.sin(ph * .5) * .18] : [0, 0, 0] };
}

// Dáng người theo giới tính và tuổi, nắn từ cùng một lưới CC0 của studio nên mọi động tác, tủ đồ vẫn dùng được. Lưới nắn một lần rồi dùng chung.
import * as THREE from 'three';
import { simple } from './light.js';
const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, bell = (c, w, x) => Math.max(0, 1 - ((x - c) / w) ** 2) ** 2, FACE = /^(face|eyewhite|mouth|iris|eyehi|eyeline|lash|brow)$/;
/** Tỉ lệ cả người, đầu, vai (m thêm mỗi bên), độ còng, tốc độ đi. */
export const AGES = { child: { size: .7, head: 1.24, pace: 1 }, teen: { size: .96, head: 1.03, pace: 1.05 }, adult: { size: 1, head: 1, pace: 1 }, middle: { size: .995, head: 1, pace: .92, broad: 1.05 }, elder: { size: .95, head: 1.02, pace: .7, stoop: .2, broad: 1.03 } };
export const frame = f => { const a = AGES[f.age], man = f.sex === 'm'; return { ...a, size: a.size * (man && f.age !== 'child' ? 1.065 : 1) * (f.size ?? 1), shoulder: man ? (f.age === 'child' ? .004 : f.age === 'teen' ? .014 : .024) : 0 }; };

/** Cả nét mặt dùng chung một phép nắn để mắt, mi, mí luôn khớp nhau. */
function manFace(p) {
  const w = bell(1.477, .05, p.y) * ss(.012, .025, Math.abs(p.x)) * ss(.02, .05, p.z); p.y += (1.4755 - p.y) * .2 * Math.min(1, w * 1.6); // mắt hẹp hơn
  const j = ss(1.45, 1.40, p.y); p.x *= 1 + .055 * j; p.y -= .006 * ss(1.425, 1.385, p.y) * ss(0, .04, p.z); // hàm rộng, cằm dài
}
/** Mặt trước cao tới đâu ở từng ô 1 cm: mọi lớp vải ở cùng một chỗ lùi cùng một quãng nên không lẫn vào nhau. */
function front(g) { const P = g.attributes.position, m = new Map(), key = (x, y) => Math.round(x * 100) * 1000 + Math.round(y * 100); for (let i = 0; i < P.count; i++) { const k = key(P.getX(i), P.getY(i)); m.set(k, Math.max(m.get(k) ?? -1, P.getZ(i))); } return (x, y) => { let s = 0, n = 0; for (let a = -3; a < 4; a++) for (let b = -3; b < 4; b++) { const z = m.get(key(x + a * .01, y + b * .01)); if (z > .03) { const w = Math.exp(-(a * a + b * b) / 4); s += z * w; n += w; } } return n ? s / n : 0; }; }
const chest = (p, top, flat) => { const k = bell(1.2, .14, p.y) * ss(.0, .05, p.z) * (1 - ss(.12, .17, Math.abs(p.x))); p.z -= Math.max(0, top(p.x, p.y) - flat) * .85 * k; const w = bell(1.07, .12, p.y) * (1 - ss(.16, .2, Math.abs(p.x))); p.x *= 1 + .1 * w; p.z *= 1 + .06 * w; };
const RULES = {
  hair: p => { if (p.y < 1.525) p.y = 1.525 - (1.525 - p.y) * .52; if (p.z > .04) p.y += .012 * ss(1.56, 1.49, p.y); const s = ss(1.5, 1.44, p.y); p.x *= 1 - .05 * s; }, // tóc ngắn
  tops: (p, top) => chest(p, top, .09), body: (p, top) => { chest(p, top, .074); const a = ss(.14, .2, Math.abs(p.x)); if (p.y > 1.2 && a) { p.y += (p.y - 1.293) * .14 * a; p.z *= 1 + .14 * a; } const n = bell(1.355, .06, p.y) * (1 - ss(.06, .09, Math.abs(p.x))); p.x *= 1 + .16 * n; p.z = -.012 + (p.z + .012) * (1 + .1 * n); },
  shoes: p => { p.z = p.z * 1.07 + .002; p.x += Math.sign(p.x) * .001; },
};
const cache = new WeakMap(), v = new THREE.Vector3();
function warp(g, key, rule) {
  const c = cache.get(g) ?? cache.set(g, {}).get(g); if (c[key]) return c[key]; const n = new THREE.BufferGeometry(), P = g.attributes.position; for (const a in g.attributes) n.setAttribute(a, g.attributes[a]); n.setIndex(g.index); n.morphAttributes = g.morphAttributes; n.morphTargetsRelative = g.morphTargetsRelative;
  const top = front(g), out = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); rule(v, top); v.toArray(out, i * 3); } n.setAttribute('position', new THREE.BufferAttribute(out, 3)); return c[key] = n;
}
/** Lông mày nam dày hơn: nở quanh đường giữa của chính nó. */
function brows(g) { const P = g.attributes.position, xs = Array.from({ length: P.count }, (_, i) => [P.getX(i), P.getY(i)]); let i = 0; return warp(g, 'man', p => { const x = P.getX(i), near = xs.filter(q => Math.abs(q[0] - x) < .007), m = near.reduce((s, q) => s + q[1], 0) / near.length; i++; p.y = m + (p.y - m) * 1.55 - .004; manFace(p); }); }
/** Quần dài: lấy phần chân của thân, nới ra thành ống quanh trục đùi, gối, cổ chân. */
function trousers(g, short = false) {
  const id = short ? 'shorts' : 'pants', lo = short ? .6 : .085, c = cache.get(g) ?? cache.set(g, {}).get(g); if (c[id]) return c[id]; const P = g.attributes.position, N = g.attributes.normal, I = g.index, keep = [], n = new THREE.BufferGeometry(), out = new Float32Array(P.count * 3), nor = new Float32Array(P.count * 3);
  for (let t = 0; t < I.count; t += 3) { const k = [0, 1, 2].map(q => I.getX(t + q)); if (k.every(i => P.getY(i) < 1.03 && (short || P.getY(i) > lo) && Math.abs(P.getX(i)) < .26) && k.some(i => P.getY(i) > lo)) keep.push(...k); }
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = short ? Math.max(lo, P.getY(i)) : P.getY(i), z = P.getZ(i), s = Math.sign(x) || 1, hip = ss(.80, .90, y), kn = Math.max(0, Math.min(1, (y - .105) / .425)), th = Math.max(0, Math.min(1, (y - .53) / .365)), cx = s * (y > .53 ? .056 + .021 * th : .045 + .011 * kn), cz = y > .53 ? -.005 + .007 * th : -.027 + .022 * kn;
    let dx = x - cx, dz = z - cz; const r = Math.hypot(dx, dz) || 1e-4, R = short ? Math.max(r + .012, .092 + .012 * (1 - th)) : Math.max(r + .011, y > .53 ? .067 + .02 * th : .062 + .005 * kn); dx *= R / r; dz *= R / r; let px = cx + dx, pz = cz + dz; if (px * s < .003) px = s * .003; const e = .017 - .013 * ss(.9, .95, y);
    v.set(x + N.getX(i) * e, y + N.getY(i) * e * .4, z + N.getZ(i) * e); px += (v.x - px) * hip; pz += (v.z - pz) * hip; out.set([px, y < .15 ? .15 - (.15 - y) * 1.75 : y, pz], i * 3); nor.set([N.getX(i), N.getY(i) * .4, N.getZ(i)], i * 3);
  }
  for (const a of ['uv', 'skinIndex', 'skinWeight']) n.setAttribute(a, g.attributes[a]); n.setAttribute('position', new THREE.BufferAttribute(out, 3)); n.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); n.setIndex(keep); n.computeVertexNormals(); return c[id] = n;
}
/** Chân trần đi biển: tô lại phần tất trên ảnh da bằng màu da đùi. */
let bare = null;
function barelegs(map, g) {
  if (bare) return bare; const im = map.image, c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); const P = g.attributes.position, T = g.attributes.uv, I = g.index, W = c.width, H = c.height, px = i => [T.getX(i) * W, T.getY(i) * H]; let R = 0, G = 0, B = 0, n = 0;
  for (let i = 0; i < P.count; i++) { const y = P.getY(i); if (y < 1 || Math.abs(P.getX(i)) < .32 || Math.abs(P.getX(i)) > .48) continue; const d = x.getImageData(...px(i).map(Math.floor), 1, 1).data; R += d[0]; G += d[1]; B += d[2]; n++; } x.fillStyle = x.strokeStyle = `rgb(${[R, G, B].map(v => Math.round(v / n))})`; x.lineWidth = W / 256; x.lineJoin = 'round';
  for (let t = 0; t < I.count; t += 3) { const k = [0, 1, 2].map(q => I.getX(t + q)); if (!k.some(i => P.getY(i) < .84 && Math.abs(P.getX(i)) < .22)) continue; x.beginPath(); k.forEach((i, j) => (j ? x.lineTo(...px(i)) : x.moveTo(...px(i)))); x.closePath(); x.fill(); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = map.colorSpace; t.name = 'da-chan-tran'; return bare = t;
}
// ---- nếp nhăn, râu: vẽ thẳng lên ảnh da mặt, tìm chỗ vẽ theo vị trí trên khuôn mặt
const faces = {};
function facePaint(map, g, kind) {
  if (faces[kind]) return faces[kind]; const im = map.image, c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0); const P = g.attributes.position, T = g.attributes.uv, W = c.width, H = c.height;
  const at = (px, py) => { const near = []; for (let i = 0; i < P.count; i++) { if (P.getZ(i) < .02) continue; near.push([(P.getX(i) - px) ** 2 + (P.getY(i) - py) ** 2, i]); } near.sort((a, b) => a[0] - b[0]); let u = 0, w = 0, s = 0; for (const [d, i] of near.slice(0, 4)) { const k = 1 / (d + 1e-7); u += T.getX(i) * k; w += T.getY(i) * k; s += k; } return [u / s * W, w / s * H]; };
  const line = (pts, width, color) => { x.strokeStyle = color; x.lineWidth = width * W / 1024; x.lineCap = x.lineJoin = 'round'; for (const s of [1, -1]) { x.beginPath(); pts.forEach((p, i) => { const q = at(p[0] * s, p[1]); i ? x.lineTo(...q) : x.moveTo(...q); }); x.stroke(); } };
  const fold = (k, w) => { const col = `rgba(150,86,74,${k})`; line([[.017, 1.443], [.025, 1.432], [.029, 1.421]], w, col); line([[.028, 1.452], [.04, 1.447], [.05, 1.449]], w * .8, col); };
  if (kind === 'middle') fold(.4, 3.2); if (/elder/.test(kind)) { fold(.62, 4); line([[0, 1.549], [.022, 1.551], [.044, 1.547]], 3.2, 'rgba(150,86,74,.42)'); line([[0, 1.561], [.02, 1.563], [.038, 1.56]], 3, 'rgba(150,86,74,.34)'); line([[.066, 1.462], [.076, 1.457]], 3, 'rgba(150,86,74,.5)'); line([[.068, 1.47], [.079, 1.47]], 3, 'rgba(150,86,74,.5)'); }
  if (kind === 'elder-m') { for (let i = 0; i < 5; i++) line([[.001, 1.4335 - i * .0009], [.01, 1.4325 - i * .0012], [.02, 1.427 - i * .0014], [.0245, 1.421]], 7, 'rgba(236,236,240,.8)'); } if (kind === 'middle-m') { for (let i = 0; i < 3; i++) line([[.001, 1.4335 - i * .001], [.01, 1.4325 - i * .001], [.018, 1.429 - i * .001]], 5, 'rgba(60,46,46,.4)'); fold(.42, 3.2); }
  const t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = map.colorSpace; t.name = 'face-' + kind; return faces[kind] = t;
}
/** Tham số cho loadAnime: kiểu tóc, cách nắn lưới, ảnh da mặt. */
export function shaper(f) {
  const beach = !!f.wear.beach, man = f.sex === 'm', grown = man && f.age !== 'child', kind = f.age === 'elder' ? (man ? 'elder-m' : 'elder') : f.age === 'middle' ? (man ? 'middle-m' : 'middle') : null;
  return { beach, hair: man ? 'bob' : { long: 'long', bob: 'bob', pony: 'twin' }[f.wear.hair], plain: man,
    simple: (g, n) => { const s = simple(g, n); if (!man) return s; if (n === 'brow') return brows(s); if (FACE.test(n)) return grown ? warp(s, 'man', manFace) : s; const r = RULES[n === 'hairback' ? '' : n]; if (!grown && n === 'shoes') return s; return !r ? s : !grown && n === 'body' ? warp(s, 'boy', (p, top) => chest(p, top, .074)) : warp(s, 'man', r); },
    map: (n, map, g) => (n === 'face' && kind ? facePaint(map, g, kind) : n === 'body' && beach ? barelegs(map, g) : map), pants: man || beach ? g => trousers(g, beach) : null };
}
/** Tỉ lệ xương: vai, đầu. Hoạt ảnh chỉ xoay xương nên các số này giữ nguyên. */
export function build(me, f) { const k = frame(f), b = me.bones; b.L_UpperArm.position.x += k.shoulder; b.R_UpperArm.position.x -= k.shoulder; b.Head.scale.setScalar(k.head); if (k.broad) for (const n of ['Spine1']) b[n].scale.set(k.broad, 1, k.broad); me.stoop = k.stoop ?? 0; return k; }

// Dáng người theo giới tính và tuổi, nắn từ cùng một lưới CC0 của studio nên mọi động tác, tủ đồ vẫn dùng được. Lưới nắn một lần rồi dùng chung.
import * as THREE from 'three';
import { simple } from './light.js';
import { swimTop } from './swim.js';
import { flaps, fitted } from './viet.js';
import { LOOK, DOS, faceRule, lidScale, hairGeo, sleeves, slimArm, noArm, noThigh, lapSkirt } from './grown.js';
const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, bell = (c, w, x) => Math.max(0, 1 - ((x - c) / w) ** 2) ** 2, FACE = /^(face|eyewhite|mouth|iris|eyehi|eyeline|lash|brow)$/;
/** Tỉ lệ cả người, đầu, vai (m thêm mỗi bên), độ còng, tốc độ đi. */
export const AGES = { child: { size: .7, head: 1.24, pace: 1 }, teen: { size: .96, head: 1.03, pace: 1.05 }, adult: { size: 1.05, head: .9, pace: 1 }, middle: { size: 1.035, head: .92, pace: .92, broad: 1.07 }, elder: { size: .985, head: .945, pace: .7, stoop: .3, broad: 1.06 } };
export const frame = f => { const a = AGES[f.age], man = f.sex === 'm'; return { ...a, size: a.size * (man && f.age !== 'child' ? 1.065 : 1) * (f.size ?? 1), shoulder: man ? (f.age === 'child' ? .004 : f.age === 'teen' ? .014 : .026) : /teen|child/.test(f.age) ? 0 : .007 }; };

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
function brows(g, face = manFace, id = 'man') { const P = g.attributes.position, xs = Array.from({ length: P.count }, (_, i) => [P.getX(i), P.getY(i)]); let i = 0; return warp(g, id, p => { const x = P.getX(i), near = xs.filter(q => Math.abs(q[0] - x) < .007), m = near.reduce((s, q) => s + q[1], 0) / near.length; i++; p.y = m + (p.y - m) * 1.55 - .004; face(p); }); }
const thick = g => brows(g, () => {}, 'thick');
/** Quần dài: lấy phần chân của thân, nới ra thành ống quanh trục đùi, gối, cổ chân. */
function trousers(g, short = false) {
  const id = short ? 'shorts' : 'pants', lo = short ? .69 : .085, c = cache.get(g) ?? cache.set(g, {}).get(g); if (c[id]) return c[id]; const P = g.attributes.position, N = g.attributes.normal, I = g.index, keep = [], n = new THREE.BufferGeometry(), out = new Float32Array(P.count * 3), nor = new Float32Array(P.count * 3);
  for (let t = 0; t < I.count; t += 3) { const k = [0, 1, 2].map(q => I.getX(t + q)); if (k.every(i => P.getY(i) < 1.03 && (short || P.getY(i) > lo) && Math.abs(P.getX(i)) < .26) && k.some(i => P.getY(i) > lo)) keep.push(...k); }
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = short ? Math.max(lo, P.getY(i)) : P.getY(i), z = P.getZ(i), s = Math.sign(x) || 1, hip = ss(.80, .90, y), kn = Math.max(0, Math.min(1, (y - .105) / .425)), th = Math.max(0, Math.min(1, (y - .53) / .365)), cx = s * (y > .53 ? .056 + .021 * th : .045 + .011 * kn), cz = y > .53 ? -.005 + .007 * th : -.027 + .022 * kn;
    let dx = x - cx, dz = z - cz; const r = Math.hypot(dx, dz) || 1e-4, R = short ? Math.max(r + .012, .092 + .012 * (1 - th)) : Math.max(r + .011, y > .53 ? .067 + .02 * th : .062 + .005 * kn); dx *= R / r; dz *= R / r; let px = cx + dx, pz = cz + dz; if (px * s < .003) px = s * .003; const e = .017 - .013 * ss(.9, .95, y);
    v.set(x + N.getX(i) * e, y + N.getY(i) * e * .4, z + N.getZ(i) * e); px += (v.x - px) * hip; pz += (v.z - pz) * hip; out.set([px, y < .15 ? .15 - (.15 - y) * 1.75 : y, pz], i * 3); nor.set([N.getX(i), N.getY(i) * .4, N.getZ(i)], i * 3);
  }
  for (const a of ['uv', 'skinIndex', 'skinWeight']) n.setAttribute(a, g.attributes[a]); n.setAttribute('position', new THREE.BufferAttribute(out, 3)); n.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); n.setIndex(keep); n.computeVertexNormals(); return c[id] = n;
}
/** Bỏ phần da nằm hẳn dưới áo bơi để không chọc qua vải. */
function covered(g) {
  const c = cache.get(g) ?? cache.set(g, {}).get(g); if (c.covered) return c.covered; const P = g.attributes.position, I = g.index, idx = [], hid = i => { const x = Math.abs(P.getX(i)), y = P.getY(i); return y > 1.05 && y < 1.36 && x < (y > 1.3 ? .2 : .165) && !(y > 1.27 && Math.hypot(x, P.getZ(i) + .012) < .056); };
  for (let t = 0; t < I.count; t += 3) { const k = [0, 1, 2].map(j => I.getX(t + j)); if (!k.every(hid)) idx.push(...k); } const n = new THREE.BufferGeometry(); for (const a in g.attributes) n.setAttribute(a, g.attributes[a]); n.morphAttributes = g.morphAttributes; n.morphTargetsRelative = g.morphTargetsRelative; n.setIndex(idx); return c.covered = n;
}
/** Chân trần đi biển: tô lại phần tất trên ảnh da bằng màu da đùi. */
const bare = {};
function barelegs(map, g, tone) {
  const id = tone ?? 'da'; if (bare[id]) return bare[id]; const im = map.image, c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); const P = g.attributes.position, T = g.attributes.uv, I = g.index, W = c.width, H = c.height, px = i => [T.getX(i) * W, T.getY(i) * H]; let R = 0, G = 0, B = 0, n = 0;
  for (let i = 0; i < P.count; i++) { const y = P.getY(i); if (y < 1 || Math.abs(P.getX(i)) < .32 || Math.abs(P.getX(i)) > .48) continue; const d = x.getImageData(...px(i).map(Math.floor), 1, 1).data; R += d[0]; G += d[1]; B += d[2]; n++; } x.fillStyle = x.strokeStyle = tone ?? `rgb(${[R, G, B].map(v => Math.round(v / n))})`; x.lineWidth = W / 256; x.lineJoin = 'round';
  for (let t = 0; t < I.count; t += 3) { const k = [0, 1, 2].map(q => I.getX(t + q)); if (!k.some(i => P.getY(i) < .84 && Math.abs(P.getX(i)) < .22)) continue; x.beginPath(); k.forEach((i, j) => (j ? x.lineTo(...px(i)) : x.moveTo(...px(i)))); x.closePath(); x.fill(); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = map.colorSpace; t.name = 'chan-' + id; return bare[id] = t;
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
/** Kiểu tóc người lớn: chọn riêng cho từng người, còn lại theo mã tên. */
const STYLE = { ngan: 'wave', hoa: 'shortf', cuc: 'bun', van: 'bun', lanh: 'perm', tu: 'perm', phuong: 'perm', sen: 'knot', thuy: 'shortf', hong: 'low', dao: 'wave', nga: 'wave', chau: 'wave', thanh: 'low', yen: 'low', han: 'low', truc: 'shortf', kim: 'knot', binh: 'part', tam: 'bald', tuan: 'swept', tho: 'bald', bay: 'crop', sau: 'swept', nam5: 'crop', long: 'part', quan: 'swept', lam: 'part', bach: 'swept' };
const PICK = { f: { adult: ['wave', 'low', 'shortf', 'knot'], middle: ['shortf', 'perm', 'knot'], elder: ['bun', 'perm', 'knot'] }, m: { adult: ['part', 'crop', 'swept'], middle: ['part', 'swept', 'crop'], elder: ['bald', 'swept', 'crop'] } };
export const styleOf = f => (/teen|child/.test(f.age) ? null : STYLE[f.id] ?? (l => l[[...f.id].reduce((s, c) => s * 31 + c.charCodeAt(0) >>> 0, 7) % l.length])(PICK[f.sex][f.age]));
/** Lưới mặt theo tuổi, kèm độ dời nhắm mắt đã co theo. */
function aged(g, n, key) { const L = LOOK[key], had = cache.get(g)?.[key], o = warp(g, key, faceRule(L, n)); if (!had && g.morphAttributes.position) { const P = g.attributes.position, k = lidScale(L, n); o.morphAttributes = { ...g.morphAttributes, position: g.morphAttributes.position.map(m => { const a = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { const q = k(P.getX(i), P.getY(i)); a[i * 3] = m.getX(i); a[i * 3 + 1] = m.getY(i) * q; a[i * 3 + 2] = m.getZ(i); } return new THREE.BufferAttribute(a, 3); }) }; } return o; }
/** Thân áo nữ: eo, bụng đầy dần theo tuổi, ngực thấp và phẳng hơn. */
const matron = (k, skin) => (p, top) => { if (skin && p.y < 1.27 && p.y > .95 && Math.abs(p.x) < .17) { p.x *= .93; p.z *= .86; } const w = bell(1.06, .13, p.y) * (1 - ss(.16, .2, Math.abs(p.x))); p.x *= 1 + .12 * k * w; p.z *= 1 + (p.z > 0 ? .22 : .06) * k * w; const c = bell(1.21, .1, p.y) * ss(0, .05, p.z) * (1 - ss(.12, .17, Math.abs(p.x))); p.z -= Math.max(0, top(p.x, p.y) - .1) * .5 * k * c; };
/** Đùi thu nhỏ dưới váy dài để ngồi xuống không chọc qua vải. */
const thigh = p => { const k = (.14 + .1 * ss(.46, .56, p.y)) * ss(.24, .36, p.y) * ss(.88, .78, p.y); if (!k || Math.abs(p.x) > .2) return; const c = Math.sign(p.x) * (p.y > .53 ? .066 : .054); p.x = c + (p.x - c) * (1 - k); p.z *= 1 - k; };
/** Tham số cho loadAnime: kiểu tóc, cách nắn lưới, ảnh da mặt. */
export function shaper(f) {
  const beach = !!f.wear.beach, man = f.sex === 'm', old = !/teen|child/.test(f.age), grown = man && f.age !== 'child', kind = f.age === 'elder' ? (man ? 'elder-m' : 'elder') : f.age === 'middle' ? (man ? 'middle-m' : 'middle') : null, slacks = f.wear.legs === 'pants', look = `${f.age}-${f.sex}`, plump = { middle: .6, elder: 1 }[f.age], style = styleOf(f), dai = !!f.wear.dai;
  const tuck = p => { if (dai) fitted(p); }, cut = dai ? 'dai' : ''; // thân áo dài thắt eo, vạt áo nằm gọn trong tà
  const arm = r => (old && !beach ? (p, top) => { r?.(p, top); slimArm(p); tuck(p); } : r);
  const bare0 = g => ((old || dai) && !beach ? noArm(g) : g), maxi = !man && old && !beach && !slacks && f.wear.bottom === 'longskirt';
  const L = { beach, brow: old, hair: old ? 'none' : man ? 'bob' : { long: 'long', bob: 'bob', pony: 'twin' }[f.wear.hair], plain: man, plainSkirt: old, drop: beach ? (man ? /^(clip|tops)$/ : /^(clip|bow|tops)$/) : !old ? (dai ? /^(clip|skirt|bow)$/ : null) : man ? /^clip$/ : slacks ? /^(clip|skirt|bow)$/ : f.age === 'adult' ? /^(clip|bow)$/ : /^(clip|bow|lash)$/,
    extra: [...(beach ? [{ name: 'swim', color: true, raw: true, make: b => swimTop(b, f.wear.topC ?? f.wear.shirt, f.wear.topC ? f.wear.shirt : f.wear.skirt, man) }] : []), ...(old ? [{ name: 'locks', color: true, hair: true, make: (_, b) => hairGeo(style, b, f.gear?.some(q => /cap|straw|beret|band|nonla|khandong|man/.test(q))) }, ...(beach ? [] : [{ name: 'sleeve', make: sleeves }])] : dai ? [{ name: 'sleeve', make: sleeves }] : []), ...(dai ? [{ name: 'taodai', make: flaps }] : [])],
    simple: (g, n) => { const s = simple(g, n); if (old && FACE.test(n)) return aged(man && n === 'brow' ? thick(s) : s, n, look); if (!man && n === 'skirt' && maxi) return lapSkirt(s, 0, 1); if (!man) return n === 'tops' && !old && dai ? bare0(warp(s, 'dai', p => { slimArm(p); tuck(p); })) : n === 'tops' && old ? bare0(warp(s, look + beach + cut, arm(matron(plump ?? .15)))) : old && !beach && n === 'body' ? (g => (maxi ? noThigh(g) : g))(warp(s, look + maxi, (p, top) => { if (plump) matron(plump, true)(p, top); if (maxi) thigh(p); })) : s; if (n === 'brow') return brows(s); if (FACE.test(n)) return grown ? warp(s, 'man', manFace) : s; const r = RULES[n === 'hairback' ? '' : n]; if (!grown && n === 'shoes') return s; return !r ? s : !grown && n === 'body' ? warp(s, 'boy', (p, top) => chest(p, top, .074)) : n === 'tops' ? bare0(warp(s, 'man' + (old && !beach) + cut, arm(r))) : warp(s, 'man', r); },
    map: (n, map, g) => (n === 'face' && kind ? facePaint(map, g, kind) : n === 'body' && beach ? barelegs(map, g) : n === 'body' && old && !man ? barelegs(map, g, '#5a4a4c') : map), pants: man || beach || slacks ? g => trousers(g, beach) : null }; if (beach) L.simple = (f0 => (g, n) => (n === 'body' ? covered(f0(g, n)) : f0(g, n)))(L.simple); return L;
}
/** Tỉ lệ xương: vai, đầu. Hoạt ảnh chỉ xoay xương nên các số này giữ nguyên. */
export function build(me, f) { const k = frame(f), b = me.bones; b.L_UpperArm.position.x += k.shoulder; b.R_UpperArm.position.x -= k.shoulder; b.Head.scale.setScalar(k.head); if (k.broad) for (const n of ['Spine1']) b[n].scale.set(k.broad, 1, k.broad); me.stoop = k.stoop ?? 0; return k; }

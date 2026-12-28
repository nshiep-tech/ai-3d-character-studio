// Áo bơi thể thao may từ một khối liền (trường khoảng cách), dáng suông, tay ngắn, cổ tròn; tay và cổ là mảnh khác màu nên đường nối sắc nét.
import * as THREE from 'three';
import { skin } from '../skin.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, melt = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
/** Số đo theo độ cao: nửa bề ngang, mặt trước, mặt sau (mét). */
const CUT = { f: [[.93, .166, .118, -.112], [1, .148, .127, -.094], [1.07, .134, .13, -.078], [1.13, .134, .134, -.076], [1.19, .14, .138, -.08], [1.25, .15, .128, -.084], [1.3, .145, .096, -.08], [1.345, .115, .06, -.072]], m: [[.93, .166, .118, -.112], [1, .15, .127, -.094], [1.07, .142, .132, -.08], [1.13, .142, .124, -.078], [1.19, .148, .114, -.08], [1.25, .156, .108, -.084], [1.3, .15, .092, -.08], [1.345, .118, .062, -.072]] };
const row = (T, y) => { let i = 0; while (i < T.length - 2 && y > T[i + 1][0]) i++; const a = T[i], b = T[i + 1], t = clamp((y - a[0]) / (b[0] - a[0])), s = t * t * (3 - 2 * t); return [1, 2, 3].map(k => mix(a[k], b[k], s)); };
const rod = (x, y, z, a, b, ra, rb) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], t = clamp(((x - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2)); return Math.hypot(x - a[0] - d[0] * t, y - a[1] - d[1] * t, z - a[2] - d[2] * t) - mix(ra, rb, t); };
const trunk = T => p => { const x = Math.abs(p.x), [hx, zf, zb] = row(T, p.y), cz = (zf + zb) / 2, hz = (zf - zb) / 2, e = Math.sqrt((x / hx) ** 2 + ((p.z - cz) / hz) ** 2), d = Math.max((e - 1) * Math.min(hx, hz), p.y - 1.312), yoke = rod(x, p.y, p.z, [.03, 1.322, -.014], [.15, 1.29, -.004], .038, .046); return melt(d, yoke, .045); };
const sleeve = p => { const x = Math.abs(p.x); return rod(x, p.y, p.z, [.09, 1.293, -.004], [.33, 1.286, .001], .049, .057); };
/** Viền cổ: một ống nhỏ chạy đúng theo mép vải quanh cổ. */
function collar(fn) {
  const M = 28, S = 6, p = new THREE.Vector3(), m = { pos: [], nor: [], idx: [] }; let h = Array.from({ length: M }, (_, k) => { const t = k / M * 6.2832; let y = 1.42; while (y > 1.25 && fn(p.set(Math.sin(t) * .0572, y, -.014 + Math.cos(t) * .052)) > 0) y -= .002; return y; }); for (let n = 0; n < 2; n++) h = h.map((y, k) => y * .5 + (h[(k + 1) % M] + h[(k + M - 1) % M]) * .25);
  h.forEach((y, k) => { const t = k / M * 6.2832; for (let j = 0; j < S; j++) { const u = j / S * 6.2832, a = Math.cos(u), b = Math.sin(u); m.pos.push(Math.sin(t) * (.0572 + a * .0085), y + b * .011, -.014 + Math.cos(t) * (.052 + a * .0085)); m.nor.push(Math.sin(t) * a, b, Math.cos(t) * a); const A = k * S + j, B = k * S + (j + 1) % S, C = (k + 1) % M * S + j, D = (k + 1) % M * S + (j + 1) % S; m.idx.push(A, C, B, B, C, D); } }); return m;
}

/** Cắt lưới theo một đường may: giữ phía keep > 0, chẻ đúng tam giác nên mép vải thẳng. */
function snip(m, keep) {
  const v = Array.from({ length: m.pos.length / 3 }, (_, i) => keep(m.pos[i * 3], m.pos[i * 3 + 1], m.pos[i * 3 + 2])), made = new Map(), idx = [], cut = (a, b) => { const k = a < b ? a + ',' + b : b + ',' + a; if (made.has(k)) return made.get(k); const t = v[a] / (v[a] - v[b]), o = m.pos.length / 3; for (let j = 0; j < 3; j++) { m.pos.push(mix(m.pos[a * 3 + j], m.pos[b * 3 + j], t)); m.nor.push(mix(m.nor[a * 3 + j], m.nor[b * 3 + j], t)); } made.set(k, o); return o; };
  for (let i = 0; i < m.idx.length; i += 3) { const T = m.idx.slice(i, i + 3), out = []; for (let j = 0; j < 3; j++) { const a = T[j], b = T[(j + 1) % 3]; if (v[a] >= 0) out.push(a); if (v[a] >= 0 !== v[b] >= 0) out.push(cut(a, b)); } for (let j = 2; j < out.length; j++) idx.push(out[0], out[j - 1], out[j]); }
  const to = new Map(), pos = [], nor = []; m.idx = idx.map(i => { if (!to.has(i)) { to.set(i, pos.length / 3); pos.push(...m.pos.slice(i * 3, i * 3 + 3)); nor.push(...m.nor.slice(i * 3, i * 3 + 3)); } return to.get(i); }); m.pos = pos; m.nor = nor;
}

const cache = new WeakMap();
export function swimTop(body, main, trim, man) {
  if (new THREE.Color(main).getHexString() === new THREE.Color(trim).getHexString()) trim = '#ffffff'; const id = main + trim + man, had = cache.get(body) ?? cache.set(body, {}).get(body); if (had[id]) return had[id];
  const P = body.attributes.position, SI = body.attributes.skinIndex, SW = body.attributes.skinWeight, near = []; for (let i = 0; i < P.count; i++) if (P.getY(i) > .88 && P.getY(i) < 1.42 && Math.abs(P.getX(i)) < .32) near.push(i);
  const pos = [], nor = [], col = [], si = [], sw = [], idx = [], add = (fn, box, cell, color, cuts = []) => {
    const s = box ? skin([[fn, 0, 1e-4]], box, cell) : collar(fn); for (const k of cuts) snip(s, k); const c = new THREE.Color(color), o = pos.length / 3;
    for (let i = 0; i < s.pos.length; i += 3) { const [x, y, z] = s.pos.slice(i, i + 3), best = []; for (const k of near) { const d = (P.getX(k) - x) ** 2 + (P.getY(k) - y) ** 2 + (P.getZ(k) - z) ** 2; if (best.length < 8 || d < best[7][0]) { best.push([d, k]); best.sort((a, b) => a[0] - b[0]); best.length = Math.min(8, best.length); } }
      const w = new Map(); for (const [d, k] of best) for (let j = 0; j < 4; j++) { const b = SI.getComponent(k, j); w.set(b, (w.get(b) ?? 0) + SW.getComponent(k, j) / (d + 2e-4)); } const top = [...w].sort((a, b) => b[1] - a[1]).slice(0, 4), sum = top.reduce((q, t) => q + t[1], 0); for (let j = 0; j < 4; j++) { si.push(top[j]?.[0] ?? 0); sw.push((top[j]?.[1] ?? 0) / sum); } pos.push(x, y, z); nor.push(...s.nor.slice(i, i + 3)); col.push(c.r, c.g, c.b); }
    for (const i of s.idx) idx.push(o + i); };
  add(trunk(CUT[man ? 'm' : 'f']), [[-.2, .9, -.15], [.2, 1.42, .17]], .019, main, [(x, y) => y - .95, (x, y) => Math.max(.152 - Math.abs(x), 1.2 - y), (x, y, z) => Math.max(Math.hypot(x / 1.1, z + .014) - .052, 1.24 - y)]); for (const s of [-1, 1]) add(sleeve, s < 0 ? [[-.31, 1.21, -.08], [-.11, 1.37, .08]] : [[.11, 1.21, -.08], [.31, 1.37, .08]], .017, trim, [x => .268 - Math.abs(x), x => Math.abs(x) - .14]); add(trunk(CUT[man ? 'm' : 'f']), null, 0, trim);
  const n = new THREE.BufferGeometry(); for (const [k, a, z] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 3], ['skinWeight', sw, 4]]) n.setAttribute(k, new THREE.Float32BufferAttribute(a, z)); n.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint16Array(si), 4)); n.setIndex(idx); return had[id] = n;
}

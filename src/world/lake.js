// Rìa đảo và ngoài khơi: vách đá, đá tảng dưới chân sóng, cổng đỏ giữa biển, chùa trên đảo nhỏ, rào gỗ trên mép vách.
import * as THREE from 'three';
import { rng } from './anime.js';
import { Kit, buildingMaterial, roofMaterial } from './kit.js';
import { toriiGate, pagoda } from './scenic.js';
import { rowboat } from './boats.js';
import { crag, rockMaterial } from './rock.js';
import { rawHeight, slope } from './terrain.js';
import { LAKE } from './layout.js';

/** Đoạn rào gỗ và kè đá sát bờ: chỗ dừng chân tự nhiên trước mặt nước. */
const EDGE = [[[-107.2, -30], [-107.2, 26]], [[-100, -73.2], [32, -73.2]], [[59, -73.2], [68, -73.2]], [[179.2, -72], [179.2, -8]]];

export function buildLake(root, inst, { light, small }) {
  const r = rng(733), L = LAKE.level;
  const k = new Kit();
  { const G = LAKE.gate; k.at(G.x, L - 0.5, G.z, 0, q => { q.with(q.base.clone().identity().makeScale(2.1, 2.1, 2.1), s => toriiGate(s, 2)); for (const e of [-1, 1]) for (const z of [-1.5, 1.5]) { q.cyl(0.32, 0.26, 4, e * 4.2, -1, z, '#d8402f', 9); q.beam([e * 4.2, 2.2, -1.5], [e * 4.2, 2.2, 1.5], 0.2, '#d8402f'); } }); } // cổng lớn bốn chân phụ, đứng trong nước
  k.at(LAKE.shrine[0], rawHeight(...LAKE.shrine) + 1.6, LAKE.shrine[1], 90, q => pagoda(q));
  for (const [x, z, a] of [[-63, -98, 24], [-126, -12, 70], [4, -96, -30], [201, -40, 80], [-128, 40, 30], [150, -98, -60]]) k.at(x, L - 0.12, z, a, q => rowboat(q, false));
  // kè đá và rào gỗ thấp: cọc đứng, hai thanh ngang hơi võng
  for (const [a, b] of EDGE) { const len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(len / 2.2); let was = null; for (let i = 0; i <= n; i++) { const x = a[0] + (b[0] - a[0]) * i / n, z = a[1] + (b[1] - a[1]) * i / n, y = rawHeight(x, z); k.cyl(0.075, 0.065, 1.15, x, y - 0.15, z, i % 2 ? '#a77f5a' : '#b58d66', 7); k.cyl(0.085, 0.03, 0.06, x, y + 1, z, '#8a6350', 7); if (was) for (const u of [0.86, 0.48]) k.beam([was[0], was[1] + u, was[2]], [x, y + u, z], 0.055, '#c39a70'); was = [x, y, z]; } }
  { const g = k.geometry(), m = new THREE.Mesh(g, [buildingMaterial(), roofMaterial()]); if (!g.userData.roof) m.material = buildingMaterial(); g.computeBoundingSphere(); root.add(m); }

  // ---- vách đá quanh đảo: khối đá góc cạnh ốp theo sườn dựng, đá tảng dưới chân sóng
  const wall = [], foot = [], isle = [], rimmed = (x, z) => { const e = Math.max(-108 - x, x - 180, -74 - z); return e > 1 && e < 34; }, up = (x, z) => [(rawHeight(x + 1, z) - rawHeight(x - 1, z)) / 2, (rawHeight(x, z + 1) - rawHeight(x, z - 1)) / 2];
  for (let i = 0; i < 16000 && wall.length < (light ? 380 : small ? 620 : 900); i++) { const s = r(), x = s < 0.27 ? -109 - r() * 28 : s < 0.54 ? 181 + r() * 26 : -120 + r() * 312, z = s < 0.54 ? -86 + r() * (s < 0.27 ? 130 : 150) : -75 - r() * 28; if (!rimmed(x, z)) continue; const y = rawHeight(x, z), [gx, gz] = up(x, z), g = Math.hypot(gx, gz); if (y > -7 && y < 7 && g > 1) wall.push({ x: x - gx / g * 0.3, y: y - 0.9, z: z - gz / g * 0.3, a: Math.atan2(-gx, -gz), s: 1.25 + r() * 1.5, t: r() }); }
  for (let i = 0; i < 9000 && foot.length < (light ? 160 : 380); i++) { const s = r(), x = s < 0.27 ? -112 - r() * 34 : s < 0.54 ? 184 + r() * 32 : -130 + r() * 330, z = s < 0.54 ? -90 + r() * 170 : -78 - r() * 34, y = rawHeight(x, z); if (Math.max(-108 - x, x - 180, -74 - z) > 3 && y < -4.6 && y > -8.5 && Math.sin(x * 0.19) + Math.sin(z * 0.23 + 1) > -0.4) foot.push({ x, z, y: Math.max(y, -5.7) + 0.2, s: 0.5 + r() * r() * 2.6, a: r() * 6, t: r() }); }
  for (const [ix, iz, ir] of LAKE.isles) for (let i = 0; i < (light ? 14 : 30); i++) { const a = r() * 6.28, d = ir * (0.68 + r() * 0.34), x = ix + Math.cos(a) * d, z = iz + Math.sin(a) * d, y = rawHeight(x, z); if (y > -8 && y < 1.5 && Math.hypot(x - LAKE.shrine[0], z - LAKE.shrine[1]) > 7) isle.push({ x, z, y: y - 0.7, a: Math.atan2(Math.cos(a), Math.sin(a)), s: 1.2 + r() * 1.7, t: r() }); }
  const tone = q => ['#ffffff', '#e8e2dc', '#d9d6dd', '#f3ebe0'][Math.floor(q.t * 4)], put = (o, q) => { o.position.set(q.x, q.y, q.z); o.rotation.set((q.t - 0.5) * 0.16, q.a, (q.t * 7 % 1 - 0.5) * 0.16); o.scale.set(q.s * 1.15, q.s * (0.95 + q.t * 0.5), q.s * 0.8); }, M = rockMaterial();
  for (const [seed, list, near] of [[3, wall, 60], [5, isle, 0], [8, foot, 40]]) { if (near && !light) inst(crag(seed, small ? 1 : 2), M, list, put, { color: tone, to: near, cast: true }); inst(crag(seed, 0), M, list, put, { color: tone, from: near && !light ? near : 0 }); } void slope;
  return { waters: [], setTime() {} };
}

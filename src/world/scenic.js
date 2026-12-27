// Những góc rất Nhật: chùa năm tầng, hầm cổng torii, giàn tử đằng, cờ cá chép qua sông, mặt tiền phố có rèm noren và lồng đèn.
import { rng } from './anime.js';
const RED = '#d9503a', INKY = '#3f3a52', WOOD = '#7a5240';

/** Cổng torii: cột thon, xà trên cong hai đầu. half = nửa bề ngang. */
export function toriiGate(k, half = 2) {
  const s = half / 2, H = 3.75 * (0.55 + 0.45 * s), sweep = (w, y, up) => Array.from({ length: 9 }, (_, i) => { const t = i / 4 - 1; return [t * w, y + up * t * t * Math.abs(t), 0]; }), bar = (P, h, d, c) => { for (let i = 0; i < P.length - 1; i++) { const [a, b] = [P[i], P[i + 1]], z = d / 2, q = (u, v, e, f) => k.quad(u, v, e, f, 'plain', c), T = (p, dy, dz) => [p[0], p[1] + dy, dz]; q(T(a, 0, z), T(b, 0, z), T(b, h, z), T(a, h, z)); q(T(b, 0, -z), T(a, 0, -z), T(a, h, -z), T(b, h, -z)); q(T(a, h, z), T(b, h, z), T(b, h, -z), T(a, h, -z)); q(T(a, 0, -z), T(b, 0, -z), T(b, 0, z), T(a, 0, z)); if (!i) q(T(a, 0, -z), T(a, 0, z), T(a, h, z), T(a, h, -z)); if (i === P.length - 2) q(T(b, 0, z), T(b, 0, -z), T(b, h, -z), T(b, h, z)); } };
  for (const e of [-1, 1]) { k.tube([[e * half * 1.03, -0.4, 0], [e * half * 0.97, H, 0]], [0.18 * s + 0.03, 0.14 * s + 0.03], RED, 12); k.cyl(0.29 * s + 0.04, 0.25 * s + 0.04, 0.42, e * half * 1.03, -0.05, 0, INKY, 12); }
  bar(sweep(half * 1.38, H - 0.08, 0.2 * s), 0.26 * s + 0.03, 0.36 * s + 0.04, RED); bar(sweep(half * 1.46, H + 0.2 * s, 0.24 * s), 0.14 * s + 0.02, 0.5 * s + 0.05, INKY); bar(sweep(half * 1.18, H - 0.82 * (0.4 + 0.6 * s), 0), 0.2 * s + 0.02, 0.2, RED); k.box(0.34 * s + 0.05, 0.52 * s + 0.06, 0.12, 0, H - 0.6 * (0.4 + 0.6 * s), 0, 'sign');
}
/** Chùa năm tầng, cao khoảng 15 m kể cả cột chóp. */
export function pagoda(k) {
  const roof = '#6f9a94'; k.box(7, 3.4, 7, 0, -2.6, 0, 'block', '#e2dfe6', 2); k.box(6, 0.5, 6, 0, 0.8, 0, 'block', '#efecf0', 2); for (let i = 0; i < 5; i++) k.box(1.8, 0.2, 0.32, 0, -0.1 + i * 0.2, 4.6 - i * 0.28, 'plain', '#d9d5dd'); // nền đá và bậc
  let y = 1.3; for (let i = 0; i < 5; i++) { const w = 3.9 - i * 0.46, h = i ? 1.32 : 1.95, f = w / 2;
    k.box(w, h, w, 0, y, 0, 'plain', '#fdf6ea'); for (const a of [0, 90, 180, 270]) k.at(0, y, 0, a, q => { for (const t of [-1, -0.36, 0.36, 1]) q.box(0.15, h, 0.15, t * (f - 0.05), 0, f - 0.02, 'plain', RED); q.box(w + 0.08, 0.16, 0.12, 0, h - 0.18, f, 'plain', RED); q.box(w + 0.08, 0.12, 0.12, 0, h * 0.42, f, 'plain', RED); q.quad([-w * 0.16, 0.05, f + 0.03], [w * 0.16, 0.05, f + 0.03], [w * 0.16, h - 0.2, f + 0.03], [-w * 0.16, h - 0.2, f + 0.03], i ? 'shoji' : 'door'); for (const t of [-1, 1]) q.quad([t * w * 0.33 - w * 0.12, h * 0.5, f + 0.02], [t * w * 0.33 + w * 0.12, h * 0.5, f + 0.02], [t * w * 0.33 + w * 0.12, h - 0.22, f + 0.02], [t * w * 0.33 - w * 0.12, h - 0.22, f + 0.02], 'shutter', '#7fae8c');
      q.box(w + 0.95, 0.08, 0.1, 0, 0, f + 0.42, 'plain', '#c98a5c'); q.box(w + 0.95, 0.06, 0.06, 0, 0.42, f + 0.42, 'plain', RED); for (let t = -3; t <= 3; t++) q.box(0.05, 0.42, 0.05, t * (w + 0.9) / 6.1, 0, f + 0.42, 'plain', RED); for (let t = -4; t <= 4; t++) q.box(0.11, 0.2, 0.75, t * w / 8.6, h - 0.06, f + 0.3, 'plain', '#c98a5c'); });
    k.box(w + 0.9, 0.1, w + 0.9, 0, y - 0.06, 0, 'plank', '#d9a878', 1.4); y += h + 0.12; k.hip(w, w, y, i === 4 ? 1.25 : 0.72, 1.08 - i * 0.05, roof); y += i === 4 ? 1.25 : 0.5; }
  k.box(0.5, 0.3, 0.5, 0, y, 0, 'plain', '#8a7a4a'); k.tube([[0, y, 0], [0, y + 3, 0]], [0.06, 0.03], '#c9a24a', 6); for (let i = 0; i < 7; i++) k.cyl(0.3 - i * 0.025, 0.3 - i * 0.025, 0.07, 0, y + 0.55 + i * 0.24, 0, '#d8b04e', 10); k.cyl(0.02, 0.12, 0.14, 0, y + 2.62, 0, '#e8c25a', 8); k.cyl(0.12, 0.02, 0.2, 0, y + 2.76, 0, '#e8c25a', 8);
}
/** Giàn gỗ dọc theo X; điểm treo chùm hoa ghi vào racemes. */
export function wisteria(k, { x, z, half, h }, racemes) {
  const r = rng(61), n = Math.round((x[1] - x[0]) / 2.6), c = (x[0] + x[1]) / 2, L = x[1] - x[0];
  for (let i = 0; i <= n; i++) { const px = x[0] + L * i / n; for (const s of [-1, 1]) { k.box(0.16, h, 0.16, px, 0, z + s * half, 'plank', '#a9795a'); k.beam([px, h - 0.6, z + s * half], [px, h, z + s * (half - 0.55)], 0.09, WOOD); } k.box(0.12, 0.16, half * 2 + 0.9, px, h, z, 'plank', '#a9795a'); }
  for (const s of [-1, 1]) k.box(L + 0.9, 0.16, 0.14, c, h - 0.12, z + s * half, 'plank', '#a9795a'); for (let i = 0; i < 9; i++) k.box(L + 0.9, 0.06, 0.06, c, h + 0.16, z - half - 0.2 + i * (half * 2 + 0.4) / 8, 'plain', WOOD);
  for (let px = x[0] - 0.2; px < x[1] + 0.2; px += 0.34) for (let q = -half - 0.15; q <= half + 0.15; q += 0.42) if (r() < 0.86) racemes.push({ x: px + r() * 0.2, z: z + q + (r() - 0.5) * 0.2, y: h + 0.12, s: 0.65 + r() * 0.6 + 0.25 * (Math.abs(q) > half - 0.3), c: Math.floor(r() * 4) });
}
/** Dây cờ cá chép (koinobori) căng ngang sông, gốc giữa dây. */
export function carpRope(k) {
  const W = 8.4, sag = t => -0.55 * 4 * t * (1 - t), at = t => [-W + 2 * W * t, sag(t), 0]; k.tube(Array.from({ length: 13 }, (_, i) => at(i / 12)), 0.025, INKY, 4); for (const s of [-1, 1]) { k.tube([[s * W, -6.6, 0], [s * W, 0.35, 0]], [0.09, 0.06], '#e9e2d6', 7); k.cyl(0.16, 0.02, 0.26, s * W, 0.35, 0, '#e8c25a', 8); }
  ['#3a4a78', '#d8483f', '#3f8fc0', '#f08a5a', '#5fa47a', '#3a4a78', '#e88aa8'].forEach((c, i) => { const t = (i + 1) / 8, p = at(t), L = 3.1 - (i % 3) * 0.5, R = 0.3 * L / 2.6;
    k.tube([p, [p[0], p[1] - 0.25, 0.05]], 0.012, INKY, 3); const y0 = p[1] - 0.25 - R, wave = u => 0.13 * L * Math.sin(u * 4.4 + i) * u, rad = u => R * (u < 0.12 ? 0.75 + u * 2 : 1 - 0.62 * ((u - 0.12) / 0.88) ** 1.5);
    k.surf((u, v) => { const a = v * Math.PI * 2, q = rad(u); return [p[0] + Math.cos(a) * q * 0.8 + wave(u), y0 + Math.sin(a) * q - u * u * 0.5 * L * 0.35, u * L]; }, [0, 0.06, 0.14, 0.3, 0.46, 0.62, 0.78, 0.9, 1], Array.from({ length: 11 }, (_, j) => j / 10), { name: 'koi', color: u => (u < 0.06 ? '#ffffff' : c), flip: -1 });
    const e = [p[0] + wave(1), y0 - 0.175 * L, L]; for (const s of [-1, 1]) k.quad([e[0], e[1] - 0.06 * L, e[2]], [e[0], e[1] + 0.06 * L, e[2]], [e[0] + s * 0.03, e[1] + s * 0.17 * L + 0.05, e[2] + 0.24 * L], [e[0], e[1] + s * 0.04 * L, e[2] + 0.14 * L], 'plain', c); // đuôi
    for (const s of [-1, 1]) { const m = [p[0] + s * R * 0.78 * 0.9, y0 + R * 0.35, 0.15 * L]; k.at(m[0], m[1], m[2], s * 90, q => { q.cyl(0, 0, 0.01, 0, 0, 0, '#ffffff', 3); q.quad([-0.09, -0.09, 0.03], [0.09, -0.09, 0.03], [0.09, 0.09, 0.03], [-0.09, 0.09, 0.03], 'plain', '#fffdf6'); q.quad([-0.045, -0.045, 0.045], [0.045, -0.045, 0.045], [0.045, 0.045, 0.045], [-0.045, 0.045, 0.045], 'plain', '#2f2b3c'); }); } });
}
/** Đồ trước cửa hàng: rèm noren, lồng đèn dưới mái hiên, cờ nobori, biển đứng, tường hông có cửa sổ và ván ốp. */
export function shopDress(k, { w, d, f, F, floors, tint, v, cloth, sign }) {
  const deep = ['#33528f', '#8f3a3f', '#3f6f5f', '#7a4a86', '#a8603a'][tint];
  k.quad([-w * 0.12, 1.75, f + 0.16], [w * 0.13, 1.75, f + 0.16], [w * 0.13, 2.38, f + 0.12], [-w * 0.12, 2.38, f + 0.12], tint % 2 ? 'norenB' : 'norenA', deep); k.beam([-w * 0.14, 2.4, f + 0.13], [w * 0.15, 2.4, f + 0.13], 0.05, WOOD);
  for (let i = 0; i < 4; i++) { const x = -w * 0.42 + i * w * 0.28, y = 1.92, z = f + 1.2; k.cyl(0.08, 0.15, 0.09, x, y, z, '#ffffff', 9, tint % 3 ? 'lantern' : 'chochin'); k.cyl(0.15, 0.15, 0.16, x, y + 0.09, z, '#ffffff', 9, tint % 3 ? 'lantern' : 'chochin'); k.cyl(0.15, 0.08, 0.09, x, y + 0.25, z, '#ffffff', 9, tint % 3 ? 'lantern' : 'chochin'); }
  if (v < 0.6) k.at(-w * 0.5 + 0.12, 0, f + 1.05, 18, q => { q.tube([[0, 0, 0], [0, 2.5, 0]], 0.022, '#f4f1ea', 5); q.quad([0.03, 0.7, 0], [0.55, 0.66, 0.05], [0.55, 2.36, 0.05], [0.03, 2.4, 0], 'nobori', cloth); q.cyl(0.18, 0.15, 0.12, 0, 0, 0, '#5a5570', 8); });
  if (tint % 2) { k.at(-w * 0.12, 0, f + 1.1, 8, q => { q.box(0.62, 0.95, 0.05, 0, 0.06, 0.1, 'plank', '#b98a62'); q.box(0.5, 0.72, 0.03, 0, 0.2, 0.14, sign); }); } else k.box(0.95, 1.75, 0.7, w * 0.28, 0, f + 0.55, 'shopB', deep);
  // tường hông: ván ốp chân tường, cửa sổ, diềm gỗ giữa hai tầng
  for (const s of [90, -90]) k.at(0, 0, 0, s, q => { q.quad([-d / 2, 0, w / 2 + 0.03], [d / 2, 0, w / 2 + 0.03], [d / 2, 1.05, w / 2 + 0.03], [-d / 2, 1.05, w / 2 + 0.03], 'siding', '#e6cdb8', 4); q.box(d + 0.06, 0.09, 0.09, 0, 1.05, w / 2 + 0.03, 'plain', WOOD); q.box(d + 0.1, 0.16, 0.12, 0, F - 0.12, w / 2 + 0.02, 'plain', WOOD); for (const x of [-d * 0.26, d * 0.22]) q.window(x, 1.35, w / 2 + 0.01, 1.25, 1.05); if (floors > 1) for (const x of [-d * 0.28, d * 0.2]) { q.window(x, F + 1.05, w / 2 - 0.14, 1.3, 1.2); } });
}
/** Thân ô tô nhỏ bo tròn: mặt cắt siêu elip chạy từ đuôi (-Z) tới mũi (+Z), kính liền thân. */
export function carBody(k, c) {
  const P = [[0, 0.6], [0.03, 0.95], [0.09, 1.28], [0.17, 1.48], [0.34, 1.56], [0.52, 1.54], [0.64, 1.42], [0.8, 0.98], [0.94, 0.85], [0.985, 0.68], [1, 0.52]], top = s => { const i = Math.max(1, P.findIndex(p => p[0] >= s)), [a, b] = [P[i - 1], P[i]]; return a[1] + (b[1] - a[1]) * (s - a[0]) / (b[0] - a[0]); }, pw = (v, e) => Math.sign(v) * Math.abs(v) ** e;
  const f = (s, t) => { const a = Math.PI * t, y = 0.24 + (top(s) - 0.24) * Math.max(0, Math.sin(a)) ** 0.42, w = 0.75 * (1 - 0.16 * Math.abs(2 * s - 1) ** 7) * (1 - 0.2 * Math.max(0, (y - 0.88) / 0.68)); return [pw(Math.cos(a), 0.3) * w, y, -1.62 + 3.24 * s]; };
  const glass = (s, t) => { const y = f(s, t)[1], side = t < 0.28 || t > 0.72; return y > 0.93 && ((side && y < 1.42 && ((s > 0.12 && s < 0.41) || (s > 0.44 && s < 0.67))) || (!side && ((s > 0.64 && s < 0.79) || (s > 0.035 && s < 0.12)))); };
  k.surf(f, [0, 0.03, 0.06, 0.12, 0.17, 0.25, 0.34, 0.41, 0.44, 0.52, 0.6, 0.67, 0.72, 0.79, 0.86, 0.94, 0.97, 0.985, 1], [0, 0.03, 0.065, 0.1, 0.15, 0.21, 0.28, 0.34, 0.42, 0.5, 0.58, 0.66, 0.72, 0.79, 0.85, 0.9, 0.935, 0.97, 1], { color: (s, t) => (glass(s, t) ? '#6f9cc8' : c), flip: -1 });
  for (const z of [-1.6, 1.6]) k.box(1.24, 0.24, 0.1, 0, 0.26, z, 'plain', '#e9e6ea'); k.box(1.3, 0.1, 3, 0, 0.2, 0, 'plain', '#4a4560'); for (const s of [-1, 1]) k.box(0.12, 0.12, 0.18, s * 0.79, 0.95, 0.62, 'plain', c);
}

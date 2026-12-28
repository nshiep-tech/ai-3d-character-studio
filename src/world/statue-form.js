// Tượng đá trắng hai bên trục vào trường, theo tinh thần điêu khắc cổ điển: đứng dồn trọng tâm một chân, áo dài nhiều rãnh nếp, áo choàng vắt chéo vai. Dáng tự thiết kế.
// Dựng theo lớp bằng các mặt tham số nên nếp sắc, mặt nhẵn. Không cần thư viện nào nên chạy được ở luồng riêng.
const { sin, cos, abs, hypot, max, min, exp, sqrt, round, PI } = Math, TAU = 2 * PI;
const clamp = (v, a = 0, b = 1) => max(a, min(b, v)), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t, bell = (v, w) => exp(-((v / w) ** 2)), wrap = a => Math.atan2(sin(a), cos(a));
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => add(a, b, -1), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = a => { const l = hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
/** Đường cong mượt qua các mốc [khoá, ...giá trị]. */
const curve = K => t => { let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; const a = K[max(0, i - 1)], b = K[i], c = K[i + 1], d = K[min(K.length - 1, i + 2)], u = clamp((t - b[0]) / (c[0] - b[0])); return b.slice(1).map((v, j) => { const w = c[j + 1], m = (w - a[j + 1]) / 2, n = (d[j + 1] - v) / 2; return v * (2 * u ** 3 - 3 * u * u + 1) + m * (u ** 3 - 2 * u * u + u) + w * (-2 * u ** 3 + 3 * u * u) + n * (u ** 3 - u * u); }); };

class Stone {
  constructor() { this.p = []; this.n = []; this.c = []; this.i = []; }
  /** Lưới nu x nv; f(u, v) trả [x, y, z, độ sáng]. closed: khép vòng theo u. */
  sheet(nu, nv, f, closed = false) {
    const W = closed ? nu : nu + 1, H = nv + 1, P = [], S = [], N = [];
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const q = f(i / nu, j / nv); P.push([q[0], q[1], q[2]]); S.push(q[3] ?? 1); N.push([0, 0, 0]); }
    const F = []; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * W + i, b = j * W + (i + 1) % W, c = b + W, d = a + W; F.push([a, b, c], [a, c, d]); }
    for (const [a, b, c] of F) { const m = cross(sub(P[b], P[a]), sub(P[c], P[a])); for (const k of [a, b, c]) N[k] = add(N[k], m); }
    const o = this.p.length / 3; P.forEach((q, k) => { const m = norm(N[k]), s = S[k]; this.p.push(...q); this.n.push(...m); this.c.push(s * 0.87 - 0.01, s * 0.86 - 0.012, s * 0.835 + 0.012); });
    for (const [a, b, c] of F) this.i.push(o + a, o + b, o + c);
  }
  /** Ống dọc theo các điểm, bán kính đổi dần; hai đầu bo kín. */
  tube(pts, radii, ns = 10, nl = 8, shade = 1) {
    const K = pts.map((p, i) => [i, ...p, radii[i] ?? radii.at(-1)]), C = curve(K), last = pts.length - 1;
    this.sheet(ns, nl, (u, v) => { const t = v * last, [x, y, z, r] = C(t), a = C(max(0, t - 0.05)), b = C(min(last, t + 0.05)), d = norm(sub(b.slice(0, 3), a.slice(0, 3))), e = norm(cross(abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], d)), g = cross(d, e), k = r * min(1, 0.35 + sqrt(v * (1 - v)) * 4), s = u * TAU; return [x + (e[0] * cos(s) + g[0] * sin(s)) * k, y + (e[1] * cos(s) + g[1] * sin(s)) * k, z + (e[2] * cos(s) + g[2] * sin(s)) * k, shade]; }, true);
  }
  ball(c, r, ns = 12, nl = 8, f) { this.sheet(ns, nl, (u, v) => { const a = u * TAU, b = (v - 0.5) * PI, d = [cos(b) * sin(a), sin(b), cos(b) * cos(a)], m = f ? f(d) : [1, 1]; return [c[0] + d[0] * r[0] * m[0], c[1] + d[1] * r[1] * m[0], c[2] + d[2] * r[2] * m[0], m[1]]; }, true); }
}

/** Thân áo: [cao, nửa rộng ngang, nửa dày, tâm x, tâm z]. */
const BODY = [[0.012, 0.245, 0.215, 0, 0.005], [0.12, 0.215, 0.185, 0, 0], [0.45, 0.185, 0.15, 0, 0], [0.82, 0.178, 0.132, 0, 0], [1.02, 0.176, 0.128, 0, 0], [1.17, 0.128, 0.098, 0, 0], [1.27, 0.122, 0.096, 0, 0.004], [1.37, 0.158, 0.118, 0, 0.012], [1.46, 0.182, 0.102, 0, 0], [1.52, 0.182, 0.082, 0, -0.004], [1.565, 0.11, 0.064, 0, 0], [1.6, 0.05, 0.048, 0, 0.004]];
const profile = curve(BODY);
/** Rãnh nếp: v trong (0,1), đáy rãnh hẹp và sâu, lưng nếp tròn. */
const groove = q => abs(sin(q)) ** 0.45 - 0.72;
function bodyAt(F, a, y) { // điểm trên mặt áo theo góc a (0 là phía trước) và cao độ y
  let [rx, rz, cx, cz] = profile(y); const s = F.s, w = F.man ? 1 : 0;
  rx *= 1 + w * 0.13 * smooth(1.3, 1.45, y) - w * 0.05 * bell(y - 1.02, 0.14); cx += s * 0.028 * bell(y - 0.98, 0.3); // hông đẩy sang bên chân trụ
  const low = 1 - smooth(1.06, 1.2, y), hem = 1 - smooth(0.1, 1.05, y), free = -s;
  const leg = 0.2 * bell(wrap(a - free * 0.42), 0.34) * bell(y - 0.6, 0.27) + 0.1 * bell(wrap(a - free * 0.45), 0.3) * bell(y - 0.3, 0.25); // gối chân thả lỏng đẩy áo ra
  const wob = a * 8.5 + 1.1 * sin(a * 2.3 + 0.7) + 0.5 * sin(y * 3.1 + a), g = groove(wob) + 0.45 * groove(a * 15 - y * 2 * s);
  const amp = low * (0.05 + 0.11 * hem) * (1 - 0.8 * bell(wrap(a - free * 0.42), 0.26) * bell(y - 0.6, 0.3)), fine = (1 - low) * 0.028 * smooth(1.55, 1.4, y);
  const top = groove(a * 13 + (y - 1.3) * 9 * s * sin(a)), R = 1 + leg + amp * g + fine * top;
  const shade = 1 - low * (0.3 + 0.1 * hem) * max(0, -g) / 0.9 - fine * 3 * max(0, -top) - 0.14 * bell(y - 1.19, 0.035) - 0.12 * (1 - smooth(0.012, 0.2, y));
  return [cx + sin(a) * rx * R, y, cz + cos(a) * rz * R, shade];
}
/** Áo choàng: dải vải ôm quanh thân, mép trên và mép dưới theo góc, xếp ly dọc theo dải. */
function mantle(S, F, k) {
  const s = F.s, top = curve([[-PI, 1.47], [-PI / 2, 1.5], [-0.75, 1.535], [0, 1.37], [0.9, 1.12], [PI / 2, 1.09], [2.4, 1.3], [PI, 1.47]]), bot = curve([[-PI, 1.2], [-PI / 2, 1.34], [-0.75, 1.38], [0, 1.08], [0.9, 0.82], [PI / 2, 0.76], [2.4, 0.98], [PI, 1.2]]);
  S.sheet(round(46 * k), round(14 * k), (u, v) => { const a = (u * 2 - 1) * PI, b = a * s, y = mix(bot(b)[0], top(b)[0], v), q = bodyAt(F, a, y), [, , cx, cz] = profile(y), pleat = groove(v * PI * 5 + 1.6 * sin(a * 1.5)), out = 1.06 + 0.1 * sin(v * PI) * (1 + 0.55 * pleat) + 0.015 * pleat;
    return [(q[0] - cx) * out + cx, y, (q[2] - cz) * out + cz, 0.93 - 0.3 * max(0, -pleat) / 0.7 - 0.14 * (1 - smooth(0, 0.14, v)) - 0.08 * smooth(0.88, 1, v)]; }, true);
  // đuôi áo rủ sau lưng
  S.sheet(round(20 * k), round(20 * k), (u, v) => { const t = u * 2 - 1, y = mix(1.5, 0.42 + 0.14 * t * s + 0.05 * sin(t * 7), v), a = PI + t * (0.95 + 0.25 * v), q = bodyAt(F, a, y), [, , cx, cz] = profile(y), g = groove(t * 11 + 1.5 * v), out = 1.09 + v * 0.24 + 0.11 * g * (0.3 + v);
    return [(q[0] - cx) * out + cx, y, (q[2] - cz) * out + cz, 1 - 0.26 * max(0, -g) / 0.7]; });
}
function head(S, F, k) {
  const C = [0, 1.765, 0.012], R = [0.083, 0.112, 0.095], ct = cos(F.turn), st = sin(F.turn), at = S.p.length;
  S.ball(C, R, round(56 * k), round(46 * k), d => { let [x, y, z] = d; const front = smooth(0.25, 0.75, z), ax = abs(x); let m = 1 - 0.2 * smooth(0.1, 1, -y) * (ax ** 1.3) - 0.04 * front, c = 1;
    const eye = bell(ax - 0.37, 0.17) * bell(y - 0.02, 0.1), lid = bell(ax - 0.37, 0.13) * bell(y + 0.005, 0.055), brow = bell(ax - 0.34, 0.24) * bell(y - 0.19 - 0.04 * (1 - ax), 0.06), nose = bell(x, 0.085 + 0.05 * smooth(-0.1, -0.32, y)) * smooth(0.16, -0.04, y) * smooth(-0.37, -0.27, y), tip = bell(x, 0.11) * bell(y + 0.28, 0.06), lip = bell(x, 0.2) * (bell(y + 0.475, 0.035) + 0.85 * bell(y + 0.575, 0.04)), seam = bell(x, 0.22) * bell(y + 0.525, 0.018), chin = bell(x, 0.24) * bell(y + 0.8, 0.12);
    m += front * (-0.12 * eye + 0.07 * lid + 0.07 * brow + nose * (0.08 + 0.13 * smooth(0.1, -0.28, y)) + 0.07 * tip + 0.055 * lip - 0.035 * seam + 0.06 * chin);
    c -= front * (0.3 * eye * (1 - lid) + 0.48 * bell(ax - 0.37, 0.14) * bell(y + 0.035, 0.018) + 0.3 * brow * bell(y - 0.17, 0.03) + 0.45 * seam + 0.14 * lip + 0.18 * bell(x, 0.13) * bell(y + 0.37, 0.03)); return [m, 1 - (1 - c) * 1.5]; });
  // tóc: vỏ quanh đầu chừa mặt, lượn sóng theo sợi
  const curly = F.hair === 'curl';
  S.sheet(round(48 * k), round(22 * k), (u, v) => { const a = (u * 2 - 1) * PI, face = bell(a, 0.95), low = mix(-0.62, 0.56 - 0.14 * bell(abs(a) - 0.55, 0.25), face), e = mix(PI / 2, Math.asin(low), v), d = [cos(e) * sin(a), sin(e), cos(e) * cos(a)];
    const g = curly ? (abs(sin(a * 9 + sin(e * 11)) * sin(e * 12 + 2 * sin(a * 5))) - 0.4) : groove(a * 13 + 3.2 * sin(e * 2.5) * (a > 0 ? 1 : -1)), m = 1.075 + (curly ? 0.16 : 0.055) * g + 0.05 * smooth(0.2, 1, d[1]) - 0.06 * smooth(0.9, 1, v);
    return [C[0] + d[0] * R[0] * m, C[1] + d[1] * R[1] * m, C[2] + d[2] * R[2] * m - 0.004, 0.93 - 0.26 * max(0, -g)]; }, true);
  if (F.hair === 'bun') { S.ball([0, 1.775, -0.108], [0.052, 0.048, 0.045], round(20 * k), round(14 * k), d => [1 + 0.07 * groove(Math.atan2(d[0], d[1]) * 6), 0.9]); for (const q of [-1, 1]) S.tube([[q * 0.082, 1.82, 0.02], [q * 0.04, 1.868, 0.06], [0, 1.882, 0.066]], [0.012, 0.013, 0.008], 8, 10); }
  if (F.hair === 'long') for (const q of [-1, 0, 1]) S.tube([[q * 0.075, 1.77, -0.055], [q * 0.092, 1.64, -0.075], [q * 0.085, 1.5, -0.105], [q * 0.055, 1.37, -0.145]], [0.036, 0.042, 0.036, 0.008], 10, 14, 0.9);
  if (F.man) S.sheet(round(30 * k), round(10 * k), (u, v) => { const a = (u * 2 - 1) * 1.45, y = mix(-0.55 - 0.18 * (abs(a) / 1.45), -1.22 + 0.3 * (abs(a) / 1.45) ** 2, v), e = Math.asin(max(-0.98, y)), g = abs(sin(a * 8 + sin(v * 7)) * sin(v * 9 + a * 3)) - 0.4, m = 1.05 + 0.18 * g + 0.2 * sin(v * PI) - 0.3 * smooth(0.7, 1, v), r = max(0.45, cos(e));
    return [C[0] + r * sin(a) * R[0] * m, C[1] + y * R[1] * (1 + 0.1 * v), C[2] + r * cos(a) * R[2] * m, 0.93 - 0.22 * max(0, -g)]; });
  for (let i = at; i < S.p.length; i += 3) for (const A of [S.p, S.n]) { const x = A[i], z = A[i + 2] - (A === S.p ? C[2] : 0); A[i] = x * ct + z * st; A[i + 2] = -x * st + z * ct + (A === S.p ? C[2] : 0); } // cả đầu quay quanh cổ
}
/** Cánh tay, tay áo rủ và bàn tay có ngón. */
function arm(S, F, [a, b, c], side, k) {
  const ns = max(6, round(12 * k)), nl = max(6, round(14 * k)), m = F.man ? 1.12 : 1, f = norm(sub(c, b));
  S.tube([[a[0] * 0.72, a[1] + 0.005, a[2]], a, b, c], [0.05 * m, 0.052 * m, 0.04 * m, 0.024 * m], ns, nl);
  S.sheet(round(22 * k), round(10 * k), (u, v) => { const t = 0.06 + v * 0.9, p = add(a, sub(b, a), t), d = norm(sub(b, a)), e = norm(cross([0, 0, 1], d)), g = cross(d, e), s = u * TAU, fold = groove(s * 4 + v * 3), r = (0.041 + 0.03 * v + 0.008 * sin(v * PI)) * m * (1 + 0.2 * fold * (0.4 + v)), q = [p[0] + (e[0] * cos(s) + g[0] * sin(s)) * r, p[1] + (e[1] * cos(s) + g[1] * sin(s)) * r, p[2] + (e[2] * cos(s) + g[2] * sin(s)) * r];
    q[1] -= 0.085 * v * v * v * smooth(0.02, -0.05, q[1] - p[1]); return [...q, 0.99 - 0.24 * max(0, -fold) / 0.7 - 0.2 * smooth(0.85, 1, v)]; }, true);
  const h = add(c, f, 0.045), thumb = norm(cross(f, [side, 0, 0])), flat = norm(cross(thumb, f));
  S.ball(h, [0.026, 0.026, 0.026], ns, 8, d => [1 + 0.5 * abs(d[0] * f[0] + d[1] * f[1] + d[2] * f[2]) - 0.35 * abs(d[0] * flat[0] + d[1] * flat[1] + d[2] * flat[2]), 1]);
  for (let i = 0; i < 4; i++) { const o = add(add(h, f, 0.025), thumb, (i - 1.5) * 0.0125); S.tube([o, add(o, f, 0.03), add(add(o, f, 0.052), flat, -0.014 * side)], [0.0075, 0.0068, 0.0045], 6, 5); }
  S.tube([add(h, thumb, 0.022), add(add(h, f, 0.022), thumb, 0.042), add(add(h, f, 0.046), thumb, 0.038)], [0.01, 0.0085, 0.005], 6, 5);
}
/** Bốn pho: hai cánh tay [vai, khuỷu, cổ tay], đầu quay, đồ cầm. s: 1 dồn chân phải, -1 dồn chân trái. */
const FIGURES = {
  tri_thuc: { s: 1, turn: -0.14, hair: 'bun', L: [[0.19, 1.49, 0], [0.245, 1.24, 0.03], [0.14, 1.24, 0.23]], R: [[-0.19, 1.49, 0], [-0.25, 1.25, 0.02], [-0.12, 1.27, 0.24]],
    prop: S => { for (const q of [-1, 1]) S.sheet(10, 10, (u, v) => [q * (0.006 + u * 0.135), 1.285 + v * 0.115 + 0.018 * sin(u * PI) * (1 - u * 0.3), 0.305 + v * 0.09 + u * 0.012, 1 - 0.14 * (u < 0.06) - 0.08 * (abs(sin(v * 26)) < 0.35) * (u > 0.15 && u < 0.86)]); S.tube([[-0.14, 1.27, 0.3], [0, 1.262, 0.292], [0.14, 1.27, 0.3]], [0.012], 8, 8, 0.85); } },
  kham_pha: { s: -1, turn: 0.34, hair: 'curl', man: 1, L: [[0.215, 1.49, 0], [0.305, 1.28, 0.07], [0.29, 1.4, 0.26]], R: [[-0.215, 1.49, 0], [-0.29, 1.23, -0.02], [-0.25, 1.02, 0.12]],
    prop: S => { const c = [0.29, 1.585, 0.3]; S.ball(c, [0.115, 0.115, 0.115], 28, 20, d => [1, 1 - 0.14 * smooth(0.1, 0.5, sin(d[0] * 5) * sin(d[1] * 6) + sin(d[2] * 4 + d[0] * 3))]); for (const [e, g] of [[[1, 0, 0], [0, 0, 1]], [[1, 0, 0], [0, 1, 0]], [[0.4, 0.92, 0], [0, 0, 1]]]) S.tube(Array.from({ length: 25 }, (_, i) => add(add(c, e, 0.127 * cos(i / 24 * TAU)), g, 0.127 * sin(i / 24 * TAU))), [0.006], 6, 48, 0.86); S.tube([[0.29, 1.43, 0.3], [0.29, 1.47, 0.3]], [0.018], 8, 4); S.tube([[-0.245, 0.99, 0.14], [-0.262, 0.93, 0.18], [-0.27, 0.8, 0.24]], [0.028], 10, 8); } },
  nghe_thuat: { s: 1, turn: 0.2, hair: 'long', L: [[0.19, 1.49, 0], [0.27, 1.27, 0.04], [0.2, 1.3, 0.22]], R: [[-0.19, 1.49, 0], [-0.245, 1.25, 0.06], [-0.04, 1.33, 0.25]],
    prop: S => { const x = 0.11, z = 0.235; S.tube([[x - 0.075, 1.2, z], [x, 1.17, z], [x + 0.075, 1.2, z]], [0.036, 0.045, 0.036], 10, 8); for (const q of [-1, 1]) S.tube([[x + q * 0.07, 1.2, z], [x + q * 0.135, 1.34, z], [x + q * 0.085, 1.5, z], [x + q * 0.1, 1.6, z], [x + q * 0.14, 1.62, z]], [0.024, 0.02, 0.014, 0.012, 0.016], 8, 20); S.tube([[x - 0.115, 1.545, z], [x + 0.115, 1.545, z]], [0.011], 8, 6); for (let i = -2; i <= 2; i++) S.tube([[x + i * 0.022, 1.545, z], [x + i * 0.012, 1.215, z + 0.03]], [0.0036], 4, 2, 0.8); } },
  anh_sang: { s: -1, turn: -0.3, hair: 'curl', L: [[0.19, 1.49, 0], [0.26, 1.25, 0.02], [0.17, 1.16, 0.18]], R: [[-0.19, 1.5, 0], [-0.335, 1.64, 0.04], [-0.3, 1.88, 0.11]],
    prop: S => { const x = -0.295, z = 0.13; S.tube([[x, 1.78, z], [x, 1.98, z], [x, 2.09, z]], [0.012, 0.022, 0.03], 10, 8); S.ball([x, 2.11, z], [0.064, 0.034, 0.064], 20, 8, d => [1 + 0.07 * groove(Math.atan2(d[0], d[2]) * 6), 0.95]); for (const [dx, dz, h, r, t] of [[0, 0, 0.21, 0.044, 0.02], [0.03, 0.012, 0.13, 0.03, 0.02], [-0.028, 0.012, 0.15, 0.03, -0.028], [0, -0.03, 0.11, 0.03, -0.006]]) S.tube([[x + dx, 2.12, z + dz], [x + dx + r * 0.5 * (t > 0 ? 1 : -1), 2.12 + h * 0.45, z + dz], [x + dx + t, 2.12 + h, z + dz]], [r * 0.7, r * 0.6, 0.004], 10, 10); S.tube([[0.04, 1.14, 0.22], [0.2, 1.17, 0.21], [0.3, 1.2, 0.2]], [0.024], 10, 8); } },
};
/** k: độ mịn (1 là đứng sát). */
export function mesh(name, k = 1) {
  const F = FIGURES[name], S = new Stone(), s = F.s;
  S.sheet(round(128 * k), round(70 * k), (u, v) => bodyAt(F, (u * 2 - 1) * PI, curve(BODY.map((r, i) => [i / (BODY.length - 1), r[0]]))(v)[0]), true);
  S.sheet(round(40 * k), 2, (u, v) => { const a = u * TAU, q = bodyAt(F, a, 0.012); return [q[0] * (1 - v), 0.012, q[2] * (1 - v), 0.8]; }, true);
  { const belt = []; for (let i = 0; i <= 24; i++) { const q = bodyAt(F, i / 24 * TAU, 1.19 + 0.012 * sin(i / 24 * TAU)); belt.push([q[0] * 1.035, q[1], q[2] * 1.035]); } S.tube(belt, [0.011], 6, round(48 * k), 0.9); }
  for (const q of [-1, 1]) S.tube([[q * 0.09, 0.035, 0.16], [q * 0.105, 0.032, 0.235 + (q === -s ? 0.045 : 0)], [q * 0.11, 0.024, 0.285 + (q === -s ? 0.045 : 0)]], [0.038, 0.036, 0.016], 10, 8, 0.94);
  S.tube([[0, 1.55, 0], [0, 1.62, 0.006], [0, 1.7, 0.012]], [F.man ? 0.062 : 0.05, F.man ? 0.052 : 0.041, 0.043], round(20 * k), 8);
  mantle(S, F, k); head(S, F, k); arm(S, F, F.L, 1, k); arm(S, F, F.R, -1, k); F.prop(S);
  return { position: new Float32Array(S.p), normal: new Float32Array(S.n), color: new Float32Array(S.c), index: new Uint32Array(S.i) };
}

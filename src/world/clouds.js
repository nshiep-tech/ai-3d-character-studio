// Mây tích kiểu tranh hoạt hình: đắp từng bông tròn chồng lên nhau (bông trước che bông sau) rồi lưu hướng mặt và độ khuất.
// Màu và hướng nắng tính sau trong shader, nên một tấm dùng cho cả năm thời điểm.
export const CLOUD_EL = 1.02; // tấm phủ từ chân trời lên tới góc này, radian

/** Trả về { data, w, h }: R G = hướng mặt (trái phải, trên dưới), B = độ sáng khối, A = độ phủ. */
export function cloudSheet(w) {
  const k = w / (Math.PI * 2), h = Math.round(CLOUD_EL * k), data = new Uint8Array(w * h * 4); let seed = 20261;
  const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  /** Một bông: tâm (az, el), bán kính r tính bằng radian; (bx, by) hướng của khối lớn chứa nó; ao độ sáng. */
  const puff = (az, el, r, bx, by, ao, own = 0.62) => {
    const cx = (az + Math.PI) * k, cy = el * k, rad = r * k, st = 1 / Math.max(0.5, Math.cos(el)), rx = rad * st; if (rad < 0.6) return;
    const y0 = Math.max(0, Math.floor(cy - rad)), y1 = Math.min(h - 1, Math.ceil(cy + rad)), x0 = Math.floor(cx - rx), x1 = Math.ceil(cx + rx);
    for (let y = y0; y <= y1; y++) { const dy = (y - cy) / rad; for (let x = x0; x <= x1; x++) { const dx = (x - cx) / rx, d = Math.sqrt(dx * dx + dy * dy); if (d >= 1) continue;
      const a = Math.min(1, (1 - d) * rad * 0.9), i = (y * w + ((x % w) + w) % w) * 4, A = data[i + 3] / 255, o = a + A * (1 - a), m = a / o;
      const nx = (dx * own + bx * (1 - own)) * 127 + 128, ny = (dy * own + by * (1 - own)) * 127 + 128, b = Math.max(0, Math.min(1, ao + 0.16 * dy)) * 255;
      data[i] += (nx - data[i]) * m; data[i + 1] += (ny - data[i + 1]) * m; data[i + 2] += (b - data[i + 2]) * m; data[i + 3] = o * 255; } }
  };
  /** Múi mây: lõi, rồi bông vừa phủ kín cả viền, rồi bông nhỏ làm mép lăn tăn. (bx, by) là hướng của tháp. */
  const head = (az, el, r, bx, by, ao) => {
    const st = 1 / Math.cos(el), list = [], ring = 15, n = Math.round(14 + r * 120); puff(az, el, r * 0.86, bx, by, ao - 0.1, 0.5);
    for (let i = 0; i < ring; i++) { const a = (i + R() * 0.8) / ring * 6.283, d = 0.74 + R() * 0.14; list.push([Math.cos(a) * d, Math.sin(a) * d, 0.24 + R() * 0.16]); }
    for (let i = 0; i < n; i++) { const a = R() * 6.283, d = Math.sqrt(R()) * 0.78; list.push([Math.cos(a) * d, Math.sin(a) * d, 0.16 + R() * 0.2]); } list.sort((p, q) => q[1] - p[1]);
    for (const [x, y, s] of list) { const rr = r * s, px = az + x * r * st, py = el + y * r, gx = x * 0.55 + bx * 0.45, gy = y * 0.55 + by * 0.45, t = ao + y * 0.1 + (R() - 0.5) * 0.08; puff(px, py, rr, gx, gy, t, 0.42);
      for (let j = 0, m = rr * k > 9 ? 16 : rr * k > 3.5 ? 9 : 3; j < m; j++) { const a = -0.6 + (j + R()) / m * 4.34, d = 0.78 + R() * 0.24, c = Math.cos(a), q = Math.sin(a); puff(px + c * d * rr * st, py + q * d * rr, rr * (0.17 + R() * 0.2), c * 0.42 + gx * 0.58, q * 0.42 + gy * 0.58, t + 0.03 * q, 0.24); } }
  };
  /** Tháp mây: nhiều múi dồn theo một dáng nghiêng, đỉnh cao, vai xòe, chân phẳng. */
  const tower = (az, base, width, height, lean = 0) => {
    const list = [], n = Math.round(16 + height * width * 170);
    const half = t => width * (0.16 + 0.84 * (1 - t) ** 1.15) * (1 + 0.16 * Math.sin(t * 9 + az * 7)); // t: 0 chân, 1 đỉnh
    for (let i = 0; i < n; i++) { const t = i < n * 0.3 ? i / (n * 0.3) : R() ** 1.25, s = i < n * 0.3 ? (i % 3 - 1) * 0.55 : (R() * 2 - 1) * 0.92; list.push([az + lean * t + s * half(t), base + t * height, width * (0.115 + 0.11 * R()) * (1.12 - 0.4 * t), s, t]); }
    for (const [x, y, r] of list) puff(x, y - r * 0.2, r * 0.9, 0, -0.5, 0.2, 0.3); // lưng mây kín, không thủng lỗ
    list.sort((p, q) => q[1] - p[1]); for (const [x, y, r, s, t] of list) head(x, y, r, s * 0.95, t * 1.1 - 0.3, 0.4 + 0.42 * t + (R() - 0.5) * 0.3);
  };
  const bank = (from, to, base, size, rough) => { for (let a = from; a < to; a += size * (0.6 + R() * 1.3)) head(a, base + size * rough * (R() * 1.6 - 0.5), size * (0.35 + R() * R() * 1.1), (R() - 0.5) * 0.6, 0.3, 0.68); };
  // chừa khoảng trời trong quanh núi Phú Sĩ (phương -0,6 đến 0,3)
  bank(-Math.PI, Math.PI, 0.055, 0.03, 0.5); tower(1.12, 0.05, 0.5, 0.62, -0.14); tower(0.62, 0.04, 0.2, 0.17, 0.03); tower(1.75, 0.04, 0.36, 0.3, 0.1);
  tower(-1.12, 0.04, 0.42, 0.47, 0.12); tower(-0.72, 0.035, 0.12, 0.1); tower(-1.85, 0.05, 0.4, 0.26, -0.05); tower(2.7, 0.04, 0.5, 0.52, 0.12); tower(-2.65, 0.04, 0.42, 0.36, -0.1);
  bank(-3.1, -0.62, 0.035, 0.035, 0.6); bank(0.32, 3.1, 0.035, 0.04, 0.6); bank(-0.62, 0.32, 0.012, 0.016, 0.4);
  return { data, w, h };
}

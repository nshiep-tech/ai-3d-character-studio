// Mây tích kiểu tranh hoạt hình: đắp từng bông tròn chồng lên nhau (bông trước che bông sau) rồi lưu hướng mặt và độ khuất.
// Màu và hướng nắng tính sau trong shader, nên một tấm dùng cho cả năm thời điểm.
// Dải mây thấp ở chân trời vẽ sẵn vào hộp trời; mọi khối mây lớn nhỏ khác là tấm riêng, tự trôi, nở ra rồi tan.
import * as THREE from 'three';
import { rng } from './anime.js';
export const CLOUD_EL = 1.02; // tấm phủ từ chân trời lên tới góc này, radian

/** Bộ cọ vẽ bông, tháp, dải mây lên một tấm ảnh. k: số điểm ảnh mỗi radian; flat: tấm phẳng, không giãn theo góc cao và không nối vòng. */
function brushes(data, w, h, k, seed, flat = false) {
  const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647, win = { x0: 0, x1: w, y0: 0, y1: h, ox: 0, oy: 0 };
  /** Một bông: tâm (az, el), bán kính r tính bằng radian; (bx, by) hướng của khối lớn chứa nó; ao độ sáng. */
  const puff = (az, el, r, bx, by, ao, own = 0.62) => {
    const cx = flat ? win.ox + az * k : (az + Math.PI) * k, cy = win.oy + el * k, rad = r * k, st = flat ? 1 : 1 / Math.max(0.5, Math.cos(el)), rx = rad * st; if (rad < 0.6) return;
    const y0 = Math.max(win.y0, Math.floor(cy - rad)), y1 = Math.min(win.y1 - 1, Math.ceil(cy + rad)), x0 = Math.max(flat ? win.x0 : -1e9, Math.floor(cx - rx)), x1 = Math.min(flat ? win.x1 - 1 : 1e9, Math.ceil(cx + rx));
    for (let y = y0; y <= y1; y++) { const dy = (y - cy) / rad; for (let x = x0; x <= x1; x++) { const dx = (x - cx) / rx, d = Math.sqrt(dx * dx + dy * dy); if (d >= 1) continue;
      const a = Math.min(1, (1 - d) * rad * 0.9), i = (y * w + ((x % w) + w) % w) * 4, A = data[i + 3] / 255, o = a + A * (1 - a), m = a / o;
      const nx = (dx * own + bx * (1 - own)) * 127 + 128, ny = (dy * own + by * (1 - own)) * 127 + 128, b = Math.max(0, Math.min(1, ao + 0.16 * dy)) * 255;
      data[i] += (nx - data[i]) * m; data[i + 1] += (ny - data[i + 1]) * m; data[i + 2] += (b - data[i + 2]) * m; data[i + 3] = o * 255; } }
  };
  /** Múi mây: lõi, rồi bông vừa phủ kín cả viền, rồi bông nhỏ làm mép lăn tăn. (bx, by) là hướng của tháp. */
  const head = (az, el, r, bx, by, ao) => {
    const st = flat ? 1 : 1 / Math.cos(el), list = [], ring = 15, n = flat ? 9 : Math.round(14 + r * 120); puff(az, el, r * 0.86, bx, by, ao - 0.1, 0.5);
    for (let i = 0; i < ring; i++) { const a = (i + R() * 0.8) / ring * 6.283, d = 0.74 + R() * 0.14; list.push([Math.cos(a) * d, Math.sin(a) * d, 0.24 + R() * 0.16]); }
    for (let i = 0; i < n; i++) { const a = R() * 6.283, d = Math.sqrt(R()) * 0.78; list.push([Math.cos(a) * d, Math.sin(a) * d, (flat ? 0.24 : 0.16) + R() * 0.2]); } list.sort((p, q) => q[1] - p[1]);
    for (const [x, y, s] of list) { const rr = r * s, px = az + x * r * st, py = el + y * r, gx = x * 0.62 + bx * 0.42, gy = y * 0.62 + by * 0.42, t = ao + y * 0.1 + (R() - 0.5) * 0.08; puff(px, py, rr, gx, gy, t, 0.42);
      for (let j = 0, m = rr * k > 9 ? (flat ? 11 : 16) : rr * k > 3.5 ? (flat ? 6 : 9) : flat ? 2 : 3; j < m; j++) { const a = -0.6 + (j + R()) / m * 4.34, d = 0.78 + R() * 0.24, c = Math.cos(a), q = Math.sin(a); puff(px + c * d * rr * st, py + q * d * rr, rr * (0.17 + R() * 0.2), c * 0.42 + gx * 0.58, q * 0.42 + gy * 0.58, t + 0.03 * q, 0.24); } }
  };
  /** Tháp mây: nhiều múi dồn theo một dáng nghiêng, đỉnh cao, vai xòe, chân phẳng. */
  const tower = (az, base, width, height, lean = 0) => {
    const list = [], n = flat ? Math.round(13 + height * width * 150) : Math.round(16 + height * width * 170), fat = flat ? 1.5 : 1;
    const half = t => width * (0.16 + 0.84 * (1 - t) ** 1.15) * (1 + 0.16 * Math.sin(t * 9 + az * 7)); // t: 0 chân, 1 đỉnh
    for (let i = 0; i < n; i++) { const t = i < n * 0.3 ? i / (n * 0.3) : R() ** 1.25, s = i < n * 0.3 ? (i % 3 - 1) * 0.55 : (R() * 2 - 1) * 0.92; list.push([az + lean * t + s * half(t), base + t * height, width * fat * (0.115 + 0.11 * R()) * (1.12 - 0.4 * t), s, t]); }
    for (const [x, y, r] of list) puff(x, y - r * 0.2, r * 0.9, 0, -0.5, 0.2, 0.3); // lưng mây kín, không thủng lỗ
    list.sort((p, q) => q[1] - p[1]); for (const [x, y, r, s, t] of list) head(x, y, r, s * 0.95, t * 1.1 - 0.3, 0.4 + 0.42 * t + (R() - 0.5) * 0.3);
  };
  const bank = (from, to, base, size, rough) => { for (let a = from; a < to; a += size * (0.6 + R() * 1.3)) head(a, base + size * rough * (R() * 1.6 - 0.5), size * (0.35 + R() * R() * 1.1), (R() - 0.5) * 0.6, 0.3, 0.68); };
  return { R, win, puff, head, tower, bank };
}
/** Dải mây thấp chân trời: { data, w, h }: R G = hướng mặt (trái phải, trên dưới), B = độ sáng khối, A = độ phủ. */
export function cloudSheet(w) {
  const k = w / (Math.PI * 2), h = Math.round(CLOUD_EL * k), data = new Uint8Array(w * h * 4), { bank } = brushes(data, w, h, k, 20261);
  // chừa khoảng trời trong quanh núi Phú Sĩ (phương -0,6 đến 0,3)
  bank(-Math.PI, -0.62, 0.02, 0.03, 0.5); bank(0.32, Math.PI, 0.02, 0.03, 0.5); bank(-0.62, 0.32, 0.01, 0.014, 0.4); return { data, w, h };
}

/** Tám dáng mây khác nhau, xếp 4 x 2 ô. Mỗi ô rộng gấp đôi chiều cao. */
export const SHAPES = [
  { big: 1, w: 1.05 }, { big: 1, w: 1.15 }, { big: 0.6, w: 0.95 }, { big: 0.6, w: 0.9 }, // tháp cao, tháp đôi, khối vừa
  { big: 0.3, w: 0.62 }, { big: 0.3, w: 0.7 }, { big: 0, w: 0.5 }, { big: 0, w: 0.8 }, // khối nhỏ, dải dài, cụm vụn, dải mỏng
];
export function cloudAtlas(w) {
  const W = w / 4, H = W / 2, h = H * 2, data = new Uint8Array(w * h * 4), k = W, b = brushes(data, w, h, k, 4177, true), { win, tower, head, bank, puff, R } = b;
  const draw = [
    () => { tower(0.1, 0.04, 0.3, 0.36, -0.08); tower(-0.18, 0.035, 0.17, 0.2, 0.02); tower(0.32, 0.03, 0.11, 0.12); },
    () => { tower(-0.16, 0.04, 0.22, 0.31, 0.06); tower(0.17, 0.035, 0.22, 0.24, 0.04); bank(-0.38, 0.38, 0.05, 0.045, 0.3); },
    () => { tower(0, 0.045, 0.27, 0.2, 0.08); bank(-0.33, 0.3, 0.055, 0.045, 0.4); },
    () => { tower(-0.1, 0.045, 0.2, 0.17, -0.04); tower(0.2, 0.05, 0.13, 0.12, 0.03); bank(-0.28, 0.36, 0.055, 0.04, 0.4); },
    () => { tower(0, 0.07, 0.17, 0.13, 0.02); bank(-0.2, 0.22, 0.09, 0.045, 0.5); },
    () => { for (let i = 0; i < 9; i++) { const t = i / 8 * 2 - 1; head(t * 0.38, 0.14 + 0.02 * Math.sin(i * 2), 0.075 * (1.15 - t * t * 0.7) * (0.8 + R() * 0.4), t * 0.4, 0.3, 0.68); } },
    () => { for (const [x, y, r] of [[-0.22, 0.2, 0.055], [-0.13, 0.17, 0.04], [0.02, 0.25, 0.05], [0.09, 0.22, 0.035], [0.24, 0.16, 0.045]]) { head(x, y, r, 0, 0.3, 0.7); head(x + r, y - r * 0.4, r * 0.7, 0.3, 0.2, 0.62); } },
    () => { for (let i = 0; i < 15; i++) { const t = i / 14 * 2 - 1; head(t * 0.4, 0.16 + 0.035 * Math.sin(i * 1.3) + 0.03 * t, 0.04 * (1.2 - t * t * 0.8) * (0.7 + R() * 0.6), t * 0.3, 0.2, 0.72); } },
  ];
  draw.forEach((fn, i) => { const x = i % 4, y = Math.floor(i / 4), e = 3; Object.assign(win, { x0: x * W + e, x1: (x + 1) * W - e, y0: y * H + e, y1: (y + 1) * H - e, ox: (x + 0.5) * W, oy: y * H }); fn(); });
  return { data, w, h };
}

/** Một khối mây lúc `now` (giây): đời nào thì dáng ấy, chỗ ấy. Tính thẳng từ đồng hồ nên máy nào cũng thấy cùng một bầu trời.
 *  slot 0..7 là mây lớn, trôi chậm; số lớn hơn là mây nhỏ, cao và nhanh hơn. */
const BIG = 8, FUJI_AZ = Math.atan2(-120, 770);
export function cloudAt(slot, now) {
  if (slot >= 100) { // mây quanh núi Phú Sĩ: lúc có lúc không, vắt ngang sườn hoặc đậu lệch bên vai núi
    const life = 170 + (slot - 100) * 47, t = now / life + slot * 0.31, n = Math.floor(t), u = t - n, q = rng((n * 7919 + slot * 104729) % 2147483000 + 7); q(); q(); const show = q() < 0.62, e = v => v * v * (3 - 2 * v), c = v => Math.max(0, Math.min(1, v)), dir = q() < 0.5 ? -1 : 1, off = (q() - 0.5) * 0.5;
    return { shape: [5, 7, 4, 6][Math.floor(q() * 3.99)], az: FUJI_AZ + off + dir * 0.1 * (u - 0.5), el: 0.05 + q() * 0.085 + Math.max(0, 0.05 - Math.abs(off)) * 0.3, size: 0.2 + q() * 0.2, tall: 0.75, flip: dir, a: show ? e(c(u / 0.2)) * e(c((1 - u) / 0.22)) : 0, seed: q() };
  }
  const big = slot < BIG, life = big ? 420 + slot * 67 : 230 + (slot * 53) % 170, t = now / life + slot * 0.382, n = Math.floor(t), u = t - n, q = rng((n * 7919 + slot * 104729) % 2147483000 + 7); q(); q();
  const pick = q(), shape = big ? Math.floor(pick * 3.99) : 3 + Math.floor(pick * 4.99), S = SHAPES[shape], size = S.w * (big ? 0.62 + q() * 0.5 : 0.5 + q() * 0.45), speed = big ? 0.0007 : 0.0015 + q() * 0.0015;
  const az = (big ? (slot + 0.15 + q() * 0.7) / BIG : (slot * 0.618 + q() * 0.3) % 1) * 6.283 - 3.1416 + speed * (u - 0.5) * life, el = big ? 0.01 + q() * 0.05 : 0.09 + q() ** 1.3 * 0.42, flip = q() < 0.5 ? -1 : 1, ease = v => v * v * (3 - 2 * v), clamp = v => Math.max(0, Math.min(1, v));
  const a = ease(clamp(u / 0.12)) * ease(clamp((1 - u) / 0.14)); let w = Math.atan2(Math.sin(az), Math.cos(az)); if (S.big) { const l = -0.62 - size * 0.4, r = 0.34 + size * 0.4; if (w > l && w < r) w = Math.sin(slot * 9 + n * 5) < 0 ? l - (w - l) * 0.2 : r + (r - w) * 0.2; } // mây cao đứng dạt sang hai bên, không che núi Phú Sĩ
  return { shape, az: w, el, size: size * (0.86 + 0.22 * u), tall: big ? 1 + 0.12 * Math.sin(u * 3.14) : 1, flip, a, seed: q() };
}

/** Các khối mây thật: mỗi khối một tấm ở rất xa, tự trôi theo cloudAt; cùng cách tô nắng với hộp trời. */
export class Clouds {
  constructor(U, count, size) {
    const A = cloudAtlas(size), tex = new THREE.DataTexture(A.data, A.w, A.h); Object.assign(tex, { minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, needsUpdate: true }); const free = tex.onUpdate = () => { tex.image.data = null; tex.onUpdate = null; }; // đã lên card thì bỏ bản trong máy
    this.refill = () => { tex.dispose(); tex.image.data = cloudAtlas(size).data; tex.onUpdate = free; tex.needsUpdate = true; }; // card làm mất thì vẽ lại từ đầu
    const g = new THREE.InstancedBufferGeometry(), base = new THREE.PlaneGeometry(1, 1); g.index = base.index; g.setAttribute('position', base.attributes.position); g.setAttribute('uv', base.attributes.uv); g.instanceCount = count; this.count = count;
    for (const [k, n] of [['pose', 4], ['look', 4]]) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(count * n), n).setUsage(THREE.DynamicDrawUsage)); this.g = g;
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, uniforms: { ...U, uAtlas: { value: tex } },
      vertexShader: `attribute vec4 pose, look; varying vec2 vU, vQ; varying vec3 vDir; varying float vA, vF, vS; // pose: phương, cao, rộng, cao hơn; look: ô, lật, độ hiện, hạt giống
        void main() { float az = pose.x + position.x * pose.z, el = pose.y + (position.y + .5) * pose.z * .5 * pose.w; vDir = vec3(sin(az) * cos(el), sin(el), cos(az) * cos(el)); vQ = uv; vF = look.y; vA = look.z; vS = look.w;
          vU = (vec2(mod(look.x, 4.), floor(look.x / 4.)) + vec2(look.y > 0. ? 1. - uv.x : uv.x, uv.y)) / vec2(4., 2.); gl_Position = projectionMatrix * modelViewMatrix * vec4(vDir * 880., 1.); }`,
      fragmentShader: `uniform vec3 uLow, uCloud, uTone, uShade, uSunCol, uSun; uniform float uTime, uMoon; uniform sampler2D uAtlas; varying vec2 vU, vQ; varying vec3 vDir; varying float vA, vF, vS;
        float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + 1.), f.x), f.y); }
        void main() { if (vA < .004) discard; vec2 e2 = min(vQ, 1. - vQ); float w = uTime * .05 + vS * 20.; // mép mây cuộn rất chậm
          vec2 roll = vec2(n2(vQ * vec2(9., 5.) + w) - .5, n2(vQ * vec2(9., 5.) - w + 9.) - .5) * .006 * smoothstep(0., .05, min(e2.x, e2.y)); vec4 t = texture2D(uAtlas, vU + roll); if (t.a < .01) discard;
          vec3 d = normalize(vDir), sun = normalize(uSun), e = normalize(vec3(d.z, 0., -d.x)), u = cross(d, e); vec2 n = (t.rg - .5) * 2.; n.x *= -vF;
          vec3 L = normalize(vec3(-dot(sun, e), max(dot(sun, u), 0.) * .7 + .5, .3)); float z = sqrt(max(0., 1. - dot(n, n))), s = max(dot(d, sun), 0.), lit = dot(vec3(n, z * .7), L) * .62 + t.b * .66 - .16;
          vec3 col = mix(uShade, uTone, smoothstep(.28, .46, lit)); col = mix(col, uCloud, smoothstep(.48, .64, lit)); col = mix(col, mix(uLow, uTone, .35), smoothstep(.16, .0, d.y) * .7 + .12 * smoothstep(.2, .0, vQ.y)); 
          col += uSunCol * pow(s, 6.) * mix(.2, .07, uMoon) + uCloud * pow(s, 24.) * (1. - t.a) * .5 * (1. - uMoon); // viền sáng khi mây che mặt trời
          float th = 1.05 * (1. - vA) - .08, melt = smoothstep(th, th + .07, .42 * (1. - vQ.y) + .3 * (1. - abs(vQ.x * 2. - 1.)) + .16 * n2(vQ * vec2(26., 13.) + vS * 9.) + .07 * n2(vQ * vec2(70., 35.))) * smoothstep(0., .1, vA); // bồi dần từ chân mây lên, tan dần từ đỉnh và hai vai
          gl_FragColor = vec4(min(col, 1.), t.a * melt * smoothstep(0., .12, vQ.y + .02));
          #include <colorspace_fragment>
        }` })); Object.assign(this.mesh, { frustumCulled: false, renderOrder: -5 });
  }
  /** now: đồng hồ thật, giây. Mây xa trước, gần (nhỏ, cao) sau. */
  update(now) { const { pose, look } = this.g.attributes; for (let i = 0; i < this.count; i++) { const c = cloudAt(i < this.count - 4 ? i : 100 + this.count - 1 - i, now); pose.setXYZW(i, c.az, c.el, c.size, c.tall); look.setXYZW(i, c.shape, c.flip, c.a, c.seed); } pose.needsUpdate = look.needsUpdate = true; }
}

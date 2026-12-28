// Người lớn và người già: nét mặt nắn theo tuổi, tóc dựng riêng (búi, uốn, buộc thấp, rẽ ngôi, vuốt sau, hói), áo dài tay.
import * as THREE from 'three';
const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, bell = (c, w, x) => Math.max(0, 1 - ((x - c) / w) ** 2) ** 2, TAU = Math.PI * 2;
/** Nét mặt: mắt hẹp theo chiều dọc, ngang; tròng nhỏ đi; mắt hạ xuống; cằm dài thêm; hàm nở (âm là thon); mũi cao; má xệ. */
export const LOOK = {
  'adult-f': { ey: .26, ex: .06, iris: .13, chin: .013, jaw: -.05, nose: .004, sag: 0, brow: .001 }, 'middle-f': { ey: .36, ex: .08, iris: .2, chin: .014, jaw: .02, nose: .006, sag: .03, brow: .004 }, 'elder-f': { ey: .5, ex: .14, iris: .3, chin: .012, jaw: .05, nose: .008, sag: .06, brow: .0065 },
  'adult-m': { ey: .38, ex: .08, iris: .2, chin: .02, jaw: .1, nose: .008, sag: 0 }, 'middle-m': { ey: .44, ex: .1, iris: .26, chin: .021, jaw: .14, nose: .01, sag: .03, brow: .003 }, 'elder-m': { ey: .52, ex: .15, iris: .32, chin: .018, jaw: .1, nose: .012, sag: .06, brow: .006 },
};
const EYE = [.042, 1.477];
/** Độ co quanh mắt tại một điểm: một ở giữa mắt, tắt dần ra mày và gò má. */
const near = (x, y) => 1 - ss(.7, 1.75, Math.hypot((Math.abs(x) - EYE[0]) / .029, (y - EYE[1]) / .03));
export function faceRule(L, name) {
  const inner = /^(iris|eyehi)$/.test(name); return p => {
    if (name === 'brow' && L.brow) p.y += L.brow * (1 - (Math.abs(p.x) - .015) / .034); // chân mày già xuôi xuống, không xếch
    const s = Math.sign(p.x) || 1; if (inner) { p.x = s * (EYE[0] + (Math.abs(p.x) - EYE[0]) * (1 - L.iris)); p.y = EYE[1] + (p.y - EYE[1]) * (1 - L.iris) - .001; } else { const w = near(p.x, p.y); p.y = EYE[1] + (p.y - EYE[1]) * (1 - L.ey * w); p.x = s * (EYE[0] + (Math.abs(p.x) - EYE[0]) * (1 - L.ex * w)); if (L.sag) p.y -= L.sag * .12 * w * ss(.045, .075, Math.abs(p.x)); }
    const low = ss(1.452, 1.392, p.y); if (p.z > -.03) { p.y -= L.chin * low; p.x *= 1 + L.jaw * bell(1.408, .05, p.y) + L.sag * bell(1.42, .035, p.y); } p.z += L.nose * bell(1.447, .022, p.y) * (1 - ss(.006, .017, Math.abs(p.x))) * ss(.06, .08, p.z);
  };
}
/** Nhắm mắt là cộng thêm độ dời: mắt hẹp bao nhiêu thì độ dời co lại bấy nhiêu, mi mới khép vừa. */
export const lidScale = (L, name) => (x, y) => (/^(iris|eyehi)$/.test(name) ? 1 - L.iris : 1 - L.ey * near(x, y));

// ---- tóc: một lớp vỏ ôm hộp sọ, sợi chạy từ chân tóc về một điểm hút (đỉnh đầu, gáy hoặc búi), thêm lọn rời
const O = [0, 1.515, -.01], R = [.1035, .114, .108, .11]; // tâm, bán kính ngang, lên, trước, sau
const skin = d => 1 / Math.sqrt((d.x / R[0]) ** 2 + (d.y / R[1]) ** 2 + (d.z / (d.z > 0 ? R[2] : R[3])) ** 2);
class Tress {
  constructor(seed) { this.p = []; this.c = []; this.i = []; let s = seed * 7919 + 17; this.r = () => (s = s * 16807 % 2147483647) / 2147483647; }
  v(x, y, z, l) { this.p.push(x, y, z); this.c.push(l, l, l); return this.p.length / 3 - 1; }
  grid(nu, nv, f, wrap) { const o = this.p.length / 3; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) this.v(...f(i / nu, j / nv)); const w = nu + 1; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = o + j * w + i; this.i.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); } }
  /** Vỏ tóc. pole: hướng điểm hút [y, z]; line: chân tóc [góc quanh đầu, độ cao]; H: độ phồng(hướng); ridge: số sợi. */
  cap({ pole, line, H, ridge = 34, deep = .0032, curl = 0 }) {
    const P = new THREE.Vector3(0, ...pole).normalize(), A = new THREE.Vector3(1, 0, 0), B = new THREE.Vector3().crossVectors(P, A), d = new THREE.Vector3(), L = a => { a = Math.abs(a) * 180 / Math.PI; for (let i = 1; i < line.length; i++) if (a <= line[i][0]) { const [x, y] = line[i - 1], [u, w] = line[i]; return y + (w - y) * ss(0, 1, (a - x) / (u - x)); } return line.at(-1)[1]; };
    const dir = (u, t) => d.copy(P).multiplyScalar(Math.cos(t)).addScaledVector(A, Math.sin(t) * Math.cos(u)).addScaledVector(B, Math.sin(t) * Math.sin(u)), out = [], nu = 72, bumps = curl ? Array.from({ length: 150 }, () => new THREE.Vector3(this.r() * 2 - 1, this.r() * 2 - 1, this.r() * 2 - 1).normalize()) : null;
    for (let i = 0; i <= nu; i++) { const u = i % nu / nu * TAU; let t = .05; for (; t < 3; t += .02) { dir(u, t); if (O[1] + d.y * skin(d) < L(Math.atan2(d.x, d.z))) break; } out.push(t); } const lim = out.map((_, i) => { let s = 0; for (let k = -1; k < 2; k++) s += out[(i + k + nu) % nu]; return s / 3; });
    this.grid(nu, 18, (a, b) => { const i = Math.round(a * nu), u = i % nu / nu * TAU, t = lim[i] * b; dir(u, t); let h = H(d) * (1 - b ** 7) + .0015, l = 1; if (bumps) { let m = 9; for (const q of bumps) m = Math.min(m, q.distanceToSquared(d)); const k = Math.max(0, 1 - m / .03); h += curl * k * (1 - b ** 9); l = .66 + .4 * k; } else { const w = Math.sin(u * ridge / 2 + 1.3 * Math.sin(u * 5)) * Math.min(1, b * 3); h += deep * w * (1 - b ** 9); l = .86 + .16 * w; } const r = skin(d) + h; return [O[0] + d.x * r, O[1] + d.y * r, O[2] + d.z * r, l * (b > .98 ? .8 : 1)]; });
  }
  /** Lọn tóc dẹt thuôn đầu theo đường gấp khúc. */
  lock(pts, w, th = .4, out = [0, 0, 1], full = 0) {
    const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), n = Math.max(5, pts.length * 3), t = new THREE.Vector3(), o = new THREE.Vector3(...out), s = new THREE.Vector3(), q = new THREE.Vector3(), f = new THREE.Vector3();
    this.grid(8, n, (a, b) => { c.getPoint(b, q); c.getTangent(b, t); s.crossVectors(t, o).normalize(); f.crossVectors(s, t); const k = (full ? .55 + .45 * Math.sin(Math.min(1, b * 1.6) * Math.PI / 2) : Math.min(1, .35 + b * 3)) * Math.max(.04, (1 - b ** (full || 2.2))) * w, g = a * TAU; q.addScaledVector(s, Math.cos(g) * k).addScaledVector(f, Math.sin(g) * k * th); return [q.x, q.y, q.z, .84 + .18 * Math.sin(g * 2 + b * 3)]; });
  }
  ball([x, y, z], [a, b, c], ridge = 9) { this.grid(26, 12, (u, v) => { const g = u * TAU, t = v * Math.PI, w = Math.sin(g * ridge / 2 + t * 5), k = 1 + .05 * w; return [x + Math.sin(t) * Math.cos(g) * a * k, y + Math.cos(t) * b * k, z + Math.sin(t) * Math.sin(g) * c * k, .88 + .14 * w]; }); }
  /** Đội mũ: tóc phần trên ép sát đầu để không chọc qua mũ. */
  press() { const d = new THREE.Vector3(); for (let i = 0; i < this.p.length; i += 3) { d.set(this.p[i] - O[0], this.p[i + 1] - O[1], this.p[i + 2] - O[2]); const r = d.length(), k = ss(1.535, 1.57, this.p[i + 1]); d.divideScalar(r); const R = skin(d) + .003, q = r > R ? r + (R - r) * k : r; this.p[i] = O[0] + d.x * q; this.p[i + 1] = O[1] + d.y * q; this.p[i + 2] = O[2] + d.z * q; } }
  geometry(bone) {
    const n = this.p.length / 3, g = new THREE.BufferGeometry(), si = new Uint8Array(n * 4), sw = new Float32Array(n * 4); for (let i = 0; i < n; i++) { si[i * 4] = bone; sw[i * 4] = 1; }
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); g.setIndex(this.i); g.computeVertexNormals(); return g;
  }
}
const HIGH = [[0, 1.588], [38, 1.578], [62, 1.548], [80, 1.5], [96, 1.492], [116, 1.44], [180, 1.405]], MAN = [[0, 1.59], [30, 1.592], [55, 1.566], [70, 1.53], [84, 1.478], [98, 1.49], [118, 1.448], [180, 1.425]], BACK = [-.12, -1], CROWN = [1, -.35];
const puff = (top, side = top * .6, front = top) => d => side + (top - side) * Math.max(0, d.y) + (front - side) * Math.max(0, d.z) * Math.max(0, d.y) * 1.6;
export const DOS = {
  bun: k => { k.cap({ pole: [.25, -1], line: HIGH, H: puff(.018, .006, .014) }); k.ball([0, 1.553, -.142], [.04, .037, .032]); for (const s of [-1, 1]) k.lock([[s * .098, 1.52, .03], [s * .108, 1.48, .022], [s * .104, 1.44, .02]], .006, .5, [s, 0, 0]); },
  low: k => { k.cap({ pole: [-.45, -1], line: HIGH, H: puff(.018, .008, .016) }); k.ball([0, 1.437, -.128], [.017, .013, .015], 6); k.lock([[0, 1.437, -.13], [.006, 1.37, -.152], [.004, 1.28, -.148], [.012, 1.19, -.14]], .031, .7, [0, 0, -1], 3); for (const s of [-1, 1]) { k.lock([[s * .02, 1.6, .088], [s * .072, 1.565, .092], [s * .102, 1.505, .062], [s * .1, 1.455, .048]], .014, .35, [s * .6, .2, .8]); } },
  knot: k => { k.cap({ pole: [-.45, -1], line: HIGH, H: puff(.018, .008, .016) }); k.ball([0, 1.44, -.142], [.043, .033, .03]); for (const s of [-1, 1]) k.lock([[s * .015, 1.601, .085], [s * .075, 1.572, .087], [s * .104, 1.52, .05], [s * .106, 1.48, .015]], .017, .35, [s * .6, .2, .8]); },
  perm: k => k.cap({ pole: CROWN, line: [[0, 1.57], [40, 1.56], [62, 1.52], [84, 1.45], [180, 1.41]], H: puff(.016, .013), curl: .017 }),
  wave: k => { k.cap({ pole: CROWN, line: [[0, 1.59], [35, 1.58], [58, 1.53], [84, 1.45], [180, 1.41]], H: puff(.018, .011), ridge: 40 }); // ngang vai, đuôi uốn nhẹ, rẽ ngôi lệch
    k.grid(56, 12, (a, b) => { const g = (.27 + a * .46) * TAU * 1.0, az = g, edge = Math.min(a, 1 - a), y = 1.5 - b * (.19 + .02 * Math.sin(a * 31)), w = Math.sin(a * 62 + b * 1.5), out = .012 + .012 * Math.sin(b * Math.PI) - .012 * b * b, d = { x: Math.sin(az), z: Math.cos(az) }, rx = .108 + out, rz = .112 + out + .012 * b; return [d.x * (rx + .003 * w), y - .012 * ss(.1, 0, edge) * b, O[2] + d.z * (rz + .003 * w) , .86 + .16 * w - .1 * b * 0]; });
    for (const [x, s] of [[.028, 1], [.028, -1]]) for (let i = 0; i < 3; i++) k.lock([[x, 1.622 - i * .006, .062 + i * .008], [x + s * .045, 1.592 - i * .004, .1 - i * .002], [s * (.086 + i * .005), 1.535 - i * .01, .086 - i * .008], [s * (.108 + i * .002), 1.46 - i * .012, .055 - i * .014], [s * .102, 1.385, .045 - i * .02]], .02, .32, [s * .6, .2, .8]); },
  shortf: k => { k.cap({ pole: CROWN, line: [[0, 1.575], [40, 1.565], [60, 1.52], [82, 1.44], [180, 1.4]], H: puff(.02, .015), ridge: 36 }); for (const [s, n] of [[1, 3], [-1, 4]]) for (let i = 0; i < n; i++) k.lock([[-.026, 1.622 - i * .007, .062 + i * .008], [-.026 + s * .05, 1.594 - i * .005, .1 - i * .001], [s * (.084 + i * .004), 1.54 - i * .01, .088 - i * .008], [s * .108, 1.468 - i * .008, .05 - i * .012]], .019, .34, [s * .6, .2, .8]); },
  part: k => { k.cap({ pole: [1, -.55], line: MAN, H: puff(.02, .007, .024), ridge: 44 }); for (let i = 0; i < 6; i++) k.lock([[.045 - i * .003, 1.618 - i * .004, .06 + i * .007], [.01 - i * .006, 1.632 - i * .008, .098 - i * .001], [-.045 - i * .006, 1.606 - i * .008, .094 - i * .005], [-.086 - i * .002, 1.565 - i * .008, .05 - i * .005]], .017, .42, [-.2, .5, .85]); for (let i = 0; i < 3; i++) k.lock([[.046, 1.617, .062 - i * .02], [.082, 1.592, .062 - i * .02], [.104, 1.54, .04 - i * .02]], .015, .35, [.8, .4, .3]); },
  swept: k => { k.cap({ pole: [-.2, -1], line: MAN.map(([a, y]) => [a, y + (a < 50 ? .006 : 0)]), H: puff(.026, .006, .024), ridge: 46, deep: .004 }); },
  crop: k => k.cap({ pole: CROWN, line: MAN, H: puff(.018, .005, .023), ridge: 52, deep: .004 }),
  bald: k => { k.cap({ pole: [-.3, -1], line: [[0, 1.7], [58, 1.7], [70, 1.545], [84, 1.485], [98, 1.492], [118, 1.445], [180, 1.42]], H: d => .009 * ss(.62, .2, d.y) - .006 * ss(.35, .75, d.y), ridge: 40 }); },
};
const made = {};
export const hairGeo = (name, bone, hat) => made[name + !!hat] ??= (() => { const k = new Tress(name.length * 31 + name.charCodeAt(0)); DOS[name](k); if (hat) k.press(); return k.geometry(bone); })();
/** Váy dài lúc ngồi: phần dưới gối gập xuống theo cẳng chân thay vì giữ thành ống chĩa ra trước. */
const laps = new WeakMap();
export function lapSkirt(g, long, sit) {
  if (laps.has(g)) return laps.get(g); const P = g.attributes.position, A = g.morphAttributes.position[long], B = g.morphAttributes.position[sit], out = new Float32Array(P.count * 3), n = new THREE.BufferGeometry();
  for (let i = 0; i < P.count; i++) { const o = [P.getX(i) + A.getX(i), P.getY(i) + A.getY(i), P.getZ(i) + A.getZ(i)]; let x = o[0] + B.getX(i), y = o[1] + B.getY(i), z = o[2] + B.getZ(i); x = Math.sign(x) * Math.min(Math.abs(x), .125 + (Math.abs(x) - .125) * (1 - .75 * ss(.95, .72, y))); const d = .56 - y, t = Math.PI / 2 * ss(-.04, .07, d); if (t > 0) { const c = Math.cos(t), s = Math.sin(t), h = z * .8; x *= 1 - .12 * ss(0, .15, d); y = .56 - d * c - h * s - .085 * s * (z > 0 ? 1 : 0) * ss(0, .06, z); z = h * c - d * s + .028 * s; } out.set([x - o[0], y - o[1], z - o[2]], i * 3); }
  for (const a in g.attributes) n.setAttribute(a, g.attributes[a]); n.setIndex(g.index); n.morphTargetsRelative = true; n.morphAttributes = { ...g.morphAttributes, position: g.morphAttributes.position.map((m, k) => (k === sit ? new THREE.BufferAttribute(out, 3) : m)) }; laps.set(g, n); return n;
}
/** Ống tay áo cộc thu lại nằm gọn trong tay áo dài. */
const cut = (g, hide, all = 'every') => { const P = g.attributes.position, I = g.index, k = []; if (g.cutOnce) return g; g.cutOnce = true; for (let t = 0; t < I.count; t += 3) if (![0, 1, 2][all](q => hide(Math.abs(P.getX(I.getX(t + q))), P.getY(I.getX(t + q))))) k.push(I.getX(t), I.getX(t + 1), I.getX(t + 2)); g.setIndex(k); return g; };
export const noArm = g => cut(g, x => x > .175), noThigh = g => cut(g, (x, y) => x < .2 && y > .4 && y < .82, 'some'); // phần luôn khuất dưới tay áo, dưới váy dài
export const slimArm = p => { const a = ss(.178, .212, Math.abs(p.x)); if (!a || p.y < 1.2) return; const y = p.y - 1.293, z = p.z + .004, r = Math.hypot(y, z) || 1e-4, k = 1 + (Math.min(r, .044) / r - 1) * a; p.y = 1.293 + y * k; p.z = -.004 + z * k; };
/** Áo dài tay: hai ống kín từ nách áo tới cổ tay, trọng số xương lấy từ điểm gần nhất trên cánh tay. */
const arms = new WeakMap();
export function sleeves(g) {
  if (arms.has(g)) return arms.get(g); const P = g.attributes.position, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, near = [], pos = [], si = [], sw = [], idx = [], NU = 12, X = [.145, .165, .185, .204, .225, .25, .275, .3, .318, .334, .35, .375, .41, .45, .49, .512, .524, .527];
  for (let i = 0; i < P.count; i++) { const a = Math.abs(P.getX(i)); if (a > .12 && a < .56 && P.getY(i) > 1.2) near.push(i); }
  for (const s of [-1, 1]) { const mine = near.filter(i => P.getX(i) * s > 0), o = pos.length / 3;
    X.forEach((a, j) => { let r = 0; const cz = -.004 + .016 * ss(.33, .54, a); for (const i of mine) if (Math.abs(Math.abs(P.getX(i)) - a) < .03) r = Math.max(r, Math.hypot(P.getY(i) - 1.291, P.getZ(i) - cz)); const last = j === X.length - 1, R = last ? .024 : Math.max(Math.min(r, .045) + .006, .054 - .013 * ss(.2, .32, a) - .003 * ss(.32, .52, a)) + .004 * bell(.518, .014, a) - .02 * ss(.2, .14, a);
      for (let k = 0; k < NU; k++) { const t = k / NU * TAU, x = a * s, y = 1.291 + Math.cos(t) * R, z = cz + Math.sin(t) * R; pos.push(x, y, z); let b = -1, d = 9; for (const i of mine) { const q = (P.getX(i) - x) ** 2 * 3 + (P.getY(i) - y) ** 2 + (P.getZ(i) - z) ** 2; if (q < d) { d = q; b = i; } } for (let c = 0; c < 4; c++) { si.push(SI.getComponent(b, c)); sw.push(SW.getComponent(b, c)); } } });
    for (let j = 0; j < X.length - 1; j++) for (let k = 0; k < NU; k++) { const a = o + j * NU + k, b = o + j * NU + (k + 1) % NU, c = a + NU, d = b + NU; if (s > 0) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d); } }
  const n = new THREE.BufferGeometry(); n.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); n.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(si), 4)); n.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); n.setIndex(idx); n.computeVertexNormals(); arms.set(g, n); return n;
}

// Cỏ vẽ tay: mỗi bụi là ba tấm cong bắt chéo mang ảnh nhiều lá mảnh, gốc cùng màu đất nên hòa vào nền, ngọn sáng và lay theo gió.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng, rampTexture, sway, cloudShade } from './anime.js';

/** Gắn gió cho một chất liệu; amount là biểu thức GLSL theo position. */
export function wind(m, amount, key) { m = m.clone(); m.onBeforeCompile = s => { sway(s, amount); cloudShade(s); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);'); }; m.customProgramCacheKey = () => 'world-' + key; return m; }

/** Ba tấm bắt chéo, hơi ngả ra ngoài; pháp tuyến hướng lên để sáng như mặt đất. */
export function grassCard(w = 0.95, h = 0.36, bend = 2) {
  const parts = [0, 1, 2].map(i => { const g = new THREE.PlaneGeometry(w, h, 1, bend).translate(0, h / 2, 0), p = g.attributes.position, n = g.attributes.normal; for (let v = 0; v < p.count; v++) { const t = p.getY(v) / h; p.setZ(v, 0.05 + t * t * h * 0.42); n.setXYZ(v, 0, 1, 0); } return g.rotateY(i * 2.094 + 0.3).translate(Math.sin(i * 2.1) * 0.12, -0.015, Math.cos(i * 2.1) * 0.12); });
  return mergeGeometries(parts, false);
}
const blade = (g, x, y, len, lean, w, root, tip) => { const tx = x + lean, ty = y - len, d = g.createLinearGradient(0, y, 0, ty); d.addColorStop(0, root); d.addColorStop(1, tip); g.fillStyle = d; g.beginPath(); g.moveTo(x - w, y); g.quadraticCurveTo(x - w * 0.6 + lean * 0.15, y - len * 0.6, tx, ty); g.quadraticCurveTo(x + w * 0.9 + lean * 0.25, y - len * 0.5, x + w, y); g.fill(); };
const made = {};
/** Ảnh có nền trong suốt nhưng cùng tông lá, để viền lá không bị đen khi thu nhỏ. */
function leafy(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h); const src = g.getImageData(0, 0, w, h).data, out = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const a = ((h - 1 - y) * w + x) * 4, b = (y * w + x) * 4, A = src[a + 3], up = y / h; for (let k = 0; k < 3; k++) out[b + k] = A > 40 ? src[a + k] : [200, 214, 190][k] + up * 38; out[b + 3] = A; }
  const t = new THREE.DataTexture(out, w, h, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
}
export function grassMat(kind) {
  return (made[kind] ??= (() => {
    const k2 = kind === 'reed' ? 2 : 1, map = leafy(256 * k2, 128 * k2, (g, W, H) => { const r = rng(kind.length * 37 + 5), reed = kind === 'reed'; g.scale(k2, k2); W /= k2; H /= k2;
      for (let i = 0, n = reed ? 34 : 64; i < n; i++) { const e = i / n, x = 14 + r() * (W - 28), mid = 1 - Math.abs(x / W - 0.5) * 1.1, len = H * (reed ? 0.3 + r() * 0.5 : 0.34 + r() * 0.62) * mid, lean = (r() - 0.5) * (reed ? 74 : 46) + (x - W / 2) * 0.16, v = Math.floor(205 + e * 34 + r() * 14); blade(g, x, H + 2, len, lean, reed ? 1.5 : 3 + r() * 1.4, `rgb(${v - 28},${v - 14},${v - 34})`, `rgb(255,255,${v - 18})`); }
      if (reed) for (let i = 0; i < 6; i++) { const x = 40 + r() * 176, top = 8 + r() * 26, l = (r() - 0.5) * 30; g.strokeStyle = '#f4efd8'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, H); g.quadraticCurveTo(x, H * 0.5, x + l, top + 22); g.stroke(); g.fillStyle = '#fffaf0'; for (let k = 0; k < 22; k++) { g.beginPath(); g.ellipse(x + l + (k / 16) * l * 0.4 + (r() - 0.5) * 3 * (1 - k / 22), top + 26 - k * 1.3, 1.7, 0.8, 1.1 * Math.sign(l), 0, 6.28); g.fill(); } } });
    return wind(new THREE.MeshToonMaterial({ map, gradientMap: rampTexture, alphaTest: 0.36, side: THREE.DoubleSide }), 'position.y * position.y * ' + (kind === 'reed' ? '.16' : '.7'), 'grass-' + kind);
  })());
}

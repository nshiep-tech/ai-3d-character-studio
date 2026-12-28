// Bộ dựng công trình: một tấm tranh vật liệu vẽ tay dùng chung, và bộ gom hình để mỗi khu chỉ còn một lưới.
import * as THREE from 'three';
import { rng, rampTexture, paint, cloudShade, uTime } from './anime.js';
import { LITE, SMALL } from './quality.js';

const S = 256, N = 6, INK = 'rgba(48,40,70,.85)';
const CELLS = ['plain', 'plaster', 'tile', 'siding', 'window', 'door', 'block', 'shopA', 'shopB', 'classwin', 'clock', 'rock', 'plank', 'awning', 'sign', 'shutter', 'signFlower', 'signBook', 'signTea', 'signFish', 'signSchool', 'brick', 'vend', 'lantern', 'signHall', 'eave', 'norenA', 'norenB', 'nobori', 'shoji', 'koi', 'chochin', 'tramwin', 'tramdoor', 'tramface', 'tramline'];

/** Vẽ một ô. glow = true thì vẽ bản phát sáng ban đêm (nền đen, chỉ ô kính và biển sáng). */
function cell(g, name, glow) {
  const r = rng(name.length * 97 + 13), R = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, line = (x, y, w, h, t = 5) => { g.strokeStyle = INK; g.lineWidth = t; g.strokeRect(x, y, w, h); };
  const warm = (x, y, w, h) => { const d = g.createLinearGradient(0, y, 0, y + h); d.addColorStop(0, '#ffe2a0'); d.addColorStop(1, '#ff9d4a'); g.fillStyle = d; g.fillRect(x, y, w, h); };
  const glass = (x, y, w, h) => { if (glow) return warm(x, y, w, h); const d = g.createLinearGradient(x, y, x + w * 0.4, y + h); d.addColorStop(0, '#4d74b0'); d.addColorStop(0.5, '#84b4de'); d.addColorStop(1, '#c9e8f8'); g.fillStyle = d; g.fillRect(x, y, w, h);
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = 'rgba(255,255,255,.35)'; for (const o of [0.15, 0.55]) { g.beginPath(); g.moveTo(x + w * (o + 0.25), y); g.lineTo(x + w * (o + 0.42), y); g.lineTo(x + w * (o + 0.05), y + h); g.lineTo(x + w * (o - 0.12), y + h); g.fill(); } g.restore(); };
  R(glow ? '#000' : '#fff', 0, 0, S, S);
  if (glow && !['vend', 'lantern', 'chochin', 'shoji', 'window', 'door', 'shopA', 'shopB', 'classwin', 'clock', 'tramwin', 'tramdoor', 'tramface', 'tramline'].includes(name) && !name.startsWith('sign')) return;
  const F = (c, ...a) => R(glow ? '#000' : c, ...a);
  if (name === 'plaster') { const d = g.createLinearGradient(0, 0, 0, S); d.addColorStop(0, '#d4d2e6'); d.addColorStop(0.14, '#fafafc'); d.addColorStop(0.8, '#ffffff'); d.addColorStop(1, '#dcd8e0'); g.fillStyle = d; g.fillRect(0, 0, S, S); g.globalAlpha = 0.16; for (let i = 0; i < 40; i++) R(i % 2 ? '#b9b0c4' : '#ffffff', r() * S, r() * S, 10 + r() * 50, 2 + r() * 5); g.globalAlpha = 1; }
  if (name === 'eave') { R('#5b5a6c', 0, 0, S, S); for (let i = 0; i < 4; i++) { const x = i * 64 + 32; g.fillStyle = '#c9c9d4'; g.beginPath(); g.arc(x, 128, 27, 0, 6.3); g.fill(); g.fillStyle = '#8b8a9c'; g.beginPath(); g.arc(x, 128, 19, 0, 6.3); g.fill(); g.fillStyle = '#d6d6e0'; g.beginPath(); g.arc(x, 128, 9, 0, 6.3); g.fill(); } R('#dcdce4', 0, 0, S, 60); R('#44425a', 0, 216, S, 40); }
  if (name.startsWith('noren')) { const t = name === 'norenA' ? 'お茶処' : 'おいで'; R('#ffffff', 0, 0, S, S); g.fillStyle = '#cfcfd6'; for (let i = 0; i < 9; i++) g.fillRect(i * 30, 0, 9, S); R('#3a3548', 0, 0, S, 12); g.fillStyle = '#ffffff'; g.font = '700 62px "Hiragino Sans","Noto Sans JP","Yu Gothic",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 0; i < 3; i++) { g.fillStyle = 'rgba(255,253,246,.96)'; g.beginPath(); g.arc(44 + i * 84, 132, 38, 0, 6.3); g.fill(); g.fillStyle = '#4b3a4a'; g.fillText(t[i], 44 + i * 84, 136); } for (const x of [84, 168]) R('#2f2b3c', x, 40, 4, S); }
  if (name === 'nobori') { R('#ffffff', 0, 0, S, S); g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(0, 0, 30, S); g.fillRect(S - 30, 0, 30, S); g.fillStyle = '#fffdf6'; g.beginPath(); g.ellipse(128, 60, 86, 40, 0, 0, 6.3); g.fill(); g.fillStyle = '#4b3a4a'; g.font = '700 58px "Hiragino Sans","Noto Sans JP","Yu Gothic",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('祭', 128, 62); g.fillStyle = '#fffdf6'; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(128, 134 + i * 42, 15, 0, 6.3); g.fill(); } }
  if (name === 'shoji') { if (glow) warm(0, 0, S, S); else R('#fdf6e6', 0, 0, S, S); const w = '#6d4632'; for (let i = 0; i < 5; i++) { R(w, i * 62, 0, 7, S); R(w, 0, i * 62, S, 6); } R(w, 0, 0, S, 10); R(w, 0, S - 10, S, 10); R(w, 122, 0, 14, S); }
  if (name === 'koi') { R('#ffffff', 0, 0, S, S); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = `rgba(40,40,70,${0.1 + 0.05 * (x % 3)})`; g.beginPath(); g.arc(52 + x * 26, y * 34 + (x % 2) * 17, 17, -1.57, 1.57); g.arc(44 + x * 26, y * 34 + (x % 2) * 17, 17, 1.57, -1.57, true); g.fill(); } R('#ffffff', 0, 0, 40, S); }
  if (name === 'chochin') { const d = g.createLinearGradient(0, 0, S, 0); d.addColorStop(0, glow ? '#e08a3a' : '#e8d9b8'); d.addColorStop(0.5, glow ? '#ffe2a0' : '#fff8e6'); d.addColorStop(1, glow ? '#e08a3a' : '#e8d9b8'); g.fillStyle = d; g.fillRect(0, 0, S, S); g.fillStyle = 'rgba(120,80,40,.22)'; for (let y = 16; y < S; y += 26) g.fillRect(0, y, S, 4); }
  if (name === 'tile') { R('#b9b9c2', 0, 0, S, S); for (let y = 0; y < 8; y++) for (let x = 0; x < 16; x++) { const v = Math.floor(r() * 26), d = g.createLinearGradient(x * 16, 0, x * 16 + 16, 0); d.addColorStop(0, `rgb(${172 + v},${172 + v},${182 + v})`); d.addColorStop(0.45, `rgb(${228 + v},${228 + v},${229 + v})`); d.addColorStop(1, `rgb(${182 + v},${182 + v},${192 + v})`); g.fillStyle = d; g.fillRect(x * 16, y * 32, 16, 32); R('rgba(60,52,88,.4)', x * 16, y * 32 + 28, 16, 4); R('rgba(60,52,88,.28)', x * 16, y * 32, 2, 32); } }
  if (name === 'siding' || name === 'plank') { const v = name === 'plank'; for (let i = 0; i < 8; i++) { const k = r() * 0.16; g.fillStyle = v ? `hsl(${26 + r() * 6},${42}%,${62 + k * 60}%)` : `hsl(${22 + r() * 6},36%,${50 + k * 60}%)`; g.fillRect(i * 32, 0, 32, S); g.globalAlpha = 0.25; for (let q = 0; q < 6; q++) R('#4b2f22', i * 32 + r() * 30, r() * S, 1.5, 30 + r() * 90); g.globalAlpha = 1; R('rgba(52,30,30,.75)', i * 32, 0, 3, S); } }
  if (name === 'window') { F('#5b4a48', 0, 0, S, S); glass(14, 14, 108, 228); glass(134, 14, 108, 228); if (!glow) { g.fillStyle = 'rgba(255,250,238,.75)'; g.fillRect(14, 14, 26, 228); g.fillRect(216, 14, 26, 228); } line(3, 3, 250, 250, 6); line(14, 14, 108, 228, 4); line(134, 14, 108, 228, 4); }
  if (name === 'door') { F('#7a4e34', 0, 0, S, S); if (!glow) for (let i = 0; i < 6; i++) R(i % 2 ? '#8d5c3d' : '#70462f', 20 + i * 24, 14, 24, 242); glass(178, 20, 58, 226); line(3, 3, 250, 260, 7); line(178, 20, 58, 226, 4); F('#f0c869', 152, 118, 8, 42); }
  if (name === 'block') { R('#c3c2cc', 0, 0, S, S); for (let y = 0; y < 4; y++) for (let x = -1; x < 3; x++) { const v = Math.floor(r() * 22); R(`rgb(${196 + v},${194 + v},${203 + v})`, x * 128 + (y % 2) * 64 + 3, y * 64 + 3, 122, 58); } g.globalAlpha = 0.2; for (let i = 0; i < 26; i++) R('#7d8a6a', r() * S, 190 + r() * 60, 12 + r() * 30, 6); g.globalAlpha = 1; }
  if (name === 'shopA' || name === 'shopB') { const b = name === 'shopB'; F(b ? '#4b5a78' : '#8a5a3c', 0, 0, S, S); const w = [[10, 40, 92, 206], [108, 40, 50, 214], [164, 40, 82, 206]]; for (const q of w) { if (glow) warm(...q); else { const d = g.createLinearGradient(0, 40, 0, 250); d.addColorStop(0, '#ffe9b8'); d.addColorStop(1, '#f5b877'); g.fillStyle = d; g.fillRect(...q); } }
    if (!glow) { const cs = b ? ['#7fb069', '#e86a5c', '#f6f1e6', '#6fa8d6'] : ['#d8935a', '#c56f45', '#f2c879', '#a85a3a']; for (const [x, , ww] of [w[0], w[2]]) for (let s = 0; s < 3; s++) { R('#6d4632', x, 104 + s * 48, ww, 5); for (let i = 0; i < ww / 14 - 1; i++) { g.fillStyle = cs[Math.floor(r() * 4)]; g.beginPath(); g.arc(x + 9 + i * 14, 97 + s * 48, 6.5, 0, 6.3); g.fill(); } } }
    F(b ? '#e9eef6' : '#5c3626', 0, 0, S, 32); for (const q of w) line(...q, 5); line(2, 2, 252, 252, 5); }
  if (name === 'classwin') { F('#f3efe8', 0, 0, S, S); F('#cfc9d6', 0, 0, S, 22); for (let i = 0; i < 2; i++) { glass(14 + i * 118, 66, 110, 116); line(14 + i * 118, 66, 110, 116, 4); F('#e6e2e6', 67 + i * 118, 66, 5, 116); } F('#d8d3dc', 6, 184, 244, 9); F('#bdb6c8', 0, 246, S, 10); }
  if (name === 'tramwin' || name === 'tramdoor' || name === 'tramface') { // kính tàu: thấy tay vịn, lưng ghế bên trong
    const door = name === 'tramdoor', q = door ? [[30, 20, 88, 150], [138, 20, 88, 150]] : [[12, 12, 232, 232]]; F(door ? '#f4efe2' : '#5b6478', 0, 0, S, S); for (const [x, y, w, h] of q) { if (glow) { const d = g.createLinearGradient(0, y, 0, y + h); d.addColorStop(0, '#fff3cc'); d.addColorStop(1, '#ffd08a'); g.fillStyle = d; g.fillRect(x, y, w, h); } else { const d = g.createLinearGradient(x, y, x + w * 0.5, y + h); d.addColorStop(0, '#5a86b4'); d.addColorStop(0.6, '#a9d3ea'); d.addColorStop(1, '#e4f5fb'); g.fillStyle = d; g.fillRect(x, y, w, h); }
      if (name === 'tramwin') { g.fillStyle = glow ? '#b85a4a' : 'rgba(168,78,84,.8)'; g.beginPath(); g.roundRect(26, 186, 94, 70, 16); g.roundRect(136, 186, 94, 70, 16); g.fill(); g.strokeStyle = glow ? '#c08a5a' : 'rgba(255,255,255,.75)'; g.lineWidth = 4; for (const X of [60, 128, 196]) { g.beginPath(); g.moveTo(X, 12); g.lineTo(X, 52); g.stroke(); g.beginPath(); g.arc(X, 64, 11, 0, 6.3); g.stroke(); } }
      if (!glow) { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = 'rgba(255,255,255,.34)'; g.beginPath(); g.moveTo(x + w * 0.5, y); g.lineTo(x + w * 0.72, y); g.lineTo(x + w * 0.3, y + h); g.lineTo(x + w * 0.08, y + h); g.fill(); g.restore(); } line(x, y, w, h, 5); } if (door) { F('#4a4560', 126, 0, 5, S); F('#e8c25a', 112, 178, 6, 40); F('#e8c25a', 138, 178, 6, 40); F('#e2734f', 0, 224, S, 14); } }
  if (name === 'tramline') { R(glow ? '#0c0c12' : '#23222e', 0, 0, S, S); g.fillStyle = '#ffb04a'; g.font = '700 104px "Hiragino Sans","Noto Sans JP","Yu Gothic",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('海風', 128, 82); g.font = '700 60px "Avenir Next","Segoe UI",sans-serif'; g.fillText('Gió Biển', 128, 190, 236); }
  if (name === 'clock') { F('#f6f2ea', 0, 0, S, S); g.beginPath(); g.arc(128, 128, 112, 0, 6.3); g.fillStyle = glow ? '#fff0c0' : '#fffdf6'; g.fill(); g.lineWidth = 12; g.strokeStyle = '#4b4668'; g.stroke(); g.save(); g.translate(128, 128); for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6); g.fillStyle = '#4b4668'; g.fillRect(-4, -100, 8, i % 3 === 2 ? 24 : 13); } g.rotate(-1.05); g.fillRect(-6, -58, 12, 66); g.rotate(2.2); g.fillRect(-4, -84, 8, 94); g.restore(); }
  if (name === 'rock') { R('#a7a4b4', 0, 0, S, S); for (let i = 0; i < 70; i++) { const x = r() * S, y = r() * S, w = 20 + r() * 50, v = Math.floor(r() * 80); g.fillStyle = `rgba(${130 + v},${126 + v},${146 + v},.75)`; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w * 0.5, y + 14 + r() * 40); g.lineTo(x + w * 0.2, y + 60 + r() * 50); g.lineTo(x - w * 0.4, y + 30); g.fill(); } }
  if (name === 'awning') for (let i = 0; i < 8; i++) R(i % 2 ? '#fffaf0' : '#b9b9b9', i * 32, 0, 32, S);
  if (name.startsWith('sign')) { const [a, b] = { sign: '海風', signFlower: '花屋', signBook: '本屋', signTea: '茶房', signFish: '鮮魚', signSchool: '学校', signHall: '講堂' }[name]; F('#fffdf6', 0, 0, S, S); if (glow) R('#ffe7b0', 8, 8, 240, 240); g.fillStyle = '#4b3a4a'; g.font = '700 84px "Hiragino Sans","Noto Sans JP","Yu Gothic",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(a, 128, 72); g.fillText(b, 128, 180); line(6, 6, 244, 244, 9); }
  if (name === 'brick') { R('#d8b8a4', 0, 0, S, S); for (let y = 0; y < 8; y++) for (let x = -1; x < 4; x++) { const v = Math.floor(r() * 22); R(`rgb(${222 + v},${184 + v},${160 + v})`, x * 64 + (y % 2) * 32 + 2, y * 32 + 2, 60, 28); } }
  if (name === 'vend') { F('#ffffff', 0, 0, S, S); if (glow) R('#ffffff', 16, 16, 224, 120); else R('#dff1ff', 16, 16, 224, 120); const cs = ['#e2574c', '#3f86b8', '#f0a63a', '#5fa463', '#8a5a3c']; if (!glow) for (let y = 0; y < 3; y++) for (let x = 0; x < 9; x++) R(cs[Math.floor(r() * 5)], 24 + x * 24, 24 + y * 38, 14, 26); F('#4b4668', 60, 200, 136, 30); F('#c9c5d2', 200, 150, 24, 36); line(4, 4, 248, 248, 6); }
  if (name === 'lantern') { const d = g.createLinearGradient(0, 0, S, 0); d.addColorStop(0, glow ? '#c23a20' : '#d8483f'); d.addColorStop(0.5, glow ? '#ffb060' : '#ff7a62'); d.addColorStop(1, glow ? '#c23a20' : '#d8483f'); g.fillStyle = d; g.fillRect(0, 0, S, S); g.fillStyle = 'rgba(90,20,20,.35)'; for (let y = 16; y < S; y += 32) g.fillRect(0, y, S, 5); R(glow ? '#200' : '#3a3548', 0, 0, S, 18); R(glow ? '#200' : '#3a3548', 0, S - 18, S, 18); }
  if (name === 'shutter') { R('#d6dbe6', 0, 0, S, S); for (let y = 0; y < 16; y++) R('#aab2c6', 0, y * 16, S, 4); line(2, 2, 252, 252, 5); }
}
const sheet = glow => { const c = document.createElement('canvas'); c.width = c.height = S * N * (LITE ? 0.5 : SMALL ? 0.75 : 1); const g = c.getContext('2d'); g.scale(c.width / S / N, c.width / S / N); CELLS.forEach((n, i) => { g.save(); g.translate((i % N) * S, Math.floor(i / N) * S); g.beginPath(); g.rect(0, 0, S, S); g.clip(); cell(g, n, glow); g.restore(); }); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

let shared;
/** Vật liệu chung cho mọi công trình; emissiveIntensity bật dần khi trời tối. */
/** Rèm cửa hàng và cờ phướn lay theo gió: đầu treo đứng yên, đầu dưới đung đưa. */
const CLOTH = `float hang = ${['norenA', 'norenB', 'nobori'].map(n => `step(abs(id - ${CELLS.indexOf(n)}.), .1) * ${n === 'nobori' ? '.13' : '.07'}`).join(' + ')}; if (hang > 0.) transformed += normal * hang * v * (sin(uWind * 1.9 + p) + .5 * sin(uWind * 3.7 + p * 2.3));`;
const shaded = (m, cloth) => { m.onBeforeCompile = s => { cloudShade(s); if (!cloth) return; s.uniforms.uWind = uTime; s.vertexShader = 'uniform float uWind;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    #ifdef USE_MAP
    { vec2 g = vec2(uv.x, 1. - uv.y) * ${N}.; float id = floor(g.x) + floor(g.y) * ${N}., v = fract(g.y), p = position.x * 1.9 + position.z * 1.3; ${CLOTH} }
    #endif`); }; m.customProgramCacheKey = () => 'world-toon' + (cloth ? '-vai' : ''); return m; };
export const buildingMaterial = () => (shared ??= shaded(new THREE.MeshToonMaterial({ map: sheet(false), emissiveMap: sheet(true), emissive: '#ffffff', emissiveIntensity: 0, gradientMap: rampTexture, vertexColors: true, side: THREE.DoubleSide }), true));

let tiled;
/** Ngói sóng (sangawara) vẽ tay, lặp theo mét thật nên hàng ngói thẳng và đều trên mọi mái. */
export const roofMaterial = () => (tiled ??= shaded(new THREE.MeshToonMaterial({ gradientMap: rampTexture, vertexColors: true, side: THREE.DoubleSide, map: paint(LITE ? 128 : 256, LITE ? 128 : 256, (g, w) => {
  g.scale(w / 256, w / 256); const r = rng(83), W = 64, H = 64; g.fillStyle = '#8a8a9a'; g.fillRect(0, 0, 256, 256);
  const K = Array.from({ length: 16 }, r); for (let y = 4; y >= -1; y--) for (let x = -1; x < 5; x++) { const k = K[(x + 4) % 4 * 4 + (y + 4) % 4], v = Math.floor((k + ((x + 4) % 4 === 1 && (y + 5) % 4 === 2 ? 0.5 : 0)) * 14), X = x * W, Y = y * H, d = g.createLinearGradient(X, 0, X + W, 0), q = (a, b = a + 6) => `rgb(${a + v},${a + v},${b + v})`;
    d.addColorStop(0, q(150, 166)); d.addColorStop(0.16, q(196)); d.addColorStop(0.36, q(240)); d.addColorStop(0.55, q(222)); d.addColorStop(0.8, q(182, 194)); d.addColorStop(1, q(134, 152));
    g.fillStyle = 'rgba(38,34,62,.55)'; g.beginPath(); g.moveTo(X, Y); g.lineTo(X + W, Y); g.lineTo(X + W, Y + H + 3); g.quadraticCurveTo(X + W * 0.72, Y + H + 1, X + W * 0.42, Y + H + 12); g.quadraticCurveTo(X + W * 0.2, Y + H + 14, X, Y + H + 3); g.fill();
    g.fillStyle = d; g.beginPath(); g.moveTo(X, Y); g.lineTo(X + W, Y); g.lineTo(X + W, Y + H - 4); g.quadraticCurveTo(X + W * 0.72, Y + H - 6, X + W * 0.42, Y + H + 5); g.quadraticCurveTo(X + W * 0.2, Y + H + 7, X, Y + H - 4); g.fill(); }
}, { repeat: true }) })));
const dim = c => '#' + new THREE.Color(c).multiplyScalar(0.62).getHexString();

const REGION = new Map(), region = q => { if (!REGION.has(q)) REGION.set(q, q.slice(1).split(',').map(Number)); return REGION.get(q); }; // '@x,y,w,h': ô trên tấm tranh 2048 của chất liệu riêng
const uvOf = (name, u, v) => { if (name[0] === '@') { const [x, y, w, h] = region(name); return [(x + 2 + u * (w - 4)) / 2048, 1 - (y + h - 2 - v * (h - 4)) / 2048]; } const i = CELLS.indexOf(name), e = 0.012; return [((i % N) + e + u * (1 - 2 * e)) / N, 1 - (Math.floor(i / N) + 1 - e - v * (1 - 2 * e)) / N]; };
const colors = new Map(), col = c => { if (!colors.has(c)) colors.set(c, new THREE.Color(c)); return colors.get(c); };

export class Kit {
  constructor(simple = false) { this.simple = simple; this.p = []; this.n = []; this.uv = []; this.c = []; this.r = { p: [], n: [], uv: [], c: [] }; this.base = new THREE.Matrix4(); }
  /** Đặt gốc tạm: vị trí và góc xoay quanh Y (độ), rồi dựng trong fn. */
  at(x, y, z, rot, fn) { const old = this.base; this.base = old.clone().multiply(new THREE.Matrix4().makeRotationY(rot * Math.PI / 180).setPosition(x, y, z)); fn(this); this.base = old; return this; }
  tri(a, b, c, name, color, ua, ub, uc, nrm) {
    const v = [a, b, c].map(q => new THREE.Vector3(...q)), n = nrm ? new THREE.Vector3(...nrm) : new THREE.Vector3().crossVectors(v[1].clone().sub(v[0]), v[2].clone().sub(v[0])).normalize(), k = col(color);
    n.transformDirection(this.base); [ua, ub, uc].forEach((u, i) => { v[i].applyMatrix4(this.base); this.p.push(v[i].x, v[i].y, v[i].z); this.n.push(n.x, n.y, n.z); this.uv.push(...uvOf(name, u[0], u[1])); this.c.push(k.r, k.g, k.b); });
  }
  /** Tứ giác a, b, c, d ngược chiều kim đồng hồ nhìn từ ngoài; lặp ô nu x nv lần. */
  quad(a, b, c, d, name = 'plain', color = '#ffffff', nu = 1, nv = 1) {
    const f = (s, t) => [0, 1, 2].map(i => (a[i] * (1 - s) + b[i] * s) * (1 - t) + (d[i] * (1 - s) + c[i] * s) * t);
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const p = f(i / nu, j / nv), q = f((i + 1) / nu, j / nv), r = f((i + 1) / nu, (j + 1) / nv), s = f(i / nu, (j + 1) / nv); this.tri(p, q, r, name, color, [0, 0], [1, 0], [1, 1]); this.tri(p, r, s, name, color, [0, 0], [1, 1], [0, 1]); }
  }
  /** Hộp đáy tại y. rep = kích thước một ô (m) để lặp vật liệu; 0 là phủ một lần mỗi mặt. */
  box(w, h, d, x = 0, y = 0, z = 0, name = 'plain', color = '#ffffff', rep = 0) {
    const x0 = x - w / 2, x1 = x + w / 2, y1 = y + h, z0 = z - d / 2, z1 = z + d / 2, k = l => (rep ? Math.max(1, Math.round(l / rep)) : 1), top = name === 'plaster' || name === 'classwin' ? 'plain' : name;
    this.quad([x0, y, z1], [x1, y, z1], [x1, y1, z1], [x0, y1, z1], name, color, k(w), k(h)); this.quad([x1, y, z0], [x0, y, z0], [x0, y1, z0], [x1, y1, z0], name, color, k(w), k(h));
    this.quad([x1, y, z1], [x1, y, z0], [x1, y1, z0], [x1, y1, z1], name, color, k(d), k(h)); this.quad([x0, y, z0], [x0, y, z1], [x0, y1, z1], [x0, y1, z0], name, color, k(d), k(h));
    this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], top, color, k(w), k(d)); this.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], 'plain', color);
    return this;
  }
  cyl(r0, r1, h, x, y, z, color = '#ffffff', seg = 12, name = 'plain') {
    if (seg > 6 && Math.max(r0, r1) > 0.15) seg = Math.max(seg, 16); // vật to thì bo tròn hơn
    for (let i = 0; i < seg; i++) { const a = i / seg * Math.PI * 2, b = (i + 1) / seg * Math.PI * 2, P = (t, r, yy) => [x + Math.sin(t) * r, yy, z + Math.cos(t) * r]; const nA = [Math.sin((a + b) / 2), (r0 - r1) / h, Math.cos((a + b) / 2)];
      if (r0 > 0) this.tri(P(a, r0, y), P(b, r0, y), P(b, r1, y + h), name, color, [0, 0], [1, 0], [1, 1], nA); if (r1 > 0) { this.tri(P(a, r0, y), P(b, r1, y + h), P(a, r1, y + h), name, color, [0, 0], [1, 1], [0, 1], nA); this.tri(P(a, r1, y + h), P(b, r1, y + h), [x, y + h, z], 'plain', color, [0, 0], [1, 0], [0.5, 1]); } }
    return this;
  }
  /** Mặt cong mềm: f(s, t) trả về điểm; us, vs là các mốc 0..1. roof = [u, v] thì lợp ngói (tọa độ ngói thật). */
  surf(f, us, vs, { name = 'plain', color = '#ffffff', flip = 1, roof = null, uv = null } = {}) {
    const V = (s, t) => new THREE.Vector3(...f(s, t)), e = 0.012, node = (s, t) => { const s0 = Math.max(0, s - e), s1 = Math.min(1, s + e), t0 = Math.max(0, Math.min(t, 0.985) - e), t1 = Math.min(0.985, t + e), p = V(s, t), tt = Math.min(t, 0.97), n = V(s1, tt).sub(V(s0, tt)).cross(V(s, t1).sub(V(s, t0))).multiplyScalar(flip).normalize(); p.applyMatrix4(this.base); n.transformDirection(this.base); return { p, n, w: roof ? roof(s, t) : uvOf(name, ...(uv ? uv(s, t) : [s, t])) }; };
    const g = vs.map(t => us.map(s => node(s, t))), out = roof ? this.r : this; const put = (q, c) => { const k = col(c); out.p.push(q.p.x, q.p.y, q.p.z); out.n.push(q.n.x, q.n.y, q.n.z); out.uv.push(...q.w); out.c.push(k.r, k.g, k.b); };
    for (let j = 0; j < vs.length - 1; j++) for (let i = 0; i < us.length - 1; i++) { const c = typeof color === 'function' ? color((us[i] + us[i + 1]) / 2, (vs[j] + vs[j + 1]) / 2) : color, [a, b, d, h] = [g[j][i], g[j][i + 1], g[j + 1][i + 1], g[j + 1][i]]; for (const q of flip > 0 ? [a, b, d, a, d, h] : [a, d, b, a, h, d]) put(q, c); }
    return this;
  }
  /** Ống tròn chạy theo một dãy điểm. */
  tube(pts, r, color = '#ffffff', seg = 6, name = 'plain') {
    const A = pts.map(q => new THREE.Vector3(...q)), rad = i => (Array.isArray(r) ? r[i] : r);
    const ring = A.map((p, i) => { const d = A[Math.min(i + 1, A.length - 1)].clone().sub(A[Math.max(i - 1, 0)]).normalize(), s = Math.abs(d.y) > 0.95 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0).cross(d).normalize(), u = d.clone().cross(s).normalize(); return [s, u]; }), k = col(color);
    const node = (i, j) => { const a = j / seg * Math.PI * 2, n = ring[i][0].clone().multiplyScalar(Math.cos(a)).addScaledVector(ring[i][1], Math.sin(a)), p = A[i].clone().addScaledVector(n, rad(i)).applyMatrix4(this.base); n.transformDirection(this.base); return [p, n, uvOf(name, i / (A.length - 1), j / seg)]; };
    for (let i = 0; i < A.length - 1; i++) for (let j = 0; j < seg; j++) { const a = node(i, j), b = node(i, j + 1), c = node(i + 1, j + 1), d = node(i + 1, j); for (const [p, n, w] of [a, b, c, a, c, d]) { this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.uv.push(...w); this.c.push(k.r, k.g, k.b); } }
    return this;
  }
  /** Một mái dốc cong: a, b hai góc diềm; c, d hai đầu nóc (c trên b, d trên a). Trả về hàm điểm để đặt gờ nóc. */
  slope(a, b, c, d, color, lift = 0.16, along = false) {
    const L = Math.hypot(b[0] - a[0], b[2] - a[2]), dir = [(b[0] - a[0]) / L, (b[2] - a[2]) / L], run = Math.hypot((d[0] + c[0] - a[0] - b[0]) / 2, (d[2] + c[2] - a[2] - b[2]) / 2), H = d[1] - a[1], len = Math.hypot(run, H), M = 1.15;
    const xz = (s, t, i) => (a[i] * (1 - s) + b[i] * s) * (1 - t) + (d[i] * (1 - s) + c[i] * s) * t, f = (s, t) => [xz(s, t, 0), a[1] + H * (t - 0.34 * t * (1 - t)) + lift * Math.abs(2 * s - 1) ** 4 * (along ? 1 - 0.3 * t : (1 - t) ** 2), xz(s, t, 2)];
    this.surf(f, this.simple ? [0, 0.12, 0.5, 0.88, 1] : [0, 0.07, 0.18, 0.4, 0.6, 0.82, 0.93, 1], this.simple ? [0, 0.35, 0.7, 1] : [0, 0.12, 0.3, 0.52, 0.76, 1], { color, roof: (s, t) => [((xz(s, t, 0) - a[0]) * dir[0] + (xz(s, t, 2) - a[2]) * dir[1]) / M, t * len / M] });
    const n = this.simple ? 4 : Math.max(3, Math.round(L / 1.15)), o = [dir[1] * -0.03, dir[0] * 0.03], E = (s, y, k = 1) => { const p = f(s, 0); return [p[0] + o[0] * k, p[1] + y, p[2] + o[1] * k]; };
    for (let i = 0; i < n; i++) { const s = i / n, u = (i + 1) / n; this.quad(E(s, -0.11), E(u, -0.11), E(u, 0.045), E(s, 0.045), 'eave', color); this.quad(E(s, -0.26, -2), E(u, -0.26, -2), E(u, -0.1, -2), E(s, -0.1, -2), 'plain', '#efe6d8'); }
    return f;
  }
  /** Gờ nóc nhiều lớp với ngói đầu nóc (onigawara) ở hai đầu. */
  crest(pts, color, big = 1) {
    if (this.simple) return this.tube(pts.filter((q, i) => pts.length < 5 || i % 2 === 0).map(q => [q[0], q[1] + 0.08, q[2]]), big ? 0.17 : 0.11, color, 4);
    const up = (q, y) => [q[0], q[1] + y, q[2]], k = 0.7 + 0.3 * big; for (let i = 0; i < pts.length - 1; i++) this.beam(up(pts[i], 0.05 * k), up(pts[i + 1], 0.05 * k), 0.24 * k, '#e4e1e8'); this.tube(pts.map(q => up(q, 0.2 * k)), 0.125 * k, color, 7);
    for (const [e, n] of [[0, 1], [pts.length - 1, pts.length - 2]]) { const p = pts[e], q = pts[n], L = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) || 1, d = [0, 1, 2].map(i => (p[i] - q[i]) / L), P = t => [p[0] + d[0] * t, p[1] + 0.16 * k + d[1] * t, p[2] + d[2] * t]; if (big > 0 || e === 0) { this.beam(P(-0.04), P(0.07), 0.4 * k, color); this.beam(P(0.06), P(0.1), 0.2 * k, '#cfd0da'); } }
    return this;
  }
  /** Mái hông ngói Nhật: bốn mái dốc võng, góc vểnh, hàng ngói đầu, gờ nóc. */
  hip(w, d, y, rise, over = 0.6, color = '#5d6b8c', x = 0, z = 0) {
    const W = w / 2 + over, D = d / 2 + over, long = w >= d, k = long ? Math.max(0.3, W - D) : 0, m = long ? 0 : Math.max(0.3, D - W), T = y + rise, P = (a, b, c) => [x + a, b, z + c];
    const A = P(-W, y, D), Bq = P(W, y, D), Cq = P(W, y, -D), Dq = P(-W, y, -D), r0 = P(-k, T, m), r1 = P(k, T, m), r2 = P(k, T, -m), r3 = P(-k, T, -m), lift = Math.min(0.26, 0.09 + rise * 0.09), cap = dim(color);
    const s1 = this.slope(A, Bq, r1, r0, color, lift); this.slope(Bq, Cq, r2, r1, color, lift); const s3 = this.slope(Cq, Dq, r3, r2, color, lift); this.slope(Dq, A, r0, r3, color, lift);
    this.quad(P(-W + 0.05, y - 0.05, -D + 0.05), P(W - 0.05, y - 0.05, -D + 0.05), P(W - 0.05, y - 0.05, D - 0.05), P(-W + 0.05, y - 0.05, D - 0.05), 'plank', '#d8b79c', Math.max(1, Math.round(W)), Math.max(1, Math.round(D))); // mặt dưới mái
    const T4 = [0.02, 0.2, 0.42, 0.68, 0.95]; for (const [f, s] of [[s1, 0], [s1, 1], [s3, 0], [s3, 1]]) this.crest(T4.map(t => f(s, t)), cap, 0);
    return this.crest(long ? [r0, r1] : [r0, r3], cap, 1);
  }
  /** Thanh vuông nối hai điểm. */
  beam(a, b, t, color = '#ffffff', name = 'plain') {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A).normalize(), s = Math.abs(d.y) > 0.95 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0).cross(d).normalize(), u = d.clone().cross(s).normalize(), P = (o, i, j) => o.clone().addScaledVector(s, i * t / 2).addScaledVector(u, j * t / 2).toArray(), q = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (let i = 0; i < 4; i++) { const [e, f] = [q[i], q[(i + 1) % 4]]; this.quad(P(A, ...e), P(A, ...f), P(B, ...f), P(B, ...e), name, color); }
    this.quad(P(B, -1, -1), P(B, 1, -1), P(B, 1, 1), P(B, -1, 1), name, color); this.quad(P(A, -1, 1), P(A, 1, 1), P(A, 1, -1), P(A, -1, -1), name, color); return this;
  }
  /** Ô cửa sổ trên mặt tiền (+Z của gốc hiện tại): khung nổi, bệ, kính. */
  window(x, y, z, w, h, name = 'window') { this.quad([x - w / 2, y, z + 0.05], [x + w / 2, y, z + 0.05], [x + w / 2, y + h, z + 0.05], [x - w / 2, y + h, z + 0.05], name); this.box(w + 0.18, 0.09, 0.2, x, y - 0.09, z + 0.08, 'plain', '#efe9e2'); this.box(w + 0.18, 0.08, 0.14, x, y + h, z + 0.06, 'plain', '#6a5550'); return this; }
  /** Mái vòm: cong theo bề ngang w, chạy dọc theo Z; bịt hai đầu. */
  vault(w, d, y, rise, over, color, x = 0, z = 0) {
    const n = 14, W = w / 2 + over, D = d / 2 + over, P = (i, zz, k = 0) => { const a = Math.PI * i / n; return [x + Math.cos(a) * (W + k), y + Math.sin(a) * (rise + k), z + zz]; };
    for (let i = 0; i < n; i++) { this.quad(P(i, D), P(i, -D), P(i + 1, -D), P(i + 1, D), 'plain', i % 2 ? color : '#a9c3cf', 1, 4); this.tri(P(i, d / 2, -over), P(i + 1, d / 2, -over), [x, y, z + d / 2], 'plain', '#ffffff', [0, 0], [1, 0], [0, 1]); this.tri(P(i + 1, -d / 2, -over), P(i, -d / 2, -over), [x, y, z - d / 2], 'plain', '#ffffff', [0, 0], [1, 0], [0, 1]); this.beam(P(i, D), P(i + 1, D), 0.2, '#f4f0ea'); }
    return this;
  }
  /** Mái hai dốc võng, nóc dọc theo X, hai đầu hồi có tường và ván diềm. */
  gable(w, d, y, rise, over, color, wallColor = '#ffffff') {
    const W = w / 2 + over, D = d / 2 + over, T = y + rise, e = y - rise * over / (d / 2) * 0.72, lift = 0.14, cap = dim(color);
    const f = this.slope([-W, e, D], [W, e, D], [W, T, 0], [-W, T, 0], color, lift, true), h = this.slope([W, e, -D], [-W, e, -D], [-W, T, 0], [W, T, 0], color, lift, true), t0 = over / D, Q = 6;
    for (const s of [0, 1]) for (const [fn, q] of [[f, s], [h, 1 - s]]) {
      const x = (s ? 1 : -1) * w / 2, S = q ? 1 - over / (2 * W) : over / (2 * W), P = i => { const p = fn(S, t0 + (1 - t0) * i / Q); return [x, p[1] - 0.05, p[2]]; };
      for (let i = 0; i < Q; i++) { const a = P(i), b = P(i + 1); const l = [x, y - 0.1, a[2]], m = [x, y - 0.1, b[2]]; (fn === f) === !!s ? this.quad(l, m, b, a, 'plain', wallColor) : this.quad(m, l, a, b, 'plain', wallColor); }
      const V = [0, 0.25, 0.5, 0.75, 1].map(t => fn(q, t)); for (let i = 0; i < 4; i++) { const [a, b] = (fn === f) === !!s ? [V[i], V[i + 1]] : [V[i + 1], V[i]]; this.quad([a[0], a[1] - 0.3, a[2]], [b[0], b[1] - 0.3, b[2]], [b[0], b[1] + 0.02, b[2]], [a[0], a[1] + 0.02, a[2]], 'plain', '#7a5a48'); } this.tube(V.map(p => [p[0], p[1] + 0.05, p[2]]), 0.1, cap, 6);
    }
    for (const s of [-1, 1]) this.quad([s * (w / 2 + 0.03), T - rise * 0.62, s * 0.4], [s * (w / 2 + 0.03), T - rise * 0.62, -s * 0.4], [s * (w / 2 + 0.03), T - rise * 0.34, -s * 0.4], [s * (w / 2 + 0.03), T - rise * 0.34, s * 0.4], 'shutter', '#d9c2ae');
    this.quad([-W, e - 0.04, -D], [W, e - 0.04, -D], [W, e - 0.04, D], [-W, e - 0.04, D], 'plank', '#d8b79c', Math.round(W), Math.round(D));
    return this.crest([[-W, T + lift * 0.7, 0], [-W * 0.55, T + 0.02, 0], [W * 0.55, T + 0.02, 0], [W, T + lift * 0.7, 0]], cap, 1);
  }
  /** Dựng với một ma trận bất kỳ (bánh xe, vật nghiêng). */
  with(m, fn) { const old = this.base; this.base = old.clone().multiply(m); fn(this); this.base = old; return this; }
  /** Hai nhóm: công trình và (nếu có) mái ngói. */
  /** Gộp đỉnh trùng, nén pháp tuyến và màu: chừng một nửa bộ nhớ so với để nguyên số thực. */
  geometry() {
    const g = new THREE.BufferGeometry(), R = this.r, n = this.p.length / 3, m = R.p.length / 3, seen = new Map(), pos = [], nor = [], uv = [], col = [], idx = new Uint32Array(n + m), q = v => Math.round(v * 2000);
    [[this, n, 0], [R, m, n]].forEach(([S, count, off], part) => { for (let i = 0; i < count; i++) {
      const a = i * 3, b = i * 2, N = [0, 1, 2].map(k => Math.round(S.n[a + k] * 127)), C = [0, 1, 2].map(k => Math.round(Math.max(0, Math.min(1, S.c[a + k])) * 65535)), key = `${part},${q(S.p[a])},${q(S.p[a + 1])},${q(S.p[a + 2])},${N},${Math.round(S.uv[b] * 8192)},${Math.round(S.uv[b + 1] * 8192)},${C}`; let k = seen.get(key);
      if (k === undefined) { seen.set(key, k = pos.length / 3); pos.push(S.p[a], S.p[a + 1], S.p[a + 2]); nor.push(...N, 0); uv.push(S.uv[b], S.uv[b + 1]); col.push(...C, 65535); } idx[off + i] = k; } });
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(nor), 4, true)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(new Uint16Array(col), 4, true)); g.setIndex(new THREE.BufferAttribute(pos.length / 3 > 65535 ? idx : Uint16Array.from(idx), 1));
    if (m) { g.addGroup(0, n, 0); g.addGroup(n, m, 1); } g.userData.roof = m > 0; return g;
  }
}

// Bộ vật liệu kiến trúc Việt Nam: một tấm tranh 2048 vẽ tay (tường, cửa hoa sắt, cửa cuốn, lam, biển hiệu) dùng chung cho mọi công trình World 2.
import * as THREE from 'three';
import { Kit } from '../world/kit.js';
import { rng, rampTexture, cloudShade, paint } from '../world/anime.js';
import { LITE, SMALL } from '../world/quality.js';

const S = 2048, Q = 256, FONT = '"Be Vietnam Pro","Segoe UI",sans-serif';
const CELLS = ['plain', 'wall', 'winGrill', 'winCurtain', 'winDark', 'winOpen', 'door', 'shutter', 'louverH', 'louverV', 'curtainA', 'curtainB', 'brickTile', 'mosaic', 'tin', 'tile', 'plank', 'aircon', 'awning', 'board', 'kerbStone', 'concrete', 'classWin', 'classDoor', 'shelf', 'goods', 'glass', 'meter', 'lamp', 'fabric', 'poster', 'terrazzo'];
/** Biển hiệu 512 x 128: [mã, nền, chữ, dòng chính, dòng phụ]. */
const SIGNS = [
  ['gate1', '#1d5fc4', '#ffffff', 'TRƯỜNG ĐẠI HỌC CÔNG NGHỆ', 'UNIVERSITY OF INFORMATION'], ['gate2', '#1d5fc4', '#ffffff', 'THÔNG TIN VÀ TRUYỀN THÔNG', 'AND COMMUNICATION TECHNOLOGY'],
  ['tnu', '#f6f3ea', '#1f3f86', 'ĐẠI HỌC THÁI NGUYÊN', ''], ['lib', '#1c418f', '#ffffff', 'THƯ VIỆN PHÚC GIANG', 'THÁI NGUYÊN'],
  ['commons', '#1c418f', '#ffffff', 'PHÚC GIANG COMMONS', ''], ['c1', '#2a62c0', '#ffffff', 'C1', ''], ['hall', '#f3ead6', '#9c3a2a', 'HỘI TRƯỜNG', ''], ['canteen', '#e9f4e4', '#2c7a4a', 'CĂNG TIN SINH VIÊN', 'Cơm, phở, trà đá'],
  ['k1', '#f5efdd', '#22634f', 'KÝ TÚC XÁ K1', ''], ['k2', '#f5efdd', '#22634f', 'KÝ TÚC XÁ K2', ''], ['bike', '#2a62c0', '#ffffff', 'NHÀ ĐỂ XE', ''], ['banner', '#c8322e', '#ffe27a', 'CHÀO MỪNG TÂN SINH VIÊN', 'Năm học mới'],
  ['pho', '#b9342c', '#fff1c4', 'PHỞ BÒ GIA TRUYỀN', 'Mở từ 5 giờ sáng'], ['trasua', '#f4c7d4', '#8a3558', 'TRÀ SỮA MÂY', 'Mang đi, ngồi lại'], ['photo', '#2f6fb8', '#ffffff', 'PHOTOCOPY - IN ẤN', 'Đóng quyển lấy ngay'], ['com', '#e8a53a', '#5a2a12', 'CƠM BÌNH DÂN CÔ HẠNH', 'Suất sinh viên'],
  ['suaxe', '#3a4452', '#ffd25a', 'SỬA XE MÁY', 'Vá xăm, thay dầu'], ['cafe', '#4a3226', '#f4dcae', 'CÀ PHÊ GÓC HỒ', ''], ['taphoa', '#2c8a5c', '#fffbe0', 'TẠP HÓA BÀ LAN', ''], ['sach', '#f0e6cc', '#274a7a', 'HIỆU SÁCH SINH VIÊN', ''],
  ['tra', '#33633c', '#f7f0cf', 'TRÀ THÁI NGUYÊN', 'Chè búp Tân Cương'], ['banhmi', '#f6d268', '#8a2c1c', 'BÁNH MÌ NÓNG', ''], ['net', '#22315e', '#7fe0ff', 'INTERNET - GAME', ''], ['hoa', '#fbeef2', '#b23a68', 'HOA TƯƠI', ''],
  ['gat', '#f2efe4', '#3a5a8a', 'GIẶT LÀ', ''], ['nhatro', '#ffffff', '#c03028', 'CÒN PHÒNG TRỌ', 'Hỏi trong nhà'], ['thuoc', '#ffffff', '#1f8a4c', 'NHÀ THUỐC', ''], ['dt', '#e84a3a', '#ffffff', 'ĐIỆN THOẠI - LAPTOP', ''],
  ['comons2', '#1c418f', '#cfe0ff', 'GIỜ MỞ CỬA 7:00 - 21:30', ''], ['tintuc', '#2a62c0', '#ffffff', 'BẢNG TIN', ''], ['benxe', '#1f6fb0', '#ffffff', 'ĐIỂM DỪNG XE BUÝT', 'Trường ICTU'], ['cau', '#f3f0e6', '#2c4a80', 'CẦU QUA SÔNG CẦU', ''],
];
const REG = {}; CELLS.forEach((n, i) => { REG[n] = [(i % 8) * Q, Math.floor(i / 8) * Q, Q, Q]; }); SIGNS.forEach(([n], i) => { REG[n] = [(i % 4) * 512, 1024 + Math.floor(i / 4) * 128, 512, 128]; });
export const at = n => (REG[n] ? '@' + REG[n].join() : n);

function cell(g, n, glow) {
  const r = rng(n.length * 131 + n.charCodeAt(0) * 7 + 3), R = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, L = (x, y, w, h, c = 'rgba(52,44,60,.8)', t = 4) => { g.strokeStyle = c; g.lineWidth = t; g.strokeRect(x, y, w, h); };
  const glass = (x, y, w, h, lit = 0.5) => { const d = g.createLinearGradient(x, y, x + w * 0.5, y + h); if (glow) { const k = lit; d.addColorStop(0, `rgba(255,222,158,${k})`); d.addColorStop(1, `rgba(255,178,96,${k * 0.8})`); R('#000', x, y, w, h); } else { d.addColorStop(0, '#3c5a80'); d.addColorStop(0.5, '#6f9cbf'); d.addColorStop(1, '#bcdcea'); } g.fillStyle = d; g.fillRect(x, y, w, h); if (!glow) { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = 'rgba(255,255,255,.2)'; for (const o of [0.1, 0.5]) { g.beginPath(); g.moveTo(x + w * (o + 0.3), y); g.lineTo(x + w * (o + 0.45), y); g.lineTo(x + w * o, y + h); g.lineTo(x + w * (o - 0.15), y + h); g.fill(); } g.restore(); } };
  const grain = (c, n0, a, w = 40, h = 4) => { g.globalAlpha = a; for (let i = 0; i < n0; i++) R(c, r() * Q, r() * Q, 4 + r() * w, 1 + r() * h); g.globalAlpha = 1; };
  if (glow) { R('#000', 0, 0, Q, Q); if (!/^(win|classWin|classDoor|curtain|glass|lamp|goods|shelf|door)/.test(n)) return; } else R('#fff', 0, 0, Q, Q); const F = (c, ...a) => R(glow ? '#000' : c, ...a);
  switch (n) {
    case 'wall': grain('#b8b0a6', 46, 0.13); grain('#ffffff', 30, 0.5); break;
    case 'winGrill': F('#dfe4dc', 0, 0, Q, Q); glass(16, 16, 224, 224, 0.95); if (!glow) { R('rgba(255,246,226,.85)', 16, 16, 62, 224); R('rgba(255,246,226,.7)', 190, 16, 50, 224); } for (const x of [16, 126]) { F('#3f7565', x, 16, 8, 224); F('#3f7565', x + 104, 16, 8, 224); } F('#3f7565', 16, 88, 224, 7); g.strokeStyle = glow ? '#120a04' : '#2c3a44'; g.lineWidth = 4; for (let x = 34; x < 240; x += 21) { g.beginPath(); g.moveTo(x, 16); g.lineTo(x, 240); g.stroke(); } for (const y of [60, 150, 214]) { g.beginPath(); g.moveTo(16, y); g.lineTo(240, y); g.stroke(); } for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(48 + i * 54, 182, 17, 0, 6.3); g.stroke(); } L(6, 6, 244, 244); break;
    case 'winCurtain': case 'winDark': { const d = n === 'winDark'; F('#eef0ee', 0, 0, Q, Q); glass(14, 14, 108, 228, d ? 0.04 : 0.9); glass(134, 14, 108, 228, d ? 0.03 : 0.55); if (!glow) { const c = d ? 'rgba(220,206,190,.55)' : 'rgba(250,236,206,.88)'; for (let i = 0; i < 5; i++) { R(c, 14 + i * 11, 14, 8, 228); R(c, 234 - i * 11, 14, 8, 228); } } else if (!d) { R('rgba(120,60,20,.35)', 14, 14, 50, 228); R('rgba(120,60,20,.35)', 192, 14, 50, 228); } L(3, 3, 250, 250); L(14, 14, 108, 228, 'rgba(70,74,88,.9)'); L(134, 14, 108, 228, 'rgba(70,74,88,.9)'); break; }
    case 'winOpen': F('#6f4b34', 0, 0, Q, Q); glass(70, 14, 116, 228, 1); for (const x of [8, 190]) for (let y = 14; y < 240; y += 15) { F('#4f8f80', x, y, 58, 12); F('#39695f', x, y + 11, 58, 3); } if (!glow) R('rgba(255,240,206,.75)', 70, 14, 30, 228); L(4, 4, 248, 248); break;
    case 'door': F('#8a5434', 0, 0, Q, Q); for (const x of [10, 132]) { F('#9d6540', x, 8, 114, 240); glass(x + 18, 26, 78, 108, 0.7); F('#7a4629', x + 18, 156, 78, 74); F('#ae7448', x + 26, 164, 62, 58); } F('#e6c05a', 116, 128, 7, 34); F('#e6c05a', 134, 128, 7, 34); L(3, 3, 250, 252); break;
    case 'shutter': for (let y = 0; y < 16; y++) { R(y % 2 ? '#cfd6dc' : '#dfe5ea', 0, y * 16, Q, 16); R('#8f9aa8', 0, y * 16 + 13, Q, 3); } grain('#8a6a50', 14, 0.25, 22, 8); R('#6c7480', 108, 224, 40, 10); break;
    case 'louverH': for (let y = 0; y < 16; y++) { R('#232a38', 0, y * 16, Q, 16); R('#6d7788', 0, y * 16, Q, 8); R('#a7b0be', 0, y * 16, Q, 3); } L(2, 2, 252, 252, '#f4f4f2', 9); break;
    case 'louverV': R('#4b5465', 0, 0, Q, Q); for (let x = 0; x < 8; x++) { R('#ffffff', x * 32, 0, 19, Q); R('#c8ced8', x * 32 + 15, 0, 5, Q); } break;
    case 'curtainA': case 'curtainB': F('#54708a', 0, 0, Q, Q); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const k = r(); if (glow) { const on = k > (n === 'curtainA' ? 0.58 : 0.76); R(on ? `rgba(${255},${205 + k * 40 | 0},${130 + r() * 90 | 0},${0.45 + r() * 0.5})` : '#020306', x * 32 + 3, y * 32 + 3, 26, 26); } else { const v = 96 + k * 60 | 0; R(`rgb(${v - 20},${v + 28},${v + 62})`, x * 32 + 2, y * 32 + 2, 28, 28); R('rgba(255,255,255,.18)', x * 32 + 2, y * 32 + 2, 28, 9); } } break;
    case 'brickTile': R('#e9c9ae', 0, 0, Q, Q); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const v = r(); R(`hsl(${14 + v * 7},${66 + v * 12}%,${43 + v * 13}%)`, x * 32 + 1.5, y * 32 + 1.5, 29, 29); R('rgba(255,255,255,.16)', x * 32 + 3, y * 32 + 3, 25, 6); } break;
    case 'mosaic': for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const v = 218 + r() * 34 | 0; R(`rgb(${v},${v - 4},${v - 14})`, x * 16 + 1, y * 16 + 1, 14, 14); } break;
    case 'tin': for (let x = 0; x < 16; x++) { const d = g.createLinearGradient(x * 16, 0, x * 16 + 16, 0); d.addColorStop(0, '#9aa4ae'); d.addColorStop(0.5, '#f4f7f8'); d.addColorStop(1, '#a4adb6'); g.fillStyle = d; g.fillRect(x * 16, 0, 16, Q); } grain('#8a4c2a', 34, 0.3, 8, 40); break;
    case 'tile': R('#8b8a8a', 0, 0, Q, Q); for (let y = 0; y < 8; y++) for (let x = -1; x < 8; x++) { const v = 196 + r() * 50 | 0, X = x * 32 + (y % 2) * 16; R('rgba(40,32,44,.55)', X, y * 32, 32, 34); g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.moveTo(X + 1, y * 32 - 4); g.lineTo(X + 31, y * 32 - 4); g.lineTo(X + 31, y * 32 + 20); g.quadraticCurveTo(X + 16, y * 32 + 33, X + 1, y * 32 + 20); g.fill(); R('rgba(255,255,255,.3)', X + 4, y * 32, 5, 18); } break;
    case 'plank': for (let i = 0; i < 8; i++) { R(`hsl(${26 + r() * 6},36%,${52 + r() * 12}%)`, i * 32, 0, 32, Q); R('rgba(48,28,24,.7)', i * 32, 0, 3, Q); g.globalAlpha = 0.22; for (let q = 0; q < 6; q++) R('#40281c', i * 32 + r() * 30, r() * Q, 2, 30 + r() * 90); g.globalAlpha = 1; } break;
    case 'aircon': R('#e9ebea', 0, 0, Q, Q); g.fillStyle = '#4a515a'; g.beginPath(); g.arc(98, 128, 84, 0, 6.3); g.fill(); g.strokeStyle = '#c9cdd0'; g.lineWidth = 5; for (let i = 1; i < 6; i++) { g.beginPath(); g.arc(98, 128, i * 15, 0, 6.3); g.stroke(); } for (let i = 0; i < 9; i++) R('#a8aeb2', 196, 40 + i * 20, 46, 8); L(4, 4, 248, 248, '#8a9096'); break;
    case 'awning': for (let i = 0; i < 8; i++) R(i % 2 ? '#fff8ea' : '#bdbdbd', i * 32, 0, 32, Q); break;
    case 'board': R('#d9c9a4', 0, 0, Q, Q); { const c = ['#fff', '#fdf3d0', '#e3effb', '#fbe0e2', '#e6f4e0']; for (let i = 0; i < 15; i++) { const x = 8 + (i % 5) * 49 + r() * 5, y = 10 + Math.floor(i / 5) * 80 + r() * 8, h = 58 + r() * 14; R('rgba(60,40,20,.3)', x + 3, y + 3, 40, h); R(c[i % 5], x, y, 40, h); for (let q = 0; q < 6; q++) R(q ? '#9aa0ac' : '#c23a3a', x + 4, y + 7 + q * 8, 18 + r() * 14, q ? 2.5 : 5); } } break;
    case 'kerbStone': R('#8f8a84', 0, 0, Q, Q); for (let i = 0; i < 46; i++) { const x = r() * Q, y = r() * Q, w = 26 + r() * 26, v = 128 + r() * 78 | 0; for (const ox of [-Q, 0, Q]) for (const oy of [-Q, 0, Q]) { g.fillStyle = `rgb(${v},${v - 5},${v - 14})`; g.beginPath(); for (let k = 0; k < 7; k++) { const a = k / 7 * 6.28, q = w * (0.62 + 0.24 * Math.sin(k * 2.4 + i)); g[k ? 'lineTo' : 'moveTo'](x + ox + Math.cos(a) * q, y + oy + Math.sin(a) * q * 0.8); } g.closePath(); g.fill(); g.strokeStyle = 'rgba(58,54,54,.7)'; g.lineWidth = 3; g.stroke(); } } break;
    case 'concrete': R('#dcdad4', 0, 0, Q, Q); grain('#8f8c86', 60, 0.2, 30, 6); grain('#ffffff', 40, 0.3); break;
    case 'classWin': F('#e9e6dc', 0, 0, Q, Q); for (let i = 0; i < 4; i++) { glass(8 + i * 61, 52, 54, 192, i % 3 ? 0.95 : 0.8); glass(8 + i * 61, 8, 54, 36, 0.85); L(8 + i * 61, 52, 54, 192, '#35618f', 6); L(8 + i * 61, 8, 54, 36, '#35618f', 5); } break;
    case 'classDoor': F('#e9e6dc', 0, 0, Q, Q); for (const x of [8, 130]) { F('#2f5f96', x, 6, 118, 250); glass(x + 16, 22, 86, 120, 0.9); F('#3c70aa', x + 16, 158, 86, 82); } F('#e8e8e8', 112, 136, 8, 26); F('#e8e8e8', 136, 136, 8, 26); break;
    case 'shelf': case 'goods': { const b = n === 'shelf', c = b ? ['#8c3a34', '#2f5a8a', '#3f7a52', '#c89a3a', '#6a4a7a', '#d8cfc0', '#274058'] : ['#e2574c', '#3f86b8', '#f0a63a', '#5fa463', '#f4ead0', '#b06a9a']; R(glow ? '#3a2410' : b ? '#7a5434' : '#a8865e', 0, 0, Q, Q); for (let y = 0; y < 5; y++) { let x = 6; R(glow ? '#4a2e14' : '#3a2a22', 4, y * 51 + 4, 248, 42); while (x < 244) { const w = b ? 6 + r() * 9 : 12 + r() * 12, h = b ? 28 + r() * 13 : 18 + r() * 20; g.globalAlpha = glow ? 0.55 : 1; R(c[Math.floor(r() * c.length)], x, y * 51 + 46 - h, w - 1, h); g.globalAlpha = 1; x += w + (b ? 0 : 2); } } break; }
    case 'glass': glass(0, 0, Q, Q, 0.8); L(0, 0, Q, Q, glow ? '#000' : '#dfe6ec', 10); break;
    case 'meter': R('#b9bdb8', 0, 0, Q, Q); R('#e8ece8', 40, 30, 176, 120); R('#22282a', 66, 56, 124, 34); R('#6a706c', 40, 176, 176, 50); break;
    case 'lamp': R(glow ? '#ffe9bd' : '#fffaf0', 0, 0, Q, Q); break;
    case 'fabric': for (let i = 0; i < 16; i++) R(i % 2 ? '#f4f4f4' : '#d8d8d8', i * 16, 0, 16, Q); break;
    case 'poster': R('#f6f1e2', 0, 0, Q, Q); g.fillStyle = '#2a62c0'; g.font = `600 44px ${FONT}`; g.textAlign = 'center'; for (const [i, t] of ['CLB', 'GUITAR', 'tuyển', 'thành viên'].entries()) { g.fillStyle = i % 2 ? '#c8322e' : '#2a62c0'; g.fillText(t, 128, 60 + i * 52); } break;
    case 'terrazzo': R('#d8d2c8', 0, 0, Q, Q); for (let i = 0; i < 300; i++) R(['#b8a894', '#9c8a7c', '#f4f0e8', '#8a9a98'][i % 4], r() * Q, r() * Q, 2 + r() * 5, 2 + r() * 4); R('#a89c8c', 0, 0, Q, 3); R('#a89c8c', 0, 0, 3, Q); break;
  }
}
function sign(g, [n, bg, fg, a, b], glow) {
  g.fillStyle = bg; g.fillRect(0, 0, 512, 128); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; const fit = (t, px, y, w = 600) => { do { g.font = `${w} ${px}px ${FONT}`; px -= 2; } while (g.measureText(t).width > 484 && px > 12); g.fillText(t, 256, y); };
  if (b) { fit(a, n.startsWith('gate') ? 40 : 54, 50); g.globalAlpha = 0.9; if (n.startsWith('gate')) g.fillStyle = '#ffd84a'; fit(b, 26, 98, 400); g.globalAlpha = 1; } else fit(a, n === 'c1' ? 110 : 66, 68); if (glow) { g.globalCompositeOperation = 'multiply'; g.fillStyle = '#b8b0a4'; g.fillRect(0, 0, 512, 128); g.globalCompositeOperation = 'source-over'; }
}
const sheet = glow => { const w = LITE ? 1024 : SMALL ? 1536 : 2048, t = paint(w, w, g => { g.scale(w / S, w / S); const put = (n, f) => { const [x, y, a, b] = REG[n]; g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, a, b); g.clip(); f(); g.restore(); }; for (const n of CELLS) put(n, () => cell(g, n, glow)); for (const s of SIGNS) (glow && /^(tnu|k1|k2|c1|hall)$/.test(s[0])) || put(s[0], () => sign(g, s, glow)); }); t.anisotropy = 8; return t; };

/** Vết ố chạy dọc tường, chân tường ẩm, mảng loang lớn: tính theo tọa độ thật nên không nhà nào giống nhà nào. */
export const NIGHT = { value: 0 };
const AGE = `{ vec3 wn = normalize((vec4(normalize(vNormal), 0.) * viewMatrix).xyz); vec2 q = abs(wn.y) > .6 ? vPw.xz : vec2(vPw.x * .97 + vPw.z * 1.03, vPw.y); float side = 1. - smoothstep(.3, .7, abs(wn.y));
  float run = an(vec2(q.x * 2.3, q.y * .22)) * .6 + an(vec2(q.x * 7., q.y * .5)) * .4, blot = an(q * .45) * .6 + an(q * 1.7) * .4; float a = side * smoothstep(.56, .86, run) * .2 + smoothstep(.55, .85, blot) * .1; a += side * smoothstep(1.1, 0., vPw.y - vBase) * (.16 + .2 * an(q * 3.));
  diffuseColor.rgb *= mix(vec3(1.), vec3(.60, .58, .56), a); diffuseColor.rgb *= 1. + (an(q * 9.) - .5) * .045; }`;
export const NOISE = 'float ah(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); } float an(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(ah(i), ah(i + vec2(1, 0)), f.x), mix(ah(i + vec2(0, 1)), ah(i + 1.), f.x), f.y); }\n';
let mat;
export function wallMaterial() {
  if (mat) return mat; mat = new THREE.MeshToonMaterial({ map: sheet(false), emissiveMap: sheet(true), emissive: '#ffffff', emissiveIntensity: 0, gradientMap: rampTexture, vertexColors: true, side: THREE.DoubleSide });
  mat.onBeforeCompile = s => { cloudShade(s); s.vertexShader = 'varying vec3 vPw; varying float vBase;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 pw = vec4(transformed, 1.); vBase = 0.;
      #ifdef USE_INSTANCING
        pw = instanceMatrix * pw; vBase = instanceMatrix[3].y;
      #endif
      vPw = (modelMatrix * pw).xyz;`); s.fragmentShader = 'varying vec3 vPw; varying float vBase;\n' + NOISE + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + AGE); };
  mat.customProgramCacheKey = () => 'vn-wall'; return mat;
}
/** Kit dùng tên ô của tấm tranh Việt Nam. */
export class VN extends Kit {
  tri(a, b, c, n, ...o) { return super.tri(a, b, c, at(n), ...o); }
  surf(f, u, v, o = {}) { return super.surf(f, u, v, { ...o, name: at(o.name ?? 'plain') }); }
  tube(p, r, c = '#ffffff', s = 6, n = 'plain') { return super.tube(p, r, c, s, at(n)); }
  /** Tấm phẳng hướng ra +Z. */
  face(x, y, z, w, h, n, c = '#ffffff') { this.quad([x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z], n, c); return this; }
  /** Cửa sổ có khung, bệ, ô văng che mưa; lún vào tường nhờ viền nổi. */
  win(x, y, z, w, h, n = 'winCurtain', o = {}) { this.face(x, y, z + 0.03, w, h, n); const c = o.frame ?? '#f3efe4'; this.box(w + 0.2, 0.08, 0.2, x, y - 0.08, z + 0.1, 'concrete', c); this.box(0.08, h, 0.12, x - w / 2 - 0.04, y, z + 0.06, 'plain', c); this.box(0.08, h, 0.12, x + w / 2 + 0.04, y, z + 0.06, 'plain', c); this.box(w + 0.5, 0.09, o.hood ?? 0.45, x, y + h + 0.05, z + (o.hood ?? 0.45) / 2, 'concrete', o.hoodC ?? c); return this; }
  /** Lan can sắt: tay vịn và song đứng, chạy từ a tới b. */
  rail(a, b, h = 0.95, c = '#4a5560', gap = 0.16, t = 0.022) { const L = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(2, Math.round(L / gap)), P = (k, y) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + y, a[2] + (b[2] - a[2]) * k]; this.beam(P(0, h), P(1, h), 0.055, c); this.beam(P(0, 0.1), P(1, 0.1), 0.035, c); for (let i = 0; i <= n; i++) { const p = P(i / n, 0.1); this.beam(p, [p[0], p[1] + h - 0.1, p[2]], i % 9 ? t : 0.045, c); } return this; }
  /** Mái ngói bốn dốc hoặc hai dốc đơn giản kiểu Việt, có gờ nóc và diềm. */
  mai(w, d, y, rise, over, color, { hip = true, x = 0, z = 0 } = {}) {
    const W = w / 2 + over, D = d / 2 + over, k = hip ? Math.max(0.2, W - D) : W, T = y + rise, P = (a, b, c) => [x + a, b, z + c], A = P(-W, y, D), B = P(W, y, D), C = P(W, y, -D), E = P(-W, y, -D), r = P(-k, T, 0), s = P(k, T, 0), n = Math.max(1, Math.round(W)), m = Math.max(1, Math.round(Math.hypot(D, rise) / 2));
    this.quad(A, B, s, r, 'tile', color, n, m); this.quad(C, E, r, s, 'tile', color, n, m); if (hip) { const q = Math.max(1, Math.round(D)); for (const [a, b, e] of [[B, C, s], [E, A, r]]) for (let i = 0; i < m; i++) { const u = i / m, v = (i + 1) / m, f = (p, t) => p.map((c, j) => c + (e[j] - c) * t); this.quad(f(a, u), f(b, u), f(b, v), f(a, v), 'tile', color, q, 1); } for (const [a, e] of [[A, r], [B, s], [C, s], [E, r]]) this.beam([a[0], a[1] + 0.06, a[2]], [e[0], e[1] + 0.06, e[2]], 0.2, color, 'concrete'); } else for (const q of [-1, 1]) this.tri([x + q * w / 2, y, z + d / 2], [x + q * w / 2, y, z - d / 2], [x + q * w / 2, T - 0.1, z], 'wall', '#f3ead2', [0, 0], [1, 0], [0.5, 1]);
    this.beam([r[0], T + 0.08, z], [s[0], T + 0.08, z], 0.26, color, 'concrete'); this.box(2 * W, 0.16, 2 * D, x, y - 0.16, z, 'concrete', '#efe7d6'); return this;
  }
}
/** Dựng lưới, chia nhóm vẽ; đổ và nhận bóng. */
export function build(fn, name) { const k = new VN(); fn(k); const g = k.geometry(); g.clearGroups(); const m = new THREE.Mesh(g, wallMaterial()); m.name = name; m.castShadow = m.receiveShadow = true; return m; }
export const setNight = k => { NIGHT.value = k; if (mat) mat.emissiveIntensity = k * 1.15; };

// Nhân vật chính theo ảnh mẫu đã duyệt (docs/NHAN_VAT_CHINH.md).
import * as THREE from 'three';
import { loadAnime } from '../character/AnimeLoader.js';
import { AnimationManager } from '../character/AnimationManager.js';
import { FaceManager } from '../character/FaceManager.js';
import { addMoves } from '../world/moves.js';
import { addHeroineMoves, makeCamera } from './moves.js';
import { Skirt } from './skirt.js';
import { strands, fringe, GIO } from './strands.js';
import { gocMay } from './mau.js';
/** Gió ngoài trời, dùng chung cho mọi nhân vật: hướng trong thế giới và sức gió 0..1. Trong nhà thì k = 0. */
export const AIR = { x: 0.35, z: -0.94, k: 0 };
/** Gió tại một thời điểm: thổi từng cơn, lúc mạnh lúc lơi. */
export const gale = t => AIR.k * (0.5 + 0.28 * Math.sin(t * 0.8) + 0.22 * Math.sin(t * 1.9 + 1) + 0.12 * Math.sin(t * 4.3));
/** Màu khóa theo ảnh mẫu. */
const LOOK = { hair: '#ffffff', hairShade: '#c4b8d0', bow: '#b32f44', skirt: '#23284c', shirt: '#f3e8ee' };
/** Nét mặt riêng của nhân vật: [biến hình], nghiêng đầu. */
/** Lòng miệng nhìn ngang: tấm mỏng ở chính giữa mặt, căng giữa hai môi theo đúng biến hình của mặt, để miệng há không nhìn xuyên ra nền. */
function longMieng(o) {
  const g = o.geometry, P = g.attributes.position, I = g.index, E = new Map(), vung = i => Math.abs(P.getX(i)) < 0.03 && P.getY(i) > 1.43 && P.getY(i) < 1.453 && P.getZ(i) > 0.05;
  for (let t = 0; t < I.count; t += 3) for (let k = 0; k < 3; k++) { const u = I.getX(t + k), v = I.getX(t + (k + 1) % 3); if (vung(u) && vung(v)) { const K = Math.min(u, v) + '_' + Math.max(u, v); E.set(K, E.has(K) ? null : [u, v]); } }
  const canh = [...E.values()].filter(e => e && P.getX(e[0]) > -1e-4 && P.getX(e[1]) > -1e-4); if (!canh.length) return null;
  let goc = canh[0][0]; for (const i of canh.flat()) if (P.getX(i) > P.getX(goc)) goc = i; const A = g.morphAttributes.position[o.morphTargetDictionary.MTH_A], giua = []; for (let i = 0; i < P.count; i++) if (vung(i) && Math.abs(P.getX(i)) < 0.0015) giua.push([P.getY(i) + A.getY(i), P.getZ(i) + A.getZ(i), i]); giua.sort((p, q) => q[0] - p[0]);
  let khe = 1; for (let n = 2; n < giua.length; n++) if (giua[n - 1][0] - giua[n][0] > giua[khe - 1][0] - giua[khe][0]) khe = n; const truoc = L => L.reduce((p, q) => q[1] > p[1] ? q : p)[2], tren = truoc(giua.slice(0, khe).filter(q => q[0] < giua[khe - 1][0] + 0.005)), duoi = truoc(giua.slice(khe).filter(q => q[0] > giua[khe][0] - 0.005)); // hai điểm nhô nhất của môi trên và môi dưới
  const src = [...canh.flatMap(e => [...e, goc]), tren, duoi, goc], h = new THREE.BufferGeometry(), lay = (A, x0) => new THREE.Float32BufferAttribute(src.flatMap(i => [x0 ? 0 : A.getX(i), A.getY(i), A.getZ(i)]), 3);
  h.setAttribute('position', lay(P, true)); for (let n = src.length - 3; n < src.length - 1; n++) h.attributes.position.setZ(n, P.getZ(src[n]) - 0.002); h.setAttribute('normal', new THREE.Float32BufferAttribute(src.flatMap(() => [0, 0, 1]), 3)); h.morphTargetsRelative = true; h.morphAttributes.position = g.morphAttributes.position.map(A => lay(A, true));
  for (const k of ['skinIndex', 'skinWeight']) { const A = g.attributes[k], B = new A.array.constructor(src.length * 4); src.forEach((i, n) => { for (let c = 0; c < 4; c++) B[n * 4 + c] = A.array[i * 4 + c]; }); h.setAttribute(k, new THREE.BufferAttribute(B, 4, A.normalized)); }
  const m = new THREE.MeshLambertMaterial({ name: 'long-mieng', color: '#cf5f68', side: THREE.DoubleSide, toneMapped: false }); m.onBeforeCompile = q => { q.fragmentShader = q.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
  { float l = dot(reflectedLight.directDiffuse + reflectedLight.indirectDiffuse, vec3(.3, .59, .11)) / max(.02, dot(diffuseColor.rgb, vec3(.3, .59, .11))); reflectedLight.directDiffuse = diffuseColor.rgb * (.3 + .7 * smoothstep(.02, .6, l)); reflectedLight.indirectDiffuse = vec3(0.); }`); }; m.customProgramCacheKey = () => 'long-mieng'; // chỉ lấy độ sáng của đèn, như nét mặt
  const e = new THREE.SkinnedMesh(h, m); e.name = 'lòng miệng'; e.frustumCulled = false; e.visible = false; e.bind(o.skeleton, o.bindMatrix); e.morphTargetDictionary = o.morphTargetDictionary; e.morphTargetInfluences = o.morphTargetInfluences; o.parent.add(e); return e;
}
export const FACES = { smile: { MTH_Fun: 0.06 }, joy: { MTH_A: 0.55, MTH_Joy: 0.6, BRW_Joy: 0.4 }, wink: { EYE_Joy: 1, MTH_Fun: 0.75, MTH_Up: 0.2, BRW_Joy: 0.5 }, surprise: { MTH_O: 0.9, EYE_Surprised: 0.35, BRW_Surprised: 0.7 }, sad: { BRW_Sorrow: 0.9, MTH_Down: 0.5, EYE_Sorrow: 0.35 }, angry: { BRW_Angry: 0.95, MTH_Down: 0.55 }, shy: { BRW_Sorrow: 0.6, MTH_Down: 0.2, MTH_U: 0.15 } };
const NE = `uniform vec4 uTayA[4], uTayB[4]; uniform vec3 uCo; uniform mat4 uNguoi, uNguoiI;
// tóc xòe rộng như tranh và phủ ra SAU cánh tay; chỉ khi tay vung hẳn ra sau lưng mới nép vào phía trong tay
vec3 ne(vec3 p) { vec3 w = (uNguoiI * modelMatrix * vec4(p, 1.)).xyz, w0 = w;
    // tóc lưng không quét ngang cổ: đầu ngoái hay gió tạt thì tóc vẫn ở sau gáy và sau vai (hai lọn trước tai để yên)
    if (position.z < .004) { float x = abs(w.x - uCo.x), z = uCo.z + mix(-.05, .015, smoothstep(.055, .11, x)), h = w.y - uCo.y, q = (1. - smoothstep(.05, .10, h)) * smoothstep(-.34, -.22, h) * (1. - smoothstep(.20, .26, x)), t = w.z - z; w.z -= q * (t > .02 ? t : t > -.02 ? (t + .02) * (t + .02) / .08 : 0.); }
    for (int i = 0; i < 4; i++) { float s = i == 0 || i == 2 ? 1. : -1.; if (w.x * s < .02) continue; vec3 a = uTayA[i].xyz, d = uTayB[i].xyz - a; float u = clamp(dot(w.yz - a.yz, d.yz) / max(dot(d.yz, d.yz), 1e-6), 0., 1.), R = mix(uTayA[i].w, uTayB[i].w, u); vec3 c = a + d * u; vec2 v = w.yz - c.yz;
    float x = w.x * s, trong = c.x * s - R, can = w.z - (c.z - R - .006), y = 1. - smoothstep(R * .6, R * 2.2, abs(v.x)), sau = 1. - smoothstep(.07, .15, can);
    if (can > -.03) w.z -= (can > .03 ? can : (can + .03) * (can + .03) / .12) * y * sau * smoothstep(trong - .05, trong + .01, x);
    if (v.x < 0.) v.x *= .4; float k = (1. - smoothstep(R, R * 2.4, length(v))) * (1. - sau), m = max(.03, trong), e = .045; if (x > m - e) w.x = s * mix(x, m - e * exp(-(x - m + e) / e), k); } return w == w0 ? p : (inverse(modelMatrix) * uNguoi * vec4(w, 1.)).xyz; }
`;
const q3 = new THREE.Vector3(), HM = new THREE.Matrix4(), TAY = [0.04, 0.034, 0.03, 0.03, 0.022, 0.022, 0.038], PHONE = /iP(hone|ad|od)|Android/.test(navigator.userAgent), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), ax = new THREE.Vector3(), p3 = new THREE.Vector3();
/** Phần dùng chung của phòng xem và thế giới: màu khóa, váy mô phỏng, tóc theo gió, dáng nghiêng. */
const INK = new THREE.Color('#2a1519');
export class HeroineBody {
  constructor(a) {
    this.cloth = new Skirt(a.sets.skirt, a.bones); this.asset = a; this.root = a.root; this.bones = a.bones; this.morphs = a.morphs; this.phys = a.phys; this.time = 0;
    for (const s of ['hair_bob', 'clip_bob', 'hair_twin', 'clip_twin']) for (const o of a.sets[s] ?? []) o.visible = false;
    a.tint.vest.value = 0; a.tint.hair.value.set(LOOK.hair); a.tint.hairShade?.value.set(LOOK.hairShade); a.tint.bow.value.set(LOOK.bow); a.outfit.cSkirt.value.set(LOOK.skirt); a.outfit.cShirt.value.set(LOOK.shirt);
    for (const o of Object.values(a.sets).flat()) if (o.userData.line && /hair|gear/.test(o.material.name)) o.material.outlineWidthFactor = o.material.name === 'gear' ? 0.0008 : 0.0007; else if (o.userData.line && o.material.name === 'face') { o.material.outlineWidthFactor = 0.0009; o.material.outlineColorFactor.set('#2a1519'); } else if (/^hair/.test(o.material.name)) { o.material.parametricRimColorFactor.set('#8a5f86'); o.material.emissive.set('#8c7f90'); o.material.emissiveIntensity = 0.7; } a.tint.shoe.value.set('#ffffff').multiply(new THREE.Color().setRGB(1.55, 0.98, 1.1)); a.tint.line.value.set('#9aa6e0');
    for (const o of Object.values(a.sets).flat()) if (!o.userData.line) { const m = o.material; if (/^(lash|brow)$/.test(m.name)) { m.color.set('#ffffff'); m.shadeColorFactor.set('#ffffff'); m.polygonOffset = true; m.polygonOffsetFactor = m.polygonOffsetUnits = -4; } if (m.name === 'face') { m.shadingShiftFactor = 1; m.giEqualizationFactor = 1; } if (/^bang/.test(m.name)) { (this.side ??= {})[m.name] = o; m.transparent = true; m.depthWrite = true; m.alphaTest = 0.04; m.uniforms.alphaTest.value = 0.04; o.renderOrder = m.name === 'bang' ? 5 : 6; m.shadeColorFactor.set('#cfc6d4'); m.shadingShiftFactor = 0.4; m.needsUpdate = true; } if (m.name === 'body') { o.receiveShadow = false; m.color.set('#fff2dc'); m.shadingShiftFactor = 0.25; } if (m.name === 'tops') o.receiveShadow = false; /* bóng đổ lên áo trắng thành mảng xám loang lổ */ if (/^hair/.test(m.name)) { m.parametricRimColorFactor.set('#40303f'); m.parametricRimFresnelPowerFactor = 4; } }
    for (const o of Object.values(a.sets).flat()) if (/^(hair|bang)/.test(o.material.name)) { o.material.toneMapped = false; o.material.needsUpdate = true; } // bước chỉnh màu toàn cảnh dìm màu tối xuống gần đen, nên tóc đi thẳng ra màu của ảnh mẫu
    const long = a.sets.hair_long?.find(o => !o.userData.line); this.locks = long ? strands(long, a.root, PHONE ? 560 : 900, this.side?.bang) : null; if (this.locks) for (const o of a.sets.hair_long) o.geometry = this.locks.userData.lining; this.bangs = this.side?.bang ? fringe(this.side.bang, PHONE ? 300 : 460) : null;
    for (const o of Object.values(a.sets).flat()) if (o.userData.line && o.material.name === 'face') { // bỏ nét viền ở chỗ má giáp tai, nơi mặt gấp vào trong
      const g = o.geometry = o.geometry.clone(), P = g.attributes.position, T = g.attributes.uv, I = g.index, keep = [], mui = [], moi = []; for (let t = 0; t < I.count; t += 3) { const q = [0, 1, 2].map(k => I.getX(t + k)), mean = f => q.reduce((s, i) => s + f(i), 0) / 3, x = mean(i => Math.abs(P.getX(i))), y = mean(i => P.getY(i)), ear = Math.abs(mean(i => T.getX(i)) - 0.5) > 0.25 && Math.abs(mean(i => T.getY(i)) - 0.5) > 0.25; if (T.getX(q[0]) === T.getX(q[1]) && T.getX(q[1]) === T.getX(q[2])) continue; if (ear || !(x > 0.040 && y > 1.4575 && mean(i => P.getZ(i)) < 0.022) && !(x > 0.005 && x < 0.032 && y > 1.431 && y < 1.460) && !(x >= 0.032 && x < 0.038 && y > 1.434 && y < 1.448)) (x < 0.014 && y > 1.462 && y < 1.492 ? mui : x < 0.014 && y > 1.4435 && y <= 1.462 ? moi : keep).push(...q); } g.setIndex(keep);
      const tach = (ix, name) => { const h = g.clone(); h.setIndex(ix); const e = new THREE.SkinnedMesh(h, o.material.clone()); e.name = name; e.userData.line = true; e.frustumCulled = false; e.bind(o.skeleton, o.bindMatrix); e.morphTargetDictionary = o.morphTargetDictionary; e.morphTargetInfluences = o.morphTargetInfluences; o.parent.add(e); return e.material; };
      this.noseInk = tach(mui, 'nét mũi'); this.lipInk = tach(moi, 'nét nhân trung'); } // nét mũi tách riêng: góc chéo nhẹ thì mảnh và nâu nhạt như tranh; nét nhân trung chỉ cần khi nhìn ngang
    const da = Object.values(a.sets).flat().find(o => !o.userData.line && o.material.name === 'face'); if (da) this.longMieng = longMieng(da);
    a.root.traverse(o => { if (o.userData.line && o.material?.name === 'face') { const m = o.material, was = m.onBeforeCompile, key = m.customProgramCacheKey(); m.onBeforeCompile = (h, r) => { was?.call(m, h, r); h.uniforms.uAz = gocMay; h.vertexShader = 'uniform float uAz;\n' + h.vertexShader.replace(/}\s*$/, 'gl_Position.z -= projectionMatrix[3][2] * .02 * smoothstep(3., 12., abs(uAz)) / gl_Position.w;\n}'); }; m.customProgramCacheKey = () => key + '-lui'; } }); // nhìn chéo: nét viền lùi 20 mm sau da, chỉ còn ở mép ngoài, không đâm qua má
    for (const o of Object.values(a.sets).flat()) if (o.userData.line && o.material.name === 'body') o.material.outlineColorFactor.set('#2a1519');
    for (const o of Object.values(a.sets).flat()) if (o.material.name === 'brow') { o.renderOrder = 9; const was = o.material.onBeforeCompile; o.material.onBeforeCompile = (h, r) => { was?.call(o.material, h, r); h.vertexShader = h.vertexShader.replace(/}\s*$/, 'gl_Position.z -= .00035 * gl_Position.w * projectionMatrix[2][2] * projectionMatrix[2][2];\n}'); }; } // mày hiện mờ qua mái như tranh anime
    this.go = this.gust = 0; this.breeze = false; this.strands = [...a.phys.sets.long.joints].filter(j => /^HairM/.test(j.bone.name)).map(j => ({ set: j.settings, ph: +j.bone.name.split('_')[1] * 1.7, k: +j.bone.name.split('_')[2] / 4, lag: +j.bone.name.split('_')[2] * 0.6 }));
    // tính quán tính tóc theo người, không theo quãng đường đi: máy chậm hay nhanh tóc vẫn bay như nhau, không bị kéo thẳng thành tấm
    for (const j of a.phys.sets.long.joints) if (/^HairM/.test(j.bone.name)) j.center = a.root; a.root.updateMatrixWorld(true); a.phys.sets.long.setInitState(); this.style();
  }
  /** Kiểu tóc: mặc định là tóc lọn, 'soi' là tóc từng sợi. Hai kiểu dùng chung khung xương và gió nên bay như nhau. */
  style(k) {
    if (!this.locks) return; const on = k !== 'soi', B = this.side?.bang; if (on) this.toon ??= this.locks.userData.anime(); else this.pin ??= this.locks.userData.pin(); if (this.pin) this.pin.visible = !on; this.locks.visible = !on; if (this.bangs) this.bangs.visible = !on; if (this.toon) this.toon.visible = on; this._part();
    for (const o of this.asset.sets.hair_long) o.visible = !on; if (B) B.visible = this.fringe = !on;
  }
  /** Tính tóc theo bước nhỏ đều nhau để máy chậm cũng mượt như máy nhanh. */
  _blow(dt, n) { const k = Math.min(4, Math.max(1, Math.ceil(dt * 40))), end = this.time; for (let i = 1; i <= k; i++) { this.time = end - dt + dt * i / k; this._wind(dt / k, n); this.phys.update(dt / k); } this.time = GIO.value = end; }
  /** Gió: trời lặng chỉ lay nhẹ; đi, chạy thì tóc bay về sau; bật gió biển thì thổi ngang theo từng cơn. */
  _wind(dt, n) {
    const go = n === 'SitBike' ? 0.8 : n === 'Walk' ? 0.3 : n === 'Run' ? 1 : n === 'Leap' ? 0.6 : 0; this.go += (go - this.go) * (1 - Math.exp(-dt * 3)); this.gust += ((this.breeze ? 1 : 0) - this.gust) * (1 - Math.exp(-dt * 2));
    const t = this.time, yaw = this.root.rotation.y, s = Math.sin(yaw), c = Math.cos(yaw), g = this.gust * (0.75 + 0.3 * Math.sin(t * 0.9) + 0.2 * Math.sin(t * 2.3)), m = this.go;
    // xoay người thì tóc văng trễ về phía ngược lại
    const d = Math.atan2(Math.sin(yaw - (this.yaw0 ?? yaw)), Math.cos(yaw - (this.yaw0 ?? yaw))); this.yaw0 = yaw; this.spin = (this.spin ?? 0) + (Math.max(-0.6, Math.min(0.6, dt > 0 ? -d / dt * 0.12 : 0)) - (this.spin ?? 0)) * (1 - Math.exp(-dt * 8));
    // gió trời: quy về hướng của người, phần thổi ra trước mặt thì bớt để tóc không phủ mặt
    const b = gale(t), side = (0.012 * Math.sin(t * 1.1) + g * 0.85 + (AIR.x * c - AIR.z * s) * b * 0.6) * (1 - 0.55 * m) + this.spin, back = 0.012 * Math.sin(t * 0.7) + m * (0.9 + 0.1 * Math.sin(t * 1.7)) + g * 0.5 + Math.max(-0.12, -(AIR.x * s + AIR.z * c) * b) * 0.55;
    // gốc tóc gần như đứng yên, càng về đuôi càng bay; sóng chạy dọc từ gốc xuống đuôi, mỗi lọn một nhịp; trọng lực kéo đuôi võng xuống
    for (const { set, ph, k, lag } of this.strands) { const e = 0.35 + 0.65 * k, w = 0.85 + 0.3 * Math.sin(t * 3.1 + ph - lag) + b * 0.45 * Math.sin(t * 2.3 - ph * 1.7), v = m * (0.35 + k), lift = v * (0.34 * Math.sin(t * 8.5 + ph * 0.45 - lag * 1.5) + 0.12 * Math.sin(t * 13 + ph * 1.3 - lag * 2)), sway = v * 0.2 * Math.sin(t * 5.2 + ph * 1.6 - lag * 1.3), S = side * (m > 0.1 ? e : 1) * w + sway, B = back * (e + (1 - e) * (1 - Math.min(1, m * 3))) * w;
      ax.set(S * c - B * s, -0.015 - m * 0.34 + lift + (g + b) * 0.12 * Math.sin(t * 4 + ph - lag), -S * s - B * c); const L = ax.length() || 1e-6; set.gravityDir.copy(ax).divideScalar(L); set.gravityPower = L; }
  }
  /** Tóc né tay: chỗ cánh tay vung ngang mái tóc thì tóc dồn vào giữa lưng, nằm gọn phía trong tay. */
  _part() {
    const U = this.armU ??= { uTayA: { value: Array.from({ length: 4 }, () => new THREE.Vector4(0, -99, 0, 0)) }, uTayB: { value: Array.from({ length: 4 }, () => new THREE.Vector4(0, -98, 0, 0)) }, uCo: { value: new THREE.Vector3(0, 99, 0) }, uNguoi: { value: new THREE.Matrix4() }, uNguoiI: { value: new THREE.Matrix4() } };
    for (const r of [this.toon, this.locks, this.pin]) r?.traverse(o => { const m = o.material; if (!/^strand/.test(m?.name ?? '') || m.userData.ne) return; m.userData.ne = true; const was = m.onBeforeCompile, key = m.customProgramCacheKey(); m.onBeforeCompile = (h, g) => { was?.call(m, h, g); Object.assign(h.uniforms, U); h.vertexShader = NE + h.vertexShader.replace('#include <skinning_vertex>', '#include <skinning_vertex>\ntransformed = ne(transformed);'); }; m.customProgramCacheKey = () => key + '-ne-tay-3'; m.needsUpdate = true; });
  }
  _sides() {
    const U = this.armU, B = this.bones; if (!U) return; const A = U.uTayA.value, E = U.uTayB.value, M = U.uNguoi.value.copy(this.root.matrixWorld), I = U.uNguoiI.value.copy(M).invert(), at = (v, n) => v.setFromMatrixPosition(B[n].matrixWorld).applyMatrix4(I);
    at(U.uCo.value, 'Neck'); ['L', 'R'].forEach((s, i) => { const a = at(ax, `${s}_UpperArm`), e = at(q3, `${s}_Forearm`), h = at(p3, `${s}_Hand`); a.lerp(e, 0.22); A[i].set(a.x, a.y, a.z, 0.062); E[i].set(e.x, e.y, e.z, 0.048); A[i + 2].copy(E[i]); E[i + 2].set(h.x, h.y, h.z, 0.036); });
  }
  /** Trả tay về đúng dáng của hoạt ảnh trước khi tính khung mới. */
  untuck() { for (const s in this.tuck ?? {}) this.bones[`${s}_UpperArm`].quaternion.copy(this.tuck[s].q); }
  /** Tay buông cạnh váy thì dang ra vừa đủ để bàn tay nằm ngoài vải. Hoạt ảnh gốc làm cho người mặc quần, nên tay lẫn vào váy xòe. */
  clear(dt, name) {
    const B = this.bones, S = this.cloth; this.tuck ??= { L: { q: B.L_UpperArm.quaternion.clone(), a: 0 }, R: { q: B.R_UpperArm.quaternion.clone(), a: 0 } }; this.root.updateMatrixWorld(true); S.arms = !/Sit|Squat|Curl|Lie|Plank/.test(name);
    const inv = HM.copy(B.Pelvis.matrixWorld).invert(), L = this.reach ??= Array.from({ length: 7 }, () => new THREE.Vector3()), o = this.sho ??= new THREE.Vector3();
    for (const [s, k] of [['L', 1], ['R', -1]]) {
      const U = B[`${s}_UpperArm`], T = this.tuck[s]; T.q.copy(U.quaternion); let want = 0;
      if (S.arms) {
        o.setFromMatrixPosition(U.matrixWorld).applyMatrix4(inv); const N = [`${s}_Forearm`, `${s}_Hand`, `${s}_Finger1`, `${s}_Finger4`, `${s}_Finger22`, `${s}_Finger42`]; N.forEach((n, i) => L[i].setFromMatrixPosition(B[n].matrixWorld).applyMatrix4(inv)); L[6].addVectors(L[0], L[1]).multiplyScalar(0.5); for (const p of L) p.sub(o);
        const bad = a => { const c = Math.cos(a), n = Math.sin(a) * k; for (let i = 0; i < 7; i++) { const p = L[i], x = p.x * c - p.y * n + o.x, y = p.x * n + p.y * c + o.y, z = p.z + o.z; if (x * k > 0.02 && Math.hypot(x, z) < S.hull(x, y, z) + TAY[i]) return true; } return false; };
        while (want < 0.5 && bad(want)) want += 0.02; if (want >= 0.5) want = 0.3;
      }
      T.a += (want - T.a) * (1 - Math.exp(-dt * (want > T.a ? 22 : 9))); if (T.a < 1e-3) continue;
      U.parent.getWorldQuaternion(q); q2.setFromAxisAngle(ax.set(0, 0, 1).transformDirection(B.Pelvis.matrixWorld).applyQuaternion(q.clone().invert()), T.a * k); U.quaternion.premultiply(q2); U.updateMatrixWorld(true);
    }
  }
  /** Gọi ngay trước khi vẽ. */
  turn(camera) {
    this._sides();
    // ảnh mẫu góc chéo vẽ chóp mũi cao hơn góc thẳng và góc nghiêng: chỉ chóp mũi nhô thêm tối đa 4 mm quanh góc 50 độ
    if (camera) { const H = this.bones.Head; if (!this.headRest) { let o; this.root.traverse(m => { if (m.isSkinnedMesh && m.material.name === 'face' && !m.userData.line) o ??= m; }); const i = o.skeleton.bones.indexOf(H); this.headRest = o.skeleton.boneInverses[i].clone().multiply(o.bindMatrix); this.headAt = new THREE.Vector3().setFromMatrixPosition(H.matrixWorld.clone().identity().copy(this.headRest).invert()); }
      // góc nhìn tính trong hệ của ĐẦU: đầu ngoái, cúi, lắc theo bước đi thì tranh vẫn đổi đúng lúc
      HM.multiplyMatrices(H.matrixWorld, this.headRest).invert(); q3.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(HM); ax.copy(this.headAt); const az = Math.atan2(q3.x - ax.x, q3.z - ax.z) * 57.3, a = Math.abs(az), st = THREE.MathUtils.smoothstep; gocMay.value = az; 
      // KHỐI ĐẦU CỐ ĐỊNH: hình thẳng cho bề ngang và cao, hình nghiêng cho bề sâu. Góc máy không được đổi hình dạng, chỉ đổi nét viền.
      if (this.lipInk) this.lipInk.outlineWidthFactor = 0.0009 * (1 - st(a, 8, 16) + st(a, 54, 62));
      if (this.noseInk) { const q = st(a, 43, 53); this.noseInk.outlineWidthFactor = (0.00055 + 0.00035 * st(a, 60, 80)) * q; this.noseInk.outlineColorFactor.set('#b98577').lerp(INK, q); }
      const set = CO_DINH;
      for (const m of this.morphs) for (const k in set) { const i = m.morphTargetDictionary?.[k]; if (i !== undefined) m.morphTargetInfluences[i] = set[k]; } }
    // một mái tóc, một khuôn mặt cho mọi góc nhìn: lớp mái riêng và biến hình riêng cho góc nghiêng làm mặt méo và mái đứt răng cưa
    const S = this.side; if (S && !this.one) { this.one = true; S.bangp.visible = S.bangt.visible = false; S.bang.visible = this.fringe !== false; const m = S.bang.material; m.opacity = m.uniforms.opacity.value = 1; }
  }
}
export const CO_DINH = { NET_87P: 0.5, NET_87T: 0.5, TAI_YP: -0.85, TAI_YT: -0.85, TAI_ZP: -0.25, TAI_ZT: -0.25, TAI_RP: 0.28, TAI_RT: 0.28 };
export class Heroine extends HeroineBody {
  static async make(file = 'nu-chinh') { return new Heroine(await loadAnime(`./models/${file}.glb`, () => {})); }
  constructor(a) {
    addMoves(a); addHeroineMoves(a); super(a); this.cam = makeCamera(); this.cam.visible = false; a.root.add(this.cam); this.hair = a.hair; this.anime = true; this.heading = 0;
    const sk = Object.values(a.sets).flat().find(o => o.skeleton).skeleton, at = b => { const k = sk.bones.indexOf(b); return k < 0 ? null : new THREE.Vector3().setFromMatrixPosition(sk.boneInverses[k].clone().invert()); }; // thế gốc lấy từ khung xương, vì lúc nạp xong các khớp đã theo dáng thở
    this.level = Object.entries(a.bones).filter(([n]) => /Pelvis|Spine|Neck|Head|Thigh|Calf|Foot|Toe|Clavicle/.test(n)).map(([, b]) => { const p = at(b), o = at(b.parent); return p && [b, o ? p.sub(o) : p]; }).filter(Boolean);
    this.anim = new AnimationManager(a.root, a.clips); this.anim.play('Idle'); this.face = new FaceManager(this); this.face.gaze = false; this.want = 'smile'; this.val = {}; this.play('Pose'); this.anim.update(1);
    this.rest = {}; for (const s of 'LR') for (const n of ['UpperArm', 'Forearm', 'Hand', 'Thigh', 'Calf', 'Foot']) this.rest[`${s}_${n}`] = 0;
  }
  play(k) { this.pose = k === 'Pose'; this.anim.play(this.pose ? 'Idle' : k, { fade: 0.2, restart: true }); }
  mood(k) { this.want = k; }
  wind(on) { this.breeze = on; }
  /** Chậu, lưng, bàn chân về thế thẳng để gấu váy ngang và đế giày chạm sàn. */
  _level() { for (const [b, p] of this.level) { b.quaternion.identity(); b.position.copy(p); } }
  /** Đặt hướng một đốt tay, chân trong hệ của nhân vật. */
  _aim(b, c, dir) { b.updateWorldMatrix(true, false); b.getWorldQuaternion(q); const to = ax.fromArray(dir).normalize().clone(), from = c.position.clone().normalize().applyQuaternion(q); q2.setFromUnitVectors(from, to); q.premultiply(q2); b.parent.getWorldQuaternion(q2); b.quaternion.copy(q2.invert().multiply(q)); }
  _stand() { this._level(); // dáng Front trong ảnh mẫu: tay dang nhẹ, hai chân tách, gối thẳng
    const B = this.bones; for (const [s, k] of [['L', 1], ['R', -1]]) { this._aim(B[`${s}_UpperArm`], B[`${s}_Forearm`], [k * 0.15, -1, 0.02]); this._aim(B[`${s}_Forearm`], B[`${s}_Hand`], [k * 0.22, -1, 0.17]); this._aim(B[`${s}_Thigh`], B[`${s}_Calf`], [k * -0.012, -1, 0.01]); this._aim(B[`${s}_Calf`], B[`${s}_Foot`], [k * 0.004, -1, -0.045]); const f = B[`${s}_Foot`]; f.parent.getWorldQuaternion(q); this.root.getWorldQuaternion(q2); f.quaternion.copy(q.invert().multiply(q2)); }
  }
  update(dt) {
    this.time += dt; this.face.restore(); this.untuck(); this.anim.update(dt); if (this.pose) this._stand(); this.clear(dt, this.anim.name); this.face.mood = 'neutral'; this.face.update(dt, null); this._mood(dt); this._blow(dt, this.anim.name);
    this.root.updateMatrixWorld(true); this.cloth.floor = this.root.position.y; this.cloth.update(dt); this.cam.visible = this.anim.name === 'HPhoto'; if (this.cam.visible) { this.bones.L_Hand.getWorldPosition(this.cam.position); this.cam.position.add(this.bones.R_Hand.getWorldPosition(ax)).multiplyScalar(0.5); this.cam.position.y += 0.030; this.cam.position.z += 0.022; }
  }
  _mood(dt) {
    const to = FACES[this.want] ?? {}, k = 1 - Math.exp(-dt * 8); for (const n of new Set([...Object.keys(this.val), ...Object.keys(to)])) this.val[n] = (this.val[n] ?? 0) + ((to[n] ?? 0) - (this.val[n] ?? 0)) * k;
    const shut = this.val.EYE_Joy ?? 0; for (const m of this.morphs) { const D = m.morphTargetDictionary, I = m.morphTargetInfluences; for (const n in this.val) if (n in D) I[D[n]] = this.val[n]; if ('EYE_Close' in D) I[D.EYE_Close] *= 1 - Math.min(1, shut); }
  }
}

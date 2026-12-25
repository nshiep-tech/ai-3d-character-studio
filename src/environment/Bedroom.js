import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { RoomBase } from './RoomBase.js';
import { ROOM, PLACES, SEAT, SEATS, LIE, ITEMS, DOOR, CLOSET, HOT, LIGHT } from './BedroomPlan.js';
const MV = 16, V2 = (x, z) => new THREE.Vector3(x, 0, z), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const KEY = ['day', 'night', 'lamp', 'led'], SURF = { // độ nhám, phản xạ, và cách vẽ của từng loại bề mặt
  t_floor: [0.34, 0.55], t_oak: [0.5, 0.35], t_duvet: [0.95, 0.12], t_rug: [1, 0], t_art: [0.35, 0.3], flat: [0.55, 0.3], leaf: [0.5, 0.3, { side: THREE.DoubleSide }], curtain: [0.95, 0.08, { side: THREE.DoubleSide }], sheer: [1, 0, { side: THREE.DoubleSide, transparent: true, opacity: 0.6, depthWrite: false }],
  metal: [0.32, 1, { metalness: 0.75 }], gloss: [0.12, 0.7], shade: [0.9, 0, { side: THREE.DoubleSide }, [1.15, 0, 0]], led: [1, 0, {}, [0, 1.25, 0]], fan: [0.6, 0, { side: THREE.DoubleSide }, [0, 0, 2.4]],
};
/** Mặt gương: ảnh phản chiếu hơi ngả lạnh, không tăng tương phản như bản mặc định. */
const GLASS = { name: 'Guong', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null } }, vertexShader: 'uniform mat4 textureMatrix; varying vec4 vUv; void main() { vUv = textureMatrix * vec4(position, 1.); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform sampler2D tDiffuse; varying vec4 vUv; void main() { gl_FragColor = vec4(texture2DProj(tDiffuse, vUv).rgb * vec3(.92, .93, .95), 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' };
/** Phòng ngủ: hình khối và ánh sáng tính sẵn bằng Blender, bốn nhóm đèn cộng lại theo trọng số nên đổi ngày đêm và bật tắt đèn đều mượt. */
export class Bedroom extends RoomBase {
  static async load(url, onProgress) {
    const L = new THREE.TextureLoader(), T = async (n, srgb = true, rep = false) => { const t = await L.loadAsync(url(`textures/phong-ngu/${n}.webp`)); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
    const [glb, oak, floor, duvet, rug, art, screen, skyD, skyN, l0, l1, l2] = await Promise.all([new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url('models/phong-ngu.glb'), e => e.total && onProgress?.(e.loaded / e.total)), T('oak', true, true), T('floor', true, true), T('duvet', true, true), T('rug', true, true), T('art'), T('screen'), T('sky_d'), T('sky_n'), T('sang-ngay', false), T('sang-dem', false), T('sang-den', false)]);
    for (const t of [l0, l1, l2]) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.anisotropy = 1; } const room = new Bedroom(glb, { t_oak: oak, t_floor: floor, t_duvet: duvet, t_rug: rug, t_art: art, screen, skyD, skyN }, [l0, l1, l2]); room.bare = () => Promise.all(['trong-ngay', 'trong-dem', 'trong-den'].map(n => T(n, false))); return room;
  }
  constructor(glb, tex, lm) {
    super({ minX: ROOM.minX, maxX: ROOM.maxX, minZ: -2.78, maxZ: ROOM.maxZ, radius: 0.18, cell: 0.1 }, PLACES); this.baked = true; this.tex = tex; const { range: R, tint } = glb.scene.userData;
    this.on = { lamp: true, led: true, pc: true, door: false, closet: false }; this.mode = 'day'; this.w = { ...LIGHT.day }; this.doorK = this.closetK = 0; this.pcK = 1; this.settled = false;
    this.U = { uW: { value: new THREE.Vector4() }, uR: { value: new THREE.Vector4(...KEY.map(k => R[k])) }, uA: { value: new THREE.Vector4(R.day, ...KEY.slice(1).map(k => glb.scene.userData.atlas[k])) }, uTl: { value: new THREE.Vector3(...tint.lamp) }, uTe: { value: new THREE.Vector3(...tint.led) }, uGl: { value: new THREE.Vector3() }, uL0: { value: lm[0] }, uL1: { value: lm[1] }, uL2: { value: lm[2] }, uH0: { value: new THREE.Vector3(9, 9, 9) }, uH1: { value: new THREE.Vector3(9, 9, 9) }, uHk: { value: 0 }, uS0: { value: null }, uS1: { value: null }, uS2: { value: null }, uMk: { value: 0 }, uMn: { value: 0 }, uMh: { value: new Float32Array(MV) }, uMv: { value: Array.from({ length: MV }, () => new THREE.Vector4()) } };
    this.m = { woodD: new THREE.MeshStandardMaterial({ color: '#c79a6b', roughness: 0.5 }) }; const cache = {};
    for (const [id, name, kind, [x0, x1, z0, z1], h, o] of ITEMS) { const it = this._item(kind, name, (x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, () => {}, { id, solid: !o.flat, place: o.place }); Object.assign(it, { h, step: o.step, seat: o.seat, inner: it.root.children[0], baked: true }); } const G = n => this.items.find(i => i.id === n);
    this.door = new THREE.Group(); this.door.position.set(DOOR.x, 0, DOOR.z); this.chair = new THREE.Group(); this.ceil = []; this.wd = CLOSET.hinges.map(([z]) => { const g = new THREE.Group(); g.position.set(CLOSET.x, 0, z); return g; });
    for (const o of glb.scene.children.slice()) {
      if (!o.isMesh) continue; const [m, node0, mode0] = o.userData.name?.split('|') ?? o.name.split('|'), [node, own] = node0.split('@'), mode = /^(floor|shell)$/.test(node) ? 'S' : mode0; o.material = cache[m + mode] ??= m === 'screen' ? this._screen(tex.screen) : m === 'mirror' ? new THREE.MeshStandardMaterial({ color: '#dfe3ee', metalness: 1, roughness: 0.06 }) : this._mat(m, mode); o.castShadow = o.receiveShadow = false; o.updateMatrix();
      if (node === 'ceil' || node === 'hall') this.ceil.push(o); if (m === 'sheer') o.renderOrder = 4; if (m === 'mirror') this.flatMirror = o;
      const p = node === 'door' ? this.door : node === 'chair' ? this.chair : node.startsWith('wd') ? this.wd[node[2]] : own ? G(own).inner : this.group; if (p === this.door || node.startsWith('wd')) o.position.sub(p.position); if (node === 'closet') (this.guts ??= []).push(o); p.add(o);
    }
    this.group.add(this.door); G('chair').inner.add(this.chair); G('wardrobe').inner.add(...this.wd); this._sky(); this._mirror(G('mirror').inner); for (const it of this.items) this._own(it);
    const f = new THREE.PlaneGeometry(5, 5.8).rotateX(-Math.PI / 2).translate(0, 0.013, 0.1); this.floorHit = new THREE.Mesh(f, new THREE.ShadowMaterial({ color: '#4a2430', opacity: 0.26, depthWrite: false })); this.floorHit.receiveShadow = true; this.floorHit.renderOrder = 1; this.group.add(this.floorHit);
    this.hot = [...HOT, ['chair', 'Ghế', 'Ghế xoay hồng. Vào Sắp xếp phòng để kéo ghế ra chỗ khác.', [0.94, 0, -1.98, 1.42, 1.25, -1.5]]].map(([id, name, desc, b, sw]) => { const home = new THREE.Box3(new THREE.Vector3(b[0], b[1], b[2]), new THREE.Vector3(b[3], b[4], b[5])), x = (b[0] + b[3]) / 2, z = (b[2] + b[5]) / 2, it = this.items.find(i => i.solid && b[1] < i.h - 0.01 && Math.abs(x - i.x) <= i.w / 2 + 0.03 && Math.abs(z - i.z) <= i.d / 2 + 0.03); return { id, name, desc, sw, home, box: home.clone(), it }; });
    this.base = { desk: { ...SEAT }, bed: { ...SEATS.bed }, bed2: { ...SEATS.bed2 }, up: LIE.up, read: LIE.read, rest: LIE.rest };
    this.map = { strips: [['#7fb6e6', -1.45, -3, 2.9, 0.18], ['#b98a5c', 0.72, 2.84, 0.9, 0.16]], fills: [], plants: [] };
    this._fixed(); this.apply();
  }
  _fixed() { const w = this.items.find(i => i.id === 'wardrobe'); this.fixed = [...(this.on.door ? [DOOR.box] : []), ...(this.on.closet && !w.gone ? CLOSET.boxes.map(b => this._rect(w, b)) : [])].map(([x0, x1, z0, z1]) => ({ x0, x1, z0, z1, kind: 'fix' })); super.refreshNav(); }
  /** Gắn mã món cho mọi lưới bên trong và thêm bóng tiếp xúc, chỉ hiện khi món rời chỗ cũ. */
  _own(it) {
    if (it.solid && !it.blob) { const c = this._blobTex ??= (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), d = g.createImageData(64, 64); for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const f = v => { const t = Math.min(1, Math.max(0, (31.5 - Math.abs(v - 31.5)) / 13)); return t * t * (3 - 2 * t); }; d.data[(y * 64 + x) * 4 + 3] = 105 * f(x) * f(y); } g.putImageData(d, 0, 0); return new THREE.CanvasTexture(c); })(), m = it.blob = new THREE.Mesh(new THREE.PlaneGeometry(it.w + 0.22, it.d + 0.22).rotateX(-Math.PI / 2), this._blobMat ??= new THREE.MeshBasicMaterial({ map: c, color: '#3a2028', transparent: true, depthWrite: false })); m.position.y = 0.011; m.renderOrder = 1; m.visible = false; it.root.add(m); }
    it.root.traverse(o => { o.userData.item = it; });
  }
  /** Điểm và hộp gốc (toạ độ lúc đồ ở chỗ cũ) đi theo món đồ. */
  _at(it, x, z) { const dx = x - it.home[0], dz = z - it.home[1], c = Math.cos(it.r), s = Math.sin(it.r); return [it.x + dx * c + dz * s, it.z - dx * s + dz * c]; }
  _rect(it, [x0, x1, z0, z1]) { const p = [[x0, z0], [x0, z1], [x1, z0], [x1, z1]].map(q => this._at(it, ...q)), X = p.map(q => q[0]), Z = p.map(q => q[1]); return [Math.min(...X), Math.max(...X), Math.min(...Z), Math.max(...Z)]; }
  /** Món rời chỗ dùng bản vật liệu có sáng nền, để mặt trước kia khuất sau đồ khác không bị đen. */
  _free(o, on) { const m = (this.orig ??= new Map()).get(o) ?? (this.orig.set(o, o.material), o.material); if (!m.userData.free) return; o.material = on ? (this.alt ??= new Map()).get(m) ?? (this.alt.set(m, m.userData.free()), this.alt.get(m)) : m; }
  moved(it) { return it.gone || Math.abs(it.x - it.home[0]) + Math.abs(it.z - it.home[1]) + Math.abs(wrap(it.r)) > 0.002; }
  refreshNav() { if (!this.base) return super.refreshNav(); this._fixed(); this._follow(); }
  /** Sau mỗi lần dời đồ: chỗ ngồi, chỗ nằm, vùng bấm, bản đồ và ánh sáng nền cùng đổi theo. */
  _follow() {
    const G = n => this.items.find(i => i.id === n), bed = G('bed'), chair = G('chair'), desk = G('desk'), B = this.base, seat = (S, b, it) => { [S.x, S.standZ] = this._at(it, b.x, b.standZ); S.heading = wrap(b.heading + it.r); S.gone = it.gone; };
    const free = b => { const p = this._at(bed, b.x, b.standZ); return this.nav.isFree(p[0], p[1]); }, flip = b => ({ ...b, standZ: -1.72, heading: Math.PI }), side = !free(B.bed) && !free(B.bed2) && (free(flip(B.bed)) || free(flip(B.bed2))); // mép ngoài sát tường thì ngồi mép bên kia
    for (const k of ['bed', 'bed2']) seat(SEATS[k], side ? flip(B[k]) : B[k], bed); for (const k of ['up', 'read', 'rest']) LIE[k] = this._at(bed, ...B[k]); LIE.heading = wrap(Math.PI / 2 + bed.r); LIE.gone = bed.gone; { const p = PLACES.bed, S = SEATS.bed, d = side ? -0.13 : 0.13; if (side) { [p.x, p.z] = this._at(bed, B.bed.x, -1.72 + d); p.h = S.heading; } }
    seat(SEAT, B.desk, chair); const w = this._at(desk, chair.home[0], chair.home[1]), at = !desk.gone && Math.hypot(w[0] - chair.x, w[1] - chair.z) < 0.02 && Math.abs(wrap(desk.r - chair.r)) < 0.02; Object.assign(SEAT, { slide: at ? B.desk.slide : 0, free: !at, text: at ? B.desk.text : 'Ngồi trên ghế' }); PLACES.seat.name = at ? 'bàn học' : 'ghế';
    for (const k of ['g1', 'g2', 'g3']) { const it = this.items.find(i => i.seat === k && !i.gone); if (!it) { delete SEATS[k]; continue; } const S = SEATS[k] ??= { ...B.desk, slide: 0, free: true, text: 'Ngồi trên ghế', item: it.id }; S.item = it.id; const q = Math.cos(it.r), s = Math.sin(it.r), dx = B.desk.x - chair.home[0], dz = B.desk.standZ - chair.home[1]; S.x = it.x + dx * q + dz * s; S.standZ = it.z - dx * s + dz * q; S.heading = wrap(B.desk.heading + it.r); }
    this.hot = this.hot.filter(h => !h.extra); for (const h of this.hot) if (h.it) { const b = h.home, [x0, x1, z0, z1] = this._rect(h.it, [b.min.x, b.max.x, b.min.z, b.max.z]); h.box.min.set(x0, b.min.y, z0); h.box.max.set(x1, b.max.y, z1); h.gone = h.it.gone; h.seat = { bed: 'bed', chair: 'desk' }[h.id]; }
    for (const it of this.items) if (it.added && !it.gone && it.seat) { const b = this.boxOf(it); this.hot.push({ id: it.id, name: 'Ghế', desc: 'Chạm Ngồi đây để ngồi vào ghế này.', extra: true, seat: it.seat, it, box: new THREE.Box3(V2(b.x0, b.z0), V2(b.x1, b.z1).setY(1.25)) }); }
    const rug = G('rug'); this.map.fills = [[rug, '#f8dbe2'], [bed, '#f6c9d4']].filter(q => !q[0].gone).map(([i, c]) => { const b = this.boxOf(i); return [c, b.x0, b.z0, b.x1 - b.x0, b.z1 - b.z0]; });
    let n = 0; for (const it of this.items) { const m = it.added || this.moved(it); if (it.blob) it.blob.visible = m; it.inner?.traverse(o => { if (o.isMesh && !o.isReflector) { o.castShadow = m && !/sheer|mirror/.test(o.material.name); this._free(o, m); } }); if (!it.added && m && n < MV) this.U.uMh.value[n] = it.h, this.U.uMv.value[n++].set(it.home[0], it.home[1], it.w / 2, it.d / 2); } this.U.uMn.value = n; this.settled = false; if (n) void this._bare();
  }
  /** Ánh sáng của căn phòng khi chưa kê đồ, chỉ tải khi có món rời chỗ: xóa vệt bóng cũ trên sàn và tường. */
  async _bare() { if (this.bareP) return; this.bareP = 1; try { const t = await this.bare(); t.forEach((x, i) => { x.generateMipmaps = false; x.minFilter = THREE.LinearFilter; x.anisotropy = 1; this.U[`uS${i}`].value = x; }); this.U.uMk.value = 1; this.settled = false; } catch (e) { console.warn('Chưa tải được ánh sáng nền', e); this.bareP = 0; } }
  /** Vật liệu nhận ánh sáng tính sẵn: mặt lớn đọc từ ảnh, đồ nhỏ đọc từ đỉnh lưới. */
  _mat(name, mode, free = false) {
    const [rough, env, o = {}, glow] = SURF[name] ?? SURF.flat, atlas = mode !== 'V', shell = mode === 'S', m = new THREE.MeshStandardMaterial({ map: this.tex[name] ?? null, roughness: rough, envMapIntensity: env, ...o }), U = this.U; m.name = name; if (!free) Object.defineProperty(m.userData, 'free', { value: () => this._mat(name, mode, true), enumerable: false });
    m.customProgramCacheKey = () => `baked-${mode}-${!!glow}-${free}`; if (glow) m.userData.glow = { value: new THREE.Vector3(...glow) };
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U); if (glow) s.uniforms.uGm = m.userData.glow;
      s.vertexShader = `attribute vec3 _alb; varying vec3 vAlb; varying vec3 vWp;\n${atlas ? `attribute vec2 uv1; varying vec2 vLu;${shell ? 'attribute vec2 uv2; varying vec2 vLs;' : ''}` : 'attribute vec4 _la; attribute vec4 _lb; varying vec3 vL_; uniform vec4 uW, uR; uniform vec3 uTl, uTe;'}\n` + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nvAlb = _alb * _alb; vWp = (modelMatrix * vec4(position, 1.)).xyz; ${atlas ? `vLu = uv1;${shell ? 'vLs = uv2;' : ''}` : 'vec4 a_ = _la * _la, b_ = _lb * _lb; vL_ = a_.rgb * uR.x * uW.x + b_.rgb * uR.y * uW.y + uTl * a_.a * uR.z * uW.z + uTe * b_.a * uR.w * uW.w;'}`);
      s.fragmentShader = `varying vec3 vAlb; varying vec3 vWp; uniform vec3 uH0, uH1; uniform float uHk; ${glow ? 'uniform vec3 uGl, uGm;' : ''}\n${atlas ? `varying vec2 vLu; uniform sampler2D uL0, uL1, uL2; uniform vec4 uW, uA; uniform vec3 uTl, uTe;${shell ? `varying vec2 vLs; uniform sampler2D uS0, uS1, uS2; uniform float uMk; uniform int uMn; uniform vec4 uMv[${MV}]; uniform float uMh[${MV}];` : ''}` : `varying vec3 vL_; ${free ? 'uniform vec4 uW; uniform vec3 uTl, uTe;' : ''}`}\n` + s.fragmentShader
        .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= vAlb;')
        .replace('#include <lights_fragment_begin>', `vec3 geometryPosition = - vViewPosition, geometryNormal = normal, geometryViewDir = normalize(vViewPosition), geometryClearcoatNormal = vec3(0.), irradiance = vec3(0.), iblIrradiance = vec3(0.), radiance = vec3(0.), clearcoatRadiance = vec3(0.);
          ${atlas ? `vec3 p_ = texture2D(uL0, vLu).rgb, q_ = texture2D(uL1, vLu).rgb, r_ = texture2D(uL2, vLu).rgb; ${shell ? 'if (uMk > 0. && uMn > 0) { float k_ = 0., s_ = 0.; const vec2 sun_ = vec2(.54, 1.61); for (int i = 0; i < uMn; i++) { vec2 d_ = max(abs(vWp.xz - uMv[i].xy) - uMv[i].zw, 0.); k_ = max(k_, 1. - smoothstep(.05, .5, length(d_))); vec2 e_ = vWp.xz - uMv[i].xy; e_ -= sun_ * clamp(dot(e_, sun_) / dot(sun_, sun_), 0., uMh[i]); s_ = max(s_, 1. - smoothstep(.03, .3, length(max(abs(e_) - uMv[i].zw, 0.)))); } p_ = mix(p_, texture2D(uS0, vLs).rgb, max(k_, s_)); q_ = mix(q_, texture2D(uS1, vLs).rgb, k_); r_ = mix(r_, texture2D(uS2, vLs).rgb, k_); }' : ''} p_ *= p_; q_ *= q_; q_ *= q_; r_ *= r_; r_ *= r_; vec3 vL = p_ * uA.x * uW.x + q_ * uA.y * uW.y + uTl * r_.r * uA.z * uW.z + uTe * r_.g * uA.w * uW.w;` : 'vec3 vL = vL_;'}
          ${free ? `{ vec3 n_ = inverseTransformDirection(normal, viewMatrix); float s_ = .62 + .3 * n_.y + .1 * n_.x - .08 * n_.z; vec3 a_ = vec3(.6, .57, .56) * s_ * uW.x + vec3(.014, .016, .026) * s_ * uW.y + uTl * .15 * s_ * uW.z + uTe * .07 * s_ * uW.w; vL = max(vL, a_ * .9); }` : ''}
          reflectedLight.indirectDiffuse += vL * diffuseColor.rgb;`)
        .replace('#include <lights_fragment_maps>', '#if defined(USE_ENVMAP) && defined(ENVMAP_TYPE_CUBE_UV)\nradiance += getIBLRadiance(geometryViewDir, geometryNormal, material.roughness) * clamp(dot(vL, vec3(.6)), 0.04, 1.);\n#endif')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${glow ? 'totalEmissiveRadiance += vAlb * dot(uGl, uGm);' : ''} vec3 h_ = step(uH0, vWp) * step(vWp, uH1); totalEmissiveRadiance += h_.x * h_.y * h_.z * uHk * (diffuseColor.rgb * .35 + vec3(.05, .025, .03));`);
    };
    return m;
  }
  _screen(map) { const m = this.screen = new THREE.MeshBasicMaterial({ map }); return m; }
  _sky() {
    const g = new THREE.CylinderGeometry(16, 16, 21, 40, 1, true, Math.PI - 1.31, 2.62), m = new THREE.MeshBasicMaterial({ map: this.tex.skyD, side: THREE.BackSide }), k = this.skyK = { value: 0 }, n = { value: this.tex.skyN }, i = this.skyI = { value: 1 };
    m.onBeforeCompile = s => { s.uniforms.uK = k; s.uniforms.uN = n; s.uniforms.uI = i; s.fragmentShader = 'uniform float uK, uI; uniform sampler2D uN;\n' + s.fragmentShader.replace('#include <map_fragment>', 'vec2 u_ = vec2(1. - vMapUv.x, vMapUv.y); diffuseColor.rgb *= mix(texture2D(map, u_).rgb * uI, texture2D(uN, u_).rgb, uK);'); }; const o = new THREE.Mesh(g, m); o.position.set(0, 1.5, 0); o.name = 'outside'; this.ceil.push(o); this.group.add(o);
  }
  _mirror(into) { const r = this.mirror = new Reflector(new THREE.PlaneGeometry(0.444, 1.615), { textureWidth: 384, textureHeight: 1024, clipBias: 0.002, shader: GLASS }), q = new THREE.Object3D(); r.position.set(0, 0.8695, 0.008); q.position.set(0.28, 0, 2.9); q.rotation.set(0, Math.PI, 0); const t = new THREE.Object3D(); t.rotation.x = -0.055; q.add(t); t.add(r); into.add(q); }
  setDetail(level) { this.mirror.visible = level !== 'low'; if (this.flatMirror) this.flatMirror.visible = level === 'low'; }
  setChairSlide(v) { this.chair.position.x = v; }
  setMode(m, instant = false) { this.mode = m; if (instant) { this.w = this.want(); this.settled = false; this.apply(); } }
  want() { const l = LIGHT[this.mode]; return { day: l.day, night: l.night, lamp: this.on.lamp ? l.lamp : 0, led: this.on.led ? l.led : 0 }; }
  /** Bật tắt đèn, LED, máy tính, cửa. Trả về trạng thái mới, hoặc null khi cửa vướng nhân vật. */
  toggle(k, ch) { if (k === 'closet' && !this.on.closet && ch) { const w = this.items.find(i => i.id === 'wardrobe'); if (w.gone) return null; const [x0, x1, z0, z1] = this._rect(w, [1.3, 1.9, -0.55, 1.4]); if (ch.pos.x > x0 && ch.pos.x < x1 && ch.pos.z > z0 && ch.pos.z < z1) return null; } if (k === 'door' && !this.on.door && ch && ch.pos.x > 0.6 && ch.pos.x < 1.95 && ch.pos.z > 1.85) return null; this.on[k] = !this.on[k]; if (k === 'door' || k === 'closet') this.refreshNav(); return this.on[k]; }
  tick(dt, camera) {
    const t = this.want(), k = 1 - Math.exp(-dt * 2.4); let d = 0; for (const n of KEY) { d = Math.max(d, Math.abs(t[n] - this.w[n])); this.w[n] += (t[n] - this.w[n]) * k; if (Math.abs(t[n] - this.w[n]) < 0.004) this.w[n] = t[n]; }
    const p = +this.on.pc; this.pcK += (p - this.pcK) * (1 - Math.exp(-dt * 6)); const q = +this.on.door; this.doorK += (q - this.doorK) * (1 - Math.exp(-dt * 3.5)); this.door.rotation.y = DOOR.open * this.doorK;
    this.closetK += (+this.on.closet - this.closetK) * (1 - Math.exp(-dt * 2.6)); this.wd.forEach((g, i) => { g.rotation.y = CLOSET.hinges[i][1] * CLOSET.open * this.closetK; }); for (const o of this.guts ?? []) o.visible = this.closetK > 0.004;
    const h = this.U.uHk; h.value += ((this.hi ? 1 : 0) - h.value) * (1 - Math.exp(-dt * 9)); for (const o of this.ceil) o.visible = camera.position.y < ROOM.height; this.apply(); const s = d < 0.004; const now = s && !this.settled; this.settled = s; return now; // vừa ổn định: chụp lại môi trường phản xạ
  }
  apply() { const w = this.w; this.U.uW.value.set(w.day, w.night, w.lamp, w.led); this.U.uGl.value.set(Math.min(1.25, w.lamp * 0.75 + (this.on.lamp ? 0.25 : 0)), Math.min(1.3, w.led), this.pcK); this.screen.color.setScalar(0.02 + this.pcK * 1.05); this.skyK.value = 1 - w.day / LIGHT.day.day; }
  /** Đồ vật dưới con trỏ: trong những món nằm sát nhau trên đường ngắm, ưu tiên món nhỏ (thỏ trên giường, đèn trên tủ). */
  pick(ray) { const v = new THREE.Vector3(), l = []; for (const h of this.hot) if (!h.gone && !h.box.containsPoint(ray.origin) && ray.intersectBox(h.box, v)) { const s = h.box.getSize(new THREE.Vector3()); l.push([v.distanceTo(ray.origin), s.x * s.y * s.z, h]); } if (!l.length) return null; const n = l.reduce((a, b) => (b[0] < a[0] ? b : a)); return l.filter(x => x[0] < n[0] + 1 || n[2].box.containsBox(x[2].box)).sort((a, b) => a[1] - b[1])[0][2]; }
  highlight(h) { this.hi = h; if (h) { this.U.uH0.value.copy(h.box.min); this.U.uH1.value.copy(h.box.max); } }
}

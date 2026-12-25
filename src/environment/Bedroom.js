import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { RoomBase } from './RoomBase.js';
import { ROOM, PLACES, SOLID, CHAIR, DOOR, CLOSET, HOT, LIGHT } from './BedroomPlan.js';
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
    for (const t of [l0, l1, l2]) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.anisotropy = 1; } return new Bedroom(glb, { t_oak: oak, t_floor: floor, t_duvet: duvet, t_rug: rug, t_art: art, screen, skyD, skyN }, [l0, l1, l2]);
  }
  constructor(glb, tex, lm) {
    super({ minX: ROOM.minX, maxX: ROOM.maxX, minZ: -2.78, maxZ: ROOM.maxZ, radius: 0.18, cell: 0.1 }, PLACES); this.baked = true; this.tex = tex; const { range: R, tint } = glb.scene.userData;
    this.on = { lamp: true, led: true, pc: true, door: false, closet: false }; this.mode = 'day'; this.w = { ...LIGHT.day }; this.doorK = this.closetK = 0; this.pcK = 1; this.settled = false;
    this.U = { uW: { value: new THREE.Vector4() }, uR: { value: new THREE.Vector4(...KEY.map(k => R[k])) }, uA: { value: new THREE.Vector4(R.day, ...KEY.slice(1).map(k => glb.scene.userData.atlas[k])) }, uTl: { value: new THREE.Vector3(...tint.lamp) }, uTe: { value: new THREE.Vector3(...tint.led) }, uGl: { value: new THREE.Vector3() }, uL0: { value: lm[0] }, uL1: { value: lm[1] }, uL2: { value: lm[2] }, uH0: { value: new THREE.Vector3(9, 9, 9) }, uH1: { value: new THREE.Vector3(9, 9, 9) }, uHk: { value: 0 } };
    this.m = { woodD: new THREE.MeshStandardMaterial({ color: '#c79a6b', roughness: 0.5 }) }; const cache = {};
    this.door = new THREE.Group(); this.door.position.set(DOOR.x, 0, DOOR.z); this.chair = new THREE.Group(); this.ceil = []; this.wd = CLOSET.hinges.map(([z]) => { const g = new THREE.Group(); g.position.set(CLOSET.x, 0, z); return g; });
    for (const o of glb.scene.children.slice()) {
      if (!o.isMesh) continue; const [m, node, mode] = o.userData.name?.split('|') ?? o.name.split('|'); o.material = cache[m + mode] ??= m === 'screen' ? this._screen(tex.screen) : m === 'mirror' ? new THREE.MeshStandardMaterial({ color: '#dfe3ee', metalness: 1, roughness: 0.06 }) : this._mat(m, mode); o.castShadow = o.receiveShadow = false; o.updateMatrix();
      if (node === 'ceil' || node === 'hall' || node === 'shade' && o.position.y > 2.6) this.ceil.push(o); if (m === 'sheer') o.renderOrder = 4; if (m === 'mirror') this.flatMirror = o;
      const p = node === 'door' ? this.door : node === 'chair' ? this.chair : node.startsWith('wd') ? this.wd[node[2]] : this.group; if (p !== this.group && p !== this.chair) o.position.sub(p.position); if (node === 'closet') (this.guts ??= []).push(o); p.add(o);
    }
    this.group.add(this.door, this.chair, ...this.wd); this._sky(); this._mirror();
    const f = new THREE.PlaneGeometry(5, 5.8).rotateX(-Math.PI / 2).translate(0, 0.013, 0.1); this.floorHit = new THREE.Mesh(f, new THREE.ShadowMaterial({ color: '#4a2430', opacity: 0.26, depthWrite: false })); this.floorHit.receiveShadow = true; this.floorHit.renderOrder = 1; this.group.add(this.floorHit);
    this.hot = HOT.map(([id, name, desc, b, sw]) => ({ id, name, desc, sw, box: new THREE.Box3(new THREE.Vector3(b[0], b[1], b[2]), new THREE.Vector3(b[3], b[4], b[5])) }));
    this.map = { strips: [['#7fb6e6', -1.45, -3, 2.9, 0.18], ['#b98a5c', 0.72, 2.84, 0.9, 0.16]], fills: [['#f6c9d4', -2.5, -1.44, 2.2, 1.78], ['#f8dbe2', -0.13, -0.6, 1.5, 2.05]], plants: [[-2.1, -2.52, 0.3], [-2.16, 2.05, 0.26], [2.16, 2.66, 0.2]] };
    this._fixed(); this.apply();
  }
  _fixed() { const b = [...SOLID, CHAIR, ...(this.on.door ? [DOOR.box] : []), ...(this.on.closet ? CLOSET.boxes : [])]; this.fixed = b.map(([x0, x1, z0, z1], i) => ({ x0, x1, z0, z1, kind: [0, 3, 4, 5].includes(i) ? 'hide' : 'fix' })); this.refreshNav(); }
  /** Vật liệu nhận ánh sáng tính sẵn: mặt lớn đọc từ ảnh, đồ nhỏ đọc từ đỉnh lưới. */
  _mat(name, mode) {
    const [rough, env, o = {}, glow] = SURF[name] ?? SURF.flat, atlas = mode === 'A', m = new THREE.MeshStandardMaterial({ map: this.tex[name] ?? null, roughness: rough, envMapIntensity: env, ...o }), U = this.U; m.name = name;
    m.customProgramCacheKey = () => `baked-${mode}-${!!glow}`; if (glow) m.userData.glow = { value: new THREE.Vector3(...glow) };
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U); if (glow) s.uniforms.uGm = m.userData.glow;
      s.vertexShader = `attribute vec3 _alb; varying vec3 vAlb; varying vec3 vWp;\n${atlas ? 'attribute vec2 uv1; varying vec2 vLu;' : 'attribute vec4 _la; attribute vec4 _lb; varying vec3 vL; uniform vec4 uW, uR; uniform vec3 uTl, uTe;'}\n` + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nvAlb = _alb * _alb; vWp = (modelMatrix * vec4(position, 1.)).xyz; ${atlas ? 'vLu = uv1;' : 'vec4 a_ = _la * _la, b_ = _lb * _lb; vL = a_.rgb * uR.x * uW.x + b_.rgb * uR.y * uW.y + uTl * a_.a * uR.z * uW.z + uTe * b_.a * uR.w * uW.w;'}`);
      s.fragmentShader = `varying vec3 vAlb; varying vec3 vWp; uniform vec3 uH0, uH1; uniform float uHk; ${glow ? 'uniform vec3 uGl, uGm;' : ''}\n${atlas ? 'varying vec2 vLu; uniform sampler2D uL0, uL1, uL2; uniform vec4 uW, uA; uniform vec3 uTl, uTe;' : 'varying vec3 vL;'}\n` + s.fragmentShader
        .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= vAlb;')
        .replace('#include <lights_fragment_begin>', `vec3 geometryPosition = - vViewPosition, geometryNormal = normal, geometryViewDir = normalize(vViewPosition), geometryClearcoatNormal = vec3(0.), irradiance = vec3(0.), iblIrradiance = vec3(0.), radiance = vec3(0.), clearcoatRadiance = vec3(0.);
          ${atlas ? 'vec3 p_ = texture2D(uL0, vLu).rgb, q_ = texture2D(uL1, vLu).rgb, r_ = texture2D(uL2, vLu).rgb; p_ *= p_; q_ *= q_; q_ *= q_; r_ *= r_; r_ *= r_; vec3 vL = p_ * uA.x * uW.x + q_ * uA.y * uW.y + uTl * r_.r * uA.z * uW.z + uTe * r_.g * uA.w * uW.w;' : ''}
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
  _mirror() { const r = this.mirror = new Reflector(new THREE.PlaneGeometry(0.444, 1.615), { textureWidth: 384, textureHeight: 1024, clipBias: 0.002, shader: GLASS }), q = new THREE.Object3D(); r.position.set(0, 0.8695, 0.008); q.position.set(0.28, 0, 2.9); q.rotation.set(0, Math.PI, 0); const t = new THREE.Object3D(); t.rotation.x = -0.055; q.add(t); t.add(r); this.group.add(q); }
  setDetail(level) { this.mirror.visible = level !== 'low'; if (this.flatMirror) this.flatMirror.visible = level === 'low'; }
  setChairSlide(v) { this.chair.position.x = v; }
  setMode(m, instant = false) { this.mode = m; if (instant) { this.w = this.want(); this.settled = false; this.apply(); } }
  want() { const l = LIGHT[this.mode]; return { day: l.day, night: l.night, lamp: this.on.lamp ? l.lamp : 0, led: this.on.led ? l.led : 0 }; }
  /** Bật tắt đèn, LED, máy tính, cửa. Trả về trạng thái mới, hoặc null khi cửa vướng nhân vật. */
  toggle(k, ch) { if (k === 'closet' && !this.on.closet && ch && ch.pos.x > 1.3 && ch.pos.z > -0.55 && ch.pos.z < 1.4) return null; if (k === 'door' && !this.on.door && ch && ch.pos.x > 0.6 && ch.pos.x < 1.95 && ch.pos.z > 1.85) return null; this.on[k] = !this.on[k]; if (k === 'door' || k === 'closet') this._fixed(); return this.on[k]; }
  tick(dt, camera) {
    const t = this.want(), k = 1 - Math.exp(-dt * 2.4); let d = 0; for (const n of KEY) { d = Math.max(d, Math.abs(t[n] - this.w[n])); this.w[n] += (t[n] - this.w[n]) * k; if (Math.abs(t[n] - this.w[n]) < 0.004) this.w[n] = t[n]; }
    const p = +this.on.pc; this.pcK += (p - this.pcK) * (1 - Math.exp(-dt * 6)); const q = +this.on.door; this.doorK += (q - this.doorK) * (1 - Math.exp(-dt * 3.5)); this.door.rotation.y = DOOR.open * this.doorK;
    this.closetK += (+this.on.closet - this.closetK) * (1 - Math.exp(-dt * 2.6)); this.wd.forEach((g, i) => { g.rotation.y = CLOSET.hinges[i][1] * CLOSET.open * this.closetK; }); for (const o of this.guts ?? []) o.visible = this.closetK > 0.004;
    const h = this.U.uHk; h.value += ((this.hi ? 1 : 0) - h.value) * (1 - Math.exp(-dt * 9)); for (const o of this.ceil) o.visible = camera.position.y < ROOM.height; this.apply(); const s = d < 0.004; const now = s && !this.settled; this.settled = s; return now; // vừa ổn định: chụp lại môi trường phản xạ
  }
  apply() { const w = this.w; this.U.uW.value.set(w.day, w.night, w.lamp, w.led); this.U.uGl.value.set(Math.min(1.25, w.lamp * 0.75 + (this.on.lamp ? 0.25 : 0)), Math.min(1.3, w.led), this.pcK); this.screen.color.setScalar(0.02 + this.pcK * 1.05); this.skyK.value = 1 - w.day / LIGHT.day.day; }
  /** Đồ vật dưới con trỏ: trong những món nằm sát nhau trên đường ngắm, ưu tiên món nhỏ (thỏ trên giường, đèn trên tủ). */
  pick(ray) { const v = new THREE.Vector3(), l = []; for (const h of this.hot) if (!h.box.containsPoint(ray.origin) && ray.intersectBox(h.box, v)) { const s = h.box.getSize(new THREE.Vector3()); l.push([v.distanceTo(ray.origin), s.x * s.y * s.z, h]); } if (!l.length) return null; const n = l.reduce((a, b) => (b[0] < a[0] ? b : a)); return l.filter(x => x[0] < n[0] + 1 || n[2].box.containsBox(x[2].box)).sort((a, b) => a[1] - b[1])[0][2]; }
  highlight(h) { this.hi = h; if (h) { this.U.uH0.value.copy(h.box.min); this.U.uH1.value.copy(h.box.max); } }
}

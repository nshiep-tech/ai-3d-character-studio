import * as THREE from 'three';
import { SoftSkin } from './SoftSkin.js';
/** Tên card cho thấy trình duyệt đang vẽ 3D bằng bộ xử lý, không có card đồ họa giúp. */
export const isSoftware = name => /basic render|swiftshader|llvmpipe|softpipe|software/i.test(name ?? '');
const V = () => new THREE.Vector3(), WHITE = new THREE.Color('#fff'), NONE = /ShadowMaterial/, DEPTHS = ['DEPTH_COMPONENT24', 'DEPTH24_STENCIL8', 'DEPTH_COMPONENT16', 'DEPTH_COMPONENT32F'];
/** Chế độ siêu nhẹ: lúc vẽ thì thay vật liệu bằng bản đơn giản rồi trả lại ngay, nên các phần khác không cần biết. Phòng đứng yên thì vẽ một lần rồi dùng lại. */
export class Lite {
  constructor(renderer) { this.r = renderer; this.map = new WeakMap(); this.skins = new WeakMap(); this.soft = new THREE.Group(); this.soft.name = 'soft'; this.soft.matrixWorldAutoUpdate = false; this.L = { uSun: { value: V() }, uUp: { value: V() }, uSc: { value: new THREE.Color() }, uAc: { value: new THREE.Color() } }; this.sun = V().set(-0.35, 0.72, 0.6).normalize(); this.sig = new Float64Array(0); this.hits = this.miss = 0;
    const c = document.createElement('canvas'); c.width = c.height = 64; const q = c.getContext('2d'), a = q.createRadialGradient(32, 32, 4, 32, 32, 31); a.addColorStop(0, 'rgba(60,34,40,.5)'); a.addColorStop(1, 'rgba(60,34,40,0)'); q.fillStyle = a; q.fillRect(0, 0, 64, 64);
    this.blob = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.85).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })); this.blob.visible = false; this.blob.renderOrder = 1; }
  /** Bản nhẹ của một vật liệu; null nghĩa là không vẽ. */
  of(m) {
    if (this.map.has(m)) return this.map.get(m); let l = m; const type = m.type;
    if (NONE.test(type) || m.isOutline) l = null; else if (m.userData.lite) l = m.userData.lite(); else if (m.isMToonMaterial) l = this.toon(m); else if (m.isMeshStandardMaterial) l = this.plain(m); this.map.set(m, l); return l;
  }
  basic(m, key, vert, vars, frag, uniforms) {
    const l = new THREE.MeshBasicMaterial({ map: m.map, side: m.side, transparent: m.transparent, opacity: m.opacity, alphaTest: m.alphaTest, depthWrite: m.depthWrite, vertexColors: m.vertexColors }); l.name = m.name; l.color = m.color; l.customProgramCacheKey = () => 'lite-' + key;
    l.onBeforeCompile = s => { Object.assign(s.uniforms, this.L, uniforms); s.vertexShader = `uniform vec3 uSun, uUp, uSc, uAc;\n${vars}\n` + s.vertexShader.replace('#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )', '#if 1').replace('#include <begin_vertex>', `#include <begin_vertex>\nvec3 n_ = normalize(transformedNormal); ${vert}`); s.fragmentShader = `${vars}\n${frag[0]}\n` + s.fragmentShader.replace('#include <alphatest_fragment>', `${frag[1]}\n#include <alphatest_fragment>\n${frag[2] ?? ''}`); }; return l;
  }
  plain(m) { return this.basic(m, 'plain', 'vLi = uAc * (.72 + .28 * dot(n_, uUp)) + uSc * max(dot(n_, uSun), 0.);', 'varying vec3 vLi;', ['uniform vec3 uEm;', '', 'diffuseColor.rgb = diffuseColor.rgb * vLi + uEm;'], { uEm: { value: m.emissive.clone().multiplyScalar(m.emissiveIntensity) } }); }
  toon(m) {
    const p = m.userData.paint, U = { uSh: m.uniforms.shadeColorFactor, uLi: m.uniforms.litFactor, ...p?.[2] }, cut = m.alphaTest || m.uniforms.alphaTest?.value || 0, l = this.basic(m, `toon-${m.name}-${!!p}-${!!m.userData.soft}`, 'vD = dot(n_, uSun); vLc = uSc + uAc; vAc = uAc;', 'varying float vD; varying vec3 vLc, vAc;', [`uniform vec3 uSh, uLi;\n${p?.[0] ?? ''}`, p ? p[1].replaceAll('UVX', 'vMapUv') : '', `diffuseColor.rgb *= mix(uSh * mix(vAc, vLc, .55), uLi * vLc, smoothstep(${m.userData.soft ? '-1.6, .7' : m.name === 'face' ? '-.35, -.15' : '-.06, .1'}, vD));`], U);
    l.color = new THREE.Color('#fff'); l.alphaTest = cut; return l;
  }
  /** Màu đèn của nhân vật: lấy từ đèn chính và ánh sáng trời đang có. */
  lights(light) { const k = this.L, i = light.key.intensity; k.uSc.value.copy(light.key.color).lerp(WHITE, 0.45).multiplyScalar(0.44 + i * 0.022); k.uAc.value.copy(light.hemi.color).lerp(WHITE, 0.45).multiplyScalar(0.05 + light.hemi.intensity * 0.12); }
  swap(scene) { const was = this.was = [], add = []; scene.traverseVisible(o => { if (!o.isMesh || !o.material) return; if (o.isReflector) { was.push([o, null]); return; } if (Array.isArray(o.material)) { was.push([o, o.material]); o.material = o.material.map(m => this.of(m) ?? m); return; } const l = this.of(o.material); if (l && o.isSkinnedMesh && o.geometry.attributes.normal && o.geometry.attributes.skinWeight) { let k = this.skins.get(o); if (!k) this.skins.set(o, k = new SoftSkin(o)); k.update(); k.mesh.material = l; l.opacity = o.material.opacity; add.push(k.mesh); was.push([o, null]); return; } if (l === o.material) return; was.push([o, l && o.material]); if (l) { l.opacity = o.material.opacity; o.material = l; } }); for (const [o, m] of was) if (!m) o.visible = false; this.soft.children = add; for (const m of add) m.parent = this.soft; if (this.soft.parent !== scene) scene.add(this.soft); }
  back() { for (const [o, m] of this.was) if (m) o.material = m; else o.visible = true; this.soft.children = []; }
  aim(camera) { camera.updateMatrixWorld(); this.L.uSun.value.copy(this.sun).transformDirection(camera.matrixWorldInverse); this.L.uUp.value.set(0, 1, 0).transformDirection(camera.matrixWorldInverse); }
  /** Dấu vết của phần đứng yên; khác lần trước thì phải vẽ lại phòng. */
  same(room, camera, extra) {
    const a = []; for (const e of camera.matrixWorld.elements) a.push(e); a.push(camera.fov, camera.aspect, camera.view?.offsetX ?? 0, camera.view?.offsetY ?? 0, this.r.domElement.width, this.r.domElement.height, ...extra); room.traverse(o => { if (!o.isMesh) return; const e = o.matrixWorld.elements; a.push(o.visible ? e[0] + e[2] * 3 + e[5] * 5 + e[10] * 7 : 0, e[12], e[13], e[14]); });
    const b = this.sig; let ok = a.length === b.length; for (let i = 0; ok && i < a.length; i++) if (Math.abs(a[i] - b[i]) > 2e-4) ok = false; if (!ok) this.sig = Float64Array.from(a); return ok;
  }
  render(scene, camera, room, light) {
    const r = this.r; this.lights(light); this.aim(camera); scene.updateMatrixWorld(); room.prepare?.(r); this.swap(scene);
    try {
      const g = room.group, c = light.sig?.() ?? [], hit = this.keep !== false && this.same(g, camera, [...(room.sig?.() ?? []), ...c, this.L.uSc.value.r, this.L.uAc.value.b]); if (this.keep === false) { r.render(scene, camera); return; }
      const others = scene.children.filter(o => o !== g && o.visible && !o.isLight), bg = scene.background;
      if (!hit || !this.fb) { this.miss++; for (const o of others) o.visible = false; r.render(scene, camera); for (const o of others) o.visible = true; this._copy(true); } else { this.hits++; this._copy(false); }
      g.visible = false; scene.background = null; r.autoClear = false; try { r.render(scene, camera); } finally { r.autoClear = true; g.visible = true; scene.background = bg; }
    } finally { this.back(); }
  }
  /** Chép màu và độ sâu giữa màn hình và bản lưu. Lúc lấy ra phải xoá màn trước, nếu không trình duyệt xoá mất phần vừa chép ở lệnh vẽ đầu tiên của khung. Máy không cho chép thì bỏ, vẽ đầy đủ mỗi khung. */
  _copy(save) {
    const r = this.r, gl = r.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
    if (save && (!this.fb || this.fb.w !== w || this.fb.h !== h)) { this._free(); this._make(gl, w, h); r.resetState(); if (!this.fb) { this.keep = false; return; } }
    gl.disable(gl.SCISSOR_TEST); if (!save) { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); } gl.bindFramebuffer(gl.READ_FRAMEBUFFER, save ? null : this.fb.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, save ? this.fb.f : null); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, null); r.resetState();
  }
  _make(gl, w, h) {
    if (gl.getParameter(gl.SAMPLES) > 0) return; while (gl.getError());
    for (const d of DEPTHS) { const f = gl.createFramebuffer(), c = gl.createRenderbuffer(), z = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, c); gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA8, w, h); gl.bindRenderbuffer(gl.RENDERBUFFER, z); gl.renderbufferStorage(gl.RENDERBUFFER, gl[d], w, h); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, c); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, d === 'DEPTH24_STENCIL8' ? gl.DEPTH_STENCIL_ATTACHMENT : gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, z);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, f); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null); if (!gl.getError()) gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST); else { gl.deleteFramebuffer(f); gl.deleteRenderbuffer(c); gl.deleteRenderbuffer(z); continue; }
      if (!gl.getError()) { this.fb = { f, c, z, w, h, d }; break; } gl.deleteFramebuffer(f); gl.deleteRenderbuffer(c); gl.deleteRenderbuffer(z); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  _free() { const b = this.fb, gl = this.r.getContext(); if (b) { gl.deleteFramebuffer(b.f); gl.deleteRenderbuffer(b.c); gl.deleteRenderbuffer(b.z); } this.fb = null; this.sig = new Float64Array(0); }
}

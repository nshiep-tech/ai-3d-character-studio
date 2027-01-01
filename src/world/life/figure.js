// Người ở xa: cả làng gộp trong một lượt vẽ, dáng đơn giản nhưng đúng màu tóc, áo, váy quần, đúng tư thế đi, đứng, ngồi.
// Nhờ vậy ai trong tầm mắt cũng luôn hiện, tới gần mới đổi sang nhân vật đầy đủ.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { frame } from './forms.js';
const MAX = 110, SKIN = 0, HAIR = 1, TOP = 2, LOW = 3, SHOE = 4, FACE = 5;
/** kind: 0 chung, 1 chỉ tóc dài và váy, 2 chỉ tóc ngắn và quần. limb: 0 thân, ±1 chân, ±2 tay. */
function shape() {
  const parts = [], add = (g, part, limb = 0, kind = 0) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); const n = g.attributes.position.count; g.setAttribute('aKind', new THREE.BufferAttribute(new Float32Array(n * 3).map((_, i) => [part, limb, kind][i % 3]), 3)); parts.push(g); };
  const lathe = (pts, n = 10, sx = 1, sz = 1) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), n).scale(sx, 1, sz), ball = (r, x, y, z, a = 8, b = 6, sy = 1) => new THREE.SphereGeometry(r, a, b).scale(1, sy, 1).translate(x, y, z), tube = (r0, r1, h, x, y, z = 0) => new THREE.CylinderGeometry(r0, r1, h, 5, 1, true).translate(x, y, z);
  add(ball(0.098, 0, 1.475, 0.008, 9, 7, 1.18), SKIN); add(tube(0.034, 0.04, 0.12, 0, 1.345), SKIN);
  for (const s of [-1, 1]) add(ball(0.017, s * 0.036, 1.468, 0.094, 4, 3, 1.5), FACE);
  add(new THREE.SphereGeometry(0.117, 10, 4, 0, Math.PI * 2, 0, Math.PI * 0.42).scale(1, 1.2, 1.05).translate(0, 1.487, -0.006), HAIR); // chỏm tóc và mái
  add(new THREE.SphereGeometry(0.116, 6, 5, Math.PI, Math.PI, 0, Math.PI * 0.72).scale(1, 1.2, 1.08).translate(0, 1.487, -0.004), HAIR);
  add(new THREE.CylinderGeometry(0.112, 0.085, 0.36, 6, 1, true, Math.PI * 0.55, Math.PI * 0.9).scale(1, 1, 0.92).translate(0, 1.33, -0.012), HAIR, 0, 1);
  add(lathe([[0.04, 1.33], [0.105, 1.3], [0.138, 1.23], [0.125, 1.1], [0.108, 1.0], [0.118, 0.93]], 8, 1.12, 0.72), TOP);
  for (const s of [-1, 1]) {
    add(tube(0.045, 0.036, 0.26, s * 0.175, 1.16), TOP, s * 2); add(tube(0.031, 0.024, 0.25, s * 0.18, 0.92), SKIN, s * 2); add(ball(0.033, s * 0.18, 0.78, 0, 4, 3), SKIN, s * 2);
    add(tube(0.062, 0.043, 0.78, s * 0.066, 0.49), SKIN, s, 1); add(tube(0.082, 0.062, 0.84, s * 0.07, 0.53), LOW, s, 2);
    add(new THREE.BoxGeometry(0.075, 0.075, 0.2).translate(s * 0.066, 0.045, 0.03), SHOE, s);
  }
  add(lathe([[0.112, 0.99], [0.15, 0.88], [0.205, 0.62]], 9, 1, 0.82), LOW, 0, 1); add(lathe([[0.112, 0.99], [0.135, 0.9], [0.11, 0.84]], 7, 1.05, 0.78), LOW, 0, 2);
  add(new THREE.ConeGeometry(0.235, 0.18, 12, 1, true).translate(0, 1.66, 0), 6); // nón lá
  return mergeGeometries(parts);
}
const VERT = `attribute vec3 aKind; attribute vec3 iHair, iTop, iLow; attribute vec4 iPose; varying vec3 vTint;
vec3 bend(vec3 p, float a, float y) { float s = sin(a), c = cos(a), v = p.y - y; return vec3(p.x, y + v * c + p.z * s, p.z * c - v * s); }`;
// iPose: nhịp chân, độ vung, ngồi (0 đứng, 1 ghế, 2 đất), nam
const MOVE = `vec3 transformed = position; { float part = aKind.x, limb = aKind.y, kind = aKind.z, male = mod(iPose.w, 2.); if (part > 5.5 && iPose.w < 1.5) transformed = vec3(0., 1., 0.);
  if (kind > .5 && abs(kind - 1. - male) > .5) transformed = vec3(0., 1., 0.);
  float side = sign(limb), sw = sin(iPose.x) * iPose.y * side;
  if (abs(limb) > 1.5) transformed = bend(transformed, -sw * .7 + (iPose.z > .5 ? .5 : 0.), 1.27);
  else if (abs(limb) > .5) { if (iPose.z > .5) { float k = iPose.z > 1.5 ? .1 : .48; if (transformed.y < k && iPose.z < 1.5) { transformed.y += .02; transformed.z += .4; } else { float q = .9 - transformed.y; transformed.z += iPose.z > 1.5 ? q * .75 : min(q, .42); transformed.y = .9 - q * (iPose.z > 1.5 ? .06 : .1) ; } } else transformed = bend(transformed, sw, .92); }
  else if (part > 2.5 && part < 3.5 && iPose.z > .5 && transformed.y < .86) { transformed.z += (.88 - transformed.y) * .9; transformed.y = .86 - (.86 - transformed.y) * .25; }
  transformed.y += abs(sin(iPose.x)) * iPose.y * .035;
  vTint = part < .5 ? (abs(limb) > .5 && abs(limb) < 1.5 && position.y < .47 ? vec3(.10, .05, .06) : vec3(.96, .72, .60)) : part < 1.5 ? iHair : part < 2.5 ? iTop : part < 3.5 ? iLow : part > 5.5 ? vec3(.86, .74, .46) : part < 4.5 ? vec3(.12, .11, .16) : vec3(.10, .07, .12); }`;
export class Figures {
  constructor(parent) {
    const g = shape(), n = this.n = MAX, inst = (k, s) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; }; this.hair = inst('iHair', 3); this.top = inst('iTop', 3); this.low = inst('iLow', 3); this.pose = inst('iPose', 4);
    const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT).replace('#include <begin_vertex>', MOVE); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTint;').replace('#include <color_fragment>', 'diffuseColor.rgb *= vTint;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vTint * .3;'); }; m.customProgramCacheKey = () => 'nguoi-o-xa';
    this.mesh = new THREE.InstancedMesh(g, m, n); this.mesh.frustumCulled = false; this.mesh.count = 0; this.mesh.name = 'người ở xa'; this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); parent.add(this.mesh); this.look = new WeakMap(); this.o = new THREE.Object3D(); this.k = 0;
  }
  begin() { this.k = 0; }
  put(f, x, y, z, h, phase, swing, sit) {
    const k = this.k; if (k >= this.n) return; this.k++; let L = this.look.get(f); if (!L) { const w = f.wear, c = q => new THREE.Color(q); this.look.set(f, L = { hair: c(w.hairC ?? '#3a2a24'), top: c(w.topC ?? w.shirt ?? '#ffffff'), low: c(w.skirt ?? '#3b4a78'), size: frame(f).size, man: (f.sex === 'm' || f.wear.legs === 'pants' ? 1 : 0) + (f.gear?.includes('nonla') ? 2 : 0) }); }
    const o = this.o; o.position.set(x, y - (sit === 1 ? 0.42 : sit === 2 ? 0.78 : 0) * L.size, z); o.rotation.y = h; o.scale.setScalar(L.size); o.updateMatrix(); this.mesh.setMatrixAt(k, o.matrix); L.hair.toArray(this.hair.array, k * 3); L.top.toArray(this.top.array, k * 3); L.low.toArray(this.low.array, k * 3); this.pose.array.set([phase, swing, sit, L.man], k * 4);
  }
  end() { this.mesh.count = this.k; this.mesh.visible = this.k > 0; if (this.k) for (const a of [this.mesh.instanceMatrix, this.hair, this.top, this.low, this.pose]) a.needsUpdate = true; }
}

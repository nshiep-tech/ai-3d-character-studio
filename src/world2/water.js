// Mặt nước hồ trường và sông Cầu. Hồ soi cảnh thật bằng gương phẳng của World 1 (wet.js), sông soi hộp trời.
import * as THREE from 'three';
import { uTime } from '../world/anime.js';
import { WET, UNSEEN } from '../world/wet.js';
import { LAKE, RIVER, SIZE } from './plan.js';
const U = { uSun: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Color('#fff3dd') }, uDim: { value: 1 }, uTone: { value: 1 } };
function mat(lake) {
  return new THREE.ShaderMaterial({ transparent: true, fog: true, depthWrite: false, uniforms: Object.assign(THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uDeep: { value: new THREE.Color(lake ? '#1d5a5c' : '#3c7a72') }, uShal: { value: new THREE.Color(lake ? '#5f9a86' : '#8fae8c') } }]), U, { uT: uTime }, WET),
    vertexShader: `varying vec3 vW; varying float vE; attribute float edge;\n#include <fog_pars_vertex>\nvoid main() { vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vE = edge; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}`,
    fragmentShader: `uniform vec3 uDeep, uShal, uSun, uSunCol; uniform float uDim, uT, uRain; uniform samplerCube uSkyBox; uniform sampler2D uMirror; uniform mat4 uMirrorM; uniform vec2 uMirrorY; varying vec3 vW; varying float vE;
      #include <fog_pars_fragment>
      float h(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
      vec2 rings(vec2 p) { vec2 g = vec2(0.); for (int k = 0; k < 3; k++) { vec2 q = p * (1.3 + float(k) * .7) + float(k) * 7.3, i = floor(q), o = fract(q) - .5; float a = fract(uT * 1.1 + h(i + float(k) * 17.)), r = length(o), e = r - a * .46; g += o / max(r, .02) * sin(e * 50.) * smoothstep(.1, 0., abs(e)) * (1. - a) * smoothstep(.5, .36, r); } return g; }
      void main() { vec3 E = cameraPosition - vW; float far = length(E), px = far * .0016; vec3 v = E / far; vec2 q = vW.xz; q.y -= uT * ${lake ? '.02' : '.5'};
        vec2 sl = vec2(0.); float A = ${lake ? '.008' : '.04'}, k = 1.3; for (int i = 0; i < 6; i++) { float a = float(i) * 2.4 + .6; vec2 d = vec2(cos(a), sin(a)); sl += d * A * k * cos(dot(d, q + 1.4 * vec2(n(q * .5 + uT * .07), n(q * .5 + 9.))) * k + uT * sqrt(k) * 1.2 + a * 5.) * (1. - smoothstep(.12, .5, px * k)); A *= .6; k *= 1.6; }
        sl += rings(vW.xz) * .09 * uRain * smoothstep(40., 8., far); float calm = ${lake ? 'smoothstep(.35, .62, n(q * .05 + uT * .012))' : '1.'}; sl *= mix(.45, 1.25, calm);
        vec3 N = normalize(vec3(-sl.x, 1., -sl.y)), R = reflect(-v, N); R.y = abs(R.y) + .01; float fr = pow(1. - clamp(dot(v, N), 0., 1.), 3.);
        vec3 sky = textureCube(uSkyBox, vec3(-R.x, R.yz)).rgb; sky *= sky; ${lake ? `vec4 m = uMirrorM * vec4(vW, 1.); vec2 uv = m.xy / m.w + sl * vec2(.3, .5) * clamp(14. / far, .1, 1.); float ok = uMirrorY.y * smoothstep(.5, .05, abs(vW.y - uMirrorY.x)) * step(0., uv.x) * step(uv.x, 1.) * step(0., uv.y) * step(uv.y, 1.); vec3 mir = pow((texture2D(uMirror, uv).rgb * 2. + texture2D(uMirror, uv + vec2(0., .006)).rgb + texture2D(uMirror, uv - vec2(0., .006)).rgb) * .25, vec3(2.2)); sky = mix(sky, mir, ok);` : ''}
        vec3 body = mix(uShal, uDeep, smoothstep(0., .5, vE) * .85 + .15 * n(q * .3)) * uDim; vec3 c = mix(body, sky * vec3(.93, .98, .97), clamp(${lake ? '.50 + .5 * fr' : '.34 + .66 * fr'}, 0., 1.));
        float s = max(dot(R, normalize(uSun)), 0.); c += uSunCol * (smoothstep(.992, .998, s) * .7 + pow(s, 120.) * .2) * (.25 + .75 * uDim);
        float foam = smoothstep(.05, .0, vE + (n(q * 2.) - .5) * .04) * .35; c = mix(c, vec3(.9, .95, .9) * uDim, foam); gl_FragColor = vec4(c, ${lake ? '.97' : '.98'});
        #include <colorspace_fragment>
        #include <fog_fragment>
      }` });
}
export class Waters {
  constructor(scene) {
    { const [x0, x1] = LAKE.x, [z0, z1] = LAKE.z, g = new THREE.PlaneGeometry(x1 - x0 - 0.5, z1 - z0 - 0.5, 20, 14).rotateX(-Math.PI / 2), p = g.attributes.position, e = new Float32Array(p.count); for (let i = 0; i < p.count; i++) e[i] = Math.min((x1 - x0) / 2 - Math.abs(p.getX(i)), (z1 - z0) / 2 - Math.abs(p.getZ(i))) / 6; g.setAttribute('edge', new THREE.BufferAttribute(e, 1)); this.lake = new THREE.Mesh(g, mat(true)); this.lake.position.y = LAKE.level; this.lake.layers.set(UNSEEN); this.lake.name = 'hồ'; scene.add(this.lake); }
    { const p = [], e = [], ix = [], n = 6, S = []; for (let z = -SIZE; z <= SIZE; z += 12) S.push(z); S.forEach((z, j) => { const a = RIVER.half + 9; for (let i = 0; i <= n; i++) { const t = i / n * 2 - 1; p.push(RIVER.x(z) + t * a, RIVER.level, z); e.push(1 - Math.abs(t) ** 2 * 1); if (j < S.length - 1 && i < n) { const q = j * (n + 1) + i; ix.push(q, q + n + 1, q + 1, q + 1, q + n + 1, q + n + 2); } } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('edge', new THREE.Float32BufferAttribute(e, 1)); g.setIndex(ix); this.river = new THREE.Mesh(g, mat(false)); this.river.layers.set(UNSEEN); this.river.name = 'sông Cầu'; scene.add(this.river); }
  }
  set(t) { U.uSun.value.set(...t.dir).normalize(); U.uSunCol.value.set(t.sun); U.uDim.value = t.night ? 0.16 : t.rain ? 0.6 : 1; }
}

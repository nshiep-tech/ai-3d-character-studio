// Bầu trời, mây, nắng, sương xa và bốn thời điểm trong ngày.
import * as THREE from 'three';

export const TIMES = {
  dawn: { name: 'Bình minh', top: '#6f93d6', mid: '#b9c4ee', low: '#ffd2b8', cloud: '#ffe0d2', shade: '#b79ac4', sun: '#ffc9a0', sunI: 2.0, dir: [0.85, 0.22, 0.35], sky: '#cfd8ff', ground: '#b9a08f', hemi: 1.3, fog: '#e6cfd4', exp: 1.0, glow: 0.35 },
  day: { name: 'Ban ngày', top: '#2f73d8', mid: '#6fb1f2', low: '#d9f0ff', cloud: '#ffffff', shade: '#bcd0ee', sun: '#fff3dd', sunI: 2.6, dir: [0.45, 0.78, 0.44], sky: '#dcecff', ground: '#9fae86', hemi: 1.35, fog: '#cfe6fa', exp: 1.0, glow: 0 },
  sunset: { name: 'Hoàng hôn', top: '#40539c', mid: '#c2709a', low: '#ffae62', cloud: '#ffc08a', shade: '#8a5a8e', sun: '#ff9a4d', sunI: 2.5, dir: [-0.92, 0.16, 0.3], sky: '#ffc9b0', ground: '#8d6a6a', hemi: 1.1, fog: '#e2a58f', exp: 1.02, glow: 0.7 },
  dusk: { name: 'Chạng vạng', top: '#1c2a63', mid: '#4a519c', low: '#e2889a', cloud: '#a986b8', shade: '#48487c', sun: '#a9b6ff', sunI: 0.8, dir: [-0.6, 0.5, -0.4], sky: '#8f9ce0', ground: '#4d4a66', hemi: 1.25, fog: '#6b6798', exp: 1.05, glow: 1, night: true },
};

const FRAG = `uniform vec3 uTop, uMid, uLow, uCloud, uShade, uSunCol, uSun; uniform float uTime; varying vec3 vDir;
float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + 1.), f.x), f.y); }
float fbm(vec2 p) { float v = 0., a = .5; for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + 11.7; a *= .5; } return v; }
void main() {
  vec3 d = normalize(vDir); float y = max(d.y, 0.);
  vec3 c = mix(uLow, uMid, smoothstep(0., .22, y)); c = mix(c, uTop, smoothstep(.18, .75, y));
  float s = max(dot(d, normalize(uSun)), 0.); c += uSunCol * (pow(s, 900.) * 1.4 + pow(s, 12.) * .22);
  if (d.y > .015) { vec2 p = d.xz / (d.y + .16) * 1.25 + vec2(uTime * .004, 0.); float n = fbm(p * 1.4), k = smoothstep(.5, .74, n) * smoothstep(.015, .13, d.y);
    vec3 col = mix(uCloud, uShade, smoothstep(.58, .86, fbm(p * 1.4 + .22))); c = mix(c, col + uSunCol * pow(s, 6.) * .25, k * .93); }
  gl_FragColor = vec4(c, 1.);
  #include <colorspace_fragment>
}`;

export class Sky {
  constructor(scene, renderer) {
    this.scene = scene; this.renderer = renderer;
    const U = this.U = { uTime: { value: 0 }, uSun: { value: new THREE.Vector3() } }; for (const k of ['uTop', 'uMid', 'uLow', 'uCloud', 'uShade', 'uSunCol']) U[k] = { value: new THREE.Color() };
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, depthWrite: false, fog: false, vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: FRAG }));
    this.dome.renderOrder = -1; this.dome.frustumCulled = false; scene.add(this.dome);
    const sun = this.sun = new THREE.DirectionalLight(); sun.castShadow = true; sun.shadow.mapSize.setScalar(2048); Object.assign(sun.shadow.camera, { left: -28, right: 28, top: 28, bottom: -28, near: 1, far: 160 }); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.04;
    this.hemi = new THREE.HemisphereLight(); scene.add(sun, sun.target, this.hemi); scene.fog = new THREE.Fog('#ffffff', 90, 520);
    this.pm = new THREE.PMREMGenerator(renderer); this.env = new THREE.Scene(); this.env.add(this.dome.clone());
  }
  set(name) {
    const t = TIMES[name], U = this.U; this.name = name; this.t = t;
    for (const [k, v] of [['uTop', t.top], ['uMid', t.mid], ['uLow', t.low], ['uCloud', t.cloud], ['uShade', t.shade], ['uSunCol', t.sun]]) U[k].value.set(v);
    U.uSun.value.set(...t.dir).normalize(); this.sun.color.set(t.sun); this.sun.intensity = t.sunI; this.hemi.color.set(t.sky); this.hemi.groundColor.set(t.ground); this.base = t.hemi;
    this.scene.fog.color.set(t.fog); this.renderer.toneMappingExposure = t.exp;
    this.rt?.dispose(); this.rt = this.pm.fromScene(this.env, 0.02, 1, 2000); this.scene.environment = this.rt.texture;
  }
  /** indoor 0..1: trong nhà thì tăng ánh sáng tán xạ vì mái che mất nắng. */
  update(dt, camera, focus, indoor) {
    this.U.uTime.value += dt; this.dome.position.copy(camera.position);
    this.sun.target.position.set(Math.round(focus.x), focus.y, Math.round(focus.z)); this.sun.position.copy(this.U.uSun.value).multiplyScalar(70).add(this.sun.target.position);
    this.hemi.intensity = this.base * (1 + indoor * 0.7); this.scene.environmentIntensity = 0.45 + indoor * 0.35;
  }
}

// Chiều sâu: vẽ cảnh vào một tấm đệm có độ sâu, rồi làm tối nhẹ những chỗ khuất ánh sáng (góc tường, gầm mái, gốc cây, chân đồ vật). Hai bán kính: hẹp cho chỗ tiếp xúc, rộng cho gầm mái.
// Chỉ dùng trên máy tính. Chỗ khuất giữ sắc của chính vật (hoa hồng thì hồng đậm, cỏ thì xanh đậm), pha chút tím như bóng râm trong tranh.
import * as THREE from 'three';
const VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const VIEW = `uniform sampler2D tD; uniform mat4 uInv; uniform vec2 uPx; uniform vec2 uNF; varying vec2 vUv;
  float zOf(vec2 u) { float d = texture2D(tD, u).x; return uNF.x * uNF.y / (uNF.y - d * (uNF.y - uNF.x)); }
  vec3 at(vec2 u) { u = (floor(u / uPx) + .5) * uPx; vec4 p = uInv * vec4(u * 2. - 1., 0., 1.); vec3 r = p.xyz / p.w; return r / -r.z * zOf(u); }`;
const AO = `${VIEW} uniform float uK; const int N = 14;
  float ring(vec3 P, vec3 n, float R, float turn) { float s = 0., pr = clamp(R * uK / -P.z, .004, .12); for (int i = 0; i < N; i++) { float f = (float(i) + .5) / float(N), a = f * 23.5 + turn; vec2 o = vec2(cos(a), sin(a)) * f * pr; o.x *= uPx.x / uPx.y; vec3 v = at(vUv + o) - P; float d = length(v); s += max(0., dot(n, v / max(d, 1e-4)) - (.16 + .012 * min(-P.z, 40.))) * smoothstep(R * 1.6, R * .4, d); } return s / float(N); }
  void main() { float z = zOf(vUv); if (z > 90.) { gl_FragColor = vec4(1., z / 400., 0., 1.); return; } vec3 P = at(vUv), a = at(vUv + vec2(uPx.x, 0.)) - P, b = P - at(vUv - vec2(uPx.x, 0.)), c = at(vUv + vec2(0., uPx.y)) - P, d = P - at(vUv - vec2(0., uPx.y)); vec3 n = normalize(cross(abs(a.z) < abs(b.z) ? a : b, abs(c.z) < abs(d.z) ? c : d));
    float turn = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715)))) * 6.283, o = ring(P, n, .38, turn) * 1.15 + ring(P, n, 1.9, turn + 2.) * 1.25; gl_FragColor = vec4(1. - clamp(o, 0., 1.) * smoothstep(90., 40., z), z / 400., 0., 1.); }`;
const MIX = `uniform sampler2D tC, tA; uniform vec2 uHx; uniform float uAmt; uniform vec3 uInk; varying vec2 vUv;
  void main() { vec4 c = texture2D(tC, vUv); vec2 m = texture2D(tA, vUv).xy; float s = 0., w = 0.; for (int i = -2; i <= 2; i++) for (int j = -2; j <= 2; j++) { vec2 q = texture2D(tA, vUv + vec2(float(i), float(j)) * uHx).xy; float k = exp(-abs(q.y - m.y) / (.0012 + m.y * .03)); s += q.x * k; w += k; } float a = pow(s / w, 1.35);
    vec3 hue = c.rgb / max(max(c.r, max(c.g, c.b)), .01); gl_FragColor = vec4(c.rgb * mix(mix(uInk, hue * .62, .62), vec3(1.), mix(1., a, uAmt)), 1.); }`;
export class Depth {
  constructor(gl) {
    this.gl = gl; this.size = new THREE.Vector2(); this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; const raw = (fragmentShader, uniforms) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false }), V = v => ({ value: v });
    this.ao = raw(AO, { tD: V(null), uInv: V(new THREE.Matrix4()), uPx: V(new THREE.Vector2()), uNF: V(new THREE.Vector2()), uK: V(1) }); this.mix = raw(MIX, { tC: V(null), tA: V(null), uHx: V(new THREE.Vector2()), uAmt: V(0.85), uInk: V(new THREE.Color('#4a4470')) }); this.info = { calls: 0, triangles: 0 };
  }
  _fit() {
    const { x, y } = this.gl.getDrawingBufferSize(this.size); if (this.rt?.width === x && this.rt.height === y) return; this.dispose(); const d = new THREE.DepthTexture(x, y, THREE.UnsignedIntType);
    this.rt = new THREE.WebGLRenderTarget(x, y, { samples: 4, depthTexture: d, colorSpace: THREE.SRGBColorSpace }); this.rt.texture.internalFormat = 'RGBA8'; this.rt.isXRRenderTarget = true; // để three đổi màu y như khi vẽ thẳng ra màn hình
    const w = Math.ceil(x / 2), h = Math.ceil(y / 2); this.half = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, type: THREE.HalfFloatType, format: THREE.RGFormat }); this.ao.uniforms.tD.value = d; this.ao.uniforms.uPx.value.set(1 / x, 1 / y); this.mix.uniforms.tC.value = this.rt.texture; this.mix.uniforms.tA.value = this.half.texture; this.mix.uniforms.uHx.value.set(1 / w, 1 / h);
  }
  render(scene, camera) {
    const { gl } = this; this._fit(); gl.setRenderTarget(this.rt); gl.render(scene, camera); Object.assign(this.info, { calls: gl.info.render.calls + 2, triangles: gl.info.render.triangles }); const U = this.ao.uniforms; U.uInv.value.copy(camera.projectionMatrixInverse); U.uNF.value.set(camera.near, camera.far); U.uK.value = camera.projectionMatrix.elements[5] * 0.5;
    const auto = gl.shadowMap.autoUpdate; gl.shadowMap.autoUpdate = false; this.quad.material = this.ao; gl.setRenderTarget(this.half); gl.render(this.quad, this.cam); this.quad.material = this.mix; gl.setRenderTarget(null); gl.render(this.quad, this.cam); gl.shadowMap.autoUpdate = auto;
  }
  dispose() { this.rt?.depthTexture.dispose(); this.rt?.dispose(); this.half?.dispose(); this.rt = this.half = null; }
}

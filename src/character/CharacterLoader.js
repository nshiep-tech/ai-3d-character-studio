import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
/** Nạp nhân vật, nâng cấp vật liệu da, tóc, vải. Trả về { root, bones, clips, morphs, outfit, hair }. */
export async function loadCharacter(url, maskTex, onProgress) {
  const buf = await fetchBytes(url, onProgress); const g = await new GLTFLoader().parseAsync(buf, '');
  const longs = [], root = g.scene, bones = {}, morphs = [], outfit = { cShirt: { value: new THREE.Color() }, cSkirt: { value: new THREE.Color() }, mask: { value: maskTex } }, tint = { hair: { value: new THREE.Color('#1c1817') }, hairK: { value: 0 }, shoe: { value: new THREE.Color('#ffffff') }, shoeR: { value: 1 }, sole: { value: new THREE.Color('#eceae8') }, top: { value: new THREE.Color('#2f3950') }, over: { value: 0 }, frame: { value: new THREE.Color('#1f1f23') } }, hair = { cHair: null, kHair: null, uSway: { value: new THREE.Vector3() }, uTime: { value: 0 } };
  hair.cHair = tint.hair; hair.kHair = tint.hairK; outfit.tint = tint; root.name = 'character'; root.traverse(o => { if (o.isBone) bones[o.name.replace(/^Bip01_?/, '')] = o; if (!o.isMesh) return; o.castShadow = true; o.receiveShadow = !/lash|long|bow|badge/.test(o.material.name); o.frustumCulled = false; if (o.morphTargetDictionary) morphs.push(o); o.material = upgrade(o.material, outfit, hair); if (o.material.name === 'long') longs.push(o); });
  for (const o of longs) { const m = soft(o.material), c = new THREE.SkinnedMesh(o.geometry, m); c.bind(o.skeleton, o.bindMatrix); c.position.copy(o.position); c.quaternion.copy(o.quaternion); c.scale.copy(o.scale); c.frustumCulled = false; c.renderOrder = 5; o.parent.add(c); }
  return { root, bones, morphs, outfit, hair, tint, clips: g.animations };
}
export async function fetchBytes(url, onProgress) {
  const r = await fetch(url); if (!r.ok) throw new Error(`Không tải được nhân vật (HTTP ${r.status})`);
  const total = +r.headers.get('content-length') || 7.0e6; if (!r.body) return r.arrayBuffer();
  const rd = r.body.getReader(), parts = []; let n = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; onProgress?.(Math.min(1, n / total)); }
  const out = new Uint8Array(n); let k = 0; for (const p of parts) { out.set(p, k); k += p.length; } return out.buffer;
}
/** Lượt vẽ thứ hai cho rìa sợi tóc: mờ dần thay vì cắt cứng. */
function soft(src) { const m = src.clone(); m.onBeforeCompile = src.onBeforeCompile; m.customProgramCacheKey = () => 'long-hair-soft'; m.name = 'long-soft'; m.transparent = true; m.alphaTest = 0.03; m.depthWrite = false; m.depthFunc = THREE.LessDepth; return m; }
const SKIN = `float skinK = smoothstep(.10,.30,diffuseColor.r) * smoothstep(.02,.09,diffuseColor.r-diffuseColor.b);
  float sL = dot(reflectedLight.directDiffuse, vec3(.33)); reflectedLight.directDiffuse += skinK * diffuseColor.rgb * vec3(.07,.026,.020) * (1. - smoothstep(.0,.55,sL));`;
const skinPatch = s => { s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + SKIN); };
function upgrade(src, outfit, hair) {
  const n = src.name, P = o => new THREE.MeshPhysicalMaterial({ name: n, ...o });
  if (n === 'lash') return P({ map: src.map, side: THREE.DoubleSide, transparent: true, alphaTest: 0.08, depthWrite: false, roughness: 0.8, specularIntensity: 0.2 });
  if (n === 'badge') return P({ map: src.map, transparent: true, alphaTest: 0.3, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 });
  if (n === 'long') {
    const m = P({ map: src.map, side: THREE.DoubleSide, alphaTest: 0.5, roughness: 0.68, specularIntensity: 0.16, envMapIntensity: 0.5, sheen: 0.1, sheenRoughness: 0.4, sheenColor: '#7a6a62', color: '#dcd6d6' }); src.map.anisotropy = 8;
    m.onBeforeCompile = s => { Object.assign(s.uniforms, hair); // ngọn tóc đung đưa theo quán tính của đầu
      s.vertexShader = 'uniform vec3 uSway; uniform float uTime;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        float ht = uv.y * uv.y; transformed += uSway * ht; transformed.x += sin(uTime * 1.3 + position.x * 40.) * .0022 * ht; transformed.z += cos(uTime * 1.1 + position.x * 31.) * .0018 * ht;`);
      s.fragmentShader = 'uniform vec3 cHair; uniform float kHair;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb = mix(diffuseColor.rgb, cHair * clamp(dot(diffuseColor.rgb, vec3(.33)) * 46., .25, 2.2), kHair);').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { vec3 px = dFdx(vViewPosition), py = dFdy(vViewPosition); float a = dFdx(vMapUv.x), b = dFdy(vMapUv.x); vec3 T = px * b - py * a; float tl = length(T);
          if (tl > 1e-9) { T /= tl; vec3 V = normalize(vViewPosition), L = normalize(vec3(-.35, .85, .55)), H = normalize(L + V); float g = dot(diffuseColor.rgb, vec3(.33)), sh = (g - .012) * 6.;
            float t1 = dot(T, H) + sh * .25 - .06, t2 = dot(T, H) + sh * .4 + .10; float s1 = pow(max(0., 1. - t1 * t1), 90.), s2 = pow(max(0., 1. - t2 * t2), 22.);
            totalEmissiveRadiance += (vec3(.055, .052, .052) * s1 + vec3(.040, .029, .022) * s2) * clamp(g * 28., .15, 1.6); } }`); // ánh sợi tóc kiểu Kajiya-Kay
    };
    m.customProgramCacheKey = () => 'long-hair'; return m;
  }
  if (n === 'plaid' || n === 'bow') { const t = src.map; t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.needsUpdate = true;
    const m = P({ map: t, side: THREE.DoubleSide, roughness: n === 'bow' ? 0.62 : 0.86, sheen: 0.3, sheenRoughness: 0.7, specularIntensity: 0.35 }); m.sheenColor.set('#b9b8c4');
    m.onBeforeCompile = s => { s.uniforms.cSkirt = outfit.cSkirt; s.fragmentShader = 'uniform vec3 cSkirt;\n' + s.fragmentShader.replace('#include <map_fragment>', `vec4 pk = texture2D(map, vMapUv);
        diffuseColor.rgb = mix(cSkirt * (pk.r * 1.3) * (1. - .4 * pk.b), vec3(.72,.67,.62), pk.g * .60);${n === 'plaid' ? ` diffuseColor.rgb = mix(cSkirt * pk.r * 1.25, vec3(.74,.65,.57), pk.g * (.74 + .26 * pk.b));
        if (vMapUv.y > -7.) { float pf = fract(vMapUv.x * 2.), dp = 1. - vMapUv.y; diffuseColor.rgb *= mix(1., (.55 + .45 * smoothstep(.0, .16, pf)) * (1. - .72 * smoothstep(.80, .86, pf)), .55 + .45 * smoothstep(.0, 1.2, dp)) * (.70 + .30 * smoothstep(.0, .22, dp)) * 1.45; }` : ''}`); }; m.customProgramCacheKey = () => n; return m; }
  if (n === 'vest' || n === 'sock') { const m = P({ color: '#f1f1f6', roughness: 0.85, side: THREE.DoubleSide }); if (n === 'vest') m.color = outfit.cShirt.value; return m; }
  if (n === 'sole' || n === 'lace') { const m = P({ roughness: 0.72, specularIntensity: 0.35 }); if (n === 'sole') m.color = outfit.tint.sole.value; else m.color.set('#f4f2f0'); return m; }
  if (n === 'cuff') { const m = P({ roughness: 0.85, side: THREE.DoubleSide, specularIntensity: 0.4 }); m.color = outfit.cShirt.value; m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb *= .82;'); }; m.customProgramCacheKey = () => 'cuff'; return m; }
  if (n === 'metal') return P({ color: '#d9dbe0', roughness: 0.22, metalness: 1 });
  const m = P({ map: src.map, normalMap: src.normalMap, roughnessMap: src.roughnessMap, roughness: 1, metalness: 0 }); for (const t of [m.map, m.normalMap, m.roughnessMap]) if (t) t.anisotropy = 8;
  if (n === 'head' || n === 'legs') { Object.assign(m, { specularIntensity: n === 'head' ? 0.6 : 0.4, sheen: 0.24, sheenRoughness: 0.5 }); m.sheenColor.set('#ffd2c8'); m.normalScale.setScalar(0.8); if (n === 'legs') m.color.set('#f4f6f2'); m.onBeforeCompile = skinPatch; m.customProgramCacheKey = () => 'skin'; }
  if (n === 'shoes') { m.color = outfit.tint.shoe.value; m.onBeforeCompile = s => { s.uniforms.shoeR = outfit.tint.shoeR; s.fragmentShader = 'uniform float shoeR;\n' + s.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor *= shoeR;'); }; m.customProgramCacheKey = () => 'shoes'; }
  if (n === 'shirt') { m.sheen = 0.2; m.sheenRoughness = 0.8; m.sheenColor.set('#ffffff'); m.specularIntensity = 0.42; m.normalScale.setScalar(0.9);
    m.onBeforeCompile = s => { skinPatch(s); s.uniforms.oMask = outfit.mask; s.uniforms.cShirt = outfit.cShirt; s.uniforms.over = outfit.tint.over; s.uniforms.cTop = outfit.tint.top; s.vertexShader = 'varying vec3 vP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vP = position;'); s.fragmentShader = 'varying vec3 vP; uniform float over; uniform vec3 cTop; uniform sampler2D oMask; uniform vec3 cShirt;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n float om = texture2D(oMask, vMapUv).r; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * cShirt, om); diffuseColor.rgb *= mix(vec3(.95,1.02,1.0), vec3(1.), om); float ax = abs(vP.x); if (over > .5 && ax > .1 && (over > 1.5 ? ax < .5 : ax < mix(.14, .195, smoothstep(1.3, 1.45, vP.y)))) diffuseColor.rgb = cTop * .9;'); }; m.customProgramCacheKey = () => 'shirt'; }
  return m;
}

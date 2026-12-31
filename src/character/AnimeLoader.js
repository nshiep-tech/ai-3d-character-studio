import { ownMips } from '../core/Mips.js';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MToonMaterial } from '@pixiv/three-vrm-materials-mtoon';
import { VRMSpringBoneManager, VRMSpringBoneJoint, VRMSpringBoneCollider, VRMSpringBoneColliderShapeSphere } from '@pixiv/three-vrm-springbone';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { keepPixels } from '../world/life/far.js';
import { fetchBytes } from './CharacterLoader.js';
const C = v => new THREE.Color(v), U = v => ({ value: C(v) });
/** Màu khi khuất sáng của từng loại bề mặt: tạo hai mảng sáng tối kiểu anime. */
const SHADE = { face: '#ffe3dd', body: '#ffd9d1', eyewhite: '#dcd8e6', mouth: '#d8a3a3', iris: '#ffffff', eyehi: '#ffffff', eyeline: '#3a2028', lash: '#3a2028', brow: '#4a4358', tops: '#a7abc6', bow: '#a7abc6', skirt: '#8f93b4', shoes: '#8d7a80', clip: '#8a93b8' };
const FLAT = /iris|eyehi|eyewhite|eyeline|lash|brow|mouth/, CUT = /eyeline|lash|brow|iris|eyehi/;
/** Nạp nhân vật anime. Cùng giao diện với loadCharacter để phần điều khiển dùng chung. */
const sources = {}; // mỗi tệp mô hình một bản gốc
export async function loadAnime(url, onProgress, lite = null) { // lite: { hair, simple(geometry, tên) }: bản nhẹ cho cư dân
  const src = await (sources[url] ??= fetchBytes(url, onProgress).then(b => new GLTFLoader().parseAsync(b, '')).catch(e => { delete sources[url]; throw e; })), g = { scene: clone(src.scene), animations: [...src.animations] }, root = g.scene, // giữ bản gốc: mỗi người là một bản sao dùng chung lưới và ảnh
    bones = {}, morphs = [], sets = {}, aux = {}; root.name = 'character';
  const outfit = { cShirt: U('#fafaff'), cSkirt: U('#3b3e4c'), }, tint = { hair: U('#2b2a3a'), top: U('#2f3950'), shoe: U('#ffffff'), bow: U('#3b3e4c'), vest: { value: 1 } }, meshes = [];
  root.traverse(o => { if (o.isBone) bones[o.name.replace(/^Bip01_?/, '')] = o; if (o.isMesh) meshes.push(o); });
  for (const o of meshes.filter(o => o.material.name.startsWith('_'))) { aux[o.material.name.slice(1)] = o.material.map; o.removeFromParent(); }
  const bony = meshes.find(o => o.skeleton).skeleton; for (const o of meshes) if (o.skeleton && o.skeleton !== bony && o.skeleton.bones.every((b, i) => b === bony.bones[i])) o.bind(bony, o.bindMatrix); // clone tách mỗi lưới một bộ xương, gộp lại cho nhẹ
  if (aux.topmask) aux.topmask.colorSpace = THREE.NoColorSpace; let skirt = null;
  for (const o of meshes) {
    const n = o.material.name; if (n.startsWith('_')) continue; if (lite?.drop?.test(n) || lite?.plain && /^(bow|skirt|lash|clip)$/.test(n)) { o.removeFromParent(); continue; } if (lite?.beach && /^(bow|skirt|shoes)$/.test(n)) { o.removeFromParent(); continue; } const m = toon(n, lite?.map?.(n, o.material.map, o.geometry) ?? o.material.map, { outfit, tint, aux, lite }); o.material = m; o.frustumCulled = false; o.castShadow = !FLAT.test(n); o.receiveShadow = /body|tops|skirt|shoes/.test(n); if (CUT.test(n)) o.renderOrder = { eyeline: 3, lash: 4, brow: 5, iris: 1, eyehi: 2 }[n];
    const key = o.name.replace(/_[a-z]+$/, ''); if (lite) { if (/^(hair|clip)_/.test(key) && !key.endsWith(lite.hair)) { o.removeFromParent(); continue; } o.geometry = lite.simple(o.geometry, n); o.castShadow = /body|tops|skirt|hair$/.test(n); } (sets[key] ??= []).push(o); if (o.morphTargetDictionary) { if (n === 'skirt') skirt = o; else morphs.push(o); }
    if (!FLAT.test(n) && n !== 'clip' && !/^bang/.test(n)) { const w = { face: 0.0011, body: 0.0012, hair: 0.0013, hairback: 0.0012 }[n] ?? 0.0014, om = toon(n, m.map, { outfit, tint, aux, lite }); om.isOutline = true; om.side = THREE.BackSide; om.outlineWidthMode = 'worldCoordinates'; om.outlineWidthFactor = w; om.outlineColorFactor = C(n === 'face' || n === 'body' ? '#7a4038' : '#1a1826'); om.outlineLightingMixFactor = 0; const l = new THREE.SkinnedMesh(o.geometry, om); l.name = o.name + '_line'; l.bind(o.skeleton, o.bindMatrix); l.morphTargetInfluences = o.morphTargetInfluences; l.morphTargetDictionary = o.morphTargetDictionary; l.frustumCulled = false; l.userData.line = true; o.parent.add(l); sets[key].push(l); }
  }
  if (lite?.pants) { const b = sets.body?.[0] ?? sets.body_body?.[0], paint = { value: C('#3a4256') }; for (const line of [false, true]) { const m = toon('pants', null, { outfit, tint, aux, lite }); m.uniforms.litFactor = paint; m.uniforms.shadeColorFactor = tint.pantsShade ??= U('#22283a'); if (line) { m.isOutline = true; m.side = THREE.BackSide; m.outlineWidthMode = 'worldCoordinates'; m.outlineWidthFactor = 0.0014; m.outlineColorFactor = C('#1a1826'); m.outlineLightingMixFactor = 0; } const p = new THREE.SkinnedMesh(lite.pants(b.geometry), m); p.name = line ? 'pants_line' : 'pants_pants'; p.bind(b.skeleton, b.bindMatrix); p.frustumCulled = false; p.castShadow = p.receiveShadow = !line; p.userData.line = line; b.parent.add(p); (sets.pants ??= []).push(p); } tint.pants = paint; }
  for (const x of lite?.extra ?? []) { const b = sets.body?.[0] ?? sets.body_body?.[0]; for (const line of [false, true]) { const m = toon(x.name, null, { outfit, tint, aux, lite }); m.vertexColors = x.color; if (x.raw) m.ignoreVertexColor = false; m.uniforms.litFactor = x.raw ? { value: C('#ffffff') } : x.hair ? tint.hair : outfit.cShirt; if (!x.hair) m.uniforms.shadeColorFactor = tint.sleeve ??= U('#a7abc6'); else m.uniforms.shadeColorFactor = tint.hairShade ??= U('#1a1826'); m.parametricRimColorFactor = C(x.hair ? '#5a5f86' : '#2a2c38'); if (line) { m.isOutline = true; m.side = THREE.BackSide; m.outlineWidthMode = 'worldCoordinates'; m.outlineWidthFactor = 0.0013; m.outlineColorFactor = C('#1a1826'); m.outlineLightingMixFactor = 0; } const p = new THREE.SkinnedMesh(x.make(b.geometry, b.skeleton.bones.indexOf(bones.Head)), m); p.name = x.name + (line ? '_line' : ''); p.bind(b.skeleton, b.bindMatrix); p.frustumCulled = false; p.castShadow = p.receiveShadow = !line; p.userData.line = line; b.parent.add(p); (sets[x.name] ??= []).push(p); } }
  const phys = springs(root, root.getObjectByName('Anime')?.userData.springs ?? g.scene.children[0]?.userData.springs ?? []);
  return { root, bones, morphs, outfit, tint, sets, skirt, phys, clips: g.animations, anime: true, hair: { uSway: { value: new THREE.Vector3() }, uTime: { value: 0 } } };
}
function toon(n, map, { outfit, tint, aux, lite }) {
  if (lite) { keepPixels(map); keepPixels(aux?.topmask); } if (map) { map.anisotropy = 8; ownMips(map); } for (const k in aux ?? {}) if (aux[k]?.isTexture) ownMips(aux[k]); const hair = n === 'hair' || n === 'hairback';
  const m = new MToonMaterial({ name: n, map, shadeMultiplyTexture: map, color: C({ eyeline: '#4a2a30', lash: '#4a2a30', brow: '#5a5168', body: '#fff6f3' }[n] ?? '#ffffff'), shadeColorFactor: C(SHADE[n] ?? '#9aa'), shadingToonyFactor: n === 'face' ? 0.92 : 0.86, shadingShiftFactor: n === 'face' ? 0.12 : n === 'body' ? 0.06 : -0.04, giEqualizationFactor: 0.9, side: THREE.DoubleSide, alphaTest: /skirt|tops|hairback|bang/.test(n) ? 0.5 : 0, transparent: CUT.test(n), depthWrite: !CUT.test(n), transparentWithZWrite: false });
  m.name = n; m.customProgramCacheKey = () => `anime-${n}-${m.isOutline}-${m.outlineWidthMode}`; m.parametricRimColorFactor = C(hair ? '#5a5f86' : /face|body/.test(n) ? '#3a2422' : '#2a2c38'); m.parametricRimFresnelPowerFactor = hair ? 4 : 6; m.parametricRimLiftFactor = 0; m.rimLightingMixFactor = 1; if (FLAT.test(n)) m.parametricRimColorFactor = C('#000');
  if (hair) { m.uniforms.litFactor = tint.hair; m.uniforms.shadeColorFactor = tint.hairShade ??= U('#1a1826'); if (aux.hairspe && n === 'hair') { m.emissiveMap = aux.hairspe; m.emissive = C('#9aa0c8'); m.emissiveIntensity = 0.42; } }
  // nhuộm màu ngay trong shader: áo len, sơ mi, váy kẻ, nơ, giày
  const paint = {
    tops: ['uniform sampler2D mTop; uniform vec3 cTop; uniform vec3 cShirt; uniform float kVest;', '{ float k = texture2D(mTop, UVX).r; vec3 g = diffuseColor.rgb; float l = g.r; diffuseColor.rgb = mix(g * cShirt, mix(cShirt * clamp(.70 + l * .95, 0., 1.04), cTop * (l * 3.4 + .12), kVest), k); }', { mTop: { value: aux.topmask }, cTop: tint.top, cShirt: outfit.cShirt, kVest: tint.vest }],
    skirt: ['uniform vec3 cSkirt; uniform vec3 cLine; uniform float kPlaid;', '{ vec4 k = texture2D(map, UVX); diffuseColor.rgb = mix(cSkirt * (k.r * 1.9 + .18), cLine, k.g * kPlaid); }', { cSkirt: outfit.cSkirt, cLine: tint.line ??= { value: new THREE.Color().setRGB(0.7, 0.68, 0.72) }, kPlaid: tint.plaid ??= { value: lite?.plainSkirt ? .05 : .62 } }],
    bow: ['uniform vec3 cSkirt;', '{ float l = diffuseColor.r; diffuseColor.rgb = cSkirt * (l * 1.35 + .10); }', { cSkirt: tint.bow }],
    shoes: ['uniform vec3 cShoe;', 'diffuseColor.rgb *= cShoe;', { cShoe: tint.shoe }],
    brow: lite?.brow && ['uniform vec3 cBrow;', 'diffuseColor.rgb = cBrow;', { cBrow: tint.brow ??= U('#444') }],
  }[n];
  if (paint && n === 'brow') m.customProgramCacheKey = () => `anime-brow-dyed-${m.isOutline}`;
  if (paint) { Object.defineProperty(m.userData, 'paint', { value: paint, enumerable: false }); const prev = m.onBeforeCompile; if (n === 'skirt') map.colorSpace = THREE.NoColorSpace;
    m.onBeforeCompile = (s, r) => { prev?.call(m, s, r); Object.assign(s.uniforms, paint[2]);
      s.fragmentShader = paint[0] + '\n' + s.fragmentShader.replace('#include <alphatest_fragment>', `${paint[1].replaceAll('UVX', 'mapUv')}\n vec3 painted = diffuseColor.rgb;\n#include <alphatest_fragment>`).replace(/material\.shadeColor = shadeColorFactor;[\s\S]*?#endif/, 'material.shadeColor = shadeColorFactor * painted;'); }; }
  return m;
}
/** Xương lò xo cho tóc và váy. Mỗi kiểu tóc một bộ, chỉ tính bộ đang dùng. */
function springs(root, data) {
  const sets = {}, by = n => root.getObjectByName(THREE.PropertyBinding.sanitizeNodeName(n));
  for (const d of data) {
    const M = sets[d.set.replace('_', '')] = new VRMSpringBoneManager(), cols = d.colliders.map(g => ({ name: '', colliders: g.map(([n, [x, y, z], r]) => { const c = new VRMSpringBoneCollider(new VRMSpringBoneColliderShapeSphere({ offset: new THREE.Vector3(x, y, z), radius: r })); by(n)?.add(c); return c; }) }));
    for (const r of d.roots) { const skirt = /Skirt/.test(r.root); let b = by(r.root); while (b) { const c = b.children.find(x => x.isBone) ?? null; M.addJoint(new VRMSpringBoneJoint(b, c, { hitRadius: r.r, stiffness: skirt ? r.stiff * 2.2 : r.stiff * 1.6, gravityPower: skirt ? 0 : 0.04, gravityDir: new THREE.Vector3(0, -1, 0), dragForce: skirt ? 0.35 : r.drag }, r.col.map(i => cols[i]))); b = c; } }
  }
  root.updateMatrixWorld(true); for (const k in sets) { sets[k].setInitState(); }
  return { sets, on: 'long', skirt: ['L', 'R'].flatMap(s => ['Front', 'Side', 'Back'].map(k => by(`J_Sec_${s}_Skirt${k}`))).filter(Boolean),
    update(dt) { const m = this.sets[this.on]; if (!m || this.rest) return; if (dt > 0) m.update(Math.min(dt, 1 / 30)); }, reset() { for (const k in this.sets) this.sets[k].reset(); } };
}

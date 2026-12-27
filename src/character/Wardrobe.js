import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { ANIME } from './Look.js';
/** Danh mục đồ. Mỗi mục: [mã, tên]. */
const REAL = {
  hair: [['long', 'Tóc dài'], ['bob', 'Tóc ngắn'], ['pony', 'Buộc đuôi ngựa']],
  top: [['shirt', 'Sơ mi'], ['vest', 'Áo len gi-lê'], ['jacket', 'Áo khoác']],
  bottom: [['skirt', 'Váy xếp ly'], ['longskirt', 'Váy dài'], ['pants', 'Quần dài']],
  glasses: [['none', 'Không kính'], ['round', 'Kính tròn'], ['square', 'Kính vuông']],
  shoes: [['sneaker', 'Giày thể thao'], ['loafer', 'Giày lười']], bow: [['on', 'Có nơ'], ['off', 'Bỏ nơ']],
};
/** Đồ của nhân vật anime. */
const TOON = {
  who: [['linh', 'Linh'], ['ngoc', 'Ngọc'], ['han', 'Hân']],
  hair: [['long', 'Tóc dài'], ['bob', 'Tóc ngắn'], ['pony', 'Hai bím']], top: [['vest', 'Áo len gi-lê'], ['shirt', 'Sơ mi']], bottom: [['skirt', 'Váy xếp ly'], ['longskirt', 'Váy dài']],
  glasses: REAL.glasses, shoes: [['loafer', 'Giày lười']], bow: REAL.bow,
};
export const WEAR = ANIME ? TOON : REAL;
export const COLORS = {
  hairC: ANIME ? [['#2e2c42', 'Đen xanh'], ['#6b4636', 'Nâu'], ['#b98a5e', 'Vàng nâu'], ['#8c3347', 'Rượu vang'], ['#b9bdd6', 'Bạc'], ['#d98fa6', 'Hồng']] : [['#1c1817', 'Đen'], ['#4a2f22', 'Nâu'], ['#7a4a2c', 'Hạt dẻ'], ['#5b2430', 'Rượu vang'], ['#8d8a90', 'Khói']],
  topC: [['#2f3950', 'Xanh navy'], ['#d8cbb6', 'Be'], ['#7a3038', 'Đỏ đô'], ['#5d7460', 'Xanh rêu'], ['#8b8f98', 'Xám']],
  shoeC: [['#ffffff', 'Trắng'], ['#2c2a2c', 'Đen'], ['#7a4b30', 'Nâu'], ['#e7a9b4', 'Hồng'], ['#5b7fb0', 'Xanh']],
  frameC: [['#1f1f23', 'Đen'], ['#b08d4a', 'Vàng'], ['#8a4b35', 'Đồi mồi']],
};
export const SHIRTS = [['#fafaff', 'Trắng'], ['#d6e4f7', 'Xanh nhạt'], ['#fbeee0', 'Kem'], ['#f8dfe2', 'Hồng phấn']], SKIRTS = [['#3b3e4c', 'Xanh navy'], ['#5a1f2b', 'Đỏ rượu'], ['#1f4036', 'Xanh rêu'], ['#3c3d45', 'Xám than']];
export const DEFAULT = ANIME ? { who: 'linh', hair: 'long', top: 'vest', bottom: 'skirt', glasses: 'none', shoes: 'loafer', bow: 'on', hairC: '#2e2c42', topC: '#2f3950', shoeC: '#ffffff', frameC: '#1f1f23' } : { hair: 'long', top: 'shirt', bottom: 'skirt', glasses: 'none', shoes: 'sneaker', bow: 'on', hairC: '#1c1817', topC: '#2f3950', shoeC: '#ffffff', frameC: '#1f1f23' };
/** Chỉ giữ lựa chọn có trong danh mục. */
export function validWear(o) { const r = { ...DEFAULT }; for (const k in WEAR) if (WEAR[k].some(v => v[0] === o?.[k])) r[k] = o[k]; for (const k in COLORS) if (COLORS[k].some(v => v[0] === o?.[k])) r[k] = o[k]; return r; }
const NEED = { hair: ['bob', 'pony'], top: ['vest', 'jacket'], bottom: ['longskirt', 'pants'], glasses: ['round', 'square'] };
export const needsFile = w => Object.keys(NEED).some(k => NEED[k].includes(w[k]));
/** Tủ đồ: hiện hoặc ẩn từng món; món ngoài bộ mặc định nằm trong tu-do.glb, chỉ tải khi cần. */
export class Wardrobe {
  constructor(asset, url) {
    this.a = asset; this.url = url; this.parts = {}; this.extra = {}; this.u = asset.tint; this.now = { ...DEFAULT }; this.job = 0;
    asset.root.traverse(o => { if (o.isMesh) (this.parts[o.material.name] ??= []).push(o); });
  }
  async _load() {
    return this.loading ??= (async () => {
      const g = await new GLTFLoader().loadAsync(this.url), hair = this.parts.long[0], soft = this.parts['long-soft'][0], host = hair.parent, plaid = this.parts.plaid[0].material, B = {}; hair.skeleton.bones.forEach(b => { B[b.name] = b; });
      const list = []; g.scene.traverse(o => { if (o.isSkinnedMesh) list.push(o); });
      for (const o of list) {
        const n = o.material.name.replace(/[._]\d+$/, ''), bones = o.skeleton.bones.map(b => B[b.name]); if (bones.some(b => !b)) throw new Error('Tủ đồ không khớp khung xương');
        const sk = new THREE.Skeleton(bones, o.skeleton.boneInverses), mats = n === 'hairX' ? [hair.material, soft.material] : [n === 'plaid' ? plaid : this._mat(n)];
        for (const m of mats) { const c = new THREE.SkinnedMesh(o.geometry, m); c.bind(sk, o.bindMatrix); c.position.copy(o.position); c.quaternion.copy(o.quaternion); c.scale.copy(o.scale); c.frustumCulled = false; c.castShadow = !/soft|lens/.test(m.name); c.receiveShadow = !/long|lens|frame/.test(m.name); if (m === soft.material) c.renderOrder = 5; c.visible = false; host.add(c); (this.extra[o.name.replace(/[._]?\d+$/, '')] ??= []).push(c); }
      }
    })().catch(e => { this.loading = null; throw e; });
  }
  _mat(n) {
    const u = this.u, P = o => new THREE.MeshPhysicalMaterial({ name: n, ...o });
    if (n === 'lens') return P({ color: '#eef4ff', transparent: true, opacity: 0.12, roughness: 0.03, specularIntensity: 1, envMapIntensity: 1.6, depthWrite: false, side: THREE.DoubleSide });
    if (n === 'frame') { const m = P({ roughness: 0.3, metalness: 0.25, clearcoat: 0.6 }); m.color = u.frame.value; return m; }
    if (n === 'metalB') return P({ color: '#c9a765', roughness: 0.3, metalness: 0.9 });
    if (n === 'tie') { const m = P({ roughness: 0.8 }); m.color = this.a.outfit.cSkirt.value; return m; }
    // vải may: UV = khoảng cách (m) tới mép cổ và mép tay/gấu, cắt mép mượt trong shader, viền bo gân
    const knit = n === 'knit', m = P({ roughness: 0.92, side: THREE.DoubleSide, sheen: 0.35, sheenRoughness: 0.7, specularIntensity: 0.25, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -12 }); m.color = n === 'pants' ? this.a.outfit.cSkirt.value : u.top.value; m.sheenColor.set('#8f8f99'); m.defines = { USE_UV: '' };
    m.onBeforeCompile = s => { s.vertexShader = 'varying vec3 vP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vP = position;'); s.fragmentShader = 'varying vec3 vP;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      float dN = vUv.x - .5, dE = vUv.y - .5, dM = min(dN, dE); if (dM < 0.) discard; float edge = 1. - smoothstep(.0, .0015, abs(dM - ${knit ? '.022' : '.014'})), rib = ${knit ? '(dM < .022 ? .86 + .14 * step(.5, fract((abs(dN - dM) < 1e-5 ? vP.y : vP.x + vP.z) * 260.)) : .93 + .07 * sin(vP.x * 1500. + vP.z * 1500.) * sin(vP.y * 1300.))' : '.96 + .04 * sin((vP.x + vP.y + vP.z) * 2600.)'};
      diffuseColor.rgb *= rib * (1. - .28 * edge); ${knit ? 'if (dM > .007 && dM < .012) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .83, .78), .85);' : ''} if (!gl_FrontFacing) diffuseColor.rgb *= .45;`); }; m.customProgramCacheKey = () => 'cloth-' + n; return m;
  }
  /** Lùi lớp áo trong khoảng 9 mm so với áo ngoài, tính theo khoảng cách camera (độ sâu 24 bit, near 0,05). */
  depth(z) { const u = 2 ** 24 * 0.05 * 0.009 / (z * z); for (const n of ['shirt', 'plaid']) for (const o of this.parts[n] ?? []) o.material.polygonOffsetUnits = u; }
  _vis(names, v, from = this.parts) { for (const n of names) for (const o of from[n] ?? []) o.visible = v; }
  /** Mặc theo lựa chọn. Trả về false nếu không tải được tủ đồ (khi đó giữ đồ mặc định cho món thiếu). */
  async apply(want) {
    const w = validWear(want), id = ++this.job; let ok = true; if (needsFile(w)) try { await this._load(); } catch (e) { console.error(e); ok = false; for (const k in NEED) if (NEED[k].includes(w[k])) w[k] = DEFAULT[k]; } if (id !== this.job) return ok;
    const { tint: t } = this.a; t.hair.value.set(w.hairC); t.hairK.value = w.hairC === DEFAULT.hairC ? 0 : 1; t.top.value.set(w.topC); t.frame.value.set(w.frameC); const lo = w.shoes === 'loafer'; t.shoe.value.set(lo && w.shoeC === '#ffffff' ? '#3a2a24' : w.shoeC); t.sole.value.set(lo ? '#2a2322' : '#eceae8'); t.shoeR.value = lo ? 0.42 : 1;
    this._vis(['long', 'long-soft'], w.hair === 'long'); this._vis(['HairBob'], w.hair === 'bob', this.extra); this._vis(['HairPony', 'HairTie'], w.hair === 'pony', this.extra);
    this._vis(['Vest'], w.top === 'vest', this.extra); this._vis(['Jacket', 'JacketSleeve', 'JacketButton'], w.top === 'jacket', this.extra); this._vis(['cuff'], w.top !== 'jacket');
    const over = w.top !== 'shirt'; t.over.value = over ? (w.top === 'vest' ? 1 : 2) : 0; for (const n of ['shirt', 'plaid']) for (const o of this.parts[n] ?? []) { o.material.polygonOffset = over; o.material.polygonOffsetFactor = 0; } // lớp trong lùi nhẹ về sau để không lộ qua áo ngoài
    this._vis(['plaid'], w.bottom === 'skirt'); this._vis(['SkirtLong'], w.bottom === 'longskirt', this.extra); this._vis(['Pants', 'PantsTop'], w.bottom === 'pants', this.extra); this._vis(['legs'], w.bottom !== 'pants');
    this._vis(['GlassRound', 'GlassRoundLens'], w.glasses === 'round', this.extra); this._vis(['GlassSquare', 'GlassSquareLens'], w.glasses === 'square', this.extra); this._vis(['lace'], !lo); this._vis(['bow'], w.bow === 'on'); this.now = w; return ok;
  }
}

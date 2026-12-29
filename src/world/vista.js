// Cảnh nhìn xa ngoài ranh giới đi bộ: rìa đảo, đảo nhỏ ngoài khơi, chim biển và núi Phú Sĩ bên kia đại dương. Chỉ để ngắm, không va chạm.
import * as THREE from 'three';
import { buildPlane } from './plane.js';
import { buildFuji } from './fuji.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { uTime, rng, toon, foliage, leafTexture, crown, ball } from './anime.js';
import { island, gullGeometry, gullMaterial } from './shapes.js';
import { LITE, SMALL } from './quality.js';
import { landMaterial } from './rock.js';
import { LAKE, LEVEL, MASTER_WORLD_LAYOUT as W } from './layout.js';
import { rawHeight } from './terrain.js';

const C = c => new THREE.Color(c), SEA = LEVEL.sea, B = W.bounds;
const flatten = g => { const n = g.index ? g.toNonIndexed() : g; n.deleteAttribute('uv'); return n; };

export function buildVista(root, groundColor, crowd) {
  const r = rng(131), dummy = new THREE.Object3D();
  const mesh = (geo, material) => { const m = new THREE.Mesh(geo, material); root.add(m); return m; };
  const inst = (geo, material, list, place, color) => {
    const m = new THREE.InstancedMesh(geo, material, list.length);
    list.forEach((it, i) => { dummy.position.set(0, 0, 0); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); place(dummy, it, i); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); if (color) m.setColorAt(i, C(color(it, i))); });
    m.computeBoundingSphere(); root.add(m); if (list.length > 24) crowd?.add(m); return m;
  };

  { // địa hình ngoài ranh giới, khớp mép với khu đi bộ
    // sát ranh giới lưới mau hơn để bờ hồ lượn mềm
    const xs = [], zs = []; for (let x = -190; x <= 262; x += x >= -150 && x < -108 || x >= 180 && x < 220 ? 1.8 : 4) xs.push(x); xs.push(-108, 180); xs.sort((a, b) => a - b); for (let z = -170; z < B.z[0]; z += z >= -116 ? 1.8 : 4) zs.push(z); for (let z = B.z[0]; z < B.z[1]; z += 3) zs.push(z); for (let z = B.z[1]; z <= 140; z += 5) zs.push(z);
    const pos = [], col = [], idx = [], c = new THREE.Color(); for (const z of zs) for (const x of xs) { pos.push(x, rawHeight(x, z) - 0.03, z); groundColor(x, z, c); col.push(c.r, c.g, c.b); }
    const n = xs.length; for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < n - 1; i++) { if (xs[i] >= B.x[0] && xs[i + 1] <= B.x[1] && zs[j] >= B.z[0] && zs[j + 1] <= B.z[1]) continue; const a = j * n + i, b = a + n; if (Math.max(pos[a * 3 + 1], pos[b * 3 + 1], pos[a * 3 + 4], pos[b * 3 + 4]) < SEA - 2.6) continue; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); mesh(g, landMaterial()).receiveShadow = true; }

  // ---- rừng xa: tán lá thật như cây gần nhưng thưa tấm hơn, có thân
  { const tree = []; for (let i = 0; i < 9000 && tree.length < (LITE ? 150 : 260); i++) { const isle = i % 2 === 0 && LAKE.isles[i / 2 % LAKE.isles.length], x = isle ? isle[0] + (r() * 2 - 1) * isle[2] * 0.8 : -122 + r() * 316, z = isle ? isle[1] + (r() * 2 - 1) * isle[2] * 0.8 : -86 + r() * 130, y = rawHeight(x, z), edge = Math.max(-108 - x, x - B.x[1], -74 - z), sl = Math.hypot(rawHeight(x + 1, z) - y, rawHeight(x, z + 1) - y); if (edge < 1.4 || y < SEA + 1.8 || sl > 0.9 || Math.hypot(x - LAKE.shrine[0], z - LAKE.shrine[1]) < 5 || tree.some(t => Math.hypot(t.x - x, t.z - z) < 2.4) || Math.abs(x - 45) < 14 && z > -84) continue; tree.push({ x, y, z, s: 0.8 + r() * 0.6, k: i % 19 === 0 ? 'blossom' : r() < 0.34 ? 'needle' : 'leaf' }); }
    const puff = [ball(0, 3.2, 0, 1.9, 1.5), ball(1.2, 2.6, 0.5, 1.4, 1.1), ball(-1.2, 2.7, -0.4, 1.4, 1.2), ball(0.1, 4.4, 0, 1.2, 1)], round = q => puff[Math.floor(q() * 4)](q), spire = q => { const t = q() ** 1.2, a = q() * 6.28, d = (1 - t * 0.9) * 1.7 * Math.sqrt(q()); return [[Math.cos(a) * d, 1 + t * 5.4, Math.sin(a) * d], [0, 0.6 + t * 5.4, 0]]; };
    const put = (o, t) => { o.position.set(t.x, t.y - 0.1, t.z); o.rotation.y = t.x; o.scale.setScalar(t.s); };
    for (const [k, shape, tint] of [['leaf', round, ['#76ae5a', '#8aba60', '#669e5c', '#80b567']], ['needle', spire, ['#3f744c', '#4c8054']], ['blossom', round, ['#ffc6da', '#ffb3cf']]]) { const m = foliage(leafTexture(k)); if (k === 'blossom') m.emissive.set('#8a4a62'); const l = tree.filter(t => t.k === k); if (l.length) inst(crown(LITE ? 18 : SMALL ? 20 : 44, LITE ? 2.3 : SMALL ? 2.25 : 1.6, shape, 51), m, l, put, (t, i) => tint[i % tint.length]); }
    inst(flatten(new THREE.CylinderGeometry(0.12, 0.24, 3, 5, 1, true)).translate(0, 1.3, 0), toon('#8a6248'), tree, put); }

  // ---- chim biển
  const flock = Array.from({ length: LITE ? 8 : 16 }, (_, i) => ({ cx: -52 + r() * 150, cz: 78 + r() * 46, rad: 9 + r() * 24, y: 8 + r() * 11, sp: (0.13 + r() * 0.1) * (i % 3 ? 1 : -1), ph: i * 2.3 })), gg = gullGeometry(), gulls = new THREE.InstancedMesh(gg, gullMaterial(), flock.length); gg.setAttribute('ph', new THREE.InstancedBufferAttribute(new Float32Array(flock.map(d => d.ph)), 1)); gulls.frustumCulled = false; gulls.name = 'gulls'; root.add(gulls);

  const plane = buildPlane(root);

  // ---- núi Phú Sĩ bên kia biển và mấy hòn đảo đá xa
  const fuji = buildFuji(root, uTime);
  const rockIsle = toon('#ffffff', { vertexColors: true }); for (const [x, z, rad, h, s] of [[-150, 330, 24, 17, 5], [-128, 352, 9, 7, 2], [150, 430, 62, 30, 9], [60, 560, 74, 22, 3]]) mesh(island(rad, h, s), rockIsle).position.set(x, SEA - 0.3, z);

  return {
    plane, setTime(tm) { fuji(tm); gulls.visible = !tm.night; plane.setTime(tm); },
    update() { plane.update(); flock.forEach((d, i) => { const a = uTime.value * d.sp + d.ph; dummy.position.set(d.cx + Math.cos(a) * d.rad, d.y + Math.sin(a * 3) * 0.8, d.cz + Math.sin(a) * d.rad); dummy.rotation.set(0, -a + (d.sp < 0 ? Math.PI : 0), d.sp < 0 ? -0.22 : 0.22, 'YXZ'); dummy.scale.setScalar(1.15); dummy.updateMatrix(); gulls.setMatrixAt(i, dummy.matrix); }); gulls.instanceMatrix.needsUpdate = true; dummy.rotation.order = 'XYZ'; },
  };
}

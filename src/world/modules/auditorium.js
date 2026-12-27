// Giảng đường 160 chỗ của Interactive 3D Campus: đúng GLB, vị trí đồ và vật cản đã duyệt. Ghế vẽ gộp bằng InstancedMesh.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import MODS from '../campus/modules.json' with { type: 'json' };
import ITEMS from '../campus/instances.json' with { type: 'json' };

/** Gộp lưới cùng vật liệu, giữ riêng từng nút tương tác (cánh cửa) để còn xoay được. */
function parts(scene, names) {
  scene.updateMatrixWorld(true); const groups = new Map();
  scene.traverse(o => {
    if (!o.isMesh) return; let a = o; while (a && !names.has(a.name)) a = a.parent; const node = a?.name ?? null, pivot = a ? a.matrixWorld.clone() : new THREE.Matrix4();
    let g = o.geometry.clone().applyMatrix4(pivot.clone().invert().multiply(o.matrixWorld)); if (g.index) g = g.toNonIndexed(); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    const key = `${node}|${o.material.uuid}`; if (!groups.has(key)) groups.set(key, { node, pivot, material: o.material, list: [] }); groups.get(key).list.push(g);
  });
  return [...groups.values()].map(q => ({ ...q, geometry: mergeGeometries(q.list) }));
}

export async function load({ url, progress }) {
  const loader = new GLTFLoader(), ids = Object.keys(MODS), group = new THREE.Group(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1);
  let done = 0; const glb = await Promise.all(ids.map(id => loader.loadAsync(url(`the-gioi/campus/${MODS[id].glb}`)).then(g => { progress?.(++done / ids.length); return g; })));
  const doors = {};
  ids.forEach((id, n) => {
    const m = MODS[id], nodes = m.id === 'lecture-hall' ? m.interactive_nodes : [], list = ITEMS.filter(i => i.module === id), at = list.map(i => new THREE.Matrix4().compose(new THREE.Vector3(...i.at), new THREE.Quaternion().setFromAxisAngle(up, i.rot * Math.PI / 180), one));
    for (const p of parts(glb[n].scene, new Set(nodes.map(x => x.node)))) {
      const clear = p.material.transparent;
      if (list.length > 3) { const q = new THREE.InstancedMesh(p.geometry, p.material, list.length); at.forEach((a, k) => q.setMatrixAt(k, a.clone().multiply(p.pivot))); q.computeBoundingSphere(); q.receiveShadow = true; group.add(q); continue; }
      at.forEach(a => {
        const holder = new THREE.Group(), swing = new THREE.Group(), q = new THREE.Mesh(p.geometry, p.material); holder.applyMatrix4(a.clone().multiply(p.pivot)); swing.add(q); holder.add(swing); q.castShadow = !clear; q.receiveShadow = true; group.add(holder);
        const node = nodes.find(x => x.node === p.node); if (node) (doors[node.node] ??= { swing: [], rad: node.angle_deg * Math.PI / 180, open: false, k: 0 }).swing.push(swing);
      });
    }
  });
  const hinge = MODS['lecture-hall'].colliders;
  const pairs = [['west', 'tây', ['canh_cua_trai_1', 'canh_cua_trai_2'], -6], ['east', 'đông', ['canh_cua_phai_1', 'canh_cua_phai_2'], 6]];
  return {
    group, boxes: () => [],
    interactions: () => pairs.map(([key, name, nodes, x]) => ({ id: 'door-' + key, on: doors[nodes[0]].open, at: [x, 8], reach: 1.8, label: `${doors[nodes[0]].open ? 'Đóng' : 'Mở'} cửa ${name}`,
      act: actor => { const open = doors[nodes[0]].open; if (open && hinge.some(c => c.when && nodes.includes(c.when.object) && c.when.state === 'closed' && actor.pos.x > c.x[0] - 0.3 && actor.pos.x < c.x[1] + 0.3 && actor.pos.z > 7.6 && actor.pos.z < 8.3)) return false; for (const d of nodes) doors[d].open = !open; return true; } })),
    state: () => Object.fromEntries(Object.entries(doors).map(([k, d]) => [k, d.open ? 'open' : 'closed'])),
    tick: dt => { for (const d of Object.values(doors)) { d.k += (+d.open - d.k) * (1 - Math.exp(-dt * 5)); for (const s of d.swing) s.rotation.y = d.rad * d.k; } },
    setTime: () => {},
  };
}

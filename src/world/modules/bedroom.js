// Bộ nối phòng ngủ: dùng nguyên lớp Bedroom của studio, chỉ bỏ phông cảnh giả bên ngoài vì thế giới đã có cảnh thật.
import * as THREE from 'three';
import { Bedroom } from '../../environment/Bedroom.js';
import { HOT } from '../../environment/BedroomPlan.js';

const SWITCH = { door: ['Mở cửa', 'Đóng cửa'], closet: ['Mở tủ áo', 'Đóng tủ áo'], lamp: ['Bật đèn', 'Tắt đèn'], pc: ['Bật máy tính', 'Tắt máy tính'], led: ['Bật đèn LED', 'Tắt đèn LED'] };

const collect = root => { const l = []; root.traverse(o => { if (o.isMesh && /\|balcony\|/.test(o.userData.name ?? o.name)) l.push(o); }); return l; };

export async function load({ url, progress }) {
  const room = await Bedroom.load(url, progress);
  room.setDetail('low'); // gương phẳng: không vẽ lại cả thế giới trong gương
  for (const o of room.ceil.filter(o => o.name === 'outside' || new THREE.Box3().setFromObject(o).min.z >= 2.99)) { o.removeFromParent(); room.ceil.splice(room.ceil.indexOf(o), 1); }

  for (const o of [...collect(room.group)]) o.removeFromParent(); // ban công nhỏ nhường chỗ cho hiên gỗ của nhà bên biển

  const boxes = () => room.nav.boxes.map(b => ({ x: [b.x0, b.x1], z: [b.z0, b.z1], y: [0, b.kind === 'rug' ? 0.02 : 1.2] }));
  return {
    group: room.group, room, boxes,
    extra: () => [room.tex, room.U, room.K, room.rts, room.mixer?.s],
    interactions: () => HOT.filter(h => h[4]).map(([id, , , b, sw]) => ({
      id: sw, on: !!room.on[sw], at: [(b[0] + b[3]) / 2, (b[2] + b[5]) / 2], reach: sw === 'door' ? 1.6 : 1.1, label: SWITCH[sw][+room.on[sw]],
      act: actor => { const v = room.toggle(sw, actor); return v !== null; },
    })),
    state: () => ({ door: room.on.door ? 'open' : 'closed' }),
    tick: (dt, { camera }) => room.tick(dt, camera),
    setTime: (t, instant) => room.setMode(t.night ? 'night' : 'day', instant),
  };
}

// Bộ nối lớp học: dùng nguyên lớp Classroom (bật lối cửa thật), ẩn tấm ảnh vườn giả ngoài cửa sổ.
import { PASS } from '../doorway.js';
import * as THREE from 'three';
import { Classroom } from '../../environment/Classroom.js';
import { ownMips } from '../../core/Mips.js';

export async function load({ url }) {
  const L = new THREE.TextureLoader(), tex = async (p, srgb = true, wrap = true) => { const t = await L.loadAsync(url(p)); if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return ownMips(t); };
  const [floor, floorR, wood, garden] = await Promise.all([tex('textures/floor.jpg'), tex('textures/floor_r.jpg', false), tex('textures/wood.jpg'), tex('textures/garden.jpg', true, false), document.fonts.load('122px "Patrick Hand"', 'Học để hiểu ω ⁻ ᵃ').catch(() => 0)]);
  const room = new Classroom({ floor, floorR, wood, garden }, { doorway: true });
  room.group.traverse(o => { if (o.material === room.m.out) o.visible = false; });
  let open = false, k = 0;
  return {
    group: room.group, room,
    // đồ đạc lấy đúng vùng va chạm của lớp (bàn ghế, kệ, cây...)
    boxes: () => room.nav.boxes.map(b => ({ x: [b.x0, b.x1], z: [b.z0, b.z1], y: [0, 1.2] })),
    interactions: () => [{ id: 'door', on: open, at: [4.6, 3.9], reach: 1.5, label: open ? 'Đóng cửa' : 'Mở cửa', act: actor => { if (open && actor.pos.x > 4.2 && Math.abs(actor.pos.z - 3.9) < 0.7) return false; open = !open; return true; } }],
    state: () => ({ door: open ? 'open' : 'closed' }),
    tick: dt => { k += (+(open || performance.now() < PASS.classroom) - k) * (1 - Math.exp(-dt * 5)); room.doorLeaf.rotation.y = -1.65 * k; },
    setTime: () => {},
  };
}

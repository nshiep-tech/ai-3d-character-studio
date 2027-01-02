// Sinh viên trong trường: dùng lại nhân vật nhẹ của World 1, đi theo tuyến cố định, đọc sách trên ghế đá, trò chuyện; che ô khi mưa.
import * as THREE from 'three';
import { Avatar } from '../world/avatar.js';
import { shaper, build } from '../world/life/forms.js';
import { far } from '../world/life/far.js';
import { ready } from '../world/life/light.js';
import { SEAT } from '../world/moves.js';
import { SMALL, LITE } from '../world/quality.js';
import { toon } from '../world/anime.js';
import { LAKE, C1, CANTEEN } from './plan.js';

let uid = 0; const W = (sex, hairC, wear) => ({ id: 'sv-' + ++uid, name: '', pers: [0, 0, 0, 0, 0], sex, years: 20, age: 'adult', gear: [], wear: { hair: 'long', hairC, top: 'shirt', shirt: '#fafaff', skirt: '#2f3850', legs: 'pants', bow: 'off', ...wear } }), dai = c => ({ shirt: c, dai: true, skirt: '#fbf7f2' });
const WAY = {
  vao: [[-51.8, 97], [-51.8, 42], [-51.2, -36], [-16, -37.2], [-15, -39.7], [14, -39.7], [30, -39.7]], ho: [[-39, -27], [-39, 27.1], [39, 27.1], [39, -27], [-39, -27]], san: [[-63, 36], [-64, 4], [-80, -12], [-82, -32], [-64, -30], [-63, 0]], can: [[49, -32], [49, -10], [53.4, -10.1], [49, -9], [49, 36], [24, 37.5], [24.2, 60]], via: [[-140, 97], [-62, 97], [-44, 96.6], [96, 96.4]], hl: [[2, -41.3], [43, -41.3]], tv: [[-58, 30], [-92, 22], [-98, -4.5], [-94, -12], [-60, 30]],
};
const CAST = [
  { name: 'Mai Anh', f: W('f', '#2a2024', dai('#ffffff')), sit: [-40.9, -6.42], h: Math.PI / 2, pose: 'read', say: ['Ngồi đây nhìn C1 soi xuống hồ là quên hết bài tập luôn.', 'Chiều nay hoàng hôn đẹp lắm, bạn thử đứng ở góc hồ phía tây nhé.'], key: 'mai' },
  { name: 'Hoàng', f: W('m', '#1f1c22', { shirt: '#e8f0fa' }), at: [-66, 10, 1.2], clip: ['Talk', 'Listen', 'Talk2', 'Laugh'], say: ['Câu lạc bộ guitar tuyển thành viên đấy, tờ rơi dán ở bảng tin.'] },
  { name: 'Thu Trang', f: W('f', '#4a3026', { shirt: '#f6dce4', hair: 'bob', skirt: '#4a5a7a' }), at: [-64.7, 10.5, -1.95], clip: ['Listen2', 'Talk4', 'Nod2', 'Talk5'], say: ['Thư viện Phúc Giang mở tới chín rưỡi tối, có đèn bàn ngồi học thích lắm.'] },
  { name: 'Đức', f: W('m', '#2a2226', { shirt: '#d6e6da', skirt: '#4a4440' }), way: 'vao', say: ['Mình chạy lên tầng năm đây, muộn học mất rồi!'] }, { name: 'Linh Chi', f: W('f', '#1f1a1e', dai('#cfe4f6')), way: 'ho', say: ['Mình đi dạo quanh hồ cho tỉnh ngủ.'] },
  { name: 'Quân', f: W('m', '#33282a', { shirt: '#f4e2c0' }), way: 'can', say: ['Cơm căng tin hôm nay có sườn rán.'] }, { name: 'Hà', f: W('f', '#3a2620', { shirt: '#fff4d8', skirt: '#35405c' }), way: 'san', say: ['Chữ I.C.T.U là chỗ cả khóa chụp ảnh kỷ yếu.'] },
  { name: 'Nam', f: W('m', '#1c1a20', { shirt: '#dcd8f0' }), way: 'tv', say: ['Cuối kỳ rồi, thư viện đông phết.'] }, { name: 'Ngân', f: W('f', '#2c2022', { shirt: '#e0f0ee', hair: 'pony' }), way: 'via', say: ['Bên kia đường có quán trà sữa mới mở.'] }, { name: 'Tú', f: W('m', '#2a2024', { shirt: '#c8d8ec' }), way: 'hl', say: ['Từ tầng này nhìn ra thấy cả dãy núi phía bắc.'], y: C1.base + C1.H * 4 },
  { name: 'Vy', f: W('f', '#241c20', { shirt: '#ffe6ea', skirt: '#4a4a5c' }), sit: [25.58, 28.98], h: Math.PI, pose: 'read', say: ['Mình đang ôn môn Xử lý tín hiệu số.'] }, { name: 'Khoa', f: W('m', '#1f1c20', { shirt: '#f4f4f0' }), way: 'ho', rev: true, say: ['Chạy bộ ba vòng hồ là đủ hai cây số... chắc thế.'] },
];
const dye = (me, w) => { const t = me.asset.tint; t.hair.value.set(w.hairC); t.hairShade?.value.set(w.hairC).multiplyScalar(0.55); t.sleeve?.value.set(w.shirt).multiply(new THREE.Color('#a7abc6')); t.brow?.value.set(w.hairC).multiplyScalar(0.5); if (t.pants) { t.pants.value.set(w.skirt); t.pantsShade.value.set(w.skirt).multiplyScalar(0.6); } };
const umbrella = c => { const g = new THREE.Group(), top = new THREE.Mesh(new THREE.SphereGeometry(0.62, 16, 5, 0, 6.2832, 0, 1.05).scale(1, 0.7, 1).translate(0, -0.1, 0), new THREE.MeshToonMaterial({ color: c, side: THREE.DoubleSide, gradientMap: toon('#fff').gradientMap })), rod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.05, 6).translate(0, -0.2, 0), toon('#c9c9cc')); g.add(top, rod); g.position.set(-0.14, 1.72, 0.14); g.visible = false; return g; };
export class Students {
  constructor(scene, url, stand) { Object.assign(this, { scene, url, stand }); this.list = []; this.group = new THREE.Group(); this.group.name = 'sinh viên'; scene.add(this.group); }
  async start() { await ready; for (const c of CAST.slice(0, LITE ? 4 : SMALL ? 6 : CAST.length)) { try { const me = await Avatar.lite(this.url, shaper(c.f)); await me.wear({ ...c.f.wear, hair: c.f.sex === 'm' ? 'bob' : c.f.wear.hair }); dye(me, c.f.wear); const k = build(me, c.f); me.root.scale.setScalar(k.size); const size = k.size; const b = { ...c, me, size, seg: 0, t: 0, x: 0, z: 0, h: c.h ?? 0, v: 0, wait: 0, i: this.list.length, um: umbrella(['#e0605a', '#4f8fc8', '#f0c050', '#6aa88a'][this.list.length % 4]) }; me.root.add(b.um); if (c.way) { const w = b.path = c.rev ? [...WAY[c.way]].reverse() : WAY[c.way]; b.loop = w[0][0] === w.at(-1)[0] && w[0][1] === w.at(-1)[1]; b.dir = 1; b.seg = (b.i * 2) % (w.length - 1); [b.x, b.z] = w[b.seg]; } else if (c.at) [b.x, b.z, b.h] = c.at; else { [b.x, b.z] = c.sit; me.perform(c.pose === 'read' && me.anim.actions.SitChair ? 'SitChair' : 'SitChair', { loop: true, lift: 0.015 }); } this.group.add(me.root); this.list.push(b); } catch (e) { console.error('sinh viên', c.name, e); } await new Promise(r => setTimeout(r, 40)); } }
  nearest(x, z, y, r = 2.1) { return this.list.filter(b => b.me.root.visible && Math.abs(b.Y - y) < 1 && Math.hypot(b.x - x, b.z - z) < r).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0] ?? null; }
  update(dt, p, camera, { night, rain }) {
    this.n = (this.n ?? 0) + 1; for (const b of this.list) { const d = Math.hypot(b.x - p.x, b.z - p.z), away = night === 'late' && b.i % 3, show = !away && d < (SMALL ? 55 : 95); let sp = 0;
      if (b.path && !b.talk) { const w = b.path, near = d < 1.1 && Math.abs((b.Y ?? 0) - p.y) < 1; if (b.wait > 0) b.wait -= dt; else if (!near) { const n = b.seg + b.dir, to = w[n]; if (!to) { if (b.loop) b.seg = b.dir > 0 ? 0 : w.length - 1; else { b.dir *= -1; b.wait = 3 + b.i % 4; } } else { const side = 0.35 * b.dir * (b.i % 2 ? 1 : -1), a = w[b.seg], L = Math.hypot(to[0] - a[0], to[1] - a[1]) || 1, tx = to[0] - (to[1] - a[1]) / L * side, tz = to[1] + (to[0] - a[0]) / L * side, dx = tx - b.x, dz = tz - b.z, e = Math.hypot(dx, dz), v = (rain ? 1.55 : 1.15) * (0.92 + (b.i % 4) * 0.06); if (e < 0.25) { b.seg = n; if ((b.i + n) % 5 === 0) b.wait = 1.5; } else { sp = v; b.x += dx / e * v * dt; b.z += dz / e * v * dt; const h = Math.atan2(dx, dz); b.h += Math.atan2(Math.sin(h - b.h), Math.cos(h - b.h)) * (1 - Math.exp(-dt * 7)); } } } }
      if (b.talk) { const h = Math.atan2(p.x - b.x, p.z - b.z); if (!b.sit) b.h += Math.atan2(Math.sin(h - b.h), Math.cos(h - b.h)) * (1 - Math.exp(-dt * 6)); } b.v += (sp - b.v) * Math.min(1, dt * 8);
      b.me.root.visible = show; if (!show) continue; b.um.visible = rain && !b.y && !(b.x > CANTEEN.x[0] && b.x < CANTEEN.x[1]); const skip = d > 45 ? 4 : d > 22 ? 2 : 1; b.acc = (b.acc ?? 0) + dt; if ((this.n + b.i) % skip) continue;
      if (b.clip && !b.me.act) b.me.perform(b.clip[b.t++ % b.clip.length], { mood: 'smile' }); let x = b.x, z = b.z, Y = b.y ?? this.stand(x, z); if (b.sit) { const k = SEAT.reach * (1 - b.me.sunk); x += Math.sin(b.h) * k; z += Math.cos(b.h) * k; } b.Y = Y; b.me.pace = b.v; b.me.place(b.acc, x, Y, z, b.h, b.v, d < 6 && !b.sit ? camera : null); b.me.root.scale.setScalar(b.size); b.acc = 0;
      const wf = d > (SMALL ? 9 : 16); if (wf !== !!b.isFar) { b.isFar = wf; if (wf && b.farm === undefined) { try { b.farm = far(b.me); } catch (e) { console.error(e); b.farm = null; } if (b.farm) b.farm.mesh.visible = false; } b.farm?.show(wf); }
    }
  }
}

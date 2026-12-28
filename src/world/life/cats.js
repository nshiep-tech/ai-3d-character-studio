// Mèo trong phố: ngồi, nằm cuộn chân, vươn vai rồi dạo một đoạn ngắn quanh chỗ quen. Đi chậm lại gần thì ngước nhìn, chạy ào tới thì lảng ra.
import * as THREE from 'three';
import { DETAILS } from '../detailplan.js';
import { floorTop } from '../ride.js';
import { Pet, STILL, blend, gait } from './pets.js';
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), KIND = ['cam', 'muop', 'hoa'], NEXT = { sit: 7, loaf: 12, stretch: 1.8, walk: 6 };
export const CATS = Object.values(DETAILS).flat().filter(d => d[0] === 'cat');
export class Cats {
  constructor({ scene, nav, fine, reach = 34 }) { Object.assign(this, { scene, nav, fine, reach, t: 0 }); this.list = CATS.map(([, x, z, rot, v], i) => ({ home: [x, z], x, z, h: rot * Math.PI / 180, kind: KIND[v], act: i % 3 ? 'sit' : 'loaf', left: 3 + i % 5, v: 0, ph: i, from: {}, mix: 1, look: 0, seed: i * 1.7 })); }
  _go(c, act) { if (c.act === act) return; c.from = c.now ?? {}; c.mix = 0; c.act = act; c.left = NEXT[act] * (.7 + Math.random() * .8); }
  _spot(c, away) { for (let n = 0; n < 12; n++) { const a = away ? Math.atan2(c.x - away.x, c.z - away.z) + (Math.random() - .5) * 1.6 : Math.random() * 6.283, r = away ? 2 + Math.random() * 1.5 : 1 + Math.random() * 1.8, x = (away ? c.x : c.home[0]) + Math.sin(a) * r, z = (away ? c.z : c.home[1]) + Math.cos(a) * r; if (Math.hypot(x - c.home[0], z - c.home[1]) < 4.5 && this._way(c, x, z)) return [x, z]; } return null; }
  _way(c, x, z) { const n = Math.ceil(Math.hypot(x - c.x, z - c.z) / .3); for (let i = 1; i <= n; i++) if (!this.nav.isFree(c.x + (x - c.x) * i / n, c.z + (z - c.z) * i / n, c.y)) return false; return true; }
  update(dt, camera, me, speed) {
    this.t += dt; const t = this.t, e = camera.matrixWorld.elements;
    for (const c of this.list) {
      const dx = c.x - camera.position.x, dz = c.z - camera.position.z, d = Math.hypot(dx, dz), show = d < this.reach && (d < 3 || dx * -e[8] + dz * -e[10] > 0); if (c.pet) c.pet.root.visible = show; if (!show) continue;
      if (!c.pet) { c.pet = new Pet(c.kind, this.fine); this.scene.add(c.pet.root); c.y = floorTop(this.nav, c.x, c.z, this.nav.ground(c.x, c.z) + .8); }
      const px = me.x - c.x, pz = me.z - c.z, pd = Math.hypot(px, pz), near = pd < 5 && Math.abs(me.y - c.y) < 1.5; c.left -= dt; c.mix = Math.min(1, c.mix + dt * (c.act === 'walk' ? 3.5 : 1.8));
      if (near && pd < 1.9 && speed > 2.2 && c.act !== 'walk') { const q = this._spot(c, me); if (q) { c.to = q; c.fast = true; this._go(c, 'walk'); } }
      if (c.left <= 0) { if (c.act === 'walk' || near && c.act === 'sit') { c.act === 'walk' ? this._go(c, Math.random() < .6 ? 'sit' : 'loaf') : c.left = 3; } else if (c.act === 'stretch') { c.to = this._spot(c); c.fast = false; this._go(c, c.to ? 'walk' : 'sit'); } else this._go(c, c.act === 'loaf' ? 'stretch' : Math.random() < .5 ? 'stretch' : 'loaf'); }
      let top = 0; if (c.act === 'walk') { const gx = c.to[0] - c.x, gz = c.to[1] - c.z, g = Math.hypot(gx, gz); if (g < .12) this._go(c, 'sit'); else { const off = wrap(Math.atan2(gx, gz) - c.h); c.h = wrap(c.h + Math.max(-dt * 4, Math.min(dt * 4, off))); top = (c.fast ? 1.7 : .42) * Math.max(.15, Math.cos(off)); } }
      c.v += (top - c.v) * (1 - Math.exp(-dt * 8)); if (c.v > .02) { const x = c.x + Math.sin(c.h) * c.v * dt, z = c.z + Math.cos(c.h) * c.v * dt; if (this.nav.isFree(x, z, c.y)) { c.x = x; c.z = z; } else if (c.act === 'walk') this._go(c, 'sit'); c.y += (floorTop(this.nav, c.x, c.z, c.y + .15) - c.y) * (1 - Math.exp(-dt * 14)); c.ph += dt * (4 + c.v * 9); }
      const P = blend(c.from, c.act === 'walk' ? gait('cat', c.ph, c.v) : STILL.cat[c.act], c.mix * c.mix * (3 - 2 * c.mix)); c.now = structuredClone(P);
      const want = near && c.act !== 'walk' ? Math.max(-1, Math.min(1, wrap(Math.atan2(px, pz) - c.h))) : Math.sin(t * .31 + c.seed) * .45 * (c.act === 'walk' ? .3 : 1); c.look += (want - c.look) * (1 - Math.exp(-dt * 4)); P.yaw = c.look; if (near && c.act === 'sit') P.head -= .22; P.y += Math.sin(t * 2 + c.seed) * .0012;
      P.tail[2] += Math.sin(t * 1.3 + c.seed) * .1; P.tail[1] += Math.sin(t * 1.9 + c.seed) * .03; P.blink = c.act === 'loaf' && !near ? .8 : (t * .23 + c.seed) % 1 > .97 ? 1 : 0; P.ear = Math.sin(t * .8 + c.seed) > .97 ? .5 : 0; c.pet.pose(P);
      c.pet.root.position.set(c.x, c.y, c.z); c.pet.root.rotation.y = c.h; c.pet.edge.visible = d < 14; c.pet.mesh.castShadow = d < 20;
    }
  }
}

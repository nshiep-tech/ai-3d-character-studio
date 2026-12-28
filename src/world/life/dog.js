// Chó đi cùng chủ, có dây dắt. Hình và xương ở pets.js. Chó tung tăng quanh chủ, dừng ngửi, chủ đứng lại thì ngồi, người lạ chạy tới thì sủa.
import * as THREE from 'three';
import { Pet, STILL, blend, gait } from './pets.js';
import { SMALL } from '../quality.js';
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), V = (x, y, z) => new THREE.Vector3(x, y, z); let rope = null;
export class Dog {
  constructor(w, d, owner) {
    Object.assign(this, { w, d, o: owner, name: d.name, x: owner.x + .6, z: owner.z, h: owner.h, v: 0, ph: Math.random() * 6, sit: 0, sniff: 0, next: 3, bark: 0, cool: 0 }); this.pet = new Pet(d.breed, !SMALL); this.m = this.pet.root; this.m.scale.setScalar(d.size); w.group.add(this.m); this.line = new THREE.Mesh(rope ??= new THREE.CylinderGeometry(.006, .006, 1, 4, 1, true).translate(0, .5, 0), new THREE.MeshBasicMaterial({ color: '#c8493e' })); w.group.add(this.line); this.hand = V(0, 0, 0); this.neck = V(0, 0, 0);
  }
  drop() { this.pet.drop(); this.line.removeFromParent(); this.line.material.dispose(); }
  update(dt, show) {
    this.m.visible = this.line.visible = show; const o = this.o, w = this.w; if (Math.hypot(o.x - this.x, o.z - this.z) > 5) { this.x = o.x + Math.cos(o.h) * .6; this.z = o.z - Math.sin(o.h) * .6; } if (!show) return; dt = Math.min(dt, .1);
    const go = (o.v ?? 0) > .3; if ((this.next -= dt) <= 0) { this.next = 3 + Math.random() * 6; this.side = (Math.random() - .5) * 1.1 + .45; this.lead = Math.random() < .3 ? -.3 : .55 + Math.random() * .5; this.sniff = Math.random() < .5 ? 1.4 : 0; } this.sniff -= dt;
    const L = go ? this.lead ?? .7 : .55, S = this.side ?? .5, tx = o.x + Math.sin(o.h) * L + Math.cos(o.h) * S, tz = o.z + Math.cos(o.h) * L - Math.sin(o.h) * S, dx = tx - this.x, dz = tz - this.z, d = Math.hypot(dx, dz); let top = d > .18 ? Math.min(3.4, d * 2.2 + (go ? o.v * .6 : 0)) : 0; if (this.sniff > 0 && d < 1.1) top *= .25;
    const P = w.player, pd = Math.hypot(P.x - this.x, P.z - this.z), pv = w.speed ?? 0; this.cool -= dt; if (pd < 3.2 && pv > 2.4 && this.cool <= 0 || pd < 5 && this.cool <= 0 && w.meet.list.length === 0 && this._other()) { this.cool = 9; this.bark = 1.5; w.say(o, `${this.name}, ngoan nào!`, 2); } if (this.bark > 0) { const was = Math.floor(this.bark * 3); this.bark -= dt; if (Math.floor(this.bark * 3) !== was) w.sfx?.('bark', this.x, this.z, .9 * this.d.size, this.d.size < .9 ? 'small' : 'big'); top = 0; this.h += wrap(Math.atan2(P.x - this.x, P.z - this.z) - this.h) * (1 - Math.exp(-dt * 6)); }
    this.v += (top - this.v) * (1 - Math.exp(-dt * 7)); if (this.v > .08 && d > .05) this.h += wrap(Math.atan2(dx, dz) - this.h) * (1 - Math.exp(-dt * 8)); else if (!go && this.bark <= 0) this.h += wrap(o.h - this.h) * (1 - Math.exp(-dt * 2)); const nx = this.x + Math.sin(this.h) * this.v * dt, nz = this.z + Math.cos(this.h) * this.v * dt; if (w.paths.free(nx, nz) || d > 1.6) { this.x = nx; this.z = nz; }
    this.sit += ((!go && this.v < .1 && this.bark <= 0 ? 1 : 0) - this.sit) * (1 - Math.exp(-dt * 4)); this.ph += dt * (this.v > .05 ? 3.4 + this.v * 5.2 / this.d.size : 0); this._pose(dt); const y = w.stand(this.x, this.z, w.nav.floorAt(this.x, this.z, o.gy + .5)), k = this.d.size; this.m.position.set(this.x, y, this.z); this.m.rotation.y = this.h;
    const bone = o.me.bones.R_Hand; if (!bone) return; bone.getWorldPosition(this.hand); this.neck.set(0, .47 - this.sit * .02, .21 - this.sit * .09).multiplyScalar(k).applyAxisAngle(V(0, 1, 0), this.h).add(this.m.position); this.line.position.copy(this.hand); const v = this.neck.sub(this.hand), l = v.length(); this.line.scale.set(1, l, 1); this.line.quaternion.setFromUnitVectors(V(0, 1, 0), v.divideScalar(l || 1));
  }
  _other() { for (const b of this.w.bodies) if (b.dog && b.dog !== this && Math.hypot(b.dog.x - this.x, b.dog.z - this.z) < 3) return true; return false; }
  _pose() {
    const t = performance.now() / 1000, s = this.sit, moving = Math.min(1, this.v * 5), P = blend(blend(STANDING, gait('dog', this.ph, this.v), moving), STILL.dog.sit, s), low = this.sniff > 0 && s < .3 ? 1 : 0; this.low = (this.low ?? 0) + (low - (this.low ?? 0)) * .12;
    P.neck += this.low * .85; P.head += this.low * .25 - (this.bark > 0 ? .4 * Math.abs(Math.sin(this.bark * 9)) : 0) + Math.sin(t * .9) * .03; P.yaw = Math.sin(t * .5 + this.x) * .3 * (1 - moving); P.roll = s * Math.max(0, Math.sin(t * .35)) * .2; P.tail[2] += Math.sin(t * (this.v > .2 || s > .5 ? 9 : 5)) * .24; P.y += Math.sin(t * 2.2) * .002; P.blink = (t * .37 + this.z) % 1 > .965 ? 1 : 0; this.pet.pose(P);
  }
}
const STANDING = {};

// Đi chung trong thế giới: dùng lại phòng nhiều người của studio (cùng máy chủ, mã vào phòng, chat, giọng nói).
import * as THREE from 'three';
import { Online } from '../online/Online.js';
import { NET, VoiceState, radToDir } from '../online/shared/protocol.ts';
import { Avatar } from './avatar.js';

const v = new THREE.Vector3(), SEE = 70, TAG = 45;

export class WorldOnline extends Online {
  /** app: { ch: { place, unstick }, actor, me, nav, scene, url, space, getWear, getLayout, onLayout, ui } */
  constructor(app) { super(app); this.far = 0; }
  _drop(id) { const g = this.people.get(id); this.people.delete(id); this.a.ride?.release(id); g?.body?.dispose(); this.a.ui.tag(id, null); }
  async _add(id, wear = '') {
    const g = { body: null, wear: null, y: null }; this.people.set(id, g);
    try { const b = await Avatar.make(this.a.url, /(^|;)who=chinh(;|$)/.test(wear) ? 'chinh' : 'linh'); if (this.people.get(id) !== g) return b.dispose(); b.root.name = 'guest'; g.body = b; this.group.add(b.root); }
    catch (e) { console.warn('Không dựng được nhân vật khách', e); this.people.delete(id); }
  }
  /** Đi tới địa điểm khác: báo máy chủ để người kia thấy ngay, không phải trượt dần qua phố. */
  jump() { if (this.active) { const { x, z } = this.a.actor; this.far = 0; void this.net.request('jump', { x: Math.round(x * 100), z: Math.round(z * 100) }); } }
  share() { this.layout(this.a.getLayout()); }
  update(dt, camera) {
    if (!this.active) return; const { actor, me, nav, ui } = this.a, alive = new Set(), seen = this.net.others(dt);
    for (const s of seen) {
      alive.add(s.id); const g = this.people.get(s.id); if (!g) { void this._add(s.id, s.p.wear); continue; } if (!g.body) continue;
      const p = s.p, d = Math.hypot(s.x - actor.x, s.z - actor.z), lv = this.voice?.level(s.id) ?? 0;
      if (g.wear !== p.wear) { g.wear = p.wear; void g.body.wear(p.wear); }
      const jumped = g.x === undefined || Math.hypot(s.x - g.x, s.z - g.z) > 2; g.x = s.x; g.z = s.z;
      g.y = nav.floorAt(s.x, s.z, jumped ? 1e3 : g.y + 0.25); g.body.root.visible = d < SEE;
      g.body.face.speech = lv > 0.02 ? 1 : 0; g.body.face.level = Math.min(1, lv * 1.6);
      const bike = p.clip === 'SitBike', fy = this.a.stand(s.x, s.z, g.y); if (g.bike !== undefined && (!bike || g.bike !== p.slide)) { this.a.ride?.release(s.id); g.bike = undefined; } if (bike) { g.bike = p.slide; this.a.ride?.guest(p.slide, s.id, s.x, fy, s.z, s.heading, p.speed / 20 * 3.2, dt); }
      if (d < SEE) g.body.mirror(dt, s.x, fy, s.z, s.heading, bike ? { clip: p.clip, clipSeq: p.clipSeq, once: p.once, speed: p.speed, mood: p.mood, slide: 0 } : p, d < 5 ? { position: me.bones.Head.getWorldPosition(this.eye ??= new THREE.Vector3()) } : null); if (bike && d < SEE) this.a.ride?.pedal(p.slide, g.body);
      v.set(s.x, g.body.root.position.y + 1.85, s.z).project(camera); const on = d < TAG && v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05;
      ui.tag(s.id, { name: p.displayName, x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight, on, talk: lv > 0.02, mic: p.voice >= VoiceState.Open, off: !p.connected });
    }
    for (const id of [...this.people.keys()]) if (!alive.has(id)) this._drop(id);
    if (this.net.status !== 'online') return;
    if ((this.t += dt * 1000) >= NET.poseMs) {
      this.t = 0; const a = me.anim, q = { x: Math.round(actor.x * 100), z: Math.round(actor.z * 100), yaw: radToDir(actor.heading), slide: this.a.ride?.on?.kind === 'bike' ? this.a.ride.on.id : Math.round(me.lift * 100), clip: a.name, seq: a.seq, once: a.current.loop === THREE.LoopOnce, speed: Math.min(100, Math.round(me.speed * 20)), mood: me.face.mood }, k = JSON.stringify(q);
      if (k !== this.last || performance.now() - this.sentAt > 1500) { this.last = k; this.sentAt = performance.now(); this.net.pose(q); }
    }
    { const s = this.net.me; this.far = s && Math.hypot(s.x / 100 - actor.x, s.z / 100 - actor.z) > 4 ? this.far + dt : 0; if (this.far > 1) this.jump(); } // vừa nối lại thì máy chủ còn giữ chỗ cũ
    if (this.net.layout) this.blank = 0; else if (this.leads && (this.blank = (this.blank ?? 0) + dt) > 2) { this.blank = 0; this.share(); } // máy chủ vừa khởi động lại thì chủ phòng gửi lại trạng thái
    { const L = this.net.layout; if (L && L !== this.seen && !(performance.now() - this.sentL < 900)) { this.seen = L; this.a.onLayout(L); } }
    if (this.voice && (this.vt += dt) >= 0.1) {
      this.vt = 0; const m = new Map(); for (const s of seen) m.set(s.id, { x: s.x, y: 1.5, z: s.z, zone: 0, profile: s.p.voiceProfile, canSpeak: s.p.voice !== VoiceState.Off });
      camera.getWorldDirection(v); this.voice.update({ x: actor.x, y: 1.5, z: actor.z, cameraYaw: Math.atan2(v.x, v.z), zone: 0 }, m);
    }
  }
  /** Người đứng gần nhất trong tầm d mét: [x, z] hoặc null. */
  nearest(d) { let to = null; for (const [x, z] of this.dots()) { const r = Math.hypot(x - this.a.actor.x, z - this.a.actor.z); if (r < d && r > 0.2) { d = r; to = [x, z]; } } return to; }
  /** Chỗ của bạn bè, để vẽ lên bản đồ. */
  dots() { return this.active ? [...this.people.values()].filter(g => g.x !== undefined).map(g => [g.x, g.z]) : []; }
}

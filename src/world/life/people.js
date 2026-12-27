// Cư dân trong thế giới: hình ảnh và đi lại của cộng đồng do bộ não chung điều khiển.
// Bộ não chỉ quyết định "tới chỗ nào, làm gì" mỗi 12 giây. Đi đường, tránh va, ngồi xuống, diễn động tác là phần tất định ở đây.
import * as THREE from 'three';
import { Avatar } from '../avatar.js';
import { HOLD, SEAT } from '../moves.js';
import { Community, ACTS, NEED_NAMES, TRAIT_NAMES } from './minds.js';
import { Brain } from './brain.js';
import { Story, localStore } from './story.js';
import { Paths } from './paths.js';
import { FOLK, SPOTS, born, custom } from './cast.js';
import { groundHeight } from '../terrain.js';
import { LEVEL } from '../layout.js';
import { shaper, build } from './forms.js';
import { ready, HAND, GEAR, lapBook, buoy } from './light.js';

const P = Math.PI / 180, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), v = new THREE.Vector3(), PACE = 1.25, KEY = 'the-gioi:cu-dan', MINE = 'the-gioi:nguoi-tu-tao', BUOY = ['#f0605a', '#3f8fe0', '#f2b83a', '#3fae7a'], HOURS = { dawn: [6, 2], day: [9, 7], sunset: [16.8, 1], dusk: [18.8, .8], night: [21, 1] };
const DO = { chat: ['Talk', 'Listen', 'Talk2', 'Nod2', 'Talk4', 'Listen2', 'Talk5', 'Laugh', 'Talk6'], exercise: ['Squat', 'RaiseArms', 'Stretch', 'ShakeArms', 'JumpSquat'], shop: ['Look', 'Think', 'Idle3', 'Look2'], view: ['Look', 'Idle2', 'Stretch', 'Idle4', 'TouchHair'], rest: ['Idle2', 'Yawn', 'Idle5'], Present: ['Present', 'PresentR', 'Idle', 'Bow', 'Present2'] };
const HANDS = { read: 'ReadUp', study: 'ReadUp', eat: 'Eating', fish: 'Fishing', garden: 'Watering' };
export const saved = () => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return {}; } };

export const mine = () => { try { const l = JSON.parse(localStorage.getItem(MINE)); return Array.isArray(l) ? l.slice(0, 30) : []; } catch { return []; } };
export const LIMIT = 100;

export class People {
  constructor({ scene, nav, stand, url, bounds, roads, time, phone, player }) {
    Object.assign(this, { scene, nav, stand, url, time, phone, player }); this.on = false; this.max = phone ? 10 : 20; this.show = phone ? 6 : 12; this.reach = phone ? 38 : 60; this.keep = phone ? 14 : 36; this.own = mine(); this.bodies = []; this.paths = new Paths(nav, bounds, roads); this.frame = 0; this.group = new THREE.Group(); this.group.name = 'cư dân'; scene.add(this.group); this.dt = 0;
  }
  get hour() { const [a, d] = HOURS[this.time()]; return a + d * (this.town.n ?? 0) % 150 / 150; }
  /** Bật hoặc tắt. count: số cư dân. Lần đầu mới tải trọng số và dựng người, từng người một. */
  async set(on, count = this.max) {
    count = Math.max(1, Math.min(LIMIT, Math.round(count) || 10)); this.on = on; this.max = count; try { localStorage.setItem(KEY, JSON.stringify({ on, count })); } catch { /* chế độ riêng tư */ } this.group.visible = on; if (!on) return this.changed?.();
    this.brain ??= fetch(this.url('models/brain.json')).then(r => { if (!r.ok) throw new Error('brain ' + r.status); return r.json(); }).then(j => new Brain(j)); let brain; try { [brain] = await Promise.all([this.brain, ready]); } catch (e) { console.error(e); this.brain = null; this.on = false; this.group.visible = false; this.changed?.(); return; }
    const own = this.own.map(custom), folk = [...pick(count), ...own], sig = JSON.stringify([!!this.shared, folk]); if (this.sig !== sig) { this.sig = sig; this.town = new Community(brain, folk, SPOTS, () => this.hour); if (!this.shared) this.town.story = this.life ??= new Story(localStore); for (const b of this.bodies) b.f = this.town.folk.find(f => f.id === b.id) ?? null; } this.changed?.(); this._fill();
  }
  async _fill() { if (this.making) return; this.making = true; try { await this._make(); } catch (e) { console.error(e); } finally { this.making = false; } }
  /** Thêm, sửa hoặc xóa người do người chơi tạo; lưu trên máy này. */
  edit(c, remove) { const i = this.own.findIndex(q => q.id === c.id); if (remove) { if (i >= 0) this.own.splice(i, 1); } else if (i >= 0) this.own[i] = c; else if (this.own.length < 30) this.own.push(c); try { localStorage.setItem(MINE, JSON.stringify(this.own)); } catch { /* chế độ riêng tư */ } const b = this.bodies.findIndex(q => q.id === c.id); if (b >= 0) this._drop(this.bodies[b]); return this.set(true); }
  /** Chơi chung thì mọi máy phải thấy cùng một cộng đồng nên dùng bản tính theo giờ; chơi một mình thì dùng làng riêng, nhớ lâu. */
  mode(shared) { if (!!this.shared === !!shared) return; this.life?.save(); this.shared = !!shared; for (const b of this.bodies) b.follow = false; if (this.on) void this.set(true); this.changed?.(); }
  get story() { return this.on && this.town?.block >= 0 ? this.town.story ?? null : null; }
  /** Nơi đang đứng của một cư dân, kể cả người ở xa. */
  where(id) { const b = this.bodies.find(q => q.id === id && q.f), f = this.town?.folk.find(q => q.id === id); return b ? [b.x, b.z] : f ? [f.x, f.z] : null; }
  _drop(b) { this.bodies.splice(this.bodies.indexOf(b), 1); b.me.root.removeFromParent(); b.ring?.removeFromParent(); b.me.root.traverse(o => { if (o.isMesh) for (const m of [o.material].flat()) if (o.isSkinnedMesh) m.dispose(); if (o.skeleton) o.skeleton.dispose(); }); }
  /** Dựng hình những người ở gần người chơi, từng người một; ai ở xa thì chỉ sống trong mô phỏng, không tốn bộ nhớ đồ họa. */
  async _make() {
    for (;;) {
      while (this.on && this.town.block < 0) await new Promise(r => setTimeout(r, 200)); if (!this.on) return;
      const has = new Set(this.bodies.filter(b => b.f).map(b => b.id)), f = this.town.folk.filter(q => !has.has(q.id) && this._far(q) < this.reach + 25).sort((a, b) => this._far(a) - this._far(b))[0]; if (!f) return;
      const old = this.bodies.find(b => !b.f) ?? (this.bodies.length >= this.keep ? this.bodies.filter(b => !b.me.root.visible).sort((a, b) => b.d - a.d)[0] : null); if (old) { if (old.f && old.d < this._far(f) + 8) return; this._drop(old); } else if (this.bodies.length >= this.keep) return;
      const me = await Avatar.lite(this.url, shaper(f)); await me.wear({ ...f.wear, bow: f.sex === 'm' ? 'off' : f.wear.bow, hair: f.sex === 'm' ? 'bob' : f.wear.hair }); dye(me, f.wear); const now = this.town.folk.find(q => q.id === f.id); if (now?.cur >= 0 && this.town.block >= 0) this.bodies.push(new Body(this, now, me)); // cộng đồng có thể vừa đổi trong lúc dựng hình await new Promise(r => setTimeout(r, 60));
    }
  }
  _far(f) { return Math.hypot(f.x - this.player.x, f.z - this.player.z); }
  update(dt, camera) {
    if (!this.on || !this.town || !this.paths.build(this.paths.row ? 5 : 8)) return; this.frame++; if (this.frame % 45 === 0) this._fill();
    const T = performance.now(); if (this.frame % 3 === 0 || this.town.block < 0) do this.town.catchUp(Date.now() / 1000, 1); while (this.town.late > 8 && performance.now() - T < 24); // vừa mở trang thì sống bù nhanh, mỗi khung hình tối đa 24 ms this.cost = (this.cost ?? 0) * .98 + (performance.now() - T) * .02;
    const list = this.bodies.filter(b => b.f); for (const b of this.bodies) if (!b.f) b.hide(); for (const b of list) b.d = Math.hypot(b.x - camera.position.x, b.z - camera.position.z); list.sort((a, b) => a.d - b.d); this.budget = 1;
    list.forEach((b, i) => { b.think(dt); b.draw(dt, i < this.show && b.d < this.reach, camera, this.frame + i); });
  }
  /** Người đứng gần nhất trong tầm r mét quanh người chơi. */
  nearest(r) { let best = null, d = r; for (const b of this.bodies) if (b.f && this.on && b.me.root.visible && Math.abs(b.y - this.player.y) < 1.5) { const q = Math.hypot(b.x - this.player.x, b.z - this.player.z); if (q < d) { d = q; best = b; } } return best; }
  /** Chỗ này có cư dân đang ngồi chưa. */
  taken(x, z) { return this.on && this.bodies.some(b => b.f && Math.hypot(b.x - x, b.z - z) < 0.5); }
  doing(f) { const a = ACTS[this.town.ax[f.cur]], b = this.bodies.find(q => q.f === f), way = b ? !b.here : !f.there; return (way ? 'đang đi ' : 'đang ') + (a[0] === 'work' && !way ? { Sweep: 'quét dọn', Present: 'mời khách' }[SPOTS[f.cur].how] ?? a[1] : SPOTS[f.cur].how === 'Swim' ? (way ? 'ra tắm biển' : 'tắm biển') : a[1]); }
  /** Lời kể khi hỏi chuyện: việc đang làm, nhu cầu mạnh nhất, mục tiêu, người thân nhất. */
  tell(f) {
    const n = f.need.map((q, i) => [q, i]).sort((a, b) => b[0] - a[0])[0], k = ['Mình thấy hơi mệt', 'Mình đang đói', 'Mình muốn gặp bạn bè', 'Mình thấy hơi chán', 'Mình muốn khám phá chỗ mới', 'Mình còn việc phải làm'][n[1]], rel = this.town.rel[f.i], j = rel.indexOf(Math.max(...rel)), pal = this.town.folk[j];
    return `${f.role[0].toUpperCase() + f.role.slice(1)}, ${f.years} tuổi, ${this.doing(f)}. ${n[0] > .35 ? k + '. ' : ''}Lát nữa mình định ${ACTS[f.goal][1]}.${rel[j] > .3 ? ` Mình thân nhất với ${pal.name}.` : ' Mình chưa thân với ai.'}`;
  }
  /** Tính cách nổi bật bằng chữ. */
  trait(f) { return f.pers.map((q, i) => [Math.abs(q), TRAIT_NAMES[i][q > 0 ? 1 : 0]]).sort((a, b) => b[0] - a[0]).slice(0, 2).map(q => q[1]).join(', '); }
  needs(f) { return f.need.map((q, i) => [NEED_NAMES[i], q]); }
  dots() { if (!this.on || !(this.town?.block >= 0)) return []; const by = new Map(this.bodies.filter(b => b.f).map(b => [b.id, b])); return this.town.folk.map(f => by.get(f.id) ?? f).map(b => [b.x, b.z]); }
}
/** Chọn n cư dân rải đều các khu, luôn cùng thứ tự để mọi máy giống nhau. */
export function pick(n) { const zones = [...new Set(FOLK.map(f => f.zone))], out = []; for (let i = 0; out.length < Math.min(n, FOLK.length); i++) for (const z of zones) { const f = FOLK.filter(q => q.zone === z)[i]; if (f && out.length < n) out.push(f); } for (let k = 0; out.length < n; k++) out.push(born(k)); return out; }

/** Màu tóc, áo ngoài bảng màu của tủ đồ. */
function dye(me, w) { const t = me.asset.tint; t.hair.value.set(w.hairC); t.hairShade?.value.set(w.hairC).multiplyScalar(0.55); if (w.topC) t.top.value.set(w.topC); if (t.pants) { t.pants.value.set(w.skirt); t.pantsShade.value.set(w.skirt).multiplyScalar(0.6); } }

class Body {
  constructor(world, f, me) {
    Object.assign(this, { w: world, f, id: f.id, me, walk: null, pace: 0, h: 0, here: false, at: -1, d: 0, wait: 0, acc: 0, side: (f.i % 2 ? 1 : -1) * .28 }); const k = this.form = build(me, f); me.root.scale.setScalar(k.size); this.seat = SEAT.reach * k.size; world.group.add(me.root); me.root.visible = false; this.held = {};
    for (const id of f.gear ?? []) { const [bone, make, [x, y, z], tilt] = GEAR[id], b = me.bones[bone], g = make(); g.traverse(o => { if (o.isMesh) o.castShadow = false; }); // gắn theo tư thế đứng: bù góc quay của xương
      me.root.updateMatrixWorld(true); const r = me.root.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(b.getWorldQuaternion(new THREE.Quaternion())).invert(); g.quaternion.copy(r).multiply(new THREE.Quaternion().setFromAxisAngle(v.set(1, 0, 0), tilt)); g.position.set(x, y, z).applyQuaternion(r); b.add(g); }
    this.settle(true);
  }
  get y() { return this.gy ?? 0; }
  /** Điểm đứng của mình ở một chỗ: [x, z, hướng]. */
  spot() {
    const s = SPOTS[this.f.cur], k = this.f.slot, h = s.rot * P; if (s.seats) { const q = s.seats[k % s.seats.length]; if (k < s.seats.length) return [q[0] + Math.sin(h) * this.seat, q[1] + Math.cos(h) * this.seat, h, true]; return [s.x + Math.sin(h) * 1.1 + Math.cos(h) * (k - 1.5), s.z + Math.cos(h) * 1.1 - Math.sin(h) * (k - 1.5), h]; }
    if (s.act === 'chat') { const far = Math.floor(k / 4), b = [0, Math.PI, Math.PI / 2, -Math.PI / 2][k % 4] + h + far * .78, R = .62 + far * .62; return this.fit(s.x + Math.sin(b) * R, s.z + Math.cos(b) * R, b + Math.PI); }
    const o = [0, 1.15, -1.15, 2.3][k % 4] * (s.act === 'exercise' ? 1.4 : 1), back = Math.floor(k / 4) * 1.2; return this.fit(s.x + Math.cos(h) * o - Math.sin(h) * back, s.z - Math.sin(h) * o - Math.cos(h) * back, h);
  }
  /** Chỗ đứng vướng đồ vật thì dịch sang ô trống sát bên. */
  fit(x, z, h) { const p = this.w.paths; if (this.w.nav.isFree(x, z, p.floor(x, z))) return [x, z, h]; const c = p.open(x, z); return c < 0 ? [x, z, h] : [p.x0 + c % p.w + .5, p.z0 + Math.floor(c / p.w) + .5, h]; }
  /** Đặt thẳng vào chỗ, dùng khi mới hiện hoặc không ai nhìn thấy. */
  settle(force) { const [x, z, h] = this.spot(); Object.assign(this, { x, z, h, walk: null, at: this.f.cur, slot: this.f.slot, here: true, pace: 0, step: 0 }); this.gy = this.w.paths.floor(x, z); this.wet = false; const sp = SPOTS[this.f.cur]; if (sp.sea) { const q = sp.sea[this.f.slot * 2 % sp.sea.length]; this.x = q[0]; this.z = q[1]; this.wet = true; } if (force) this.start(); else { this.me.stop(); this.start(); } }
  /** Bắt đầu việc ở chỗ vừa tới. */
  start() {
    const s = SPOTS[this.f.cur], me = this.me; this.here = true; this.turn = this.spot()[2]; this.list = null; this.next = 0; this.loop = null;
    if (s.sea) { this.wet = true; this.shore = this.spot(); this.step = this.f.slot * 2 % s.sea.length; return; }
    if (s.path) { this.step = this.f.slot * 2 % s.path.length; return; }
    if (s.seats && this.f.slot < s.seats.length) { this.loop = 'SitChair'; return; } if (s.ground) { this.loop = 'SitGround'; return; }
    const c = s.how === 'Sweep' ? 'Sweep' : HANDS[s.act]; if (c) this.loop = c; else this.list = DO[s.how] ?? DO[s.act] ?? DO.rest;
  }
  /** Đi cùng người chơi: bám sau lưng chừng hai mét, đường vướng thì tìm lối vòng. */
  trail(dt) {
    const { me, w } = this, p = w.player, d = Math.hypot(p.x - this.x, p.z - this.z); if ((this.follow -= dt) <= 0 || d > 45) { this.follow = 0; this.at = -1; this.here = false; this.walk = null; return false; }
    if (me.seated) { me.rise(); this.v = 0; return true; } if (me.rising || me.act?.air) { this.v = 0; return true; } this.here = false; this.wet = false; this.deep = false; this.loop = null; this.ox = this.oz = 0;
    if ((this.ask = (this.ask ?? 0) - dt) <= 0 && d > 2.4) { this.ask = .7; this.way = w.paths.find(this.x, this.z, p.x, p.z); this.wi = 1; } let t = d < 2 ? null : this.way?.[this.wi]; if (t && Math.hypot(t[0] - this.x, t[1] - this.z) < .5) t = this.way[++this.wi];
    let top = 0; if (t) { if (me.act) me.stop(); const want = Math.atan2(t[0] - this.x, t[1] - this.z); this.h += wrap(want - this.h) * (1 - Math.exp(-dt * 8)); top = (d > 7 ? 4 : d > 3.5 ? 2.4 : 1.3) * Math.max(.2, 1 - Math.abs(wrap(want - this.h)) * .7); } else if (d < 2.4) this.h += wrap(Math.atan2(p.x - this.x, p.z - this.z) - this.h) * (1 - Math.exp(-dt * 3));
    this.pace += Math.max(-dt * 8, Math.min(dt * 6, top - this.pace)); const nx = this.x + Math.sin(this.h) * this.pace * dt, nz = this.z + Math.cos(this.h) * this.pace * dt; if (w.paths.free(nx, nz) || !w.paths.free(this.x, this.z)) { this.x = nx; this.z = nz; } this.v = this.pace; return true;
  }
  think(dt) {
    const { f, me, w } = this, s = SPOTS[f.cur]; if (this.talking) { this.v = this.pace = 0; return; } if (this.follow && this.trail(dt)) return; // đang nói chuyện thì đứng lại
    if (this.at !== f.cur || this.slot !== f.slot) { // đổi chỗ
      if (w.town.late > 4 || !me.root.visible && this.d > w.reach + 12 && Math.hypot(SPOTS[f.cur].x - w.player.x, SPOTS[f.cur].z - w.player.z) > w.reach) { this.settle(); return; }
      if (me.act?.air) return; if (me.seated) { me.rise(); return; } if (me.rising) return; if (!w.budget) return; w.budget--; me.stop(); const [x, z] = this.spot(), at = this.wet && this.shore ? this.shore : null, q = w.paths.find(at?.[0] ?? this.x, at?.[1] ?? this.z, x, z), p = at && q ? [[this.x, this.z], ...q] : q; // đang ở dưới nước thì lội thẳng vào bờ trước
      this.at = f.cur; this.slot = f.slot; this.here = false; if (!p) { this.settle(); return; } this.walk = p; this.i = 1; this.end = true;
    }
    if (this.here && s.path && !this.walk) { if (!w.budget) return; w.budget--; this.step = (this.step + 1) % s.path.length; const p = s.path[this.step], q = w.paths.find(this.x, this.z, p[0], p[1]); if (q) { this.walk = q; this.i = 1; this.end = false; } }
    if (this.here && s.sea && !this.walk && !(me.act?.clip === 'Splash') && (this.next -= dt) <= 0) { this.step = (this.step + 1) % s.sea.length; this.walk = [[this.x, this.z], s.sea[this.step]]; this.i = 1; this.end = false; this.next = Math.random() * 3; }
    if (this.wet && this.at === f.cur && !s.sea) this.wet = this.z > this.shore?.[1] + .3;
    let v0 = 0; const hail = this.hail > 0; if (hail) this.hail -= dt;
    if (this.walk && !me.seated && !me.rising && !(me.act && hail)) {
      let t = this.walk[this.i], dx = t[0] - this.x, dz = t[1] - this.z, d = Math.hypot(dx, dz), last = this.i === this.walk.length - 1; const run = s.run && this.here;
      if (d < (last ? .06 : .55)) { if (last) { this.walk = null; if (this.end) { this.x = t[0]; this.z = t[1]; this.start(); } } else this.i++; }
      else { if (!last && d > 1.2) { const k = this.side / d; dx += -dz * k; dz += dx * k; } // đi lệch một bên để hai người không húc nhau
        const want = Math.atan2(dx, dz); this.h += wrap(want - this.h) * (1 - Math.exp(-dt * 7)); const off = Math.abs(wrap(want - this.h)); let top = (run ? 2.5 : PACE * (1 + f.pers[1] * .12)) * (this.wet && LEVEL.sea - this.gy > .25 ? .45 : 1) * this.form.pace * (last ? Math.min(1, .3 + d) : 1) * Math.max(.15, 1 - off * .7);
        const P0 = w.player, px = P0.x - this.x, pz = P0.z - this.z, pd = Math.hypot(px, pz); if (pd < .95 && Math.abs(wrap(Math.atan2(px, pz) - this.h)) < .9 && (this.wait += dt) < 3) top = 0; else if (pd > 1.3) this.wait = 0;
        this.pace += Math.max(-dt * 6, Math.min(dt * 3.5, top - this.pace)); v0 = this.pace; const nx = this.x + Math.sin(this.h) * v0 * dt, nz = this.z + Math.cos(this.h) * v0 * dt; if (w.paths.free(nx, nz) || !w.paths.free(this.x, this.z) || last || this.wet) { this.x = nx; this.z = nz; } else { this.x += Math.sign(dx) * Math.min(Math.abs(dx), v0 * dt * .7); this.z += Math.sign(dz) * Math.min(Math.abs(dz), v0 * dt * .7); }
        if ((this.stuck = (this.stuck ?? 0) + dt) > 90) { this.stuck = 0; this.settle(); return; } }
      if (!this.walk) this.stuck = 0;
    } else this.pace = 0;
    this.v = v0;
    if (this.deep && !me.seated) { if (!me.act || !/^(Float|Splash)$/.test(me.act.clip)) me.perform('Float', { loop: true, mood: 'joy' }); else if (this.here && Math.random() < dt * .12) me.perform('Splash', { mood: 'joy' }); } else if (me.act?.clip === 'Float') me.stop();
    if (this.here && !this.walk && !hail && !s.sea) {
      if (s.act === 'chat') { const pal = f.company?.map(j => w.bodies.find(b => b.f?.i === j)).find(b => b?.here); this.turn = pal ? Math.atan2(pal.x - this.x, pal.z - this.z) : this.spot()[2]; this.list = pal ? DO.chat : DO.view; }
      this.h += wrap(this.turn - this.h) * (1 - Math.exp(-dt * 5));
      if (Math.abs(wrap(this.turn - this.h)) < .06) {
        if (this.loop) { if (!me.act) { me.perform(this.loop, { loop: true, lift: this.loop === 'SitChair' ? .015 + .44 * (1 - this.form.size) : 0 }); } }
        else if (this.list && !me.act && (this.next -= dt) <= 0) { const c = this.list[Math.floor(Math.random() * this.list.length)]; if (me.anim.actions[c]) me.perform(c, { loop: c === 'Squat' || c === 'JumpSquat' || c === 'RaiseArms', mood: /Laugh/.test(c) ? 'joy' : 'smile' }); this.next = .3 + Math.random() * 1.6; this.until = 9; }
        else if (me.act?.loop && this.list && (this.until -= dt) < 0) me.stop();
      }
    }
    if (me.seated && /^SitChair/.test(me.act.next ?? me.act.clip) || me.act?.clip === 'SitChairOut') { const a = this.spot(), k = this.seat * me.sunk; this.ox = -Math.sin(this.h) * k; this.oz = -Math.cos(this.h) * k; if (this.here) { this.x = a[0]; this.z = a[1]; } } else this.ox = this.oz = 0;
    // chào người chơi khi lại gần
    const pd = Math.hypot(w.player.x - this.x, w.player.z - this.z); if (pd > 9) this.met = false; else if (pd < 2.6 && !this.met && me.root.visible) { this.met = true; if (this.deep) { me.face.brief?.('joy', 2.5); w.hello?.(this); } else if (!this.walk && !me.act?.air) { this.hail = 2.6; if (!me.seated && !this.loop) { this.h = Math.atan2(w.player.x - this.x, w.player.z - this.z); me.perform('Wave', { mood: 'joy' }); } else me.face.brief?.('joy', 2.5); w.hello?.(this); } }
  }
  /** Độ cao bàn chân: trên cạn là mặt đất, dưới biển thì lội tới ngực rồi nổi theo phao. */
  sink() {
    if (!this.wet) { this.gy = this.w.nav.floorAt(this.x, this.z, this.gy + .5); this.deep = false; } else { const g = groundHeight(this.x, this.z), k = this.form.size, up = LEVEL.sea - 1.13 * k + Math.sin(performance.now() / 900 + this.f.i) * .035; this.deep = g < up; this.gy = Math.max(g, up); }
    if (this.wet && !this.ring) { this.ring = buoy(BUOY[this.f.i % 4]); this.w.group.add(this.ring); } if (this.ring) { this.ring.visible = this.wet && LEVEL.sea - this.gy > .5 * this.form.size && this.me.root.visible; const k = this.form.size; this.ring.position.set(this.x, this.gy + 1.1 * k, this.z); this.ring.scale.setScalar(k * .92); this.ring.rotation.y = this.h; }
  }
  hide() { this.me.root.visible = false; if (this.ring) this.ring.visible = false; }
  draw(dt, show, camera, k) {
    const { me } = this; if (!show) { if (me.root.visible) this.hide(); this.acc += dt; if (this.acc > .5) { me.anim.update(this.acc); this.deep = this.wet && groundHeight(this.x, this.z) < LEVEL.sea - 1.13 * this.form.size; if (me.act) me.place(0, this.x, this.gy, this.z, this.h, this.v ?? 0, null); this.acc = 0; } return; }
    this.acc += dt; const every = this.d < 14 ? 1 : this.d < 28 ? 2 : 3; if (me.root.visible && k % every) { me.root.position.x = this.x + (this.ox ?? 0); me.root.position.z = this.z + (this.oz ?? 0); return; }
    const d = Math.min(.12, this.acc), near = this.d < (this.w.phone ? 7 : 13); this.acc = 0; me.root.visible = true; this.sink(); me.asset.phys.rest = this.d > (this.w.phone ? 5 : 10);
    me.place(d, this.x + (this.ox ?? 0), this.wet ? this.gy : this.w.stand(this.x, this.z, this.gy), this.z + (this.oz ?? 0), this.h, this.deep ? 0 : this.v ?? 0, near ? camera : null); me.root.scale.setScalar(this.form.size);
    if (near !== this.nearNow) { this.nearNow = near; for (const l of Object.values(me.asset.sets)) for (const o of l) if (o.userData.line) o.visible = near && l[0].visible; else if (/^(eyehi|mouth)$/.test(o.material.name)) o.visible = near; }
    const c = me.anim.name, s = SPOTS[this.f.cur], want = HOLD[c] ? c : c === 'SitChair' && this.here && (s.act === 'read' || s.act === 'study') ? 'lap' : null; if (want !== this.now) { if (this.now) this.held[this.now].visible = false; this.now = want; if (want) { let g = this.held[want]; if (!g) { g = this.held[want] = want === 'lap' ? lapBook() : HAND[want](); if (want === 'lap') me.root.add(g); else { const o = new THREE.Group(); o.matrixAutoUpdate = false; o.matrix.copy(HOLD[want].m); o.add(g); me.bones[HOLD[want].bone].add(o); g = this.held[want] = o; } } g.visible = true; } }
  }
}

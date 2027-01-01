// Cư dân trong thế giới: hình ảnh và đi lại của cộng đồng do bộ não chung điều khiển.
// Bộ não chỉ quyết định "tới chỗ nào, làm gì" mỗi 12 giây. Đi đường, tránh va, ngồi xuống, diễn động tác là phần tất định ở đây.
import { far } from './far.js';
import * as THREE from 'three';
import { Avatar } from '../avatar.js';
import { HOLD, SEAT } from '../moves.js';
import { Community, ACTS, TICKS, NEED_NAMES, TRAIT_NAMES } from './minds.js';
import { Brain } from './brain.js';
import { Story, localStore } from './story.js';
import { Paths } from './paths.js';
import { FOLK, born, custom } from './cast.js';
import { ALL_SPOTS as SPOTS, CREW, NAMED, dutyOf } from './roles.js';
import { gameOf } from './games.js';
import { Loose, crowd } from './physics.js';
import { Quarrel } from './quarrel.js';
import { Greet } from './greet.js';
import { Figures } from './figure.js';
import { Presence, beachy } from './presence.js';
import { Meet } from './meet.js';
import { Ripple } from './ripple.js';
import { Dog } from './dog.js';
import { skyAt } from './calendar.js';
import { groundHeight } from '../terrain.js';
import { LEVEL, RAIL } from '../layout.js';
import { musing } from './words.js';
import { dressNew } from './viet.js';
import { PASS } from '../doorway.js';
import { shaper, build } from './forms.js';
import { ready, HAND, GEAR, lapBook, buoy } from './light.js';

const P = Math.PI / 180, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), v = new THREE.Vector3(), PACE = 1.25, KEY = 'the-gioi:cu-dan', MINE = 'the-gioi:nguoi-tu-tao', BUOY = ['#f0605a', '#3f8fe0', '#f2b83a', '#3fae7a'], HOURS = { dawn: [5.5, 1.5], morning: [7.5, 2.4], day: [10, 4], afternoon: [14.2, 2.2], sunset: [16.8, 1], dusk: [18.8, .8], night: [21, 1], late: [23.6, .39] };
const DO = { chat: ['Talk', 'Listen', 'Talk2', 'Nod2', 'Talk4', 'Listen2', 'Talk5', 'Laugh', 'Talk6'], exercise: ['Squat', 'RaiseArms', 'Stretch', 'ShakeArms', 'JumpSquat'], shop: ['Look', 'Think', 'Idle3', 'Look2'], view: ['Look', 'Idle2', 'Stretch', 'Idle4', 'TouchHair'], rest: ['Idle2', 'Yawn', 'Idle5'], Present: ['Present', 'PresentR', 'Idle', 'Bow', 'Present2'] };
const HANDS = { read: 'ReadUp', study: 'ReadUp', eat: 'Eating', fish: 'Fishing', garden: 'Watering' };
/** Lần mở trước còn dùng mức 10 hoặc 20 người thì chuyển sang đủ cả làng có vai. */
export const saved = () => { try { const s = JSON.parse(localStorage.getItem(KEY)) ?? {}; if (!s.v && s.count <= 20) delete s.count; if (s.count === 55) s.count = NAMED.length; return s; } catch { return {}; } };

export const mine = () => { try { const l = JSON.parse(localStorage.getItem(MINE)); return Array.isArray(l) ? l.slice(0, 30) : []; } catch { return []; } };
export const LIMIT = 100;

export class People {
  constructor({ scene, nav, stand, url, bounds, roads, time, phone, player }) {
    Object.assign(this, { scene, nav, stand, url, time, phone, player }); this.on = false; this.max = NAMED.length; this.show = phone ? 7 : 18; this.reach = phone ? 38 : 60; this.keep = phone ? 16 : 40; this.games = new Map(); this.quarrel = new Quarrel(this); this.meet = new Meet(this); this.ripple = new Ripple(this); this.greet = new Greet(this); this.loose = new Loose(this); this.mute = 0; this.own = mine(); this.bodies = []; this.paths = new Paths(nav, bounds, roads); this.frame = 0; this.group = new THREE.Group(); this.group.name = 'cư dân'; scene.add(this.group); this.dt = 0; this.pres = new Presence(); this.fig = new Figures(this.group); this.clock = 0; this.turn = 0; this.queue = new Set();
  }
  /** Tàu sắp qua hoặc đang qua chỗ x: cùng luật với thanh chắn. */
  train(x) { const t = this.rail; if (!t) return false; const d = (x - t.x + 6) * t.dir; return d > -14 && d < 42 && t.x > -78 && t.x < 116; }
  /** Ngày tự trôi: giờ trời theo nhịp sống của làng; chỉ dùng khi chơi một mình. */
  get flow() { return this.auto && this.story ? skyAt((this.town.n % TICKS) / TICKS) : null; }
  get hour() { const w = this.flow; if (w && w[0] === this.time()) { const [a, d] = HOURS[w[0]]; return a + d * w[1]; } const [a, d] = HOURS[this.time()]; return a + d * ((this.town?.n ?? performance.now() / 2000) % 150) / 150; }
  /** Bật hoặc tắt. count: số cư dân. Lần đầu mới tải trọng số và dựng người, từng người một. */
  async set(on, count = this.max) {
    count = Math.max(1, Math.min(LIMIT, Math.round(count) || 10)); this.on = on; this.max = count; if (!this.shared) try { localStorage.setItem(KEY, JSON.stringify({ on, count, v: 2 })); } catch { /* chế độ riêng tư */ } this.group.visible = on; if (!on) return this.changed?.();
    this.brain ??= fetch(this.url('models/brain.json')).then(r => { if (!r.ok) throw new Error('brain ' + r.status); return r.json(); }).then(j => new Brain(j)); let brain; try { [brain] = await Promise.all([this.brain, ready]); } catch (e) { console.error(e); this.brain = null; this.on = false; this.group.visible = false; this.changed?.(); return; }
    const own = this.shared ? [] : this.own.map(custom), folk = [...pick(count), ...own].map(f => ({ ...f, duty: dutyOf(f.id) })), sig = JSON.stringify([!!this.shared, folk]); if (this.sig !== sig) { this.sig = sig; this.town = new Community(brain, folk, SPOTS, () => this.hour); this.town.since = this.since ?? 0; if (!this.shared) this.town.story = this.life ??= new Story(localStore); for (const f of this.town.folk) f.p = this.pres.of(f); for (const b of this.bodies) b.f = this.town.folk.find(f => f.id === b.id) ?? null; } this.changed?.(); this._fill();
  }
  async _fill() { if (this.making) return; this.making = true; try { await this._make(); } catch (e) { console.error(e); } finally { this.making = false; } }
  /** Thêm, sửa hoặc xóa người do người chơi tạo; lưu trên máy này. */
  edit(c, remove) { const i = this.own.findIndex(q => q.id === c.id); if (remove) { if (i >= 0) this.own.splice(i, 1); } else if (i >= 0) this.own[i] = c; else if (this.own.length < 30) this.own.push(c); try { localStorage.setItem(MINE, JSON.stringify(this.own)); } catch { /* chế độ riêng tư */ } const b = this.bodies.findIndex(q => q.id === c.id); if (b >= 0) this._drop(this.bodies[b]); return this.set(true); }
  /** Chơi chung thì mọi máy phải thấy cùng một cộng đồng nên dùng bản tính theo giờ; chơi một mình thì dùng làng riêng, nhớ lâu. */
  mode(shared) { if (!!this.shared === !!shared) return; this.life?.save(); this.shared = !!shared; for (const b of this.bodies) b.follow = false; if (!shared) { this.since = 0; const s = saved(); void this.set(s.on !== false, s.count ?? NAMED.length); } else if (this.on) void this.set(true); this.changed?.(); }
  /** Chủ phòng vừa đổi giờ hoặc số người: mọi máy sống lại từ cùng một mốc (giây) nên cả làng giống nhau. */
  sync(since, count) { this.since = since; if (this.town && this.town.since !== since) { this.town.since = since; this.town.block = -1; } if (count > 0 !== this.on || count > 0 && count !== this.max) void this.set(count > 0, count || this.max); }
  get story() { return this.on && this.town?.block >= 0 ? this.town.story ?? null : null; }
  /** Nơi đang đứng của một cư dân, kể cả người ở xa. */
  where(id) { const f = this.town?.folk.find(q => q.id === id); if (!f?.p) return null; f.p.need = this.pres.t + 60; return f.p.out ? [f.p.x, f.p.z] : f.p.door.at; } // đang cần gặp thì người ấy ra ngoài
  _drop(b) { this.bodies.splice(this.bodies.indexOf(b), 1); b.me.root.removeFromParent(); b.dog?.drop(); b.farm?.drop(); b.ring?.removeFromParent(); b.me.root.traverse(o => { if (o.isMesh) for (const m of [o.material].flat()) if (o.isSkinnedMesh) m.dispose(); if (o.skeleton) o.skeleton.dispose(); }); }
  /** Dựng hình những người ở gần người chơi, từng người một; ai ở xa thì chỉ sống trong mô phỏng, không tốn bộ nhớ đồ họa. */
  async _make() {
    for (;;) {
      while (this.on && this.town.block < 0) await new Promise(r => setTimeout(r, 200)); if (!this.on) return;
      const has = new Set(this.bodies.filter(b => b.f).map(b => b.id)), f = this.town.folk.filter(q => q.p.out && !has.has(q.id) && this._far(q) < this.reach + 25).sort((a, b) => this._far(a) - this._far(b))[0]; if (!f) return;
      const old = this.bodies.find(b => !b.f) ?? (this.bodies.length >= this.keep ? this.bodies.filter(b => !b.me.root.visible).sort((a, b) => b.d - a.d)[0] : null); if (old) { if (old.f && old.d < this._far(f) + 8) return; this._drop(old); } else if (this.bodies.length >= this.keep) return;
      const me = await Avatar.lite(this.url, shaper(f)); await me.wear({ ...f.wear, bow: f.sex === 'm' ? 'off' : f.wear.bow, hair: f.sex === 'm' ? 'bob' : f.wear.hair }); dye(me, f.wear); const now = this.town.folk.find(q => q.id === f.id); if (now?.cur >= 0 && now.p.out && this.town.block >= 0) this.bodies.push(new Body(this, now, me)); // cộng đồng có thể vừa đổi trong lúc dựng hình
      await new Promise(r => setTimeout(r, 60));
    }
  }
  _far(f) { const p = this.player, s = now(f), d = Math.hypot(f.p.x - p.x, f.p.z - p.z); return d + (s?.via && f.p.at === f.cur && d > 13 ? 60 : 0); } // người trong phòng kín: ở xa không thấy thì khỏi dựng
  /** Bóng thoại trên đầu; cách nhau một nhịp để không rối mắt. */
  say(b, text, s = 3) { if (!b.me.root.visible || Math.hypot(b.x - this.player.x, b.z - this.player.z) > 17) return; b.saying = s; this.speak?.(b, text, s); }
  game(s) { let g = this.games.get(s); if (!g) this.games.set(s, g = gameOf(this, s)); return g; }
  update(dt, camera) {
    if (!this.on || !this.town || !this.paths.build(this.paths.row ? 5 : 8)) return; this.frame++; if (this.frame % 45 === 0) this._fill();
    const T = performance.now(); this.town.catchUp(Date.now() / 1000, 1, this.town.late > 1 ? 5 : 1.5); // nghĩ rải đều qua các khung hình; vừa mở trang thì sống bù nhanh hơn, vẫn không quá 5 ms
    this.cost = (this.cost ?? 0) * .98 + (performance.now() - T) * .02;
    this.rhythm(dt); const list = this.bodies.filter(b => b.f?.p.out); for (const b of this.bodies) if (!b.f?.p.out) b.hide(); for (const b of list) { b.d = Math.hypot(b.x - camera.position.x, b.z - camera.position.z); if (b.here && b.spotNow?.via && b.d > 13) b.d += 60; } list.sort((a, b) => a.d - b.d); this.budget = 1;
    const P = this.player, was = this.was ?? { x: P.x, z: P.z }, k = 1 / Math.max(dt, 1e-3), far = Math.hypot(P.x - was.x, P.z - was.z) > 2, me = { x: P.x, z: P.z, y: P.y, r: 0.26, vx: far ? 0 : (P.x - was.x) * k, vz: far ? 0 : (P.z - was.z) * k, off: P.busy, ride: P.ride }; this.was = { x: P.x, z: P.z }; this.speed = Math.hypot(me.vx, me.vz);
    for (const g of this.games.values()) g.update(dt); this.quarrel.update(dt); this.meet.update(dt); this.ripple.update(dt); this.greet.update(dt); this.mute -= dt;
    const e = camera.matrixWorld.elements; let seen = 0; // người ở sau lưng máy quay thì khỏi vẽ
    list.forEach((b, i) => { const back = b.d > 8 && (b.x - camera.position.x) * -e[8] + (b.z - camera.position.z) * -e[10] < 0, show = !back && seen < this.show && b.d < this.reach; if (show) b.rank = seen++; b.think(dt); b.talk(dt); b.draw(dt, show, camera, this.frame + i); b.dog?.update(dt, b.me.root.visible && b.d < 34); b.steps(dt); }); this.distant(dt, camera);
    crowd(this, dt, list, me); this.loose.update(dt, [me, ...list.filter(b => b.me.root.visible && b.d < 25 && !b.me.seated).map(b => ({ x: b.x, z: b.z, y: b.gy, r: 0.2, vx: Math.sin(b.h) * (b.v ?? 0), vz: Math.cos(b.h) * (b.v ?? 0) }))]);
  }
  /** Điện thoại: khung hình vừa rồi quá nặng thì bớt người ở xa, nhẹ lại thì cho hiện thêm từng người. */
  ease({ triangles, calls }) { if (!this.phone || this.frame % 8) return; if (triangles > 585000 || calls > 210) this.show = Math.max(5, this.show - 1); else if (triangles < 545000 && calls < 185 && this.frame % 48 === 0) this.show = Math.min(9, this.show + 1); }
  /** Người đứng gần nhất trong tầm r mét quanh người chơi. */
  nearest(r) { let best = null, d = r; for (const b of this.bodies) if (b.f && this.on && !b.scene && b.me.root.visible && Math.abs(b.y - this.player.y) < 1.5) { const q = Math.hypot(b.x - this.player.x, b.z - this.player.z); if (q < d) { d = q; best = b; } } return best; }
  /** Chỗ này có cư dân đang ngồi chưa. */
  taken(x, z) { return this.on && this.bodies.some(b => b.f && Math.hypot(b.x - x, b.z - z) < 0.5); }
  doing(f) { if (!f.p.out) return 'đang ở trong nhà'; if (f.p.home) return 'đang về nhà'; const a = ACTS[this.town.ax[f.cur]], b = this.bodies.find(q => q.f === f), way = b ? !b.here : f.p.at !== f.cur, D = SPOTS[f.cur]; if (b?.scene) return b.scene === this.quarrel ? 'đang cãi nhau' : 'đang đứng nói chuyện'; if (b?.halt) return 'đang chờ tàu qua'; if (D.doing) return `đang ${way ? 'đi ' : ''}${D.doing}`; return (way ? 'đang đi ' : 'đang ') + (a[0] === 'work' && !way ? { Sweep: 'quét dọn', Present: 'mời khách' }[SPOTS[f.cur].how] ?? a[1] : SPOTS[f.cur].how === 'Swim' ? (way ? 'ra tắm biển' : 'tắm biển') : a[1]); }
  /** Lời kể khi hỏi chuyện: việc đang làm, nhu cầu mạnh nhất, mục tiêu, người thân nhất. */
  tell(f) {
    const n = f.need.map((q, i) => [q, i]).sort((a, b) => b[0] - a[0])[0], k = ['Mình thấy hơi mệt', 'Mình đang đói', 'Mình muốn gặp bạn bè', 'Mình thấy hơi chán', 'Mình muốn khám phá chỗ mới', 'Mình còn việc phải làm'][n[1]], rel = this.town.rel[f.i], j = rel.indexOf(Math.max(...rel)), pal = this.town.folk[j];
    return `${f.role[0].toUpperCase() + f.role.slice(1)}, ${f.years} tuổi, ${this.doing(f)}. ${n[0] > .35 ? k + '. ' : ''}Lát nữa mình định ${ACTS[f.goal][1]}.${rel[j] > .3 ? ` Mình thân nhất với ${pal.name}.` : ' Mình chưa thân với ai.'}`;
  }
  /** Tính cách nổi bật bằng chữ. */
  trait(f) { return f.pers.map((q, i) => [Math.abs(q), TRAIT_NAMES[i][q > 0 ? 1 : 0]]).sort((a, b) => b[0] - a[0]).slice(0, 2).map(q => q[1]).join(', '); }
  needs(f) { return f.need.map((q, i) => [NEED_NAMES[i], q]); }
  dots() { return this.on && this.town?.block >= 0 ? this.town.folk.filter(f => f.p.out).map(f => [f.p.x, f.p.z]) : []; }
  get out() { let n = 0; for (const f of this.town?.folk ?? []) if (f.p.out) n++; return n; }
  /** Đoàn đầu tiên ra biển đứng sau thanh chắn, đợi một chuyến tàu qua rồi mới sang. */
  shut(f) { const on = !this.shared && !this.passed && beachy(now(f).x, now(f).z); if (on) this.queue.add(f.id); return on; }
  /** Vào tới trong nhà. */
  inside(f) { const p = f.p; Object.assign(p, { out: false, home: null, walk: null, at: -1, stay: -1, x: p.door.at[0], z: p.door.at[1] }); const b = this.bodies.find(q => q.f === f); if (b) this._drop(b); }
  /** Nhịp cả làng: ai tới giờ thì ra khỏi nhà, hết giờ thì về. Mỗi lần chỉ một người qua cửa nên số người đổi dần, không đổi cùng lúc. */
  rhythm(dt) {
    const N = this.pres, T = this.town, S = this.shared, P = this.player; if (T.block < 0) return; if (!N.first) N.t += dt; { const on = this.train(14); if (on && (this.queue.size > 2 || N.t > 210)) this.coming = true; else if (this.coming && !on) this.passed = true; }
    if ((this.clock -= dt) > 0 || T.late > 4) return; this.clock = .45; const hour = this.hour, F = T.folk; let gone = N.first ? 1e9 : 1;
    for (let i = 0; i < F.length; i++) {
      const f = F[(i + this.turn) % F.length], p = f.p, s = SPOTS[f.cur], want = N.wants(p, hour, T.post(f, hour) >= 0, S), hold = N.hold(p, s, S), b = this.bodies.find(q => q.f === f); if (b?.follow > 0 || b?.talking) p.need = N.t + 30;
      if (!p.out) { if (!want || hold || !gone) continue; if (N.first) { if (Math.hypot(s.x - P.x, s.z - P.z) < 45) continue; p.out = true; this._put(f); continue; } gone--; this.turn += i + 1; Object.assign(p, { out: true, home: null, stay: -1, inside: true, at: -1, to: null, x: p.door.into[0], z: p.door.into[1], h: Math.atan2(p.door.at[0] - p.door.into[0], p.door.at[1] - p.door.into[1]), walk: null, wet: false, via: null }); continue; }
      p.stay = hold && !p.home ? (p.stay >= 0 ? p.stay : p.at >= 0 && !beachy(SPOTS[p.at].x, SPOTS[p.at].z) ? p.at : f.cur) : -1; if (hold && p.stay === f.cur) { p.stay = -1; p.home = this._home(p); continue; }
      if (want) { if (p.home && !p.inside) p.home = null; } else if (!p.home && !b?.scene && gone) { gone--; this.turn += i + 1; p.home = this._home(p); }
    }
    N.first = false; const n = this.out; if (n !== this.shown) { this.shown = n; this.counted?.(n); }
  }
  _home(p) { return { act: 'stroll', x: p.door.at[0], z: p.door.at[1], rot: Math.atan2(p.door.into[0] - p.door.at[0], p.door.into[1] - p.door.at[1]) / P, into: p.door.into, via: p.door.at }; }
  /** Đặt thẳng một người ở xa vào đúng chỗ. */
  _put(f) { const p = f.p, [x, z, h, chair] = standAt(this, f), s = now(f); Object.assign(p, { x, z, h, at: keyOf(f), slot: f.slot, walk: null, inside: false, wet: false, via: s.via ?? null, shore: null, sit: chair ? 1 : s.ground || [s.loop].flat().some(c => /Ground|Dig|Lie/.test(c ?? '')) ? 2 : 0, v: 0 }); if (s.sea) { p.shore = [x, z]; [p.x, p.z] = s.sea[f.slot * 2 % s.sea.length]; p.wet = true; } p.y = this._floor(p); }
  _floor(p) { return p.wet ? Math.max(groundHeight(p.x, p.z), LEVEL.sea - 1.13) : this.paths.floor(p.x, p.z); }
  /** Người chưa dựng hình đầy đủ vẫn đi bộ trên đúng con đường, đúng nhịp bước, dừng trước thanh chắn khi có tàu. */
  roam(f, dt) {
    const p = f.p, key = keyOf(f), s = now(f); if (p.at !== key || !p.home && p.slot !== f.slot && p.at >= 0) {
      if (p.to !== key || !p.walk) { if (this.town.late > 4 && !p.home && this._far(f) > 60) { this._put(f); return; } if (this.finds <= 0) return; this.finds--; const [x, z] = standAt(this, f), out = p.inside ? p.door.at : p.wet ? p.shore : p.via, q = this.paths.find(...(out ?? [p.x, p.z]), ...(s.via ?? [x, z])); if (!q) { if (p.home) this.inside(f); else if (this._far(f) > 60) this._put(f); return; } p.walk = [...(out ? [[p.x, p.z]] : []), ...q, ...(s.via ? [[x, z]] : [])]; p.i = 1; p.to = key; p.at = -1; p.sit = 0; p.sub = false; }
    } else if (!p.walk && s.path && !s.via && this.finds > 0 && this._far(f) < 170) { this.finds--; p.step = ((p.step ?? f.slot * 2) + 1) % s.path.length; const q = this.paths.find(p.x, p.z, ...s.path[p.step]); if (q) { p.walk = q; p.i = 1; p.sub = true; } }
    const w = p.walk; p.v = 0; if (!w) return; const t = w[p.i]; if (!t) { p.walk = null; return; } const dx = t[0] - p.x, dz = t[1] - p.z, d = Math.hypot(dx, dz), rz = RAIL.z - p.z, near = Math.abs(rz); p.h += wrap(Math.atan2(dx, dz) - p.h) * (1 - Math.exp(-dt * 6));
    if (near > 1.9 && near < 3.4 && rz * dz > 0 && (this.train(p.x) || this.shut(f))) return; const v = (s.run && p.sub ? 2.5 : PACE * (1 + f.pers[1] * .12)) * (p.wet ? .6 : 1), m = Math.min(d, v * dt); p.v = v; if (d > 1e-4) { p.x += dx / d * m; p.z += dz / d * m; }
    if (p.wet && p.shore && p.to === key && p.z < p.shore[1] + .3) p.wet = false; if (d - m < .05) { p.i++; if (p.inside) p.inside = false; if (p.i >= w.length) { p.walk = null; if (p.sub) p.sub = false; else if (p.home) this.inside(f); else this._put(f); } }
  }
  /** Vẽ mọi người trong tầm mắt chưa có hình đầy đủ, để không ai bất ngờ hiện ra khi lại gần. */
  distant(dt, camera) {
    this.finds = this.frame % 5 ? 0 : 1; const by = new Map(this.bodies.filter(b => b.f).map(b => [b.id, b])), e = camera.matrixWorld.elements, C = camera.position; this.fig.begin();
    for (const f of this.town.folk) {
      const p = f.p, b = by.get(f.id); if (!p.out) continue; if (b) { Object.assign(p, { x: b.x, z: b.z, h: b.h, y: b.gy, v: b.v ?? 0, at: b.here ? b.at : -1, slot: b.slot, walk: null, wet: b.wet, shore: b.shore, via: b.door?.at?.(-1) ?? null, inside: !!(p.inside && !b.walk), sit: b.me.seated ? (/Chair/.test(b.me.act?.clip ?? 'Chair') ? 1 : 2) : 0 }); if (b.me.root.visible) continue; }
      else { this.roam(f, dt); if (!p.out) continue; if (p.v && (this.frame + f.i) % 4 === 0) p.y = this._floor(p); }
      const dx = p.x - C.x, dz = p.z - C.z, d = Math.hypot(dx, dz); if (d > 230 || d < 3 || dx * -e[8] + dz * -e[10] < -2 || p.at === f.cur && now(f).via && d > 13) continue; p.beat = (p.beat ?? f.i) + dt * 4.6 * (p.v || 0); this.fig.put(f, p.x, p.y, p.z, p.h, p.beat, p.v ? Math.min(.6, .3 + p.v * .14) : 0, p.sit);
    }
    this.fig.end();
  }
}
/** Chọn n cư dân rải đều các khu, luôn cùng thứ tự để mọi máy giống nhau. */
export function pick(n) { const zones = [...new Set(FOLK.map(f => f.zone))], out = [], names = new Set(NAMED.map(f => f.name)); for (let i = 0; out.length < Math.min(n, FOLK.length); i++) for (const z of zones) { const f = FOLK.filter(q => q.zone === z)[i]; if (f && out.length < n) out.push(f); } for (const f of CREW) if (out.length < n) out.push(f); for (let k = 0; out.length < n; k++) { const f = dressNew(born(k), k); if (names.has(f.name)) f.name += ' ' + 'ABCDEGHKLM'[k % 10]; out.push(f); } return out; }

/** Màu tóc, áo ngoài bảng màu của tủ đồ. */
export function dye(me, w) { const t = me.asset.tint; t.hair.value.set(w.hairC); t.hairShade?.value.set(w.hairC).multiplyScalar(0.55); if (w.topC) t.top.value.set(w.topC); t.sleeve?.value.set(w.shirt ?? '#fafaff').multiply(new THREE.Color('#a7abc6')); t.brow?.value.set(w.hairC).multiplyScalar(0.5); if (t.pants) { t.pants.value.set(w.skirt); t.pantsShade.value.set(w.skirt).multiplyScalar(0.6); } }

/** Chỗ đứng vướng đồ vật thì dịch sang ô trống sát bên. */
const fit = (w, x, z, h) => { const p = w.paths; if (w.nav.isFree(x, z, p.floor(x, z))) return [x, z, h]; const c = p.open(x, z); return c < 0 ? [x, z, h] : [p.x0 + c % p.w + .5, p.z0 + Math.floor(c / p.w) + .5, h]; };
const now = f => f.p?.home ?? SPOTS[f.p?.stay >= 0 ? f.p.stay : f.cur], keyOf = f => (f.p?.home ? -2 : f.p?.stay >= 0 ? f.p.stay : f.cur);
/** Điểm đứng của một người ở chỗ đang nhắm tới: [x, z, hướng, có ghế]. */
function standAt(w, f, seat = SEAT.reach) {
    const s = now(f), k = f.slot, h = s.rot * P; if (s.into) return [...s.into, h]; if (s.pts) { const [x, z, r = 0] = s.pts[Math.max(0, s.who.indexOf(f.id)) % s.pts.length], a = r * P; return s.chair ? [x + Math.sin(a) * seat, z + Math.cos(a) * seat, a, true] : [x, z, a]; } if (s.seats) { const q = s.seats[k % s.seats.length]; if (k < s.seats.length) return [q[0] + Math.sin(h) * seat, q[1] + Math.cos(h) * seat, h, true]; return [s.x + Math.sin(h) * 1.1 + Math.cos(h) * (k - 1.5), s.z + Math.cos(h) * 1.1 - Math.sin(h) * (k - 1.5), h]; }
    if (s.act === 'chat') { const far = Math.floor(k / 4), b = [0, Math.PI, Math.PI / 2, -Math.PI / 2][k % 4] + h + far * .78, R = .62 + far * .62; return fit(w, s.x + Math.sin(b) * R, s.z + Math.cos(b) * R, b + Math.PI); }
    const o = [0, 1.15, -1.15, 2.3][k % 4] * (s.act === 'exercise' ? 1.4 : 1), back = Math.floor(k / 4) * 1.2; return fit(w, s.x + Math.cos(h) * o - Math.sin(h) * back, s.z - Math.sin(h) * o - Math.cos(h) * back, h);
}

class Body {
  constructor(world, f, me) {
    Object.assign(this, { w: world, f, id: f.id, me, walk: null, pace: 0, h: 0, here: false, at: -1, d: 0, wait: 0, acc: 0, side: (f.i % 2 ? 1 : -1) * .28 }); const k = this.form = build(me, f); me.root.scale.setScalar(k.size); this.seat = SEAT.reach * k.size; world.group.add(me.root); me.root.visible = false; this.held = {};
    for (const id of f.gear ?? []) { const [bone, make, [x, y, z], tilt] = GEAR[id], b = me.bones[bone], g = make(); g.traverse(o => { if (o.isMesh) o.castShadow = false; }); // gắn theo tư thế đứng: bù góc quay của xương
      me.root.updateMatrixWorld(true); const r = me.root.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(b.getWorldQuaternion(new THREE.Quaternion())).invert(); g.quaternion.copy(r).multiply(new THREE.Quaternion().setFromAxisAngle(v.set(1, 0, 0), tilt)); g.position.set(x, y, z).applyQuaternion(r); b.add(g); if (id === 'bag') this.bag = g; if (id === 'apron') this.bib = g; }
    this.enter(); if (f.dog) this.dog = new Dog(world, f.dog, this);
  }
  get y() { return this.gy ?? 0; }
  /** Việc đang làm; đang về nhà thì là cửa nhà, chưa tới lúc ra biển thì vẫn việc cũ. */
  get spotNow() { return this.f && now(this.f); }
  get key() { return keyOf(this.f); }
  /** Điểm đứng của mình ở một chỗ: [x, z, hướng]. */
  spot() { return standAt(this.w, this.f, this.seat); }
  /** Đặt thẳng vào chỗ, dùng khi mới hiện hoặc không ai nhìn thấy. */
  /** Lối từ chỗ trong phòng ra tới cửa: men theo lối giữa các bàn rồi qua đúng ô cửa. */
  exit(s, x, z) { return s.via ? [...(s.aisle?.(x, z) ?? []), s.via] : null; }
  /** Hiện hình đúng nơi người này đang ở: đang đi thì đi tiếp, đã tới thì làm việc ngay. */
  enter() { const p = this.f.p; if (p.at === this.key && !p.walk) { this.settle(true); return; } Object.assign(this, { x: p.x, z: p.z, h: p.h, at: -1, slot: -1, here: false, walk: null, wet: !!p.wet, shore: p.shore, door: p.inside ? [p.door.at] : p.via ? [p.via] : null }); this.gy = this.w.paths.floor(this.x, this.z); }
  settle(force) { const [x, z, h] = this.spot(); Object.assign(this, { x, z, h, walk: null, at: this.key, slot: this.f.slot, here: true, pace: 0, step: 0 }); this.gy = this.w.paths.floor(x, z); this.wet = false; this.scene = null; const sp = this.spotNow; this.door = this.exit(sp, x, z); if (sp.sea) { const q = sp.sea[this.f.slot * 2 % sp.sea.length]; this.x = q[0]; this.z = q[1]; this.wet = true; } if (force) this.start(); else { this.me.stop(); this.start(); } }
  /** Bắt đầu việc ở chỗ vừa tới. */
  start() {
    if (this.f.p.home) { this.w.inside(this.f); return; }
    const s = this.spotNow, me = this.me; this.here = true; this.turn = this.spot()[2]; this.list = null; this.next = 0; this.loop = null; this.game = null;
    if (s.pts) { const i = Math.max(0, s.who.indexOf(this.f.id)); this.stay = 6 + Math.random() * 9; if (s.game) { this.game = this.w.game(s); return; } if (s.path) { this.step = 0; this.duo = s.pair ? i : 0; return; } if (s.tour) this.step = (i * 2 + Math.floor(Math.random() * s.tour.length)) % s.tour.length; if (s.chair) { this.loop = 'SitChair'; return; } if (s.loop) { this.loop = Array.isArray(s.loop) ? s.loop[i] : s.loop; return; } if (s.treat) { this.loop = 'Eating'; return; } if (s.list) { this.list = s.list; return; } }
    if (s.sea) { this.wet = true; this.shore = this.spot(); this.step = this.f.slot * 2 % s.sea.length; return; }
    if (s.path) { this.step = this.f.slot * 2 % s.path.length; return; }
    if (s.seats && this.f.slot < s.seats.length) { this.loop = 'SitChair'; return; } if (s.ground) { this.loop = 'SitGround'; return; }
    const c = s.how === 'Sweep' ? 'Sweep' : HANDS[s.act]; if (c) this.loop = c; else this.list = DO[s.how] ?? DO[s.act] ?? DO.rest;
  }
  /** Đi cùng người chơi: bám sau lưng chừng hai mét, đường vướng thì tìm lối vòng. */
  trail(dt) {
    if (this.halt = Math.abs(RAIL.z - this.z) > 1.9 && Math.abs(RAIL.z - this.z) < 3.4 && (RAIL.z - this.z) * (this.w.player.z - this.z) > 0 && this.w.train(this.x)) { this.v = this.pace = 0; return true; } const { me, w } = this, p = w.player, d = Math.hypot(p.x - this.x, p.z - this.z); if ((this.follow -= dt) <= 0 || d > 45) { this.follow = 0; this.at = -1; this.here = false; this.walk = null; return false; }
    if (me.seated) { me.rise(); this.v = 0; return true; } if (me.rising || me.act?.air) { this.v = 0; return true; } this.here = false; this.wet = false; this.deep = false; this.loop = null; this.ox = this.oz = 0;
    if ((this.ask = (this.ask ?? 0) - dt) <= 0 && d > 2.4) { this.ask = .7; this.way = w.paths.find(this.x, this.z, p.x, p.z); this.wi = 1; } let t = d < 2 ? null : this.way?.[this.wi]; if (t && Math.hypot(t[0] - this.x, t[1] - this.z) < .5) t = this.way[++this.wi];
    let top = 0; if (t) { if (me.act) me.stop(); const want = Math.atan2(t[0] - this.x, t[1] - this.z); this.h += wrap(want - this.h) * (1 - Math.exp(-dt * 8)); top = (d > 7 ? 4 : d > 3.5 ? 2.4 : 1.3) * Math.max(.2, 1 - Math.abs(wrap(want - this.h)) * .7); } else if (d < 2.4) this.h += wrap(Math.atan2(p.x - this.x, p.z - this.z) - this.h) * (1 - Math.exp(-dt * 3));
    this.pace += Math.max(-dt * 8, Math.min(dt * 6, top - this.pace)); const nx = this.x + Math.sin(this.h) * this.pace * dt, nz = this.z + Math.cos(this.h) * this.pace * dt; if (w.paths.free(nx, nz) || !w.paths.free(this.x, this.z)) { this.x = nx; this.z = nz; } this.v = this.pace; return true;
  }
  think(dt) {
    const { f, me, w } = this, s = this.spotNow; if (this.talking) { this.v = this.pace = 0; return; } if (this.follow && this.trail(dt)) return; // đang nói chuyện thì đứng lại
    if (this.scene) { if (me.rising) return; this.scene.drive(this, dt); return; } if (this.shy) { if ((this.shy[0] -= dt) <= 0) this.shy = null; }
    if (this.at !== this.key || !f.p.home && this.slot !== f.slot) { // đổi chỗ
      if (w.town.late > 4 && !me.root.visible && this.d > 45 && !f.p.home) { this.settle(); return; }
      if (me.act?.air) return; if (me.seated) { me.rise(); return; } if (me.rising) return; if (!w.budget) return; w.budget--; me.stop(); const [x, z] = this.spot(), out = this.wet && this.shore ? [this.shore] : this.door ?? [], at = out.at(-1), to = s.via ?? [x, z], q = w.paths.find(at?.[0] ?? this.x, at?.[1] ?? this.z, ...to), p = q && [...(at ? [[this.x, this.z], ...out.slice(0, -1).map(k => [k[0], k[1], 1])] : []), ...q.map((k, i) => (at && !i ? [k[0], k[1], 1] : k)), ...(s.via ? [...this.exit(s, x, z).slice(0, -1).reverse().map(k => [k[0], k[1], 1]), [x, z, 1]] : [])]; this.door = this.exit(s, x, z); this.game = null; // đang ở dưới nước thì lội thẳng vào bờ trước
      this.at = this.key; this.slot = f.slot; this.here = false; if (!p) { this.settle(); return; } this.walk = p; this.i = 1; this.end = true;
    }
    if (this.here && s.path && !this.walk) { if (!w.budget) return; w.budget--; this.step = (this.step + 1) % s.path.length; const p = s.path[this.step], q = w.paths.find(this.x, this.z, p[0], p[1]); if (q) { this.walk = q; this.i = 1; this.end = false; } }
    if (this.game && this.here) { if (me.seated) me.rise(); this.game.drive(this, dt); return; }
    if (this.here && s.tour && !this.walk && (this.stay -= dt) <= 0 && w.budget) { w.budget--; this.stay = 8 + Math.random() * 10; this.step = (this.step + 1) % s.tour.length; const p = s.tour[this.step], q = w.paths.find(this.x, this.z, p[0], p[1]); if (q) { if (me.act && !me.act.air) me.stop(); this.walk = q; this.i = 1; this.end = false; this.turn = p[2] * P; } }
    if (this.here && s.pair && this.duo) { const l = w.bodies.find(b => b.f?.id === s.who[0] && b.f.cur === f.cur && b.here); if (l) { this.walk = null; const x = l.x + Math.cos(l.h) * .62 - Math.sin(l.h) * .1, z = l.z - Math.sin(l.h) * .62 - Math.cos(l.h) * .1; this.steer(dt, x, z, Math.hypot(x - this.x, z - this.z) > 1.4 ? 2.2 : (l.v || .5) + Math.hypot(x - this.x, z - this.z) * .8, l.h); return; } }
    if (this.here && s.sea && !this.walk && !(me.act?.clip === 'Splash') && (this.next -= dt) <= 0) { this.step = (this.step + 1) % s.sea.length; this.walk = [[this.x, this.z], s.sea[this.step]]; this.i = 1; this.end = false; this.next = Math.random() * 3; }
    if (this.wet && this.at === this.key && !s.sea) this.wet = this.z > this.shore?.[1] + .3;
    if (this.walk && Math.abs(this.x - 20.1) < 1.4 && Math.abs(this.z + 55) < 1.8) PASS.classroom = performance.now() + 900; // có người đi qua thì cửa lớp mở ra
    if (this.rush > 0) this.rush -= dt; const stop = this.halt; this.halt = false; let v0 = 0; const hail = this.hail > 0; if (hail) this.hail -= dt;
    if (this.walk && !me.seated && !me.rising && !(me.act && hail)) {
      let t = this.walk[this.i], dx = t[0] - this.x, dz = t[1] - this.z, d = Math.hypot(dx, dz), last = this.i === this.walk.length - 1; const run = s.run && this.here;
      if (d < (last ? .06 : t[2] ? .14 : .4)) { if (this.walk[this.i + 1]?.[2] && s.via && this.at === this.key && Math.hypot(w.player.x - this.x, w.player.z - this.z) > 14) { this.settle(); return; } if (last) { this.walk = null; if (this.end) { this.x = t[0]; this.z = t[1]; this.start(); } } else this.i++; }
      else { if (!last && d > 1.2 && !t[2]) { const k = this.side / d; dx += -dz * k; dz += dx * k; } // đi lệch một bên để hai người không húc nhau
        const want = Math.atan2(dx, dz); this.h += wrap(want - this.h) * (1 - Math.exp(-dt * 7)); const off = Math.abs(wrap(want - this.h)); let top = (run ? 2.5 : (this.rush > 0 ? 2.9 : PACE) * (1 + f.pers[1] * .12)) * (this.wet && LEVEL.sea - this.gy > .25 ? .45 : 1) * this.form.pace * (last ? Math.min(1, .3 + d) : 1) * Math.max(.15, 1 - off * .7);
        const P0 = w.player, px = P0.x - this.x, pz = P0.z - this.z, pd = Math.hypot(px, pz); if (pd < .95 && Math.abs(wrap(Math.atan2(px, pz) - this.h)) < .9 && (this.wait += dt) < 3) top = 0; else if (pd > 1.3) this.wait = 0;
        if (this.shy) { const q = this.shy[1], s = Math.sign(Math.sin(Math.atan2(q.x - this.x, q.z - this.z) - this.h)) || 1; this.x -= Math.cos(this.h) * s * dt * .5; this.z += Math.sin(this.h) * s * dt * .5; if (!w.paths.free(this.x, this.z)) { this.x += Math.cos(this.h) * s * dt * .5; this.z -= Math.sin(this.h) * s * dt * .5; } } // né sang bên
        { const rz = RAIL.z - this.z, near = Math.abs(rz); if (near > 1.9 && near < 3.4 && rz * Math.cos(this.h) > near * .35 && (w.train(this.x) || w.shut(f))) { top = 0; this.pace = Math.min(this.pace, .5); this.halt = true; if (!stop && (this.told ?? 0) < performance.now()) { this.told = performance.now() + 4e4; w.waits = (w.waits ?? 0) + 1; w.say(this, f.age === 'child' ? 'Tàu tới kìa! Vẫy tay đi!' : ['Chờ tàu qua đã.', 'Tàu tới rồi, đợi chút.', 'Thanh chắn hạ rồi.'][f.i % 3], 2.6); if (f.age === 'child' || f.pers[0] > .5) me.perform('Wave', { mood: 'joy' }); } } }
        this.pace += Math.max(-dt * 6, Math.min(dt * 3.5, top - this.pace)); v0 = this.pace; const nx = this.x + Math.sin(this.h) * v0 * dt, nz = this.z + Math.cos(this.h) * v0 * dt; if (w.paths.free(nx, nz) || !w.paths.free(this.x, this.z) || last || this.wet || t[2]) { this.x = nx; this.z = nz; } else { const a = this.walk[this.i - 1] ?? [this.x, this.z], ex = t[0] - a[0], ez = t[1] - a[1], u = Math.max(0, Math.min(1, ((this.x - a[0]) * ex + (this.z - a[1]) * ez) / (ex * ex + ez * ez || 1) + .25 / (Math.hypot(ex, ez) || 1))), gx = a[0] + ex * u - this.x, gz = a[1] + ez * u - this.z, l = Math.hypot(gx, gz) || 1; this.x += gx / l * Math.min(l, v0 * dt); this.z += gz / l * Math.min(l, v0 * dt); } // vướng thì trở lại đúng vạch đường đã tìm
        if ((this.stuck = (this.stuck ?? 0) + (this.halt ? 0 : dt)) > 90) { this.stuck = 0; this.settle(); return; } }
      if (!this.walk) this.stuck = 0;
    } else this.pace = 0;
    this.v = v0;
    if (this.deep && !me.seated) { if (!me.act || !/^(Float|Splash)$/.test(me.act.clip)) me.perform('Float', { loop: true, mood: 'joy' }); else if (this.here && Math.random() < dt * .12) me.perform('Splash', { mood: 'joy' }); } else if (me.act?.clip === 'Float') me.stop();
    if (this.here && !this.walk && !hail && !s.sea) {
      if (s.act === 'chat') { const pal = f.company?.map(j => w.bodies.find(b => b.f?.i === j)).find(b => b?.here); this.turn = pal ? Math.atan2(pal.x - this.x, pal.z - this.z) : this.spot()[2]; this.list = pal ? DO.chat : DO.view; }
      this.h += wrap(this.turn - this.h) * (1 - Math.exp(-dt * 5));
      if (Math.abs(wrap(this.turn - this.h)) < .06) {
        if (this.loop) { if (!me.act) { me.perform(this.loop, { loop: true, lift: this.loop === 'SitChair' ? .015 + .44 * (1 - this.form.size) : this.loop === 'SitLie' ? s.lift ?? 0 : 0 }); } }
        else if (this.list && !me.act && (this.next -= dt) <= 0) { const c = this.list[Math.floor(Math.random() * this.list.length)]; if (me.anim.actions[c]) me.perform(c, { loop: c === 'Squat' || c === 'JumpSquat' || c === 'RaiseArms', mood: /Laugh/.test(c) ? 'joy' : 'smile' }); this.next = .3 + Math.random() * 1.6; this.until = 9; }
        else if (me.act?.loop && this.list && (this.until -= dt) < 0) me.stop();
      }
    }
    if (me.seated && /^SitChair/.test(me.act.next ?? me.act.clip) || me.act?.clip === 'SitChairOut') { const a = this.spot(), k = this.seat * me.sunk; this.ox = -Math.sin(this.h) * k; this.oz = -Math.cos(this.h) * k; if (this.here) { this.x = a[0]; this.z = a[1]; } } else this.ox = this.oz = 0;
    // chào người chơi khi lại gần
    const pd = Math.hypot(w.player.x - this.x, w.player.z - this.z); if (pd > 9) this.met = false; else if (pd < 2.6 && !this.met && me.root.visible) { this.met = true; if (this.deep) { me.face.brief?.('joy', 2.5); w.hello?.(this); } else if (!this.walk && !me.act?.air) { this.hail = 2.6; if (!me.seated && !this.loop) { this.h = Math.atan2(w.player.x - this.x, w.player.z - this.z); me.perform('Wave', { mood: 'joy' }); } else me.face.brief?.('joy', 2.5); w.hello?.(this); } }
  }
  /** Chạy thẳng tới một điểm gần, tới nơi thì quay mặt về hướng face. Trả về khoảng cách còn lại. */
  steer(dt, x, z, top, face) {
    const { me, w } = this, dx = x - this.x, dz = z - this.z, d = Math.hypot(dx, dz), busy = me.act && !me.act.loop; let go = 0; if (me.seated) { me.rise(); this.v = 0; return d; } if (d > .16 && !busy && !me.rising) { if (me.act) me.stop(); const want = Math.atan2(dx, dz); this.h += wrap(want - this.h) * (1 - Math.exp(-dt * 10)); go = Math.min(top, d * 4) * this.form.pace * Math.max(.2, 1 - Math.abs(wrap(want - this.h)) * .6); } else this.h += wrap(face - this.h) * (1 - Math.exp(-dt * 8));
    this.pace += Math.max(-dt * 11, Math.min(dt * 9, go - this.pace)); if (busy) this.pace = 0; const nx = this.x + Math.sin(this.h) * this.pace * dt, nz = this.z + Math.cos(this.h) * this.pace * dt; if (this.pace > .02) { if (w.paths.free(nx, nz) || !w.paths.free(this.x, this.z)) { this.x = nx; this.z = nz; } else if (w.paths.free(nx, this.z)) this.x = nx; else if (w.paths.free(this.x, nz)) this.z = nz; } this.v = this.pace; return d;
  }
  /** Tìm đường tới gần một người, dừng cách `gap` mét. */
  approach(dt, x, z, top, gap) {
    const d = Math.hypot(x - this.x, z - this.z); if (d <= gap) return this.steer(dt, this.x, this.z, 1, Math.atan2(x - this.x, z - this.z)); if (d < 2.4) return this.steer(dt, x, z, top, 0);
    if ((this.ask = (this.ask ?? 0) - dt) <= 0) { this.ask = 1; this.way = this.w.paths.find(this.x, this.z, x, z); this.wi = 1; } let t = this.way?.[this.wi]; if (t && Math.hypot(t[0] - this.x, t[1] - this.z) < .6) t = this.way[++this.wi]; return this.steer(dt, t?.[0] ?? x, t?.[1] ?? z, top, 0);
  }
  /** Nói bâng quơ đúng việc đang làm, và câu trả lời hẹn sẵn. */
  talk(dt) {
    if (this.saying > 0) this.saying -= dt; if (this.later && (this.later[0] -= dt) <= 0) { const [, t, c] = this.later; this.later = null; this.w.say(this, t); if (c && !this.me.seated) this.me.perform(c, { mood: 'smile' }); return; }
    const s = this.spotNow; if (!this.here && !this.walk || this.scene || this.w.mute > 0 || !this.me.root.visible || Math.hypot(this.x - this.w.player.x, this.z - this.w.player.z) > 11) return; if ((this.idle = (this.idle ?? Math.random() * 6) - dt) > 0) return; this.idle = (s.say ? 11 : 18) + Math.random() * 16; this.w.mute = 2.2; const line = musing(this.here ? s : { act: 'stroll' }, this.x, this.z, this.w.hour, this.spoke); this.spoke = line; this.w.say(this, line, 2.2 + line.length * .045); this.w.sfx?.('voice', this.x, this.z, .5, this.f);
  }
  /** Độ cao bàn chân: trên cạn là mặt đất, dưới biển thì lội tới ngực rồi nổi theo phao. */
  sink() {
    if (!this.wet) { this.gy = this.w.nav.floorAt(this.x, this.z, this.gy + .5); this.deep = false; } else { const g = groundHeight(this.x, this.z), k = this.form.size, up = LEVEL.sea - 1.13 * k + Math.sin(performance.now() / 900 + this.f.i) * .035; this.deep = g < up; this.gy = Math.max(g, up); }
    if (this.wet && !this.ring) { this.ring = buoy(BUOY[this.f.i % 4]); this.w.group.add(this.ring); } if (this.ring) { this.ring.visible = this.wet && LEVEL.sea - this.gy > .5 * this.form.size && this.me.root.visible; const k = this.form.size; this.ring.position.set(this.x, this.gy + 1.1 * k, this.z); this.ring.scale.setScalar(k * .92); this.ring.rotation.y = this.h; }
  }
  /** Tiếng chân người đi ngang gần mình, đúng theo mặt nền. */
  steps(dt) { if (this.d > 8 || !this.me.root.visible || !((this.v ?? 0) > .45) || !this.w.under) return; if ((this.foot = (this.foot ?? 0) - dt * (this.v > 2 ? 2.8 : 1.8)) > 0) return; this.foot = 1; this.w.sfx?.('step', this.x, this.z, this.v > 2 ? .5 : .32, this.w.under(this.x, this.z, this.gy)); }
  /** Xa thì vẽ bản gộp, gần hoặc đang ngồi thì vẽ đủ từng món. */
  swap(on) { if (on && !this.farm && !this.noFar) { this.farm = far(this.me); this.noFar = !this.farm; if (this.farm) this.farm.mesh.visible = false; } this.farm?.show(on); }
  hide() { if (this.dog) this.dog.update(0, false); this.me.root.visible = false; if (this.ring) this.ring.visible = false; }
  draw(dt, show, camera, k) {
    const { me } = this; if (!show) { if (me.root.visible) this.hide(); this.acc += dt; if (this.acc > .5) { me.anim.update(this.acc); this.deep = this.wet && groundHeight(this.x, this.z) < LEVEL.sea - 1.13 * this.form.size; if (me.act) me.place(0, this.x, this.gy, this.z, this.h, this.v ?? 0, null); this.acc = 0; } return; }
    this.acc += dt; const every = this.d < 14 ? 1 : this.d < 28 ? 2 : 3; if (me.root.visible && k % every) { me.root.position.x = this.x + (this.ox ?? 0); me.root.position.z = this.z + (this.oz ?? 0); return; }
    const d = Math.min(.12, this.acc), near = this.w.phone ? this.rank < 1 && this.d < 4.5 : this.d < 13; this.acc = 0; me.root.visible = true; this.sink(); me.asset.phys.rest = this.d > (this.w.phone ? 5 : 10);
    me.place(d, this.x + (this.ox ?? 0), this.wet ? this.gy : this.w.stand(this.x, this.z, this.gy), this.z + (this.oz ?? 0), this.h, this.deep ? 0 : this.v ?? 0, near ? camera : null); me.root.scale.setScalar(this.form.size);
    const wide = (this.d > (this.w.phone ? 5.5 : 15) + (this.farm?.mesh.visible ? 0 : .6) || this.w.phone && this.rank > 0 && this.d > 2.2) && !me.seated && !/Sit/.test(me.anim.name); if (!wide) this.swap(false); if (near !== this.nearNow) { this.nearNow = near; for (const l of Object.values(me.asset.sets)) for (const o of l) if (o.userData.line) o.visible = near && l[0].visible; else if (/^(eyehi|mouth)$/.test(o.material.name)) o.visible = near; }
    if (wide) this.swap(true);
    if (this.bib) this.bib.visible = !me.seated;
    if (this.bag) this.bag.visible = !(me.seated && this.here); // ngồi xuống thì bỏ cặp ra
    const c = me.anim.name, s = this.spotNow, want = HOLD[c] ? c : c === 'SitChair' && this.here && !s.chair && (s.act === 'read' || s.act === 'study') ? 'lap' : null; if (want !== this.now) { if (this.now) this.held[this.now].visible = false; this.now = want; if (want) { let g = this.held[want]; if (!g) { g = this.held[want] = want === 'lap' ? lapBook() : HAND[want](); if (want === 'lap') me.root.add(g); else { const o = new THREE.Group(); o.matrixAutoUpdate = false; o.matrix.copy(HOLD[want].m); o.add(g); me.bones[HOLD[want].bone].add(o); g = this.held[want] = o; } } g.visible = true; } }
  }
}

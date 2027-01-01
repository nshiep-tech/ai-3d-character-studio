// Chế độ nhiều người: vào phòng, thấy nhau, chat, nói chuyện theo khoảng cách. Chỉ nạp khi người dùng bấm "Vào cùng nhau".
import * as THREE from 'three';
import { createNet } from './net.ts'; import { NET, PROTOCOL_VERSION, VoiceState, packWear, radToDir, unpackWear } from './shared/protocol.ts';
import { createVoiceClient, reportVoice } from './voice/index.ts';
import { loadAnime } from '../character/AnimeLoader.js'; import { AnimeWardrobe } from '../character/AnimeWardrobe.js'; import { CharacterController } from '../character/CharacterController.js';
const KEY = 'a3cs-room-token', store = { get: () => { try { return sessionStorage.getItem(KEY); } catch { return null; } }, set: t => { try { sessionStorage.setItem(KEY, t); } catch { /* chế độ riêng tư */ } } }, v = new THREE.Vector3(), eye = { position: new THREE.Vector3() };
/** Địa chỉ máy chủ: public/online.json; khi thử trên máy mình thì ?server=http://localhost:2567. */
export async function serverUrl() { const q = new URLSearchParams(location.search).get('server') ?? ''; if (/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(q) && /^(localhost|127\.0\.0\.1)$/.test(location.hostname)) return q; try { const s = String((await (await fetch(new URL('online.json', document.baseURI), { cache: 'no-cache' })).json()).server ?? '').trim().replace(/\/+$/, ''); return /^https:\/\/[\w.-]+$/.test(s) ? s : ''; } catch { return ''; } }
export class Online {
  /** app: { ch, room, scene, camera, url, space, getWear(), onSwitch(k, on), ui } */
  constructor(app) { this.a = app; this.net = createNet(); this.voice = null; this.people = new Map(); this.token = ''; this.active = false; this.pending = {}; this.t = this.vt = 0; this.group = new THREE.Group(); this.group.name = 'guests'; app.scene.add(this.group); this.net.on('chat', m => app.ui.chat(m.from === this.net.selfId ? null : m.name, m.text, m.from)); this.net.on('notice', m => { this.why = m.text; app.ui.notice(m.text); }); this.net.onStatus(s => { if (!this.active) return; app.ui.link(s); if (s === 'online') this.a.ch.claim?.(this.seat ?? ''); if (s === 'offline') void this.leave(this.why ?? 'Mất kết nối với phòng.'); }); }
  async _post(path, body, auth) { try { const r = await fetch(this.url + path, { method: 'POST', headers: { 'content-type': 'application/json', ...(auth && { authorization: `Bearer ${auth}` }) }, body: JSON.stringify(body) }), d = await r.json().catch(() => null); return r.ok ? { ok: true, data: d } : { ok: false, text: d?.text ?? 'Máy chủ chưa sẵn sàng.' }; } catch { return { ok: false, text: 'Không kết nối được máy chủ.' }; } }
  /** Máy chủ miễn phí ngủ khi vắng khách: gọi dậy, chờ tối đa 100 giây. */
  async _wake(say) { const t0 = Date.now(); for (;;) { try { const r = await fetch(this.url + '/health', { signal: AbortSignal.timeout(20000) }), d = await r.json(); if (r.ok && d.ok) { this.proto = d.protocol; this.spaces = d.spaces ?? ['class', 'bedroom']; } return d.protocol === PROTOCOL_VERSION || d.protocol === 2 ? '' : 'Trang và máy chủ khác phiên bản. Bạn tải lại trang rồi thử lại nhé.'; } catch { /* chưa dậy */ } const s = Math.round((Date.now() - t0) / 1000); if (s > 100) return 'Máy chủ chưa trả lời. Bạn thử lại sau ít phút nhé.'; say(`Đang đánh thức máy chủ (${s} giây)…`); await new Promise(r => setTimeout(r, 2000)); } }
  /** Trả về '' khi vào được, hoặc câu báo lỗi. */
  async enter({ name, code, host }, say) {
    this.url = await serverUrl(); if (!this.url) return 'Phòng nhiều người chưa nối máy chủ. Hiện bạn vẫn dùng được studio một mình.'; const w = await this._wake(say); if (w) return w; if (!this.spaces.includes(this.a.space)) return 'Máy chủ đang cập nhật để mở khu này. Bạn thử lại sau vài phút nhé.'; say('Đang vào phòng…'); const old = store.get(), s = await this._post('/api/session', { displayName: name, ...(code && { accessCode: code }), ...(host && { hostCode: host }), ...(old && { previousToken: old }) }); if (!s.ok) return s.text;
    this.token = s.data.token; this.host = s.data.role === 'host'; store.set(this.token); this.why = null; try { await this.net.connect({ url: this.url, token: this.token, space: this.a.space, protocol: this.proto, wear: () => packWear(this.a.getWear()) }); } catch (e) { return e.message; }
    this.active = true; const me = this.net.me, ch = this.a.ch; { let d = 99, h = 0; this.net.players.forEach((p, id) => { const x = p.x - me.x, z = p.z - me.z, r = Math.hypot(x, z) / 100; if (id !== this.net.selfId && r < d) { d = r; h = Math.atan2(x, z); } }); this.seen = this.net.layout; if (this.old) this.a.onLayout('{"v":1,"b":{},"a":[]}'); else if (this.seen) this.a.onLayout(this.seen); else if (this.net.players.size === 1) this.layout(this.a.getLayout()); ch.place(me.x / 100, me.z / 100, h); ch.unstick(); } // quay mặt về phía người đã ở trong phòng
    this.seat = ''; ch.claim = async k => { if (this.old && /^g/.test(k)) return false; const r = await this.net.request('seat', { seat: k }); if (r.ok) this.seat = k; return r.ok; }; await ch.claim('');
    const vo = this.voice = createVoiceClient(); this.stop = reportVoice(this.net, vo); const go = () => { if (!this.active || this.voice !== vo) return; if (this.net.players.size < 2) { setTimeout(go, 700); return; } void vo.connect(async () => { const t = await this._post('/api/voice-token', {}, this.token); if (!t.ok) throw new Error(t.text); return t.data; }); }; go(); // chỉ nối voice khi có từ hai người, để tiết kiệm phút miễn phí
    return '';
  }
  async leave(why = '') { if (!this.active) return; this.active = false; this.a.ch.claim = null; this.stop?.(); const vo = this.voice; this.voice = null; for (const id of [...this.people.keys()]) this._drop(id); await Promise.allSettled([vo?.leave(), this.net.leave()]); this.a.ui.left(why); }
  chat(text) { return this.net.request('chat', { text }); }
  wear() { if (this.active) void this.net.request('wear', { wear: packWear(this.a.getWear()) }); }
  switch(k, on) { if (!this.active) return; this.pending[k] = performance.now(); void this.net.request('switch', { key: k, on }); }
  /** Máy chủ bản cũ chưa biết dùng chung cách bày: mọi người giữ phòng mặc định. */
  get old() { return this.proto === 2; }
  /** Gửi cách bày đồ cho mọi người trong phòng. */
  layout(s) { if (!this.active || this.old) return; this.seen = s; this.sentL = performance.now(); void this.net.request('layout', { layout: s }); }
  /** Mình có phải chủ phòng không, và tên chủ phòng. */
  get leads() { return !this.active || this.net.leader === this.net.selfId; }
  get leadName() { return this.net.players.get(this.net.leader)?.displayName ?? ''; }
  /** Các chỗ người khác đang ngồi hoặc nằm, và nơi họ đứng. */
  taken() { const l = []; if (this.active) this.net.players.forEach((p, id) => { if (id !== this.net.selfId && p.seat) l.push(p.seat); }); return l; }
  spots() { return this.active ? [...this.people.values()].filter(g => g.ch).map(g => g.ch.pos) : []; }
  /** Bật hoặc tắt micro. Trả về 'on' | 'off' | 'denied' | 'no-device'. */
  async mic(on) { if (!this.voice) return 'off'; const r = await this.voice.setMic(on ? 'open' : 'off'); return r === 'ok' ? (on ? 'on' : 'off') : r; }
  get talking() { return this.voice?.voiceState === VoiceState.Open; }
  _drop(id) { const g = this.people.get(id); this.people.delete(id); if (g?.seat === 'desk') this.a.room.setChairSlide(0); if (g?.ch) { this.group.remove(g.ch.root); g.ch.anim.mixer.stopAllAction(); g.ch.root.traverse(o => { if (o.isMesh) [].concat(o.material).forEach(m => m.dispose()); }); } this.a.ui.tag(id, null); }
  async _add(id) { const g = { ch: null, wear: null }; this.people.set(id, g); try { const as = await loadAnime(this.a.url('models/anime.glb')); if (this.people.get(id) !== g) return; as.root.name = 'guest'; const ch = new CharacterController(as, this.a.room); ch.ward = new AnimeWardrobe(as, ch, this.a.url); ch.idleT = -1e9; g.ch = ch; g.wear = null; this.group.add(as.root); } catch (e) { console.warn('Không dựng được nhân vật khách', e); this.people.delete(id); } }
  /** Gọi mỗi khung hình, sau khi nhân vật của mình đã cập nhật. */
  update(dt, camera) {
    if (!this.active) return; const { ch, room, ui } = this.a, seen = this.net.others(dt), alive = new Set(), me = ch.bodyPosition();
    for (const s of seen) {
      alive.add(s.id); let g = this.people.get(s.id); if (!g) { void this._add(s.id); continue; } if (!g.ch) continue; const p = s.p, c = g.ch;
      if (g.wear !== p.wear) { g.wear = p.wear; const w = unpackWear(p.wear), hex = x => (/^#[0-9a-f]{6}$/i.test(x ?? '') ? x : null); void c.ward.apply(w); c.setOutfit(hex(w.shirt) ?? '#fafaff', hex(w.skirt) ?? '#3b3e4c'); }
      if (g.seat === 'desk' && p.seat !== 'desk') room.setChairSlide(0); g.seat = p.seat; if (p.seat === 'desk') room.setChairSlide(s.slide); const lv = this.voice?.level(s.id) ?? 0; c.face.speech = lv > 0.02 ? 1 : 0; c.face.level = Math.min(1, lv * 1.6);
      let best = 3.5, to = null; const near = (q, id) => { const d = Math.hypot(q.x - s.x, q.z - s.z); if (d < best && d > 0.2) { best = d; to = id; } }; near(me, ch); for (const [id, o] of this.people) if (id !== s.id && o.ch) near(o.ch.pos, o.ch); if (to) to.bones.Head.getWorldPosition(eye.position); else eye.position.set(s.x + Math.sin(s.heading) * 3, 1.4, s.z + Math.cos(s.heading) * 3);
      c.puppet(dt, eye, { x: s.x, z: s.z, heading: s.heading, slide: s.slide, clip: p.clip, seq: p.clipSeq, once: p.once, speed: p.speed / 20, seat: p.seat, mood: p.mood });
      c.bones.Head.getWorldPosition(v); v.y += 0.3; v.project(camera); const on = v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05; ui.tag(s.id, { name: p.displayName, x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight, on, talk: lv > 0.02, mic: p.voice >= VoiceState.Open, off: !p.connected });
    }
    for (const id of [...this.people.keys()]) if (!alive.has(id)) this._drop(id);
    if (this.net.status !== 'online') return; this.t += dt * 1000; if (this.t >= NET.poseMs) { this.t = 0; const s = ch.snapshot(), cm = x => Math.round(x * 100), q = { x: cm(s.x), z: cm(s.z), yaw: radToDir(s.heading), slide: Math.max(0, cm(s.slide)), clip: s.clip, seq: s.seq, once: s.once, speed: Math.max(-100, Math.min(100, Math.round(s.speed * 20))), mood: s.mood }, k = JSON.stringify(q); if (k !== this.last || performance.now() - this.sentAt > 1500) { this.last = k; this.sentAt = performance.now(); this.net.pose(q); } }
    { const L = this.net.layout; if (L && L !== this.seen && !(performance.now() - this.sentL < 900)) { this.seen = L; this.a.onLayout(L); } }
    for (const [k, on] of this.net.switches) if (!(performance.now() - this.pending[k] < 900)) this.a.onSwitch(k, !!on);
    if (this.voice && (this.vt += dt) >= 0.1) { this.vt = 0; const m = new Map(); for (const s of seen) m.set(s.id, { x: s.x, y: 1.5, z: s.z, zone: 0, profile: s.p.voiceProfile, canSpeak: s.p.voice !== VoiceState.Off }); camera.getWorldDirection(v); this.voice.update({ x: me.x, y: 1.5, z: me.z, cameraYaw: Math.atan2(v.x, v.z), zone: 0 }, m); }
  }
  /** Mắt của mình nhìn người đứng gần nhất; không có ai thì nhìn máy quay như thường. */
  gaze(camera) { if (!this.active) return camera; const p = this.a.ch.bodyPosition(); let best = 3, to = null; for (const g of this.people.values()) if (g.ch) { const d = p.distanceTo(g.ch.bodyPosition()); if (d < best) { best = d; to = g.ch; } } if (!to) return camera; this.eye ??= { position: new THREE.Vector3() }; to.bones.Head.getWorldPosition(this.eye.position); return this.eye; }
  list() { const out = []; this.net.players.forEach((p, id) => out.push({ id, name: p.displayName, me: id === this.net.selfId, host: p.role === 'host', lead: id === this.net.leader, mic: p.voice, on: p.connected })); return out; }
  mute(id, off) { this.voice?.setUserVolume(id, off ? 0 : 1); } hostAction(kind, target) { return this.net.request('hostAction', { kind, target }); }
}

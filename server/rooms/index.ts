/** Một căn phòng nhiều người. Máy chủ giữ danh sách người, chỗ ngồi, công tắc và quyền; tư thế do máy từng người gửi, máy chủ chặn tốc độ và ranh giới. */
import { Room, ServerError, matchMaker, type Client } from '@colyseus/core';
import crypto from 'node:crypto';
import type { Claims, RoomQuery, ServerDeps, VoiceServer } from '../../src/online/shared/app-contract.ts';
import { LIMITS, NET, PROTOCOL_VERSION, SPACES, SWITCHES, VOICE, VoiceState, cleanText, isPose, isLayout, isSpot, isWear, keepLead, leaderOf, type ErrorCode, type Space, type VoiceProfile } from '../../src/online/shared/protocol.ts';
import { updateAudience, type Speaker } from './audience.ts';
import { Bucket, Window } from './limits.ts';
import { PlayerS, RoomS } from './state.ts';

export const CLOSE = { REPLACED: 4101, KICKED: 4102, PROTOCOL: 4103, ABUSE: 4104, SHUTDOWN: 4105 } as const;
interface Member { userId: string; role: 'guest' | 'host'; client: Client; held: boolean; at: number; poses: Bucket; chat: Window; other: Window; voice: Window; bad: Window; speaker: Speaker; blocked: Set<string>; release: (() => void) | null; wantVoice: VoiceState }
type Req = Record<string, unknown> & { reqId: number };

export function createSpace(name: Space, deps: ServerDeps, voice: VoiceServer, o: { reconnectSeconds?: number } = {}) {
  const S = SPACES[name], members = new Map<string, Member>(), muted = new Set<string>(), kicked = new Map<string, number>(); let created = false;
  const isKicked = (u: string) => { const t = kicked.get(u); if (t === undefined) return false; if (Date.now() < t) return true; kicked.delete(u); return false; };
  const query: RoomQuery = { count: () => members.size, has: (u) => members.has(u), isMuted: (u) => muted.has(u), isKicked };
  const blocked = (a: string, b: string) => Boolean(members.get(a)?.blocked.has(b) || members.get(b)?.blocked.has(a));

  class SpaceRoom extends Room<{ state: RoomS }> {
    override autoDispose = false;
    override patchRate = NET.patchMs;
    override maxClients = NET.maxClients + 6; // dư chỗ kỹ thuật cho kết nối thay thế; giới hạn thật nằm ở onAuth
    override maxMessagesPerSecond = 60;
    private bySession = new Map<string, Member>();

    override onCreate(): void {
      if (created) throw new ServerError(4000, 'Mỗi loại phòng chỉ có một'); created = true;
      const s = new RoomS(); s.protocol = PROTOCOL_VERSION; s.serverTimeMs = Date.now(); s.layout = ''; s.leader = ''; this.state = s;
      this.setTimestep(() => { if (members.size) this.state.serverTimeMs = Date.now(); }, NET.patchMs); this.clock.setInterval(() => { for (const m of members.values()) this.audience(m, false); }, 300);
      this.onMessage('pose', (c, m) => this.onPose(c, m)); this.onMessage('voiceState', (c, m) => this.onVoiceState(c, m));
      for (const k of ['chat', 'wear', 'seat', 'switch', 'layout', 'jump', 'block', 'hostAction']) this.onMessage(k, (c, m) => this.onRequest(k, c, m));
      this.onMessage('*', (c) => this.bad(this.bySession.get(c.sessionId)));
    }
    static override async onAuth(_token: string, options: { token?: unknown; protocol?: unknown }): Promise<Claims> {
      if (options?.protocol !== PROTOCOL_VERSION) throw new ServerError(CLOSE.PROTOCOL, 'Phiên bản đã cũ, hãy tải lại trang');
      const c = deps.verify(String(options.token ?? '')); if (!c) throw new ServerError(401, 'Phiên không hợp lệ'); if (isKicked(c.userId)) throw new ServerError(CLOSE.KICKED, 'Bạn vừa được mời ra khỏi phòng');
      if (!members.has(c.userId) && members.size >= NET.maxClients) throw new ServerError(503, 'Phòng đã đầy'); return c;
    }
    override onJoin(client: Client, options: { wear?: unknown }, auth?: Claims): void {
      const c = auth!, now = Date.now(), old = members.get(c.userId); if (isKicked(c.userId)) throw new ServerError(CLOSE.KICKED, 'Bạn vừa được mời ra khỏi phòng'); let m: Member;
      if (old) { this.bySession.delete(old.client.sessionId); const prev = old.client, release = old.release; m = old; Object.assign(m, { client, held: false, release: null, role: c.role, wantVoice: VoiceState.Off }); if (release) release(); else prev.leave(CLOSE.REPLACED); }
      else {
        if (members.size >= NET.maxClients) throw new ServerError(503, 'Phòng đã đầy');
        m = { userId: c.userId, role: c.role, client, held: false, at: now, poses: new Bucket(NET.posesPerSecond, NET.poseBurst, now), chat: new Window(LIMITS.chatPer10s, 10_000), other: new Window(LIMITS.otherPer10s, 10_000), voice: new Window(LIMITS.voiceStatePerSecond, 1000), bad: new Window(LIMITS.badMessagesPer10s, 10_000), speaker: { userId: c.userId, x: 0, y: 0, z: 0, profile: 'normal', audience: new Set() }, blocked: new Set(), release: null, wantVoice: VoiceState.Off };
        members.set(c.userId, m);
      }
      this.bySession.set(client.sessionId, m); const have = this.state.players.get(c.userId), p = have ?? new PlayerS();
      Object.assign(p, { displayName: c.name, role: c.role, wear: isWear(options?.wear) ? options.wear : '', voice: VoiceState.Off, voiceProfile: 'normal', connected: true });
      if (!have) { // chỗ trống xa mọi người nhất
        const gap = ([x, z]: readonly [number, number]) => Math.min(9, ...[...this.state.players.values()].map((q) => Math.hypot(q.x / 100 - x, q.z / 100 - z))), at = [...S.spawn].reduce((a, b) => (gap(b) > gap(a) + 0.5 ? b : a)); Object.assign(p, { x: Math.round(at[0] * 100), z: Math.round(at[1] * 100), yaw: 0, slide: 0, clip: 'Idle', clipSeq: 0, once: false, speed: 20, mood: 'smile', seat: '' }); this.state.players.set(c.userId, p);
      }
      this.lead(); deps.log('join', { room: name, userId: c.userId, players: members.size });
    }
    override onDrop(client: Client, code?: number): void {
      const m = this.bySession.get(client.sessionId); if (!m || (code !== undefined && Object.values(CLOSE).includes(code as never))) return; m.held = true; const p = this.state.players.get(m.userId); if (p) { p.connected = false; p.voice = VoiceState.Off; if (!p.seat) { p.clip = 'Idle'; p.once = false; p.speed = 20; p.clipSeq = (p.clipSeq + 1) & 255; } }
      const hold = this.allowReconnection(client, o.reconnectSeconds ?? NET.reconnectSeconds); hold.catch(() => {}); m.release = () => hold.reject(); deps.log('drop', { userId: m.userId });
    }
    override onReconnect(client: Client): void { const m = this.bySession.get(client.sessionId); if (!m) return; Object.assign(m, { client, held: false, release: null, at: Date.now() }); const p = this.state.players.get(m.userId); if (p) p.connected = true; }
    override onLeave(client: Client): void { const m = this.bySession.get(client.sessionId); if (!m) return; this.bySession.delete(client.sessionId); this.drop(m); deps.log('leave', { room: name, userId: m.userId, players: members.size }); }
    override onBeforeShutdown(): void { this.broadcast('notice', { code: 'SERVER_RESTART', text: 'Máy chủ sắp khởi động lại, bạn sẽ được nối lại tự động' }); this.clock.setTimeout(() => void this.disconnect(CLOSE.SHUTDOWN), 300); }
    override onDispose(): void { created = false; members.clear(); }

    private lead(): void { this.state.leader = leaderOf({ forEach: (f) => { for (const [id, p] of this.state.players.entries()) f(p, id); } }); }
    /** Phòng trống thì công tắc về mặc định cho lượt sau. */
    private drop(m: Member): void { members.delete(m.userId); this.state.players.delete(m.userId); this.lead(); void voice.remove(m.userId); if (!members.size) { this.state.switches.clear(); this.state.layout = ''; } }
    private evict(m: Member, code: number, text?: string): void {
      const { client, release, held } = m; this.bySession.delete(client.sessionId); this.drop(m); deps.log('evict', { userId: m.userId, code });
      if (held) { release?.(); return; } if (text) client.send('notice', { code: 'KICKED', text }); client.leave(code); setTimeout(() => { try { (client.ref as unknown as { terminate?(): void }).terminate?.(); } catch { /* đã đóng */ } }, 2000).unref();
    }
    private bad(m: Member | undefined): void { if (m && !m.bad.take(Date.now())) this.evict(m, CLOSE.ABUSE); }
    private onPose(client: Client, v: unknown): void {
      const m = this.bySession.get(client.sessionId); if (!m) return; if (!isPose(v)) return this.bad(m); const now = Date.now(); if (!m.poses.take(now)) return; const p = this.state.players.get(m.userId)!;
      // đi nhanh hơn chạy thì chỉ cho nhích dần, nên không nhảy cóc được mà cũng không bị kẹt
      const dt = Math.min(1, (now - m.at) / 1000); m.at = now; let dx = v.x - p.x, dz = v.z - p.z; const d = Math.hypot(dx, dz), max = (v.clip === 'SitBike' ? NET.bikeSpeed : NET.maxSpeed) * 100 * dt + 25; if (d > max) { dx *= max / d; dz *= max / d; }
      p.x = Math.round(Math.max(S.x0 * 100, Math.min(S.x1 * 100, p.x + dx))); p.z = Math.round(Math.max(S.z0 * 100, Math.min(S.z1 * 100, p.z + dz))); p.yaw = v.yaw; p.slide = v.slide; p.clip = v.clip; p.clipSeq = v.seq; p.once = v.once; p.speed = v.speed; p.mood = v.mood;
    }
    private audience(m: Member, force: boolean): void {
      const p = this.state.players.get(m.userId); if (!p || m.held) return;
      if (p.voice === VoiceState.Off || muted.has(m.userId)) { if (m.speaker.audience.size || force) { m.speaker.audience.clear(); m.client.send('voiceAudience', { listeners: [] }); } return; }
      Object.assign(m.speaker, { x: p.x / 100, z: p.z / 100, profile: p.voiceProfile }); const others = [...members.values()].filter((q) => !q.held).map((q) => { const s = this.state.players.get(q.userId)!; return { userId: q.userId, x: s.x / 100, y: 0, z: s.z / 100 }; });
      if (updateAudience(m.speaker, others, blocked) || force) m.client.send('voiceAudience', { listeners: [...m.speaker.audience] });
    }
    private onVoiceState(client: Client, v: unknown): void {
      const m = this.bySession.get(client.sessionId); if (!m) return; const { voice: s, profile } = (v ?? {}) as { voice?: unknown; profile?: unknown };
      if (!Number.isInteger(s) || (s as number) < 0 || (s as number) > 3 || typeof profile !== 'string' || !Object.hasOwn(VOICE.profiles, profile)) return this.bad(m); if (!m.voice.take(Date.now())) return;
      m.wantVoice = s as VoiceState; const p = this.state.players.get(m.userId)!; p.voice = muted.has(m.userId) && (s as number) > VoiceState.Off ? VoiceState.Muted : (s as VoiceState); p.voiceProfile = profile as VoiceProfile; this.audience(m, true);
    }
    private onRequest(kind: string, client: Client, raw: unknown): void {
      const m = this.bySession.get(client.sessionId); if (!m) return; const q = raw as Req; if (typeof q !== 'object' || q === null || !Number.isInteger(q.reqId)) return this.bad(m);
      const code = this.handle(kind, m, q); if (code === 'BAD_INPUT') this.bad(m); client.send('result', code ? { reqId: q.reqId, ok: false, code } : { reqId: q.reqId, ok: true });
    }
    private handle(kind: string, m: Member, q: Req): ErrorCode | null {
      const now = Date.now(), p = this.state.players.get(m.userId)!, target = (u: unknown) => (typeof u === 'string' && u !== m.userId ? members.get(u) : undefined);
      if (kind === 'chat') {
        const text = cleanText(q.text, LIMITS.chatMax); if (!text) return 'BAD_INPUT'; if (!m.chat.take(now)) return 'RATE_LIMIT'; if (muted.has(m.userId)) return 'FORBIDDEN';
        const msg = { id: crypto.randomUUID(), from: m.userId, name: p.displayName, text, atMs: now }; for (const r of members.values()) if (!r.held && (r === m || !blocked(m.userId, r.userId))) r.client.send('chat', msg); return null;
      }
      if (!m.other.take(now)) return 'RATE_LIMIT';
      if (kind === 'wear') { if (!isWear(q.wear)) return 'BAD_INPUT'; p.wear = q.wear; return null; }
      if (kind === 'seat') { if (q.seat === '') { p.seat = ''; return null; } if (!(S.seats as readonly unknown[]).includes(q.seat)) return 'BAD_INPUT'; for (const [id, r] of this.state.players.entries()) if (id !== m.userId && (r.seat === q.seat || (q.seat === 'lie' && r.seat.startsWith('bed')) || (r.seat === 'lie' && (q.seat as string).startsWith('bed')))) return 'OCCUPIED'; p.seat = q.seat as string; return null; }
      if (kind === 'switch') { if (name !== 'bedroom' || !(SWITCHES as readonly unknown[]).includes(q.key) || typeof q.on !== 'boolean') return 'BAD_INPUT'; this.state.switches.set(q.key as string, q.on ? 1 : 0); return null; }
      if (kind === 'layout') { if (!isLayout(q.layout)) return 'BAD_INPUT'; const s = name === 'world' && m.userId !== this.state.leader ? keepLead(q.layout, this.state.layout) : q.layout; if (!isLayout(s)) return 'BAD_INPUT'; this.state.layout = s; return null; }
      if (kind === 'jump') { // thế giới rộng: chọn địa điểm là tới ngay
        if (name !== 'world' || !isSpot(q)) return 'BAD_INPUT'; p.x = Math.max(S.x0 * 100, Math.min(S.x1 * 100, q.x as number)); p.z = Math.max(S.z0 * 100, Math.min(S.z1 * 100, q.z as number)); return null;
      }
      if (kind === 'block') { if (typeof q.userId !== 'string' || typeof q.blocked !== 'boolean' || q.userId === m.userId || m.blocked.size >= 200) return 'BAD_INPUT'; if (q.blocked) m.blocked.add(q.userId); else m.blocked.delete(q.userId); this.audience(m, false); const t = members.get(q.userId); if (t) this.audience(t, false); return null; }
      if (kind === 'hostAction') {
        if (m.role !== 'host') return 'FORBIDDEN'; const t = target(q.target); if (!t) return 'NOT_FOUND'; if (t.role === 'host') return 'FORBIDDEN';
        if (q.kind === 'mute') { muted.add(t.userId); const tp = this.state.players.get(t.userId)!; if (tp.voice !== VoiceState.Off) tp.voice = VoiceState.Muted; void voice.setCanPublish(t.userId, false); t.client.send('notice', { code: 'MUTED_BY_HOST', text: 'Chủ phòng đã tắt tiếng bạn' }); return null; }
        if (q.kind === 'unmute') { muted.delete(t.userId); this.state.players.get(t.userId)!.voice = t.held ? VoiceState.Off : t.wantVoice; void voice.setCanPublish(t.userId, true); return null; }
        if (q.kind === 'kick') { kicked.set(t.userId, now + LIMITS.kickMinutes * 60_000); this.evict(t, CLOSE.KICKED, 'Bạn được mời ra khỏi phòng'); return null; }
      }
      return 'BAD_INPUT';
    }
  }
  return { name, roomClass: SpaceRoom, query, openRoom: () => matchMaker.createRoom(name, {}) };
}

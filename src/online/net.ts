/** Nối tới phòng nhiều người: gửi tư thế của mình, nội suy tư thế người khác, tự nối lại khi rớt mạng. */
import { Client, type Room } from '@colyseus/sdk';
import type { NetClient } from './shared/app-contract.ts';
import { LIMITS, NET, PROTOCOL_VERSION, dirToRad, leaderOf, type PlayerState, type Pose, type Space } from './shared/protocol.ts';
import { ServerClock, Track, turn } from './interpolate.ts';
/** Khớp với CLOSE trong server/rooms/index.ts. */
export const FINAL: Record<number, string> = { 4101: 'Bạn vừa vào phòng từ một cửa sổ khác.', 4102: 'Bạn được mời ra khỏi phòng.', 4103: 'Phiên bản đã cũ, hãy tải lại trang.', 4104: 'Kết nối gửi dữ liệu không hợp lệ.', 401: 'Phiên đã hết hạn, hãy vào lại.', 503: 'Phòng đã đầy.' };
export type Result = { ok: true } | { ok: false; code: string };
export interface Seen { id: string; x: number; z: number; slide: number; heading: number; p: PlayerState }
type Status = NetClient['status'];
export function createNet() {
  let room: Room | null = null, status: Status = 'offline', selfId = '', reqId = 0, wanted = false, opened: { url: string; token: string; space: Space; wear: () => string; protocol?: number } | null = null, clock = new ServerClock();
  const tracks = new Map<string, Track>(), yaws = new Map<string, number>(), waiting = new Map<number, (r: Result) => void>(), statusFns = new Set<(s: Status) => void>(), handlers = new Map<string, Set<(m: any) => void>>();
  const set = (s: Status) => { if (s === status) return; status = s; if (s !== 'online') { for (const f of waiting.values()) f({ ok: false, code: 'OFFLINE' }); waiting.clear(); } for (const f of statusFns) f(s); }, emit = (k: string, m: unknown) => { for (const f of handlers.get(k) ?? []) f(m); };
  const state = () => room?.state as unknown as { serverTimeMs: number; players?: Map<string, PlayerState>; switches?: Map<string, number>; layout?: string; leader?: string } | undefined;
  function onState(): void {
    const s = state(); if (!s?.players) return; clock.add(performance.now(), s.serverTimeMs); s.players.forEach((p, id) => { if (id === selfId) return; let t = tracks.get(id); if (!t) tracks.set(id, (t = new Track())); t.push({ t: s.serverTimeMs, x: p.x / 100, y: p.slide / 100, z: p.z / 100, yaw: p.yaw }); });
    for (const id of tracks.keys()) if (!s.players.has(id)) { tracks.delete(id); yaws.delete(id); }
  }
  async function join(): Promise<void> {
    const o = opened!, r = await new Client(o.url).join(o.space, { token: o.token, protocol: o.protocol ?? PROTOCOL_VERSION, wear: o.wear() }); if (!wanted) { void r.leave(); throw new Error('đã rời'); }
    room = r; clock = new ServerClock(); tracks.clear(); r.reconnection.maxRetries = 12; r.reconnection.minUptime = 0; r.reconnection.maxDelay = 4000;
    for (const k of ['result', 'chat', 'voiceAudience', 'notice']) r.onMessage(k, (m: any) => { if (k === 'result') { waiting.get(m.reqId)?.(m.ok ? { ok: true } : { ok: false, code: m.code }); waiting.delete(m.reqId); } else emit(k, m); });
    r.onStateChange(() => { if (room === r) onState(); }); r.onError((c, t) => console.warn('phòng', c, t)); r.onDrop(() => { if (room === r) set('reconnecting'); }); r.onReconnect(() => { if (room === r) { clock = new ServerClock(); tracks.clear(); set('online'); } });
    r.onLeave((code) => { if (room !== r) return; room = null; const why = FINAL[code]; if (!wanted || why) { wanted = false; if (why) emit('notice', { code: 'FINAL', text: why }); set('offline'); } else void rejoin(); });
    await new Promise<void>((ok, no) => { const end = performance.now() + 6000, look = () => { if (state()?.players?.get(selfId)) ok(); else if (room !== r) no(new Error('Bị ngắt khi đang vào')); else if (performance.now() > end) no(new Error('Không nhận được trạng thái phòng')); else setTimeout(look, 20); }; look(); }); set('online');
  }
  async function rejoin(): Promise<void> {
    set('reconnecting'); const end = Date.now() + 120_000;
    for (let wait = 1000; wanted && Date.now() < end; wait = Math.min(wait * 1.6, 6000)) { await new Promise((r) => setTimeout(r, wait + Math.random() * 500)); if (!wanted) return; try { await join(); return; } catch (e) { const c = (e as { code?: number }).code ?? 0; if (FINAL[c]) { emit('notice', { code: 'FINAL', text: FINAL[c] }); break; } } } wanted = false; set('offline');
  }
  return {
    async connect(o: { url: string; token: string; space: Space; wear: () => string; protocol?: number }) { opened = o; wanted = true; selfId = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(o.token.split('.')[1]!.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0)))).sub; set('connecting'); try { await join(); } catch (e) { wanted = false; room = null; set('offline'); throw new Error(FINAL[(e as { code?: number }).code ?? 0] ?? (e as Error).message ?? 'Không vào được phòng'); } },
    async leave() { wanted = false; const r = room; room = null; tracks.clear(); yaws.clear(); set('offline'); if (r) await Promise.race([r.leave(), new Promise((k) => setTimeout(k, 1000))]); },
    get status() { return status; }, get selfId() { return selfId; }, get me() { return state()?.players?.get(selfId) ?? null; }, get players() { return state()?.players ?? new Map<string, PlayerState>(); }, get leader() { const s = state(); return s?.leader || (s?.players ? leaderOf(s.players) : ''); }, get layout() { return state()?.layout ?? ''; }, get switches() { return state()?.switches ?? new Map<string, number>(); },
    /** Người khác ở thời điểm vẽ, đã nội suy; heading là radian. */
    others(dt: number): Seen[] { const t = clock.renderTime(performance.now()), out: Seen[] = []; state()?.players?.forEach((p, id) => { const k = tracks.get(id); if (id === selfId || !k) return; const v = k.at(t), want = dirToRad(v.yaw), h = turn(yaws.get(id) ?? want, want, 9 * dt); yaws.set(id, h); out.push({ id, x: v.x, z: v.z, slide: v.y, heading: h, p }); }); return out; },
    pose(p: Pose) { if (status === 'online') room?.send('pose', p); },
    request(k: string, m: object): Promise<Result> { if (status !== 'online' || !room) return Promise.resolve({ ok: false, code: 'OFFLINE' }); const id = (reqId = (reqId + 1) % 1e9); room.send(k, { ...m, reqId: id }); return new Promise((r) => { const t = setTimeout(() => { waiting.delete(id); r({ ok: false, code: 'TIMEOUT' }); }, LIMITS.requestTimeoutMs); waiting.set(id, (x) => { clearTimeout(t); r(x); }); }); },
    sendVoiceState(m: Parameters<NetClient['sendVoiceState']>[0]) { if (status === 'online') room?.send('voiceState', m); },
    on(k: string, f: (m: any) => void) { let s = handlers.get(k); if (!s) handlers.set(k, (s = new Set())); s.add(f); return () => void s.delete(f); }, onStatus(f: (s: Status) => void) { statusFns.add(f); return () => void statusFns.delete(f); },
  };
}
export type Net = ReturnType<typeof createNet>; void NET;

/** Máy chủ nhiều người của AI 3D Character Studio: HTTP, hai căn phòng, voice. Chạy: node server/index.ts */
import http from 'node:http';
import { pathToFileURL } from 'node:url';
import { Server } from '@colyseus/core';
import { WebSocketTransport } from '@colyseus/ws-transport';
import type { RoomQuery, ServerDeps } from '../src/online/shared/app-contract.ts';
import { SPACES, type Space } from '../src/online/shared/protocol.ts';
import { readConfig } from './app/config.ts';
import { createHttpApp } from './app/index.ts';
import { verify } from './app/token.ts';
import { createSpace } from './rooms/index.ts';
import { createVoiceServer } from './voice/index.ts';
export async function start(env: Record<string, string | undefined>, quiet = false) {
  const cfg = readConfig(env), stamp = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 19).replace('T', ' '); // giờ Việt Nam
  const deps: ServerDeps = { env, log: (e, d) => { if (!quiet) console.log(`${stamp()} ${e}${d ? ` ${JSON.stringify(d)}` : ''}`); }, verify: (t) => verify(t, cfg.secret) };
  const voice = createVoiceServer(deps), rooms = (Object.keys(SPACES) as Space[]).map((n) => createSpace(n, deps, voice)), any = (k: 'has' | 'isMuted' | 'isKicked') => (u: string) => rooms.some((r) => r.query[k](u)), query: RoomQuery = { count: () => rooms.reduce((s, r) => s + r.query.count(), 0), has: any('has'), isMuted: any('isMuted'), isKicked: any('isKicked') };
  const web = http.createServer(), mount = createHttpApp(cfg)(deps, query, voice);
  const game = new Server({ greet: false, gracefullyShutdown: false, transport: new WebSocketTransport({ server: web, maxPayload: 8192, pingInterval: 3000, pingMaxRetries: 3, verifyClient: ({ origin }: { origin?: string }) => !origin || cfg.origins.includes(origin) }), express: (app) => { app.disable('x-powered-by'); mount(app); } });
  for (const r of rooms) game.define(r.name, r.roomClass as never);
  await game.listen(cfg.port, cfg.host); for (const r of rooms) await r.openRoom(); const unguard = voice.guard(query), port = (web.address() as { port: number }).port; deps.log('ready', { host: cfg.host, port });
  return { port, query, stop: () => { unguard(); return game.gracefullyShutdown(false); } };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const s = await start(process.env).catch((e: Error) => { console.error(`Không khởi động được: ${e.message}`); process.exit(1); });
  let off = false; for (const sig of ['SIGTERM', 'SIGINT'] as const) process.on(sig, () => { if (off) return; off = true; void s.stop().finally(() => process.exit(0)); setTimeout(() => process.exit(0), 3000).unref(); });
}

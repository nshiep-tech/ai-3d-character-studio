/** Giao thức phòng nhiều người của studio. Rút gọn từ Interactive 3D Campus của cùng tác giả; máy chủ và trang web dùng chung file này. */
export const PROTOCOL_VERSION = 3;
export const NET = { maxClients: 6, patchMs: 66, poseMs: 66, interpolationDelayMs: 170, reconnectSeconds: 30, posesPerSecond: 20, poseBurst: 12, maxSpeed: 3.2, bikeSpeed: 8.5 } as const;
export const VOICE = {
  profiles: { whisper: { ref: 0.8, rolloff: 1.5, fadeFrom: 2, max: 3 }, normal: { ref: 2, rolloff: 1, fadeFrom: 10, max: 15 }, lecture: { ref: 6, rolloff: 0.5, fadeFrom: 30, max: 40 } },
  subscribeMargin: 3, unsubscribeMargin: 7, maxSubscriptions: 8, crossZoneGain: 0.15, minGain: 0.02, simpleModeRange: 8,
} as const;
export const LIMITS = { nameMin: 2, nameMax: 24, chatMax: 300, chatPer10s: 6, otherPer10s: 30, voiceStatePerSecond: 2, badMessagesPer10s: 20, requestTimeoutMs: 3000, sessionsPerMinutePerIp: 10, voiceTokensPerMinute: 6, kickMinutes: 10 } as const;
export const VoiceState = { Off: 0, Muted: 1, Open: 2, Speaking: 3 } as const;
export type VoiceState = (typeof VoiceState)[keyof typeof VoiceState];
export type VoiceProfile = keyof typeof VOICE.profiles;
export type Role = 'guest' | 'host';
/** Các phòng: vùng đi được, chỗ xuất hiện (mỗi người một chỗ), chỗ ngồi (mỗi chỗ một người). */
export const SPACES = {
  class: { x0: -4.6, x1: 4.6, z0: -4.6, z1: 5.4, spawn: [[-1, 1.75], [-1.7, 2.3], [0.6, 2.4], [-1.6, 0.6], [1.4, 2.6], [-0.2, 3]], seats: ['desk'] },
  bedroom: { x0: -2.5, x1: 2.5, z0: -3, z1: 3, spawn: [[0.5, 0.2], [-0.2, 1.3], [1.2, 1], [0.6, 1.8], [-0.7, 1.9], [0.4, -1.2]], seats: ['desk', 'g1', 'g2', 'g3', 'bed', 'bed2', 'lie'] },
  /** Cả thế giới (the-gioi.html). Điểm hẹn ở trục đường giữa cổng trường và phố. */
  world: { x0: -108, x1: 108, z0: -74, z1: 98, spawn: [[14, 7], [12.8, 8.4], [15.2, 8.4], [13.2, 10], [14.8, 10], [14, 11.6]], seats: [] },
} as const;
export type Space = keyof typeof SPACES;
/** Công tắc dùng chung trong phòng ngủ: ai bấm thì mọi người cùng thấy. */
export const SWITCHES = ['lamp', 'led', 'pc', 'door', 'closet', 'night'] as const;
/** Tư thế gửi lên: x, z, slide là cm; yaw 0..255 một vòng; speed là tốc độ clip x 20 (âm là đi lùi). */
export interface Pose { x: number; z: number; yaw: number; slide: number; clip: string; seq: number; once: boolean; speed: number; mood: string }
export interface PlayerState extends Omit<Pose, 'seq'> { displayName: string; wear: string; role: Role; clipSeq: number; seat: string; voice: VoiceState; voiceProfile: VoiceProfile; connected: boolean }
export type ErrorCode = 'BAD_INPUT' | 'RATE_LIMIT' | 'OCCUPIED' | 'FORBIDDEN' | 'NOT_FOUND';
const int = (v: unknown, lo: number, hi: number): v is number => Number.isInteger(v) && (v as number) >= lo && (v as number) <= hi;
/** Chỗ đứng, cm; ranh giới thật do từng phòng chặn. */
export const isSpot = (p: { x?: unknown; z?: unknown }): boolean => int(p.x, -11000, 11000) && int(p.z, -11000, 11000);
export function isPose(v: unknown): v is Pose {
  const p = v as Pose; return typeof v === 'object' && v !== null && isSpot(p) && int(p.yaw, 0, 255) && int(p.slide, 0, 100) && int(p.seq, 0, 255) && int(p.speed, -100, 100) && typeof p.once === 'boolean' && typeof p.clip === 'string' && /^[A-Za-z0-9]{1,24}$/.test(p.clip) && typeof p.mood === 'string' && /^[a-z]{0,12}$/.test(p.mood);
}
/** Chủ phòng: người vào bằng mã chủ phòng; chưa có ai như vậy thì là người vào phòng sớm nhất. */
export function leaderOf(players: { forEach(f: (p: { role: string }, id: string) => void): void }): string {
  let first = '', host = ''; players.forEach((p, id) => { first ||= id; if (p.role === 'host') host ||= id; }); return host || first;
}
/** Phần của cách bày chỉ chủ phòng được đổi: giờ trong ngày, thời tiết, số cư dân, mốc bắt đầu. */
export const LEAD_KEYS = ['time', 'wx', 'n', 't'] as const;
/** Bản một người thường gửi lên: giữ nguyên phần của chủ phòng đang có. */
export function keepLead(next: string, now: string): string {
  if (!now) return next; const a = JSON.parse(next), b = JSON.parse(now); for (const k of LEAD_KEYS) if (b.b?.[k] === undefined) delete a.b[k]; else a.b[k] = b.b[k]; return JSON.stringify(a);
}
/** Trang phục: "hair=long;topC=#2f3950;...". Chỉ nhận chữ, số và mã màu. */
export const isWear = (v: unknown): v is string => typeof v === 'string' && v.length <= 300 && /^[a-zA-Z0-9=#;]*$/.test(v);
/** Cách bày đồ của phòng: chuỗi JSON ngắn; trang web kiểm từng món khi nạp, máy chủ chỉ chặn chuỗi lạ. */
export const isLayout = (v: unknown): v is string => { if (typeof v !== 'string' || v.length > 3000 || !/^[A-Za-z0-9\[\]{}:,".\-]*$/.test(v)) return false; try { const o = JSON.parse(v); return typeof o === 'object' && o !== null && Array.isArray(o.a) && typeof o.b === 'object'; } catch { return false; } };
export const packWear = (o: Record<string, string>): string => Object.entries(o).map(([k, v]) => `${k}=${v}`).join(';');
export const unpackWear = (s: string): Record<string, string> => Object.fromEntries(s.split(';').filter(Boolean).map((p) => p.split('=') as [string, string]).filter((p) => p.length === 2));
export function cleanText(v: unknown, max: number): string | null {
  if (typeof v !== 'string') return null;
  const s = v.normalize('NFC').replace(/[\u0000-\u001f\u007f\u061c\u115f\u1160\u200b-\u200f\u202a-\u202e\u2066-\u2069\u2800\u3164\uffa0]/g, ' ').replace(/\s+/g, ' ').trim();
  return s && [...s].length <= max ? s : null;
}
export const radToDir = (r: number): number => ((Math.round((r / (Math.PI * 2)) * 256) % 256) + 256) % 256;
export const dirToRad = (d: number): number => (d / 256) * Math.PI * 2;
/** Độ lớn âm thanh 0..1 theo khoảng cách. */
export function voiceGain(d: number, p: VoiceProfile, sameZone = true): number {
  const { ref, rolloff, fadeFrom, max } = VOICE.profiles[p]; if (d >= max) return 0;
  const inverse = ref / (ref + rolloff * (Math.max(d, ref) - ref)), t = Math.min(1, Math.max(0, (d - fadeFrom) / (max - fadeFrom))), g = inverse * (1 - t * t * (3 - 2 * t)) * (sameZone ? 1 : VOICE.crossZoneGain);
  return g < VOICE.minGain ? 0 : g;
}

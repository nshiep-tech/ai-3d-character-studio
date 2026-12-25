/** Mặt ghép giữa các phần của chế độ nhiều người. */
import type { Role, VoiceProfile, VoiceState } from './protocol.ts';
export type Off = () => void;
/** Phần mạng mà voice cần. */
export interface NetClient { readonly status: 'offline' | 'connecting' | 'online' | 'reconnecting'; sendVoiceState(m: { voice: VoiceState; profile: VoiceProfile }): void; on(k: string, f: (m: any) => void): Off; onStatus(f: (s: NetClient['status']) => void): Off }
export interface VoiceClient {
  connect(getToken: () => Promise<{ url: string; token: string }>): Promise<void>; leave(): Promise<void>;
  readonly status: 'off' | 'connecting' | 'online' | 'reconnecting' | 'failed';
  setMic(m: 'off' | 'pushToTalk' | 'open'): Promise<'ok' | 'denied' | 'no-device'>; setTalking(down: boolean): void; setProfile(p: VoiceProfile): void; setAudience(userIds: string[]): void;
  update(listener: { x: number; y: number; z: number; cameraYaw: number; zone: number }, others: Map<string, { x: number; y: number; z: number; zone: number; profile: VoiceProfile; canSpeak: boolean }>): void;
  setMaster(v: number): void; setUserVolume(userId: string, v: number): void; setRangeScale(v: number): void; level(userId: string): number; onChange(f: () => void): Off;
}
export interface ServerDeps { env: Record<string, string | undefined>; log(event: string, data?: object): void; verify(token: string): Claims | null }
export interface Claims { userId: string; role: Role; name: string }
export interface VoiceServer { status(): 'up' | 'down'; issue(userId: string, canPublish: boolean): Promise<{ url: string; token: string; expiresAtMs: number } | null>; setCanPublish(userId: string, can: boolean): Promise<boolean>; remove(userId: string): Promise<boolean> }
export interface RoomQuery { count(): number; has(userId: string): boolean; isMuted(userId: string): boolean; isKicked(userId: string): boolean }

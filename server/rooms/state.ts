/** Trạng thái đồng bộ của phòng. Khóa của players là userId. */
import { schema, t, type SchemaType } from '@colyseus/schema';
export const PlayerS = schema({
  displayName: t.string(), wear: t.string(), role: t.string(), x: t.int16(), z: t.int16(), yaw: t.uint8(), slide: t.uint8(), clip: t.string(), clipSeq: t.uint8(), once: t.boolean(), speed: t.int8(), mood: t.string(), seat: t.string(), voice: t.uint8(), voiceProfile: t.string(), connected: t.boolean(),
}, 'Player');
export type PlayerS = SchemaType<typeof PlayerS>;
export const RoomS = schema({ protocol: t.uint8(), serverTimeMs: t.float64(), players: t.map(PlayerS), switches: t.map('uint8'), layout: t.string(), leader: t.string() }, 'Room');
export type RoomS = SchemaType<typeof RoomS>;

import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { MOVES, POSES, IDLES, moodOf } from '../src/world/moves.js';
import { BENCHES, paveLift } from '../src/world/props.js';
import { groundHeight } from '../src/world/terrain.js';
import { isPose } from '../src/online/shared/protocol.ts';

const glb = readFileSync(new URL('../public/models/anime.glb', import.meta.url)), have = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString()).animations.map(a => a.name);
const BUILT = ['Jump', 'Leap', 'HopJoy', 'Spin', 'Dance', 'SitGround', 'SitChair', 'StandG', 'WalkG', 'RunG', 'Squat', 'Curl', 'RaiseArms', 'JumpSquat', 'SitLie', 'Kick', 'TaiChi', 'Pray'];
test('động tác: clip nào cũng có thật và gửi được qua phòng chung', () => {
  const all = [...MOVES.map(m => m[0]), ...IDLES, 'Jump', 'Leap', 'SitChair']; assert.equal(new Set(MOVES.map(m => m[0])).size, MOVES.length); assert.ok(MOVES.length >= 9);
  for (const c of all) { assert.ok(have.includes(c) || BUILT.includes(c), c); assert.ok(isPose({ x: 0, z: 0, yaw: 0, slide: 2, clip: c, seq: 1, once: true, speed: 20, mood: 'joy' }), c); }
});
test('câu nhắn gợi ra động tác, câu thường thì không', () => {
  assert.equal(moodOf('Xin chào mọi người'), 'Wave'); assert.equal(moodOf('hahaha'), 'LaughLoud'); assert.equal(moodOf('Cảm ơn bạn'), 'Bow'); assert.equal(moodOf('Vui quá'), 'HopJoy');
  for (const t of ['Mình đang ở ngoài biển', 'chiều nay đi đâu', 'hôm nay thi', 'cháo ngon']) assert.equal(moodOf(t), null, t);
});
test('ghế dài và mặt đường: ghế không nằm giữa lòng đường nhựa, giày không lún', () => {
  assert.ok(BENCHES.length >= 20); for (const [, x, z] of BENCHES) { assert.ok(paveLift(x, z) < 0.06, `${x},${z}`); assert.ok(Number.isFinite(groundHeight(x, z))); }
  assert.equal(paveLift(0, 0), 0.065); assert.equal(paveLift(14, -30), 0.045); assert.equal(paveLift(0, -10), 0);
});
test('bảng nút: nhân vật mẫu nào cũng gửi được qua phòng chung và có ảnh', async () => {
  const { packWear, isWear, unpackWear } = await import('../src/online/shared/protocol.ts'), src = readFileSync(new URL('../src/ui/Together.js', import.meta.url), 'utf8'), CAST = (0, eval)(src.match(/export const CAST = (\[[\s\S]*?\n\]);/)[1]);
  assert.equal(CAST.length, 7); for (const [name, w] of CAST) { assert.ok(isWear(packWear(w)), name); assert.deepEqual({ ...unpackWear(packWear(w)) }, w); const f = { 'Nữ chính': 'chinh', Ngọc: 'ngoc', Hân: 'han' }[name] ?? name.toLowerCase(); assert.ok(existsSync(new URL(`../public/textures/nguoi/${f}.webp`, import.meta.url)), f); }
});
test('dáng nữ chính: đủ như phòng xem, không trùng, mỗi dáng có clip', () => {
  const src = f => readFileSync(new URL('../src/' + f, import.meta.url), 'utf8'), made = src('heroine/moves.js') + src('world/moves.js'); assert.equal(new Set([...MOVES, ...POSES].map(m => m[0])).size, MOVES.length + POSES.length);
  for (const [c] of POSES) assert.match(made, new RegExp(`'${c}', \\[`), c); for (const c of src('heroine/studio.js').match(/const ACTS = \{(.*?)\}/)[1].match(/H[A-Z]\w+(?=:)/g)) assert.ok(POSES.some(m => m[0] === c), c);
});

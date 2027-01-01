import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { keepLead, leaderOf, isLayout } from '../src/online/shared/protocol.ts'; import { Community, BLOCK, TICK } from '../src/world/life/minds.js'; import { Brain } from '../src/world/life/brain.js'; import { FOLK } from '../src/world/life/cast.js'; import { ALL_SPOTS } from '../src/world/life/roles.js';
test('chủ phòng: người có mã chủ phòng, không thì người vào sớm nhất; khách không đổi được giờ, mưa, số dân', () => {
  const M = (...l) => new Map(l.map(([k, role]) => [k, { role }])); assert.equal(leaderOf(M(['a', 'guest'], ['b', 'host'])), 'b'); assert.equal(leaderOf(M(['a', 'guest'], ['b', 'guest'])), 'a'); assert.equal(leaderOf(M()), '');
  const now = JSON.stringify({ v: 1, b: { time: 'dusk', wx: 'rain', n: 35, t: 99, s: {} }, a: [] }), out = keepLead(JSON.stringify({ v: 1, b: { time: 'day', wx: 'clear', n: 0, t: 1, s: { 'nha.cua': 1 } }, a: [] }), now); assert.deepEqual(JSON.parse(out).b, { time: 'dusk', wx: 'rain', n: 35, t: 99, s: { 'nha.cua': 1 } }); assert.ok(isLayout(out));
});
test('cùng mốc của chủ phòng thì máy vào trước và vào sau thấy cùng một làng', () => {
  const brain = new Brain(JSON.parse(readFileSync(new URL('../public/models/brain.json', import.meta.url)))), S = BLOCK * 900 + 411, end = S + 40 * TICK + 3, run = first => { const c = new Community(brain, FOLK, ALL_SPOTS, () => 14 + (c.n ?? 0) / 150); c.since = S; for (let t = first; t < end; t += TICK) c.catchUp(t, 99); c.catchUp(end, 999); return [c.n, ...c.folk.map(f => f.cur)]; }; assert.deepEqual(run(S), run(end - 5)); assert.equal(run(S)[0], 40);
});

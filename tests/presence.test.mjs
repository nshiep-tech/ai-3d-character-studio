import assert from 'node:assert/strict';
import test from 'node:test';
import { Presence, share, START, QUIET, CLEAR, beachy, homeOf, doorOf } from '../src/world/life/presence.js';
import { ALL_SPOTS, NAMED } from '../src/world/life/roles.js';
import { FOLK, born } from '../src/world/life/cast.js';
import { HOUSES, outdoorColliders } from '../src/world/props.js';
import { Paths } from '../src/world/life/paths.js';
import { WorldNav } from '../src/world/nav.js';
import { MASTER_WORLD_LAYOUT as W, RAIL } from '../src/world/layout.js';
import { groundHeight, barrier } from '../src/world/terrain.js';
const nav = new WorldNav({ bounds: W.bounds, ground: groundHeight, water: barrier }), o = outdoorColliders(); nav.setGroup('outdoor', o.boxes, o.slabs); const paths = new Paths(nav, W.bounds, W.roads); while (!paths.build(50));
const count = (N, hour, shared) => NAMED.filter(f => N.wants(N.of(f), hour, false, shared)).length;

test('số người ngoài trời lên xuống theo giờ, khuya gần như vắng', () => { const N = new Presence(); N.t = 1e4; const at = h => count(N, h, true); assert.ok(at(3) < 8, `${at(3)}`); assert.ok(at(7) > at(5)); assert.ok(at(16.5) > 50); assert.ok(at(12.5) < at(10)); assert.ok(at(21) < at(18)); for (let h = 0; h < 24; h += .25) assert.ok(Math.abs(share(h) - share(h + .25)) < .12); });
test('vừa vào thì vắng, đông dần chứ không hiện cùng lúc', () => { const N = new Presence(), n = [0, 60, 150, 300].map(t => { N.t = t; return count(N, 16.5, false); }); assert.ok(n[0] < 16 && n[0] < n[1] && n[1] < n[2] && n[2] < n[3] && n[3] > 45, `${n}`); });
test('bãi biển trống trong phút đầu, sau đó mới có người ra', () => { const N = new Presence(), sea = { x: -10, z: 74 }; for (const f of NAMED) { const p = N.of(f); N.t = START.beach - 1; assert.ok(N.hold(p, sea)); N.t = START.beach + START.spread + 1; assert.ok(!N.hold(p, sea)); N.t = 0; assert.ok(!N.hold(p, { x: 10, z: 20 })); } });
test('không ai có chỗ đứng ở nơi ngắm cảnh và chỗ xuất hiện', () => { for (const s of ALL_SPOTS) for (const [x, z] of [[s.x, s.z], ...(s.pts ?? []), ...(s.path ?? []), ...(s.tour ?? [])]) for (const [a, b] of QUIET) assert.ok(Math.hypot(x - a, z - b) > CLEAR, `${s.act} ${x} ${z} gần ${a} ${b}`); });
test('ai cũng có nhà, cửa nào cũng ra được đường và tới được bãi biển', () => {
  for (const h of HOUSES) { const d = doorOf(h), c = paths.open(...d.at), x = paths.x0 + c % paths.w + .5, z = paths.z0 + Math.floor(c / paths.w) + .5; assert.ok(c >= 0 && Math.hypot(x - d.at[0], z - d.at[1]) < 1.6, `cửa ${h.zone} ${d.at}`); }
  for (const f of [...NAMED, ...FOLK, born(3)]) { const d = homeOf(f); assert.ok(d.at[1] < RAIL.z); const q = paths.find(...d.at, -14, 71.5); assert.ok(q?.length > 2, f.name); }
  assert.ok(beachy(-14, 71)); assert.ok(!beachy(-14, 50));
});
test('mọi chỗ sinh hoạt vẫn tới được', () => { for (const s of ALL_SPOTS) if (!s.via) assert.ok(paths.find(14, -12, ...(s.pts?.[0] ?? [s.x, s.z])), `${s.act} ${s.x} ${s.z}`); });

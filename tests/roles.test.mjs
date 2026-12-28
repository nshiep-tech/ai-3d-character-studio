import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { NAMED, CREW, STAGE, ALL_SPOTS, dutyOf, PALS } from '../src/world/life/roles.js';
import { SPOTS } from '../src/world/life/cast.js'; import { Community, ACT } from '../src/world/life/minds.js'; import { Brain } from '../src/world/life/brain.js'; import { Story } from '../src/world/life/story.js'; import { LINES } from '../src/world/life/quarrel.js';
import { shoreline, LOOKOUT, HILL } from '../src/world/layout.js'; import { groundHeight } from '../src/world/terrain.js';
const brain = new Brain(JSON.parse(readFileSync(new URL('../public/models/brain.json', import.meta.url)))), ids = new Set(NAMED.map(f => f.id));
test('làng 55 người: tên không trùng, có nam nữ và năm lứa tuổi', () => { assert.equal(NAMED.length, 55); assert.equal(ids.size, 55); assert.equal(new Set(NAMED.map(f => f.name)).size, 55); const m = NAMED.filter(f => f.sex === 'm').length; assert.ok(m > 20 && m < 35); assert.equal(new Set(NAMED.map(f => f.age)).size, 5); for (const [a, b] of PALS) assert.ok(ids.has(a) && ids.has(b)); });
test('lịch vai: không ai có hai việc cùng lúc, chỗ nào cũng có người thật', () => {
  for (const s of STAGE) { assert.ok(s.act in ACT); assert.ok(s.say.length && s.doing); for (const id of s.who) assert.ok(ids.has(id), id); assert.ok(s.game || s.path || s.tour || s.pts.length >= s.who.length, s.doing); }
  for (const f of NAMED) for (let h = 0; h < 24; h += 0.25) { const k = STAGE.filter(s => s.who.includes(f.id) && s.h.some(([a, b]) => h >= a && h < b)).length; assert.ok(k <= 1, `${f.name} lúc ${h} giờ có ${k} việc`); }
});
test('ban ngày: bãi biển, phố, trường, bến cá, công viên đều có người đúng vai', () => {
  for (const h of [9, 11, 14, 15.5]) { const at = NAMED.map(f => [f, (dutyOf(f.id) ?? []).find(([a, b]) => h >= a && h < b)]).filter(q => q[1]).map(([f, d]) => [f, ALL_SPOTS[d[2]]]), n = t => at.filter(([, s]) => t(s)).length; assert.ok(n(s => shoreline(s.x) - s.z < 12 && s.x < 40) >= 8, 'biển'); assert.ok(n(s => s.seller) >= 7, 'bán hàng'); assert.ok(n(s => s.chair && s.act === 'study') >= 4, 'học sinh'); assert.ok(n(s => s.act === 'fish') >= 3, 'câu cá'); assert.ok(n(s => s.game) >= 9, 'chơi'); }
});
test('trong giờ có vai thì theo lịch, hết giờ bộ não tự chọn; người già không leo núi', () => {
  let hour = 10; const c = new Community(brain, NAMED.map(f => ({ ...f, duty: dutyOf(f.id) })), ALL_SPOTS, () => hour); c.begin(3); for (let i = 0; i < 20; i++) c.tick(); for (const f of c.folk) { const d = (f.duty ?? []).find(([a, b]) => hour >= a && hour < b); if (d) assert.equal(f.cur, d[2], f.name); else assert.ok(!ALL_SPOTS[f.cur].duty); }
  hour = 20.5; for (let i = 0; i < 20; i++) { c.tick(); for (const f of c.folk) if (f.age === 'elder' || f.age === 'child') { const s = ALL_SPOTS[f.cur]; assert.ok(groundHeight(s.x, s.z) < 9, `${f.name} ở độ cao ${groundHeight(s.x, s.z)}`); } } void LOOKOUT; void HILL; void SPOTS; void CREW;
});
test('cãi nhau: can được thì làm lành và có xu, không thì giận và nhớ', () => {
  const st = new Story({ get: () => null, set() {} }, () => 0.5), c = new Community(brain, NAMED.map(f => ({ ...f, duty: dutyOf(f.id) })), ALL_SPOTS, () => 10); c.story = st; c.catchUp(1e6, 1); const f = st.by.get('thuy'), g = st.by.get('tai'); st.quarrel(f, g, false, null); assert.ok(st.mad(f.i, g.i)); assert.equal(st.s.mem.thuy[0].k, 'fight'); const was = st.s.coins; st.quarrel(f, g, true, 'you'); assert.ok(!st.mad(f.i, g.i)); assert.equal(st.s.coins, was + 10); for (const l of Object.values(LINES)) for (const q of l) assert.equal(q.length, 4);
});

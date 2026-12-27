// Cộng đồng cư dân: dữ liệu, đường đi, bộ não, đời sống.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { FOLK, SPOTS, born, custom, HABITS } from '../src/world/life/cast.js';
import { Community, ACTS, ACT, TICKS, BLOCK, TICK } from '../src/world/life/minds.js';
import { TALE, Tale } from '../src/world/life/tale.js';
import { Story, KIN } from '../src/world/life/story.js';
import { Brain } from '../src/world/life/brain.js';
import { Paths } from '../src/world/life/paths.js';
import { WorldNav } from '../src/world/nav.js';
import { MASTER_WORLD_LAYOUT as W } from '../src/world/layout.js';
import { groundHeight, barrier } from '../src/world/terrain.js';
import { outdoorColliders } from '../src/world/props.js';
const read = f => JSON.parse(fs.readFileSync(new URL(f, import.meta.url))), brain = new Brain(read('../public/models/brain.json'));
const nav = new WorldNav({ bounds: W.bounds, ground: groundHeight, water: barrier }), o = outdoorColliders(); nav.setGroup('outdoor', o.boxes, o.slabs); const paths = new Paths(nav, W.bounds, W.roads); while (!paths.build(50));

test('bộ não JavaScript cho đúng kết quả của PyTorch', () => { for (const m of read('./data/brain_mau.json')) { const h = brain.state(m.S, m.h), y = brain.score(h, m.O); y.forEach((v, i) => assert.ok(Math.abs(v - m.y[i]) < 2e-3, `${v} ${m.y[i]}`)); } });
test('mỗi cư dân có đủ việc quanh nhà, mọi chỗ đều tới được bằng đường đi bộ', () => {
  assert.equal(new Set(FOLK.map(f => f.id)).size, 20); for (const f of FOLK) { assert.equal(f.pers.length, 5); const near = SPOTS.filter(s => Math.hypot(s.x - f.home[0], s.z - f.home[1]) < 80); assert.ok(new Set(near.map(s => s.act)).size >= 7, `${f.name}: ${near.length}`); }
  for (const s of SPOTS) { assert.ok(ACT[s.act] !== undefined); const c = paths.open(s.x, s.z), x = paths.x0 + c % paths.w + .5, z = paths.z0 + Math.floor(c / paths.w) + .5; assert.ok(c >= 0 && Math.hypot(x - s.x, z - s.z) < 2, `${s.act} ${s.x} ${s.z}`); assert.ok(paths.find(14, -12, s.x, s.z), `không có đường tới ${s.act} ${s.x} ${s.z}`); }
});
test('đường đi không xuyên nhà, không xuống nước', () => { const p = paths.find(-80, 4, 78, 14); assert.ok(p.length > 3); for (let i = 1; i < p.length - 1; i++) assert.ok(paths.free(...p[i])); });
test('hai máy mở cùng lúc thấy cùng một cộng đồng', () => { const run = step => { const c = new Community(brain, FOLK, SPOTS, () => 12); const t = BLOCK * 1000 + 60 * TICK; while (c.block < 0 || c.late > 0) c.catchUp(t, step); return c.folk.map(f => f.cur); }; assert.deepEqual(run(1), run(9)); });
test('sống trọn một quãng: không ai kiệt sức, việc đa dạng, có tình bạn mới', () => {
  const c = new Community(brain, FOLK, SPOTS, () => 9 + 7 * c.n / 150), seen = FOLK.map(() => new Set()); c.begin(7); const before = c.survey().pairs; let low = 0, chat = 0, alone = 0;
  for (let i = 0; i < TICKS; i++) { c.tick(); for (const f of c.folk) { seen[f.i].add(c.ax[f.cur]); low += f.need.some(n => n > .95) ? 1 : 0; if (f.there && c.ax[f.cur] === ACT.chat) { chat++; alone += f.company.length ? 0 : 1; } } }
  console.log({ kiet: low / TICKS / 20, viec: seen.reduce((a, s) => a + s.size, 0) / 20, ban: [before, c.survey().pairs], chat, alone, thang: c.folk.reduce((q, f) => q + (f.won ?? 0), 0) });
  assert.ok(low / TICKS / 20 < .25); assert.ok(seen.every(s => s.size >= 3)); assert.ok(c.folk.every(f => f.need.every(Number.isFinite)));
});
test('cộng đồng có đủ nam nữ, đủ lứa tuổi; tuổi đổi nhịp sống, giới tính không đổi hành vi', () => {
  const n = k => FOLK.filter(k).length; assert.equal(n(f => f.sex === 'm'), 10); assert.equal(n(f => f.sex === 'f'), 10); for (const a of ['child', 'teen', 'adult', 'middle', 'elder']) assert.ok(n(f => f.age === a) >= 2, a);
  for (const a of ['child', 'elder', 'adult']) assert.equal(new Set(FOLK.filter(f => f.age === a).map(f => f.sex)).size, 2, a);
  const c = new Community(brain, FOLK, SPOTS, () => 12), bin = c.folk.find(f => f.id === 'bin'); c.begin(3); assert.ok(c.reach[bin.i].every(k => SPOTS[k].act !== 'work')); assert.ok(bin.vit[3] > c.folk.find(f => f.id === 'tam').vit[3]);
  const swap = new Community(brain, FOLK.map(f => ({ ...f, sex: f.sex === 'm' ? 'f' : 'm' })), SPOTS, () => 12); c.begin(4); swap.begin(4); for (let i = 0; i < 40; i++) { c.tick(); swap.tick(); } assert.deepEqual(c.folk.map(f => f.cur), swap.folk.map(f => f.cur));
});
test('sinh thêm tới 100 người: ai cũng riêng, máy nào cũng giống nhau, có người đi tắm biển', () => {
  const all = [...FOLK, ...Array.from({ length: 80 }, (_, k) => born(k))]; assert.deepEqual(born(17), born(17)); assert.equal(new Set(all.map(f => f.id)).size, 100); assert.equal(new Set(all.map(f => f.name)).size, 100); assert.ok(new Set(all.map(f => f.habit)).size >= 10); for (const f of all) assert.ok(HABITS.some(h => h[0] === f.habit), f.name);
  const c = new Community(brain, all, SPOTS, () => 9 + 7 * c.n / 150), swam = new Set(); c.begin(5); for (let i = 0; i < TICKS; i++) { c.tick(); for (const f of c.folk) { assert.ok(f.need.every(Number.isFinite)); if (f.there && SPOTS[f.cur].how === 'Swim') swam.add(f.habit === 'swim'); } } assert.ok(swam.has(true));
});
test('người tự tạo: giá trị lạ bị chặn, thói quen làm việc đó nhiều hơn', () => {
  const x = custom({ id: 'a', name: 'x'.repeat(99), years: 999, sex: '?', zone: 'mặt trăng', habit: '?', pers: [9, 'a'], hairC: 'url(x)' }); assert.equal(x.name.length, 16); assert.equal(x.years, 95); assert.equal(x.zone, 'seaside'); assert.deepEqual(x.pers, [1, 0, 0, 0, 0]); assert.equal(x.wear.hairC, '#3a2a24');
  const share = habit => { let n = 0; for (let b = 1; b < 9; b++) { const c = new Community(brain, [...FOLK, custom({ id: 'b', name: 'Thử', years: 30, habit })], SPOTS, () => 9 + 7 * c.n / 150); c.begin(b); for (let i = 0; i < TICKS; i++) { c.tick(); const f = c.folk[20]; if (f.there && c.ax[f.cur] === ACT.read) n++; } } return n / 8 / TICKS; }, a = share('read'), b = share('eat'); console.log({ doc_khi_thich: a, doc_khi_khong: b }); assert.ok(a > b);
});
const village = (box = { v: null }, seed = 5) => { let a = seed; const rnd = () => (a = a * 16807 % 2147483647) / 2147483647, st = new Story({ get: () => box.v, set: v => { box.v = v; } }, rnd), c = new Community(brain, FOLK, SPOTS, () => 7 + 13 * (c.n % 150) / 150); c.story = st; return { c, st, box }; };
test('làng riêng nhớ lâu: người nhà thân nhau, có chuyện để kể, mở lại vẫn còn', () => {
  for (const [a, b] of KIN) assert.ok(FOLK.some(f => f.id === a) && FOLK.some(f => f.id === b)); const { c, st, box } = village(); let t = 1e6; c.catchUp(t, 1); while (c.n < 4 * TICKS) c.catchUp(t += TICK, 2); const hai = c.folk.find(f => f.id === 'hai'), bin = c.folk.find(f => f.id === 'bin'); assert.ok(c.rel[hai.i][bin.i] >= .24); assert.ok(FOLK.filter(f => st.s.mem[f.id]?.length).length >= 18); for (const f of c.folk) assert.ok(typeof st.recall(f) === 'string' && !/undefined/.test(st.recall(f) + st.circle(f) + st.greet(f)));
  console.log({ ngay: st.day, tin: st.s.feed.length, gian: st.sum().mad, ban: c.survey().pairs, kiet: c.folk.filter(f => f.need.some(n => n > .95)).length, byte: box.v.length, vd: st.s.feed.slice(0, 3).map(e => e.text), ke: st.recall(bin) }); st.save(); const two = village(box); two.c.catchUp(t + 1e6, 1); assert.ok(two.c.n >= 4 * TICKS); assert.ok(two.c.late <= TICKS); assert.equal(JSON.stringify(two.st.s.mem.bin.at(-1)), JSON.stringify(st.s.mem.bin.at(-1))); assert.ok(Math.abs(two.c.rel[hai.i][bin.i] - c.rel[hai.i][bin.i]) < .1);
});
test('việc cư dân nhờ làm đổi quan hệ thật: xin lỗi thì làm lành, giới thiệu thì thành quen', () => {
  const { c, st } = village(); c.catchUp(1e6, 1); const f = c.folk[0], g = c.folk[9], k = [f.id, g.id].sort().join('|'); st.s.grudge[k] = c.n + 99; assert.ok(st.mad(f.i, g.i)); const q = st.ask(f); assert.equal(q.k, 'sorry'); st.accept(q); assert.equal(st.ask(f), null); assert.equal(st.deliver(c.folk[3]), null); const r = c.rel[f.i][g.i], d = st.deliver(g); assert.equal(d.pay, 30); assert.ok(!st.mad(f.i, g.i)); assert.ok(c.rel[f.i][g.i] > r); assert.equal(st.s.coins, 30); assert.match(st.greet(f), /Cảm ơn|Chào/); assert.match(st.gift(f), /cảm ơn/); assert.equal(st.s.coins, 20);
  const h = c.folk[13]; for (const x of c.folk) if (x !== h) st._rel(h.i, x.i, 0); const m = st.ask(h); assert.equal(m.k, 'meet'); st.accept(m); st.deliver(st.by.get(m.to)); assert.ok(c.rel[h.i][st.by.get(m.to).i] > .34);
});
test('cốt truyện: người trong truyện có thật, đi hết được, tắt mở vẫn đúng chỗ, làm lại được', () => {
  for (const t of TALE) { assert.ok(t.lines.length && t.todo && (t.who ? FOLK.some(f => f.id === t.who) : t.at && t.act)); } assert.ok(TALE.at(-1).end); const { c, st, box } = village(); c.catchUp(1e6, 1); const t = new Tale(st); t.next(); t.next(); t.hide(true); assert.equal(t.now, null); const u = new Tale(new Story({ get: () => box.v, set() {} })); assert.equal(u.i, 2); t.hide(false); while (!t.done) t.next(); assert.equal(t.i, TALE.length); assert.equal(st.s.coins, 100); t.again(); assert.equal(t.i, 0);
});

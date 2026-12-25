import test from 'node:test'; import assert from 'node:assert/strict';
import { parseOne, parseCommand } from '../src/ai/CommandParser.js';
import { ActionQueue } from '../src/ai/ActionQueue.js';
import { ControlOwnership } from '../src/hybrid/ControlOwnership.js';
import { Navigation } from '../src/environment/Navigation.js';
const cases = [
  ['Đi về phía trước', 'move', { dir: 'forward' }], ['Đi về phía sau', 'move', { dir: 'back' }], ['Sang trái', 'move', { dir: 'left' }], ['sang phai', 'move', { dir: 'right' }],
  ['Quay sang trái', 'turn', { deg: 90 }], ['Quay sang phải 45 độ', 'turn', { deg: -45 }], ['Đi đến chiếc ghế', 'goto', { place: 'seat' }], ['Đi đến bàn học', 'goto', { place: 'seat' }],
  ['Ngồi xuống', 'sit'], ['Đứng lên', 'stand'], ['Dừng lại', 'stop'], ['Dừng', 'stop'], ['Đứng', 'stand'], ['Đứng yên', 'stop'], ['Giơ tay', 'wave'], ['Quay đầu', 'lookAround'], ['Quay đầu sang trái', 'look', { dir: 'left' }],
  ['chạy đến cửa sổ', 'goto', { place: 'window', run: true }], ['đi tới bảng', 'goto', { place: 'board' }], ['tiến 3 bước', 'move', { dir: 'forward', d: 3 * 0.72 }], ['đi thẳng hai mét', 'move', { dir: 'forward', d: 2 }],
  ['quay lại', 'turn', { deg: 180 }], ['Chống cằm', 'chin'], ['mỉm cười', 'face', { mood: 'smile' }], ['Chạy', 'move', { run: true }],
];
for (const [s, type, p = {}] of cases) test(`lệnh: ${s}`, () => { const r = parseOne(s); assert.equal(r?.type, type); for (const k in p) assert.equal(typeof p[k] === 'number' ? +r[k].toFixed(3) : r[k], typeof p[k] === 'number' ? +p[k].toFixed(3) : p[k]); });
test('lệnh không hợp lệ', () => { assert.equal(parseOne('nấu cơm'), null); assert.deepEqual(parseCommand('nấu cơm').unknown, ['nấu cơm']); });
test('câu ghép', () => assert.deepEqual(parseCommand('Đi đến ghế rồi ngồi xuống, sau đó vẫy tay').intents.map(i => i.type), ['goto', 'sit', 'wave']));
const tick = () => new Promise(r => setTimeout(r, 5));
test('hàng đợi tuần tự, tạm dừng, tiếp tục', async () => {
  const log = []; let release;
  const q = new ActionQueue((i, s) => new Promise(r => { log.push(i.type); release = r; }));
  q.push([{ type: 'a' }, { type: 'b' }]); assert.deepEqual(log, ['a']);
  q.pause(); release(); await tick(); assert.equal(q.state, 'paused'); assert.deepEqual(log, ['a']);
  q.resume(); assert.deepEqual(log, ['a', 'a']); release(); await tick(); assert.deepEqual(log, ['a', 'a', 'b']); release(); await tick(); assert.equal(q.state, 'idle');
});
test('lỗi làm rỗng hàng đợi', async () => { let err; const q = new ActionQueue(async () => { throw new Error('x'); }, (_, e) => { err ??= e; }); q.push([{ type: 'a' }, { type: 'b' }]); await tick(); assert.equal(err.message, 'x'); assert.equal(q.items.length, 0); });
test('quyền điều khiển', () => {
  const q = new ActionQueue(() => new Promise(() => {})), o = new ControlOwnership(q); q.push([{ type: 'a' }]);
  assert.equal(o.humanInput(), true); assert.equal(q.state, 'paused'); o.setMode('ai'); assert.equal(o.humanInput(), false); o.setMode('human'); assert.equal(o.allowAI(), false); assert.equal(q.state, 'idle');
});
test('tìm đường vòng qua vật cản và không xuyên', () => {
  const n = new Navigation({ minX: -3, maxX: 3, minZ: -3, maxZ: 3 }); n.addBox(0, 0, 4, 0.6);
  const p = n.findPath(0, -1.5, 0, 1.5); assert.ok(p.length >= 2); let c = [0, -1.5]; for (const q of p) { assert.ok(n.lineFree(...c, ...q)); c = q; }
  assert.deepEqual(n.slide(0, -0.55, 0, 0.1), [0, -0.55]);
});

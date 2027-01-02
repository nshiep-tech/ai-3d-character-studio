import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { WORLDS, unlocked, canEnter } from '../src/world/title/worlds.js';
import { Progress, ago } from '../src/world/title/progress.js';
import { SPOTS, OPENING } from '../src/world/spots.js';
import { WorldNav } from '../src/world/nav.js';
import { MASTER_WORLD_LAYOUT as W } from '../src/world/layout.js';
import { groundHeight, barrier, underHill } from '../src/world/terrain.js';
import { outdoorColliders } from '../src/world/props.js';

const box = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), m }; };
test('năm thế giới, chỉ thế giới đã xây mới vào được, tranh nào cũng có tệp', () => {
  assert.equal(WORLDS.length, 5); assert.equal(unlocked(), 2); assert.ok(canEnter('dao')); assert.ok(canEnter('thanh-pho')); for (const w of WORLDS.slice(2)) assert.equal(canEnter(w.id), false); for (const w of WORLDS) if (w.page) assert.ok(fs.existsSync(w.page), w.page); assert.equal(canEnter('không có'), false); assert.equal(WORLDS.filter(w => w.here).length, 1);
  for (const w of WORLDS) { assert.ok(w.name && w.sub && w.vi); const f = `public/the-gioi/tranh/${w.art}.webp`; assert.ok(fs.statSync(f).size < 150e3, f); }
});
test('tiến trình: lưu, đọc lại, bỏ qua chuỗi hỏng và số sai', () => {
  const s = box(), p = new Progress(s); assert.equal(p.read(), null); assert.equal(p.save({ x: NaN, z: 1, h: 0 }), false); assert.equal(p.read(), null); assert.ok(p.save({ x: 1.234, z: -5, h: 0.5, time: 'day', place: 'Bãi biển' }, 1000)); assert.deepEqual(p.read(), { v: 1, x: 1.23, z: -5, h: 0.5, time: 'day', place: 'Bãi biển', at: 1000 });
  for (const bad of ['{', 'null', '{"v":1}', '{"v":2,"x":1,"z":1,"h":1,"at":1}']) { s.setItem('the-gioi:hanh-trinh', bad); assert.equal(p.read(), null, bad); } const full = new Progress({ getItem() { throw Error(); }, setItem() { throw Error(); } }); assert.equal(full.save({ x: 1, z: 1, h: 1 }), false); assert.equal(full.read(), null);
});
test('thời gian đã qua ', () => { assert.equal(ago(0, 3e4), 'vừa xong'); assert.equal(ago(0, 5 * 6e4), '5 phút trước'); assert.equal(ago(0, 3 * 36e5), '3 giờ trước'); assert.equal(ago(0, 2 * 864e5), '2 ngày trước'); });
test('sáu điểm tới và chỗ mở đầu đều đứng được', () => {
  const nav = new WorldNav({ bounds: W.bounds, ground: groundHeight, water: barrier, under: underHill }), out = outdoorColliders(); nav.setGroup('outdoor', out.boxes, out.slabs); assert.deepEqual(SPOTS.map(s => s.name), ['Phòng ngủ', 'Đỉnh đèo', 'Hải đăng', 'Đỉnh núi', 'Điểm hẹn', 'Cửa biển']);
  for (const [id, x, z] of [...SPOTS.map(s => [s.id, ...s.at]), ['mo-dau', OPENING.x, OPENING.z]]) { if (id === 'ngu') continue; assert.ok(nav.isFree(x, z, nav.floorAt(x, z, 1e3)), id); let ways = 0; for (let a = 0; a < 8; a++) { const y = nav.floorAt(x, z, 1e3), [nx, nz] = nav.move(x, z, y, Math.sin(a * .785) * .3, Math.cos(a * .785) * .3); if (Math.hypot(nx - x, nz - z) > .2) ways++; } assert.ok(ways >= 3, `${id}: chỉ đi được ${ways} hướng`); }
});

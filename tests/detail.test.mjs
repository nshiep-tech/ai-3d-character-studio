import test from 'node:test';
import assert from 'node:assert/strict';
import { DETAILS, GIRTH, TETRAPODS } from '../src/world/detailplan.js';
import { HOUSES, BUILDINGS, TREES, houseRect, inRect, moduleRects, roadGap } from '../src/world/props.js';
import { groundHeight, waterLevel } from '../src/world/terrain.js';
import { SURFACES, underfoot } from '../src/world/underfoot.js';
import { placeOf, PIECES, SLOTS } from '../src/world/music.js';
const all = Object.entries(DETAILS).flatMap(([zone, l]) => l.map(q => [zone, ...q]));
test('mỗi khu có ít nhất bốn vật kể chuyện, loại nào cũng khai báo va chạm', () => { for (const [z, l] of Object.entries(DETAILS)) assert.ok(new Set(l.map(q => q[0])).size >= 4, z); for (const q of all) assert.ok(q[1] in GIRTH, q[1]); });
test('vật nhỏ không lọt vào nhà, gốc cây hay chắn giữa đường', () => {
  for (const [zone, k, x, z] of all) { const at = `${zone} ${k} ${x},${z}`; assert.ok(!HOUSES.some(h => inRect(x, z, houseRect(h), 0.2)), 'trong nhà: ' + at); assert.ok(!BUILDINGS.some(b => inRect(x, z, b, 0.1)), 'trong công trình: ' + at); assert.ok(!moduleRects.some(r => inRect(x, z, r, 0.2)), 'trong phòng: ' + at); assert.ok(!TREES.some(t => Math.hypot(t.x - x, t.z - z) < 0.6), 'gốc cây: ' + at); if (GIRTH[k]) assert.ok(roadGap(x, z) > 0.05, 'giữa đường: ' + at); }
});
test('vịt và thuyền ở dưới nước, vật khác ở trên cạn', () => { for (const [zone, k, x, z] of all) assert.equal(groundHeight(x, z) < waterLevel(x, z), k === 'ducks' || k === 'dock', `${zone} ${k} ${x},${z}`); assert.ok(TETRAPODS.length > 15); });
test('tiếng bước chân theo mặt nền', () => {
  const y = (x, z) => groundHeight(x, z), at = (x, z, inside) => underfoot(x, z, y(x, z), inside);
  assert.equal(at(-46, 10), 'asphalt'); assert.equal(at(14, -30), 'stone'); assert.equal(at(-60, 20), 'trail'); assert.equal(at(-56, 25), 'grass'); assert.equal(at(-10, 72), 'sand'); assert.equal(at(0, 63.5), 'wood'); assert.equal(at(0, 79.5), 'water'); assert.equal(at(20, -57, 'classroom'), 'floor');
  const seen = new Set(); for (let x = -100; x < 175; x += 2.5) for (let z = -70; z < 90; z += 2.5) { const k = at(x, z); assert.ok(k in SURFACES, k); seen.add(k); } assert.ok(seen.size >= 7, [...seen].join());
});
test('nhạc chỉ vang ở đèo và vườn hoa', () => { assert.deepEqual(Object.keys(SLOTS).sort(), Object.keys(PIECES).sort()); const P = (x, z) => placeOf(x, z, groundHeight(x, z)); assert.equal(P(131, 63.5), 'deo'); assert.equal(P(157, 29), 'deo'); assert.equal(P(78, 21), 'hoa'); for (const p of [[-46, 20], [0, 70], [14, -40], [70, -30]]) assert.ok(!P(...p), p.join()); });

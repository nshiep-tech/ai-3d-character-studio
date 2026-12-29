import test from 'node:test';
import assert from 'node:assert/strict';
import { DETAILS, GIRTH, TETRAPODS } from '../src/world/detailplan.js';
import { HOUSES, BUILDINGS, TREES, houseRect, inRect, moduleRects, roadGap } from '../src/world/props.js';
import { groundHeight, waterLevel } from '../src/world/terrain.js';
import { SURFACES, underfoot } from '../src/world/underfoot.js';
import { placeOf, PIECES, SLOTS } from '../src/world/music.js';
import { PASS } from '../src/world/layout.js';
import { OPENING } from '../src/world/spots.js';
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
test('nhạc chỉ vang ở ven biển và đường lên đèo, giai điệu không tràn khỏi ô nhịp', () => {
  assert.deepEqual(Object.keys(SLOTS).sort(), Object.keys(PIECES).sort()); const P = (x, z) => placeOf(x, z, groundHeight(x, z));
  for (const [x, z] of [[0, 70], [-60, 72], [80, 70], [OPENING.x, OPENING.z]]) assert.equal(P(x, z), 'bien', `${x},${z}`); for (const [x, z] of [...PASS.filter((q, i) => i % 6 === 0), [157, 29]]) assert.equal(P(x, z), 'deo', `${x},${z}`);
  for (const [x, z] of [[-10, 20], [14, -40], [-66, 20], [46, 20], [70, -30], [141, -40], [-46, -30], [78, 21], [-82, -10]]) assert.equal(P(x, z), null, `${x},${z}`);
  for (const [k, m] of Object.entries(PIECES)) { assert.equal(m.chords.length, m.tune.length, k); for (const b of m.tune) for (const [t, n, d] of b) { assert.ok(t + d <= m.beats + 1e-6, k); assert.ok(n > 57 && n < 92, `${k} ${n}`); } for (const c of m.chords) assert.ok(c.every(Number.isFinite), k); }
});

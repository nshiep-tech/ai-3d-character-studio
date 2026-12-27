import test from 'node:test'; import assert from 'node:assert/strict';
import { MASTER_WORLD_LAYOUT as W, toWorld, toWorldRect, moduleById } from '../src/world/layout.js';
import { groundHeight, waterLevel } from '../src/world/terrain.js';
import { WorldNav, STEP_UP } from '../src/world/nav.js';
import { HOUSES, houseRect, BRIDGES, TREES, roadGap } from '../src/world/props.js';
import ITEMS from '../src/world/campus/instances.json' with { type: 'json' };

const overlap = (a, b) => a.x[0] < b.x[1] && b.x[0] < a.x[1] && a.z[0] < b.z[1] && b.z[0] < a.z[1];
const rects = W.modules.filter(m => m.footprint).map(m => ({ id: m.id, ...toWorldRect(m, m.footprint.x, m.footprint.z) }));

test('module: mã duy nhất, đủ vị trí, hộp bao, điểm nối, nằm trong khu của nó', () => {
  assert.equal(new Set(W.modules.map(m => m.id)).size, W.modules.length);
  for (const m of W.modules) {
    assert.ok(m.position.length === 3 && m.local && m.connectors.length, m.id);
    const Z = W.zones.find(z => z.id === m.zone), r = toWorldRect(m, m.local.x, m.local.z);
    assert.ok(r.x[0] >= Z.x[0] && r.x[1] <= Z.x[1] && r.z[0] >= Z.z[0] && r.z[1] <= Z.z[1], `${m.id} nằm ngoài khu ${Z.id}`);
  }
});

test('công trình không chồng lên nhau và không đè lên đường', () => {
  const houses = HOUSES.map((h, i) => ({ id: 'nha' + i, ...houseRect(h) })), all = [...rects, ...houses];
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++)
    assert.ok(!overlap(all[i], all[j]) || (all[i].id === 'bedroom' || all[j].id === 'bedroom'), `${all[i].id} chồng ${all[j].id}`);
  for (const h of houses) for (const x of h.x) for (const z of h.z) assert.ok(roadGap(x, z) > 0, `${h.id} đè lên đường tại ${x}, ${z}`);
});

test('nền dưới các module phẳng ở cao độ 0', () => {
  for (const r of rects) for (let x = r.x[0]; x <= r.x[1]; x += 0.5) for (let z = r.z[0]; z <= r.z[1]; z += 0.5) assert.ok(Math.abs(groundHeight(x, z)) < 1e-9, r.id);
});

test('mạng đường liền một khối và đi qua mọi khu của khu thử 60 x 60 m', () => {
  assert.deepEqual([W.bounds.x, W.bounds.z], [[-30, 30], [-30, 30]]);
  const near = (p, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dz * t); };
  const touch = (A, B) => A.points.some(p => B.points.slice(1).some((b, i) => near(p, B.points[i], b) <= (A.width + B.width) / 2)) || B.points.some(p => A.points.slice(1).some((b, i) => near(p, A.points[i], b) <= (A.width + B.width) / 2));
  const side = (a, b, p) => Math.sign((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]));
  const cross = (A, B) => A.points.slice(1).some((a1, i) => B.points.slice(1).some((b1, j) => { const a0 = A.points[i], b0 = B.points[j]; return side(a0, a1, b0) * side(a0, a1, b1) < 0 && side(b0, b1, a0) * side(b0, b1, a1) < 0; }));
  // cầu cũng là một đoạn đường
  const ways = [...W.roads, ...BRIDGES.map(b => ({ id: 'cau', width: b.half * 2, points: b.axis === 'z' ? [[b.at, b.from], [b.at, b.to]] : [[b.from, b.at], [b.to, b.at]] }))];
  const seen = new Set([ways[0]]), q = [ways[0]];
  while (q.length) { const a = q.pop(); for (const b of ways) if (!seen.has(b) && (touch(a, b) || cross(a, b))) { seen.add(b); q.push(b); } }
  assert.deepEqual(ways.filter(r => !seen.has(r)).map(r => r.id), []);
  for (const Z of W.zones) assert.ok(W.roads.some(r => r.points.some(([x, z]) => x >= Z.x[0] && x <= Z.x[1] && z >= Z.z[0] && z <= Z.z[1])), Z.id);
});

test('giảng đường campus giữ nguyên 160 ghế, bục, bảng; lớp học quay cửa ra hành lang', () => {
  const n = id => ITEMS.filter(i => i.module === id).length;
  assert.deepEqual(['lecture-hall', 'lecture-chair', 'lecture-podium', 'whiteboard'].map(n), [1, 160, 1, 1]);
  const door = toWorld(moduleById('classroom'), 4.6, 3.9);
  assert.ok(Math.abs(door[0] + 22.9) < 0.05 && door[1] > -17, String(door));
});

test('va chạm: tường chắn, cửa đóng chắn, cửa mở đi qua; nước và vực không đi được', () => {
  let state = 'closed';
  const nav = new WorldNav({ bounds: W.bounds, ground: groundHeight, stateOf: () => state });
  nav.setGroup('t', [{ x: [-1, 1], z: [2, 2.2], y: [0, 3], when: 'door:closed' }]);
  let [, z] = nav.move(0, 0, 0, 0, 4); assert.ok(z < 1.85, 'xuyên cửa đóng: ' + z);
  state = 'open'; [, z] = nav.move(0, 0, 0, 0, 4); assert.ok(z > 3.9);
  const pond = new WorldNav({ bounds: W.bounds, ground: groundHeight, water: waterLevel });
  [, z] = pond.move(-3, 16, 0, 0, 12); assert.ok(z < 20, 'lội xuống ao: ' + z);
});

test('lối đá ra giữa ao đi được, hai bên là nước', () => {
  for (const b of BRIDGES) {
    let y = 0; for (const s of b.slabs) { assert.ok(Math.abs(s.y - y) <= STEP_UP); y = s.y; }
    assert.ok(y <= STEP_UP);
  }
  const nav = new WorldNav({ bounds: W.bounds, ground: groundHeight, water: waterLevel }); nav.setGroup('b', BRIDGES[0].rails, BRIDGES[0].slabs);
  const [, z] = nav.move(-3, 15, 0, 0, 6.5); assert.ok(z > 21, 'không ra được cửa: ' + z);
  const [x] = nav.move(-3, 20, 0.02, 4, 0); assert.ok(x < -1.9, 'bước xuống nước: ' + x);
});

test('cây không mọc trên đường', () => { for (const t of TREES) assert.ok(roadGap(t.x, t.z) > 0.5); });

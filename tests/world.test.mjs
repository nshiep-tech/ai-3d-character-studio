import { Sharpness } from '../src/world/sharp.js';
import * as THREE from 'three';
import { tiles } from '../src/world/crowd.js';
import { readFileSync } from 'node:fs';
import test from 'node:test'; import { mixAt } from '../src/world/ambience.js'; import assert from 'node:assert/strict';
import { MASTER_WORLD_LAYOUT as W, toWorld, toWorldRect, moduleById } from '../src/world/layout.js';
import { PASS, LOOKOUT, LAKE, ROUTE, KENH, FALLS } from '../src/world/layout.js';
import { groundHeight, waterLevel, barrier, underHill, rawHeight, brookAt } from '../src/world/terrain.js';
import { LINES, cablePoint, cableAt, HANG } from '../src/world/cable.js';
import { WorldNav, STEP_UP } from '../src/world/nav.js';
import { HOUSES, houseRect, BUILDINGS, BRIDGES, PIERS, TREES, roadGap, outdoorColliders } from '../src/world/props.js';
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
  const houses = [...HOUSES.map((h, i) => ({ id: 'nha' + i, ...houseRect(h) })), ...BUILDINGS.filter(b => !b.y || b.y < 0)], all = [...rects, ...houses];
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++)
    assert.ok(!overlap(all[i], all[j]), `${all[i].id} chồng ${all[j].id}`);
  for (const h of houses) for (const x of h.x) for (const z of h.z) assert.ok(roadGap(x, z) > 0, `${h.id} đè lên đường tại ${x}, ${z}`);
});

test('nền dưới các module phẳng ở cao độ 0; nhà bên biển kê sàn cao hơn cát', () => {
  for (const r of rects) if (r.id === 'bedroom') { const f = moduleById('bedroom').position[1]; for (const x of r.x) for (const z of r.z) { const h = f - groundHeight(x, z); assert.ok(h > 0.3 && h < 2.6, 'sàn cao hơn cát ' + h); } }
  else for (let x = r.x[0]; x <= r.x[1]; x += 0.5) for (let z = r.z[0]; z <= r.z[1]; z += 0.5) assert.ok(Math.abs(groundHeight(x, z)) < 1e-9, r.id);
});

test('mạng đường liền một khối và đi qua đủ chín khu', () => {
  assert.deepEqual(W.zones.map(z => z.id).sort(), ['flower', 'forest', 'house', 'park', 'residential', 'riverside', 'school', 'seaside', 'shopping']);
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
  assert.ok(Math.abs(door[0] - 20.1) < 0.05 && door[1] > -56, String(door));
});

test('phòng ngủ sát biển, cửa sổ nhìn thẳng ra khơi, không gì chắn', () => {
  const m = moduleById('bedroom'), [x, z] = toWorld(m, 0, -3), [, zIn] = toWorld(m, 0, 0), shore = W.shoreline(x), eye = m.position[1] + 1.5;
  assert.ok(z > zIn, 'cửa sổ quay về phía nam'); assert.ok(shore - z < 5, 'cách mép nước ' + (shore - z)); assert.ok(eye - W.water.sea.level > 3);
  for (let d = 3; d < 60; d++) for (const k of [-0.4, 0, 0.4]) { const px = x + d * k, pz = z + d; assert.ok(groundHeight(px, pz) < eye - 0.8); assert.ok(!HOUSES.some(h => { const r = houseRect(h); return px > r.x[0] && px < r.x[1] && pz > r.z[0] && pz < r.z[1]; }) && !TREES.some(t => Math.hypot(t.x - px, t.z - pz) < 2)); }
});

test('va chạm: tường chắn, cửa đóng chắn, cửa mở đi qua; nước và vực không đi được', () => {
  let state = 'closed';
  const nav = new WorldNav({ bounds: W.bounds, ground: () => 0, stateOf: () => state });
  nav.setGroup('t', [{ x: [-1, 1], z: [2, 2.2], y: [0, 3], when: 'door:closed' }]);
  let [, z] = nav.move(0, 0, 0, 0, 4); assert.ok(z < 1.85, 'xuyên cửa đóng: ' + z);
  state = 'open'; [, z] = nav.move(0, 0, 0, 0, 4); assert.ok(z > 3.9);
  const pond = new WorldNav({ bounds: W.bounds, ground: groundHeight, water: waterLevel });
  [, z] = pond.move(-80, 10, 0, 0, 12); assert.ok(z < 15.5, 'lội xuống hồ: ' + z);
  [, z] = pond.move(-20, 66, groundHeight(-20, 66), 0, 25); assert.ok(z > 74 && z < 86, 'ra biển: ' + z);
});

test('ven biển: phố xuống thềm, bãi cát dốc đều xuống mặt nước, hải đăng trên mũi đất', () => {
  const sea = W.water.sea.level;
  for (const x of [-50, -20, 10, 30]) {
    const s = W.shoreline(x), prof = [0, 30, 50, 60, s - 6, s, s + 10, s + 20].map(z => rawHeight(x, z));
    for (let i = 1; i < prof.length; i++) assert.ok(prof[i] <= prof[i - 1] + 1e-6, `mặt cắt x=${x} gồ lên: ${prof}`);
    assert.ok(Math.abs(rawHeight(x, 50) - W.levels.terrace) < 1e-6 && Math.abs(rawHeight(x, s) - sea) < 0.25, `đường bờ lệch tại x=${x}`);
  }
  assert.ok(groundHeight(W.lighthouse.x, W.lighthouse.z) - sea > 9);
  assert.ok(W.bounds.z[1] > W.shoreline(0) + 10 && rawHeight(0, 300) < sea - 3, 'biển phải mở ra tới chân trời');
  for (const p of PIERS) assert.ok(rawHeight(p.x[0], p.z[1]) < sea - 2 && p.y > sea + 1);
});

test('đi bộ được từ phòng ngủ tới mọi khu; không xuống được nước, không trèo được vách', () => {
  const out = outdoorColliders(), nav = new WorldNav({ bounds: W.bounds, ground: groundHeight, water: barrier, stateOf: () => 'open' }); nav.setGroup('o', out.boxes, out.slabs);
  for (const m of W.modules) nav.setGroup(m.id, m.colliders.map(b => ({ ...toWorldRect(m, b.x, b.z), y: [m.position[1] + b.y[0], m.position[1] + b.y[1]], when: b.when })), m.floors.map(f => ({ ...toWorldRect(m, f.x, f.z), y: m.position[1] + f.y })));
  const S = 0.4, [sx, sz] = toWorld(moduleById('bedroom'), 1.17, 2), seen = new Map([['0,0', [sx, sz]]]), q = [[0, 0, sx, sz, moduleById('bedroom').position[1]]];
  while (q.length) { const [i, j, x, z, y] = q.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = `${i + a},${j + b}`; if (seen.has(k)) continue; const nx = sx + (i + a) * S, nz = sz + (j + b) * S, [px, pz, py] = nav.move(x, z, y, nx - x, nz - z); if (Math.hypot(px - nx, pz - nz) < 0.02 && nav.isFree(nx, nz, py)) { seen.set(k, [nx, nz]); q.push([i + a, j + b, nx, nz, py]); } } }
  const pts = [...seen.values()], reach = ([x, z]) => pts.some(p => Math.hypot(p[0] - x, p[1] - z) < 0.6);
  const goals = { gaHaiDang: [-77, 75], gaDoiTay: [76, -37], gaDoiDong: [92, -41], gaDeoTay: [158.5, 23.5], gaDeoDong: [167, 24.5], gaLua: [175, -39.5], benRuong: [165, -16.3], benThuong: [41, -52], benSong: [40.8, -14], bacKenh: [140, -20], nha: [-81, -8], hienBien: [-30, 74.4], catTruocNha: [-20.5, 72], danCu: [-46, -60], congVien: [-92, 20], cauVong: [-72, 21.5], pho: [30, 20], truong: [14, -48], sanTruong: [-7, -27], lopHoc: [24, -60.1], hoiTruong: [-12.5, -55.5], baiDat: [27, -20], ga: [24, 61], ngamBien: [-20, 32.8], duongDong: [104, 30], mieu: [76, -57], boSongTay: [37.5, -50], boSongDong: [54.5, 10], cauSong: [46, 0], vuonHoa: [78, 16], choi: [78, 31], dinhDoi: [84, -34], phoBien: [-30, 53.5], cauBien: [46, 53.5], baiCat: [-20, 74], benCa: [80, 68], cauTau: [63.3, 88], haiDang: [-88, 71], cua: [-57, 69], chanDeo: [111, 52.4], luaDeo: [149, 69.6], daiNgam: [157, 31], sauNui: [130, -40] };
  assert.deepEqual(Object.keys(goals).filter(k => !reach(goals[k])), []);
  const wet = { ho: [-80, 21], song: [46, -30], kenh: [90, -7.5], kenhRuong: [150, -12.6], bien: [0, 95], cang: [70, 82], duoiSong: [46, 57], chanVach: [150, 84] };
  assert.deepEqual(Object.keys(wet).filter(k => reach(wet[k])), []);
});

test('cầu và cầu tàu: bậc đủ thấp để bước', () => { for (const b of BRIDGES) { let y = b.base; for (const s of b.slabs) { assert.ok(Math.abs(s.y - y) <= STEP_UP, b.id); y = s.y; } } });

test('lối đi qua hầm cổng đỏ và giàn tử đằng thông suốt, đỉnh đồi nhìn thấy núi Phú Sĩ', () => {
  const { boxes } = outdoorColliders(), hit = (x, z) => boxes.some(b => { const y = groundHeight(x, z); return x > b.x[0] - 0.3 && x < b.x[1] + 0.3 && z > b.z[0] - 0.3 && z < b.z[1] + 0.3 && b.y[1] > y + 0.3 && b.y[0] < y + 1.6; });
  for (const [a, b] of [[[72, 0], [72, -12]], [[72, -12], [64, -24]], [[84, 21], [101, 21]]]) for (let i = 0; i <= 60; i++) { const x = a[0] + (b[0] - a[0]) * i / 60, z = a[1] + (b[1] - a[1]) * i / 60; assert.ok(!hit(x, z), `${x},${z}`); }
  const eye = [86, groundHeight(86, -31) + 1.5, -31], peak = [-120, 170, 770];
  for (let i = 1; i < 60; i++) { const t = i / 400, x = eye[0] + (peak[0] - eye[0]) * t, y = eye[1] + (peak[1] - eye[1]) * t, z = eye[2] + (peak[2] - eye[2]) * t; assert.ok(!TREES.some(k => Math.hypot(k.x - x, k.z - z) < 1.9 * k.s && groundHeight(k.x, k.z) + 6 * k.s > y), `cây che núi tại ${x},${z}`); }
});
test('âm thanh đổi theo khu và ngày đêm', () => {
  const beach = mixAt(-13, 74), hill = mixAt(84, -33), street = mixAt(-10, 20), night = mixAt(84, -33, true);
  assert.ok(beach.sea > 0.7 && hill.sea < 0.05 && beach.gulls > 0.7); assert.ok(hill.birds > 0.9 && hill.wind > beach.wind && hill.temple > 0.5); assert.ok(street.town > 0.9 && !('music' in street) && hill.town < 0.1);
  assert.ok(night.birds === 0 && night.crickets > 0.9 && hill.crickets === 0); for (const m of [beach, hill, street, night]) for (const v of Object.values(m)) assert.ok(v >= 0 && v <= 1);
});
test('sóng biển tắt khi rời bãi, đài ngắm cảnh nghe gió nhiều hơn sóng', () => {
  let last = 2; for (let z = 76; z >= 10; z -= 6) { const v = mixAt(-13, z).sea; assert.ok(v <= last + 1e-9); last = v; } assert.ok(mixAt(-13, 48).sea < 0.2 && mixAt(-13, 20).sea < 0.01, 'đứng ở phố không còn tiếng sóng'); const top = mixAt(156, 31, false, 23), foot = mixAt(80, 74); assert.ok(top.wind > 0.7 && top.sea < 0.5); assert.ok(foot.harbor > 0.9 && mixAt(-10, 20).harbor < 0.1);
});
test('đường đèo: liền mạch, dốc vừa sức xe đạp, đài ngắm cao hơn biển hơn 25 m', () => {
  let len = 0, rise = 0; for (let i = 1; i < PASS.length; i++) { const [x, z] = PASS[i], [a, b] = PASS[i - 1], d = Math.hypot(x - a, z - b), y = groundHeight(x, z), g = Math.abs(y - groundHeight(a, b)) / d; len += d; rise = Math.max(rise, g); assert.ok(d < 4); } assert.ok(len > 120 && rise < 0.3, `${len} ${rise}`); assert.ok(groundHeight(LOOKOUT.x, LOOKOUT.z) - W.water.sea.level > 25);
});
test('cây không mọc trên đường', () => { for (const t of TREES) assert.ok(roadGap(t.x, t.z) > 0.5); });

test('chia khu nhà thành ô: đủ tam giác, đúng nhóm chất liệu', () => {
  const g = new THREE.BufferGeometry(), p = []; for (let i = 0; i < 300; i++) { const x = (i * 37) % 200 - 100, z = (i * 53) % 160 - 80; p.push(x, 0, z, x + 1, 0, z, x, 1, z); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.addGroup(0, 600, 0); g.addGroup(600, 300, 1);
  const t = tiles(g, 34), sum = m => t.reduce((s, q) => s + q.groups.filter(a => a.materialIndex === m).reduce((a, b) => a + b.count, 0), 0); assert.ok(t.length > 10); assert.equal(sum(0), 600); assert.equal(sum(1), 300); for (const q of t) assert.ok(q.boundingSphere.radius < 40);
});
test('động tác phòng gym: đủ đoạn, vòng lặp khép kín, góc xoay hợp lệ', () => {
  const G = JSON.parse(readFileSync(new URL('../src/world/gym.json', import.meta.url)));
  for (const k of ['Walk', 'Run', 'Stand', 'JumpSquat']) { const d = G[k], n = d.p.length / 3; assert.ok(n > 20);
    for (const [b, q] of Object.entries(d.q)) { assert.equal(q.length, n * 4, b); const at = i => q.slice(i * 4, i * 4 + 4); for (let i = 0; i < n; i++) { const a = at(i), c = at((i + 1) % n), dot = Math.abs(a.reduce((s, v, j) => s + v * c[j], 0)) / 1e6; assert.ok(Math.abs(Math.hypot(...a) - 1000) < 3); assert.ok(2 * Math.acos(Math.min(1, dot)) * 57.3 < 45, `${k} ${b} khựng ở khung ${i}`); } } }
  assert.ok(G.Run.speed > G.Walk.speed * 2);
});

test('độ nét: khựng lúc tải không làm mờ, chậm đều mới hạ, khỏe lại thì nét lại', () => {
  const s = new Sharpness(2, 1.4), run = (dt, sec, busy) => { for (let t = 0; t < sec; t += dt) s.frame(dt, busy); };
  run(1 / 60, 10); for (let i = 0; i < 8; i++) { s.frame(0.4); run(1 / 60, 1); } assert.equal(s.ratio, 2); run(1 / 10, 10, true); assert.equal(s.ratio, 2); run(1 / 30, 20); assert.equal(s.ratio, 2);
  run(1 / 15, 60); assert.equal(s.ratio, 1.4); run(1 / 60, 240); assert.ok(s.ratio > 1.9);
});
test('đảo: bốn phía là biển sâu; kênh đủ sâu cho thuyền từ bến ruộng ra sông; thác đổ xuống sông', () => {
  const sea = W.water.sea.level; for (let a = 0; a < 6.28; a += 0.05) { const x = 36 + Math.cos(a) * 205, z = 12 + Math.sin(a) * 165; if (LAKE.isles.some(q => Math.hypot(q[0] - x, q[1] - z) < q[2] * 1.7)) continue; assert.ok(rawHeight(x, z) < sea - 1.5, `${x},${z} chưa phải biển`); }
  for (const [x, z] of ROUTE) { if (typeof x === 'number' && z < 0) assert.ok(groundHeight(x, z) < KENH.level - 0.8 && waterLevel(x, z) === KENH.level, `${x},${z}`); }
  const b = FALLS.brook; for (let i = 1; i < b.length; i++) { assert.ok(b[i][2] < b[i - 1][2]); for (let t = 0; t <= 1; t += 0.1) { const x = b[i - 1][0] + (b[i][0] - b[i - 1][0]) * t, z = b[i - 1][1] + (b[i][1] - b[i - 1][1]) * t; assert.ok(groundHeight(x, z) < brookAt(x, z)[1] + 0.02, `khe suối bị đất lấp tại ${x}: ${groundHeight(x, z)} ${brookAt(x, z)[1]}`); } } assert.ok(b.at(-1)[2] <= waterLevel(46, -45) + 0.05);
});
test('cáp treo ba chặng: cabin không chạm đất, đỗ ngang sàn, hai cabin luôn ngược nhau', () => {
  for (const l of LINES) { for (const side of [-1, 1]) for (let i = 0; i <= 200; i++) { const p = cablePoint(l, i / 200, side), floor = p.y - HANG; assert.ok(floor > groundHeight(p.x, p.z) + (i < 6 || i > 194 ? -0.1 : 0.5), `${l.id} chạm đất ở ${p.x.toFixed(1)},${p.z.toFixed(1)}: ${floor} ${groundHeight(p.x, p.z)}`); } assert.ok(Math.abs(cablePoint(l, 0, 1).y - HANG - l.a.y) < 0.02 && Math.abs(cablePoint(l, 1, 1).y - HANG - l.b.y) < 0.02); for (let t = 0; t < 100; t += 7) assert.ok(Math.abs(cableAt(l, t, 1)[0] + cableAt(l, t, -1)[0] - 1) < 0.01); }
});

test('đi bộ qua được mọi cầu theo cả hai chiều', async () => {
  const { BRIDGES } = await import('../src/world/props.js'), n = new WorldNav({ bounds: W.bounds, ground: groundHeight, water: barrier, under: underHill }), o = outdoorColliders(); n.setGroup('o', o.boxes, o.slabs);
  assert.equal(BRIDGES.filter(b => /kenh/.test(b.id)).length, 2);
  for (const b of BRIDGES) for (const dir of [1, -1]) for (const off of [-0.5, 0, 0.5]) {
    const X = b.axis === 'x', at = b.at + b.half * off, from = dir > 0 ? b.from - 2 : b.to + 2, end = dir > 0 ? b.to + 1.5 : b.from - 1.5; let x = X ? from : at, z = X ? at : from, y = n.floorAt(x, z, 1e3);
    for (let i = 0; i < 900; i++) [x, z, y] = n.move(x, z, y, X ? dir * 0.05 : 0, X ? 0 : dir * 0.05); assert.ok(((X ? x : z) - end) * dir >= 0, `${b.id} chiều ${dir} lệch ${off}: kẹt ở ${(X ? x : z).toFixed(1)}`);
  }
});
test('xe hơi đậu trên đất, không đậu dưới nước', async () => { const { CARS } = await import('../src/world/props.js'); for (const [x, z] of CARS) for (const dx of [-1.6, 0, 1.6]) for (const dz of [-0.8, 0.8]) assert.ok(groundHeight(x + dx, z + dz) > waterLevel(x + dx, z + dz) + 0.3, `${x}, ${z}`); });
test('nhãn nút khi đang đi xe hay thuyền không đọc tuyến cáp treo', async () => {
  const { readFileSync } = await import('node:fs'), s = readFileSync(new URL('../src/world/main.js', import.meta.url), 'utf8'); assert.match(s, /lift: ride\.on\.kind !== 'lift' \? ''/); assert.match(s, /try \{ step\(dt\); \} catch/);
});

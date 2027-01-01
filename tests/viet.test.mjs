import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { VIET, dressNew, flaps, fitted } from '../src/world/life/viet.js';
import { NAMED } from '../src/world/life/roles.js';
import { born } from '../src/world/life/cast.js';
import { GEAR } from '../src/world/life/light.js';
import { shaper } from '../src/world/life/forms.js';
test('đồ Việt gắn đúng người có thật, món mang theo đều có mẫu', () => {
  for (const id in VIET) { const f = NAMED.find(q => q.id === id); assert.ok(f, id); assert.equal(f.wear.legs, 'pants', id); assert.deepEqual(f.gear, VIET[id][1]); }
  for (const f of [...NAMED, ...Array.from({ length: 60 }, (_, k) => dressNew(born(k), k))]) for (const g of f.gear ?? []) assert.ok(GEAR[g], `${f.name} ${g}`);
  assert.ok(NAMED.filter(f => f.wear.dai).length >= 8); assert.ok(NAMED.filter(f => f.gear?.includes('nonla')).length >= 6);
});
test('người sinh thêm: máy nào cũng mặc giống nhau, trẻ em giữ đồ cũ', () => { for (let k = 0; k < 80; k++) { const a = dressNew(born(k), k); assert.deepEqual(a, dressNew(born(k), k)); if (a.years < 13) assert.ok(!a.wear.dai && !a.wear.legs); } });
test('người mặc áo dài không còn váy và có đủ thân áo, tay áo', () => { for (const f of NAMED.filter(f => f.wear.dai)) { const s = shaper(f), n = s.extra.map(x => x.name); assert.ok(n.includes('taodai') && n.includes('sleeve'), f.name); assert.ok(s.drop.test('skirt') || s.pants, f.name); assert.ok(s.pants, f.name); } });
test('thân áo dài: trọng số đủ 1, tà dài tới ống chân, vạt sơ mi nằm trong thân áo', () => {
  const g = new THREE.BufferGeometry(), P = [], I = [], W = []; for (let i = 0; i < 40; i++) { P.push(i % 2 ? .07 : -.07, i * .04, .03); I.push(i, 0, 0, 0); W.push(1, 0, 0, 0); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(I, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(W, 4));
  const f = flaps(g), w = f.attributes.skinWeight; assert.ok(f.attributes.position.array.every(Number.isFinite)); for (let i = 0; i < w.count; i++) assert.ok(Math.abs(w.getX(i) + w.getY(i) + w.getZ(i) + w.getW(i) - 1) < 1e-5);
  f.computeBoundingBox(); assert.ok(f.boundingBox.min.y < .3 && f.boundingBox.max.y > 1.3); assert.ok(f.index.count / 3 < 2500); const p = { x: .15, y: 1.09, z: .15 }; fitted(p); assert.ok(p.x < .112 && p.z < .134); const q = { x: .15, y: 1.25, z: .1 }; fitted(q); assert.equal(q.x, .15);
});

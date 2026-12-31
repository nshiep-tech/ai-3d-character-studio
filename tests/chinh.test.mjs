import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, statSync } from 'node:fs';
import { validWear } from '../src/character/Wardrobe.js'; import { CAST, faceOf } from '../src/ui/Together.js'; import { nameOf } from '../src/character/Costume.js';
const read = f => { const b = readFileSync(new URL('../public/models/' + f, import.meta.url)); return JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12))); };
test('nữ chính: diễn được mọi động tác của Linh, đủ xương, dưới 7 MB', () => {
  const A = read('anime.glb'), N = read('nu-chinh.glb'), clips = new Set(N.animations.map(a => a.name)), bones = new Set(N.nodes.map(n => n.name)); for (const a of A.animations) assert.ok(clips.has(a.name), a.name);
  for (const n of A.nodes.map(n => n.name).filter(n => n?.startsWith('Bip01'))) assert.ok(bones.has(n), n); assert.ok(statSync(new URL('../public/models/nu-chinh.glb', import.meta.url)).size < 7e6);
});
test('nữ chính: có trong danh sách chọn; nơi chưa biết mã này thì hiện Linh', () => { assert.deepEqual(CAST[0], ['Nữ chính', { who: 'chinh' }]); assert.equal(faceOf('Nữ chính'), 'chinh'); assert.equal(nameOf('chinh'), 'Nữ chính'); assert.notEqual(validWear({ who: 'chinh' }).who, 'chinh'); });

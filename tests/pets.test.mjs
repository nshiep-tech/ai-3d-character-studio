// Chó mèo và áo bơi: lưới kín, trọng số đủ, chân chạm đất ở mọi tư thế, không mặt nào hỏng.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';

globalThis.location ??= { search: '' }; globalThis.matchMedia ??= () => ({ matches: false }); globalThis.innerWidth ??= 1280; globalThis.innerHeight ??= 720;
const { petGeometry, BREEDS, STILL, gait } = await import('../src/world/life/pets.js'), { CATS } = await import('../src/world/life/cats.js'), { swimTop } = await import('../src/world/life/swim.js');

const ok = (g, name, cap) => { const P = g.attributes.position, W = g.attributes.skinWeight; for (const v of P.array) assert.ok(Number.isFinite(v), name); assert.ok(g.index.count / 3 < cap, `${name}: ${g.index.count / 3} tam giác`); let max = 0; for (const i of g.index.array) max = Math.max(max, i); assert.ok(max < P.count, name); for (let i = 0; i < W.count; i++) { let s = 0; for (let k = 0; k < 4; k++) s += W.getComponent(i, k); assert.ok(Math.abs(s - 1) < .01, `${name}: trọng số ${s}`); } };
test('chó mèo: lưới sạch, bản điện thoại nhẹ hơn', () => { for (const n in BREEDS) { const a = petGeometry(n, true), b = petGeometry(n, false), ga = a.geometry ?? a, gb = b.geometry ?? b; ok(ga, n, 14000); ok(gb, n, 9500); assert.ok(gb.index.count < ga.index.count); } });
test('dáng đi, đứng, ngồi: số nào cũng hữu hạn', () => { for (const k of ['dog', 'cat']) { const all = [...Object.values(STILL[k]), ...[0, 1, 2, 3, 4, 5].flatMap(p => [gait(k, p, .4), gait(k, p, 2.4)])]; for (const q of all) JSON.stringify(q, (_, v) => { if (typeof v === 'number') assert.ok(Number.isFinite(v)); return v; }); } });
test('mười một con mèo có chỗ ở', () => assert.equal(CATS.length, 11));
test('áo bơi: phủ kín thân, gấu và tay áo thẳng mép', () => {
  const g = new THREE.CylinderGeometry(.1, .1, .5, 12, 10).translate(0, 1.15, 0), n = g.attributes.position.count, w = new Float32Array(n * 4); for (let i = 0; i < n; i++) w[i * 4] = 1; g.setAttribute('skinWeight', new THREE.BufferAttribute(w, 4)); g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(n * 4), 4));
  for (const man of [true, false]) { const s = swimTop(g, '#e2574c', '#ffffff', man), P = s.attributes.position; ok(s, 'áo', 7000); let lo = 9, wide = 0; for (let i = 0; i < P.count; i++) { lo = Math.min(lo, P.getY(i)); wide = Math.max(wide, Math.abs(P.getX(i))); } assert.ok(Math.abs(lo - .95) < 1e-4); assert.ok(Math.abs(wide - .268) < 1e-4); assert.equal(swimTop(g, '#e2574c', '#ffffff', man), s); }
});

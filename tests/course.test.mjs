import test from 'node:test';
import assert from 'node:assert/strict';
import { Course } from '../src/world/course.js';
const go = { n: 1, ang: 0, looking: false };
test('xoay máy quay lúc đang đi: hướng đi giữ nguyên, kể cả sau khi buông ngón xoay', () => {
  const c = new Course(); assert.equal(c.yaw(1, go), 1); for (let y = 1; y < 3; y += 0.1) assert.equal(c.yaw(y, { ...go, looking: true }), 1); for (let i = 0; i < 20; i++) assert.equal(c.yaw(3, go), 1); assert.equal(c.yaw(3, { ...go, ang: 0.1 }), 1, 'ngón tay rung nhẹ không làm rẽ');
});
test('bẻ cần sang hướng khác hoặc thả ra đẩy lại thì đi theo góc nhìn mới', () => {
  const c = new Course(); c.yaw(0, go); c.yaw(2, { ...go, looking: true }); assert.equal(c.yaw(2, go), 0); assert.equal(c.yaw(2, { ...go, ang: 0.8 }), 2);
  const d = new Course(); d.yaw(0, go); d.yaw(2, { ...go, looking: true }); d.yaw(2, { ...go, n: 0 }); assert.equal(d.yaw(2, go), 2);
});
test('góc nhìn thứ nhất vẫn đi theo mắt; xe chạy thẳng lại thì hết giữ', () => {
  const c = new Course(); c.yaw(0, go); assert.equal(c.yaw(1, { ...go, looking: true, eye: true }), 1);
  const d = new Course(); d.yaw(0, go); d.yaw(1, { ...go, looking: true }); assert.equal(d.yaw(0.5, { ...go, heading: 0.1 }), 0); assert.equal(d.yaw(0.12, { ...go, heading: 0.1 }), 0.12);
});

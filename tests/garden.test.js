import test from 'node:test';
import assert from 'node:assert/strict';
import { flightSpace, choosePerch, flightPath, peachSpots } from '../public/garden.js';

const phone = {
  width: 360, garden: {top: 13},
  wheel: {left: 22, right: 338, top: 186, bottom: 503},
  pin: {left: 163, right: 197, top: 166, bottom: 212},
  spin: {left: 72, right: 288, top: 525, bottom: 579},
  goat: {left: 38, right: 322, top: 595, bottom: 785}
};
const compact = {
  width: 320, garden: {top: 5},
  wheel: {left: 52, right: 268, top: 155, bottom: 371},
  pin: {left: 148, right: 172, top: 142, bottom: 173},
  spin: {left: 64, right: 256, top: 387, bottom: 435},
  goat: {left: 72, right: 248, top: 445, bottom: 562}
};

function outside({x, y, size}, box) {
  const r = size / 2;
  return x + r <= box.left || x - r >= box.right || y + r <= box.top || y - r >= box.bottom;
}

function checkFlight(layout, a, b) {
  const points = flightPath(flightSpace(layout), a, b);
  assert.deepEqual(points[0], a);
  assert.deepEqual(points.at(-1), b);
  // Trình duyệt nội suy đồng thời tọa độ và kích thước giữa hai khung hình.
  for (let i = 1; i < points.length; i++) {
    const start = points[i-1], end = points[i];
    for (const t of [0, .25, .5, .75, 1]) {
      const mix = key => start[key] * (1-t) + end[key] * t;
      const p = {x: mix('x'), y: mix('y'), size: mix('size')};
      for (const box of [layout.wheel, layout.pin, layout.goat]) {
        assert.ok(outside(p, box), JSON.stringify({p, box}));
      }
    }
  }
}

test('Bay qua hai bên vòng quay, đổi hướng giữa đường và đậu gần nút quay', () => {
  const top = {x: 76, y: 51, size: 65};
  const bottom = {x: 325, y: 550, size: 65};
  const left = {x: 9, y: 400, size: 16};
  const right = {x: 351, y: 224, size: 16};
  for (const a of [top, bottom, left, right]) {
    for (const b of [top, bottom, left, right]) checkFlight(phone, a, b);
  }
});

test('Khi chạm cạnh dê, cả hai đường bay mới đều tránh dê và vòng quay', t => {
  t.mock.method(Math, 'random', () => .4);
  const top = {x: 270, y: 48, size: 65};
  const lower = {x: 35, y: 551, size: 65};
  const path = flightPath(flightSpace(phone), top, lower);
  const nearGoat = path.find(p => p.y > phone.goat.top);
  assert.ok(nearGoat);
  checkFlight(phone, top, lower);
  checkFlight(phone, nearGoat, top);
  checkFlight(phone, nearGoat, lower);
});

test('Hai chim luôn có chỗ đậu mới riêng, đủ lớn để chạm, không che nút quay', () => {
  for (const layout of [phone, compact]) {
    const space = flightSpace(layout);
    const birds = [{x: 70, y: 45, size: space.size}, {x: 252, y: 45, size: space.size}];
    for (let i = 0; i < 120; i++) {
      const index = i % 2;
      const from = birds[index], other = birds[1-index];
      const target = choosePerch(space, from, other);
      if (target.y >= space.ceiling) {
        assert.ok(peachSpots(space).some(p => p.x === target.x && p.y === target.y && p.size === target.size));
      }
      assert.notDeepEqual(target, from);
      assert.ok(target.size >= 44);
      assert.ok(outside(target, layout.spin));
      assert.ok(Math.max(Math.abs(target.x-other.x), Math.abs(target.y-other.y)) >= (target.size+other.size)/2);
      checkFlight(layout, from, target);
      birds[index] = target;
    }
  }
});

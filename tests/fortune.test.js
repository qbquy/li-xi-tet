import test from 'node:test';
import assert from 'node:assert/strict';
import { fortunes } from '../server/fortunes.js';
import { createApp } from '../server/app.js';
import { motionReader, SHAKE_THRESHOLD } from '../public/fortune.js';

test('Đọc đủ 100 quẻ theo số, mỗi quẻ có tên, cung, cấp và bốn câu thơ', () => {
  assert.equal(fortunes.length, 100);
  for (const [index, fortune] of fortunes.entries()) {
    assert.equal(fortune.number, index + 1);
    assert.ok(fortune.title && fortune.sign);
    assert.deepEqual(fortune.lines.length, 4);
    assert.ok(fortune.lines.every(line => line.length && !line.includes('<')));
  }
  assert.deepEqual(fortunes[49], {
    number: 50, title: 'Đào Chu quy ngũ hồ', rank: 'Xăm trung', sign: 'Hợi',
    lines: ['Ngũ hồ tứ hải nhậm quân hành', 'Cao quải phàm bồng tự tại xanh',
      'Nhược đắc thuận phong tùy tức chí', 'Mãn thuyền bảo bối hỉ tằng tằng']
  });
  for (const [rank, count] of [['Xăm thượng', 22], ['Xăm trung', 60], ['Xăm hạ', 18]]) {
    assert.equal(fortunes.filter(f => f.rank === rank).length, count);
  }
});

test('POST /api/fortune trả một quẻ trong bảng và không phục vụ HTML nguồn', async t => {
  const app = createApp();
  await new Promise(resolve => app.listen(0, '127.0.0.1', resolve));
  t.after(() => app.close());
  const base = 'http://127.0.0.1:' + app.address().port;
  const response = await fetch(base + '/api/fortune', {method: 'POST', body: '{"number":101}'});
  assert.equal(response.status, 200);
  const fortune = await response.json();
  assert.deepEqual(fortune, fortunes[fortune.number - 1]);
  assert.equal((await fetch(base + '/api/fortune')).status, 404);
  assert.equal((await fetch(base + '/docs/100-que-xam.html')).status, 404);
  assert.equal((await fetch(base + '/lo-xoc-que.jpeg')).headers.get('content-type'), 'image/jpeg');
});

test('Phân biệt thiếu dữ liệu, đứng yên và lắc theo cả hai dạng gia tốc', () => {
  const read = motionReader();
  assert.equal(read({}), null);
  assert.equal(read({acceleration: {x: null, y: null, z: null}}), null);
  const sample = x => ({accelerationIncludingGravity: {x, y: 0, z: 9.81}});
  assert.equal(read(sample(0)), 0);
  assert.ok(read(sample(.12)) < 1);
  assert.ok(read(sample(-12)) < SHAKE_THRESHOLD);
  assert.ok(read(sample(6)) >= SHAKE_THRESHOLD);
  assert.equal(read({acceleration: {x: 0, y: -11, z: 0}}), 11);
  assert.equal(motionReader()(sample(0)), 0);
});

test('Ngưỡng mới bỏ qua lắc nhẹ, nhận lắc mạnh theo mọi hướng', () => {
  assert.equal(SHAKE_THRESHOLD, 15.75);
  const read = motionReader();
  assert.ok(read({acceleration: {x: 15.7, y: 0, z: 0}}) < SHAKE_THRESHOLD);
  assert.ok(read({acceleration: {x: 0, y: -15.75, z: 0}}) >= SHAKE_THRESHOLD);
  assert.ok(read({acceleration: {x: 12, y: 0, z: 12}}) >= SHAKE_THRESHOLD);
});

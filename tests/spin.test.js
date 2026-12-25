import test from 'node:test';
import assert from 'node:assert/strict';
import { prizes, drawIndex } from '../server/prizes.js';
import { createApp } from '../server/app.js';
import { nextAngle, spinTiming } from '../public/wheel.js';

test('Thứ tự từ 12 giờ theo chiều kim đồng hồ', () => {
  assert.deepEqual(prizes.map(p => p.label), [
    '500k', 'Chúc bạn may mắn năm sau', '2k', '50k', '5k',
    '200k', '10k', '1k', '100k', '20k'
  ]);
});

test('Duyệt đủ 1.000 vé, mỗi ô nhận đúng tỉ lệ cấu hình theo bước 0,1%', () => {
  const hits = Array(prizes.length).fill(0);
  for (let n = 0; n < 1000; n++) {
    const index = drawIndex(n);
    assert.ok(index >= 0 && index < prizes.length);
    hits[index]++;
  }
  assert.deepEqual(hits.map(count => count / 10), prizes.map(p => p.rate));
});

test('Từ chối vé không nguyên hoặc ngoài khoảng 0–999', () => {
  for (const n of [-1, 0.5, 1000, NaN, '0']) assert.throws(() => drawIndex(n), RangeError);
});

test('Kim trỏ đúng tâm ô sau mọi cặp lượt liên tiếp', () => {
  for (let angle = 0; angle < 360; angle += 36) {
    for (let i = 0; i < 10; i++) {
      const target = nextAngle(angle, i, 10);
      assert.ok(target >= angle + 1800);
      assert.equal((target + i*36) % 360, 0);
    }
  }
});

test('Quay 6 giây, giữ tốc độ đầu và phát tiếng kim đúng lúc chuyển ô', () => {
  const bezier = (t, a, b) => t * (3*a + t * (3*b - 6*a + t * (1 + 3*a - 3*b)));
  for (let index = 0; index < 10; index++) {
    const degrees = nextAngle(0, index, 10);
    const {duration, easing, ticks} = spinTiming(degrees, 10);
    assert.equal(duration, 6000);
    const [x1, y1, x2, y2] = easing.slice(13, -1).split(',').map(Number);
    assert.ok(Math.abs(y1 / (x1 * duration) - .68 / (.14 * 3800)) < 1e-9);
    assert.equal(ticks.length, degrees / 36);
    assert.ok(ticks[0] > 0 && ticks.at(-1) < duration / 1000);
    assert.ok(ticks.every((time, i) => i === 0 || time > ticks[i-1]));
    assert.ok(ticks.at(-1) - ticks.at(-2) > .85);
    // Đọc ngược từ giờ phát âm thanh sang góc quay theo đường cong CSS.
    for (const [i, seconds] of ticks.entries()) {
      const elapsed = seconds * 1000 / duration;
      let low = 0, high = 1;
      for (let j = 0; j < 24; j++) {
        const t = (low + high) / 2;
        if (bezier(t, x1, x2) < elapsed) low = t;
        else high = t;
      }
      const angle = degrees * bezier((low + high) / 2, y1, y2);
      assert.ok(Math.abs(angle - (i * 36 + 18)) < .01);
    }
  }
});

test('API công bố tỉ lệ, tự chọn giải và chỉ phục vụ tệp giao diện', async t => {
  const app = createApp();
  await new Promise(resolve => app.listen(0, '127.0.0.1', resolve));
  t.after(() => app.close());
  const base = 'http://127.0.0.1:' + app.address().port;
  const table = await fetch(base + '/api/prizes');
  assert.deepEqual(await table.json(), prizes);
  const spin = await fetch(base + '/api/spin', {method: 'POST', body: '{"index":0}'});
  const {index} = await spin.json();
  assert.ok(prizes[index].rate > 0);
  assert.equal((await fetch(base + '/server/prizes.js')).status, 404);
  assert.equal((await fetch(base + '/api/spin')).status, 404);
  const goat = await fetch(base + '/dinh-mui.png');
  assert.equal(goat.status, 200);
  assert.equal(goat.headers.get('content-type'), 'image/png');
  assert.equal(Buffer.from(await goat.arrayBuffer()).toString('ascii', 1, 4), 'PNG');
  assert.equal((await fetch(base + '/docs/background_dinh_mui.jpg')).status, 404);
  for (const [name, type] of [['kim.wav', 'audio/wav'], ['the-tre.mp3', 'audio/mpeg']]) {
    const sound = await fetch(base + '/' + name);
    assert.equal(sound.status, 200);
    assert.equal(sound.headers.get('content-type'), type);
    assert.ok((await sound.arrayBuffer()).byteLength > 1000);
  }
});

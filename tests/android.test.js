import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { prepareAssets } from '../android/prepare.js';
import { drawIndex, prizes } from '../server/prizes.js';
import { fortunes } from '../server/fortunes.js';
import { listenForMotion, motionReader } from '../public/fortune.js';

test('APK dùng đúng 1.000 vé, 100 quẻ và các tệp giao diện của bản web', t => {
  const dir = mkdtempSync(join(tmpdir(), 'li-xi-assets-'));
  t.after(() => rmSync(dir, {recursive: true, force: true}));
  prepareAssets(dir);
  const read = name => readFileSync(join(dir, name));
  assert.deepEqual(JSON.parse(read('prizes.json')), prizes);
  assert.deepEqual(JSON.parse(read('fortunes.json')), fortunes);
  const tickets = read('tickets.bin');
  assert.equal(tickets.length, 1000);
  tickets.forEach((index, n) => assert.equal(index, drawIndex(n)));
  const web = new URL('../public/', import.meta.url);
  const files = readdirSync(web).filter(name => /\.(js|css|html|png|jpeg|wav|mp3)$/.test(name));
  for (const file of files) {
    assert.deepEqual(read('web/' + file), readFileSync(new URL(file, web)));
  }
  assert.deepEqual(readdirSync(dir).sort(), ['fortunes.json', 'prizes.json', 'tickets.bin', 'web']);
});

test('Chỉ nhận cảm biến của lượt Android hiện tại và dừng khi hủy', () => {
  const target = new EventTarget();
  const ids = [], samples = [];
  target.TetMotion = {watch: id => ids.push(id)};
  const read = motionReader();
  const send = id => target.dispatchEvent(new CustomEvent('tet-motion', {
    detail: {id, acceleration: {x: 14, y: 0, z: 0}}
  }));
  const first = new AbortController();
  listenForMotion(target, first.signal, e => samples.push(read(e)));
  first.abort();
  const second = new AbortController();
  listenForMotion(target, second.signal, e => samples.push(read(e)));
  assert.notEqual(ids[0], ids[2]);
  send(ids[0]);
  target.dispatchEvent(new Event('devicemotion'));
  assert.deepEqual(samples, []);
  send(ids[2]);
  second.abort();
  send(ids[2]);
  assert.deepEqual(samples, [14]);
  assert.equal(ids[1], 0);
  assert.equal(ids[3], 0);
});

test('Trình duyệt vẫn dùng devicemotion và ngừng lắng nghe sau lượt', () => {
  const target = new EventTarget();
  const round = new AbortController();
  let hits = 0;
  listenForMotion(target, round.signal, () => hits++);
  target.dispatchEvent(new Event('devicemotion'));
  round.abort();
  target.dispatchEvent(new Event('devicemotion'));
  assert.equal(hits, 1);
});

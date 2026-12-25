import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { drawIndex, prizes } from '../server/prizes.js';
import { fortunes } from '../server/fortunes.js';

// Chỉ đưa giao diện và dữ liệu đã trích xuất vào APK. Không đóng gói trang HTML nguồn.
const files = [
  'index.html', 'app.js', 'fortune.js', 'garden.js', 'wheel.js', 'style.css',
  'dinh-mui.png', 'lo-xoc-que.jpeg', 'effects.js', 'kim.wav', 'the-tre.mp3'
];

export function prepareAssets(output) {
  const web = join(output, 'web');
  mkdirSync(web, {recursive: true});
  for (const name of files) {
    copyFileSync(new URL('../public/' + name, import.meta.url), join(web, name));
  }
  // Mỗi byte là chỉ số ô ứng với một vé. Không viết lại công thức xác suất bên Android.
  const tickets = Buffer.from(Array.from({length: 1000}, (_, n) => drawIndex(n)));
  writeFileSync(join(output, 'tickets.bin'), tickets);
  writeFileSync(join(output, 'prizes.json'), JSON.stringify(prizes));
  writeFileSync(join(output, 'fortunes.json'), JSON.stringify(fortunes));
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  if (!process.argv[2]) throw new Error('Cần thư mục xuất dữ liệu APK.');
  prepareAssets(process.argv[2]);
}

import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { prizes, drawIndex } from './prizes.js';
import { drawFortune } from './fortunes.js';

const pages = new Map([
  ['/', ['index.html', 'text/html']],
  ['/index.html', ['index.html', 'text/html']],
  ['/style.css', ['style.css', 'text/css']],
  ['/effects.js', ['effects.js', 'text/javascript']],
  ['/kim.wav', ['kim.wav', 'audio/wav']],
  ['/the-tre.mp3', ['the-tre.mp3', 'audio/mpeg']],
  ['/dinh-mui.png', ['dinh-mui.png', 'image/png']],
  ['/lo-xoc-que.jpeg', ['lo-xoc-que.jpeg', 'image/jpeg']],
  ['/fortune.js', ['fortune.js', 'text/javascript']],
  ['/app.js', ['app.js', 'text/javascript']],
  ['/garden.js', ['garden.js', 'text/javascript']],
  ['/wheel.js', ['wheel.js', 'text/javascript']]
]);

export function createApp() {
  return createServer(async (request, response) => {
    const path = request.url.split('?')[0];
    const send = (status, type, body) => {
      response.writeHead(status, {
        'Content-Type': type.startsWith('image/') || type.startsWith('audio/') ? type : type + '; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff'
      });
      response.end(body);
    };
    if (request.method === 'GET' && path === '/api/prizes') {
      return send(200, 'application/json', JSON.stringify(prizes));
    }
    if (request.method === 'POST' && path === '/api/spin') {
      return send(200, 'application/json', JSON.stringify({ index: drawIndex() }));
    }
    if (request.method === 'POST' && path === '/api/fortune') {
      return send(200, 'application/json', JSON.stringify(drawFortune()));
    }
    if (request.method === 'GET' && pages.has(path)) {
      const [file, type] = pages.get(path);
      try {
        const content = await readFile(new URL('../public/' + file, import.meta.url));
        return send(200, type, content);
      } catch {
        return send(500, 'text/plain', 'Không đọc được tệp giao diện.');
      }
    }
    send(404, 'text/plain', 'Không tìm thấy.');
  });
}

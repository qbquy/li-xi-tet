import { randomInt } from 'node:crypto';
import { readFileSync } from 'node:fs';

// Chỉ đọc nội dung bảng xăm trong bản HTML đã lưu, không chạy mã của trang nguồn.
function readFortunes() {
  const html = readFileSync(new URL('../docs/100-que-xam.html', import.meta.url), 'utf8');
  const rows = html.matchAll(/<tr id="xam-(\d+)"[^>]*>([\s\S]*?)<\/tr>/g);
  const fortunes = Array.from(rows, ([, id, row], index) => {
    const number = Number(id);
    const title = row.match(/<strong>([^<]+)<\/strong>/)?.[1].trim();
    const sign = row.match(/cung\s*<!-- -->\s*([^<]+)/)?.[1].trim();
    const rank = row.match(/<td>(Xăm [^<]+)<\/td>/)?.[1].trim();
    const lines = Array.from(row.matchAll(/<span class="block">([^<]+)<\/span>/g), m => m[1].trim());
    if (number !== index + 1 || !title || !sign || !rank || lines.length !== 4 || lines.some(line => !line)) {
      throw new Error('Thiếu dữ liệu hoặc sai thứ tự ở quẻ ' + id);
    }
    return {number, title, sign, rank, lines};
  });
  if (fortunes.length !== 100) throw new Error('Bảng xăm phải có đủ 100 quẻ.');
  return fortunes;
}

export const fortunes = readFortunes();

export function drawFortune() {
  return fortunes[randomInt(fortunes.length)];
}

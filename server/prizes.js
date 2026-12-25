import { randomInt } from 'node:crypto';

// ===== CHỈNH TỈ LỆ LÌ XÌ TẠI ĐÂY =====
// Chỉ sửa số sau "rate", giữ nguyên nhãn và thứ tự từ 12 giờ theo chiều kim đồng hồ.
// Đơn vị là %. Viết 0.1 cho 0,1%, dùng tối đa 1 chữ số thập phân. Tổng phải là 100%.
export const prizes = [
  { label: '500k', rate: 0.1 },
  { label: 'Chúc bạn may mắn năm sau', rate: 10 },
  { label: '2k', rate: 10 },
  { label: '50k', rate: 15 },
  { label: '5k', rate: 10 },
  { label: '200k', rate: 4.9 },
  { label: '10k', rate: 10 },
  { label: '1k', rate: 10 },
  { label: '100k', rate: 15 },
  { label: '20k', rate: 15 }
];
// ===== HẾT BẢNG TỈ LỆ =====

// Đổi từng tỉ lệ sang số vé nguyên trước khi cộng. Một vé tương ứng 0,1%.
const ticketsPerPercent = 10;
const ticketCount = 100 * ticketsPerPercent;
const weights = prizes.map(({ label, rate }) => {
  const tickets = rate * ticketsPerPercent;
  if (!Number.isFinite(rate) || rate < 0 || !Number.isInteger(tickets)) {
    throw new Error(`Tỉ lệ của "${label}" phải là số không âm với tối đa 1 chữ số thập phân.`);
  }
  return tickets;
});
if (weights.reduce((sum, count) => sum + count, 0) !== ticketCount) {
  throw new Error('Tổng tỉ lệ của các ô phải bằng 100%.');
}

export function drawIndex(ticket = randomInt(ticketCount)) {
  if (!Number.isInteger(ticket) || ticket < 0 || ticket >= ticketCount) {
    throw new RangeError(`Vé phải là số nguyên từ 0 đến ${ticketCount - 1}.`);
  }
  let end = 0;
  return weights.findIndex(count => {
    end += count;
    return ticket < end;
  });
}

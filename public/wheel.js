// Vị trí ban đầu của ô đầu tiên ở ngay dưới kim, các ô cách nhau 36 độ.
export function nextAngle(current, index, count) {
  const target = 360 - index * 360 / count;
  const extra = (target - current % 360 + 360) % 360;
  return current + 5 * 360 + extra;
}

// Vòng quay và tiếng kim dùng chung thời lượng. Giữ hai mốc đầu của đường cong
// 3.800 ms để giữ tốc độ xuất phát và dồn phần thời gian thêm vào cuối lượt.
export function spinTiming(degrees, count) {
  const duration = 6000;
  const x1 = .14 * 3800 / duration;
  const x2 = .12 * 3800 / duration;
  const y1 = .68;
  const easing = `cubic-bezier(${x1},${y1},${x2},1)`;
  const curve = (t, a, b) => 3 * (1-t)**2 * t * a + 3 * (1-t) * t**2 * b + t**3;
  const steps = Math.round(degrees * count / 360);
  const ticks = [];
  // Tâm ô bắt đầu dưới kim. Tìm thời điểm từng ranh giới ô đi qua kim.
  for (let i = 0; i < steps; i++) {
    const position = (i + .5) / steps;
    let low = 0, high = 1;
    for (let j = 0; j < 18; j++) {
      const t = (low + high) / 2;
      if (curve(t, y1, 1) < position) low = t;
      else high = t;
    }
    ticks.push(curve((low + high) / 2, x1, x2) * duration / 1000);
  }
  return {duration, easing, ticks};
}

export function drawWheel(svg, prizes) {
  const step = 360 / prizes.length;
  const half = step * Math.PI / 360;
  const x = Math.sin(half) * 176;
  const y = -Math.cos(half) * 176;
  // Mọi hình dùng cùng tâm (0,0). Xoay từng nhóm để nhãn đi theo ô.
  const sectors = prizes.map(({label}, i) => {
    const light = i % 2 === 1;
    const color = light ? '#a51f22' : '#fff2c3';
    // Mỗi dòng của lời chúc gồm hai từ, lấy nguyên văn từ máy chủ.
    const lines = label.match(/\S+(?: \S+)?/g);
    const text = lines.map((line, n) =>
      `<tspan x="0" y="${lines.length === 1 ? -111 : -134 + n*17}">${line}</tspan>`
    ).join('');
    return `<g transform="rotate(${i*step})">
      <path fill="url(#${light ? 'cream' : 'red'})" stroke="#e6a840" stroke-width="1.1"
        d="M0 0 L${-x} ${y} A176 176 0 0 1 ${x} ${y} Z"/>
      <g fill="${color}">
        <text text-anchor="middle" font-family="${lines.length > 1 ? 'Arial, sans-serif' : 'var(--display)'}"
          font-weight="bold" font-size="${lines.length > 1 ? 14.5 : 27}">${text}</text>
        <path d="M0 -81 Q1 -73 6 -72 Q1 -71 0 -63 Q-1 -71 -6 -72 Q-1 -73 0 -81Z"/>
        <circle cy="-157" r="2.6"/><circle cx="-9" cy="-156" r="1.4"/>
        <circle cx="9" cy="-156" r="1.4"/>
      </g></g>`;
  });
  const lights = Array.from({length:40}, (_,i) =>
    `<circle transform="rotate(${9*i})" cy="-188" r="3.3" fill="#fff1a8"/>`);
  svg.innerHTML = `<defs>
    <radialGradient id="cream"><stop stop-color="#ffd686"/><stop offset=".8" stop-color="#fff2c5"/><stop offset="1" stop-color="#ffdfa0"/></radialGradient>
    <radialGradient id="red"><stop stop-color="#990f1e"/><stop offset=".75" stop-color="#dc3028"/><stop offset="1" stop-color="#b51c25"/></radialGradient>
    <linearGradient id="gold" x2="0" y2="1"><stop stop-color="#ffdf72"/><stop offset=".48" stop-color="#ffec9e"/><stop offset="1" stop-color="#d58121"/></linearGradient>
    </defs>
    <circle r="199" fill="url(#gold)" stroke="#aa431d" stroke-width="2"/>
    <circle r="192" fill="#9b1820" stroke="#c56125" stroke-width="3"/>
    ${lights.join('')}
    <circle r="181" fill="url(#gold)"/>
    ${sectors.join('')}
    <circle r="49" fill="#951420" stroke="url(#gold)" stroke-width="5"/>
    <circle r="41" fill="#c41d21" stroke="#ffe597"/>
    ${Array.from({length:5},(_,i)=>`<ellipse transform="rotate(${72*i})" cy="-17" rx="13" ry="17" fill="url(#gold)" stroke="#ffeda4"/>`).join('')}
    <circle r="10" fill="#d4361d"/><circle r="5" fill="#ffde72"/>`;
}

import { effects } from './effects.js';

// Thân ống dùng hoa văn sơn son từ ảnh mẫu. Mỗi thẻ tre có độ nghiêng và nhịp riêng.
export function drawJar(svg) {
  const sticks = [];
  for (let row = 0; row < 3; row++) {
    const count = 9 - row;
    for (let i = 0; i < count; i++) {
      const spread = 2 * i / (count - 1) - 1;
      const tilt = spread * (20 - 4 * row) + Math.sin(i * 5 + row);
      const top = 20 + row * 15 + Math.abs(spread) * 16 + 6 * Math.sin(i * 2 + row);
      sticks.push(`<g transform="translate(${180 + spread * 43} 0) rotate(${tilt} 0 163)">
        <g class="stick" style="animation-delay:-${(i * 39 + row * 64) % 210}ms">
          <use href="#bamboo" y="${top}"/>
        </g></g>`);
    }
  }
  svg.innerHTML = `<defs>
    <linearGradient id="wood">
      <stop stop-color="#bc641d"/><stop offset=".18" stop-color="#fad185"/>
      <stop offset=".7" stop-color="#f4b64e"/><stop offset="1" stop-color="#af5910"/>
    </linearGradient>
    <linearGradient id="paint">
      <stop stop-color="#951114"/><stop offset=".25" stop-color="#f43224"/>
      <stop offset=".65" stop-color="#c40d0c"/><stop offset="1" stop-color="#770d10"/>
    </linearGradient>
    <radialGradient id="aura">
      <stop stop-color="#fffad3"/><stop offset=".85" stop-color="#ffd575"/>
      <stop offset="1" stop-color="#ffdf82" stop-opacity=".3"/>
    </radialGradient>
    <g id="bamboo">
      <rect x="-8.5" width="17" height="157" rx="3" fill="url(#wood)" stroke="#9e4516"/>
      <path d="M-8.5 35V4Q-8.5 0-5 0H5Q8.5 0 8.5 4V35Z" fill="url(#paint)" stroke="#870a0d"/>
      <path d="M-7 5Q-7 2-4 2H6M-8 33H8" stroke="#ffb669" fill="none"/>
    </g>
    <clipPath id="jar-front">
      <path d="M101 119C101 140 259 140 259 119L257 313C257 339 103 339 103 313Z"/>
    </clipPath>
    <path id="cloud" d="M2 24H67C82 24 77 8 67 11C61 -5 40 -1 38 12C32 6 21 10 22 17H10M42 18H64Q72 18 68 14" fill="none" stroke="#cc7423" stroke-width="2.3" stroke-linecap="round"/>
    <path id="glint" d="M0 -12Q1 -1 8 0Q1 1 0 12Q-1 1 -8 0Q-1 -1 0 -12" fill="#de8320"/>
  </defs>
  <g transform="translate(180 178)">
    <circle r="147" fill="url(#aura)" stroke="#ecaf4d" stroke-width="1.5"/>
    <circle r="140" fill="none" stroke="#fff6cc" stroke-width="3"/>
    <circle r="133" fill="none" stroke="#eab657" stroke-dasharray="2 8" stroke-width="3"/>
  </g>
  <g opacity=".8">
    <use href="#cloud" transform="translate(3 140)"/>
    <use href="#cloud" transform="translate(357 214) scale(-1.12 1.12)"/>
    <use href="#glint" x="58" y="102"/><use href="#glint" x="312" y="140"/>
    <use href="#glint" x="86" y="222"/><use href="#glint" x="281" y="268"/>
  </g>
  <ellipse cx="180" cy="329" rx="100" ry="10" fill="#91330c" opacity=".16"/>
  <g id="vessel">
    <ellipse cx="180" cy="119" rx="79" ry="20" stroke="#eb9c21" stroke-width="3" fill="#751d0b"/>
    ${sticks.join('')}
    <g id="drawn-stick" visibility="hidden">
      <use href="#bamboo"/>
      <text y="23" text-anchor="middle" font-size="10" font-weight="bold" fill="#fff4b0"></text>
      <use href="#mai" transform="translate(0 55) scale(.5)"/>
    </g>
    <image href="/lo-xoc-que.jpeg" x="100" y="55" width="160" height="278" preserveAspectRatio="none" clip-path="url(#jar-front)"/>
    <path d="M101 119C101 140 259 140 259 119" fill="none" stroke="#ffcf55" stroke-width="3"/>
  </g>`;
}

const SHAKE_MS = 3000;
export const SHAKE_THRESHOLD = 9 * 1.75; // 15,75 m/s² trên Android và web.

let motionId = 0;

// Trang web nghe cảm biến trình duyệt. APK chỉ bật cảm biến Android trong lượt đã kích hoạt.
export function listenForMotion(target, signal, onSample) {
  if (!target.TetMotion) {
    target.addEventListener('devicemotion', onSample, {signal});
    return;
  }
  const id = ++motionId;
  target.addEventListener('tet-motion', ({detail}) => {
    if (detail?.id === id) onSample(detail);
  }, {signal});
  signal.addEventListener('abort', () => target.TetMotion.watch(0), {once: true});
  target.TetMotion.watch(id);
}

// Dùng gia tốc đã bỏ trọng lực nếu có. Nếu máy chỉ gửi gia tốc tổng,
// so với mẫu trước để tránh kích hoạt khi điện thoại nằm yên.
export function motionReader() {
  let previous;
  function vector(data) {
    if (!data) return null;
    const values = [data.x, data.y, data.z];
    return values.some(Number.isFinite) ? values.map(v => Number.isFinite(v) ? v : 0) : null;
  }
  return event => {
    const acceleration = vector(event.acceleration);
    const total = vector(event.accelerationIncludingGravity);
    if (!acceleration && !total) return null;
    let strength = acceleration ? Math.hypot(...acceleration) : 0;
    if (total) {
      const change = previous ? Math.hypot(...total.map((v, i) => v - previous[i])) : 0;
      strength = Math.max(strength, change, Math.hypot(...total) - 9.81);
      previous = total;
    }
    return strength;
  };
}

export function setupFortune(button, status, getJSON) {
  const jar = document.querySelector('#jar');
  drawJar(jar);
  const vessel = jar.querySelector('#vessel');
  const stick = jar.querySelector('#drawn-stick');
  const manual = document.querySelector('#manual');
  const result = document.querySelector('#fortune-result');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let current = null;

  function cancel() {
    if (!current) return;
    const round = current;
    current = null;
    round.controller.abort();
    clearTimeout(round.fallback);
    clearTimeout(round.timer);
    round.drop?.cancel();
    jar.classList.toggle('shaking', false);
    manual.hidden = true;
    stick.setAttribute('visibility', 'hidden');
    button.disabled = false;
    button.textContent = 'Xóc quẻ';
  }

  function showFortune(fortune) {
    result.querySelector('#number').textContent = fortune.number;
    result.querySelector('#story').textContent = fortune.title;
    result.querySelector('#rank').textContent = fortune.rank + ' · Cung ' + fortune.sign;
    result.querySelector('#verse').textContent = fortune.lines.join('\n');
    result.showModal();
  }

  async function release(round, response) {
    effects.stop();
    round.controller.abort();
    jar.classList.remove('shaking');
    try {
      const fortune = await response;
      if (current !== round) return;
      if (!fortune) throw new Error('Không nhận được quẻ');
      stick.querySelector('text').textContent = fortune.number;
      stick.setAttribute('visibility', 'visible');
      round.drop = stick.animate([
        {transform: 'translate(182px, 48px) rotate(2deg)'},
        {transform: 'translate(230px, 1px) rotate(-20deg)', offset: .3, easing: 'ease-in'},
        {transform: 'translate(299px, 45px) rotate(-9deg)', offset: .55},
        {transform: 'translate(321px, 178px) rotate(17deg)', offset: .83},
        {transform: 'translate(315px, 162px) rotate(14deg)', offset: .92},
        {transform: 'translate(317px, 179px) rotate(16deg)'}
      ], {duration: reduced.matches ? 0 : 880, fill: 'forwards'});
      await round.drop.finished;
      if (current === round) showFortune(fortune);
    } catch {
      if (current === round) status.textContent = 'Chưa nhận được quẻ. Hãy thử lại.';
    } finally {
      if (current === round) cancel();
    }
  }

  function start(round, strength) {
    if (current !== round || round.started) return;
    round.started = true;
    clearTimeout(round.fallback);
    manual.hidden = true;
    button.textContent = 'Đang xóc quẻ…';
    vessel.style.setProperty('--swing', Math.min(12, 6 + strength / 4) + 'deg');
    jar.classList.add('shaking');
    effects.play('jar');
    // Lấy quẻ trong lúc xóc. Chỉ cú lắc đầu tiên đặt hẹn giờ, không kéo dài lượt.
    const response = getJSON('/api/fortune', 'POST').catch(() => null);
    round.timer = setTimeout(() => release(round, response), SHAKE_MS);
  }

  async function arm() {
    if (current) return;
    const round = {controller: new AbortController(), started: false};
    current = round;
    const {signal} = round.controller;
    button.disabled = true;
    button.textContent = 'Vui lòng lắc điện thoại';
    status.textContent = '';
    manual.addEventListener('click', () => {
      if (!manual.hidden) start(round, 14);
    }, {signal});

    // Một số trình duyệt yêu cầu xin quyền ngay trong sự kiện nhấn nút.
    try {
      if (!window.TetMotion && typeof window.DeviceMotionEvent?.requestPermission === 'function') {
        const permission = await window.DeviceMotionEvent.requestPermission();
        if (signal.aborted) return;
        if (permission !== 'granted') {
          manual.hidden = false;
          return;
        }
      }
    } catch {
      if (!signal.aborted) manual.hidden = false;
      return;
    }
    // Đợi nhãn yêu cầu lắc được vẽ trước khi nhận chuyển động của lượt mới.
    await new Promise(requestAnimationFrame);
    if (signal.aborted) return;
    const read = motionReader();
    round.fallback = setTimeout(() => { manual.hidden = false; }, 1800);
    listenForMotion(window, signal, event => {
      const strength = read(event);
      if (strength === null) return;
      clearTimeout(round.fallback);
      manual.hidden = true;
      if (strength < SHAKE_THRESHOLD) return;
      if (!round.started) start(round, strength);
      else vessel.style.setProperty('--swing', Math.min(12, 6 + strength / 4) + 'deg');
    });
  }
  return {arm, cancel};
}

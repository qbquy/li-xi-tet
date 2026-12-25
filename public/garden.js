// Cành mai dùng hệ tọa độ 400 × 110.
const flowers = [
  [1,74,1.1],[22,95,.87],[33,86,.54],[74,91,1],[87,72,.7],[104,78,.45],
  [113,61,.6],[147,70,.65],[163,54,.85],[179,67,.54],[191,50,.38],
  [213,51,.57],[232,63,.93],[249,51,.42],[270,80,.65],[290,68,.82],
  [307,86,.61],[327,91,.85],[360,82,.43],[372,94,1.14],[389,70,.85],[397,89,.5]
];
const leaves = [
  [5,77,-20],[31,88,145],[89,79,80],[84,82,-26],[147,69,80],
  [167,56,-24],[234,61,212],[271,74,145],[302,79,42],[371,88,218],[392,74,235]
];

const branches = `<svg viewBox="0 0 400 110" aria-hidden="true">
  <defs>
    <g id="mai">
      ${Array.from({length:5}, (_,i) =>
        `<ellipse transform="rotate(${72*i})" cy="-7" rx="5.2" ry="7" fill="#ffc337" stroke="#f39119" stroke-width=".6"/>`).join('')}
      <circle r="4" fill="#df5317"/><circle r="2" fill="#ffea65"/>
    </g>
    <path id="leaf" d="M0 0Q7 -12 24 -8Q16 3 0 0" fill="#438276"/>
    <g id="branch" fill="#693023">
      <path d="M-5 94Q56 85 109 70Q151 59 194 49Q162 62 108 75Q57 91 -5 108Z"/>
      <path d="M12 97Q31 85 5 66Q28 77 22 95M35 91Q59 97 98 86Q67 101 32 94M82 80Q110 69 119 50Q113 69 98 78M119 70Q157 68 181 65Q154 73 119 73"/>
    </g>
    <linearGradient id="plumage" x2=".25" y2="1">
      <stop stop-color="#397183"/><stop offset=".45" stop-color="#14394c"/><stop offset="1" stop-color="#0c1e2e"/>
    </linearGradient>
    <linearGradient id="breast" x2=".5" y2="1">
      <stop stop-color="#b89b90"/><stop offset=".68" stop-color="#fff8ec"/><stop offset="1" stop-color="#ead1c3"/>
    </linearGradient>
  </defs>
  <use href="#branch"/><use href="#branch" transform="translate(400 1) scale(-1 1)"/>
  ${leaves.map(([x,y,a]) => `<use href="#leaf" transform="translate(${x} ${y}) rotate(${a})"/>`).join('')}
  ${flowers.map(([x,y,s]) => `<use href="#mai" transform="translate(${x} ${y}) scale(${s}) rotate(${x})"/>`).join('')}
</svg>`;

// Chim én theo docs/anh_chim.jpg. Hai cánh xoay quanh vai khi cất và hạ cánh.
const swallow = `<svg viewBox="0 -28 112 112" aria-hidden="true">
  <path class="feet" d="M55 56L58 70L64 69M66 55L68 68L74 67" fill="none" stroke="#482a20" stroke-width="2.5" stroke-linecap="round"/>
  <g class="wing far">
    <path d="M73 37Q50 28 18 57Q42 53 64 50Z" fill="url(#plumage)"/>
    <path d="M66 39Q48 36 28 52Q52 38 66 43" fill="#467889"/>
  </g>
  <path d="M48 41Q30 54 1 61Q17 61 34 55Q24 69 10 81Q32 71 53 53Z" fill="#0a2430"/>
  <path d="M32 51Q41 41 60 28C69 23 69 9 86 12Q100 13 98 30Q94 42 83 53C68 69 53 64 32 51Z" fill="url(#plumage)"/>
  <path d="M36 53Q56 57 70 40L87 43Q68 76 36 53" fill="url(#breast)" stroke="#c5916c" stroke-width=".6"/>
  <path d="M70 34Q79 38 89 30L98 29Q94 39 84 46Q77 46 70 34" fill="#b43a20"/>
  <path d="M89 14Q99 16 99 28L92 25Q93 18 89 14" fill="#cc4929"/>
  <path d="M94 25L111 30L94 31Z" fill="#1e1922"/>
  <circle cx="85" cy="24" r="4.3" fill="#080f18" stroke="#799094" stroke-width=".8"/>
  <circle cx="86" cy="22.5" r="1.5" fill="#fff"/>
  <g class="wing near">
    <path d="M71 37C59 21 38 43 13 58Q26 58 44 53L40 56Q69 51 71 37" fill="url(#plumage)" stroke="#0b2535"/>
    <path d="M65 36Q52 30 24 54Q51 36 65 36M60 40Q48 42 33 52Q57 42 60 40M64 42L49 51Q61 47 64 42" fill="#487889"/>
    <path d="M48 36Q58 28 68 36L65 35L64 38L60 36L57 39L54 37Z" fill="#27566a"/>
  </g>
</svg>`;

// Mỗi điểm mô tả tâm và cạnh hình vuông bao trọn chim, kể cả hai đầu cánh.
const between = (a, b) => a + Math.random() * (b - a);
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export function flightSpace({width, garden, wheel, pin, spin, goat}) {
  const ceiling = Math.min(wheel.top, pin.top) - 4;
  const floor = wheel.bottom + 10;
  const bottom = goat.top - 4;
  const besideSpin = Math.min(spin.left, width - spin.right) - 4;
  const gap = Math.min(wheel.left - 4, width - wheel.right - 4, goat.left - 4, width - goat.right - 4, besideSpin);
  const size = Math.max(44, Math.min(80, width * .19, besideSpin - 3, bottom - floor));
  const small = Math.min(size * .75, gap - 2);
  return {width, garden, ceiling, floor, bottom, gap, besideSpin, size, small, end: goat.bottom};
}

function branchSpot({width, garden, size}, left, fraction) {
  const x = fraction * width;
  // Bàn chân cách tâm chim 3/8 cạnh hình. Cành mai dốc dần về phía giữa.
  const feet = garden.top + width * .245 - x * .25;
  // Khi mai được nâng sát mép trên, thu nhỏ chim vừa đủ để chân vẫn chạm cành.
  const perched = Math.min(size, feet / .875);
  return {x: left ? x : width - x, y: feet - perched * .375, size: perched};
}

// Các nhánh đào vươn từ mép màn hình, chỗ đặt chân ở giữa thân cành.
export function peachSpots(space) {
  const {width, ceiling, floor, bottom, gap, besideSpin, size, small} = space;
  const spots = [];
  function pair(span, y, size) {
    spots.push({x: span / 2, y, size, span, left: true},
      {x: width - span / 2, y, size, span, left: false});
  }
  if (small >= 8 && bottom - floor >= size && besideSpin >= size + 2) {
    pair(besideSpin, (floor + bottom) / 2, size);
  }
  if (gap >= 46) pair(gap, (ceiling + floor) / 2, Math.min(size, gap - 2));
  return spots;
}

const peachFlower = Array.from({length: 5}, (_, i) =>
  `<path transform="rotate(${i * 72})" d="M0 1C-9 -1 -10 -15 -2 -13L0 -11L2 -13C10 -15 9 -1 0 1" fill="currentColor" stroke="#ec7790" stroke-width=".8"/>
   <path transform="rotate(${i * 72})" d="M0 0L1 -7" stroke="#c53755" stroke-width="1.3"/>`).join('') +
  '<circle r="3" fill="#ffcb49" stroke="#c63d4b"/>';

// Hai dáng cành dựa theo canh_dao.jpg và mau_canh_dao.jpeg.
function drawPeach({left, y, size, span}) {
  const twig = left
    ? 'M-6 64 Q12 42 27 44 L44 33 Q60 31 80 33 L96 23 M14 49 Q20 31 9 13 M26 45 Q56 59 74 49 L87 56'
    : 'M-6 9 Q12 42 35 34 Q45 32 62 32 L75 23 L95 21 M28 35 Q43 48 59 47 L80 62 M63 32 L81 40 L96 35';
  const blossoms = left
    ? [[10,16,.7],[17,31,1],[26,51,.78],[50,52,.52],[72,49,.98],[90,25,.6]]
    : [[9,23,.8],[28,36,.53],[37,49,1.05],[60,48,.7],[79,60,.45],[77,23,.9],[91,38,.62]];
  const top = y + size * .375 - span * .33;
  return `<svg class="peach" aria-hidden="true" viewBox="0 0 100 80"
    style="${left ? 'left' : 'right'}:0;top:${top}px;width:${span}px;color:${left ? '#ff94ad' : '#ffd7e2'}">
    <g transform="${left ? '' : 'translate(100 0) scale(-1 1)'}">
      <path d="${twig}" fill="none" stroke="#612922" stroke-width="4.5" stroke-linecap="round"/>
      <path d="${left ? 'M-5 56Q10 45 29 42L-5 73Z' : 'M-5 0Q12 31 31 34Q7 35 -5 19Z'}" fill="#612922"/>
      ${blossoms.map(([x,y,s]) => `<g transform="translate(${x} ${y}) rotate(${x * 3}) scale(${s})">
        <path d="M0 0Q9 -11 24 -8Q16 0 0 0" fill="#6f8133"/>${peachFlower}</g>`).join('')}
    </g>
  </svg>`;
}

export function choosePerch(space, current, other) {
  const spots = [];
  for (const left of [true, false]) {
    for (const start of [.11, .23, .35]) {
      spots.push(branchSpot(space, left, between(start, start + .055)));
    }
  }
  for (const {x, y, size} of peachSpots(space)) spots.push({x, y, size});
  const free = spots.filter(p => {
    const spacing = (p.size + other.size) / 2 + 3;
    return distance(p, current) > p.size * .9 &&
      (Math.abs(p.x - other.x) >= spacing || Math.abs(p.y - other.y) >= spacing);
  });
  const lower = free.filter(p => p.y > space.ceiling);
  const choices = lower.length && Math.random() < .36 ? lower : free;
  return choices[Math.floor(Math.random() * choices.length)] ?? current;
}

// Các cung cong và đoạn nối đều nằm trọn trong từng vùng trống.
// Lấy mẫu cả kích thước để khi lượn qua chỗ hẹp, đầu cánh cũng không chạm vật cản.
export function flightPath(space, from, to) {
  const {width, ceiling, floor, bottom, gap, small} = space;
  const high = p => p.y + p.size / 2 <= ceiling + .1;
  const low = p => p.y - p.size / 2 >= floor - .1 && p.y + p.size / 2 <= bottom + .1;
  const onEdge = p => !high(p) && !low(p);
  const path = [from];

  function arc(end, control) {
    const start = path.at(-1);
    for (let i = 1; i <= 12; i++) {
      const t = i / 12;
      const mix = key => (1-t)**2 * start[key] + 2*t*(1-t) * control[key] + t**2 * end[key];
      path.push({x: mix('x'), y: mix('y'), size: mix('size')});
    }
  }

  function glide(end, top) {
    const start = path.at(-1);
    const size = Math.min(start.size, end.size, 36);
    arc(end, {
      x: start.x + (end.x - start.x) * between(.2, .8),
      y: top ? between(size / 2, ceiling - size / 2) : floor + size / 2,
      size
    });
  }

  // Các cửa vào và ra nằm trong phần giao giữa lối dọc và vùng ngang.
  function gate(side, top) {
    return {x: side.x < width / 2 ? gap / 2 : width - gap / 2,
      y: top ? ceiling - small / 2 : floor + small / 2, size: small};
  }

  if (onEdge(from) || onEdge(to)) {
    // Khi chạm giữa đường, xuất phát từ đúng lối chim đang bay qua.
    const top = high(from) || high(to);
    if (onEdge(from)) path.push(gate(from, top));
    glide(onEdge(to) ? gate(to, top) : to, top);
    if (onEdge(to)) path.push(to);
  } else if (high(from) === high(to)) {
    glide(to, high(to));
  } else {
    const side = low(from) ? from : to;
    glide(gate(side, high(from)), high(from));
    const exit = gate(side, high(to));
    if (high(from) && Math.random() < .5) {
      // Vòng xuống hai bên dê rồi bay ngược lên. Cả cung nằm trong lối dọc.
      const size = small * .8;
      const left = side.x < width / 2;
      const y = between(bottom + 24, space.end - size);
      path.push({x: left ? size/2 : width - size/2, y: y - 24, size});
      arc(exit, {x: left ? gap - size/2 : width - gap + size/2, y, size});
    } else {
      path.push(exit);
    }
    glide(to, high(to));
  }
  return path;
}

export function mountGarden(root) {
  root.innerHTML = branches;
  const main = root.closest('main');
  const elements = {
    garden: root, wheel: main.querySelector('.wheel-box'), pin: main.querySelector('.pin'),
    spin: main.querySelector('#spin'), goat: main.querySelector('.goat'),
    header: main.querySelector('header'), status: main.querySelector('#status')
  };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let space, lastLayout;
  const birds = [0, 1].map(index => {
    const button = document.createElement('button');
    button.className = 'bird';
    button.setAttribute('aria-label', 'Cho chim én thứ ' + (index + 1) + ' đổi chỗ');
    button.innerHTML = swallow;
    root.append(button);
    button.addEventListener('click', () => move(index));
    return {button};
  });

  function bounds(element) {
    const box = element.getBoundingClientRect();
    const origin = main.getBoundingClientRect();
    return {left: box.left - origin.left, right: box.right - origin.left,
      top: box.top - origin.top, bottom: box.bottom - origin.top, width: box.width};
  }

  function schedule(index) {
    const bird = birds[index];
    if (reduced.matches) return;
    bird.timer = setTimeout(() => {
      if (document.hidden || document.querySelector('dialog[open]') || bird.button.matches(':focus-visible')) {
        schedule(index);
      } else {
        move(index);
      }
    }, between(7000, 14000));
  }

  function fly(index, from, to) {
    const bird = birds[index];
    const {button} = bird;
    clearTimeout(bird.timer);
    if (bird.animation) {
      bird.animation.onfinish = null;
      bird.animation.cancel();
    }
    bird.target = to;
    const transform = p => `translate(${p.x - p.size/2}px, ${p.y - p.size/2}px) scale(${p.size / to.size})`;
    button.style.width = to.size + 'px';
    button.style.transform = transform(to);
    const land = () => {
      bird.animation = null;
      button.classList.remove('flying');
      button.classList.toggle('mirrored', to.x > space.width / 2);
      schedule(index);
    };
    if (reduced.matches || !from || distance(from, to) < 1) return land();

    button.classList.add('flying');
    button.classList.toggle('mirrored', from.x > to.x);
    const path = flightPath(space, from, to);
    let length = 0;
    const frames = path.map((p, i) => {
      if (i) length += distance(p, path[i-1]);
      return {transform: transform(p), offset: length};
    });
    for (const frame of frames) frame.offset /= length;
    bird.animation = button.animate(frames, {
      duration: Math.min(2800, 850 + length * 2.2), easing: 'ease-in-out'
    });
    bird.animation.onfinish = land;
  }

  function move(index) {
    const rect = bounds(birds[index].button);
    const from = {x: (rect.left + rect.right) / 2, y: (rect.top + rect.bottom) / 2, size: rect.width};
    const target = choosePerch(space, from, birds[1-index].target);
    fly(index, from, target);
  }

  function layout() {
    const boxes = {width: main.getBoundingClientRect().width};
    for (const [key, element] of Object.entries(elements)) boxes[key] = bounds(element);
    const layoutKey = JSON.stringify([boxes, reduced.matches]);
    if (lastLayout === layoutKey) return;
    lastLayout = layoutKey;
    const first = !space;
    space = flightSpace(boxes);
    root.querySelectorAll('.peach').forEach(branch => branch.remove());
    root.insertAdjacentHTML('beforeend', peachSpots(space).map(drawPeach).join(''));
    birds.forEach((bird, index) => {
      const to = branchSpot(space, index === 0, between(.13, .32));
      const from = first ? {x: index ? space.width : 0, y: 0, size: 24} : null;
      fly(index, from, to);
    });
  }

  // resize chạy trước khung hình mới. ResizeObserver xử lý cả thay đổi nội dung
  // trong trang, chẳng hạn khi xuất hiện thông báo lỗi dưới nút quay.
  window.addEventListener('resize', layout);
  const observer = new ResizeObserver(layout);
  for (const element of [main, ...Object.values(elements)]) observer.observe(element);
  reduced.addEventListener('change', layout);
}

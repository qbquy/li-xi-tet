import { drawWheel, nextAngle, spinTiming } from './wheel.js';
import { mountGarden } from './garden.js';
import { setupFortune } from './fortune.js';
import { effects } from './effects.js';

const byId = id => document.getElementById(id);
const spin = byId('spin');
const wheel = byId('wheel');
const mode = byId('mode');
const status = byId('status');
const title = document.querySelector('h1');
const wheelTitle = title.textContent;
const fortuneTitle = mode.title;
const fortune = setupFortune(spin, status, getJSON);
let fortuneMode = false;
let spinning = null;
let prizes = [];
let angle = 0;

// Đo dòng dài nhất bằng phông thực tế của máy. Cả hai tiêu đề dùng chung cỡ chữ.
function fitTitle() {
  const header = title.parentElement;
  const measure = document.createElement('span');
  measure.className = 'title-measure';
  measure.setAttribute('aria-hidden', 'true');
  measure.textContent = fortuneTitle;
  header.append(measure);
  const observer = new ResizeObserver(() => {
    const scale = Math.min(1, header.clientWidth * .68 / measure.getBoundingClientRect().width);
    title.style.setProperty('--title-size', scale + 'em');
  });
  observer.observe(header);
  observer.observe(measure);
}

async function getJSON(path, method = 'GET') {
  const response = await fetch(path, { method, signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error('HTTP ' + response.status);
  return response.json();
}

function updateButton() {
  spin.disabled = !fortuneMode && !prizes.length;
  spin.textContent = fortuneMode ? 'Xóc quẻ' : prizes.length ? 'Quay lì xì' : 'Chưa kết nối';
}

function switchMode() {
  effects.stop();
  fortune.cancel();
  spinning?.animation?.cancel();
  spinning = null;
  fortuneMode = !fortuneMode;
  document.querySelector('main').classList.toggle('fortune-mode', fortuneMode);
  byId('fortune-stage').hidden = !fortuneMode;
  title.textContent = document.title = fortuneMode ? fortuneTitle : wheelTitle;
  mode.title = fortuneMode ? wheelTitle : fortuneTitle;
  mode.setAttribute('aria-label', 'Chuyển sang ' + mode.title);
  status.textContent = '';
  updateButton();
}

async function init() {
  fitTitle();
  mountGarden(byId('garden'));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) effects.stop();
  });
  try {
    prizes = await getJSON('/api/prizes');
    drawWheel(wheel, prizes);
    wheel.setAttribute('aria-label', 'Các ô theo chiều kim đồng hồ gồm ' +
      prizes.map(prize => prize.label).join(', '));
    if (!fortuneMode) updateButton();
  } catch {
    if (!fortuneMode) {
      updateButton();
      status.textContent = 'Hãy kiểm tra máy chủ và tải lại trang.';
    }
  }
}

async function play() {
  if (spin.disabled) return;
  effects.prepare();
  if (fortuneMode) return fortune.arm();
  const round = {};
  spinning = round;
  spin.disabled = true;
  spin.textContent = 'Đang quay…';
  status.textContent = '';
  try {
    const { index } = await getJSON('/api/spin', 'POST');
    if (spinning !== round) return;
    const prize = prizes[index];
    if (!prize || !prize.rate) throw new Error('Kết quả không hợp lệ');

    const target = nextAngle(angle, index, prizes.length);
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const {duration, easing, ticks} = spinTiming(target - angle, prizes.length);
    round.animation = wheel.animate([
      { transform: `rotate(${angle}deg)` },
      { transform: `rotate(${target}deg)` }
    ], { duration: reduced ? 0 : duration, easing });
    if (!reduced) effects.play('wheel', ticks);
    await round.animation.finished;
    if (spinning !== round) return;
    angle = target % 360;
    wheel.style.transform = `rotate(${angle}deg)`;

    const empty = index === 1;
    byId('wish').textContent = empty ? 'Xuân an lành' : 'Bạn nhận được lì xì';
    byId('prize').textContent = empty ? prize.label : prize.label.replace('k', '.000 đ');
    byId('result').showModal();
  } catch {
    if (spinning === round) status.textContent = 'Không nhận được kết quả. Hãy thử lại.';
  } finally {
    if (spinning === round) {
      effects.stop();
      spinning = null;
      updateButton();
    }
  }
}

spin.addEventListener('click', play);
mode.addEventListener('click', switchMode);
init();

// Mở âm thanh từ thao tác bấm nút để có thể phát khi API trả về hoặc khi lắc sau đó.
const files = {wheel: '/kim.wav', jar: '/the-tre.mp3'};
const buffers = new Map();
const playing = new Set();
let context;
let ready;
let turn = 0;

function prepare() {
  try {
    context ??= new AudioContext({latencyHint: 'interactive'});
    if (context.state !== 'running') ready = context.resume().catch(() => {});
    for (const [name, url] of Object.entries(files)) {
      if (buffers.has(name)) continue;
      const buffer = fetch(url).then(response => response.arrayBuffer())
        .then(bytes => context.decodeAudioData(bytes))
        .catch(() => { buffers.delete(name); });
      buffers.set(name, buffer);
    }
  } catch {
    // Vẫn chơi được khi thiết bị không hỗ trợ âm thanh.
  }
}

function stop() {
  turn++;
  for (const source of playing) source.stop();
  playing.clear();
}

async function play(name, times = [0]) {
  stop();
  const token = turn;
  const start = performance.now();
  const [buffer] = await Promise.all([buffers.get(name), ready]);
  if (!buffer || token !== turn || document.hidden || context.state !== 'running') return;

  const elapsed = (performance.now() - start) / 1000;
  const now = context.currentTime;
  for (const time of times) {
    // Khi lần đầu giải mã hơi muộn, bỏ qua các tiếng kim đã trôi qua.
    if (time + buffer.duration <= elapsed) continue;
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(context.destination);
    source.onended = () => playing.delete(source);
    playing.add(source);
    source.start(now + Math.max(0, time - elapsed), Math.max(0, elapsed - time));
  }
}

export const effects = {prepare, play, stop};

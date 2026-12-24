// Две мелодии: дневная (06:00–17:59) и вечерняя (18:00–05:59).
const tracks = {
  day: new Audio(new URL('../audio/day.m4a', import.meta.url).href),
  evening: new Audio(new URL('../audio/evening.m4a', import.meta.url).href),
};
for (const a of Object.values(tracks)) a.preload = 'auto';

export const state = { on: false, theme: 'auto', mode: 'minute' };
let current = null;
let lastSlot = null;

const themeFor = (date) => state.theme !== 'auto' ? state.theme
  : (date.getHours() >= 6 && date.getHours() < 18 ? 'day' : 'evening');

function stop() {
  if (current) current.pause();
  current = null;
}

function start(audio, offset) {
  stop();
  current = audio;
  audio.currentTime = offset;
  audio.play().catch(() => {});
}

// Вызывается каждый кадр (и по таймеру в фоне).
export function update(date) {
  if (!state.on) return;
  const audio = tracks[themeFor(date)];
  const sec = date.getSeconds() + date.getMilliseconds() / 1000;

  if (state.mode === 'loop') {
    audio.loop = true;
    if (current !== audio) start(audio, 0);
    return;
  }
  audio.loop = false;
  const slot = `${audio.src}|${state.mode}|${date.getHours()}:${date.getMinutes()}`;
  const due = state.mode === 'minute' || date.getMinutes() === 0;
  if (!due) {
    if (current && (current !== audio || current.loop)) stop();
    return;
  }
  if (slot !== lastSlot) {
    lastSlot = slot;
    const length = audio.duration || 60;
    if (sec < length - 0.5) start(audio, sec);
  }
}

export function setSound(on, date) {
  state.on = on;
  lastSlot = null;
  stop();
  if (!on) return;
  // iOS разрешает звук только после касания: «будим» обе дорожки сразу
  for (const a of Object.values(tracks)) {
    a.muted = true;
    a.play().then(() => { if (a !== current) a.pause(); a.muted = false; })
      .catch(() => { a.muted = false; });
  }
  update(date);
}

export function reschedule() {
  lastSlot = null;
  stop();
}

import { drawClock, layout } from './clock.js';
import { createSky } from './sky.js';
import * as sound from './audio.js';

const $ = (id) => document.getElementById(id);
const canvas = $('clock');
const ctx = canvas.getContext('2d');

// ?t=15:59:45 — показать часы с заданного времени (для сравнения с записью)
let shift = 0;
const match = new URLSearchParams(location.search).get('t')?.match(/^(\d{1,2}):(\d\d)(?::(\d\d))?$/);
if (match) {
  const target = new Date();
  target.setHours(+match[1], +match[2], +(match[3] || 0), 0);
  shift = target - Date.now();
}
const now = () => new Date(Date.now() + shift);

const renderSky = await createSky($('sky'));

function frame() {
  const date = now();
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const w = Math.round(innerWidth * dpr), h = Math.round(innerHeight * dpr);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  renderSky(date, layout(innerWidth, innerHeight));
  drawClock(ctx, w, h, date);
  sound.update(date);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
setInterval(() => sound.update(now()), 250); // звук не теряется в фоновой вкладке

// настройки
for (const id of ['theme', 'mode']) {
  try {
    const saved = localStorage.getItem('clock-' + id);
    if (saved && [...$(id).options].some((o) => o.value === saved)) $(id).value = saved;
  } catch {}
  sound.state[id] = $(id).value;
  $(id).addEventListener('change', () => {
    sound.state[id] = $(id).value;
    sound.reschedule();
    try { localStorage.setItem('clock-' + id, $(id).value); } catch {}
  });
}

$('sound').addEventListener('click', () => {
  const on = !sound.state.on;
  sound.setSound(on, now());
  $('sound').textContent = on ? '🔇 Выключить звук' : '🔊 Включить звук';
});

const root = document.documentElement;
if (!root.requestFullscreen) $('full').hidden = true;
$('full').addEventListener('click', () => {
  if (document.fullscreenElement) document.exitFullscreen();
  else root.requestFullscreen().catch(() => {});
});

// экран не гаснет, пока часы открыты
const keepAwake = () => navigator.wakeLock?.request('screen').catch(() => {});
keepAwake();
document.addEventListener('visibilitychange', () => { if (!document.hidden) keepAwake(); });

// панель прячется после 4 секунд без действий
let timer;
function wake() {
  $('panel').classList.remove('hidden');
  document.body.classList.remove('idle');
  clearTimeout(timer);
  timer = setTimeout(() => {
    if ($('panel').contains(document.activeElement) && document.activeElement.tagName === 'SELECT') return wake();
    $('panel').classList.add('hidden');
    document.body.classList.add('idle');
  }, 4000);
}
for (const e of ['pointermove', 'pointerdown', 'keydown']) addEventListener(e, wake);
wake();

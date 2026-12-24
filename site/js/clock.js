// Циферблат. Координаты как в кадре 1280×720, начало — в центре.
import { drawNumber } from './glyphs.js';

const TAU = Math.PI * 2;
const NUMBERS = [
  [10, -353, -1], [11, -174, -1], [12, 0, -1], [1, 184, -1], [2, 363, -1],
  [9, -364, 0], [3, 363, 0],
  [8, -364, 1], [7, -182, 1], [6, 0, 1], [5, 184, 1], [4, 368, 1],
];
const hash = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
const pad = (n) => String(n).padStart(2, '0');

// Раскладка под любой экран: круг не искажается, на высоких экранах ряды раздвигаются.
export function layout(width, height) {
  const k = Math.min(width / 870, height / 660);
  const stretch = Math.max(1, Math.min(1.55, height / (k * 700)));
  return { k, stretch, cx: width / 2, cy: height / 2 };
}

function rays(ctx, t, sy) {
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * TAU;
    const c = Math.sin(a), s = -Math.cos(a);
    const r0 = 85 + hash(i) * 50;
    const r1 = 0.9 + hash(i + 7) * 0.12;
    const x0 = c * r0, y0 = s * r0, x1 = c * 305 * r1, y1 = s * 255 * sy * r1;
    const glint = Math.pow(Math.max(0, Math.sin(t * 0.7 + hash(i + 3) * TAU)), 24);
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.65, `rgba(255,255,255,${0.45 + glint * 0.55})`);
    g.addColorStop(1, 'rgba(255,255,255,.08)');
    ctx.strokeStyle = g;
    ctx.lineWidth = 1.4 + glint * 2.5;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }
}

// Бегущая шкала: value — число в центре, 1 секунда = 60 единиц.
function ruler(ctx, value, y, labelY) {
  const fade = (x) => Math.max(0, Math.min(1, (400 - Math.abs(x)) / 90));
  const first = Math.ceil((value - 400 / 60) * 10);
  for (let i = first; i <= (value + 400 / 60) * 10; i++) {
    const x = (i / 10 - value) * 60;
    const major = i % 10 === 0;
    ctx.globalAlpha = fade(x) * (major ? 0.95 : 0.6);
    ctx.fillRect(x - 0.8, y - (major ? 17 : 9), major ? 2 : 1.6, major ? 28 : 16);
  }
  const from = Math.ceil((value - 7) / 5) * 5;
  for (let v = from; v <= value + 7; v += 5) {
    const x = (v - value) * 60;
    if (Math.abs(x) < 70) continue; // не налезать на счётчик
    ctx.globalAlpha = fade(x) * 0.85;
    drawNumber(ctx, String(((v % 60) + 60) % 60), x, labelY, 13);
  }
  ctx.globalAlpha = 1;
}

// Счётчик с прокруткой цифр.
function counter(ctx, now, prev, phase, y, dir) {
  ctx.fillStyle = 'rgba(130,165,230,.6)';
  ctx.fillRect(-54, y - 21, 108, 42);
  ctx.save();
  ctx.beginPath();
  ctx.rect(-54, y - 21, 108, 42);
  ctx.clip();
  ctx.fillStyle = '#fff';
  const p = Math.min(1, phase / 0.3);
  for (let i = 0; i < 2; i++) {
    const offset = (p - 1 + i) * 42 * dir;
    const text = i === 0 ? now : prev;
    // неизменившийся разряд стоит на месте
    for (let d = 0; d < 2; d++) {
      const still = now[d] === prev[d];
      if (still && i === 1) continue;
      drawNumber(ctx, text[d], d ? 24 : -24, y + (still ? 0 : offset), 29);
    }
  }
  ctx.restore();
}

function hand(ctx, angle, length, tail, width) {
  ctx.save();
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(-width / 2, tail);
  ctx.lineTo(-width * 0.32, -length);
  ctx.lineTo(width * 0.32, -length);
  ctx.lineTo(width / 2, tail);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawClock(ctx, width, height, date) {
  const { k, stretch: sy, cx, cy } = layout(width, height);
  const h = date.getHours(), m = date.getMinutes();
  const sec = date.getSeconds(), frac = date.getMilliseconds() / 1000;
  const s = sec + frac;
  const t = date.getTime() / 1000;

  ctx.clearRect(0, 0, width, height);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(k, k);

  rays(ctx, t % 1000, sy);

  ctx.shadowColor = 'rgba(2,10,50,.45)';
  ctx.shadowBlur = 8 * k;
  ctx.fillStyle = '#fff';
  NUMBERS.forEach(([n, x, row], i) => {
    // цифры по очереди «дышат» прозрачностью
    const wave = 0.5 + 0.5 * Math.sin(t * (0.5 + hash(i) * 0.6) + i * 2.4);
    ctx.globalAlpha = 0.42 + 0.58 * Math.min(1, wave * 1.4);
    drawNumber(ctx, String(n), x, row * 193 * sy, 64);
  });
  ctx.globalAlpha = 1;

  ruler(ctx, s, -250 * sy, -290 * sy);
  ruler(ctx, 60 - s, 250 * sy, 290 * sy);
  counter(ctx, pad(sec), pad((sec + 59) % 60), frac, -292 * sy, 1);
  const left = (60 - sec) % 60;
  counter(ctx, pad(left), pad((left + 1) % 60), frac, 292 * sy, -1);

  ctx.fillStyle = '#fff';
  hand(ctx, ((h % 12) + m / 60 + s / 3600) / 12 * TAU, 193, 46, 11);
  hand(ctx, (m + s / 60) / 60 * TAU, 250, 38, 7);
  hand(ctx, s / 60 * TAU, 272, 0, 3.2);
  ctx.restore();
}

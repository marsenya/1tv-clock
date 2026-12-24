// Собственные широкие цифры (SVG-контуры), чтобы не зависеть от шрифтов устройства.
const H = 64;
const DEFS = {
  0: [92, 'M12 0H80Q92 0 92 12V52Q92 64 80 64H12Q0 64 0 52V12Q0 0 12 0ZM23 15V49H69V15Z'],
  1: [50, 'M0 0H48V64H24V15H0Z'],
  2: [92, 'M0 0H80Q92 0 92 12V27Q92 39 80 39H23V49H92V64H0V36Q0 24 12 24H69V15H0Z'],
  3: [92, 'M0 0H80Q92 0 92 12V23Q92 32 83 32Q92 32 92 41V52Q92 64 80 64H0V49H69V39H18V25H69V15H0Z'],
  4: [100, 'M0 0H24V29H66V0H90V29H100V44H90V64H66V44H0Z'],
  5: [92, 'M0 0H90V15H23V25H80Q92 25 92 37V52Q92 64 80 64H0V49H69V40H0Z'],
  6: [92, 'M12 0H88V15H23V25H80Q92 25 92 37V52Q92 64 80 64H12Q0 64 0 52V12Q0 0 12 0ZM23 39V49H69V39Z'],
  7: [92, 'M0 0H80Q92 0 92 12V18L56 64H27L67 15H0Z'],
  8: [92, 'M12 0H80Q92 0 92 12V23Q92 32 83 32Q92 32 92 41V52Q92 64 80 64H12Q0 64 0 52V41Q0 32 9 32Q0 32 0 23V12Q0 0 12 0ZM23 14V25H69V14ZM23 39V50H69V39Z'],
  9: [92, 'M80 0Q92 0 92 12V52Q92 64 80 64H4V49H69V39H12Q0 39 0 27V12Q0 0 12 0ZM23 15V25H69V15Z'],
};
const PATHS = Object.fromEntries(Object.entries(DEFS).map(([k, [w, d]]) => [k, { w, path: new Path2D(d) }]));
const GAP = 10;

export function drawNumber(ctx, text, cx, cy, height) {
  const chars = [...text];
  const total = chars.reduce((s, c) => s + PATHS[c].w, 0) + GAP * (chars.length - 1);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(height / H, height / H);
  ctx.translate(-total / 2, -H / 2);
  for (const c of chars) {
    ctx.fill(PATHS[c].path, 'evenodd');
    ctx.translate(PATHS[c].w + GAP, 0);
  }
  ctx.restore();
}

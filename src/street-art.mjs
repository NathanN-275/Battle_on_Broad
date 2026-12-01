import { VIEW } from './game.mjs';

function block(ctx, color, x, y, w, h) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

const carColors = [
  ['#643d47', '#994f4e', '#c77663'],
  ['#3d4a56', '#547278', '#84a0a0'],
  ['#685649', '#a88b62', '#c6a776'],
];

function drawCar(ctx, w, h, variant) {
  const [shade, paint, trim] = carColors[variant];
  block(ctx, '#272534', 1, h - 4, w - 2, 5);
  block(ctx, '#1d1c29', 3, 2, w - 5, 13);
  block(ctx, '#1d1c29', 15, -9, 25, 15);
  block(ctx, shade, 17, -8, 21, 9);
  block(ctx, trim, 18, -8, 19, 2);
  block(ctx, '#283744', 18, -5, 20, 7);
  block(ctx, '#68757c', 32, -4, 6, 2);
  block(ctx, '#90958b', 29, -3, 1, 1);
  block(ctx, trim, 25, -5, 2, 8);
  block(ctx, paint, 4, 3, w - 7, 9);
  block(ctx, trim, 6, 3, w - 11, 2);
  block(ctx, shade, 5, 10, w - 9, 4);
  block(ctx, '#292635', 28, 5, 1, 7);
  block(ctx, '#342d37', 30, 6, 4, 1);
  block(ctx, '#bb584c', 3, 7, 4, 3);
  block(ctx, '#dbb481', w - 7, 6, 5, 3);
  block(ctx, '#6a6469', w - 8, 11, 7, 2);
  for (const wheel of [10, 40]) {
    block(ctx, '#1e1d2b', wheel, h - 10, 9, 10);
    block(ctx, '#4a4651', wheel + 2, h - 8, 5, 6);
    block(ctx, '#837578', wheel + 3, h - 6, 3, 2);
  }
  block(ctx, shade, 35, 7, 5, 1);
  block(ctx, '#3e3540', 37, 8, 4, 1);
}

function drawBurningBarrel(ctx, w, h, time, variant) {
  const step = Math.floor(time * 10) + variant;
  const flicker = [0, 3, 1, 4, 2][step % 5];
  ctx.globalAlpha = .24;
  block(ctx, '#e78453', -6, h - 2, w + 12, 5);
  block(ctx, '#e78453', -3, h - 4, w + 6, 9);
  ctx.globalAlpha = 1;
  block(ctx, '#251e2a', 0, -6, w, h + 6);
  block(ctx, '#733f45', 1, -5, w - 2, h + 4);
  block(ctx, '#9e5548', 3, -4, 5, h + 2);
  block(ctx, '#4d3440', 1, 1, w - 2, 2);
  block(ctx, '#ce7754', 2, 1, 8, 1);
  block(ctx, '#4d3440', 1, 7, w - 2, 2);
  block(ctx, '#452b33', 1, -6, w - 2, 3);
  block(ctx, '#cf5340', 1, -13, 11, 8);
  block(ctx, '#ec7639', 3, -16 - flicker, 7, 10 + flicker);
  block(ctx, '#ffad4c', 4, -12 - flicker, 5, 7 + flicker);
  block(ctx, '#ffe6a1', 5, -9 - flicker, 2, 3 + flicker);
  block(ctx, '#e3a263', 4 + step % 5, -23 - step % 3, 1, 2);
  block(ctx, '#be7658', 2 + step % 3 * 3, -30 - step % 4, 1, 1);
}

function drawBarricade(ctx, w, h) {
  block(ctx, '#282536', 0, -4, w, h + 4);
  block(ctx, '#8a6369', 0, -4, w, 4);
  block(ctx, '#594251', 1, h - 3, w - 2, 2);
  for (let i = 4; i < w - 4; i += 8) block(ctx, '#d08b61', i, 3, 4, 3);
}

export function drawStreetObstacle(ctx, obstacle, camera, time) {
  const { type, y, w, h, variant } = obstacle;
  const x = obstacle.x - camera;
  if (x + w + 8 < 0 || x - 8 > VIEW.width) return;
  ctx.save();
  ctx.translate(Math.round(x), y);
  if (type === 'car') drawCar(ctx, w, h, variant);
  else if (type === 'barrel') drawBurningBarrel(ctx, w, h, time, variant);
  else drawBarricade(ctx, w, h);
  ctx.restore();
}

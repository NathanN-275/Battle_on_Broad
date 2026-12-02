const outline = '#231f28';
const fur = '#555849';
const highlight = '#83846b';
const wound = '#a24e4f';

function dogPixel(ctx, color, x, y, width, height) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, width, height);
}

function drawProfile(ctx, stride, crouching, biting, hurt) {
  const low = crouching ? 2 : 0;
  dogPixel(ctx, '#3e393d', -8 - stride, -6, 3, 6);
  dogPixel(ctx, '#3e393d', 4 + stride, -6, 3, 6);
  dogPixel(ctx, outline, -11, -9 + low, 5, 3);
  dogPixel(ctx, outline, -14, -12 + low, 3, 4);
  dogPixel(ctx, fur, -13, -11 + low, 3, 2);
  dogPixel(ctx, outline, -9, -13 + low, 18, 9);
  dogPixel(ctx, hurt ? '#c3a592' : fur, -8, -12 + low, 16, 7);
  dogPixel(ctx, highlight, -7, -12 + low, 13, 2);
  dogPixel(ctx, wound, -5, -9 + low, 5, 3);
  dogPixel(ctx, '#dbad88', -4, -9 + low, 1, 2);
  dogPixel(ctx, '#dbad88', -2, -9 + low, 1, 2);
  dogPixel(ctx, outline, -7 + stride, -6 + low, 4, 7 - low);
  dogPixel(ctx, outline, 6 - stride, -7 + low, 4, 8 - low);
  dogPixel(ctx, highlight, -6 + stride, -5 + low, 2, 4 - low);
  dogPixel(ctx, fur, 7 - stride, -6 + low, 2, 5 - low);
  dogPixel(ctx, outline, 5, -15 + low, 9, 8);
  dogPixel(ctx, outline, 6, -18 + low, 3, 5);
  dogPixel(ctx, '#766759', 7, -17 + low, 1, 4);
  dogPixel(ctx, fur, 6, -14 + low, 7, 5);
  dogPixel(ctx, '#f8c66c', 11, -13 + low, 1, 1);
  dogPixel(ctx, biting ? wound : outline, 12, -12 + low, 5, biting ? 5 : 3);
  dogPixel(ctx, '#ead8ac', 13, -10 + low, biting ? 3 : 1, 1);
  if (biting) dogPixel(ctx, '#ead8ac', 14, -8 + low, 2, 1);
}

function drawEndOn(ctx, stride, fromBehind, crouching, biting, hurt) {
  const low = crouching ? 2 : 0;
  const coat = hurt ? '#c3a592' : fur;
  dogPixel(ctx, outline, -7, -16 + low, 14, 12);
  dogPixel(ctx, coat, -6, -15 + low, 12, 10);
  dogPixel(ctx, highlight, -5, -15 + low, 10, 2);
  dogPixel(ctx, outline, -6, -7 + Math.max(0, stride), 4, 7 - Math.max(0, stride));
  dogPixel(ctx, outline, 2, -7 + Math.max(0, -stride), 4, 7 - Math.max(0, -stride));
  dogPixel(ctx, fur, -5, -5, 2, 4);
  dogPixel(ctx, fur, 3, -5, 2, 4);
  if (fromBehind) {
    dogPixel(ctx, '#3e393d', -1, -13 + low, 3, 10);
    dogPixel(ctx, wound, 4, -11 + low, 2, 4);
    return;
  }
  dogPixel(ctx, outline, -6, -18 + low, 3, 6);
  dogPixel(ctx, outline, 3, -18 + low, 3, 6);
  dogPixel(ctx, '#766759', -5, -17 + low, 1, 3);
  dogPixel(ctx, '#766759', 4, -17 + low, 1, 3);
  dogPixel(ctx, '#f8c66c', -4, -12 + low, 2, 1);
  dogPixel(ctx, '#f8c66c', 2, -12 + low, 2, 1);
  dogPixel(ctx, biting ? wound : outline, -3, -10 + low, 6, biting ? 5 : 3);
  dogPixel(ctx, '#ead8ac', -2, -8 + low, 4, 1);
}

export function drawZombieDog(ctx, zombie, x, direction, time, deathTime) {
  const leap = zombie.pounce;
  const lift = leap && !leap.windup ? 13 * Math.sin(Math.PI * (1 - leap.flight / leap.duration)) : 0;
  const stride = zombie.moving ? [0, 2, 1, -2][Math.floor(time * 16) % 4] : 0;
  ctx.save();
  ctx.translate(Math.round(x), Math.round(zombie.y));
  ctx.globalAlpha *= .35;
  dogPixel(ctx, outline, -11, -1, 24, 3);
  ctx.restore();

  ctx.save();
  ctx.translate(Math.round(x), Math.round(zombie.y - lift));
  if (direction === 'left') ctx.scale(-1, 1);
  if (deathTime !== undefined) {
    ctx.globalAlpha *= Math.min(1, deathTime * 2.6);
    ctx.scale(1, .37);
  }
  const crouching = Boolean(leap?.windup);
  const biting = zombie.attackTime > 0 && deathTime === undefined;
  if (deathTime !== undefined || direction === 'left' || direction === 'right') {
    drawProfile(ctx, stride, crouching, biting, zombie.hurt > 0);
  } else {
    drawEndOn(ctx, stride, direction === 'up', crouching, biting, zombie.hurt > 0);
  }
  ctx.restore();
}

const ink = '#1c1b2b';
const deepBlue = '#22263a';
const denim = '#3d465e';
const fadedDenim = '#606984';
const rust = '#a74f42';
const orange = '#d77949';
const gold = '#f1ae61';
const trim = '#ffd48a';
const shade = '#a96951';
const skin = '#dc9b6d';
const light = '#f4c08b';

function pixel(ctx, color, x, y, width, height = 1) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, width, height);
}

function boot(ctx, x, lift, front) {
  const y = -lift;
  pixel(ctx, ink, x, y - 5, 5, 6);
  pixel(ctx, front ? fadedDenim : denim, x + 1, y - 4, 3, 2);
  pixel(ctx, deepBlue, x + 1, y - 2, 6, 2);
  pixel(ctx, fadedDenim, x + 4, y - 2, 2);
  pixel(ctx, ink, x, y, 7);
}

function legs(ctx, stride) {
  const front = 1 + stride;
  const back = -5 - stride;
  const frontLift = Math.max(0, -stride);
  const backLift = Math.max(0, stride);
  pixel(ctx, ink, back, -10, 5, 7);
  pixel(ctx, denim, back + 1, -9, 3, 6);
  pixel(ctx, ink, front, -10, 6, 7);
  pixel(ctx, denim, front + 1, -9, 4, 6);
  pixel(ctx, fadedDenim, front + 3, -8, 2, 3);
  boot(ctx, back - 1, backLift, false);
  boot(ctx, front, frontLift, true);
}

function jacket(ctx, hurt) {
  pixel(ctx, ink, -8, -22, 13, 12);
  pixel(ctx, ink, -7, -10, 13, 2);
  pixel(ctx, hurt ? '#f0a78b' : rust, -7, -21, 11, 10);
  pixel(ctx, hurt ? '#ffd4ac' : orange, -6, -21, 9, 9);
  pixel(ctx, gold, -5, -21, 7, 2);
  pixel(ctx, rust, -6, -12, 10, 2);
  pixel(ctx, deepBlue, -5, -10, 10);
  pixel(ctx, trim, -4, -18, 2, 5);
  pixel(ctx, trim, 1, -18, 1, 5);
  pixel(ctx, '#67404a', 0, -18, 1, 7);
  pixel(ctx, '#f0c57f', 0, -17, 1);
  pixel(ctx, '#704047', -5, -13, 3);
  pixel(ctx, '#a95e50', -8, -18, 2, 6);
}

function head(ctx) {
  pixel(ctx, ink, -6, -32, 9, 11);
  pixel(ctx, ink, -5, -33, 7, 2);
  pixel(ctx, ink, 3, -27, 2, 5);
  pixel(ctx, '#55384a', -5, -31, 8, 6);
  pixel(ctx, '#876052', -4, -32, 5, 2);
  pixel(ctx, '#b08463', -3, -31, 3);
  pixel(ctx, shade, -3, -26, 6, 5);
  pixel(ctx, skin, -2, -27, 5, 5);
  pixel(ctx, light, 0, -27, 3, 2);
  pixel(ctx, shade, 3, -25, 1, 2);
  pixel(ctx, light, 3, -25, 1);
  pixel(ctx, '#3b2936', 1, -26, 1);
  pixel(ctx, '#70454a', 1, -23, 2);
  pixel(ctx, '#c58463', -4, -26, 2, 2);
  pixel(ctx, '#58384a', -4, -24, 2, 2);
  pixel(ctx, '#663747', -3, -22, 6, 2);
  pixel(ctx, '#a55a50', -2, -21, 3);
}

function pistol(ctx, x) {
  pixel(ctx, ink, x, -5, 8, 4);
  pixel(ctx, ink, x + 1, -2, 4, 6);
  pixel(ctx, '#576374', x + 1, -4, 6, 3);
  pixel(ctx, '#d2dde2', x + 1, -4, 5);
  pixel(ctx, '#879aab', x + 2, -2, 4);
  pixel(ctx, '#bac6cc', x + 6, -5, 1);
  pixel(ctx, '#364355', x + 2, -3, 1, 2);
  pixel(ctx, '#78594e', x + 2, 0, 2, 3);
  pixel(ctx, '#a17c62', x + 2, 1, 1);
}

function machete(ctx, x) {
  pixel(ctx, ink, x - 1, -2, 6, 5);
  pixel(ctx, '#815547', x, -1, 4, 3);
  pixel(ctx, '#c2986e', x + 1, -1, 1);
  pixel(ctx, '#c2986e', x + 3, -1, 1);
  pixel(ctx, '#2d3749', x + 4, -3, 10, 6);
  pixel(ctx, '#60768c', x + 5, -2, 8, 3);
  pixel(ctx, '#b1c4cc', x + 6, -2, 7);
  pixel(ctx, '#e9eeea', x + 5, 1, 7);
  pixel(ctx, '#b1c4cc', x + 12, 0, 2);
  pixel(ctx, '#e9eeea', x + 13, -1, 2);
}

function arm(ctx, slot, stride, angle, recoil) {
  if (slot > 1) {
    const reach = 5 + Math.sign(stride);
    pixel(ctx, ink, 2, -19, reach, 8);
    pixel(ctx, orange, 3, -18, reach - 1, 4);
    pixel(ctx, gold, 3, -18, 2);
    pixel(ctx, skin, reach - 1, -14, 3, 2);
    return;
  }

  // The sleeve connects to the upper jacket before the forearm turns at the pivot.
  pixel(ctx, ink, 1, -19, 5, 8);
  pixel(ctx, orange, 2, -18, 3, 6);
  pixel(ctx, gold, 2, -18, 3);
  ctx.save();
  ctx.translate(1, -12);
  ctx.rotate(angle);
  const reach = recoil ? 2 : 4;
  pixel(ctx, ink, -1, -2, reach + 3, 5);
  pixel(ctx, orange, 0, -1, reach + 1, 3);
  pixel(ctx, gold, 0, -1, reach);
  pixel(ctx, light, reach, -1, 3, 3);
  pixel(ctx, shade, reach, 1, 2);
  if (slot === 0) pistol(ctx, reach + 1);
  else machete(ctx, reach + 1);
  ctx.restore();
}

export function drawPlayer(ctx, player, x, y, time, aim, swing) {
  const stride = player.moving ? [-2, -1, 0, 1, 2, 1, 0, -1][Math.floor(time * 20) % 8] : 0;
  const recoil = player.slot === 0 && player.cooldown > .20;
  const armed = player.slot < 2;
  const direction = armed && aim ? Math.atan2(aim.y - (y - 12), aim.x - x) : player.facing === 1 ? 0 : Math.PI;
  const swingDirection = swing ? swing.angle : direction;
  const facing = Math.cos(swingDirection) < 0 ? -1 : 1;
  const localAngle = Math.atan2(Math.sin(swingDirection), Math.cos(swingDirection) * facing);
  const sweep = swing ? (.5 - swing.time / .16) * 1.8 * facing : 0;

  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(facing, 1);
  ctx.globalAlpha = .48;
  pixel(ctx, ink, -9, -1, 19, 3);
  pixel(ctx, ink, -6, 2, 13);
  ctx.globalAlpha = 1;
  legs(ctx, stride);
  ctx.translate(0, Math.abs(stride) === 2 ? -1 : 0);
  jacket(ctx, player.hurt > .57);
  head(ctx);
  arm(ctx, player.slot, stride, localAngle + sweep, recoil);
  ctx.restore();
}

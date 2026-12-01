const ink = '#302820';
const shadow = '#211e27';
const bootLeather = '#67432d';
const pants = '#a99a73';
const pantsShade = '#71664d';
const pantsLight = '#d6c097';
const sleeveDark = '#272d37';
const sleeve = '#697a94';
const sleeveLight = '#92a4bf';
const shade = '#a44f3a';
const skin = '#da7053';
const light = '#f08462';

const portraitPalette = {
  O: '#361b14', D: '#54281c', R: '#793622', A: '#9a462d', H: '#c66342',
  S: shade, F: skin, L: light, W: '#f2e8d8', E: '#443c30',
};

const headSprite = [
  '.....O.OO.O....',
  '....ODRDRDODOO.',
  '...ODRAARHAARDO',
  '.OODARRHAARDRO.',
  'ODRAARDARAHARDO',
  '.ODARDARRDDARDO',
  '..ODADODDFDOADO',
  '.ODADOFOOWFO.O.',
  '..ODDOF.WEFO...',
  '...OOOSFWEFO...',
  '....ODSLFLFFO..',
  '......OSFFFO...',
];

function pixel(ctx, color, x, y, width, height = 1) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, width, height);
}

function boot(ctx, x, lift, front) {
  const y = -lift;
  pixel(ctx, ink, x, y - 5, 5, 6);
  pixel(ctx, front ? bootLeather : '#52402e', x + 1, y - 4, 3, 2);
  pixel(ctx, bootLeather, x + 1, y - 2, 6, 2);
  pixel(ctx, '#9b6943', x + 4, y - 2, 2);
  pixel(ctx, ink, x, y, 7);
}

function legs(ctx, stride) {
  const front = 1 + stride;
  const back = -5 - stride;
  const frontLift = Math.max(0, -stride);
  const backLift = Math.max(0, stride);
  pixel(ctx, ink, back, -10, 6, 8);
  pixel(ctx, pantsShade, back + 1, -9, 4, 6);
  pixel(ctx, pants, back + 2, -8, 2, 4);
  pixel(ctx, ink, front, -10, 6, 7);
  pixel(ctx, pants, front + 1, -9, 4, 6);
  pixel(ctx, pantsLight, front + 2, -9, 2, 3);
  pixel(ctx, pantsShade, front + 3, -5, 2);
  boot(ctx, back - 1, backLift, false);
  boot(ctx, front, frontLift, true);
}

function vest(ctx, hurt) {
  // A tapered shirt and vest sit above the belt and both legs.
  pixel(ctx, shadow, -4, -23, 9, 2);
  pixel(ctx, shadow, -7, -21, 14, 7);
  pixel(ctx, shadow, -6, -14, 12, 5);
  pixel(ctx, sleeveDark, -6, -20, 10, 5);
  pixel(ctx, sleeve, -6, -20, 4, 5);
  pixel(ctx, sleeveLight, -5, -20, 2, 4);
  pixel(ctx, shade, -6, -15, 3, 4);
  pixel(ctx, skin, -5, -15, 2, 3);

  pixel(ctx, '#555142', -3, -21, 8, 10);
  pixel(ctx, hurt ? '#c4987d' : '#77725b', -2, -20, 6, 8);
  pixel(ctx, '#9d977d', -2, -21, 6, 2);
  pixel(ctx, '#918b73', -2, -18, 2, 5);
  pixel(ctx, '#515042', 0, -18, 1, 6);
  pixel(ctx, '#a49c81', 2, -18, 2, 3);
  pixel(ctx, '#aba48b', 1, -15, 3);
  pixel(ctx, '#5c5746', 1, -14, 3, 2);
  pixel(ctx, ink, -4, -11, 9, 2);
  pixel(ctx, '#b6ab8f', 0, -11, 2, 2);
}

function head(ctx) {
  headSprite.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const color = portraitPalette[row[x]];
      if (color) pixel(ctx, color, x - 9, y - 34, 1);
    }
  });
  pixel(ctx, '#43271d', -2, -22, 6, 1);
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

function limb(ctx, from, to, color, thickness) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy))));
  const offset = Math.floor(thickness / 2);
  for (let i = 0; i <= steps; i++) {
    const x = Math.round(from.x + dx * i / steps) - offset;
    const y = Math.round(from.y + dy * i / steps) - offset;
    pixel(ctx, color, x, y, thickness, thickness);
  }
}

function arm(ctx, slot, stride, angle, recoil) {
  const shoulder = { x: 4, y: -19 };
  const armed = slot < 2;
  const reach = recoil ? 10 : 13;
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  const elbow = armed
    ? { x: shoulder.x + dx * 6, y: shoulder.y + dy * 6 + 2 }
    : { x: shoulder.x + 1, y: -14 };
  const wrist = armed
    ? { x: shoulder.x + dx * reach, y: shoulder.y + dy * reach + 2 }
    : { x: shoulder.x + Math.sign(stride) * 2 + 1, y: -10 };

  limb(ctx, shoulder, elbow, shadow, 5);
  limb(ctx, elbow, wrist, shadow, 4);
  limb(ctx, shoulder, elbow, sleeve, 3);
  limb(ctx, elbow, wrist, skin, 2);
  pixel(ctx, sleeveLight, shoulder.x - 1, shoulder.y - 1, 3);
  pixel(ctx, light, Math.round(wrist.x) - 1, Math.round(wrist.y) - 1, 2);
  if (!armed) return;

  ctx.save();
  ctx.translate(Math.round(wrist.x), Math.round(wrist.y));
  ctx.rotate(angle);
  if (slot === 0) {
    ctx.translate(0, 2);
    pistol(ctx, -2);
  } else {
    machete(ctx, -1);
  }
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
  pixel(ctx, shadow, -9, -1, 19, 3);
  pixel(ctx, shadow, -6, 2, 13);
  ctx.globalAlpha = 1;
  legs(ctx, stride);
  ctx.translate(0, Math.abs(stride) === 2 ? -1 : 0);
  vest(ctx, player.hurt > .57);
  arm(ctx, player.slot, stride, localAngle + sweep, recoil);
  head(ctx);
  ctx.restore();
}

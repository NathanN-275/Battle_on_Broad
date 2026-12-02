const ink = '#201b2b';
const shadow = '#282339';
const bootLeather = '#654054';
const pants = '#4d6880';
const pantsShade = '#343d58';
const pantsLight = '#738083';
const sleeveDark = '#61304d';
const sleeve = '#8e4c4b';
const sleeveLight = '#c18369';
const shade = '#98574e';
const skin = '#ce8663';
const light = '#dca77f';

const portraitPalette = {
  O: ink, D: '#3d2941', H: '#624152', T: '#8c5b58',
  S: shade, F: skin, L: light, W: '#ffe4b4', E: '#312439',
  R: '#aa4354', C: '#c47a63',
};

// Side profile with an undercut, a red headband, and stubble.
const headSprite = [
  '....OOOOOO....',
  '..OODHHHHDO...',
  '.ODHHHTHHTDO..',
  '.ODHTHHHHDHO..',
  '.ODHHDDDDDDO..',
  '.OCCCRRRCCRO..',
  'ORRRDDSSFFFO..',
  '.ODDOFSFEEFO..',
  '..ODOLFSLFFLO.',
  '..OOOSFSFFFLO.',
  '....ODSSFDOO..',
  '.....ODDSFO...',
  '.....OSFFO....',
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
  pixel(ctx, '#a47570', x + 4, y - 2, 2);
  pixel(ctx, '#c4a087', x + 2, y - 4, 2);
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
  pixel(ctx, '#b5a38a', front + 2, -6, 2);
  boot(ctx, back - 1, backLift, false);
  boot(ctx, front, frontLift, true);
}

function vest(ctx, hurt) {
  // Backpack sits behind the rolled sleeves and the canvas jacket.
  pixel(ctx, ink, -9, -22, 7, 14);
  pixel(ctx, '#455568', -8, -21, 5, 11);
  pixel(ctx, '#758789', -8, -21, 3, 3);
  pixel(ctx, '#b5ab88', -8, -18, 3);
  pixel(ctx, '#293348', -8, -14, 4, 2);

  pixel(ctx, shadow, -5, -23, 10, 2);
  pixel(ctx, shadow, -7, -21, 14, 8);
  pixel(ctx, shadow, -6, -13, 12, 4);
  pixel(ctx, sleeveDark, -6, -20, 12, 8);
  pixel(ctx, hurt ? '#ffb793' : sleeve, -5, -21, 10, 10);
  pixel(ctx, sleeveLight, -5, -20, 3, 4);
  pixel(ctx, '#71384c', -5, -15, 9, 3);
  pixel(ctx, '#eab975', -2, -21, 5, 2);
  pixel(ctx, '#f9d58e', -2, -22, 5);
  pixel(ctx, '#583849', -2, -19, 2, 7);
  pixel(ctx, '#d58d65', -2, -18, 1, 5);
  pixel(ctx, '#e4b681', 2, -15, 3, 2);
  pixel(ctx, '#774757', 2, -14, 3);
  pixel(ctx, ink, -5, -11, 10, 2);
  pixel(ctx, '#deb97f', 1, -11, 2, 2);
}

function head(ctx) {
  headSprite.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const color = portraitPalette[row[x]];
      if (color) pixel(ctx, color, x - 8, y - 35, 1);
    }
  });
  pixel(ctx, shade, -2, -23, 5);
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
  const upperAngle = armed ? angle + (recoil ? 1.2 : .73) : 1.55 - stride * .12;
  const foreAngle = armed ? angle - .25 : 1.26 - stride * .15;
  const elbow = {
    x: shoulder.x + Math.cos(upperAngle) * 6,
    y: shoulder.y + Math.sin(upperAngle) * 6,
  };
  const wrist = {
    x: elbow.x + Math.cos(foreAngle) * 6,
    y: elbow.y + Math.sin(foreAngle) * 6,
  };
  const cuff = {
    x: elbow.x + Math.cos(foreAngle) * 2,
    y: elbow.y + Math.sin(foreAngle) * 2,
  };

  limb(ctx, shoulder, elbow, ink, 5);
  limb(ctx, elbow, wrist, ink, 4);
  limb(ctx, elbow, wrist, shade, 3);
  limb(ctx, cuff, wrist, skin, 2);
  limb(ctx, shoulder, elbow, sleeveDark, 4);
  limb(ctx, shoulder, elbow, sleeve, 3);
  limb(ctx, elbow, cuff, '#a46c5e', 3);
  pixel(ctx, sleeveLight, shoulder.x - 1, shoulder.y - 1, 2);
  const handX = Math.round(wrist.x);
  const handY = Math.round(wrist.y);
  pixel(ctx, ink, handX - 2, handY - 2, 5, 5);
  pixel(ctx, '#50414a', handX - 1, handY - 1, 3, 3);
  pixel(ctx, skin, handX, handY - 1, 2);
  if (!armed) return;

  ctx.save();
  ctx.translate(handX, handY);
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
  const armAngle = swing || player.slot !== 1 ? localAngle + sweep : localAngle * .45 + .65;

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
  arm(ctx, player.slot, stride, armAngle, recoil);
  head(ctx);
  ctx.restore();
}

import { VIEW, interaction, objectiveDone } from './game.mjs';

const palettes = [
  ['#322840', '#ad5d60', '#574259', '#333447'],
  ['#292e4a', '#78678d', '#444866', '#34384b'],
  ['#392b45', '#b66f72', '#624252', '#373347'],
  ['#272b43', '#8b536a', '#484059', '#333343'],
  ['#283541', '#ae7868', '#4f5260', '#373b47'],
];
const block = (ctx, color, x, y, w, h) => {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
};

function building(ctx, x, base, w, h, color, spacing = 12) {
  const top = base - h;
  block(ctx, '#242032', x - 2, top - 3, w + 4, h + 3);
  block(ctx, color, x, top, w, h);
  block(ctx, '#806077', x, top, 3, h);
  for (let y = top + 8; y < base - 6; y += 11) {
    for (let col = 7; col < w - 5; col += spacing) {
      block(ctx, (col + y) % 4 ? '#30293d' : '#d79872', x + col, y, 5, 5);
    }
  }
}

function train(ctx, x, y, color, width) {
  block(ctx, '#191c2b', x - 2, y + 21, width + 4, 5);
  block(ctx, color, x, y, width, 22);
  block(ctx, '#ede0c8', x, y + 12, width, 3);
  for (let col = 5; col < width - 8; col += 15) block(ctx, '#282941', x + col, y + 4, 9, 7);
}

function landmark(ctx, scene, x, color) {
  switch (scene) {
    case 'yard':
      train(ctx, x, 111, '#b75e61', 142);
      block(ctx, '#363246', x + 107, 95, 71, 7);
      block(ctx, '#4b4153', x + 119, 102, 4, 33);
      break;
    case 'terminal':
      for (let i = 0; i < 3; i++) {
        const bay = x + 64 * i;
        block(ctx, '#a57472', bay, 99, 57, 5);
        block(ctx, '#483a50', bay + 3, 104, 4, 30);
        train(ctx, bay + 8, 111, '#877b89', 40);
      }
      break;
    case 'morgan':
      building(ctx, x + 12, 134, 43, 67, '#944e65', 9);
      building(ctx, x + 50, 134, 57, 118, '#9b5261', 9);
      block(ctx, '#d78c80', x + 79, 19, 4, 115);
      building(ctx, x + 107, 134, 52, 37, '#754658');
      break;
    case 'cityhall':
      building(ctx, x, 134, 166, 50, '#9a797f', 15);
      building(ctx, x + 63, 134, 36, 88, '#9a797f', 13);
      block(ctx, '#a9898a', x + 70, 32, 22, 16);
      block(ctx, '#c09a8a', x + 77, 23, 8, 11);
      block(ctx, '#e6c5a3', x + 77, 54, 8, 8);
      break;
    case 'stadium':
      for (let i = 0; i < 4; i++) block(ctx, '#524459', x + i * 6, 85 + i * 12, 180 - i * 12, 12);
      for (let i = 0; i < 12; i++) block(ctx, '#aa827d', x + 15 + i * 13, 100, 4, 23);
      for (const offset of [22, 151]) {
        block(ctx, '#6f6277', x + offset, 59, 3, 30);
        block(ctx, '#e6c5a3', x + offset - 7, 55, 16, 5);
      }
      break;
    case 'park':
      for (let i = 0; i < 7; i++) {
        const tree = x + i * 25;
        block(ctx, '#554052', tree + 9, 101, 5, 34);
        block(ctx, '#384b4b', tree, 90 - i % 3 * 6, 23, 25);
        block(ctx, '#516057', tree + 4, 84 - i % 3 * 6, 14, 13);
      }
      break;
    case 'tower':
      building(ctx, x + 25, 134, 67, 95, color);
      building(ctx, x + 92, 134, 67, 47, color);
      block(ctx, '#9f7480', x + 19, 37, 79, 7);
      break;
    case 'hospital':
    case 'warehouse':
      building(ctx, x, 134, 162, scene === 'hospital' ? 70 : 50, color, 15);
      block(ctx, '#ae8182', x, 86, 162, 3);
      break;
    case 'bridge':
      block(ctx, '#242132', x, 97, 180, 17);
      block(ctx, '#775365', x, 101, 180, 3);
      for (let i = 0; i < 5; i++) block(ctx, '#4e414f', x + 8 + i * 40, 113, 7, 23);
      break;
    case 'trolley':
      train(ctx, x + 38, 111, '#789b82', 99);
      block(ctx, '#42394f', x, 95, 180, 2);
      block(ctx, '#54445b', x + 95, 97, 2, 14);
      break;
    default:
      for (let i = 0; i < 5; i++) {
        const col = x + i * 34;
        building(ctx, col, 134, 31, 32 + i % 3 * 9, color, 10);
        if (scene === 'shops') block(ctx, '#a86d69', col, 118, 31, 5);
        if (scene === 'crossing' || scene === 'stairs') block(ctx, '#393246', col, 124, 20, 10);
      }
  }
}

function backdrop(ctx, game) {
  const { camera, station } = game;
  const [sky, sunset, brick, street] = palettes[station.index % palettes.length];
  block(ctx, sky, 0, 0, 480, 252);
  for (let y = 27; y < 115; y += 8) {
    ctx.globalAlpha = (y - 20) / 120;
    block(ctx, sunset, 0, y, 480, 8);
  }
  ctx.globalAlpha = 1;
  block(ctx, '#ffc681', 357, 35, 24, 23);
  block(ctx, '#ffda9d', 361, 31, 16, 31);
  for (let i = 0; i < 27; i++) {
    const x = i * 32 - camera * .19;
    const h = 14 + (i * 41 + station.index * 19) % 49;
    block(ctx, '#46384f', x, 131 - h, 28 + i % 3 * 5, h);
    block(ctx, '#554055', x + 5, 127 - h, 14, 4);
  }
  for (let i = 0; i < 15; i++) {
    const x = i * 58 - camera * .55;
    const h = 22 + (i * 13 + station.index * 7) % 33;
    building(ctx, x, 134, 53, h, brick);
  }
  landmark(ctx, station.scenery, 103 - camera * .47, brick);
  block(ctx, '#594657', 0, 134, 480, 13);
  block(ctx, '#ad7777', 0, 145, 480, 2);
  block(ctx, street, 0, 147, 480, 92);
  block(ctx, '#4f4051', 0, 181, 480, 1);
  block(ctx, '#504054', 0, 216, 480, 1);
  for (let i = 0; i < 29; i++) {
    const x = i * 35 - camera;
    block(ctx, '#8d665f', x, 198, 15, 2);
    block(ctx, '#42384c', x + 12, 153 + (i * 37) % 80, 6, 1);
    block(ctx, '#7b5d64', x, 140, 1, 4);
  }
  block(ctx, '#956b70', 0, 238, 480, 2);
  block(ctx, '#4e3c50', 0, 240, 480, 12);
}

function actor(ctx, entity, x, y, time, player) {
  const stride = Math.floor(time * 9) % 2;
  const step = player && !entity.moving ? 0 : stride * 3;
  const size = entity.kind === 'brute' ? 3 : 0;
  const skin = player ? '#dca581' : entity.kind === 'runner' ? '#d7ae65' : '#a9c380';
  const coat = player ? '#e79554' : entity.kind === 'brute' ? '#935b7d' : '#657f71';
  const dir = entity.facing;
  block(ctx, '#191927', x - 9 - size, y - 2, 18 + size * 2, 4);
  block(ctx, '#232130', x - 7 - size, y - 23 - size, 14 + size * 2, 19 + size);
  block(ctx, '#282839', x - 6, y - 7, 5, 7 + step);
  block(ctx, '#393247', x + 2, y - 8, 5, 8 - step);
  block(ctx, entity.hurt > .05 ? '#ffe2bd' : coat, x - 6 - size, y - 16 - size, 12 + size * 2, 10 + size);
  block(ctx, skin, x - 4 - size, y - 24 - size, 8 + size * 2, 8 + size);
  block(ctx, player ? '#614052' : '#576c5a', x - 5 - size, y - 25 - size, 10 + size * 2, 3);
  block(ctx, '#242031', x + dir * 2, y - 21, 2, 2);
  block(ctx, coat, x + dir * 7 - 2, y - 15, 5, 4);
  block(ctx, player && entity.slot === 0 ? '#c4b5ba' : skin, x + dir * 10 - 2, y - 14, 5, 3);
  if (player && entity.slot === 1) block(ctx, '#e2dade', x + dir * 12 - 2, y - 19, 4, 9);
}

export function draw(ctx, game, aim, keyLabel) {
  backdrop(ctx, game);
  const { station, camera } = game;
  const ready = objectiveDone(game);
  const { exit, objective } = station;
  const props = station.obstacles.map((o) => ({
    y: o.y + o.h,
    paint: () => {
      block(ctx, '#282536', o.x - camera, o.y - 4, o.w, o.h + 4);
      block(ctx, '#8a6369', o.x - camera, o.y - 4, o.w, 4);
      for (let i = 4; i < o.w - 4; i += 8) block(ctx, '#d08b61', o.x + i - camera, o.y + 3, 4, 3);
    },
  }));
  const gateX = exit.x - camera;
  props.push({ y: exit.y, paint: () => {
    block(ctx, '#252233', gateX - 14, exit.y - 29, 28, 31);
    block(ctx, ready ? '#a8de82' : '#e28367', gateX - 12, exit.y - 28, 24, 6);
    for (let i = -8; i <= 8; i += 4) block(ctx, ready ? '#46695b' : '#684854', gateX + i, exit.y - 20, 2, 20);
    label(ctx, 'EXIT', gateX, exit.y - 35);
  } });
  if (objective.type === 'task' && !game.taskDone) {
    props.push({ y: objective.y, paint: () => {
      const x = objective.x - camera;
      block(ctx, '#211e31', x - 6, objective.y - 15, 12, 17);
      block(ctx, '#ffbc63', x - 4, objective.y - 13, 8, 5);
      label(ctx, 'PANEL', x, objective.y - 20);
    } });
  }
  for (const zombie of game.zombies) props.push({ y: zombie.y, paint: () => actor(ctx, zombie, zombie.x - camera, zombie.y, game.time, false) });
  props.push({ y: game.player.y, paint: () => actor(ctx, game.player, game.player.x - camera, game.player.y, game.time, true) });
  props.sort((a, b) => a.y - b.y).forEach((prop) => prop.paint());
  for (const effect of game.effects) {
    const x = effect.x - camera;
    ctx.strokeStyle = effect.pistol ? '#fff2a4' : '#ffe4bd';
    ctx.lineWidth = effect.pistol ? 1 : 3;
    ctx.beginPath();
    if (effect.pistol) {
      ctx.moveTo(x, effect.y);
      ctx.lineTo(x + Math.cos(effect.angle) * effect.reach, effect.y + Math.sin(effect.angle) * effect.reach);
    } else {
      ctx.arc(x, effect.y, 27, effect.angle - .68, effect.angle + .68);
    }
    ctx.stroke();
  }
  const action = interaction(game);
  if (action && game.phase === 'playing') {
    label(ctx, action === 'locked' ? 'COMPLETE OBJECTIVE' : '[' + keyLabel + '] ' + (action === 'task' ? 'USE PANEL' : 'TAKE EXIT'),
      Math.max(65, Math.min(VIEW.width - 65, game.player.x - camera)), game.player.y - 36);
  }
  if (aim && game.phase === 'playing') {
    block(ctx, '#ffd49d', aim.x - 5, aim.y, 3, 1);
    block(ctx, '#ffd49d', aim.x + 3, aim.y, 3, 1);
    block(ctx, '#ffd49d', aim.x, aim.y - 5, 1, 3);
    block(ctx, '#ffd49d', aim.x, aim.y + 3, 1, 3);
  }
}

function label(ctx, value, x, y) {
  ctx.font = 'bold 8px monospace';
  ctx.textAlign = 'center';
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#211924';
  ctx.strokeText(value, Math.round(x), Math.round(y));
  ctx.fillStyle = '#ffe4c4';
  ctx.fillText(value, Math.round(x), Math.round(y));
}

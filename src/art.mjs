import { EXPLODER_RADIUS, NUKE_FLASH_TIME, VIEW, interaction, objectiveDone } from './game.mjs';
import { powerUps } from './power-ups.mjs';
import { drawPlayer } from './player-art.mjs';
import { drawZombie } from './character-sprites.mjs';
import { paintItem } from './items.mjs';
import { drawStreetObstacle } from './street-art.mjs';
import { perks } from './perks.mjs';

const palettes = [
  ['#322840', '#ad5d60', '#574259', '#333447'],
  ['#292e4a', '#78678d', '#444866', '#34384b'],
  ['#392b45', '#b66f72', '#624252', '#373347'],
  ['#272b43', '#8b536a', '#484059', '#333343'],
  ['#283541', '#ae7868', '#4f5260', '#373b47'],
];
const daylightPalettes = [
  ['#72b6d2', '#e4c498', '#a37669', '#72747c'],
  ['#82bfd8', '#e3d3a7', '#9d8276', '#747582'],
  ['#8fc6da', '#d7dec2', '#b6917b', '#7a767d'],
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
  block(ctx, '#b78c81', x, top, w, 2);
  block(ctx, '#d1a08c', x + 1, top, w - 2, 1);
  block(ctx, '#453548', x + 1, top + 3, w - 2, 2);
  block(ctx, '#312638', x + w - 2, top + 5, 2, h - 5);
  block(ctx, '#403140', x, base - 4, w, 4);
  for (let row = 5; row < h; row += 6) {
    ctx.globalAlpha = .23;
    block(ctx, '#2d2234', x + 3, top + row, w - 3, 1);
    for (let col = 5 + row % 3; col < w - 2; col += 9) block(ctx, '#2d2234', x + col, top + row - 3, 1, 3);
  }
  ctx.globalAlpha = 1;
  for (let y = top + 8; y < base - 6; y += 11) {
    for (let col = 7; col < w - 5; col += spacing) {
      const lit = (col + y) % 4 === 0;
      block(ctx, '#352839', x + col - 1, y - 1, 7, 7);
      block(ctx, lit ? '#dd9d76' : '#444759', x + col, y, 5, 5);
      block(ctx, lit ? '#f2c18c' : '#767f8f', x + col, y, 2, 2);
      block(ctx, lit ? '#86566a' : '#333344', x + col + 2, y, 1, 5);
      block(ctx, '#c29183', x + col - 1, y + 5, 7, 1);
    }
  }
}

function train(ctx, x, y, color, width) {
  block(ctx, '#191c2b', x - 2, y + 21, width + 4, 5);
  block(ctx, color, x, y, width, 22);
  block(ctx, '#ede0c8', x, y + 12, width, 3);
  block(ctx, '#ceabb0', x, y, width, 2);
  for (let col = 5; col < width - 8; col += 15) {
    block(ctx, '#282941', x + col, y + 4, 9, 7);
    block(ctx, '#758396', x + col + 1, y + 5, 6, 2);
    block(ctx, '#543b51', x + col + 2, y + 16, 1, 5);
  }
  block(ctx, '#ffd39a', x + width - 4, y + 17, 3, 2);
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

function backdrop(ctx, game, label) {
  const { camera, station } = game;
  const { width, height } = VIEW;
  const colors = station.daylight ? daylightPalettes : palettes;
  const [sky, horizon, brick, street] = colors[station.index % colors.length];
  block(ctx, sky, 0, 0, width, height);
  for (let y = 27; y < 115; y += 8) {
    ctx.globalAlpha = (y - 20) / 120;
    block(ctx, horizon, 0, y, width, 8);
  }
  ctx.globalAlpha = 1;
  if (station.daylight) {
    block(ctx, '#fff1bf', width - 125, 28, 22, 19);
    block(ctx, '#fff1bf', width - 121, 24, 14, 27);
    for (let i = 0; i < Math.ceil(width / 91) + 1; i++) {
      const x = i * 91 - camera * .1;
      const y = 26 + i % 3 * 15;
      block(ctx, '#c1dfdf', x, y, 36, 5);
      block(ctx, '#deece6', x + 8, y - 4, 18, 5);
      block(ctx, '#adced4', x + 4, y + 5, 23, 2);
    }
  } else {
    block(ctx, '#ffc681', width - 123, 35, 24, 23);
    block(ctx, '#ffda9d', width - 119, 31, 16, 31);
    for (let i = 0; i < Math.ceil(width / 18); i++) {
      block(ctx, i % 3 ? '#a37691' : '#eed0c0', (i * 83 + 31) % width, 12 + (i * 17) % 53, 1 + i % 2, 1);
    }
  }
  for (let i = 0; i < 27; i++) {
    const x = i * 32 - camera * .19;
    const h = 14 + (i * 41 + station.index * 19) % 49;
    block(ctx, station.daylight ? '#7795a3' : '#46384f', x, 131 - h, 28 + i % 3 * 5, h);
    block(ctx, station.daylight ? '#8ba8ae' : '#554055', x + 5, 127 - h, 14, 4);
  }
  for (let i = 0; i < 15; i++) {
    const x = i * 58 - camera * .55;
    const h = 22 + (i * 13 + station.index * 7) % 33;
    building(ctx, x, 134, 53, h, brick);
  }
  landmark(ctx, station.scenery, 103 - camera * .47, brick);
  block(ctx, '#594657', 0, 134, width, 13);
  block(ctx, '#ad7777', 0, 145, width, 2);
  block(ctx, street, 0, 147, width, 92);
  block(ctx, '#4f4051', 0, 181, width, 1);
  block(ctx, '#504054', 0, 216, width, 1);
  for (let i = 0; i < 29; i++) {
    const x = i * 35 - camera;
    block(ctx, '#8d665f', x, 198, 15, 2);
    block(ctx, '#42384c', x + 12, 153 + (i * 37) % 80, 6, 1);
    block(ctx, '#7b5d64', x, 140, 1, 4);
  }
  for (let i = 0; i < 22; i++) {
    const x = i * 43 - camera;
    const y = 157 + (i * 29) % 73;
    // Cracked asphalt and scattered brick catch the light along one edge.
    block(ctx, '#302b3c', x, y, 7, 1);
    block(ctx, '#302b3c', x + 6, y + 1, 5, 1);
    block(ctx, '#302b3c', x + 9, y + 2, 3, 1);
    block(ctx, station.daylight ? '#969099' : '#554858', x + 1, y + 1, 5, 1);
    block(ctx, '#68505a', x + 18, y + 3, 4, 2);
    block(ctx, '#936865', x + 19, y + 3, 2, 1);
  }
  for (let i = 0; i < 42; i++) {
    const x = i * 23 - camera;
    block(ctx, '#453646', x, 139, 1, 6);
    block(ctx, '#76606a', x + 1, 140, 1, 5);
    block(ctx, '#67515f', x + 6, 137, 13, 1);
  }
  for (let i = 0; i < 55; i++) {
    const x = i * 17 - camera + (i * 7) % 11;
    const y = 149 + (i * 23) % 87;
    block(ctx, station.daylight ? '#86838a' : '#4a4051', x, y, 2 + i % 6, 1);
  }
  for (let i = 0; i < 7; i++) {
    const x = 51 + i * 139 - camera;
    block(ctx, '#272a39', x, 112, 2, 34);
    block(ctx, '#272a39', x, 111, 9, 2);
    block(ctx, station.daylight ? '#c2c4bc' : '#ffd095', x + 6, 113, 4, 2);
    block(ctx, '#645465', x + 1, 118, 1, 25);
    block(ctx, '#383241', x - 2, 143, 6, 3);
  }
  const entrance = 25 - camera;
  block(ctx, '#282837', entrance, 126, 46, 20);
  block(ctx, '#443c4c', entrance + 3, 132, 40, 13);
  for (let step = 0; step < 4; step++) block(ctx, '#766775', entrance + 5 + step * 2, 136 + step * 2, 36 - step * 4, 1);
  for (const offset of [1, 9, 35, 43]) {
    block(ctx, '#302533', entrance + offset, 128, 3, 17);
    block(ctx, '#92707b', entrance + offset, 129, 1, 14);
  }
  block(ctx, '#e9a06b', entrance, 125, 46, 4);
  block(ctx, '#ffcb8e', entrance + 1, 125, 44, 1);
  label('B LINE', entrance + 23, 121);
  block(ctx, '#956b70', 0, 238, width, 2);
  block(ctx, '#4e3c50', 0, 240, width, height - 240);
  for (let i = 0; i < 34; i++) block(ctx, '#645166', i * 27 - camera, 242 + i % 2 * 5, 22, 1);
}

function objectiveProps(ctx, game, label) {
  const { objective } = game.station;
  if (objective.type === 'quota' || objectiveDone(game)) return [];
  const x = objective.x - game.camera;
  const y = objective.y;
  const props = [{
    y, paint: () => {
      if (objective.type === 'defend') {
        const { health, active, hurt } = game.generator;
        block(ctx, '#272536', x - 13, y - 15, 26, 16);
        block(ctx, hurt ? '#ec9475' : '#c27446', x - 11, y - 13, 22, 11);
        block(ctx, '#484254', x - 7, y - 15, 13, 12);
        for (let i = 0; i < 3; i++) block(ctx, '#9a8b83', x - 5, y - 13 + i * 3, 9, 1);
        block(ctx, active ? '#d4f28d' : '#ffb668', x + 7, y - 12, 2, 3);
        if (active) {
          block(ctx, '#282135', x - 13, y - 20, 26, 3);
          block(ctx, '#b1df80', x - 13, y - 20, Math.round(26 * health / 100), 3);
        }
        label('GENERATOR', x, y - 23);
      } else if (objective.type === 'assemble') {
        block(ctx, '#272536', x - 13, y - 12, 25, 5);
        block(ctx, '#b98769', x - 13, y - 13, 25, 2);
        block(ctx, '#746068', x - 11, y - 8, 3, 9);
        block(ctx, '#746068', x + 7, y - 8, 3, 9);
        block(ctx, '#d2ac94', x + 2, y - 16, 6, 2);
        label('WORKBENCH', x, y - 21);
      } else {
        block(ctx, '#211e31', x - 6, y - 15, 12, 17);
        block(ctx, '#ffbc63', x - 4, y - 13, 8, 5);
        block(ctx, '#7d6975', x - 4, y - 6, 8, 3);
        label('PANEL', x, y - 20);
      }
    },
  }];
  for (const part of objective.parts ?? []) {
    if (game.parts.has(part.name)) continue;
    props.push({
      y: part.y, paint: () => {
        const px = part.x - game.camera;
        const py = part.y - 7 - Math.floor(game.time * 4) % 3;
        block(ctx, '#272536', px - 7, part.y, 14, 2);
        block(ctx, '#342536', px - 5, py - 5, 10, 9);
        block(ctx, part.name === 'Fuse' ? '#f4d088' : '#d68867', px - 4, py - 4, 8, 7);
        block(ctx, '#544153', px - 2, py - 2, 4, 3);
        label(part.name.toUpperCase(), px, py - 9);
      },
    });
  }
  return props;
}

const perkLogos = {
  iron: ['#########', '#.......#', '#..###..#', '#..###..#', '#.#####.#', '.#.###.#.', '.#.....#.', '..#...#..', '...###...'],
  quick: ['.##..##..', '..##..##.', '...##..##', '....##..#', '.....##..', '....##..#', '...##..##', '..##..##.', '.##..##..'],
  twin: ['..#...#..', '.###.###.', '.###.###.', '.###.###.', '.###.###.', '.###.###.', '.###.###.', '.###.###.', '.###.###.'],
  cherry: ['...####..', '..#.#....', '.#...#...', '.#....#..', '###..###.', '###..###.', '.#.##.#..', '..###....', '...##....'],
  scavenger: ['#.......#', '##.....##', '###...###', '.##.#.##.', '..#####..', '...#####.', '...###...', '....#....', '...#.#...'],
  reserve: ['.....####', '....#.#.#', '...#.#.##', '..#.#.##.', '.#.#.##..', '#.#.##...', '##.##....', '####.....', '###......'],
};

function drawPerkMachine(ctx, game, { x, y, perk }) {
  x = Math.round(x - game.camera);
  const { color, light } = perks[perk];
  const owned = game.player.perks.has(perk);
  block(ctx, '#15172578', x - 17, y - 3, 34, 6);
  block(ctx, '#211b2b', x - 13, y - 34, 27, 34);
  block(ctx, color, x - 12, y - 33, 24, 30);
  block(ctx, light, x - 11, y - 33, 22, 2);
  block(ctx, '#251e32', x - 9, y - 28, 13, 14);
  for (const offset of [-8, -4, 0]) {
    block(ctx, light, x + offset, y - 25, 3, 8);
    block(ctx, color, x + offset + 1, y - 24, 2, 5);
  }
  block(ctx, '#211b2b', x + 6, y - 28, 4, 14);
  block(ctx, owned ? '#6e6573' : light, x + 7, y - 25, 2, 2);
  block(ctx, '#211b2b', x - 8, y - 11, 16, 6);
  block(ctx, '#5b5463', x - 6, y - 7, 12, 1);
  block(ctx, '#211b2b', x - 8, y - 48, 17, 13);
  block(ctx, '#211b2b', x - 6, y - 50, 13, 17);
  block(ctx, color, x - 6, y - 48, 13, 13);
  perkLogos[perk].forEach((row, dy) => {
    for (let dx = 0; dx < row.length; dx++) {
      if (row[dx] === '#') block(ctx, light, x + dx - 4, y + dy - 46, 1, 1);
    }
  });
}

function shopProps(ctx, game, label) {
  const props = game.shops.wall.map(({ x, y, weapon }) => ({ y, paint: () => {
    const screenX = Math.round(x - game.camera);
    block(ctx, '#211b2b', screenX - 25, y - 32, 51, 26);
    block(ctx, '#745762', screenX - 24, y - 31, 49, 24);
    block(ctx, '#4b4453', screenX - 22, y - 29, 45, 20);
    block(ctx, '#ac8273', screenX - 23, y - 30, 1, 21);
    paintItem(ctx, weapon, screenX, y - 19, 40, 17);
  } }));
  for (const machine of game.shops.perks) props.push({ y: machine.y, paint: () => drawPerkMachine(ctx, game, machine) });
  const box = game.shops.box;
  if (!box) return props;
  props.push({ y: box.y, paint: () => {
    const x = Math.round(box.x - game.camera);
    const y = box.y;
    const open = game.time < box.revealedUntil;
    block(ctx, '#282134', x - 19, y - 12, 38, 15);
    block(ctx, '#51436b', x - 18, y - 12, 36, 11);
    block(ctx, '#78678c', x - 17, y - 10, 34, 1);
    block(ctx, '#a38fb1', x - 15, y - 11, 3, 10);
    block(ctx, '#a38fb1', x + 12, y - 11, 3, 10);
    block(ctx, '#e8ba77', x - 2, y - 10, 4, 5);
    block(ctx, open ? '#d1a1f0' : '#654e78', x - 19, y - 17, 38, 5);
    if (open) paintItem(ctx, box.reward, x, y - 25, 32, 15);
    else label('MYSTERY BOX', x, y - 22);
  } });
  return props;
}

function drawThreats(ctx, game) {
  const { camera } = game;
  for (const pool of game.acidPools) {
    const x = Math.round(pool.x - camera);
    ctx.save();
    ctx.globalAlpha = Math.min(.8, pool.time * 2);
    ctx.fillStyle = '#50673b';
    ctx.strokeStyle = '#b4d46b';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(x, pool.y, pool.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    const bubble = Math.floor(game.time * 8) % 4;
    block(ctx, '#cde898', x - 7 + bubble * 4, pool.y - 3, 3, 2);
    block(ctx, '#8cb94c', x + 8 - bubble * 3, pool.y + 5, 2, 2);
    ctx.restore();
  }
  for (const zombie of game.zombies) {
    const x = zombie.x - camera;
    if (zombie.fuse || zombie.screamTime) {
      const radius = zombie.fuse ? EXPLODER_RADIUS : 23 - Math.floor(zombie.screamTime * 18);
      const color = zombie.fuse ? '#ff886e' : '#c5c8ff';
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 2]);
      ctx.beginPath();
      ctx.arc(x, zombie.y - (zombie.fuse ? 0 : 24), radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    if (zombie.pounce?.windup) {
      const { x: targetX, y } = zombie.pounce;
      block(ctx, '#eca083', targetX - camera - 6, y, 13, 1);
      block(ctx, '#eca083', targetX - camera, y - 4, 1, 9);
      ctx.save();
      ctx.strokeStyle = '#b67378';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.moveTo(x, zombie.y);
      ctx.lineTo(targetX - camera, y);
      ctx.stroke();
      ctx.restore();
    }
  }
}

const powerUpIcons = {
  maxAmmo: ['.#.#.#.', '#######', '#######', '#######', '#.#.#.#', '#######', '.#####.'],
  doublePoints: ['###.#.#', '..#..#.', '..#.#.#', '###....', '#......', '#......', '###....'],
  instaKill: ['.#####.', '#######', '#.#.#.#', '#.#.#.#', '#######', '..###..', '..#.#..'],
  nuke: ['...#...', '..###..', '.##.##.', '##.#.##', '.##.##.', '..###..', '...#...'],
};

export function paintPowerUpIcon(ctx, kind, x = 0, y = 0) {
  const left = Math.round(x);
  const top = Math.round(y);
  ctx.fillStyle = powerUps[kind].color;
  powerUpIcons[kind].forEach((row, dy) => {
    for (let dx = 0; dx < row.length; dx++) {
      if (row[dx] === '#') ctx.fillRect(left + dx, top + dy, 1, 1);
    }
  });
}

function drawDrops(ctx, game, label) {
  for (const drop of game.drops) {
    const x = drop.x - game.camera;
    if (x < -10 || x > VIEW.width + 10) continue;
    const y = drop.y - 3;
    if (Object.hasOwn(powerUps, drop.kind)) {
      const { color, name } = powerUps[drop.kind];
      const floatY = y - 8 + Math.round(Math.sin(game.time * 5) * 2);
      block(ctx, '#16172290', x - 6, drop.y - 1, 13, 3);
      block(ctx, color, x - 7, floatY - 7, 15, 15);
      block(ctx, '#211b2b', x - 6, floatY - 6, 13, 13);
      paintPowerUpIcon(ctx, drop.kind, x - 3, floatY - 3);
      label(name.toUpperCase(), x, floatY - 10);
      continue;
    }
    block(ctx, '#211b2b', x - 5, y - 5, 11, 8);
    if (drop.kind === 'points') {
      block(ctx, '#d6a14c', x - 4, y - 4, 9, 6);
      block(ctx, '#fff2ae', x - 1, y - 4, 3, 6);
    } else {
      for (const offset of [-3, 0, 3]) block(ctx, '#c4e577', x + offset, y - 4, 2, 6);
    }
  }
}

export function draw(ctx, labels, displayWidth, game, aim, keyLabel) {
  const scale = displayWidth / VIEW.width;
  labels.clearRect(0, 0, displayWidth, VIEW.height * scale);
  const label = (value, x, y, options) => paintLabel(labels, value, x, y, displayWidth, scale, options);
  backdrop(ctx, game, label);
  drawThreats(ctx, game);
  const { station, camera } = game;
  const ready = objectiveDone(game);
  const { exit } = station;
  const props = station.obstacles.map((obstacle) => ({
    y: obstacle.y + obstacle.h,
    paint: () => drawStreetObstacle(ctx, obstacle, camera, game.time),
  }));
  const gateX = exit.x - camera;
  props.push({ y: exit.y, paint: () => {
    block(ctx, '#252233', gateX - 14, exit.y - 29, 28, 31);
    block(ctx, ready ? '#a8de82' : '#e28367', gateX - 12, exit.y - 28, 24, 6);
    for (let i = -8; i <= 8; i += 4) block(ctx, ready ? '#46695b' : '#684854', gateX + i, exit.y - 20, 2, 20);
    label('EXIT', gateX, exit.y - 35);
  } });
  props.push(...objectiveProps(ctx, game, label));
  props.push(...shopProps(ctx, game, label));
  for (const zombie of game.zombies) {
    props.push({ y: zombie.y, paint: () => {
      const x = zombie.x - camera;
      drawZombie(ctx, zombie, x, game.time);
      if (zombie.stun > 0) {
        const sparkY = zombie.y - (zombie.height ?? 18);
        block(ctx, '#b8efff', x - 7, sparkY, 3, 1);
        block(ctx, '#f0c3ff', x + 6, sparkY - 4, 1, 3);
      }
    } });
  }
  for (const effect of game.effects) {
    if (effect.kind !== 'death') continue;
    const { zombie } = effect;
    props.push({ y: zombie.y, paint: () => drawZombie(ctx, zombie, zombie.x - camera, game.time, effect.time) });
  }
  const swing = game.effects.findLast((effect) => effect.kind === 'swing');
  const muzzle = game.effects.findLast((effect) => effect.kind === 'muzzle');
  props.push({
    y: game.player.y,
    paint: () => drawPlayer(ctx, game.player, game.player.x - camera, game.player.y, game.time, aim, swing, muzzle),
  });
  props.sort((a, b) => a.y - b.y).forEach((prop) => prop.paint());
  drawDrops(ctx, game, label);
  for (const bullet of game.bullets) {
    if (bullet.weapon.throwable) {
      paintItem(ctx, bullet.weapon, bullet.x - camera, bullet.y, 8, 8);
      continue;
    }
    ctx.save();
    ctx.translate(Math.round(bullet.x - camera), Math.round(bullet.y));
    ctx.rotate(Math.atan2(bullet.vy, bullet.vx));
    block(ctx, '#382b3b', -4, -2, 8, 4);
    block(ctx, '#e69a57', -3, -1, 5, 2);
    block(ctx, '#fff4c6', 2, -1, 1, 2);
    ctx.restore();
  }
  for (const effect of game.effects) {
    if (effect.kind === 'death' || effect.kind === 'muzzle') continue;
    const x = effect.x - camera;
    if (effect.kind === 'blast' || effect.kind === 'zombie-blast' || effect.kind === 'scream') {
      const { kind, time } = effect;
      const [color, duration, radius] = kind === 'scream' ? ['185, 197, 248', .4, 45]
        : kind === 'zombie-blast' ? ['255, 125, 105', .32, effect.radius] : ['255, 181, 114', .24, effect.radius];
      ctx.strokeStyle = `rgba(${color}, ${time / duration})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      const scale = kind === 'blast' ? 1 - time : 1 - .72 * time / duration;
      ctx.arc(x, effect.y, radius * scale, 0, Math.PI * 2);
      ctx.stroke();
    } else if (effect.kind === 'nuke') {
      const life = effect.time / NUKE_FLASH_TIME;
      const radius = 12 + (1 - life) * VIEW.width;
      ctx.save();
      ctx.globalAlpha = life * .18;
      block(ctx, powerUps.nuke.color, 0, 0, VIEW.width, VIEW.height);
      ctx.globalAlpha = life * .8;
      ctx.strokeStyle = '#ffe6bf';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(x, effect.y, radius, radius * .5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else if (effect.kind === 'shock') {
      ctx.save();
      ctx.globalAlpha = effect.time / .35;
      ctx.strokeStyle = '#b8efff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      const radius = effect.radius * (1 - 1.7 * effect.time);
      ctx.ellipse(x, effect.y, radius, radius * .68, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else if (effect.kind === 'swing') {
      ctx.strokeStyle = '#ffe4bd';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, effect.y, 27, effect.angle - .68, effect.angle + .68);
      ctx.stroke();
    } else {
      const spread = 2 + Math.floor((.18 - effect.time) * 40);
      block(ctx, '#ffb368', x - spread, effect.y, spread * 2 + 1, 1);
      block(ctx, '#ffe9b1', x, effect.y - spread, 1, spread * 2 + 1);
    }
  }
  for (const toss of game.throws) {
    const t = 1 - toss.time / toss.duration;
    const landing = toss.x - camera;
    const x = toss.fromX - camera + (toss.x - toss.fromX) * t;
    const y = toss.fromY + (toss.y - toss.fromY) * t - 96 * t * (1 - t);
    const warning = toss.acid ? '#c2df6d' : '#ad6655';
    block(ctx, warning, landing - 7, toss.y, 15, 1);
    block(ctx, warning, landing, toss.y - 3, 1, 7);
    block(ctx, '#272435', x - 3, y - 2, 7, 5);
    block(ctx, toss.acid ? '#b2dc59' : '#a28a7d', x - 2, y - 1, 4, 2);
  }
  const target = interaction(game);
  if (target && game.phase === 'playing') {
    const hint = target.action ? '[' + keyLabel + '] ' + target.label : target.label;
    const y = target.shop?.perk ? target.shop.y - 58 : game.player.y - 42;
    label(hint, game.player.x - camera, y, { prominent: true, detail: target.detail });
  }
  if (aim && game.phase === 'playing') {
    block(ctx, '#ffd49d', aim.x - 5, aim.y, 3, 1);
    block(ctx, '#ffd49d', aim.x + 3, aim.y, 3, 1);
    block(ctx, '#ffd49d', aim.x, aim.y - 5, 1, 3);
    block(ctx, '#ffd49d', aim.x, aim.y + 3, 1, 3);
  }
}

function paintLabel(ctx, value, x, y, width, scale, { prominent = false, detail } = {}) {
  if (x < 0 || x > VIEW.width) return;
  const size = Math.max(prominent ? 13 : 10, Math.round(scale * (prominent ? 10 : 8)));
  const titleFont = `700 ${size}px system-ui, sans-serif`;
  const detailSize = Math.max(12, Math.round(scale * 8));
  const detailFont = `500 ${detailSize}px system-ui, sans-serif`;
  ctx.font = titleFont;
  let textWidth = ctx.measureText(value).width;
  if (detail) {
    ctx.font = detailFont;
    textWidth = Math.max(textWidth, ctx.measureText(detail).width);
  }
  const padding = prominent ? 7 : 4;
  const boxWidth = Math.min(width - 8, Math.ceil(textWidth) + padding * 2);
  const sideMargin = boxWidth / 2 + 4;
  const center = Math.min(width - sideMargin, Math.max(sideMargin, x * scale));
  const height = size + 6 + (detail ? detailSize + 4 : 0);
  const top = Math.round(y * scale) - height;
  ctx.fillStyle = prominent ? '#151420f5' : '#16151fe6';
  ctx.fillRect(Math.round(center - boxWidth / 2), top, boxWidth, height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.font = titleFont;
  ctx.fillStyle = '#fff3df';
  ctx.fillText(value, center, top + 3, boxWidth - padding * 2);
  if (detail) {
    ctx.font = detailFont;
    ctx.fillStyle = '#e2dbe6';
    ctx.fillText(detail, center, top + size + 7, boxWidth - padding * 2);
  }
}

import { GENERATOR_HP, EXPLODER_RADIUS, NUKE_FLASH_TIME, STREET, VIEW, distance, interaction, objectiveDone } from './game.mjs';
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

const pixelGlyphs = {
  A: ['010', '101', '111', '101', '101'], B: ['110', '101', '110', '101', '110'],
  E: ['111', '100', '110', '100', '111'], G: ['011', '100', '101', '101', '011'],
  H: ['101', '101', '111', '101', '101'], M: ['101', '111', '111', '101', '101'],
  N: ['101', '111', '111', '111', '101'], O: ['111', '101', '101', '101', '111'],
  R: ['110', '101', '110', '101', '101'], S: ['011', '100', '010', '001', '110'],
  U: ['101', '101', '101', '101', '111'], V: ['101', '101', '101', '101', '010'],
  W: ['101', '101', '111', '111', '101'], Y: ['101', '101', '010', '010', '010'],
  '4': ['101', '101', '111', '001', '001'],
};

function pixelText(ctx, text, x, y, color, scale = 1) {
  ctx.fillStyle = color;
  let cursor = x;
  for (const char of text) {
    if (char === ' ') { cursor += 3 * scale; continue; }
    const glyph = pixelGlyphs[char];
    if (!glyph) continue;
    glyph.forEach((row, dy) => {
      for (let dx = 0; dx < row.length; dx++) {
        if (row[dx] === '1') ctx.fillRect(cursor + dx * scale, y + dy * scale, scale, scale);
      }
    });
    cursor += 4 * scale;
  }
}

function subwayStairs(ctx, x) {
  block(ctx, '#242232', x, 99, 52, 35);
  block(ctx, '#171b27', x + 4, 103, 44, 31);
  for (let step = 0; step < 7; step++) block(ctx, '#8b7275', x + 5 + step * 3, 109 + step * 3, 39 - step * 6, 2);
  block(ctx, '#181b28', x - 2, 95, 56, 4);
  block(ctx, '#c3a17e', x + 2, 95, 48, 1);
  for (const offset of [2, 8, 42, 48]) block(ctx, '#ae8b7c', x + offset, 98, 1, 34);
  block(ctx, '#242333', x + 10, 84, 31, 8);
  block(ctx, '#d7b184', x + 11, 85, 29, 5);
  pixelText(ctx, 'SUBWAY', x + 13, 86, '#383143');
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
    case 'logan':
      building(ctx, x + 63, 134, 92, 53, color, 16);
      subwayStairs(ctx, x + 4);
      break;
    case 'wyoming':
      building(ctx, x + 12, 134, 54, 46, color, 12);
      building(ctx, x + 128, 134, 48, 57, color, 11);
      subwayStairs(ctx, x + 73);
      block(ctx, '#343245', x + 3, 128, 190, 3);
      for (let i = 0; i < 6; i++) block(ctx, '#8e7775', x + 14 + i * 32, 129, 1, 5);
      break;
    case 'boulevard':
      building(ctx, x + 2, 134, 36, 47, color, 10);
      building(ctx, x + 158, 134, 39, 42, color, 11);
      block(ctx, '#393547', x + 40, 116, 112, 18);
      block(ctx, '#82756f', x + 40, 116, 112, 2);
      for (let lane = 0; lane < 4; lane++) block(ctx, '#c4aa82', x + 53 + lane * 27, 123, 13, 1);
      block(ctx, '#262538', x + 92, 83, 3, 33);
      block(ctx, '#c79e6d', x + 82, 82, 22, 7);
      block(ctx, '#e7b679', x + 85, 84, 3, 3);
      block(ctx, '#cf7470', x + 97, 84, 3, 3);
      break;
    case 'beury':
      building(ctx, x + 46, 134, 76, 111, '#8e5861', 12);
      block(ctx, '#a86667', x + 40, 50, 88, 5);
      block(ctx, '#bd7971', x + 49, 44, 70, 6);
      block(ctx, '#ce8c78', x + 59, 37, 50, 7);
      block(ctx, '#d79b7e', x + 68, 31, 32, 6);
      block(ctx, '#c88773', x + 78, 24, 12, 7);
      block(ctx, '#dfaa84', x + 81, 18, 6, 6);
      block(ctx, '#edb886', x + 47, 55, 2, 78);
      block(ctx, '#d37f75', x + 119, 55, 2, 78);
      block(ctx, '#be6470', x + 52, 95, 61, 13);
      pixelText(ctx, 'BONER 4EVER', x + 54, 99, '#ffe0a0', 2);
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
      building(ctx, x + 8, 134, 158, 77, '#b2a0a3', 16);
      for (let floor = 0; floor < 4; floor++) block(ctx, '#d2c3bd', x + 8, 72 + floor * 14, 158, 2);
      block(ctx, '#f0d8ba', x + 63, 58, 46, 17);
      block(ctx, '#a8585f', x + 80, 61, 12, 3);
      block(ctx, '#a8585f', x + 84, 57, 4, 11);
      break;
    case 'morgan':
      building(ctx, x + 31, 134, 95, 120, '#657d89', 13);
      block(ctx, '#d5d8ce', x + 28, 13, 101, 4);
      block(ctx, '#34414e', x + 54, 17, 48, 8);
      pixelText(ctx, 'MORGAN', x + 66, 19, '#e4d6bb');
      block(ctx, '#a5bdbe', x + 36, 19, 4, 112);
      block(ctx, '#a5bdbe', x + 117, 19, 4, 112);
      for (let floor = 0; floor < 10; floor++) {
        block(ctx, '#b6c7c4', x + 36, 24 + floor * 10, 84, 1);
        for (let col = 0; col < 5; col++) {
          block(ctx, floor % 3 === 0 ? '#b8d5d6' : '#506570', x + 42 + col * 15, 27 + floor * 10, 9, 6);
          block(ctx, '#d6c7b3', x + 40 + col * 15, 33 + floor * 10, 12, 1);
        }
      }
      block(ctx, '#e2d7c2', x + 75, 18, 4, 116);
      block(ctx, '#495866', x + 46, 116, 64, 18);
      break;
    case 'warehouse':
      building(ctx, x, 134, 162, 50, color, 15);
      block(ctx, '#ae8182', x, 86, 162, 3);
      break;
    case 'bridge':
      block(ctx, '#242132', x, 97, 180, 17);
      block(ctx, '#775365', x, 101, 180, 3);
      for (let i = 0; i < 5; i++) block(ctx, '#4e414f', x + 8 + i * 40, 113, 7, 23);
      break;
    case 'railbridge':
      building(ctx, x + 5, 134, 44, 48, color, 11);
      building(ctx, x + 149, 134, 42, 52, color, 11);
      block(ctx, '#252434', x + 37, 79, 127, 24);
      block(ctx, '#80646d', x + 37, 79, 127, 3);
      block(ctx, '#a1847d', x + 39, 84, 123, 2);
      for (let i = 0; i < 5; i++) {
        block(ctx, '#423949', x + 47 + i * 23, 88, 13, 15);
        block(ctx, '#252434', x + 52 + i * 23, 92, 3, 11);
      }
      block(ctx, '#d2ad82', x + 66, 72, 69, 5);
      break;
    case 'dauphin':
      for (let i = 0; i < 4; i++) {
        const home = x + i * 44;
        building(ctx, home, 134, 38, 59 + i % 2 * 7, i % 2 ? '#875968' : '#715465', 12);
        block(ctx, '#a87a76', home - 1, 130 - (i % 2) * 2, 40, 3);
        block(ctx, '#2c2837', home + 16, 120, 9, 14);
      }
      subwayStairs(ctx, x + 145);
      break;
    case 'trolley':
      train(ctx, x + 38, 111, '#789b82', 99);
      block(ctx, '#42394f', x, 95, 180, 2);
      block(ctx, '#54445b', x + 95, 97, 2, 14);
      break;
    case 'divine':
      building(ctx, x + 52, 134, 91, 117, '#c39168', 13);
      block(ctx, '#dfb47e', x + 46, 19, 103, 8);
      block(ctx, '#efc88b', x + 55, 26, 85, 4);
      block(ctx, '#f0d39c', x + 64, 31, 67, 3);
      block(ctx, '#493a44', x + 58, 38, 79, 2);
      for (let floor = 0; floor < 9; floor++) {
        const y = 43 + floor * 9;
        for (let col = 0; col < 5; col++) {
          const wx = x + 62 + col * 15;
          block(ctx, '#463845', wx, y, 9, 7);
          block(ctx, '#d4a47a', wx + 2, y + 2, 5, 4);
          block(ctx, '#4b3c48', wx + 3, y + 2, 1, 4);
        }
      }
      block(ctx, '#473943', x + 88, 116, 20, 18);
      block(ctx, '#eed4a1', x + 91, 118, 14, 2);
      break;
    case 'statebuilding':
      block(ctx, '#777d7c', x + 14, 48, 166, 86);
      block(ctx, '#a4a6a0', x + 14, 48, 166, 5);
      block(ctx, '#c3bda9', x + 14, 46, 166, 2);
      for (let floor = 0; floor < 6; floor++) {
        block(ctx, '#5a6268', x + 20, 60 + floor * 11, 154, 2);
        for (let col = 0; col < 10; col++) block(ctx, '#343f4a', x + 23 + col * 15, 64 + floor * 11, 8, 6);
      }
      block(ctx, '#353e48', x + 67, 117, 61, 17);
      block(ctx, '#bdad89', x + 76, 122, 44, 2);
      break;
    case 'underpass':
      block(ctx, '#2e3040', x + 1, 74, 197, 60);
      block(ctx, '#7d7475', x + 1, 74, 197, 7);
      block(ctx, '#a29a8b', x + 1, 72, 197, 2);
      block(ctx, '#202737', x + 12, 92, 174, 42);
      block(ctx, '#9a8f86', x + 12, 89, 174, 3);
      for (let i = 0; i < 6; i++) block(ctx, '#464650', x + 20 + i * 29, 84, 3, 6);
      for (let lane = 0; lane < 4; lane++) block(ctx, '#d2b07d', x + 36 + lane * 43, 113, 12, 2);
      break;
    case 'bellevue':
      building(ctx, x + 39, 134, 118, 83, '#89747a', 14);
      block(ctx, '#b6a096', x + 35, 47, 126, 6);
      block(ctx, '#c4ad9a', x + 41, 42, 114, 5);
      block(ctx, '#d2bc9e', x + 48, 36, 100, 6);
      block(ctx, '#d7c4a5', x + 61, 31, 73, 5);
      block(ctx, '#d9c5a6', x + 76, 26, 43, 5);
      block(ctx, '#d0b597', x + 92, 20, 14, 6);
      block(ctx, '#463a48', x + 88, 84, 20, 50);
      block(ctx, '#d8c4a0', x + 71, 58, 54, 3);
      block(ctx, '#d8c4a0', x + 71, 111, 54, 3);
      break;
    case 'avenuearts':
      for (let i = 0; i < 4; i++) {
        const shop = x + i * 45;
        building(ctx, shop, 134, 39, 56 + i % 2 * 16, i % 2 ? '#80606b' : '#665565', 11);
        block(ctx, '#d6a16f', shop + 3, 113, 33, 7);
        block(ctx, '#2d2938', shop + 5, 121, 29, 13);
        block(ctx, '#a57670', shop + 7, 123, 25, 2);
        block(ctx, '#d3b388', shop + 3, 134 - (56 + i % 2 * 16), 2, 12);
      }
      block(ctx, '#322f3d', x + 42, 128, 139, 2);
      block(ctx, '#d5ad7b', x + 50, 127, 125, 1);
      break;
    case 'southstairs':
      building(ctx, x + 6, 134, 56, 47, color, 12);
      building(ctx, x + 139, 134, 55, 51, color, 12);
      subwayStairs(ctx, x + 77);
      break;
    case 'tasker':
      for (let i = 0; i < 5; i++) {
        const shop = x + i * 37;
        building(ctx, shop, 134, 33, 38 + i % 3 * 7, i % 2 ? '#735565' : '#87616a', 11);
        block(ctx, '#372e3d', shop + 1, 119, 31, 5);
        block(ctx, ['#e8bd79', '#d89972', '#a7b27d'][i % 3], shop + 3, 120, 27, 3);
        block(ctx, '#342d3b', shop + 5, 125, 23, 9);
      }
      break;
    case 'snyder':
      building(ctx, x + 1, 134, 40, 51, color, 10);
      building(ctx, x + 157, 134, 42, 49, color, 10);
      subwayStairs(ctx, x + 73);
      block(ctx, '#342f3d', x + 1, 124, 198, 3);
      for (let lane = 0; lane < 5; lane++) block(ctx, '#c2a57c', x + 19 + lane * 35, 130, 17, 1);
      block(ctx, '#282737', x + 171, 91, 2, 36);
      block(ctx, '#cd7370', x + 163, 90, 16, 6);
      break;
    case 'marconi':
      for (let i = 0; i < 6; i++) {
        const tree = x + i * 34;
        block(ctx, '#54434b', tree + 9, 106, 4, 28);
        block(ctx, '#5d7767', tree, 90 - i % 3 * 4, 23, 21);
        block(ctx, '#7c9177', tree + 4, 85 - i % 3 * 4, 14, 9);
      }
      block(ctx, '#7a6b63', x - 1, 130, 201, 4);
      block(ctx, '#c0a77d', x - 1, 128, 201, 2);
      block(ctx, '#48424b', x + 91, 93, 15, 35);
      block(ctx, '#9f8b77', x + 84, 89, 29, 4);
      block(ctx, '#b29c83', x + 88, 84, 21, 5);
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
  const { width, height } = VIEW;
  const curb = STREET.bottom + 1;
  const roadDepth = curb - STREET.top;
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
  block(ctx, '#ad7777', 0, STREET.top - 2, width, 2);
  block(ctx, street, 0, STREET.top, width, roadDepth);
  block(ctx, '#4f4051', 0, STREET.top + Math.floor(roadDepth / 3), width, 1);
  block(ctx, '#504054', 0, STREET.top + Math.floor(roadDepth * 2 / 3), width, 1);
  for (let i = 0; i < 29; i++) {
    const x = i * 35 - camera;
    block(ctx, '#8d665f', x, STREET.top + Math.floor(roadDepth / 2), 15, 2);
    block(ctx, '#42384c', x + 12, STREET.top + 6 + (i * 37) % (roadDepth - 12), 6, 1);
    block(ctx, '#7b5d64', x, 140, 1, 4);
  }
  for (let i = 0; i < 22; i++) {
    const x = i * 43 - camera;
    const y = STREET.top + 10 + (i * 29) % (roadDepth - 18);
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
    const y = STREET.top + 2 + (i * 23) % (roadDepth - 5);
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
  block(ctx, '#956b70', 0, curb, width, 2);
  block(ctx, '#4e3c50', 0, curb + 2, width, height - curb - 2);
  for (let i = 0; i < 34; i++) block(ctx, '#645166', i * 27 - camera, curb + 4 + i % 2 * 5, 22, 1);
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
          block(ctx, '#b1df80', x - 13, y - 20, Math.round(26 * health / GENERATOR_HP), 3);
        }
        label('GENERATOR', objective, y - 23);
      } else if (objective.type === 'assemble') {
        block(ctx, '#272536', x - 13, y - 12, 25, 5);
        block(ctx, '#b98769', x - 13, y - 13, 25, 2);
        block(ctx, '#746068', x - 11, y - 8, 3, 9);
        block(ctx, '#746068', x + 7, y - 8, 3, 9);
        block(ctx, '#d2ac94', x + 2, y - 16, 6, 2);
        label('WORKBENCH', objective, y - 21);
      } else {
        block(ctx, '#211e31', x - 6, y - 15, 12, 17);
        block(ctx, '#ffbc63', x - 4, y - 13, 8, 5);
        block(ctx, '#7d6975', x - 4, y - 6, 8, 3);
        label('PANEL', objective, y - 20);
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
        label(part.name.toUpperCase(), part, py - 9);
      },
    });
  }
  return props;
}

function rescueProps(ctx, game, label) {
  const { rescue } = game.station;
  if (!rescue || game.survivors.every(({ rescued }) => rescued)) return [];
  const x = rescue.x - game.camera;
  const { y } = rescue;
  const props = [{ y, paint: () => {
    block(ctx, '#202737', x - 11, y - 20, 22, 22);
    block(ctx, '#a9d6cd', x - 8, y - 17, 16, 15);
    block(ctx, '#364654', x - 2, y - 15, 4, 10);
    block(ctx, '#364654', x - 5, y - 12, 10, 3);
    label(game.rescueFailed ? 'RESCUE FAILED' : 'OPTIONAL RESCUE', rescue, y - 25);
  } }];
  for (const survivor of game.survivors) {
    if (survivor.rescued || survivor.hp <= 0) continue;
    props.push({ y: survivor.y, paint: () => {
      const px = survivor.x - game.camera;
      drawHuman(ctx, survivor, px, game, true);
      block(ctx, '#151420', px - 5, survivor.y - 43, 11, 4);
      block(ctx, '#80c8b0', px - 4, survivor.y - 42, Math.ceil(9 * survivor.hp / survivor.maxHp), 2);
      label(survivor.following ? 'SURVIVOR · FOLLOWING' : 'SURVIVOR', survivor, survivor.y - 46);
    } });
  }
  return props;
}

function drawHuman(ctx, actor, x, game, survivor = false) {
  const role = actor.role;
  const weaponId = role?.style === 'shotgun' ? 'shotgun-1'
    : role?.style === 'precision' ? 'single-shot-rifle-1' : role ? 'assault-rifle-1' : '';
  const character = {
    loadout: [survivor ? '' : weaponId], slot: 0, angle: actor.angle ?? 0,
    actionTime: role && actor.fireCooldown < .14 ? .18 : 0,
    moving: actor.moving, hurt: actor.hurt ?? 0, perks: new Set(),
  };
  ctx.save();
  ctx.filter = survivor ? 'hue-rotate(85deg) saturate(1.15)' : role?.style === 'shotgun'
    ? 'hue-rotate(105deg) saturate(1.25)' : role?.style === 'precision' ? 'hue-rotate(205deg) saturate(1.2)' : 'hue-rotate(25deg)';
  drawPlayer(ctx, character, x, actor.y, game.time, null, null, null);
  ctx.restore();
  if (survivor) return;
  block(ctx, '#151420', x - 12, actor.y - 33, 25, 4);
  block(ctx, '#a8dd7b', x - 11, actor.y - 32, Math.ceil(23 * actor.hp / actor.maxHp), 2);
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
  const props = game.shops.wall.map((offer) => ({ y: offer.y, paint: () => {
    const { x, y, weapon } = offer;
    const screenX = Math.round(x - game.camera);
    block(ctx, '#211b2b', screenX - 25, y - 32, 51, 26);
    block(ctx, '#745762', screenX - 24, y - 31, 49, 24);
    block(ctx, '#4b4453', screenX - 22, y - 29, 45, 20);
    block(ctx, '#ac8273', screenX - 23, y - 30, 1, 21);
    paintItem(ctx, weapon, screenX, y - 19, 40, 17);
    label(weapon.name.toUpperCase(), offer, y - 36);
  } }));
  const health = game.shops.health;
  props.push({ y: health.y, paint: () => {
    const x = Math.round(health.x - game.camera);
    const y = health.y;
    block(ctx, '#231d2e', x - 15, y - 33, 30, 34);
    block(ctx, '#e0d2c6', x - 13, y - 31, 26, 28);
    block(ctx, '#fff3df', x - 12, y - 30, 24, 2);
    block(ctx, '#b7494f', x - 10, y - 26, 20, 17);
    block(ctx, '#fff3df', x - 2, y - 24, 4, 13);
    block(ctx, '#fff3df', x - 6, y - 20, 12, 5);
    block(ctx, '#68565d', x - 6, y - 7, 12, 2);
    label('HEALTH STATION', health, y - 38);
  } });
  for (const machine of game.shops.perks) props.push({ y: machine.y, paint: () => {
    drawPerkMachine(ctx, game, machine);
    label(perks[machine.perk].name.toUpperCase(), machine, machine.y - 54);
  } });
  const hire = game.shops.hire;
  if (hire && !game.ally && game.station.index > game.lastHireStop) props.push({ y: hire.y, paint: () => {
    const x = Math.round(hire.x - game.camera);
    block(ctx, '#16152280', x - 13, hire.y - 2, 26, 5);
    drawHuman(ctx, { role: hire.role, hp: hire.role.hp, maxHp: hire.role.hp, y: hire.y, moving: false, angle: Math.PI }, x, game);
    label(hire.role.name.toUpperCase(), hire, hire.y - 39);
  } });
  const { upgrade, defenses, box } = game.shops;
  if (upgrade) props.push({ y: upgrade.y, paint: () => {
    const x = Math.round(upgrade.x - game.camera);
    const y = upgrade.y;
    block(ctx, '#252036', x - 16, y - 29, 32, 32);
    block(ctx, '#ab663b', x - 14, y - 27, 28, 27);
    block(ctx, '#432d40', x - 12, y - 24, 24, 15);
    block(ctx, '#f5cd73', x - 9, y - 6, 18, 3);
    for (const dx of [-5, 5]) {
      block(ctx, '#ffdc89', x + dx - 1, y - 20, 3, 9);
      block(ctx, '#ffdc89', x + dx - 4, y - 18, 9, 3);
    }
    label('WEAPON UPGRADE', upgrade, y - 35);
  } });
  for (const item of defenses) props.push({ y: item.y, paint: () => {
    const x = Math.round(item.x - game.camera);
    const y = item.y;
    const color = item.hurt ? '#ff987c' : item.hp ? '#74bfad' : '#ceb680';
    block(ctx, '#272536', x - 14, y - 4, 28, 6);
    if (item.hp === 0) return;
    if (item.role) {
      block(ctx, '#45455b', x - 5, y - 14, 10, 12);
      block(ctx, color, x - 8, y - 17, 16, 9);
      block(ctx, '#272536', x + (Math.cos(item.angle ?? 0) < 0 ? -16 : 4), y - 14, 12, 4);
    } else {
      block(ctx, '#373345', x - 13, y - 14, 26, 14);
      for (let i = -11; i <= 9; i += 5) block(ctx, color, x + i, y - 13, 3, 12);
    }
    if (item.hp) {
      block(ctx, '#282135', x - 13, y - 22, 26, 3);
      block(ctx, color, x - 13, y - 22, Math.round(26 * item.hp / item.maxHp), 3);
    }
    label(item.name.toUpperCase(), item, y - 26);
  } });
  if (!box) return props;
  props.push({ y: box.y, paint: () => {
    const x = Math.round(box.x - game.camera);
    const y = box.y;
    const open = Boolean(box.reward);
    block(ctx, '#282134', x - 19, y - 12, 38, 15);
    block(ctx, '#51436b', x - 18, y - 12, 36, 11);
    block(ctx, '#78678c', x - 17, y - 10, 34, 1);
    block(ctx, '#a38fb1', x - 15, y - 11, 3, 10);
    block(ctx, '#a38fb1', x + 12, y - 11, 3, 10);
    block(ctx, '#e8ba77', x - 2, y - 10, 4, 5);
    block(ctx, open ? '#d1a1f0' : '#654e78', x - 19, y - 17, 38, 5);
    if (open) paintItem(ctx, box.reward, x, y - 25, 32, 15);
    label(open ? 'PICK UP WEAPON' : game.time < box.readyAt ? 'ROLLING…' : 'MYSTERY BOX', box, y - (open ? 35 : 22));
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
      label(name.toUpperCase(), drop, floatY - 10);
      continue;
    }
    block(ctx, '#211b2b', x - 5, y - 5, 11, 8);
    if (drop.kind === 'points') {
      block(ctx, '#d6a14c', x - 4, y - 4, 9, 6);
      block(ctx, '#fff2ae', x - 1, y - 4, 3, 6);
      label('POINTS', drop, y - 9);
    } else {
      for (const offset of [-3, 0, 3]) block(ctx, '#c4e577', x + offset, y - 4, 2, 6);
      label('RESERVE AMMO', drop, y - 9);
    }
  }
}

export function draw(ctx, labels, displayWidth, game, aim, keyLabel) {
  const scale = displayWidth / VIEW.width;
  labels.clearRect(0, 0, displayWidth, VIEW.height * scale);
  const { station, camera } = game;
  const target = game.phase === 'playing' ? interaction(game) : null;
  const targetPoint = target?.shop ?? target?.survivor ?? target?.point;
  let nearest;
  let promptPosition;
  const label = (value, point, y) => {
    if (game.phase !== 'playing') return;
    const x = point.x - camera;
    if (x < 0 || x > VIEW.width) return;
    if (point === targetPoint) {
      promptPosition = { x, y };
      return;
    }
    const range = distance(game.player, point);
    if (range < (nearest?.range ?? 44)) nearest = { value, x, y, range };
  };
  backdrop(ctx, game);
  drawThreats(ctx, game);
  const ready = objectiveDone(game) && !(game.time < game.shops.box?.readyAt);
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
    label('EXIT', exit, exit.y - 35);
  } });
  props.push(...objectiveProps(ctx, game, label));
  props.push(...rescueProps(ctx, game, label));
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
  if (game.ally) props.push({ y: game.ally.y, paint: () => {
    drawHuman(ctx, game.ally, game.ally.x - camera, game);
    label(game.ally.role.name.toUpperCase(), game.ally, game.ally.y - 39);
  } });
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
  if (target) {
    const hint = target.action ? '[' + keyLabel + '] ' + target.label : target.label;
    const { x, y } = promptPosition ?? { x: game.player.x - camera, y: game.player.y - 42 };
    paintLabel(labels, hint, x, y, displayWidth, scale, { prominent: true, detail: target.detail });
  } else if (nearest) {
    paintLabel(labels, nearest.value, nearest.x, nearest.y, displayWidth, scale);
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

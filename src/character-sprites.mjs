import { ZOMBIE_ATTACK_TIME, ZOMBIE_DEATH_TIME } from './game.mjs';
import { drawZombieDog } from './dog-art.mjs';

const FRAME = 32;
const DIRECTIONS = { down: 0, left: 1, right: 2, up: 3 };
const animations = {
  idle: { row: 0, frames: 4, fps: 6, loop: true },
  walk: { row: 4, frames: 6, fps: 8, loop: true },
  attack: { row: 8, frames: 5, fps: 10 },
  hurt: { row: 12, frames: 2, fps: 8 },
  death: { row: 16, frames: 6, fps: 8 },
};
const skins = {
  walker: ['walker', 'walker_b'],
  runner: ['runner', 'runner_b'],
  crawler: ['walker_b', 'walker'],
  thrower: ['hazmat_b'],
  armored: ['hazmat'],
  brute: ['brute', 'brute_b'],
};
const adaptedSkins = {
  sleeper: { source: 'walker_b', tint: '#9ea694', opacity: .32, size: 39 },
  spitter: { source: 'hazmat_b', tint: '#a7ea50', opacity: .38, size: 39 },
  stalker: { source: 'runner', tint: '#a63957', opacity: .32, size: 36 },
  exploder: { source: 'brute_b', tint: '#f18857', opacity: .36, size: 52 },
  screamer: { source: 'walker', tint: '#7e8acb', opacity: .36, size: 42 },
};
const sheets = new Map();

export function tintCharacterSheet(image, tint, opacity) {
  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(image, 0, 0);
  ctx.globalCompositeOperation = 'source-atop';
  ctx.globalAlpha = opacity;
  ctx.fillStyle = tint;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  return canvas;
}

export async function loadCharacterSprites() {
  const names = new Set(Object.values(skins).flat());
  await Promise.all([...names].map(async (name) => {
    const image = new Image();
    image.src = `./assets/zombies/${name}.png`;
    await image.decode();
    sheets.set(name, image);
  }));
  for (const [name, { source, tint, opacity }] of Object.entries(adaptedSkins)) {
    sheets.set(name, tintCharacterSheet(sheets.get(source), tint, opacity));
  }
}

export function spriteDirection(angle) {
  if (Math.abs(Math.cos(angle)) >= Math.abs(Math.sin(angle))) return Math.cos(angle) >= 0 ? 'right' : 'left';
  return Math.sin(angle) >= 0 ? 'down' : 'up';
}

export function characterFrameColumn(state, time) {
  const { frames, fps, loop } = animations[state];
  const elapsed = Math.max(0, Math.floor(time * fps));
  return loop ? elapsed % frames : Math.min(elapsed, frames - 1);
}

export function drawCharacterFrame(ctx, sheet, state, direction, time, x, y, size) {
  const { row } = animations[state];
  const column = characterFrameColumn(state, time);
  ctx.drawImage(sheet, column * FRAME, (row + DIRECTIONS[direction]) * FRAME, FRAME, FRAME,
    Math.round(x - size / 2), Math.round(y - size * 28 / FRAME), size, size);
}

export function drawZombie(ctx, zombie, x, time, deathTime) {
  const direction = spriteDirection(zombie.angle);
  if (zombie.kind === 'dog') {
    drawZombieDog(ctx, zombie, x, direction, time, deathTime);
    return;
  }
  const variants = skins[zombie.kind];
  const name = variants ? variants[(zombie.variant ?? 0) % variants.length] : zombie.kind;
  const sheet = sheets.get(name);
  if (!sheet) return;

  const y = zombie.y;
  const size = adaptedSkins[zombie.kind]?.size ?? (zombie.kind === 'brute' ? 46 : 40);
  if (zombie.dormant) {
    drawCharacterFrame(ctx, sheet, 'death', Math.cos(zombie.angle) < 0 ? 'left' : 'right', .48, x, y, size);
    return;
  }
  if (deathTime !== undefined) {
    const elapsed = ZOMBIE_DEATH_TIME - deathTime;
    if (zombie.kind === 'crawler') {
      const side = Math.cos(zombie.angle) < 0 ? 'left' : 'right';
      drawCharacterFrame(ctx, sheet, 'death', side, .375 + elapsed / 2, x, y, size);
    } else {
      drawCharacterFrame(ctx, sheet, 'death', direction, elapsed, x, y, size);
    }
    return;
  }

  let state = zombie.moving ? 'walk' : 'idle';
  let elapsed = time * (zombie.kind === 'runner' ? 1.5 : 1) + (zombie.variant ?? 0) / 5;
  if (zombie.attackTime > 0) {
    state = 'attack';
    elapsed = ZOMBIE_ATTACK_TIME - zombie.attackTime;
  }
  if (zombie.hurt > 0) {
    state = 'hurt';
    elapsed = (.14 - zombie.hurt) * 2;
  }
  if (zombie.kind === 'crawler') {
    // Tip the walker's front pose toward its target to keep the crawler close to the street.
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y) - 5);
    ctx.scale(1, .55);
    const reach = Math.sin(elapsed * 9) * .12;
    ctx.rotate(Math.cos(zombie.angle) < 0 ? -1.4 + reach : 1.4 + reach);
    drawCharacterFrame(ctx, sheet, state, 'down', elapsed, 0, 13, 33);
    ctx.restore();
    return;
  }
  const leap = zombie.pounce;
  const lift = leap && !leap.windup ? 17 * Math.sin(Math.PI * (1 - leap.flight / leap.duration)) : 0;
  drawCharacterFrame(ctx, sheet, state, direction, elapsed, x, y - lift, size);
}

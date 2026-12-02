import { drawCharacterFrame, spriteDirection } from './character-sprites.mjs';
import { drawHeldWeapon } from './items.mjs';
import { equippedWeapon } from './weapons.mjs';

let sheet;

export async function loadPlayerSprite() {
  sheet = new Image();
  sheet.src = './assets/zombies/survivor.png';
  await sheet.decode();
}

export function drawPlayer(ctx, player, x, y, time, aim, swing) {
  if (!sheet) return;
  const weapon = equippedWeapon(player);
  const angle = aim && weapon && !player.actionTime ? Math.atan2(aim.y - (y - 12), aim.x - x) : player.angle;
  const direction = spriteDirection(angle);
  const sweep = swing ? (1 - swing.time / .16) * 1.4 - .7 : 0;
  const kick = weapon?.rounds && player.actionTime > .11 ? 2 : 0;
  const paintWeapon = () => {
    if (weapon) drawHeldWeapon(ctx, weapon, Math.round(x), Math.round(y - 12), angle + sweep, kick);
  };
  const state = player.hurt > .64 ? 'hurt' : player.actionTime ? 'attack' : player.moving ? 'walk' : 'idle';
  const elapsed = state === 'hurt' ? (.75 - player.hurt) * 3 : state === 'attack' ? (.18 - player.actionTime) * 2.4 : time;
  if (direction === 'up') paintWeapon();
  drawCharacterFrame(ctx, sheet, state, direction, elapsed, x, y, 40);
  if (direction !== 'up') paintWeapon();
}

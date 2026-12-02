import { characterFrameColumn, drawCharacterFrame, spriteDirection, tintCharacterSheet } from './character-sprites.mjs';
import { PLAYER_HURT_TIME } from './game.mjs';
import { drawHeldWeapon } from './items.mjs';
import { equippedWeapon } from './weapons.mjs';

let sheet;
let hurtSheet;
const PLAYER_SIZE = 40;

// Grip centers are measured in the survivor sheet's 32px frames.
function weaponGrip(state, direction, column, melee) {
  if (direction === 'up') return [melee ? 21 : 22, 12.5];
  if (direction === 'down') return [16.5, 18];
  const center = state === 'hurt' ? 20.5 : state === 'attack' ? [24.5, 21.5, 22.5, 24.5, 24.5][column] : 24.5;
  return [direction === 'left' ? 32 - center : center, state === 'hurt' ? 15.5 : 14.5];
}

export async function loadPlayerSprite() {
  sheet = new Image();
  sheet.src = './assets/zombies/survivor.png';
  await sheet.decode();
  hurtSheet = tintCharacterSheet(sheet, '#ff473d', .68);
}

export function drawPlayer(ctx, player, x, y, time, aim, swing, muzzle) {
  if (!sheet) return;
  const weapon = equippedWeapon(player);
  const angle = aim && weapon && !player.actionTime ? Math.atan2(aim.y - (y - 12), aim.x - x) : player.angle;
  const direction = spriteDirection(angle);
  const sweep = swing ? (1 - swing.time / .16) * 1.4 - .7 : 0;
  const kick = weapon?.rounds && player.actionTime > .11 ? 2 : 0;
  const state = player.hurt > .64 ? 'hurt' : player.actionTime ? 'attack' : player.moving ? 'walk' : 'idle';
  const sinceHit = PLAYER_HURT_TIME - player.hurt;
  const elapsed = state === 'hurt' ? sinceHit * 3 : state === 'attack' ? (.18 - player.actionTime) * 2.4 : time;
  const bodySheet = player.hurt > 0 && Math.floor(sinceHit / .2) % 2 === 0 ? hurtSheet : sheet;
  const paintBody = () => drawCharacterFrame(ctx, bodySheet, state, direction, elapsed, x, y, PLAYER_SIZE);

  if (weapon) {
    const column = characterFrameColumn(state, elapsed);
    const [frameX, frameY] = weaponGrip(state, direction, column, weapon.reach);
    const scale = PLAYER_SIZE / 32;
    const gripX = Math.round(x - PLAYER_SIZE / 2) + Math.round(frameX * scale);
    const gripY = Math.round(y - 28 * scale) + Math.round(frameY * scale);
    if (direction === 'up' && weapon.reach) {
      drawHeldWeapon(ctx, weapon, gripX, gripY, angle + sweep, kick);
      paintBody();
      return;
    }
    paintBody();
    drawHeldWeapon(ctx, weapon, gripX, gripY, angle + sweep, kick, muzzle?.weaponId === weapon.id);
    // Layer the fingers over the grip while leaving the rest of the weapon visible.
    ctx.save();
    ctx.beginPath();
    ctx.rect(gripX - 1, gripY - 1, 3, 3);
    ctx.clip();
    paintBody();
    ctx.restore();
    return;
  }
  paintBody();
}

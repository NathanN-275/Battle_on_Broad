let sheet;

export async function loadWeaponSprites() {
  sheet = new Image();
  sheet.src = './assets/weapons/sheet.png';
  await sheet.decode();
}

export function paintItem(ctx, weapon, x, y, width, height) {
  if (!weapon || !sheet) return;
  const sprite = weapon.sprite;
  const scale = Math.min(width / sprite.width, height / sprite.height, 2);
  const w = Math.max(1, Math.round(sprite.width * scale));
  const h = Math.max(1, Math.round(sprite.height * scale));
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(sheet, sprite.x, sprite.y, sprite.width, sprite.height, Math.round(x - w / 2), Math.round(y - h / 2), w, h);
}

export function drawHeldWeapon(ctx, weapon, x, y, angle, kick, flash) {
  if (!sheet) return;
  const sprite = weapon.sprite;
  const sourceWidth = sprite.vertical ? sprite.height : sprite.width;
  const sourceHeight = sprite.vertical ? sprite.width : sprite.height;
  const length = Math.max(8, Math.min(31, Math.round(sourceWidth * .72)));
  const height = Math.max(2, Math.round(sourceHeight * length / sourceWidth));
  const grip = weapon.id === 'double-energy-blade' || weapon.throwable ? .5 : weapon.reach ? .82 : .75;
  const tip = Math.round(length * grip);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.translate(tip - kick, 0);
  ctx.scale(-1, Math.cos(angle) < 0 ? -1 : 1);
  if (flash) {
    ctx.fillStyle = '#ffb368';
    ctx.fillRect(-5, -2, 6, 3);
    ctx.fillStyle = '#ffe9b1';
    ctx.fillRect(-3, -2, 2, 3);
  }
  if (sprite.vertical) {
    ctx.rotate(-Math.PI / 2);
    ctx.drawImage(sheet, sprite.x, sprite.y, sprite.width, sprite.height, -height / 2, 0, height, length);
  } else {
    ctx.drawImage(sheet, sprite.x, sprite.y, sprite.width, sprite.height, 0, -Math.max(1, Math.round(height * .3)), length, height);
  }
  ctx.restore();
}

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createGame } from '../src/game.mjs';
import { loadWeaponSprites } from '../src/items.mjs';
import { drawPlayer, loadPlayerSprite } from '../src/player-art.mjs';
import { stations } from '../src/stations.mjs';

test('a carried pistol is rendered at hand height on the next station, including when aiming up', async () => {
  const previousImage = globalThis.Image;
  globalThis.Image = class { async decode() {} };
  try {
    await Promise.all([loadPlayerSprite(), loadWeaponSprites()]);
  } finally {
    globalThis.Image = previousImage;
  }
  const before = createGame(stations[5]);
  const { player } = createGame(stations[6], { loadout: before.player.loadout });
  for (const [aim, hand] of [[null, [65, 175]], [{ x: 54, y: 130 }, [62, 173]]]) {
    const translations = [];
    const layers = [];
    const ctx = {
      drawImage(image) { layers.push(image.src.split('/').at(-1)); },
      translate(...position) { translations.push(position); },
      rotate() {}, scale() {}, save() {}, restore() {}, beginPath() {}, rect() {}, clip() {}, fillRect() {},
    };
    drawPlayer(ctx, player, player.x, player.y, 0, aim);
    assert.deepEqual(translations[0], hand);
    assert.deepEqual(layers.slice(0, 2), ['survivor.png', 'sheet.png']);
  }
});

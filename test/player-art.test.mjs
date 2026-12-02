import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createGame, update } from '../src/game.mjs';
import { loadWeaponSprites } from '../src/items.mjs';
import { drawPlayer, loadPlayerSprite } from '../src/player-art.mjs';
import { stations } from '../src/stations.mjs';

async function loadSprites() {
  const previousImage = globalThis.Image;
  const previousDocument = globalThis.document;
  const tintContext = { drawImage() {}, fillRect() {} };
  const tintedSheet = { getContext: () => tintContext };
  globalThis.Image = class { width = 192; height = 640; async decode() {} };
  globalThis.document = { createElement: () => tintedSheet };
  try {
    await Promise.all([loadPlayerSprite(), loadWeaponSprites()]);
  } finally {
    globalThis.Image = previousImage;
    globalThis.document = previousDocument;
  }
  return { tintedSheet, tintContext };
}

test('a carried pistol is rendered at hand height on the next station, including when aiming up', async () => {
  await loadSprites();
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

test('the player blinks red after damage while the weapon keeps its normal sprite', async () => {
  const { tintedSheet, tintContext } = await loadSprites();
  assert.equal(tintContext.globalCompositeOperation, 'source-atop');
  assert.equal(tintContext.fillStyle, '#ff473d');
  const game = createGame(stations[0]);
  const { player } = game;
  const idle = { x: 0, y: 0, attack: false };
  game.zombies.push({ x: player.x, y: player.y, hp: 2, radius: 9, damage: 13 });
  update(game, 0, idle);
  assert.equal(player.health, 87);
  game.zombies = [];
  game.spawnTimer = Infinity;

  for (const [dt, blinking] of [[0, true], [.22, false], [.21, true], [.34, false]]) {
    update(game, dt, idle);
    const layers = [];
    const ctx = {
      drawImage(image) { layers.push(image === tintedSheet ? 'tinted' : image.src.split('/').at(-1)); },
      translate() {}, rotate() {}, scale() {}, save() {}, restore() {}, beginPath() {}, rect() {}, clip() {},
    };
    drawPlayer(ctx, player, player.x, player.y, game.time, null);
    const body = blinking ? 'tinted' : 'survivor.png';
    assert.deepEqual(layers, [body, 'sheet.png', body]);
  }
});

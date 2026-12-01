import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createGame, interact, interaction, objectiveDone, update } from '../src/game.mjs';
import { stations } from '../src/stations.mjs';
import { defaults, readSave, writeSave } from '../src/storage.mjs';

const idle = { x: 0, y: 0, attack: false };
const place = (game, point) => Object.assign(game.player, { x: point.x, y: point.y });

test('all 22 levels require their objective before the exit opens', () => {
  assert.equal(stations.length, 22);
  assert.equal(stations[0].name, 'Fern Rock Transit Center');
  assert.match(stations[9].anchor, /Morgan Hall North/);
  assert.equal(stations.at(-1).name, 'NRG Station');
  for (const station of stations) {
    const game = createGame(station);
    place(game, station.exit);
    assert.equal(interaction(game), 'locked', station.name);
    interact(game);
    assert.equal(game.phase, 'playing');
    if (station.objective.type === 'task') {
      place(game, station.objective);
      assert.equal(interaction(game), 'task');
      interact(game);
    } else {
      update(game, 0, idle);
      for (let i = 0; i < station.objective.count; i++) {
        game.zombies.push({ x: game.player.x - 18, y: game.player.y, hp: 1, radius: 9 });
        game.player.cooldown = 0;
        update(game, 0, { ...idle, attack: true, aim: { x: game.player.x - 40 - game.camera, y: game.player.y - 12 } });
      }
    }
    assert.equal(objectiveDone(game), true, station.name);
    place(game, station.exit);
    interact(game);
    assert.equal(game.phase, 'cleared', station.name);
  }
});

test('lane movement and street barrier collision', () => {
  const game = createGame(stations[0]);
  update(game, .1, { ...idle, y: -1 });
  assert.ok(game.player.y < 192);
  const barrier = game.station.obstacles[0];
  place(game, { x: barrier.x - 7, y: barrier.y + 6 });
  update(game, .05, { ...idle, x: 1 });
  assert.ok(game.player.x < barrier.x);
});

test('pistol damages at range, machete needs reach, and empty slots cannot attack', () => {
  const game = createGame(stations[0]);
  const zombie = { x: 154, y: 192, hp: 2, speed: 0, radius: 9, hurt: 0 };
  game.zombies.push(zombie);
  const aim = { x: 154, y: 180 };
  const attack = { ...idle, attack: true, aim };
  game.player.slot = 2;
  update(game, 0, attack);
  assert.equal(zombie.hp, 2);
  game.player.slot = 1;
  update(game, 0, attack);
  assert.equal(zombie.hp, 2);
  game.player.slot = 0;
  game.player.cooldown = 0;
  update(game, 0, attack);
  assert.equal(zombie.hp, 1);
  game.player.slot = 1;
  game.player.cooldown = 0;
  zombie.x = 76;
  update(game, 0, attack);
  assert.equal(game.kills, 1);
});

test('damage ends the attempt and retry creates a fresh station', () => {
  const game = createGame(stations[0]);
  game.player.health = 2;
  game.zombies.push({ x: 55, y: 192, hp: 2, damage: 13, radius: 9, hurt: 0 });
  update(game, .01, idle);
  assert.equal(game.phase, 'defeated');
  assert.equal(createGame(game.station).player.health, 100);
});

test('later stops introduce runners and brutes', () => {
  for (const [index, kinds] of [[0, ['walker']], [5, ['walker', 'runner']], [13, ['walker', 'runner', 'brute']]]) {
    const game = createGame(stations[index]);
    for (let i = 0; i < 60; i++) update(game, .1, idle);
    assert.deepEqual([...new Set(game.zombies.map((zombie) => zombie.kind))], kinds);
  }
});

test('progress, completion, and custom controls round trip through storage', () => {
  let raw;
  const storage = () => ({ setItem: (_, data) => { raw = data; }, getItem: () => raw });
  assert.equal(readSave(storage, 22).unlocked, 0);
  const state = { unlocked: 21, finished: true, bindings: { ...defaults, up: 'ArrowUp' } };
  assert.equal(writeSave(storage, state), true);
  assert.deepEqual(readSave(storage, 22), state);
  raw = '{"unlocked":-1}';
  assert.deepEqual(readSave(storage, 22), { unlocked: 0, finished: false, bindings: defaults });
  assert.equal(writeSave(() => { throw new Error('Unavailable'); }, state), false);
});

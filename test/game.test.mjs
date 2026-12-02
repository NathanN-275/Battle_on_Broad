import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createGame, interact, interaction, objectiveDone, reloadPistol, update } from '../src/game.mjs';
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
    assert.equal(interaction(game)?.label, 'COMPLETE OBJECTIVE', station.name);
    interact(game);
    assert.equal(game.phase, 'playing');
    const { objective } = station;
    if (objective.type === 'quota') {
      update(game, 0, idle);
      for (let i = 0; i < objective.count; i++) {
        if (!game.player.rounds) {
          reloadPistol(game);
          update(game, .85, idle);
        }
        game.zombies.push({ x: game.player.x - 26, y: game.player.y, hp: 1, radius: 9, speed: 0 });
        game.player.cooldown = 0;
        update(game, 0, { ...idle, attack: true, aim: { x: game.player.x - 45 - game.camera, y: game.player.y - 12 } });
        update(game, .1, idle);
      }
    } else {
      for (const part of objective.parts ?? []) {
        place(game, part);
        interact(game);
      }
      place(game, objective);
      interact(game);
      if (objective.type === 'defend') {
        assert.equal(objectiveDone(game), false);
        game.spawnTimer = Infinity;
        update(game, objective.duration, idle);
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
  assert.equal(zombie.hp, 2);
  update(game, .4, idle);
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

test('runners start at stop two and later stops introduce new variants', () => {
  const introductions = [[0, 'walker'], [1, 'runner'], [2, 'crawler'], [5, 'thrower'], [8, 'armored'], [13, 'brute']];
  for (const [index, kind] of introductions) {
    const game = createGame(stations[index]);
    update(game, .65, idle);
    assert.equal(game.zombies[0].kind, kind);
  }
});

test('the pistol stops at ten shots and refills only after reloading', () => {
  const game = createGame(stations[0]);
  game.spawnTimer = Infinity;
  const fire = { ...idle, attack: true, aim: { x: 220, y: 180 } };
  for (let i = 0; i < 10; i++) {
    update(game, 0, fire);
    update(game, .27, idle);
  }
  assert.equal(game.player.rounds, 0);
  update(game, 0, fire);
  assert.equal(game.player.cooldown, 0);
  reloadPistol(game);
  update(game, .4, fire);
  assert.equal(game.player.rounds, 0);
  update(game, .5, idle);
  assert.equal(game.player.rounds, 10);
});

test('a thrown projectile can be dodged during its flight', () => {
  const game = createGame(stations[5]);
  game.spawnTimer = Infinity;
  game.zombies.push({ kind: 'thrower', x: 130, y: game.player.y, radius: 9, speed: 19, hp: 3, damage: 12, throwCooldown: 0 });
  update(game, 0, idle);
  assert.equal(game.throws.length, 1);
  game.player.y += 25;
  update(game, .8, idle);
  assert.equal(game.throws.length, 0);
  assert.equal(game.player.health, 100);
});

test('progress, completion, and custom controls round trip through storage', () => {
  let raw;
  const storage = () => ({ setItem: (_, data) => { raw = data; }, getItem: () => raw });
  assert.equal(readSave(storage, 22).unlocked, 0);
  const state = { unlocked: 21, finished: true, bindings: { ...defaults, up: 'ArrowUp' } };
  const { reload, ...legacyBindings } = state.bindings;
  assert.equal(writeSave(storage, { ...state, bindings: legacyBindings }), true);
  assert.deepEqual(readSave(storage, 22), state);
  assert.equal(writeSave(storage, state), true);
  assert.deepEqual(readSave(storage, 22), state);
  raw = '{"unlocked":-1}';
  assert.deepEqual(readSave(storage, 22), { unlocked: 0, finished: false, bindings: defaults });
  assert.equal(writeSave(() => { throw new Error('Unavailable'); }, state), false);
});

test('a traveling bullet hits the first zombie even across a large update', () => {
  const game = createGame(stations[0]);
  const near = { x: 100, y: 192, hp: 2, radius: 8, speed: 0 };
  const far = { ...near, x: 160 };
  game.zombies.push(far, near);
  update(game, 0, { ...idle, attack: true, aim: { x: 220, y: 180 } });
  const origin = game.bullets[0].x;
  update(game, .08, idle);
  assert.ok(game.bullets[0].x > origin);
  assert.equal(near.hp, 2);
  update(game, .5, idle);
  assert.equal(game.bullets.length, 0);
  assert.equal(near.hp, 1);
  assert.equal(far.hp, 2);
});

test('the workbench requires two distinct pickups before combining parts', () => {
  const station = stations.find(({ objective }) => objective.type === 'assemble');
  const game = createGame(station);
  place(game, station.objective.parts[0]);
  interact(game);
  interact(game);
  assert.equal(game.parts.size, 1);
  place(game, station.objective);
  interact(game);
  assert.equal(objectiveDone(game), false);
  place(game, station.objective.parts[1]);
  interact(game);
  place(game, station.objective);
  interact(game);
  assert.equal(objectiveDone(game), true);
});

test('a destroyed generator defeats the player even if their health is full', () => {
  const station = stations.find(({ objective }) => objective.type === 'defend');
  const game = createGame(station);
  place(game, station.objective);
  interact(game);
  place(game, { x: 40, y: 192 });
  game.generator.health = 10;
  game.zombies.push({ x: station.objective.x, y: station.objective.y, hp: 2, damage: 13, radius: 9, hurt: 0 });
  update(game, .05, idle);
  assert.equal(game.player.health, 100);
  assert.equal(game.phase, 'defeated');
  assert.equal(game.failure, 'generator');
  assert.equal(createGame(station).generator.health, 100);
});

test('the campaign includes both daylight and night scenes', () => {
  assert.ok(stations.some((station) => station.daylight));
  assert.ok(stations.some((station) => !station.daylight));
});

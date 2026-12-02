import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createGame, interact, interaction, objectiveDone, reloadWeapon, update, weaponAmmo } from '../src/game.mjs';
import { stations } from '../src/stations.mjs';
import { defaults, readSave, writeSave } from '../src/storage.mjs';
import { arsenal, defaultLoadout } from '../src/weapons.mjs';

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
        if (!weaponAmmo(game.player).rounds) {
          reloadWeapon(game);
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

test('Fern Rock has room to move left of the starting position', () => {
  const game = createGame(stations[0]);
  const startingX = game.player.x;
  update(game, .55, { ...idle, x: -1 });
  assert.ok(startingX - game.player.x > 50);
  assert.equal(game.camera, 0);
  update(game, .25, { ...idle, x: -1 });
  assert.equal(game.player.x, 12);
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
  assert.equal(game.points, 0);
  game.player.slot = 1;
  game.player.cooldown = 0;
  zombie.x = game.player.x + 22;
  update(game, 0, attack);
  assert.equal(game.kills, 1);
  assert.equal(game.points, 150);
});

test('damage ends the attempt and retry creates a fresh station', () => {
  const game = createGame(stations[0]);
  game.player.health = 2;
  game.zombies.push({ x: game.player.x + 1, y: game.player.y, hp: 2, damage: 13, radius: 9, hurt: 0 });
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
  assert.equal(weaponAmmo(game.player).rounds, 0);
  update(game, 0, fire);
  assert.equal(game.player.cooldown, 0);
  reloadWeapon(game);
  update(game, .4, fire);
  assert.equal(weaponAmmo(game.player).rounds, 0);
  update(game, .5, idle);
  assert.equal(weaponAmmo(game.player).rounds, 10);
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
  const inventory = { points: 0, loadout: defaultLoadout };
  const state = { unlocked: 21, finished: true, bindings: { ...defaults, up: 'ArrowUp' }, inventory };
  const { reload, ...legacyBindings } = state.bindings;
  assert.equal(writeSave(storage, { unlocked: 21, finished: true, bindings: legacyBindings }), true);
  assert.deepEqual(readSave(storage, 22), state);
  const updated = { ...state, inventory: { points: 1_125, loadout: ['pistol', 'machete', 'smg-1', '', ''] } };
  assert.equal(writeSave(storage, updated), true);
  assert.deepEqual(readSave(storage, 22), updated);
  raw = '{"unlocked":-1}';
  assert.deepEqual(readSave(storage, 22), { unlocked: 0, finished: false, bindings: defaults, inventory });
  assert.equal(writeSave(() => { throw new Error('Unavailable'); }, state), false);
});

test('a traveling bullet hits the first zombie even across a large update', () => {
  const game = createGame(stations[0]);
  const near = { x: game.player.x + 46, y: game.player.y, hp: 2, radius: 8, speed: 0 };
  const far = { ...near, x: near.x + 60 };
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


test('a shot still awards 100 points if the player switches to melee before it lands', () => {
  const game = createGame(stations[0]);
  game.spawnTimer = Infinity;
  game.zombies.push({ kind: 'walker', x: 110, y: 192, hp: 1, radius: 9, speed: 0 });
  update(game, 0, { ...idle, attack: true, aim: { x: 110, y: 180 } });
  game.player.slot = 1;
  update(game, .3, idle);
  assert.equal(game.kills, 1);
  assert.equal(game.points, 100);
  assert.ok(game.effects.some(({ kind }) => kind === 'death'));
});

test('wall purchases require points, fill an open slot, and leave owned weapons alone', () => {
  const game = createGame(stations[0]);
  const offer = game.shops.wall[0];
  assert.equal(interaction(game), null);
  place(game, offer);
  assert.equal(interaction(game)?.label, `BUY SMG 1 · ${offer.price} PT`);
  interact(game);
  assert.equal(game.player.loadout[2], '');
  assert.equal(game.points, 0);
  assert.match(game.shopNotice.message, /Need/);
  game.points = offer.price * 2;
  interact(game);
  assert.equal(game.player.loadout[2], offer.weapon.id);
  assert.equal(game.player.slot, 2);
  assert.equal(game.points, offer.price);
  interact(game);
  assert.equal(game.points, offer.price);
  assert.match(game.shopNotice.message, /already equipped/);
});

test('the mystery box appears every four to six stops, beginning at stop five', () => {
  const boxes = [];
  for (const station of stations) {
    const game = createGame(station);
    const { box } = game.shops;
    if (box) boxes.push(station.index + 1);
    place(game, { x: 103, y: 222 });
    assert.equal(interaction(game)?.shop ?? null, box, station.name);
  }
  assert.equal(boxes[0], 5);
  for (let i = 1; i < boxes.length; i++) {
    const gap = boxes[i] - boxes[i - 1];
    assert.ok(gap >= 4 && gap <= 6);
  }
  assert.ok(stations.length - boxes.at(-1) < 6);
});

test('the mystery box costs 950 and replaces the selected weapon when the hotbar is full', () => {
  const inventory = { points: 950, loadout: ['pistol', 'machete', 'smg-1', 'shotgun-2', 'assault-rifle-1'] };
  const game = createGame(stations[4], inventory);
  place(game, game.shops.box);
  game.player.slot = 1;
  interact(game);
  const weapon = game.shops.box.reward;
  assert.ok(arsenal.includes(weapon));
  assert.ok(!inventory.loadout.includes(weapon.id));
  assert.deepEqual(game.player.loadout, ['pistol', weapon.id, 'smg-1', 'shotgun-2', 'assault-rifle-1']);
  assert.equal(game.points, 0);
  const retry = createGame(game.station, inventory);
  assert.equal(retry.points, 950);
  assert.deepEqual(retry.player.loadout, ['pistol', 'machete', 'smg-1', 'shotgun-2', 'assault-rifle-1']);
  assert.equal(retry.shops.box.reward, null);
});

test('shotguns award points once per zombie and each weapon keeps its own magazine', () => {
  const loadout = ['pistol', 'machete', 'shotgun-2', '', ''];
  const game = createGame(stations[0], { loadout });
  const fire = { ...idle, attack: true, aim: { x: 120, y: 180 } };
  game.zombies.push({ x: 108, y: 192, hp: 1, radius: 9, speed: 0 });
  game.player.slot = 2;
  update(game, 0, fire);
  assert.equal(game.bullets.length, 3);
  assert.equal(weaponAmmo(game.player).rounds, 4);
  reloadWeapon(game);
  game.player.slot = 0;
  assert.equal(weaponAmmo(game.player).rounds, 10);
  update(game, 1.3, idle);
  assert.equal(game.kills, 1);
  assert.equal(game.points, 100);
  game.player.slot = 2;
  assert.equal(weaponAmmo(game.player).rounds, 5);
});

test('a thrown charge lands at the aimed spot and awards 100 points per blast kill', () => {
  const game = createGame(stations[0], { loadout: ['frag-grenade', '', '', '', ''] });
  game.spawnTimer = Infinity;
  for (const y of [168, 215, 238]) game.zombies.push({ x: 120, y, hp: 2, radius: 8, speed: 0 });
  update(game, 0, { ...idle, attack: true, aim: { x: 120, y: 180 } });
  update(game, .5, idle);
  assert.equal(game.points, 200);
  assert.equal(game.kills, 2);
  assert.equal(game.zombies.length, 1);
  const blast = game.effects.find(({ kind }) => kind === 'blast');
  assert.equal(blast.x, 120);
  assert.equal(blast.y, 180);
});

function encounter(stop) {
  const game = createGame(stations[stop - 1]);
  update(game, .65, idle);
  game.spawnTimer = Infinity;
  return { game, zombie: game.zombies[0], player: game.player };
}

test('sleepers lie still until approached or alerted by a shot', () => {
  const { game, zombie, player } = encounter(4);
  assert.equal(zombie.kind, 'sleeper');
  const spawnX = zombie.x;
  update(game, .5, idle);
  assert.equal(zombie.x, spawnX);
  assert.equal(zombie.dormant, true);
  place(game, { x: zombie.x - 95, y: zombie.y });
  update(game, 0, { ...idle, attack: true, aim: { x: zombie.x - game.camera, y: zombie.y - 4 } });
  assert.equal(zombie.dormant, false);
  assert.equal(zombie.height, undefined);

  const nearby = encounter(4);
  place(nearby.game, { x: nearby.zombie.x - 45, y: nearby.zombie.y });
  update(nearby.game, .15, idle);
  assert.equal(nearby.zombie.dormant, false);
  assert.ok(nearby.zombie.x < spawnX);
  assert.equal(player.health, 100);
});

test('a spitter leaves a damaging acid pool at its telegraphed landing spot', () => {
  const { game, zombie, player } = encounter(7);
  assert.equal(zombie.kind, 'spitter');
  Object.assign(zombie, { x: player.x + 85, y: player.y });
  const landingX = player.x;
  update(game, 0, idle);
  const [toss] = game.throws;
  assert.equal(toss.acid, true);
  assert.equal(toss.x, landingX);
  const landingY = player.y;
  place(game, { x: player.x, y: landingY + 24 });
  update(game, toss.duration, idle);
  assert.equal(game.acidPools.length, 1);
  assert.equal(player.health, 100);
  place(game, { x: landingX, y: landingY });
  update(game, .1, idle);
  assert.equal(player.health, 100 - zombie.damage);
  place(game, { x: landingX, y: landingY + 24 });
  update(game, 2.25, idle);
  assert.equal(game.acidPools.length, 0);
});

test('a stalker leaps at a fixed target after a windup, so moving lanes dodges it', () => {
  const { game, zombie, player } = encounter(10);
  assert.equal(zombie.kind, 'stalker');
  Object.assign(zombie, { x: player.x + 60, y: player.y });
  update(game, 0, idle);
  const { pounce } = zombie;
  assert.ok(pounce.windup > 0);
  const oldY = pounce.y;
  place(game, { x: player.x, y: oldY + 30 });
  update(game, pounce.windup, idle);
  update(game, pounce.flight, idle);
  assert.equal(zombie.y, oldY);
  assert.equal(zombie.pounce, null);
  assert.equal(player.health, 100);
});

test('exploders can be dodged or shot for points, and give no points when they burst on their own', () => {
  const { game, zombie, player } = encounter(12);
  assert.equal(zombie.kind, 'exploder');
  Object.assign(zombie, { x: player.x + 26, y: player.y });
  update(game, 0, idle);
  const { fuse } = zombie;
  assert.ok(fuse > 0);
  place(game, { x: player.x, y: player.y + 37 });
  update(game, fuse, idle);
  assert.equal(game.zombies.length, 0);
  assert.equal(player.health, 100);
  assert.equal(game.points, 0);
  assert.ok(game.effects.some(({ kind }) => kind === 'zombie-blast'));

  const ranged = encounter(12);
  ranged.player.loadout[0] = 'single-shot-rifle-1';
  Object.assign(ranged.zombie, { x: ranged.player.x + 75, y: ranged.player.y });
  update(ranged.game, 0, { ...idle, attack: true, aim: { x: ranged.zombie.x, y: ranged.zombie.y - 12 } });
  update(ranged.game, .2, idle);
  assert.equal(ranged.game.points, 100);
  assert.equal(ranged.player.health, 100);
  assert.ok(ranged.game.effects.some(({ kind }) => kind === 'zombie-blast'));
});

test('a screamer calls two reinforcements once after a visible windup', () => {
  const { game, zombie, player } = encounter(16);
  assert.equal(zombie.kind, 'screamer');
  Object.assign(zombie, { x: player.x + 75, y: player.y });
  update(game, 0, idle);
  assert.equal(game.zombies.length, 1);
  assert.ok(zombie.screamTime > 0);
  update(game, zombie.screamTime, idle);
  assert.deepEqual(game.zombies.map(({ kind }) => kind), ['screamer', 'walker', 'walker']);
  assert.equal(game.spawned, 1);
  assert.ok(game.effects.some(({ kind }) => kind === 'scream'));
  update(game, 1, idle);
  assert.equal(game.zombies.length, 3);
});

test('zombie dogs rush, then bite if the player stays in their landing spot', () => {
  const { game, zombie, player } = encounter(8);
  assert.equal(zombie.kind, 'dog');
  Object.assign(zombie, { x: player.x + 84, y: player.y });
  const startX = zombie.x;
  update(game, .5, idle);
  assert.ok(startX - zombie.x > 25);
  update(game, .02, idle);
  assert.ok(zombie.pounce.windup > 0);
  assert.equal(player.health, 100);
  update(game, zombie.pounce.windup, idle);
  update(game, zombie.pounce.flight, idle);
  assert.equal(player.health, 100 - zombie.damage);
});

test('stepping out of a zombie dog’s marked landing spot dodges the bite', () => {
  const { game, zombie, player } = encounter(8);
  Object.assign(zombie, { x: player.x + 45, y: player.y });
  update(game, 0, idle);
  const landingY = zombie.pounce.y;
  place(game, { x: player.x, y: landingY + 30 });
  update(game, zombie.pounce.windup, idle);
  update(game, zombie.pounce.flight, idle);
  assert.equal(zombie.y, landingY);
  assert.equal(player.health, 100);
});

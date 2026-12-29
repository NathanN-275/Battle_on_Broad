import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createGame, interact, interaction, objectiveDone, reloadWeapon, update, weaponAmmo } from '../src/game.mjs';
import { stations } from '../src/stations.mjs';
import { defaults, readSave, writeSave } from '../src/storage.mjs';
import { arsenal, defaultLoadout } from '../src/weapons.mjs';
import { perks } from '../src/perks.mjs';
import { powerUps } from '../src/power-ups.mjs';
import { allyRoles, allyRoleForStation } from '../src/allies.mjs';
import { stationShops } from '../src/shops.mjs';
import { draw } from '../src/art.mjs';

const idle = { x: 0, y: 0, attack: false };
const place = (game, point) => Object.assign(game.player, { x: point.x, y: point.y });
const dropAtPlayer = (game, kind) => game.drops.push({ x: game.player.x, y: game.player.y, kind, expires: game.time + 15 });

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
  const game = createGame(stations[0]);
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
  const inventory = { points: 0, loadout: defaultLoadout, perks: [] };
  const state = { unlocked: 21, finished: true, bindings: { ...defaults, up: 'ArrowUp' }, inventory };
  const { reload, ...legacyBindings } = state.bindings;
  assert.equal(writeSave(storage, { unlocked: 21, finished: true, bindings: legacyBindings }), true);
  assert.deepEqual(readSave(storage, 22), state);
  const updated = { ...state, inventory: { points: 1_125, loadout: ['pistol', 'machete', 'smg-1', '', ''], perks: ['iron', 'quick'] } };
  assert.equal(writeSave(storage, updated), true);
  assert.deepEqual(readSave(storage, 22), updated);
  const allySave = { ...updated, inventory: { ...updated.inventory, upgrades: ['pistol'], hireSeed: 7821, lastHireStop: 4,
    ally: { id: 'marksman', hp: 42 }, rescueRewards: [5, 9, 5, 99] } };
  writeSave(storage, allySave);
  assert.deepEqual(readSave(storage, 22).inventory, { ...allySave.inventory,
    ally: { id: 'marksman', hp: 42 }, rescueRewards: [5, 9] });
  const next = createGame(stations[1], readSave(storage, 22).inventory);
  assert.deepEqual([...next.player.perks], updated.inventory.perks);
  assert.equal(next.player.health, 150);
  assert.ok(next.player.upgrades.has('pistol'));
  writeSave(storage, { ...updated, inventory: { ...updated.inventory, perks: ['iron', 'iron', 'unknown', 'constructor', null, ['quick']] } });
  assert.deepEqual(readSave(storage, 22).inventory.perks, ['iron']);
  raw = '{"unlocked":-1}';
  assert.deepEqual(readSave(storage, 22), { unlocked: 0, finished: false, bindings: defaults, inventory });
  assert.equal(writeSave(() => { throw new Error('Unavailable'); }, state), false);
});

test('hire stops offer one stable random fighter role for 1,500 points', () => {
  const hireStops = new Set([5, 10, 15, 20]);
  for (const station of stations) {
    const shops = stationShops(station, { hireSeed: 7821 });
    assert.equal(Boolean(shops.hire), hireStops.has(station.index + 1), station.name);
    if (shops.hire) assert.equal(shops.hire.price, 1_500, station.name);
    assert.equal(shops.hire?.role.id, stationShops(station, { hireSeed: 7821 }).hire?.role.id);
  }
  assert.deepEqual(new Set([0, 1, 2, 3, 4, 5, 6, 7, 8].map((seed) => allyRoleForStation(seed, 4).id)),
    new Set(allyRoles.map(({ id }) => id)));
});

test('remaining health survives a save and stop transition within the current maximum', () => {
  const game = createGame(stations[0], { perks: ['iron'] });
  game.spawnTimer = Infinity;
  game.zombies.push({ ...game.player, hp: 2, damage: 26, radius: 9, speed: 0 });
  update(game, .01, idle);
  assert.equal(game.player.health, 124);

  let raw;
  const storage = () => ({ setItem: (_, data) => { raw = data; }, getItem: () => raw });
  writeSave(storage, { unlocked: 1, inventory: { health: game.player.health, perks: [...game.player.perks] } });
  const { unlocked, inventory } = readSave(storage, stations.length);
  assert.equal(createGame(stations[unlocked], inventory).player.health, 124);
  assert.equal(createGame(stations[unlocked], { ...inventory, perks: [] }).player.health, 100);
});

test('every health station sells up to 50 HP for 250 points with a 100 HP cap', () => {
  for (const station of stations) {
    const game = createGame(station, { points: 249, health: 39, perks: ['iron'] });
    game.spawnTimer = Infinity;
    const machine = game.shops.health;
    for (let step = 0; step < 12; step++) update(game, .05, { ...idle, y: -1 });
    for (let step = 0; step < 40 && game.player.x < machine.x; step++) {
      update(game, .05, { ...idle, x: 1 });
    }
    assert.equal(interaction(game)?.shop, machine, station.name);
    interact(game);
    assert.equal(game.player.health, 39);
    assert.equal(game.points, 249);

    game.points = 1_000;
    for (const expected of [89, 100]) {
      interact(game);
      assert.equal(game.player.health, expected);
    }
    assert.equal(game.points, 500);
    assert.match(interaction(game)?.label, /100 HP CAP/);
    interact(game);
    assert.equal(game.points, 500);
    game.player.health = 120;
    interact(game);
    assert.equal(game.player.health, 120);
    assert.equal(game.points, 500);
  }
});

test('all 22 stops have distinct landmark scenes and the named landmarks are anchored to their stations', () => {
  assert.equal(new Set(stations.map(({ scenery }) => scenery)).size, 22);
  assert.deepEqual(stations.filter(({ scenery }) => ['beury', 'morgan'].includes(scenery))
    .map(({ index, name }) => [index, name]), [[5, 'Erie'], [9, 'Cecil B. Moore']]);
});

test('arena titles appear only near the player, with one prompt for the current interaction', () => {
  const game = createGame(stations[9], { health: 50 });
  const scene = { fillRect() {}, save() {}, restore() {}, translate() {} };
  const visible = [];
  const labels = {
    clearRect() { visible.length = 0; },
    fillRect() {},
    measureText(value) { return { width: value.length * 6 }; },
    fillText(value) { visible.push(value); },
  };
  const titlesAt = (point) => {
    place(game, point);
    draw(scene, labels, 640, game, null, 'E');
    return [...visible];
  };
  const { health, hire } = game.shops;
  assert.deepEqual(titlesAt({ x: 15, y: 270 }), []);
  assert.deepEqual(titlesAt({ x: health.x, y: health.y + 35 }), ['HEALTH STATION']);
  assert.deepEqual(titlesAt(health), ['[E] HEALTH STATION · +50 HP · 250 PT']);
  assert.deepEqual(titlesAt({ x: hire.x, y: hire.y + 35 }), [hire.role.name.toUpperCase()]);

  const survivor = game.survivors[0];
  assert.deepEqual(titlesAt({ x: survivor.x, y: survivor.y + 30 }), ['SURVIVOR']);
  game.rescueFailed = true;
  const { rescue } = game.station;
  assert.deepEqual(titlesAt({ x: rescue.x, y: rescue.y + 35 }), ['RESCUE FAILED']);

  dropAtPlayer(game, 'nuke');
  assert.deepEqual(titlesAt({ x: rescue.x + 30, y: rescue.y + 35 }), ['NUKE']);
  assert.deepEqual(titlesAt({ x: 15, y: 270 }), []);
});

test('hired fighter follows, fights, persists, dies, and can be replaced later', () => {
  const game = createGame(stations[4], { points: 1_500, hireSeed: 12, lastHireStop: -1 });
  place(game, game.shops.hire);
  assert.equal(interaction(game)?.action, 'hire');
  interact(game);
  assert.equal(game.points, 0);
  assert.ok(game.ally);
  assert.equal(game.lastHireStop, 4);

  const ally = game.ally;
  game.zombies.push({ kind: 'walker', x: ally.x + 95, y: ally.y, hp: 8, speed: 0, damage: 13, radius: 9, hurt: 0 });
  game.spawnTimer = Infinity;
  update(game, .4, idle);
  assert.ok(game.bullets.length > 0 || game.zombies[0].hp < 8);

  game.ally.hp = 1;
  game.ally.fireCooldown = Infinity;
  game.zombies = [{ kind: 'walker', x: game.ally.x, y: game.ally.y, hp: 8, speed: 0, damage: 13, radius: 9, hurt: 0, attackTime: 0 }];
  update(game, .01, idle);
  assert.equal(game.ally, null);

  const replacement = createGame(stations[9], { points: 1_500, hireSeed: 12, lastHireStop: 4, ally: null });
  place(replacement, replacement.shops.hire);
  assert.equal(interaction(replacement)?.action, 'hire');
});

test('optional rescue awards one 500-point bonus without opening the exit', () => {
  assert.deepEqual(stations.filter(({ rescue }) => rescue).map(({ index }) => index + 1), [6, 10, 15, 22]);
  const station = stations[5];
  assert.equal(station.objective.type, 'quota');
  const game = createGame(station);
  game.spawnTimer = Infinity;
  assert.equal(game.survivors.length, 2);
  assert.ok(game.survivors.every(({ hp, maxHp }) => hp === 80 && maxHp === 80));
  place(game, station.exit);
  assert.equal(interaction(game)?.action, undefined);
  for (const survivor of game.survivors) {
    place(game, survivor);
    assert.equal(interaction(game)?.action, 'rescue');
    interact(game);
    assert.equal(survivor.following, true);
    place(game, station.exit);
    assert.equal(interaction(game)?.action, 'extract');
    interact(game);
  }
  assert.equal(objectiveDone(game), false);
  assert.equal(game.points, 500);
  assert.deepEqual([...game.rescueRewards], [station.index]);
  interact(game);
  assert.equal(game.phase, 'playing');
  game.kills = station.objective.count;
  interact(game);
  assert.equal(game.phase, 'cleared');

  const revisited = createGame(station, { rescueRewards: [station.index] });
  revisited.kills = station.objective.count;
  for (const survivor of revisited.survivors) survivor.following = true;
  place(revisited, station.exit);
  assert.equal(interaction(revisited)?.action, 'extract');
  interact(revisited);
  assert.ok(revisited.survivors.every(({ rescued }) => rescued));
  assert.equal(revisited.points, 0);
  interact(revisited);
  assert.equal(revisited.phase, 'cleared');

  const failed = createGame(station);
  failed.rescueFailed = true;
  failed.kills = station.objective.count;
  place(failed, station.exit);
  interact(failed);
  assert.equal(failed.phase, 'cleared');
});

test('a survivor dies permanently and loses the optional bonus without blocking escape', () => {
  const station = stations[5];
  const game = createGame(station);
  game.spawnTimer = Infinity;
  const survivor = game.survivors[0];
  game.zombies.push({ x: survivor.x, y: survivor.y, hp: 2, damage: 80, radius: 9, speed: 0 });
  update(game, .01, idle);
  assert.equal(survivor.hp, 0);
  assert.equal(game.rescueFailed, true);

  place(game, station.rescue);
  assert.equal(interaction(game)?.action, undefined);
  interact(game);
  assert.equal(survivor.hp, 0);

  let raw;
  const storage = () => ({ setItem: (_, data) => { raw = data; }, getItem: () => raw });
  writeSave(storage, { inventory: { rescueLosses: { [station.index]: [survivor.id, survivor.id, 10] } } });
  const { inventory } = readSave(storage, stations.length);
  assert.deepEqual(inventory.rescueLosses, { [station.index]: [survivor.id] });
  const revisited = createGame(station, inventory);
  assert.deepEqual(revisited.survivors.map(({ hp }) => hp), [0, 80]);
  assert.equal(revisited.rescueFailed, true);
  assert.equal(createGame(stations[9], inventory).rescueFailed, false);
  revisited.kills = station.objective.count;
  place(revisited, station.exit);
  interact(revisited);
  assert.equal(revisited.phase, 'cleared');
  assert.equal(revisited.points, 0);
});

test('every stop sells one or two reachable perks for 1,200 points', () => {
  const seen = new Set();
  for (const station of stations) {
    const game = createGame(station);
    game.spawnTimer = Infinity;
    update(game, 1, { ...idle, y: -1 });
    assert.ok(game.shops.perks.length >= 1 && game.shops.perks.length <= 2, station.name);
    for (const machine of game.shops.perks) {
      assert.equal(machine.y, game.shops.wall[0].y, station.name);
      assert.ok(station.obstacles.every(({ x, y, w, h }) =>
        machine.x <= x - 4 || machine.x >= x + w + 4 || machine.y <= y - 4 || machine.y >= y + h + 4), station.name);
      game.points = 1_199;
      for (let i = 0; i < 100 && Math.abs(machine.x - game.player.x) > 5; i++) {
        update(game, .05, { ...idle, x: Math.sign(machine.x - game.player.x) });
      }
      assert.equal(interaction(game)?.shop, machine, station.name);
      interact(game);
      assert.equal(game.player.perks.has(machine.perk), false);
      assert.equal(game.points, 1_199);
      assert.equal(game.shopNotice.message, 'Need 1 more points');

      game.points = 1_200;
      interact(game);
      assert.equal(game.points, 0);
      assert.ok(game.player.perks.has(machine.perk));
      assert.match(interaction(game).label, /OWNED/);
      game.points = 1_200;
      interact(game);
      assert.equal(game.points, 1_200);
      seen.add(machine.perk);
    }
  }
  assert.deepEqual(seen, new Set(Object.keys(perks)));
});

test('Iron Tonic improves current and maximum health and defeat clears every perk', () => {
  const game = createGame(stations[0], { points: 1_200, perks: ['quick', 'reserve'] });
  place(game, game.shops.perks[0]);
  game.player.health = 20;
  interact(game);
  assert.equal(game.player.health, 70);
  assert.equal(game.player.maxHealth, 150);
  game.zombies.push({ ...game.player, hp: 2, radius: 9, speed: 0, damage: 80 });
  update(game, 0, idle);
  assert.equal(game.phase, 'defeated');
  assert.equal(game.player.perks.size, 0);
  assert.equal(game.player.maxHealth, 100);
});

test('Quick Fizz shortens manual reloads and an exhausted reserve stops refills', () => {
  const game = createGame(stations[0], { perks: ['quick'] });
  const ammo = weaponAmmo(game.player);
  assert.equal(ammo.reserve, 40);
  Object.assign(ammo, { rounds: 0, reserve: 2 });
  reloadWeapon(game);
  assert.equal(ammo.reload, .85 * .65);
  update(game, .56, idle);
  assert.equal(ammo.rounds, 2);
  assert.equal(ammo.reserve, 0);
  reloadWeapon(game);
  assert.equal(ammo.reload, 0);
});

test('Twin Shot doubles projectile damage and speeds up firing for the same ammo cost', () => {
  const game = createGame(stations[0], { perks: ['twin'] });
  game.zombies.push({ x: 122, y: 192, hp: 2, radius: 9, speed: 0 });
  update(game, 0, { ...idle, attack: true, aim: { x: 122, y: 180 } });
  assert.equal(game.player.cooldown, .27 * .75);
  assert.equal(weaponAmmo(game.player).rounds, 9);
  update(game, .2, idle);
  assert.equal(game.kills, 1);
  assert.equal(game.points, 100);
});

test('Cherry Circuit only shocks when a reload starts and can stun nearby zombies', () => {
  const game = createGame(stations[0], { perks: ['cherry', 'quick'] });
  const ammo = weaponAmmo(game.player);
  const near = { x: 95, y: 192, hp: 3, radius: 9, damage: 10, speed: 25 };
  const far = { ...near, x: 126 };
  game.zombies.push(near, far);
  reloadWeapon(game);
  assert.equal(game.effects.length, 0);
  ammo.rounds = 0;
  reloadWeapon(game);
  reloadWeapon(game);
  assert.equal(near.hp, 1);
  assert.equal(far.hp, 3);
  assert.equal(game.effects.filter(({ kind }) => kind === 'shock').length, 1);
  update(game, .2, idle);
  assert.equal(near.x, 95);
  assert.ok(near.stun > 0);
});

test('Scavenger Brew drops collectible points and refills finite reserves', (t) => {
  let roll = 0;
  t.mock.method(Math, 'random', () => roll);
  const game = createGame(stations[0], { perks: ['scavenger'] });
  const ammo = weaponAmmo(game.player);
  ammo.reserve = 38;
  game.player.slot = 1;
  game.spawnTimer = Infinity;
  const fire = { ...idle, attack: true, aim: { x: 100, y: 180 } };
  for (const value of [0, .2]) {
    roll = value;
    game.zombies.push({ x: 100, y: 192, hp: 2, radius: 9, speed: 0 });
    update(game, 0, fire);
    update(game, .42, idle);
  }
  assert.deepEqual(game.drops.map(({ kind }) => kind), ['points', 'ammo']);
  place(game, { x: 100, y: 192 });
  update(game, 0, idle);
  assert.equal(game.points, 350);
  assert.equal(ammo.reserve, 40);
  assert.equal(game.drops.length, 0);
});

test('Reserve Runner adds physical ammo and reloads holstered weapons from that reserve', () => {
  const game = createGame(stations[4], { points: 1_200, loadout: ['pistol', 'machete', 'shotgun-1', '', ''] });
  const ammo = weaponAmmo(game.player);
  Object.assign(ammo, { rounds: 2, reserve: 1 });
  place(game, game.shops.perks[0]);
  interact(game);
  assert.equal(ammo.reserveCapacity, 60);
  assert.equal(ammo.reserve, 21);
  update(game, 3, idle);
  assert.equal(ammo.rounds, 2);
  game.player.slot = 2;
  assert.equal(weaponAmmo(game.player).reserve, 30);
  update(game, 2.5, idle);
  assert.equal(ammo.rounds, 2);
  update(game, .5, idle);
  assert.equal(ammo.rounds, 10);
  assert.equal(ammo.reserve, 13);
});

test('normal kills can drop each power-up, and uncollected drops expire after 15 seconds', (t) => {
  const rolls = [.5, .95, .125, .95, .375, .95, .625, .95, .95];
  t.mock.method(Math, 'random', () => 0);
  const game = createGame(stations[0]);
  Math.random.mock.mockImplementation(() => rolls.shift());
  game.spawnTimer = Infinity;
  game.player.slot = 1;
  const fire = { ...idle, attack: true, aim: { x: 114, y: 180 } };
  for (let i = 0; i < 5; i++) {
    game.zombies.push({ x: 114, y: 192, hp: 2, radius: 9, speed: 0 });
    update(game, 0, fire);
    update(game, .42, idle);
  }
  assert.deepEqual(game.drops.map(({ kind }) => kind), Object.keys(powerUps));
  assert.equal(game.drops[0].expires, .42 + 15);
  update(game, 15, idle);
  assert.equal(game.drops.length, 0);
});

test('Max Ammo fills carried magazines and reserves and completes any pending reload', () => {
  const game = createGame(stations[0], { loadout: ['pistol', 'machete', 'frag-grenade', '', ''], perks: ['reserve'] });
  const pistol = weaponAmmo(game.player);
  Object.assign(pistol, { rounds: 1, reserve: 2, reload: .65 });
  game.player.slot = 2;
  const throwable = weaponAmmo(game.player);
  Object.assign(throwable, { rounds: 0, reserve: 0, holstered: 2 });
  game.player.slot = 1;
  dropAtPlayer(game, 'maxAmmo');
  update(game, 0, idle);
  assert.deepEqual([pistol.rounds, pistol.reserve, pistol.reload], [10, 60, 0]);
  assert.deepEqual([throwable.rounds, throwable.reserve, throwable.holstered], [3, 18, 0]);
  assert.equal(game.drops.length, 0);
});

test('Double Points and Insta-Kill stack, expire after 30 seconds, and reset on a new station', (t) => {
  t.mock.method(Math, 'random', () => .5);
  const game = createGame(stations[0]);
  game.spawnTimer = Infinity;
  dropAtPlayer(game, 'doublePoints');
  dropAtPlayer(game, 'instaKill');
  dropAtPlayer(game, 'points');
  update(game, 0, idle);
  assert.equal(game.points, 100);
  assert.deepEqual(game.powerUpTimers, { doublePoints: 30, instaKill: 30 });
  assert.deepEqual(createGame(stations[1]).powerUpTimers, { doublePoints: 0, instaKill: 0 });

  const fire = { ...idle, attack: true, aim: { x: 122, y: 180 } };
  const armored = { x: 122, y: 192, hp: 5, armor: 3, radius: 9, speed: 0 };
  game.zombies.push(armored);
  update(game, 0, fire);
  update(game, .2, idle);
  assert.equal(game.kills, 1);
  assert.equal(game.points, 300);
  assert.equal(armored.armor, 0);

  update(game, 29.8, idle);
  const next = { ...armored, hp: 2 };
  game.zombies.push(next);
  update(game, 0, fire);
  update(game, .3, idle);
  assert.equal(next.hp, 1);
  update(game, 0, fire);
  update(game, .3, idle);
  assert.equal(game.kills, 2);
  assert.equal(game.points, 400);
});

test('Nuke clears every live zombie, advances the quota, and avoids chain explosions or drops', (t) => {
  const game = createGame(stations[11], { perks: ['scavenger'] });
  const random = t.mock.method(Math, 'random', () => .99);
  game.kills = game.station.objective.count - 2;
  game.zombies.push(
    { x: game.player.x + 5, y: game.player.y, kind: 'exploder', hp: 3, fuse: .1, damage: 30 },
    { x: game.station.width - 15, y: 192, kind: 'armored', hp: 3, armor: 3 },
    { x: 200, y: 192, hp: 0 },
  );
  dropAtPlayer(game, 'nuke');
  update(game, .1, idle);
  assert.equal(game.zombies.length, 0);
  assert.equal(game.points, 200);
  assert.equal(game.player.health, 100);
  assert.equal(game.spawnTimer, 3);
  assert.equal(game.drops.length, 0);
  assert.equal(random.mock.callCount(), 0);
  assert.equal(objectiveDone(game), true);
  assert.equal(game.effects.filter(({ kind }) => kind === 'death').length, 2);
  assert.ok(game.effects.some(({ kind }) => kind === 'nuke'));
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
  const game = createGame(station, { perks: ['iron', 'reserve'] });
  place(game, station.objective);
  interact(game);
  place(game, { x: 40, y: 192 });
  game.generator.health = 10;
  game.zombies.push({ x: station.objective.x, y: station.objective.y, hp: 2, damage: 13, radius: 9, hurt: 0 });
  update(game, .05, idle);
  assert.equal(game.player.health, 150);
  assert.equal(game.phase, 'defeated');
  assert.equal(game.failure, 'generator');
  assert.equal(game.player.perks.size, 2);
  assert.equal(createGame(station).generator.health, 200);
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
  const { readyAt } = game.shops.box;
  assert.ok(readyAt >= 10 && readyAt <= 15);
  assert.equal(interaction(game).action, undefined);
  place(game, game.station.exit);
  game.taskDone = true;
  assert.equal(interaction(game).action, undefined);
  update(game, readyAt, idle);
  const weapon = game.shops.box.reward;
  assert.deepEqual(game.player.loadout, inventory.loadout);
  place(game, game.shops.box);
  assert.match(interaction(game).detail, /slot 2/);
  interact(game);
  assert.equal(game.shops.box.reward, null);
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
  Object.assign(ranged.zombie, { hp: 4, x: ranged.player.x + 75, y: ranged.player.y });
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

test('a box reward waits for pickup and fills the first empty slot', () => {
  const game = createGame(stations[4], { points: 950 });
  place(game, game.shops.box);
  interact(game);
  update(game, 15, idle);
  const reward = game.shops.box.reward;
  assert.equal(game.player.loadout[2], '');
  interact(game);
  assert.equal(game.player.loadout[2], reward.id);
  assert.equal(game.points, 0);
});

test('station health compounds and upgrades start at five with gaps of four to six', () => {
  for (const hireSeed of [7, 123, 4523]) {
    let multiplier = 1;
    let last = 0;
    for (const station of stations) {
      const { shops, balance } = createGame(station, { hireSeed });
      const growth = balance.hpMultiplier / multiplier;
      if (station.index) assert.ok(growth >= 1.02 - 1e-10 && growth <= 1.05 + 1e-10);
      multiplier = balance.hpMultiplier;
      if (!shops.upgrade) continue;
      const gap = station.index + 1 - last;
      assert.ok(last ? gap >= 4 && gap <= 6 : gap === 5);
      last = station.index + 1;
    }
    assert.ok(stations.length - last < 6);
  }
});

test('a weapon upgrade doubles damage once and is lost on replacement', () => {
  const game = createGame(stations[4], { points: 5000 });
  place(game, game.shops.upgrade);
  interact(game);
  interact(game);
  assert.equal(game.points, 2500);
  update(game, 0, { ...idle, attack: true, aim: { x: 300, y: 240 } });
  assert.equal(game.bullets[0].damage, 2);
  game.player.loadout.splice(2, 3, 'smg-1', 'shotgun-2', 'assault-rifle-1');
  place(game, game.shops.wall[0]);
  interact(game);
  assert.equal(game.player.upgrades.size, 0);
});

test('healing starts after 15 safe seconds, resets on damage and respects Iron Tonic', () => {
  const game = createGame(stations[0], { perks: ['iron'], health: 120 });
  game.spawnTimer = Infinity;
  update(game, 15, idle);
  assert.equal(game.player.health, 120);
  update(game, 1, idle);
  assert.equal(game.player.health, 130);
  game.zombies.push({ ...game.player, hp: 2, damage: 10, radius: 9, speed: 0 });
  update(game, 0, idle);
  game.zombies = [];
  update(game, 14, idle);
  assert.equal(game.player.health, 120);
  update(game, 4, idle);
  assert.equal(game.player.health, 150);
});

test('generator defenses cost points, fire at zombies and absorb damage until destroyed', () => {
  const game = createGame(stations[4], { points: 4000 });
  const [turret, barrier] = game.shops.defenses;
  for (const item of [turret, barrier]) {
    place(game, item);
    interact(game);
    interact(game);
    assert.equal(item.hp, item.maxHp);
  }
  assert.equal(game.points, 2000);
  const generator = game.station.objective;
  place(game, generator);
  interact(game);
  game.spawnTimer = Infinity;
  place(game, { x: 50, y: 200 });
  game.zombies.push(...[turret, generator].map(({ x, y }) => ({
    x, y, hp: 5, damage: 25, radius: 9, speed: 0, hurt: 0,
  })));
  update(game, .01, idle);
  assert.equal(game.zombies[0].hp, 3);
  assert.equal(turret.hp, 75);
  assert.equal(barrier.hp, 125);
  assert.equal(game.generator.health, 200);
  for (const zombie of game.zombies) zombie.hp = 50;
  for (let i = 0; i < 6; i++) update(game, 1, idle);
  assert.equal(turret.hp, 0);
  assert.equal(barrier.hp, 0);
  assert.ok(game.generator.health < 200);
});

test('each station rolls new drop odds and keeps the nuke rare', (t) => {
  let roll = 0;
  t.mock.method(Math, 'random', () => roll);
  const first = createGame(stations[0]).balance;
  roll = .99;
  const second = createGame(stations[1]).balance;
  assert.equal(first.dropChance, .08);
  assert.ok(second.dropChance > first.dropChance && second.dropChance <= .16);
  for (const { drops } of [first, second]) {
    let previous = 0;
    const weights = {};
    for (const { kind, threshold } of drops) {
      weights[kind] = threshold - previous;
      previous = threshold;
    }
    assert.ok(weights.nuke > 0 && weights.nuke < weights.maxAmmo);
  }
});

test('upgrade and generator stands are reachable and show their interaction prompts', () => {
  const scene = { fillRect() {}, save() {}, restore() {}, translate() {} };
  const labels = { clearRect() {}, fillRect() {}, measureText() { return { width: 80 }; }, fillText() {} };
  for (const station of stations) {
    const game = createGame(station, { points: 5000 });
    for (const item of [game.shops.upgrade, ...game.shops.defenses].filter(Boolean)) {
      place(game, item);
      assert.equal(interaction(game)?.shop, item);
      assert.ok(!station.obstacles.some(({ x, y, w, h }) =>
        item.x > x - 4 && item.x < x + w + 4 && item.y > y - 4 && item.y < y + h + 4));
      game.camera = Math.min(station.width - 640, Math.max(0, item.x - 320));
      draw(scene, labels, 640, game, null, 'E');
    }
  }
});

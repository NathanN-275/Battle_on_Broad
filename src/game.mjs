import { arsenal, defaultLoadout, equippedWeapon, getWeapon, muzzleOffset } from './weapons.mjs';
import { perks, readPerks } from './perks.mjs';
import { powerUps } from './power-ups.mjs';
import { stationShops } from './shops.mjs';

export const VIEW = { width: 640, height: 252 };
const STREET = { top: 147, bottom: 237 };
export const ZOMBIE_ATTACK_TIME = .5;
export const ZOMBIE_DEATH_TIME = .75;
export const EXPLODER_RADIUS = 38;
export const NUKE_FLASH_TIME = .65;
export const PLAYER_HURT_TIME = .75;
const STALKER_POUNCE_TIME = .26;
const BASE_HEALTH = 100;
const IRON_HEALTH = 50;
const SPARE_MAGAZINES = 4;
const BONUS_MAGAZINES = 2;
const HOLSTER_RELOAD_TIME = 3;
const POWER_UP_DROP_CHANCE = .125;
const POWER_UP_DROP_LIFETIME = 15;
const powerUpKinds = Object.keys(powerUps);
const enemies = {
  walker: { stop: 1, hp: 2, speed: 22, damage: 13, radius: 9 },
  runner: { stop: 2, hp: 2, speed: 45, damage: 17, radius: 8 },
  crawler: { stop: 3, hp: 2, speed: 29, damage: 12, radius: 8, height: 5 },
  sleeper: { stop: 4, hp: 2, speed: 37, damage: 15, radius: 9, height: 4, dormant: true },
  thrower: { stop: 6, hp: 3, speed: 19, damage: 12, radius: 9 },
  spitter: { stop: 7, hp: 3, speed: 20, damage: 9, radius: 9 },
  dog: { stop: 8, hp: 2, speed: 57, damage: 18, radius: 8, height: 7 },
  armored: { stop: 9, hp: 3, armor: 3, speed: 18, damage: 19, radius: 10 },
  stalker: { stop: 10, hp: 3, speed: 28, damage: 23, radius: 8 },
  exploder: { stop: 12, hp: 3, speed: 27, damage: 30, radius: 11 },
  brute: { stop: 14, hp: 5, speed: 17, damage: 25, radius: 13 },
  screamer: { stop: 16, hp: 2, speed: 25, damage: 9, radius: 8 },
};
const spawnOrder = Object.keys(enemies).reverse();
const crowdLimit = (station) => 5 + Math.floor(station.index / 6);
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export function createGame(station, inventory = {}) {
  const ownedPerks = new Set(readPerks(inventory.perks));
  const maxHealth = BASE_HEALTH + (ownedPerks.has('iron') ? IRON_HEALTH : 0);
  return {
    station, phase: 'playing', camera: 0, kills: 0, taskDone: false,
    player: {
      x: station.index === 0 ? 76 : 54, y: 192, health: maxHealth, maxHealth, angle: 0, cooldown: 0, hurt: 0, slot: 0, moving: false,
      loadout: [...(inventory.loadout ?? defaultLoadout)], magazines: new Map(), actionTime: 0,
      perks: ownedPerks,
    },
    points: inventory.points ?? 0, shops: stationShops(station), shopNotice: null,
    powerUpTimers: { doublePoints: 0, instaKill: 0 }, powerUpNotice: null,
    zombies: [], bullets: [], throws: [], acidPools: [], drops: [], effects: [], spawnTimer: .65, spawned: 0, time: 0,
    parts: new Set(), generator: { active: false, elapsed: 0, health: 100, hurt: 0 },
  };
}

export function objectiveDone(game) {
  const { objective } = game.station;
  return objective.type === 'quota' ? game.kills >= objective.count : game.taskDone;
}

export function objectiveText(game) {
  const { objective } = game.station;
  if (objectiveDone(game)) return 'Exit open · Head right';
  if (objective.type === 'quota') return `Defeat zombies · ${game.kills}/${objective.count}`;
  if (objective.type === 'defend' && game.generator.active) {
    return `Defend generator · ${Math.ceil(objective.duration - game.generator.elapsed)}s · ${game.generator.health}%`;
  }
  if (objective.type === 'assemble') {
    return game.parts.size === objective.parts.length ? 'Combine parts at the workbench'
      : `${objective.label} · ${game.parts.size}/${objective.parts.length}`;
  }
  return objective.label;
}

export function interaction(game) {
  const { objective, exit } = game.station;
  if (!objectiveDone(game) && objective.type !== 'quota') {
    if (objective.type === 'assemble') {
      const part = objective.parts.find(({ name, x, y }) => !game.parts.has(name) && distance(game.player, { x, y }) < 21);
      if (part) return { action: 'collect', label: 'TAKE ' + part.name.toUpperCase(), part: part.name };
    }
    if (distance(game.player, objective) < 26) {
      if (objective.type === 'task') return { action: 'task', label: 'USE PANEL' };
      if (objective.type === 'defend' && !game.generator.active) return { action: 'defend', label: 'START GENERATOR' };
      if (objective.type === 'assemble') return game.parts.size === objective.parts.length
        ? { action: 'task', label: 'COMBINE PARTS' }
        : { label: 'FIND FUSE AND CABLE' };
    }
  }
  if (distance(game.player, exit) < 29) return objectiveDone(game)
    ? { action: 'exit', label: 'TAKE EXIT' } : { label: 'COMPLETE OBJECTIVE' };
  const wall = game.shops.wall.find((offer) => distance(game.player, offer) < 24);
  if (wall) return { action: 'buy', label: `BUY ${wall.weapon.name.toUpperCase()} · ${wall.price} PT`, shop: wall };
  const { box } = game.shops;
  if (box && distance(game.player, box) < 24) {
    return { action: 'buy', label: `MYSTERY BOX · ${box.price} PT`, shop: box };
  }
  const machine = game.shops.perks.find((offer) => distance(game.player, offer) < 20);
  if (machine) {
    const { name, effect } = perks[machine.perk];
    return game.player.perks.has(machine.perk) ? { label: `${name.toUpperCase()} · OWNED`, shop: machine }
      : { action: 'buy', label: `BUY ${name.toUpperCase()} · ${machine.price.toLocaleString()} PT`, detail: effect, shop: machine };
  }
  return null;
}

function buy(game, shop) {
  const { player } = game;
  const notify = (message) => { game.shopNotice = { message, expires: game.time + 3 }; };
  if (game.points < shop.price) {
    notify(`Need ${shop.price - game.points} more points`);
    return;
  }
  if (shop.perk) {
    player.perks.add(shop.perk);
    game.points -= shop.price;
    if (shop.perk === 'iron') {
      player.maxHealth += IRON_HEALTH;
      player.health += IRON_HEALTH;
    }
    if (shop.perk === 'reserve') {
      for (const ammo of player.magazines.values()) {
        const bonus = ammo.capacity * BONUS_MAGAZINES;
        ammo.reserveCapacity += bonus;
        ammo.reserve += bonus;
      }
    }
    const { name, effect } = perks[shop.perk];
    notify(`${name} · ${effect}`);
    return;
  }
  if (shop.weapon && player.loadout.includes(shop.weapon.id)) {
    notify(`${shop.weapon.name} already equipped`);
    return;
  }
  const available = shop.weapon ? [shop.weapon] : arsenal.filter((weapon) => !player.loadout.includes(weapon.id));
  const weapon = available[Math.floor(Math.random() * available.length)];
  const emptySlot = player.loadout.indexOf('');
  const slot = emptySlot >= 0 ? emptySlot : player.slot;
  player.magazines.delete(player.loadout[slot]);
  player.loadout[slot] = weapon.id;
  player.slot = slot;
  game.points -= shop.price;
  if (shop === game.shops.box) {
    shop.reward = weapon;
    shop.revealedUntil = game.time + 2;
  }
  notify(`${weapon.name} equipped in slot ${slot + 1}`);
}

export function interact(game) {
  if (game.phase !== 'playing') return;
  const target = interaction(game);
  if (target?.action === 'collect') game.parts.add(target.part);
  if (target?.action === 'task') game.taskDone = true;
  if (target?.action === 'defend') {
    game.generator.active = true;
    game.spawnTimer = 0;
  }
  if (target?.action === 'exit') game.phase = 'cleared';
  if (target?.action === 'buy') buy(game, target.shop);
}

function move(game, entity, dx, dy, margin) {
  const blocked = (x, y) => game.station.obstacles.some((o) =>
    x > o.x - margin && x < o.x + o.w + margin && y > o.y - margin && y < o.y + o.h + margin);
  const x = clamp(entity.x + dx, 12, game.station.width - 12);
  const y = clamp(entity.y + dy, STREET.top, STREET.bottom);
  if (!blocked(x, entity.y)) entity.x = x;
  if (!blocked(entity.x, y)) entity.y = y;
}

function spawnZombie(game, kind, x, y, variant, angle) {
  game.zombies.push({
    kind, ...enemies[kind], x: clamp(x, 15, game.station.width - 15), y,
    hurt: 0, throwCooldown: 0, attackTime: 0, variant, angle, moving: false,
  });
}

function spawn(game, defending) {
  const { station, player, spawned } = game;
  const lineup = spawnOrder.filter((kind) => enemies[kind].stop <= station.index + 1);
  const kind = lineup[spawned % lineup.length];
  const right = defending ? spawned % 2 === 0 : player.x < station.width / 2;
  const center = defending ? station.objective.x : player.x;
  const offset = defending ? 110 : 245;
  spawnZombie(game, kind, center + (right ? offset : -offset), [182, 222, 153, 202][spawned % 4],
    Math.floor(spawned / lineup.length) % 2, right ? Math.PI : 0);
  game.spawned++;
}

function wakeSleeper(zombie) {
  zombie.dormant = false;
  delete zombie.height;
}

function awardPoints(game, points) {
  game.points += points * (game.time < game.powerUpTimers.doublePoints ? 2 : 1);
}

function defeatZombie(game, zombie, points) {
  zombie.hp = 0;
  game.kills++;
  awardPoints(game, points);
  game.effects.push({ kind: 'death', zombie, time: ZOMBIE_DEATH_TIME });
}

function hit(game, zombie, damage, points) {
  const wasDormant = zombie.dormant;
  if (game.time < game.powerUpTimers.instaKill) damage = zombie.hp + (zombie.armor ?? 0);
  const absorbed = Math.min(damage, zombie.armor ?? 0);
  if (absorbed) zombie.armor -= absorbed;
  zombie.hp -= damage - absorbed;
  zombie.hurt = .14;
  game.effects.push({ kind: 'impact', x: zombie.x, y: zombie.y - (zombie.height ?? 12), time: .18 });
  if (zombie.hp <= 0) {
    defeatZombie(game, zombie, points);
    const roll = Math.random();
    const { x, y } = zombie;
    if (roll >= 1 - POWER_UP_DROP_CHANCE) {
      const kind = powerUpKinds[Math.floor(Math.random() * powerUpKinds.length)];
      game.drops.push({ x, y, kind, expires: game.time + POWER_UP_DROP_LIFETIME });
    } else if (roll < .35 && game.player.perks.has('scavenger')) {
      game.drops.push({ x, y, kind: roll < .175 ? 'points' : 'ammo', expires: game.time + 14 });
    }
    if (zombie.kind === 'exploder') detonateZombie(game, zombie);
  } else if (wasDormant) {
    wakeSleeper(zombie);
  }
}

export function weaponAmmo(player, weapon = equippedWeapon(player)) {
  if (!weapon?.rounds) return null;
  const { magazines } = player;
  if (!magazines.has(weapon.id)) {
    const spares = SPARE_MAGAZINES + (player.perks.has('reserve') ? BONUS_MAGAZINES : 0);
    const reserve = weapon.rounds * spares;
    magazines.set(weapon.id, { rounds: weapon.rounds, capacity: weapon.rounds, reserve, reserveCapacity: reserve, reload: 0, holstered: 0 });
  }
  return magazines.get(weapon.id);
}

function refillMagazine(ammo) {
  const transfer = Math.min(ammo.capacity - ammo.rounds, ammo.reserve);
  ammo.rounds += transfer;
  ammo.reserve -= transfer;
}

function updateMagazines(player, dt) {
  const selected = player.loadout[player.slot];
  for (const [id, ammo] of player.magazines) {
    if (ammo.reload) {
      ammo.reload = Math.max(0, ammo.reload - dt);
      if (!ammo.reload) refillMagazine(ammo);
    } else if (id !== selected && ammo.rounds < ammo.capacity && ammo.reserve && player.perks.has('reserve')) {
      ammo.holstered += dt;
      if (ammo.holstered >= HOLSTER_RELOAD_TIME) {
        refillMagazine(ammo);
        ammo.holstered = 0;
      }
      continue;
    }
    ammo.holstered = 0;
  }
}

function activatePowerUp(game, kind) {
  const { player } = game;
  const { duration } = powerUps[kind];
  if (duration) {
    game.powerUpTimers[kind] = game.time + duration;
    return;
  }
  if (kind === 'maxAmmo') {
    for (const id of player.loadout) {
      const weapon = getWeapon(id);
      if (!weapon?.rounds) continue;
      const ammo = weaponAmmo(player, weapon);
      ammo.rounds = ammo.capacity;
      ammo.reserve = ammo.reserveCapacity;
      ammo.reload = 0;
      ammo.holstered = 0;
    }
  } else if (kind === 'nuke') {
    for (const zombie of game.zombies) {
      if (zombie.hp > 0) defeatZombie(game, zombie, 100);
    }
    game.spawnTimer = Math.max(game.spawnTimer, 3);
    game.effects.push({ kind: 'nuke', x: player.x, y: player.y, time: NUKE_FLASH_TIME });
  }
  game.powerUpNotice = { kind, expires: game.time + 3 };
}

function collectDrops(game) {
  const { player } = game;
  game.drops = game.drops.filter((drop) => {
    if (game.time >= drop.expires) return false;
    const isPowerUp = Object.hasOwn(powerUps, drop.kind);
    if (distance(player, drop) > (isPowerUp ? 19 : 13)) return true;
    if (isPowerUp) {
      activatePowerUp(game, drop.kind);
      return false;
    }
    if (drop.kind === 'points') {
      awardPoints(game, 50);
      return false;
    }
    const magazines = [equippedWeapon(player), ...player.loadout.map(getWeapon)];
    for (const weapon of magazines) {
      if (!weapon) continue;
      const ammo = weaponAmmo(player, weapon);
      if (!ammo || ammo.reserve === ammo.reserveCapacity) continue;
      ammo.reserve = Math.min(ammo.reserveCapacity, ammo.reserve + Math.ceil(ammo.capacity / 2));
      return false;
    }
    return true;
  });
}

function attack(game, aim) {
  const { player } = game;
  const weapon = equippedWeapon(player);
  if (player.cooldown > 0 || !weapon) return;
  const ammo = weaponAmmo(player, weapon);
  if (ammo && (!ammo.rounds || ammo.reload > 0)) return;

  const origin = { x: player.x, y: player.y - 12 };
  const angle = Math.atan2(aim.y - origin.y, aim.x - origin.x);
  const vx = Math.cos(angle);
  const vy = Math.sin(angle);
  player.angle = angle;
  const twinShot = Boolean(ammo && !weapon.throwable && !weapon.blast && player.perks.has('twin'));
  player.cooldown = weapon.cooldown * (twinShot ? .75 : 1);
  player.actionTime = .18;
  if (weapon.reach) {
    for (const zombie of game.zombies) {
      if (zombie.hp <= 0) continue;
      const dx = zombie.x - origin.x;
      const dy = zombie.y - (zombie.height ?? 12) - origin.y;
      const along = dx * vx + dy * vy;
      const across = Math.abs(dx * vy - dy * vx);
      if (along > -4 && Math.hypot(dx, dy) < weapon.reach + zombie.radius && across < 24) {
        hit(game, zombie, weapon.damage, 150);
      }
    }
    game.effects.push({ kind: 'swing', ...origin, angle, time: .16 });
    return;
  }

  ammo.rounds--;
  const offset = weapon.throwable ? 8 : muzzleOffset(weapon);
  const muzzle = { x: origin.x + vx * offset, y: origin.y + vy * offset };
  const remaining = weapon.throwable ? clamp(Math.hypot(aim.x - origin.x, aim.y - origin.y) - offset, 0, weapon.range) : weapon.range;
  const pellets = weapon.pellets ?? 1;
  const damage = weapon.damage * (twinShot ? 2 : 1);
  for (let i = 0; i < pellets; i++) {
    const direction = angle + (i - (pellets - 1) / 2) * .11;
    game.bullets.push({ ...muzzle, vx: Math.cos(direction), vy: Math.sin(direction), remaining, weapon, damage });
  }
  if (!weapon.throwable) {
    game.effects.push({ kind: 'muzzle', weaponId: weapon.id, time: .065 });
    for (const zombie of game.zombies) {
      if (zombie.hp > 0 && zombie.dormant && distance(zombie, player) <= 145) wakeSleeper(zombie);
    }
  }
}

function explode(game, bullet, travel) {
  const x = bullet.x + bullet.vx * travel;
  const y = bullet.y + bullet.vy * travel;
  const { blast, damage } = bullet.weapon;
  for (const zombie of game.zombies) {
    if (zombie.hp > 0 && Math.hypot(zombie.x - x, zombie.y - (zombie.height ?? 12) - y) <= blast + zombie.radius) {
      hit(game, zombie, damage, 100);
    }
  }
  game.effects.push({ kind: 'blast', x, y, radius: blast, time: .24 });
}

function advanceBullets(game, dt) {
  game.bullets = game.bullets.filter((bullet) => {
    const { weapon } = bullet;
    const step = Math.min(bullet.remaining, weapon.speed * dt);
    if (dt <= 0) return true;
    let closest = step;
    let target = null;
    for (const zombie of game.zombies) {
      if (zombie.hp <= 0) continue;
      const dx = zombie.x - bullet.x;
      const dy = zombie.y - (zombie.height ?? 12) - bullet.y;
      const along = dx * bullet.vx + dy * bullet.vy;
      const across = dx * bullet.vy - dy * bullet.vx;
      const squared = zombie.radius ** 2 - across ** 2;
      if (squared < 0) continue;
      const edge = Math.sqrt(squared);
      const entry = Math.max(0, along - edge);
      if (along + edge >= 0 && entry <= closest) {
        closest = entry;
        target = zombie;
      }
    }
    if (target || weapon.blast && step === bullet.remaining) {
      if (weapon.blast) explode(game, bullet, closest);
      else hit(game, target, bullet.damage, 100);
      return false;
    }
    bullet.x += step * bullet.vx;
    bullet.y += step * bullet.vy;
    bullet.remaining -= step;
    return bullet.remaining > 0 && bullet.x > 0 && bullet.x < game.station.width && bullet.y > 0 && bullet.y < VIEW.height;
  });
}

export function reloadWeapon(game) {
  const { player } = game;
  const weapon = equippedWeapon(player);
  const ammo = weaponAmmo(player, weapon);
  if (game.phase !== 'playing' || !ammo?.reserve || ammo.rounds === ammo.capacity || ammo.reload) return;
  ammo.reload = weapon.reloadTime * (player.perks.has('quick') ? .65 : 1);
  if (!player.perks.has('cherry')) return;

  const missing = 1 - ammo.rounds / ammo.capacity;
  const radius = 26 + 18 * missing;
  game.effects.push({ kind: 'shock', x: player.x, y: player.y, radius, time: .35 });
  for (const zombie of game.zombies) {
    if (zombie.hp <= 0 || distance(player, zombie) > radius) continue;
    zombie.stun = .5 + .65 * missing;
    hit(game, zombie, missing >= .8 ? 2 : 1, 100);
    if (game.phase !== 'playing') return;
  }
}

function damageTarget(game, attacksGenerator, damage) {
  const victim = attacksGenerator ? game.generator : game.player;
  if (victim.hurt > 0) return;
  victim.health = Math.max(0, victim.health - damage);
  victim.hurt = attacksGenerator ? .85 : PLAYER_HURT_TIME;
  if (victim.health === 0) {
    game.phase = 'defeated';
    game.failure = attacksGenerator ? 'generator' : 'player';
    game.player.perks.clear();
    game.player.maxHealth = BASE_HEALTH;
    game.player.health = Math.min(game.player.health, BASE_HEALTH);
  }
}

function damageHazard(game, hazard, radius, damage) {
  if (game.phase !== 'playing') return;
  if (distance(game.player, hazard) <= radius) damageTarget(game, false, damage);
  if (game.phase === 'playing' && game.generator.active && !game.taskDone
      && distance(game.station.objective, hazard) <= radius) damageTarget(game, true, damage);
}

function detonateZombie(game, zombie) {
  const { x, y, damage } = zombie;
  game.effects.push({ kind: 'zombie-blast', x, y, radius: EXPLODER_RADIUS, time: .32 });
  damageHazard(game, zombie, EXPLODER_RADIUS, damage);
}

function advanceAcid(game, dt) {
  game.acidPools = game.acidPools.filter((pool) => {
    if (pool.time <= 0) return false;
    damageHazard(game, pool, pool.radius, pool.damage);
    pool.time -= dt;
    return pool.time > 0;
  });
}

function advanceThrows(game, dt) {
  game.throws = game.throws.filter((toss) => {
    toss.time = Math.max(0, toss.time - dt);
    if (toss.time > 0) return true;
    if (toss.acid) {
      game.acidPools.push({ x: toss.x, y: toss.y, radius: 19, damage: toss.damage, time: 2.25 });
    } else if (game.phase === 'playing'
        && distance(toss, toss.generator ? game.station.objective : game.player) < 15) {
      damageTarget(game, toss.generator, toss.damage);
    }
    if (!toss.acid) game.effects.push({ kind: 'impact', x: toss.x, y: toss.y, time: .18 });
    return false;
  });
}

function attackAtRange(game, zombie, target, attacksGenerator, range, dt) {
  const acid = zombie.kind === 'spitter';
  const duration = acid ? .85 : .8;
  zombie.throwCooldown = Math.max(0, (zombie.throwCooldown ?? 0) - dt);
  if (range < 35 || range > (acid ? 142 : 124)) return false;
  if (zombie.throwCooldown === 0) {
    game.throws.push({
      fromX: zombie.x, fromY: zombie.y - 17,
      x: target.x, y: target.y, generator: attacksGenerator,
      damage: zombie.damage, time: duration, duration, acid,
    });
    zombie.throwCooldown = acid ? 3.1 : 2.4;
    zombie.attackTime = ZOMBIE_ATTACK_TIME;
  }
  return true;
}

function chargeExplosion(game, zombie, range, dt) {
  if (!zombie.fuse && range > 28) return false;
  if (!zombie.fuse) zombie.fuse = .65;
  else {
    zombie.fuse = Math.max(0, zombie.fuse - dt);
    if (!zombie.fuse) {
      zombie.hp = 0;
      detonateZombie(game, zombie);
    }
  }
  return true;
}

function summonReinforcements(game, zombie, target, range, dt) {
  if (zombie.screamed || (!zombie.screamTime && range > 92)) return false;
  if (!zombie.screamTime) {
    zombie.screamTime = .7;
    return true;
  }
  zombie.screamTime = Math.max(0, zombie.screamTime - dt);
  if (zombie.screamTime) return true;

  zombie.screamed = true;
  zombie.attackTime = ZOMBIE_ATTACK_TIME;
  game.effects.push({ kind: 'scream', x: zombie.x, y: zombie.y - 24, time: .4 });
  if (objectiveDone(game)) return true;
  const alive = game.zombies.filter(({ hp }) => hp > 0).length;
  const count = Math.min(2, crowdLimit(game.station) + 2 - alive);
  const side = zombie.x < target.x ? -1 : 1;
  for (let i = 0; i < count; i++) {
    spawnZombie(game, 'walker', zombie.x + side * (70 + i * 21), clamp(zombie.y - 13 + i * 26, STREET.top, STREET.bottom),
      i, side > 0 ? Math.PI : 0);
  }
  return true;
}

function pounce(game, zombie, target, attacksGenerator, range, dt) {
  const dog = zombie.kind === 'dog';
  if (!zombie.pounce) {
    zombie.pounceCooldown = Math.max(0, (zombie.pounceCooldown ?? 0) - dt);
    if (zombie.pounceCooldown || range < (dog ? 18 : 25) || range > (dog ? 56 : 75)) return false;
    const duration = dog ? .22 : STALKER_POUNCE_TIME;
    zombie.pounce = { x: target.x, y: target.y, generator: attacksGenerator, windup: dog ? .22 : .42,
      flight: duration, duration };
    return true;
  }

  const leap = zombie.pounce;
  zombie.angle = Math.atan2(leap.y - zombie.y, leap.x - zombie.x);
  if (leap.windup > 0) {
    leap.windup = Math.max(0, leap.windup - dt);
    if (!leap.windup) zombie.attackTime = ZOMBIE_ATTACK_TIME;
    return true;
  }
  const step = Math.min(dt, leap.flight);
  zombie.x += (leap.x - zombie.x) * step / leap.flight;
  zombie.y += (leap.y - zombie.y) * step / leap.flight;
  leap.flight -= step;
  if (!leap.flight) {
    const victim = leap.generator ? game.station.objective : game.player;
    if ((!leap.generator || !game.taskDone) && distance(zombie, victim) <= zombie.radius + 6) {
      damageTarget(game, leap.generator, zombie.damage);
    }
    zombie.pounce = null;
    zombie.pounceCooldown = dog ? 1.25 : 2;
  }
  return true;
}

function specialAttack(game, zombie, target, attacksGenerator, range, dt) {
  switch (zombie.kind) {
    case 'thrower':
    case 'spitter': return attackAtRange(game, zombie, target, attacksGenerator, range, dt);
    case 'exploder': return chargeExplosion(game, zombie, range, dt);
    case 'screamer': return summonReinforcements(game, zombie, target, range, dt);
    case 'dog':
    case 'stalker': return pounce(game, zombie, target, attacksGenerator, range, dt);
    default: return false;
  }
}

function updateZombies(game, dt, defending) {
  const { player, station } = game;
  for (const zombie of game.zombies) {
    if (zombie.hp <= 0) continue;
    zombie.hurt = Math.max(0, (zombie.hurt ?? 0) - dt);
    zombie.attackTime = Math.max(0, (zombie.attackTime ?? 0) - dt);
    if (zombie.stun > 0) {
      zombie.stun = Math.max(0, zombie.stun - dt);
      zombie.moving = false;
      continue;
    }
    if (zombie.dormant) {
      if (distance(zombie, player) > 52) continue;
      wakeSleeper(zombie);
    }
    const attacksGenerator = defending && distance(zombie, player) > 24;
    const target = attacksGenerator ? station.objective : player;
    const dx = target.x - zombie.x;
    const dy = target.y - zombie.y;
    const range = Math.hypot(dx, dy);
    if (range > 0) zombie.angle = Math.atan2(dy, dx);
    zombie.moving = false;
    if (specialAttack(game, zombie, target, attacksGenerator, range, dt)) {
      if (game.phase !== 'playing') return;
      continue;
    }
    if (range > zombie.radius + 5) {
      zombie.moving = true;
      zombie.x += dx / range * zombie.speed * dt;
      zombie.y += dy / range * zombie.speed * dt;
      continue;
    }
    if (!zombie.attackTime) zombie.attackTime = ZOMBIE_ATTACK_TIME;
    damageTarget(game, attacksGenerator, zombie.damage);
    if (game.phase !== 'playing') return;
  }
}

export function update(game, dt, input) {
  if (game.phase !== 'playing') return;
  const { player, station, generator } = game;
  game.time += dt;
  game.spawnTimer -= dt;
  player.cooldown = Math.max(0, player.cooldown - dt);
  player.actionTime = Math.max(0, player.actionTime - dt);
  updateMagazines(player, dt);
  player.hurt = Math.max(0, player.hurt - dt);
  generator.hurt = Math.max(0, generator.hurt - dt);
  game.effects = game.effects.filter((effect) => (effect.time -= dt) > 0);
  const magnitude = Math.hypot(input.x, input.y) || 1;
  player.moving = Boolean(input.x || input.y);
  if (player.moving && !player.actionTime) player.angle = Math.atan2(input.y, input.x);
  move(game, player, input.x * 105 * dt / magnitude, input.y * 83 * dt / magnitude, 4);
  collectDrops(game);
  game.camera = clamp(player.x - VIEW.width * .4, 0, station.width - VIEW.width);
  advanceBullets(game, dt);
  if (game.phase !== 'playing') return;
  if (input.attack && input.aim) attack(game, { x: input.aim.x + game.camera, y: input.aim.y });
  game.zombies = game.zombies.filter((zombie) => zombie.hp > 0);
  if (game.phase !== 'playing') return;

  const defending = station.objective.type === 'defend' && generator.active && !game.taskDone;
  const waitingForDefense = station.objective.type === 'defend' && !generator.active;
  if (!waitingForDefense && !objectiveDone(game) && game.spawnTimer <= 0
      && game.zombies.length < crowdLimit(station)) {
    spawn(game, defending);
    game.spawnTimer = defending ? 1.2 : Math.max(.48, 1.1 - station.index * .03);
  }
  advanceAcid(game, dt);
  advanceThrows(game, dt);
  if (game.phase !== 'playing') return;
  updateZombies(game, dt, defending);
  game.zombies = game.zombies.filter((zombie) => zombie.hp > 0);
  if (defending && game.phase === 'playing') {
    generator.elapsed += dt;
    if (generator.elapsed >= station.objective.duration) game.taskDone = true;
  }
}

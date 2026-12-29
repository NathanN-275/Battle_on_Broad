import { arsenal, defaultLoadout, equippedWeapon, getWeapon, muzzleOffset } from './weapons.mjs';
import { perks, readPerks } from './perks.mjs';
import { powerUps } from './power-ups.mjs';
import { stationShops } from './shops.mjs';
import { allyRolesById, mix32 } from './allies.mjs';

export const VIEW = { width: 640, height: 300 };
export const STREET = { top: 147, bottom: VIEW.height - 15 };
export const ZOMBIE_ATTACK_TIME = .5;
export const ZOMBIE_DEATH_TIME = .75;
export const EXPLODER_RADIUS = 38;
export const NUKE_FLASH_TIME = .65;
export const PLAYER_HURT_TIME = .75;
const STALKER_POUNCE_TIME = .26;
const BASE_HEALTH = 100;
const IRON_HEALTH = 50;
const SURVIVOR_HEALTH = 80;
const SPARE_MAGAZINES = 4;
const BONUS_MAGAZINES = 2;
const HOLSTER_RELOAD_TIME = 3;
export const GENERATOR_HP = 200;
const POWER_UP_DROP_LIFETIME = 15;

function levelBalance(index, seed = 0) {
  let hpMultiplier = 1;
  for (let level = 1; level <= index; level++) {
    hpMultiplier *= 1 + (2 + mix32(seed + level) % 4) / 100;
  }
  const dropChance = .08 + Math.random() * .08;
  let totalWeight = 0;
  const drops = Object.keys(powerUps).map((kind) => {
    totalWeight += (1 + Math.random()) * (kind === 'nuke' ? .4 : 1);
    return { kind, threshold: totalWeight };
  });
  return { hpMultiplier, dropChance, drops, totalWeight };
}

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

function createSurvivors(rescue, losses) {
  return (rescue?.survivors ?? []).map((point, id) => ({
    ...point, id, hp: losses.includes(id) ? 0 : SURVIVOR_HEALTH,
    maxHp: SURVIVOR_HEALTH, following: false, rescued: false, hurt: 0,
  }));
}

export function createGame(station, inventory = {}) {
  const ownedPerks = new Set(readPerks(inventory.perks));
  const maxHealth = BASE_HEALTH + (ownedPerks.has('iron') ? IRON_HEALTH : 0);
  const health = Number.isSafeInteger(inventory.health) && inventory.health > 0
    ? Math.min(inventory.health, maxHealth) : maxHealth;
  const survivors = createSurvivors(station.rescue, inventory.rescueLosses?.[station.index] ?? []);
  const role = allyRolesById.get(inventory.ally?.id);
  const ally = role && Number.isFinite(inventory.ally?.hp) && inventory.ally.hp > 0
    ? { id: role.id, role, hp: Math.min(role.hp, inventory.ally.hp), maxHp: role.hp,
      x: station.index === 0 ? 50 : 30, y: 206, fireCooldown: .3, hurt: 0, angle: 0, moving: false }
    : null;
  return {
    balance: levelBalance(station.index, inventory.hireSeed),
    station, phase: 'playing', camera: 0, kills: 0, taskDone: false,
    player: {
      x: station.index === 0 ? 76 : 54, y: 192, health, maxHealth, angle: 0, cooldown: 0, hurt: 0, slot: 0, moving: false,
      loadout: [...(inventory.loadout ?? defaultLoadout)], magazines: new Map(), actionTime: 0,
      perks: ownedPerks, upgrades: new Set(inventory.upgrades), healAt: 15,
    },
    points: inventory.points ?? 0, shops: stationShops(station, inventory), shopNotice: null,
    ally, lastHireStop: inventory.lastHireStop ?? -1,
    rescueRewards: new Set(inventory.rescueRewards ?? []),
    survivors, rescueFailed: survivors.some(({ hp }) => hp === 0),
    powerUpTimers: { doublePoints: 0, instaKill: 0 }, powerUpNotice: null,
    zombies: [], bullets: [], throws: [], acidPools: [], drops: [], effects: [], spawnTimer: .65, spawned: 0, time: 0,
    parts: new Set(), generator: { active: false, elapsed: 0, health: GENERATOR_HP, hurt: 0 },
  };
}

export function objectiveDone(game) {
  const { objective } = game.station;
  return objective.type === 'quota' ? game.kills >= objective.count : game.taskDone;
}

export function objectiveText(game) {
  const { objective } = game.station;
  if (game.time < game.shops.box?.readyAt) {
    return 'Mystery Box · ' + Math.ceil(game.shops.box.readyAt - game.time) + 's';
  }
  if (objectiveDone(game)) return 'Exit open · Head right';
  if (objective.type === 'quota') return `Defeat zombies · ${game.kills}/${objective.count}`;
  if (objective.type === 'defend' && game.generator.active) {
    return `Defend generator · ${Math.ceil(objective.duration - game.generator.elapsed)}s · ${game.generator.health} HP`;
  }
  if (objective.type === 'assemble') {
    return game.parts.size === objective.parts.length ? 'Combine parts at the workbench'
      : `${objective.label} · ${game.parts.size}/${objective.parts.length}`;
  }
  return objective.label;
}

export function interaction(game) {
  const { objective, exit, rescue } = game.station;
  const exitOpen = objectiveDone(game);
  if (!exitOpen && objective.type !== 'quota') {
    if (objective.type === 'assemble') {
      const part = objective.parts.find((point) => !game.parts.has(point.name) && distance(game.player, point) < 21);
      if (part) return { action: 'collect', label: 'TAKE ' + part.name.toUpperCase(), part: part.name, point: part };
    }
    if (distance(game.player, objective) < 26) {
      if (objective.type === 'task') return { action: 'task', label: 'USE PANEL', point: objective };
      if (objective.type === 'defend' && !game.generator.active) return { action: 'defend', label: 'START GENERATOR', point: objective };
      if (objective.type === 'assemble') return game.parts.size === objective.parts.length
        ? { action: 'task', label: 'COMBINE PARTS', point: objective }
        : { label: 'FIND FUSE AND CABLE', point: objective };
    }
  }
  if (distance(game.player, exit) < 29) {
    if (game.survivors.some(({ following }) => following)) return { action: 'extract', label: 'EXTRACT SURVIVORS', point: exit };
    if (exitOpen && game.time < game.shops.box?.readyAt) return { label: 'WAIT FOR MYSTERY BOX', point: exit };
    return exitOpen ? { action: 'exit', label: 'TAKE EXIT', point: exit } : { label: 'COMPLETE OBJECTIVE', point: exit };
  }
  if (rescue && game.rescueFailed && distance(game.player, rescue) < 26) {
    return { label: 'RESCUE FAILED', point: rescue };
  }
  if (!game.rescueFailed) {
    const survivor = game.survivors.find((person) => person.hp > 0 && !person.following && !person.rescued
      && distance(game.player, person) < 22);
    if (survivor) return { action: 'rescue', label: 'RESCUE SURVIVOR · OPTIONAL', survivor };
  }
  const health = game.shops.health;
  if (distance(game.player, health) < 22) {
    return game.player.health >= BASE_HEALTH
      ? { label: 'HEALTH STATION · 100 HP CAP', shop: health }
      : { action: 'buy', label: `HEALTH STATION · +${Math.min(health.heal, BASE_HEALTH - game.player.health)} HP · ${health.price} PT`, shop: health };
  }
  const { upgrade, defenses } = game.shops;
  if (upgrade && distance(game.player, upgrade) < 23) {
    const weapon = equippedWeapon(game.player);
    if (!weapon || weapon.throwable) return { label: 'SELECT A GUN OR MELEE WEAPON', shop: upgrade };
    if (game.player.upgrades.has(weapon.id)) return { label: 'ALREADY UPGRADED', shop: upgrade };
    return { action: 'buy', label: 'DOUBLE DAMAGE · 2,500 PT', detail: weapon.name, shop: upgrade };
  }
  const defense = defenses.find((item) => distance(game.player, item) < 21);
  if (defense && !game.taskDone) {
    if (defense.hp !== null) return { shop: defense, label: defense.hp ? defense.name + ' · ' + defense.hp + ' HP' : 'DESTROYED' };
    return { action: 'buy', label: 'BUILD ' + defense.name.toUpperCase() + ' · ' + defense.price + ' PT', shop: defense };
  }
  const wall = game.shops.wall.find((offer) => distance(game.player, offer) < 24);
  if (wall) return { action: 'buy', label: `BUY ${wall.weapon.name.toUpperCase()} · ${wall.price} PT`, shop: wall };
  const { box } = game.shops;
  if (box && distance(game.player, box) < 24) {
    if (game.time < box.readyAt) return { label: 'ROLLING · ' + Math.ceil(box.readyAt - game.time) + 's', shop: box };
    if (box.reward) {
      const detail = game.player.loadout.includes('') ? 'Use first empty slot'
        : 'Replace slot ' + (game.player.slot + 1) + ' · ' + equippedWeapon(game.player).name;
      return { action: 'pickup', label: 'TAKE ' + box.reward.name.toUpperCase(), detail, shop: box };
    }
    return { action: 'buy', label: `MYSTERY BOX · ${box.price} PT`, shop: box };
  }
  const machine = game.shops.perks.find((offer) => distance(game.player, offer) < 20);
  if (machine) {
    const { name, effect } = perks[machine.perk];
    return game.player.perks.has(machine.perk) ? { label: `${name.toUpperCase()} · OWNED`, shop: machine }
      : { action: 'buy', label: `BUY ${name.toUpperCase()} · ${machine.price.toLocaleString()} PT`, detail: effect, shop: machine };
  }
  const hire = game.shops.hire;
  if (hire && distance(game.player, hire) < 24) {
    if (game.ally) return { label: 'ALLY ALREADY WITH YOU', shop: hire };
    if (game.station.index <= game.lastHireStop) return { label: 'REPLACEMENT AT NEXT HIRE STOP', shop: hire };
    return { action: 'hire', label: `HIRE ${hire.role.name.toUpperCase()} · ${hire.price.toLocaleString()} PT`, shop: hire };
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
  if (shop === game.shops.upgrade) {
    const weapon = equippedWeapon(player);
    player.upgrades.add(weapon.id);
    game.points -= shop.price;
    notify(weapon.name + ' · Double damage');
    return;
  }
  if (game.shops.defenses.includes(shop)) {
    shop.hp = shop.maxHp;
    game.points -= shop.price;
    notify(shop.name + ' built');
    return;
  }
  if (shop === game.shops.box) {
    game.points -= shop.price;
    shop.readyAt = game.time + 10 + Math.random() * 5;
    notify('Return to the box in ' + Math.ceil(shop.readyAt - game.time) + 's');
    return;
  }
  if (shop.heal) {
    const restored = Math.min(shop.heal, BASE_HEALTH - player.health);
    player.health += restored;
    game.points -= shop.price;
    notify(`Restored ${restored} HP`);
    return;
  }
  if (shop.role) {
    if (game.ally || game.station.index <= game.lastHireStop) {
      notify(game.ally ? 'Ally already with you' : 'Hire at the next station offer');
      return;
    }
    game.points -= shop.price;
    game.lastHireStop = game.station.index;
    game.ally = { id: shop.role.id, role: shop.role, hp: shop.role.hp, maxHp: shop.role.hp,
      x: game.player.x - 24, y: game.player.y + 10, fireCooldown: .3, hurt: 0, angle: 0, moving: false };
    notify(`${shop.role.name} joined you`);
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
  if (shop.weapon && game.shops.box?.reward === shop.weapon) {
    notify('Collect this weapon at the Mystery Box');
    return;
  }
  if (shop.weapon && player.loadout.includes(shop.weapon.id)) {
    notify(`${shop.weapon.name} already equipped`);
    return;
  }
  game.points -= shop.price;
  equip(game, shop.weapon);
}

function equip(game, weapon) {
  const { player } = game;
  const emptySlot = player.loadout.indexOf('');
  const slot = emptySlot >= 0 ? emptySlot : player.slot;
  player.upgrades.delete(player.loadout[slot]);
  player.magazines.delete(player.loadout[slot]);
  player.loadout[slot] = weapon.id;
  player.slot = slot;
  game.shopNotice = { message: weapon.name + ' equipped in slot ' + (slot + 1), expires: game.time + 3 };
}

export function interact(game) {
  if (game.phase !== 'playing') return;
  const target = interaction(game);
  if (target?.action === 'rescue') target.survivor.following = true;
  if (target?.action === 'extract') {
    for (const survivor of game.survivors) if (survivor.following) {
      survivor.following = false;
      survivor.rescued = true;
    }
    if (game.survivors.every(({ rescued }) => rescued) && !game.rescueRewards.has(game.station.index)) {
      awardPoints(game, 500);
      game.rescueRewards.add(game.station.index);
      game.shopNotice = { message: 'Survivors safe · Rescue bonus earned', expires: game.time + 3 };
    }
  }
  if (target?.action === 'collect') game.parts.add(target.part);
  if (target?.action === 'task') game.taskDone = true;
  if (target?.action === 'defend') {
    game.generator.active = true;
    game.spawnTimer = 0;
  }
  if (target?.action === 'exit') game.phase = 'cleared';
  if (target?.action === 'pickup') {
    equip(game, target.shop.reward);
    target.shop.reward = null;
    target.shop.readyAt = 0;
  }
  if (target?.action === 'buy') buy(game, target.shop);
  if (target?.action === 'hire') buy(game, target.shop);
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
    kind, ...enemies[kind], hp: enemies[kind].hp * game.balance.hpMultiplier, x: clamp(x, 15, game.station.width - 15), y,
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
  spawnZombie(game, kind, center + (right ? offset : -offset), [182, 222, 153, STREET.bottom - 19][spawned % 4],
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
    if (roll >= 1 - game.balance.dropChance) {
      const pick = Math.random() * game.balance.totalWeight;
      const { kind } = game.balance.drops.find(({ threshold }) => pick < threshold);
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
  const damage = weapon.damage * (player.upgrades.has(weapon.id) ? 2 : 1) * (twinShot ? 2 : 1);
  if (weapon.reach) {
    for (const zombie of game.zombies) {
      if (zombie.hp <= 0) continue;
      const dx = zombie.x - origin.x;
      const dy = zombie.y - (zombie.height ?? 12) - origin.y;
      const along = dx * vx + dy * vy;
      const across = Math.abs(dx * vy - dy * vx);
      if (along > -4 && Math.hypot(dx, dy) < weapon.reach + zombie.radius && across < 24) {
        hit(game, zombie, damage, 150);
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
  const { blast } = bullet.weapon;
  for (const zombie of game.zombies) {
    if (zombie.hp > 0 && Math.hypot(zombie.x - x, zombie.y - (zombie.height ?? 12) - y) <= blast + zombie.radius) {
      hit(game, zombie, bullet.damage, 100);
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

function damageTarget(game, attacksGenerator, damage, target = null) {
  const [turret, barrier] = game.shops.defenses;
  const generatorTarget = barrier?.hp > 0 ? barrier : game.generator;
  const victim = attacksGenerator ? generatorTarget : target ?? game.player;
  if (victim.hurt > 0) return;
  if (victim === turret || victim === barrier) {
    victim.hp = Math.max(0, victim.hp - damage);
    victim.hurt = .5;
    return;
  }
  if (victim === game.player) game.player.healAt = game.time + 15;
  const isAlly = victim === game.ally;
  const isSurvivor = game.survivors.includes(victim);
  const healthKey = isAlly || isSurvivor ? 'hp' : 'health';
  victim[healthKey] = Math.max(0, victim[healthKey] - damage);
  if (isAlly) {
    victim.hurt = PLAYER_HURT_TIME;
    if (victim.hp === 0) {
      game.ally = null;
      game.shopNotice = { message: 'Your ally was lost · Hire a replacement at a later stop', expires: game.time + 4 };
    }
    return;
  }
  if (isSurvivor) {
    victim.hurt = PLAYER_HURT_TIME;
    if (victim.hp === 0) {
      victim.hp = 0;
      game.rescueFailed = true;
      for (const survivor of game.survivors) survivor.following = false;
      game.shopNotice = { message: 'A survivor was lost · Rescue bonus forfeited', expires: game.time + 4 };
    }
    return;
  }
  victim.hurt = attacksGenerator ? .85 : PLAYER_HURT_TIME;
  if (victim.health === 0) {
    game.phase = 'defeated';
    game.failure = attacksGenerator ? 'generator' : 'player';
    if (!attacksGenerator) {
      game.player.perks.clear();
      game.player.maxHealth = BASE_HEALTH;
    }
  }
}

function damageHazard(game, hazard, radius, damage) {
  if (game.phase !== 'playing') return;
  if (distance(game.player, hazard) <= radius) damageTarget(game, false, damage);
  const [turret] = game.shops.defenses;
  const exposed = [game.ally, turret?.hp > 0 ? turret : null, ...game.survivors.filter(({ hp, rescued }) => hp > 0 && !rescued)].filter(Boolean);
  for (const target of exposed) if (game.phase === 'playing' && distance(target, hazard) <= radius) {
    damageTarget(game, false, damage, target);
  }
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
        && distance(toss, toss.generator ? game.station.objective : toss.targetEntity) < 15) {
      damageTarget(game, toss.generator, toss.damage, toss.targetEntity);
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
      x: target.x, y: target.y, generator: attacksGenerator, targetEntity: target,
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
    zombie.pounce = { x: target.x, y: target.y, targetEntity: target, generator: attacksGenerator, windup: dog ? .22 : .42,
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
    const victim = leap.generator ? game.station.objective : leap.targetEntity;
    if ((!leap.generator || !game.taskDone) && distance(zombie, victim) <= zombie.radius + 6) {
      damageTarget(game, leap.generator, zombie.damage, victim);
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

function updateFollowers(game, dt) {
  const { player } = game;
  const [turret] = game.shops.defenses;
  const fighters = game.ally ? [game.ally] : [];
  if (turret?.hp > 0 && game.generator.active && !game.taskDone) fighters.push(turret);
  for (const ally of fighters) {
    if (ally !== turret) ally.hurt = Math.max(0, ally.hurt - dt);
    ally.fireCooldown = Math.max(0, ally.fireCooldown - dt);
    const target = game.zombies.filter(({ hp }) => hp > 0)
      .map((zombie) => ({ zombie, range: distance(ally, zombie) }))
      .filter(({ range }) => range <= ally.role.range)
      .sort((a, b) => a.range - b.range)[0]?.zombie;
    if (target) {
      const angle = Math.atan2(target.y - ally.y, target.x - ally.x);
      ally.angle = angle;
      ally.moving = false;
      if (!ally.fireCooldown) {
        for (let pellet = 0; pellet < ally.role.pellets; pellet++) {
          const direction = angle + (pellet - (ally.role.pellets - 1) / 2) * ally.role.spread;
          game.bullets.push({ x: ally.x + Math.cos(direction) * 9, y: ally.y - 12 + Math.sin(direction) * 9,
            vx: Math.cos(direction), vy: Math.sin(direction), remaining: ally.role.range,
            weapon: { speed: ally.role.projectileSpeed, range: ally.role.range }, damage: ally.role.damage });
        }
        ally.fireCooldown = ally.role.fireInterval;
      }
    } else if (ally !== turret) {
      const targetX = player.x - Math.cos(player.angle) * ally.role.followDistance;
      const targetY = player.y - Math.sin(player.angle) * ally.role.followDistance;
      const dx = targetX - ally.x;
      const dy = targetY - ally.y;
      const range = Math.hypot(dx, dy);
      ally.moving = range > 15;
      if (ally.moving && range > 0) move(game, ally, dx / range * ally.role.speed * dt, dy / range * ally.role.speed * dt, 4);
    }
  }

  for (const survivor of game.survivors) {
    survivor.hurt = Math.max(0, survivor.hurt - dt);
    if (!survivor.following || survivor.hp <= 0) continue;
    const side = survivor.id === 0 ? 1 : -1;
    const targetX = player.x - Math.cos(player.angle) * (25 + survivor.id * 12) + Math.sin(player.angle) * 12 * side;
    const targetY = player.y - Math.sin(player.angle) * (25 + survivor.id * 12) - Math.cos(player.angle) * 12 * side;
    const dx = targetX - survivor.x;
    const dy = targetY - survivor.y;
    const range = Math.hypot(dx, dy);
    if (range > 12 && range > 0) move(game, survivor, dx / range * 68 * dt, dy / range * 54 * dt, 4);
  }
}

function updateZombies(game, dt, defending) {
  const [turret] = game.shops.defenses;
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
    const guardTarget = defending && turret?.hp > 0 && distance(zombie, turret) < distance(zombie, station.objective);
    const attacksGenerator = defending && !guardTarget && distance(zombie, player) > 24;
    const target = guardTarget ? turret : attacksGenerator ? station.objective
      : [player, game.ally, ...game.survivors.filter(({ hp, rescued }) => hp > 0 && !rescued)]
        .filter(Boolean).sort((a, b) => distance(zombie, a) - distance(zombie, b))[0];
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
    damageTarget(game, attacksGenerator, zombie.damage, target);
    if (game.phase !== 'playing') return;
  }
}

export function update(game, dt, input) {
  if (game.phase !== 'playing') return;
  const { player, station, generator } = game;
  game.time += dt;
  const { box } = game.shops;
  if (box?.readyAt && game.time >= box.readyAt && !box.reward) {
    const available = arsenal.filter((weapon) => !player.loadout.includes(weapon.id));
    box.reward = available[Math.floor(Math.random() * available.length)];
    game.shopNotice = { message: 'Mystery Box ready · Return to collect your weapon', expires: game.time + 4 };
  }
  if (game.time > player.healAt && player.health < player.maxHealth) {
    const amount = Math.floor((game.time - player.healAt) * 10 + 1e-9);
    player.health = Math.min(player.maxHealth, player.health + amount);
    player.healAt += amount / 10;
  }
  for (const defense of game.shops.defenses) {
    if (defense.hurt) defense.hurt = Math.max(0, defense.hurt - dt);
  }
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
  updateFollowers(game, dt);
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

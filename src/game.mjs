import { arsenal, defaultLoadout, equippedWeapon, muzzleOffset } from './weapons.mjs';
import { stationShops } from './shops.mjs';

export const VIEW = { width: 480, height: 252 };
const STREET = { top: 147, bottom: 237 };
export const ZOMBIE_ATTACK_TIME = .5;
export const ZOMBIE_DEATH_TIME = .75;
const enemies = {
  walker: { hp: 2, speed: 22, damage: 13, radius: 9 },
  runner: { hp: 2, speed: 45, damage: 17, radius: 8 },
  crawler: { hp: 2, speed: 29, damage: 12, radius: 8, height: 5 },
  thrower: { hp: 3, speed: 19, damage: 12, radius: 9 },
  armored: { hp: 3, armor: 3, speed: 18, damage: 19, radius: 10 },
  brute: { hp: 5, speed: 17, damage: 25, radius: 13 },
};
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export function createGame(station, inventory = {}) {
  return {
    station, phase: 'playing', camera: 0, kills: 0, taskDone: false,
    player: {
      x: station.index === 0 ? 76 : 54, y: 192, health: 100, angle: 0, cooldown: 0, hurt: 0, slot: 0, moving: false,
      loadout: [...(inventory.loadout ?? defaultLoadout)], magazines: new Map(), actionTime: 0,
    },
    points: inventory.points ?? 0, shops: stationShops(station), shopNotice: null,
    zombies: [], bullets: [], throws: [], effects: [], spawnTimer: .65, spawned: 0, time: 0,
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
  return null;
}

function buyWeapon(game, shop) {
  const { player } = game;
  const notify = (message) => { game.shopNotice = { message, expires: game.time + 3 }; };
  if (game.points < shop.price) {
    notify(`Need ${shop.price - game.points} more points`);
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
  if (target?.action === 'buy') buyWeapon(game, target.shop);
}

function move(game, entity, dx, dy, margin) {
  const blocked = (x, y) => game.station.obstacles.some((o) =>
    x > o.x - margin && x < o.x + o.w + margin && y > o.y - margin && y < o.y + o.h + margin);
  const x = clamp(entity.x + dx, 12, game.station.width - 12);
  const y = clamp(entity.y + dy, STREET.top, STREET.bottom);
  if (!blocked(x, entity.y)) entity.x = x;
  if (!blocked(entity.x, y)) entity.y = y;
}

function spawn(game, defending) {
  const { station, player, spawned } = game;
  const lineup = ['walker'];
  if (station.index >= 1) lineup.unshift('runner');
  if (station.index >= 2) lineup.unshift('crawler');
  if (station.index >= 5) lineup.unshift('thrower');
  if (station.index >= 8) lineup.unshift('armored');
  if (station.index >= 13) lineup.unshift('brute');
  const kind = lineup[spawned % lineup.length];
  const right = defending ? spawned % 2 === 0 : player.x < station.width / 2;
  const center = defending ? station.objective.x : player.x;
  const offset = defending ? 110 : 245;
  game.zombies.push({
    x: clamp(center + (right ? offset : -offset), 15, station.width - 15),
    y: [182, 222, 153, 202][spawned % 4],
    kind, ...enemies[kind], hurt: 0, throwCooldown: 0, attackTime: 0,
    variant: Math.floor(spawned / lineup.length) % 2, angle: right ? Math.PI : 0, moving: true,
  });
  game.spawned++;
}

function hit(game, zombie, damage, points) {
  const absorbed = Math.min(damage, zombie.armor ?? 0);
  if (absorbed) zombie.armor -= absorbed;
  zombie.hp -= damage - absorbed;
  zombie.hurt = .14;
  game.effects.push({ kind: 'impact', x: zombie.x, y: zombie.y - (zombie.height ?? 12), time: .18 });
  if (zombie.hp <= 0) {
    game.kills++;
    game.points += points;
    game.effects.push({ kind: 'death', zombie, time: ZOMBIE_DEATH_TIME });
  }
}

export function weaponAmmo(player, weapon = equippedWeapon(player)) {
  if (!weapon?.rounds) return null;
  const { magazines } = player;
  if (!magazines.has(weapon.id)) magazines.set(weapon.id, { rounds: weapon.rounds, reload: 0, capacity: weapon.rounds });
  return magazines.get(weapon.id);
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
  player.cooldown = weapon.cooldown;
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
  for (let i = 0; i < pellets; i++) {
    const direction = angle + (i - (pellets - 1) / 2) * .11;
    game.bullets.push({ ...muzzle, vx: Math.cos(direction), vy: Math.sin(direction), remaining, weapon });
  }
  if (!weapon.throwable) game.effects.push({ kind: 'muzzle', ...muzzle, time: .065 });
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
      else hit(game, target, weapon.damage, 100);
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
  if (game.phase === 'playing' && ammo && ammo.rounds < ammo.capacity && !ammo.reload) {
    ammo.reload = weapon.reloadTime;
  }
}

function damageTarget(game, attacksGenerator, damage) {
  const victim = attacksGenerator ? game.generator : game.player;
  if (victim.hurt > 0) return;
  victim.health = Math.max(0, victim.health - damage);
  victim.hurt = attacksGenerator ? .85 : .75;
  if (victim.health === 0) {
    game.phase = 'defeated';
    game.failure = attacksGenerator ? 'generator' : 'player';
  }
}

function advanceThrows(game, dt) {
  game.throws = game.throws.filter((toss) => {
    toss.time = Math.max(0, toss.time - dt);
    if (toss.time > 0) return true;
    if (game.phase === 'playing'
        && distance(toss, toss.generator ? game.station.objective : game.player) < 15) {
      damageTarget(game, toss.generator, toss.damage);
    }
    game.effects.push({ kind: 'impact', x: toss.x, y: toss.y, time: .18 });
    return false;
  });
}

function updateZombies(game, dt, defending) {
  const { player, station } = game;
  for (const zombie of game.zombies) {
    zombie.hurt = Math.max(0, (zombie.hurt ?? 0) - dt);
    zombie.attackTime = Math.max(0, (zombie.attackTime ?? 0) - dt);
    const attacksGenerator = defending && distance(zombie, player) > 24;
    const target = attacksGenerator ? station.objective : player;
    const dx = target.x - zombie.x;
    const dy = target.y - zombie.y;
    const range = Math.hypot(dx, dy);
    if (range > 0) zombie.angle = Math.atan2(dy, dx);
    zombie.moving = false;
    if (zombie.kind === 'thrower') {
      zombie.throwCooldown = Math.max(0, zombie.throwCooldown - dt);
      if (range >= 35 && range <= 124 && zombie.throwCooldown === 0) {
        game.throws.push({
          fromX: zombie.x, fromY: zombie.y - 17,
          x: target.x, y: target.y, generator: attacksGenerator,
          damage: zombie.damage, time: .8, duration: .8,
        });
        zombie.throwCooldown = 2.4;
        zombie.attackTime = ZOMBIE_ATTACK_TIME;
      }
      if (range >= 35 && range <= 124) continue;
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
  player.cooldown = Math.max(0, player.cooldown - dt);
  player.actionTime = Math.max(0, player.actionTime - dt);
  for (const ammo of player.magazines.values()) {
    if (!ammo.reload) continue;
    ammo.reload = Math.max(0, ammo.reload - dt);
    if (!ammo.reload) ammo.rounds = ammo.capacity;
  }
  player.hurt = Math.max(0, player.hurt - dt);
  generator.hurt = Math.max(0, generator.hurt - dt);
  game.effects = game.effects.filter((effect) => (effect.time -= dt) > 0);
  const magnitude = Math.hypot(input.x, input.y) || 1;
  player.moving = Boolean(input.x || input.y);
  if (player.moving && !player.actionTime) player.angle = Math.atan2(input.y, input.x);
  move(game, player, input.x * 105 * dt / magnitude, input.y * 83 * dt / magnitude, 4);
  game.camera = clamp(player.x - VIEW.width * .4, 0, station.width - VIEW.width);
  advanceBullets(game, dt);
  if (input.attack && input.aim) attack(game, { x: input.aim.x + game.camera, y: input.aim.y });
  game.zombies = game.zombies.filter((zombie) => zombie.hp > 0);

  const defending = station.objective.type === 'defend' && generator.active && !game.taskDone;
  const waitingForDefense = station.objective.type === 'defend' && !generator.active;
  game.spawnTimer -= dt;
  if (!waitingForDefense && !objectiveDone(game) && game.spawnTimer <= 0
      && game.zombies.length < 5 + Math.floor(station.index / 6)) {
    spawn(game, defending);
    game.spawnTimer = defending ? 1.2 : Math.max(.48, 1.1 - station.index * .03);
  }
  advanceThrows(game, dt);
  if (game.phase !== 'playing') return;
  updateZombies(game, dt, defending);
  if (defending && game.phase === 'playing') {
    generator.elapsed += dt;
    if (generator.elapsed >= station.objective.duration) game.taskDone = true;
  }
}

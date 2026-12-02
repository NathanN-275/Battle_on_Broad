export const VIEW = { width: 480, height: 252 };
const STREET = { top: 147, bottom: 237 };
const BULLET_SPEED = 275;
const BULLET_RANGE = 335;
export const MAGAZINE_SIZE = 10;
const enemies = {
  walker: { hp: 2, speed: 22, damage: 13, radius: 9 },
  runner: { hp: 2, speed: 45, damage: 17, radius: 8 },
  crawler: { hp: 2, speed: 29, damage: 12, radius: 8, height: 5 },
  thrower: { hp: 3, speed: 19, damage: 12, radius: 9 },
  armored: { hp: 3, armor: 3, speed: 18, damage: 19, radius: 10 },
  brute: { hp: 5, speed: 17, damage: 25, radius: 13 },
};
export const weapons = ['Pistol', 'Machete', 'Empty', 'Empty', 'Empty'];
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export function createGame(station) {
  return {
    station, phase: 'playing', camera: 0, kills: 0, taskDone: false,
    player: { x: 54, y: 192, health: 100, facing: 1, cooldown: 0, hurt: 0, slot: 0, moving: false, rounds: MAGAZINE_SIZE, reload: 0 },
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
  return null;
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
    kind, ...enemies[kind], hurt: 0, throwCooldown: 0, facing: right ? -1 : 1,
  });
  game.spawned++;
}

function hit(game, zombie, damage) {
  const absorbed = Math.min(damage, zombie.armor ?? 0);
  if (absorbed) zombie.armor -= absorbed;
  zombie.hp -= damage - absorbed;
  zombie.hurt = .14;
  game.effects.push({ kind: 'impact', x: zombie.x, y: zombie.y - (zombie.height ?? 12), time: .18 });
  if (zombie.hp <= 0) game.kills++;
}

function attack(game, aim) {
  const { player } = game;
  if (player.cooldown > 0 || player.slot > 1) return;
  const origin = { x: player.x, y: player.y - 12 };
  const angle = Math.atan2(aim.y - origin.y, aim.x - origin.x);
  const vx = Math.cos(angle);
  const vy = Math.sin(angle);
  player.facing = vx >= 0 ? 1 : -1;
  if (player.slot === 0) {
    if (!player.rounds || player.reload > 0) return;
    player.rounds--;
    const muzzle = { x: origin.x + vx * 10, y: origin.y + vy * 10 };
    game.bullets.push({ ...muzzle, vx, vy, remaining: BULLET_RANGE });
    game.effects.push({ kind: 'muzzle', ...muzzle, time: .065 });
    player.cooldown = .27;
    return;
  }

  player.cooldown = .42;
  for (const zombie of game.zombies) {
    if (zombie.hp <= 0) continue;
    const dx = zombie.x - origin.x;
    const dy = zombie.y - (zombie.height ?? 12) - origin.y;
    const along = dx * vx + dy * vy;
    const across = Math.abs(dx * vy - dy * vx);
    if (along > -4 && Math.hypot(dx, dy) < 44 + zombie.radius && across < 24) hit(game, zombie, 2);
  }
  game.effects.push({ kind: 'swing', ...origin, angle, time: .16 });
}

function advanceBullets(game, dt) {
  game.bullets = game.bullets.filter((bullet) => {
    const step = Math.min(bullet.remaining, BULLET_SPEED * dt);
    if (step <= 0) return bullet.remaining > 0;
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
    if (target) {
      hit(game, target, 1);
      return false;
    }
    bullet.x += step * bullet.vx;
    bullet.y += step * bullet.vy;
    bullet.remaining -= step;
    return bullet.remaining > 0 && bullet.x > 0 && bullet.x < game.station.width && bullet.y > 0 && bullet.y < VIEW.height;
  });
}

export function reloadPistol(game) {
  const { player } = game;
  if (game.phase === 'playing' && player.slot === 0 && player.rounds < MAGAZINE_SIZE && !player.reload) {
    player.reload = .85;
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
    zombie.hurt = Math.max(0, zombie.hurt - dt);
    const attacksGenerator = defending && distance(zombie, player) > 24;
    const target = attacksGenerator ? station.objective : player;
    const dx = target.x - zombie.x;
    const dy = target.y - zombie.y;
    const range = Math.hypot(dx, dy);
    zombie.facing = dx >= 0 ? 1 : -1;
    if (zombie.kind === 'thrower') {
      zombie.throwCooldown = Math.max(0, zombie.throwCooldown - dt);
      if (range >= 35 && range <= 124 && zombie.throwCooldown === 0) {
        game.throws.push({
          fromX: zombie.x, fromY: zombie.y - 17,
          x: target.x, y: target.y, generator: attacksGenerator,
          damage: zombie.damage, time: .8, duration: .8,
        });
        zombie.throwCooldown = 2.4;
      }
      if (range >= 35 && range <= 124) continue;
    }
    if (range > zombie.radius + 5) {
      zombie.x += dx / range * zombie.speed * dt;
      zombie.y += dy / range * zombie.speed * dt;
      continue;
    }
    damageTarget(game, attacksGenerator, zombie.damage);
    if (game.phase !== 'playing') return;
  }
}

export function update(game, dt, input) {
  if (game.phase !== 'playing') return;
  const { player, station, generator } = game;
  game.time += dt;
  player.cooldown = Math.max(0, player.cooldown - dt);
  if (player.reload > 0) {
    player.reload = Math.max(0, player.reload - dt);
    if (!player.reload) player.rounds = MAGAZINE_SIZE;
  }
  player.hurt = Math.max(0, player.hurt - dt);
  generator.hurt = Math.max(0, generator.hurt - dt);
  game.effects = game.effects.filter((effect) => (effect.time -= dt) > 0);
  const magnitude = Math.hypot(input.x, input.y) || 1;
  player.moving = Boolean(input.x || input.y);
  if (input.x) player.facing = Math.sign(input.x);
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

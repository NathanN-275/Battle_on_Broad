export const VIEW = { width: 480, height: 252 };
const STREET = { top: 147, bottom: 237 };
const enemies = {
  walker: { hp: 2, speed: 22, damage: 13, radius: 9 },
  runner: { hp: 2, speed: 45, damage: 17, radius: 8 },
  brute: { hp: 5, speed: 17, damage: 25, radius: 13 },
};
export const weapons = ['Pistol', 'Machete', 'Empty', 'Empty', 'Empty'];
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export function createGame(station) {
  return {
    station, phase: 'playing', camera: 0, kills: 0, taskDone: false,
    player: { x: 54, y: 192, health: 100, facing: 1, cooldown: 0, hurt: 0, slot: 0, moving: false },
    zombies: [], effects: [], spawnTimer: .65, spawned: 0, time: 0,
  };
}

export function objectiveDone(game) {
  const { objective } = game.station;
  return objective.type === 'task' ? game.taskDone : game.kills >= objective.count;
}

export function interaction(game) {
  const { objective, exit } = game.station;
  if (objective.type === 'task' && !game.taskDone && distance(game.player, objective) < 26) return 'task';
  if (distance(game.player, exit) < 29) return objectiveDone(game) ? 'exit' : 'locked';
  return null;
}

export function interact(game) {
  if (game.phase !== 'playing') return;
  const action = interaction(game);
  if (action === 'task') game.taskDone = true;
  if (action === 'exit') game.phase = 'cleared';
}

function move(game, entity, dx, dy, margin) {
  const blocked = (x, y) => game.station.obstacles.some((o) =>
    x > o.x - margin && x < o.x + o.w + margin && y > o.y - margin && y < o.y + o.h + margin);
  const x = clamp(entity.x + dx, 12, game.station.width - 12);
  const y = clamp(entity.y + dy, STREET.top, STREET.bottom);
  if (!blocked(x, entity.y)) entity.x = x;
  if (!blocked(entity.x, y)) entity.y = y;
}

function spawn(game) {
  const { station, player, spawned } = game;
  const kind = station.index >= 13 && spawned % 5 === 2 ? 'brute'
    : station.index >= 5 && spawned % 3 === 1 ? 'runner' : 'walker';
  const right = player.x < station.width / 2;
  game.zombies.push({
    x: right ? Math.min(station.width - 15, player.x + 245) : Math.max(15, player.x - 245),
    y: [182, 222, 153, 202][spawned % 4],
    kind, ...enemies[kind], hurt: 0, facing: right ? -1 : 1,
  });
  game.spawned++;
}

function attack(game, aim) {
  const { player, zombies } = game;
  if (player.cooldown > 0 || player.slot > 1) return;
  const origin = { x: player.x, y: player.y - 12 };
  const angle = Math.atan2(aim.y - origin.y, aim.x - origin.x);
  const vx = Math.cos(angle);
  const vy = Math.sin(angle);
  player.facing = vx >= 0 ? 1 : -1;
  const pistol = player.slot === 0;
  player.cooldown = pistol ? .27 : .42;
  let reach = pistol ? 305 : 44;
  let nearest = null;
  for (const zombie of zombies) {
    const dx = zombie.x - origin.x;
    const dy = zombie.y - 12 - origin.y;
    const along = dx * vx + dy * vy;
    const across = Math.abs(dx * vy - dy * vx);
    if (pistol && along >= -3 && along < reach && across <= zombie.radius) {
      reach = Math.max(4, along);
      nearest = zombie;
    }
    if (!pistol && along > -4 && Math.hypot(dx, dy) < reach + zombie.radius && across < 24) {
      zombie.hp -= 2;
      zombie.hurt = .14;
    }
  }
  if (nearest) {
    nearest.hp--;
    nearest.hurt = .14;
  }
  const duration = pistol ? .09 : .16;
  game.effects.push({ ...origin, angle, reach, pistol, time: duration });
  game.zombies = zombies.filter((zombie) => {
    if (zombie.hp > 0) return true;
    game.kills++;
    return false;
  });
}

export function update(game, dt, input) {
  if (game.phase !== 'playing') return;
  const { player, station } = game;
  game.time += dt;
  player.cooldown = Math.max(0, player.cooldown - dt);
  player.hurt = Math.max(0, player.hurt - dt);
  game.effects = game.effects.filter((effect) => (effect.time -= dt) > 0);
  const magnitude = Math.hypot(input.x, input.y) || 1;
  player.moving = Boolean(input.x || input.y);
  if (input.x) player.facing = Math.sign(input.x);
  move(game, player, input.x * 105 * dt / magnitude, input.y * 83 * dt / magnitude, 4);
  game.camera = clamp(player.x - VIEW.width * .4, 0, station.width - VIEW.width);
  if (input.attack && input.aim) attack(game, { x: input.aim.x + game.camera, y: input.aim.y });

  game.spawnTimer -= dt;
  if (!objectiveDone(game) && game.spawnTimer <= 0 && game.zombies.length < 3 + Math.floor(station.index / 6)) {
    spawn(game);
    game.spawnTimer = Math.max(.62, 1.45 - station.index * .035);
  }

  for (const zombie of game.zombies) {
    zombie.hurt = Math.max(0, zombie.hurt - dt);
    const dx = player.x - zombie.x;
    const dy = player.y - zombie.y;
    const range = Math.hypot(dx, dy);
    zombie.facing = dx >= 0 ? 1 : -1;
    if (range > zombie.radius + 5) {
      // Zombies cross the low street barriers.
      zombie.x += dx / range * zombie.speed * dt;
      zombie.y += dy / range * zombie.speed * dt;
    } else if (player.hurt === 0) {
      player.health = Math.max(0, player.health - zombie.damage);
      player.hurt = .75;
      if (player.health === 0) {
        game.phase = 'defeated';
        return;
      }
    }
  }
}

(() => {
  // src/stations.mjs
  var stops = [
    ["Fern Rock Transit Center", "Fern Rock rail yard", "yard"],
    ["Olney Transit Center", "Broad & Olney bus bays", "terminal", "Power the bus bay gate"],
    ["Logan", "Broad & Lindley \xB7 cast-iron stairs", "stairs"],
    ["Wyoming", "Broad & Wyoming", "rowhouses", "Restore the exit lights"],
    ["Hunting Park", "Broad & Roosevelt Boulevard", "park"],
    ["Erie", "Broad, Erie & Germantown triangle \xB7 Beury Building", "tower"],
    ["Broad\u2013Allegheny", "Temple Health Sciences Campus", "hospital", "Power the station gate"],
    ["North Philadelphia", "Broad & Lehigh \xB7 rail crossing", "bridge"],
    ["Susquehanna\u2013Dauphin", "Broad & Dauphin", "rowhouses", "Reset the exit panel"],
    ["Cecil B. Moore", "Temple University \xB7 Morgan Hall North", "morgan"],
    ["Broad\u2013Girard", "Broad & Girard trolley crossing", "trolley", "Open the southbound gate"],
    ["Fairmount", "Broad & Fairmount", "stairs"],
    ["Broad\u2013Spring Garden", "Broad & Spring Garden", "crossing", "Restore the exit lights"],
    ["Race\u2013Vine", "Broad & Vine", "bridge"],
    ["City Hall", "Philadelphia City Hall \xB7 Dilworth Park", "cityhall"],
    ["Walnut\u2013Locust", "Broad & Walnut", "tower", "Power the station gate"],
    ["Lombard\u2013South", "Broad & South", "shops"],
    ["Ellsworth\u2013Federal", "Broad & Washington \xB7 Marine Club", "warehouse", "Reset the exit panel"],
    ["Tasker\u2013Morris", "Broad & Tasker \xB7 near East Passyunk", "shops"],
    ["Snyder", "Broad & Snyder", "crossing", "Open the southbound gate"],
    ["Oregon", "Broad & Oregon", "rowhouses"],
    ["NRG Station", "South Philadelphia Sports Complex", "stadium"]
  ];
  var daylight = /* @__PURE__ */ new Set(["terminal", "park", "hospital", "morgan", "cityhall", "warehouse", "stadium"]);
  var defense = /* @__PURE__ */ new Set([4, 10, 14, 21]);
  var assembly = /* @__PURE__ */ new Set([3, 8, 12, 17, 19]);
  function stationObjective(index, width, task) {
    const position = { x: width - 154 - index % 3 * 42, y: 156 + index % 4 * 19 };
    if (defense.has(index)) {
      return { type: "defend", label: "Start the generator", duration: 18 + Math.floor(index / 3), ...position };
    }
    if (assembly.has(index)) {
      return {
        type: "assemble",
        label: "Find the fuse and cable",
        ...position,
        parts: [{ name: "Fuse", x: 130, y: 172 }, { name: "Cable", x: width * 0.49, y: 229 }]
      };
    }
    if (task) return { type: "task", label: task, ...position };
    return { type: "quota", count: 8 + Math.floor(index / 3) };
  }
  var propTypes = {
    barricade: { w: 32, h: 12 },
    barrel: { w: 13, h: 11 },
    car: { w: 57, h: 20 }
  };
  function streetObstacles(index, width, objective, exit) {
    const routePoints = [objective, exit, ...objective.parts ?? []].filter((point) => Number.isFinite(point.x));
    const layout = ["barricade", "barrel", "car", "barrel", "car", "barricade"];
    const lanes = [152, 183, 208];
    const count = 5 + index % 2;
    const spacing = (width - 285) / (count - 1);
    return layout.slice(0, count).flatMap((_, slot) => {
      const type = layout[(slot + index % 3) % layout.length];
      const { w, h } = propTypes[type];
      const x = Math.round(160 + slot * spacing + (slot * 7 + index * 11) % 15);
      for (let attempt = 0; attempt < lanes.length; attempt++) {
        const y = lanes[(slot * 2 + index + attempt) % lanes.length] + (slot + index) % 4;
        const obstructsObjective = routePoints.some((point) => point.x > x - 17 && point.x < x + w + 17 && point.y > y - 17 && point.y < y + h + 17);
        if (!obstructsObjective) return [{ type, x, y, w, h, variant: (slot + index) % 3 }];
      }
      return [];
    });
  }
  var stations = stops.map(([name, anchor, scenery, task], index) => {
    const width = 696 + index % 5 * 48;
    const objective = stationObjective(index, width, task);
    const exit = { x: width - 30, y: [190, 225, 162][index % 3] };
    return {
      name,
      anchor,
      scenery,
      width,
      index,
      daylight: daylight.has(scenery),
      objective,
      exit,
      obstacles: streetObstacles(index, width, objective, exit)
    };
  });

  // src/game.mjs
  var VIEW = { width: 480, height: 252 };
  var STREET = { top: 147, bottom: 237 };
  var BULLET_SPEED = 275;
  var BULLET_RANGE = 335;
  var MAGAZINE_SIZE = 10;
  var enemies = {
    walker: { hp: 2, speed: 22, damage: 13, radius: 9 },
    runner: { hp: 2, speed: 45, damage: 17, radius: 8 },
    crawler: { hp: 2, speed: 29, damage: 12, radius: 8, height: 5 },
    thrower: { hp: 3, speed: 19, damage: 12, radius: 9 },
    armored: { hp: 3, armor: 3, speed: 18, damage: 19, radius: 10 },
    brute: { hp: 5, speed: 17, damage: 25, radius: 13 }
  };
  var weapons = ["Pistol", "Machete", "Empty", "Empty", "Empty"];
  var clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  var distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  function createGame(station) {
    return {
      station,
      phase: "playing",
      camera: 0,
      kills: 0,
      taskDone: false,
      player: { x: 54, y: 192, health: 100, facing: 1, cooldown: 0, hurt: 0, slot: 0, moving: false, rounds: MAGAZINE_SIZE, reload: 0 },
      zombies: [],
      bullets: [],
      throws: [],
      effects: [],
      spawnTimer: 0.65,
      spawned: 0,
      time: 0,
      parts: /* @__PURE__ */ new Set(),
      generator: { active: false, elapsed: 0, health: 100, hurt: 0 }
    };
  }
  function objectiveDone(game2) {
    const { objective } = game2.station;
    return objective.type === "quota" ? game2.kills >= objective.count : game2.taskDone;
  }
  function objectiveText(game2) {
    const { objective } = game2.station;
    if (objectiveDone(game2)) return "Exit open \xB7 Head right";
    if (objective.type === "quota") return `Defeat zombies \xB7 ${game2.kills}/${objective.count}`;
    if (objective.type === "defend" && game2.generator.active) {
      return `Defend generator \xB7 ${Math.ceil(objective.duration - game2.generator.elapsed)}s \xB7 ${game2.generator.health}%`;
    }
    if (objective.type === "assemble") {
      return game2.parts.size === objective.parts.length ? "Combine parts at the workbench" : `${objective.label} \xB7 ${game2.parts.size}/${objective.parts.length}`;
    }
    return objective.label;
  }
  function interaction(game2) {
    const { objective, exit } = game2.station;
    if (!objectiveDone(game2) && objective.type !== "quota") {
      if (objective.type === "assemble") {
        const part = objective.parts.find(({ name, x, y }) => !game2.parts.has(name) && distance(game2.player, { x, y }) < 21);
        if (part) return { action: "collect", label: "TAKE " + part.name.toUpperCase(), part: part.name };
      }
      if (distance(game2.player, objective) < 26) {
        if (objective.type === "task") return { action: "task", label: "USE PANEL" };
        if (objective.type === "defend" && !game2.generator.active) return { action: "defend", label: "START GENERATOR" };
        if (objective.type === "assemble") return game2.parts.size === objective.parts.length ? { action: "task", label: "COMBINE PARTS" } : { label: "FIND FUSE AND CABLE" };
      }
    }
    if (distance(game2.player, exit) < 29) return objectiveDone(game2) ? { action: "exit", label: "TAKE EXIT" } : { label: "COMPLETE OBJECTIVE" };
    return null;
  }
  function interact(game2) {
    if (game2.phase !== "playing") return;
    const target = interaction(game2);
    if (target?.action === "collect") game2.parts.add(target.part);
    if (target?.action === "task") game2.taskDone = true;
    if (target?.action === "defend") {
      game2.generator.active = true;
      game2.spawnTimer = 0;
    }
    if (target?.action === "exit") game2.phase = "cleared";
  }
  function move(game2, entity, dx, dy, margin) {
    const blocked = (x2, y2) => game2.station.obstacles.some((o) => x2 > o.x - margin && x2 < o.x + o.w + margin && y2 > o.y - margin && y2 < o.y + o.h + margin);
    const x = clamp(entity.x + dx, 12, game2.station.width - 12);
    const y = clamp(entity.y + dy, STREET.top, STREET.bottom);
    if (!blocked(x, entity.y)) entity.x = x;
    if (!blocked(entity.x, y)) entity.y = y;
  }
  function spawn(game2, defending) {
    const { station, player, spawned } = game2;
    const lineup = ["walker"];
    if (station.index >= 1) lineup.unshift("runner");
    if (station.index >= 2) lineup.unshift("crawler");
    if (station.index >= 5) lineup.unshift("thrower");
    if (station.index >= 8) lineup.unshift("armored");
    if (station.index >= 13) lineup.unshift("brute");
    const kind = lineup[spawned % lineup.length];
    const right = defending ? spawned % 2 === 0 : player.x < station.width / 2;
    const center = defending ? station.objective.x : player.x;
    const offset = defending ? 110 : 245;
    game2.zombies.push({
      x: clamp(center + (right ? offset : -offset), 15, station.width - 15),
      y: [182, 222, 153, 202][spawned % 4],
      kind,
      ...enemies[kind],
      hurt: 0,
      throwCooldown: 0,
      facing: right ? -1 : 1
    });
    game2.spawned++;
  }
  function hit(game2, zombie, damage) {
    const absorbed = Math.min(damage, zombie.armor ?? 0);
    if (absorbed) zombie.armor -= absorbed;
    zombie.hp -= damage - absorbed;
    zombie.hurt = 0.14;
    game2.effects.push({ kind: "impact", x: zombie.x, y: zombie.y - (zombie.height ?? 12), time: 0.18 });
    if (zombie.hp <= 0) game2.kills++;
  }
  function attack(game2, aim2) {
    const { player } = game2;
    if (player.cooldown > 0 || player.slot > 1) return;
    const origin = { x: player.x, y: player.y - 12 };
    const angle = Math.atan2(aim2.y - origin.y, aim2.x - origin.x);
    const vx = Math.cos(angle);
    const vy = Math.sin(angle);
    player.facing = vx >= 0 ? 1 : -1;
    if (player.slot === 0) {
      if (!player.rounds || player.reload > 0) return;
      player.rounds--;
      const muzzle = { x: origin.x + vx * 10, y: origin.y + vy * 10 };
      game2.bullets.push({ ...muzzle, vx, vy, remaining: BULLET_RANGE });
      game2.effects.push({ kind: "muzzle", ...muzzle, time: 0.065 });
      player.cooldown = 0.27;
      return;
    }
    player.cooldown = 0.42;
    for (const zombie of game2.zombies) {
      if (zombie.hp <= 0) continue;
      const dx = zombie.x - origin.x;
      const dy = zombie.y - (zombie.height ?? 12) - origin.y;
      const along = dx * vx + dy * vy;
      const across = Math.abs(dx * vy - dy * vx);
      if (along > -4 && Math.hypot(dx, dy) < 44 + zombie.radius && across < 24) hit(game2, zombie, 2);
    }
    game2.effects.push({ kind: "swing", ...origin, angle, time: 0.16 });
  }
  function advanceBullets(game2, dt) {
    game2.bullets = game2.bullets.filter((bullet) => {
      const step = Math.min(bullet.remaining, BULLET_SPEED * dt);
      if (step <= 0) return bullet.remaining > 0;
      let closest = step;
      let target = null;
      for (const zombie of game2.zombies) {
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
        hit(game2, target, 1);
        return false;
      }
      bullet.x += step * bullet.vx;
      bullet.y += step * bullet.vy;
      bullet.remaining -= step;
      return bullet.remaining > 0 && bullet.x > 0 && bullet.x < game2.station.width && bullet.y > 0 && bullet.y < VIEW.height;
    });
  }
  function reloadPistol(game2) {
    const { player } = game2;
    if (game2.phase === "playing" && player.slot === 0 && player.rounds < MAGAZINE_SIZE && !player.reload) {
      player.reload = 0.85;
    }
  }
  function damageTarget(game2, attacksGenerator, damage) {
    const victim = attacksGenerator ? game2.generator : game2.player;
    if (victim.hurt > 0) return;
    victim.health = Math.max(0, victim.health - damage);
    victim.hurt = attacksGenerator ? 0.85 : 0.75;
    if (victim.health === 0) {
      game2.phase = "defeated";
      game2.failure = attacksGenerator ? "generator" : "player";
    }
  }
  function advanceThrows(game2, dt) {
    game2.throws = game2.throws.filter((toss) => {
      toss.time = Math.max(0, toss.time - dt);
      if (toss.time > 0) return true;
      if (game2.phase === "playing" && distance(toss, toss.generator ? game2.station.objective : game2.player) < 15) {
        damageTarget(game2, toss.generator, toss.damage);
      }
      game2.effects.push({ kind: "impact", x: toss.x, y: toss.y, time: 0.18 });
      return false;
    });
  }
  function updateZombies(game2, dt, defending) {
    const { player, station } = game2;
    for (const zombie of game2.zombies) {
      zombie.hurt = Math.max(0, zombie.hurt - dt);
      const attacksGenerator = defending && distance(zombie, player) > 24;
      const target = attacksGenerator ? station.objective : player;
      const dx = target.x - zombie.x;
      const dy = target.y - zombie.y;
      const range = Math.hypot(dx, dy);
      zombie.facing = dx >= 0 ? 1 : -1;
      if (zombie.kind === "thrower") {
        zombie.throwCooldown = Math.max(0, zombie.throwCooldown - dt);
        if (range >= 35 && range <= 124 && zombie.throwCooldown === 0) {
          game2.throws.push({
            fromX: zombie.x,
            fromY: zombie.y - 17,
            x: target.x,
            y: target.y,
            generator: attacksGenerator,
            damage: zombie.damage,
            time: 0.8,
            duration: 0.8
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
      damageTarget(game2, attacksGenerator, zombie.damage);
      if (game2.phase !== "playing") return;
    }
  }
  function update(game2, dt, input) {
    if (game2.phase !== "playing") return;
    const { player, station, generator } = game2;
    game2.time += dt;
    player.cooldown = Math.max(0, player.cooldown - dt);
    if (player.reload > 0) {
      player.reload = Math.max(0, player.reload - dt);
      if (!player.reload) player.rounds = MAGAZINE_SIZE;
    }
    player.hurt = Math.max(0, player.hurt - dt);
    generator.hurt = Math.max(0, generator.hurt - dt);
    game2.effects = game2.effects.filter((effect) => (effect.time -= dt) > 0);
    const magnitude = Math.hypot(input.x, input.y) || 1;
    player.moving = Boolean(input.x || input.y);
    if (input.x) player.facing = Math.sign(input.x);
    move(game2, player, input.x * 105 * dt / magnitude, input.y * 83 * dt / magnitude, 4);
    game2.camera = clamp(player.x - VIEW.width * 0.4, 0, station.width - VIEW.width);
    advanceBullets(game2, dt);
    if (input.attack && input.aim) attack(game2, { x: input.aim.x + game2.camera, y: input.aim.y });
    game2.zombies = game2.zombies.filter((zombie) => zombie.hp > 0);
    const defending = station.objective.type === "defend" && generator.active && !game2.taskDone;
    const waitingForDefense = station.objective.type === "defend" && !generator.active;
    game2.spawnTimer -= dt;
    if (!waitingForDefense && !objectiveDone(game2) && game2.spawnTimer <= 0 && game2.zombies.length < 5 + Math.floor(station.index / 6)) {
      spawn(game2, defending);
      game2.spawnTimer = defending ? 1.2 : Math.max(0.48, 1.1 - station.index * 0.03);
    }
    advanceThrows(game2, dt);
    if (game2.phase !== "playing") return;
    updateZombies(game2, dt, defending);
    if (defending && game2.phase === "playing") {
      generator.elapsed += dt;
      if (generator.elapsed >= station.objective.duration) game2.taskDone = true;
    }
  }

  // src/storage.mjs
  var storageKey = "battle-on-broad.v1";
  var defaults = Object.freeze({
    up: "KeyW",
    left: "KeyA",
    down: "KeyS",
    right: "KeyD",
    attack: "Mouse0",
    interact: "KeyE",
    reload: "KeyR",
    slot1: "Digit1",
    slot2: "Digit2",
    slot3: "Digit3",
    slot4: "Digit4",
    slot5: "Digit5"
  });
  function readSave(storage2, stationCount) {
    try {
      const save2 = JSON.parse(storage2().getItem(storageKey));
      const unlocked = Number.isInteger(save2?.unlocked) ? Math.max(0, Math.min(stationCount - 1, save2.unlocked)) : 0;
      const keys = Object.keys(defaults);
      const saved = { ...save2?.bindings };
      if (saved.reload === void 0) {
        const used = new Set(Object.values(saved));
        saved.reload = [defaults.reload, ..."FGHJKLUXCVB".split("").map((letter) => "Key" + letter)].find((code) => !used.has(code));
      }
      const values = keys.map((key) => saved[key]);
      const valid = values.every((value) => typeof value === "string" && value.length > 0 && value !== "Escape") && new Set(values).size === keys.length;
      const bindings = valid ? Object.fromEntries(keys.map((key, index) => [key, values[index]])) : { ...defaults };
      return { unlocked, finished: unlocked === stationCount - 1 && save2?.finished === true, bindings };
    } catch {
      return { unlocked: 0, finished: false, bindings: { ...defaults } };
    }
  }
  function writeSave(storage2, save2) {
    try {
      storage2().setItem(storageKey, JSON.stringify(save2));
      return true;
    } catch {
      return false;
    }
  }

  // src/player-art.mjs
  var ink = "#201b2b";
  var shadow = "#282339";
  var bootLeather = "#654054";
  var pants = "#4d6880";
  var pantsShade = "#343d58";
  var pantsLight = "#738083";
  var sleeveDark = "#61304d";
  var sleeve = "#8e4c4b";
  var sleeveLight = "#c18369";
  var shade = "#98574e";
  var skin = "#ce8663";
  var light = "#dca77f";
  var portraitPalette = {
    O: ink,
    D: "#3d2941",
    H: "#624152",
    T: "#8c5b58",
    S: shade,
    F: skin,
    L: light,
    W: "#ffe4b4",
    E: "#312439",
    R: "#aa4354",
    C: "#c47a63"
  };
  var headSprite = [
    "....OOOOOO....",
    "..OODHHHHDO...",
    ".ODHHHTHHTDO..",
    ".ODHTHHHHDHO..",
    ".ODHHDDDDDDO..",
    ".OCCCRRRCCRO..",
    "ORRRDDSSFFFO..",
    ".ODDOFSFEEFO..",
    "..ODOLFSLFFLO.",
    "..OOOSFSFFFLO.",
    "....ODSSFDOO..",
    ".....ODDSFO...",
    ".....OSFFO...."
  ];
  function pixel(ctx2, color, x, y, width, height = 1) {
    ctx2.fillStyle = color;
    ctx2.fillRect(x, y, width, height);
  }
  function boot(ctx2, x, lift, front) {
    const y = -lift;
    pixel(ctx2, ink, x, y - 5, 5, 6);
    pixel(ctx2, front ? bootLeather : "#52402e", x + 1, y - 4, 3, 2);
    pixel(ctx2, bootLeather, x + 1, y - 2, 6, 2);
    pixel(ctx2, "#a47570", x + 4, y - 2, 2);
    pixel(ctx2, "#c4a087", x + 2, y - 4, 2);
    pixel(ctx2, ink, x, y, 7);
  }
  function legs(ctx2, stride) {
    const front = 1 + stride;
    const back = -5 - stride;
    const frontLift = Math.max(0, -stride);
    const backLift = Math.max(0, stride);
    pixel(ctx2, ink, back, -10, 6, 8);
    pixel(ctx2, pantsShade, back + 1, -9, 4, 6);
    pixel(ctx2, pants, back + 2, -8, 2, 4);
    pixel(ctx2, ink, front, -10, 6, 7);
    pixel(ctx2, pants, front + 1, -9, 4, 6);
    pixel(ctx2, pantsLight, front + 2, -9, 2, 3);
    pixel(ctx2, pantsShade, front + 3, -5, 2);
    pixel(ctx2, "#b5a38a", front + 2, -6, 2);
    boot(ctx2, back - 1, backLift, false);
    boot(ctx2, front, frontLift, true);
  }
  function vest(ctx2, hurt) {
    pixel(ctx2, ink, -9, -22, 7, 14);
    pixel(ctx2, "#455568", -8, -21, 5, 11);
    pixel(ctx2, "#758789", -8, -21, 3, 3);
    pixel(ctx2, "#b5ab88", -8, -18, 3);
    pixel(ctx2, "#293348", -8, -14, 4, 2);
    pixel(ctx2, shadow, -5, -23, 10, 2);
    pixel(ctx2, shadow, -7, -21, 14, 8);
    pixel(ctx2, shadow, -6, -13, 12, 4);
    pixel(ctx2, sleeveDark, -6, -20, 12, 8);
    pixel(ctx2, hurt ? "#ffb793" : sleeve, -5, -21, 10, 10);
    pixel(ctx2, sleeveLight, -5, -20, 3, 4);
    pixel(ctx2, "#71384c", -5, -15, 9, 3);
    pixel(ctx2, "#eab975", -2, -21, 5, 2);
    pixel(ctx2, "#f9d58e", -2, -22, 5);
    pixel(ctx2, "#583849", -2, -19, 2, 7);
    pixel(ctx2, "#d58d65", -2, -18, 1, 5);
    pixel(ctx2, "#e4b681", 2, -15, 3, 2);
    pixel(ctx2, "#774757", 2, -14, 3);
    pixel(ctx2, ink, -5, -11, 10, 2);
    pixel(ctx2, "#deb97f", 1, -11, 2, 2);
  }
  function head(ctx2) {
    headSprite.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        const color = portraitPalette[row[x]];
        if (color) pixel(ctx2, color, x - 8, y - 35, 1);
      }
    });
    pixel(ctx2, shade, -2, -23, 5);
  }
  function pistol(ctx2, x) {
    pixel(ctx2, ink, x, -5, 8, 4);
    pixel(ctx2, ink, x + 1, -2, 4, 6);
    pixel(ctx2, "#576374", x + 1, -4, 6, 3);
    pixel(ctx2, "#d2dde2", x + 1, -4, 5);
    pixel(ctx2, "#879aab", x + 2, -2, 4);
    pixel(ctx2, "#bac6cc", x + 6, -5, 1);
    pixel(ctx2, "#364355", x + 2, -3, 1, 2);
    pixel(ctx2, "#78594e", x + 2, 0, 2, 3);
    pixel(ctx2, "#a17c62", x + 2, 1, 1);
  }
  function machete(ctx2, x) {
    pixel(ctx2, ink, x - 1, -2, 6, 5);
    pixel(ctx2, "#815547", x, -1, 4, 3);
    pixel(ctx2, "#c2986e", x + 1, -1, 1);
    pixel(ctx2, "#c2986e", x + 3, -1, 1);
    pixel(ctx2, "#2d3749", x + 4, -3, 10, 6);
    pixel(ctx2, "#60768c", x + 5, -2, 8, 3);
    pixel(ctx2, "#b1c4cc", x + 6, -2, 7);
    pixel(ctx2, "#e9eeea", x + 5, 1, 7);
    pixel(ctx2, "#b1c4cc", x + 12, 0, 2);
    pixel(ctx2, "#e9eeea", x + 13, -1, 2);
  }
  function limb(ctx2, from, to, color, thickness) {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy))));
    const offset = Math.floor(thickness / 2);
    for (let i = 0; i <= steps; i++) {
      const x = Math.round(from.x + dx * i / steps) - offset;
      const y = Math.round(from.y + dy * i / steps) - offset;
      pixel(ctx2, color, x, y, thickness, thickness);
    }
  }
  function arm(ctx2, slot, stride, angle, recoil) {
    const shoulder = { x: 4, y: -19 };
    const armed = slot < 2;
    const upperAngle = armed ? angle + (recoil ? 1.2 : 0.73) : 1.55 - stride * 0.12;
    const foreAngle = armed ? angle - 0.25 : 1.26 - stride * 0.15;
    const elbow = {
      x: shoulder.x + Math.cos(upperAngle) * 6,
      y: shoulder.y + Math.sin(upperAngle) * 6
    };
    const wrist = {
      x: elbow.x + Math.cos(foreAngle) * 6,
      y: elbow.y + Math.sin(foreAngle) * 6
    };
    const cuff = {
      x: elbow.x + Math.cos(foreAngle) * 2,
      y: elbow.y + Math.sin(foreAngle) * 2
    };
    limb(ctx2, shoulder, elbow, ink, 5);
    limb(ctx2, elbow, wrist, ink, 4);
    limb(ctx2, elbow, wrist, shade, 3);
    limb(ctx2, cuff, wrist, skin, 2);
    limb(ctx2, shoulder, elbow, sleeveDark, 4);
    limb(ctx2, shoulder, elbow, sleeve, 3);
    limb(ctx2, elbow, cuff, "#a46c5e", 3);
    pixel(ctx2, sleeveLight, shoulder.x - 1, shoulder.y - 1, 2);
    const handX = Math.round(wrist.x);
    const handY = Math.round(wrist.y);
    pixel(ctx2, ink, handX - 2, handY - 2, 5, 5);
    pixel(ctx2, "#50414a", handX - 1, handY - 1, 3, 3);
    pixel(ctx2, skin, handX, handY - 1, 2);
    if (!armed) return;
    ctx2.save();
    ctx2.translate(handX, handY);
    ctx2.rotate(angle);
    if (slot === 0) {
      ctx2.translate(0, 2);
      pistol(ctx2, -2);
    } else {
      machete(ctx2, -1);
    }
    ctx2.restore();
  }
  function drawPlayer(ctx2, player, x, y, time, aim2, swing) {
    const stride = player.moving ? [-2, -1, 0, 1, 2, 1, 0, -1][Math.floor(time * 20) % 8] : 0;
    const recoil = player.slot === 0 && player.cooldown > 0.2;
    const armed = player.slot < 2;
    const direction = armed && aim2 ? Math.atan2(aim2.y - (y - 12), aim2.x - x) : player.facing === 1 ? 0 : Math.PI;
    const swingDirection = swing ? swing.angle : direction;
    const facing = Math.cos(swingDirection) < 0 ? -1 : 1;
    const localAngle = Math.atan2(Math.sin(swingDirection), Math.cos(swingDirection) * facing);
    const sweep = swing ? (0.5 - swing.time / 0.16) * 1.8 * facing : 0;
    const armAngle = swing || player.slot !== 1 ? localAngle + sweep : localAngle * 0.45 + 0.65;
    ctx2.save();
    ctx2.translate(Math.round(x), Math.round(y));
    ctx2.scale(facing, 1);
    ctx2.globalAlpha = 0.48;
    pixel(ctx2, shadow, -9, -1, 19, 3);
    pixel(ctx2, shadow, -6, 2, 13);
    ctx2.globalAlpha = 1;
    legs(ctx2, stride);
    ctx2.translate(0, Math.abs(stride) === 2 ? -1 : 0);
    vest(ctx2, player.hurt > 0.57);
    arm(ctx2, player.slot, stride, armAngle, recoil);
    head(ctx2);
    ctx2.restore();
  }

  // src/street-art.mjs
  function block(ctx2, color, x, y, w, h) {
    ctx2.fillStyle = color;
    ctx2.fillRect(x, y, w, h);
  }
  var carColors = [
    ["#643d47", "#994f4e", "#c77663"],
    ["#3d4a56", "#547278", "#84a0a0"],
    ["#685649", "#a88b62", "#c6a776"]
  ];
  function drawCar(ctx2, w, h, variant) {
    const [shade2, paint, trim] = carColors[variant];
    block(ctx2, "#272534", 1, h - 4, w - 2, 5);
    block(ctx2, "#1d1c29", 3, 2, w - 5, 13);
    block(ctx2, "#1d1c29", 15, -9, 25, 15);
    block(ctx2, shade2, 17, -8, 21, 9);
    block(ctx2, trim, 18, -8, 19, 2);
    block(ctx2, "#283744", 18, -5, 20, 7);
    block(ctx2, "#68757c", 32, -4, 6, 2);
    block(ctx2, "#90958b", 29, -3, 1, 1);
    block(ctx2, trim, 25, -5, 2, 8);
    block(ctx2, paint, 4, 3, w - 7, 9);
    block(ctx2, trim, 6, 3, w - 11, 2);
    block(ctx2, shade2, 5, 10, w - 9, 4);
    block(ctx2, "#292635", 28, 5, 1, 7);
    block(ctx2, "#342d37", 30, 6, 4, 1);
    block(ctx2, "#bb584c", 3, 7, 4, 3);
    block(ctx2, "#dbb481", w - 7, 6, 5, 3);
    block(ctx2, "#6a6469", w - 8, 11, 7, 2);
    for (const wheel of [10, 40]) {
      block(ctx2, "#1e1d2b", wheel, h - 10, 9, 10);
      block(ctx2, "#4a4651", wheel + 2, h - 8, 5, 6);
      block(ctx2, "#837578", wheel + 3, h - 6, 3, 2);
    }
    block(ctx2, shade2, 35, 7, 5, 1);
    block(ctx2, "#3e3540", 37, 8, 4, 1);
  }
  function drawBurningBarrel(ctx2, w, h, time, variant) {
    const step = Math.floor(time * 10) + variant;
    const flicker = [0, 3, 1, 4, 2][step % 5];
    ctx2.globalAlpha = 0.24;
    block(ctx2, "#e78453", -6, h - 2, w + 12, 5);
    block(ctx2, "#e78453", -3, h - 4, w + 6, 9);
    ctx2.globalAlpha = 1;
    block(ctx2, "#251e2a", 0, -6, w, h + 6);
    block(ctx2, "#733f45", 1, -5, w - 2, h + 4);
    block(ctx2, "#9e5548", 3, -4, 5, h + 2);
    block(ctx2, "#4d3440", 1, 1, w - 2, 2);
    block(ctx2, "#ce7754", 2, 1, 8, 1);
    block(ctx2, "#4d3440", 1, 7, w - 2, 2);
    block(ctx2, "#452b33", 1, -6, w - 2, 3);
    block(ctx2, "#cf5340", 1, -13, 11, 8);
    block(ctx2, "#ec7639", 3, -16 - flicker, 7, 10 + flicker);
    block(ctx2, "#ffad4c", 4, -12 - flicker, 5, 7 + flicker);
    block(ctx2, "#ffe6a1", 5, -9 - flicker, 2, 3 + flicker);
    block(ctx2, "#e3a263", 4 + step % 5, -23 - step % 3, 1, 2);
    block(ctx2, "#be7658", 2 + step % 3 * 3, -30 - step % 4, 1, 1);
  }
  function drawBarricade(ctx2, w, h) {
    block(ctx2, "#282536", 0, -4, w, h + 4);
    block(ctx2, "#8a6369", 0, -4, w, 4);
    block(ctx2, "#594251", 1, h - 3, w - 2, 2);
    for (let i = 4; i < w - 4; i += 8) block(ctx2, "#d08b61", i, 3, 4, 3);
  }
  function drawStreetObstacle(ctx2, obstacle, camera, time) {
    const { type, y, w, h, variant } = obstacle;
    const x = obstacle.x - camera;
    if (x + w + 8 < 0 || x - 8 > VIEW.width) return;
    ctx2.save();
    ctx2.translate(Math.round(x), y);
    if (type === "car") drawCar(ctx2, w, h, variant);
    else if (type === "barrel") drawBurningBarrel(ctx2, w, h, time, variant);
    else drawBarricade(ctx2, w, h);
    ctx2.restore();
  }

  // src/art.mjs
  var palettes = [
    ["#322840", "#ad5d60", "#574259", "#333447"],
    ["#292e4a", "#78678d", "#444866", "#34384b"],
    ["#392b45", "#b66f72", "#624252", "#373347"],
    ["#272b43", "#8b536a", "#484059", "#333343"],
    ["#283541", "#ae7868", "#4f5260", "#373b47"]
  ];
  var daylightPalettes = [
    ["#72b6d2", "#e4c498", "#a37669", "#72747c"],
    ["#82bfd8", "#e3d3a7", "#9d8276", "#747582"],
    ["#8fc6da", "#d7dec2", "#b6917b", "#7a767d"]
  ];
  var block2 = (ctx2, color, x, y, w, h) => {
    ctx2.fillStyle = color;
    ctx2.fillRect(Math.round(x), Math.round(y), w, h);
  };
  function building(ctx2, x, base, w, h, color, spacing = 12) {
    const top = base - h;
    block2(ctx2, "#242032", x - 2, top - 3, w + 4, h + 3);
    block2(ctx2, color, x, top, w, h);
    block2(ctx2, "#806077", x, top, 3, h);
    block2(ctx2, "#b78c81", x, top, w, 2);
    block2(ctx2, "#d1a08c", x + 1, top, w - 2, 1);
    block2(ctx2, "#453548", x + 1, top + 3, w - 2, 2);
    block2(ctx2, "#312638", x + w - 2, top + 5, 2, h - 5);
    block2(ctx2, "#403140", x, base - 4, w, 4);
    for (let row = 5; row < h; row += 6) {
      ctx2.globalAlpha = 0.23;
      block2(ctx2, "#2d2234", x + 3, top + row, w - 3, 1);
      for (let col = 5 + row % 3; col < w - 2; col += 9) block2(ctx2, "#2d2234", x + col, top + row - 3, 1, 3);
    }
    ctx2.globalAlpha = 1;
    for (let y = top + 8; y < base - 6; y += 11) {
      for (let col = 7; col < w - 5; col += spacing) {
        const lit = (col + y) % 4 === 0;
        block2(ctx2, "#352839", x + col - 1, y - 1, 7, 7);
        block2(ctx2, lit ? "#dd9d76" : "#444759", x + col, y, 5, 5);
        block2(ctx2, lit ? "#f2c18c" : "#767f8f", x + col, y, 2, 2);
        block2(ctx2, lit ? "#86566a" : "#333344", x + col + 2, y, 1, 5);
        block2(ctx2, "#c29183", x + col - 1, y + 5, 7, 1);
      }
    }
  }
  function train(ctx2, x, y, color, width) {
    block2(ctx2, "#191c2b", x - 2, y + 21, width + 4, 5);
    block2(ctx2, color, x, y, width, 22);
    block2(ctx2, "#ede0c8", x, y + 12, width, 3);
    block2(ctx2, "#ceabb0", x, y, width, 2);
    for (let col = 5; col < width - 8; col += 15) {
      block2(ctx2, "#282941", x + col, y + 4, 9, 7);
      block2(ctx2, "#758396", x + col + 1, y + 5, 6, 2);
      block2(ctx2, "#543b51", x + col + 2, y + 16, 1, 5);
    }
    block2(ctx2, "#ffd39a", x + width - 4, y + 17, 3, 2);
  }
  function landmark(ctx2, scene, x, color) {
    switch (scene) {
      case "yard":
        train(ctx2, x, 111, "#b75e61", 142);
        block2(ctx2, "#363246", x + 107, 95, 71, 7);
        block2(ctx2, "#4b4153", x + 119, 102, 4, 33);
        break;
      case "terminal":
        for (let i = 0; i < 3; i++) {
          const bay = x + 64 * i;
          block2(ctx2, "#a57472", bay, 99, 57, 5);
          block2(ctx2, "#483a50", bay + 3, 104, 4, 30);
          train(ctx2, bay + 8, 111, "#877b89", 40);
        }
        break;
      case "morgan":
        building(ctx2, x + 12, 134, 43, 67, "#944e65", 9);
        building(ctx2, x + 50, 134, 57, 118, "#9b5261", 9);
        block2(ctx2, "#d78c80", x + 79, 19, 4, 115);
        building(ctx2, x + 107, 134, 52, 37, "#754658");
        break;
      case "cityhall":
        building(ctx2, x, 134, 166, 50, "#9a797f", 15);
        building(ctx2, x + 63, 134, 36, 88, "#9a797f", 13);
        block2(ctx2, "#a9898a", x + 70, 32, 22, 16);
        block2(ctx2, "#c09a8a", x + 77, 23, 8, 11);
        block2(ctx2, "#e6c5a3", x + 77, 54, 8, 8);
        break;
      case "stadium":
        for (let i = 0; i < 4; i++) block2(ctx2, "#524459", x + i * 6, 85 + i * 12, 180 - i * 12, 12);
        for (let i = 0; i < 12; i++) block2(ctx2, "#aa827d", x + 15 + i * 13, 100, 4, 23);
        for (const offset of [22, 151]) {
          block2(ctx2, "#6f6277", x + offset, 59, 3, 30);
          block2(ctx2, "#e6c5a3", x + offset - 7, 55, 16, 5);
        }
        break;
      case "park":
        for (let i = 0; i < 7; i++) {
          const tree = x + i * 25;
          block2(ctx2, "#554052", tree + 9, 101, 5, 34);
          block2(ctx2, "#384b4b", tree, 90 - i % 3 * 6, 23, 25);
          block2(ctx2, "#516057", tree + 4, 84 - i % 3 * 6, 14, 13);
        }
        break;
      case "tower":
        building(ctx2, x + 25, 134, 67, 95, color);
        building(ctx2, x + 92, 134, 67, 47, color);
        block2(ctx2, "#9f7480", x + 19, 37, 79, 7);
        break;
      case "hospital":
      case "warehouse":
        building(ctx2, x, 134, 162, scene === "hospital" ? 70 : 50, color, 15);
        block2(ctx2, "#ae8182", x, 86, 162, 3);
        break;
      case "bridge":
        block2(ctx2, "#242132", x, 97, 180, 17);
        block2(ctx2, "#775365", x, 101, 180, 3);
        for (let i = 0; i < 5; i++) block2(ctx2, "#4e414f", x + 8 + i * 40, 113, 7, 23);
        break;
      case "trolley":
        train(ctx2, x + 38, 111, "#789b82", 99);
        block2(ctx2, "#42394f", x, 95, 180, 2);
        block2(ctx2, "#54445b", x + 95, 97, 2, 14);
        break;
      default:
        for (let i = 0; i < 5; i++) {
          const col = x + i * 34;
          building(ctx2, col, 134, 31, 32 + i % 3 * 9, color, 10);
          if (scene === "shops") block2(ctx2, "#a86d69", col, 118, 31, 5);
          if (scene === "crossing" || scene === "stairs") block2(ctx2, "#393246", col, 124, 20, 10);
        }
    }
  }
  function backdrop(ctx2, game2) {
    const { camera, station } = game2;
    const colors = station.daylight ? daylightPalettes : palettes;
    const [sky, horizon, brick, street] = colors[station.index % colors.length];
    block2(ctx2, sky, 0, 0, 480, 252);
    for (let y = 27; y < 115; y += 8) {
      ctx2.globalAlpha = (y - 20) / 120;
      block2(ctx2, horizon, 0, y, 480, 8);
    }
    ctx2.globalAlpha = 1;
    if (station.daylight) {
      block2(ctx2, "#fff1bf", 355, 28, 22, 19);
      block2(ctx2, "#fff1bf", 359, 24, 14, 27);
      for (let i = 0; i < 6; i++) {
        const x = i * 91 - camera * 0.1;
        const y = 26 + i % 3 * 15;
        block2(ctx2, "#c1dfdf", x, y, 36, 5);
        block2(ctx2, "#deece6", x + 8, y - 4, 18, 5);
        block2(ctx2, "#adced4", x + 4, y + 5, 23, 2);
      }
    } else {
      block2(ctx2, "#ffc681", 357, 35, 24, 23);
      block2(ctx2, "#ffda9d", 361, 31, 16, 31);
      for (let i = 0; i < 26; i++) {
        block2(ctx2, i % 3 ? "#a37691" : "#eed0c0", (i * 83 + 31) % 480, 12 + i * 17 % 53, 1 + i % 2, 1);
      }
    }
    for (let i = 0; i < 27; i++) {
      const x = i * 32 - camera * 0.19;
      const h = 14 + (i * 41 + station.index * 19) % 49;
      block2(ctx2, station.daylight ? "#7795a3" : "#46384f", x, 131 - h, 28 + i % 3 * 5, h);
      block2(ctx2, station.daylight ? "#8ba8ae" : "#554055", x + 5, 127 - h, 14, 4);
    }
    for (let i = 0; i < 15; i++) {
      const x = i * 58 - camera * 0.55;
      const h = 22 + (i * 13 + station.index * 7) % 33;
      building(ctx2, x, 134, 53, h, brick);
    }
    landmark(ctx2, station.scenery, 103 - camera * 0.47, brick);
    block2(ctx2, "#594657", 0, 134, 480, 13);
    block2(ctx2, "#ad7777", 0, 145, 480, 2);
    block2(ctx2, street, 0, 147, 480, 92);
    block2(ctx2, "#4f4051", 0, 181, 480, 1);
    block2(ctx2, "#504054", 0, 216, 480, 1);
    for (let i = 0; i < 29; i++) {
      const x = i * 35 - camera;
      block2(ctx2, "#8d665f", x, 198, 15, 2);
      block2(ctx2, "#42384c", x + 12, 153 + i * 37 % 80, 6, 1);
      block2(ctx2, "#7b5d64", x, 140, 1, 4);
    }
    for (let i = 0; i < 22; i++) {
      const x = i * 43 - camera;
      const y = 157 + i * 29 % 73;
      block2(ctx2, "#302b3c", x, y, 7, 1);
      block2(ctx2, "#302b3c", x + 6, y + 1, 5, 1);
      block2(ctx2, "#302b3c", x + 9, y + 2, 3, 1);
      block2(ctx2, station.daylight ? "#969099" : "#554858", x + 1, y + 1, 5, 1);
      block2(ctx2, "#68505a", x + 18, y + 3, 4, 2);
      block2(ctx2, "#936865", x + 19, y + 3, 2, 1);
    }
    for (let i = 0; i < 42; i++) {
      const x = i * 23 - camera;
      block2(ctx2, "#453646", x, 139, 1, 6);
      block2(ctx2, "#76606a", x + 1, 140, 1, 5);
      block2(ctx2, "#67515f", x + 6, 137, 13, 1);
    }
    for (let i = 0; i < 55; i++) {
      const x = i * 17 - camera + i * 7 % 11;
      const y = 149 + i * 23 % 87;
      block2(ctx2, station.daylight ? "#86838a" : "#4a4051", x, y, 2 + i % 6, 1);
    }
    for (let i = 0; i < 7; i++) {
      const x = 51 + i * 139 - camera;
      block2(ctx2, "#272a39", x, 112, 2, 34);
      block2(ctx2, "#272a39", x, 111, 9, 2);
      block2(ctx2, station.daylight ? "#c2c4bc" : "#ffd095", x + 6, 113, 4, 2);
      block2(ctx2, "#645465", x + 1, 118, 1, 25);
      block2(ctx2, "#383241", x - 2, 143, 6, 3);
    }
    const entrance = 25 - camera;
    block2(ctx2, "#282837", entrance, 126, 46, 20);
    block2(ctx2, "#443c4c", entrance + 3, 132, 40, 13);
    for (let step = 0; step < 4; step++) block2(ctx2, "#766775", entrance + 5 + step * 2, 136 + step * 2, 36 - step * 4, 1);
    for (const offset of [1, 9, 35, 43]) {
      block2(ctx2, "#302533", entrance + offset, 128, 3, 17);
      block2(ctx2, "#92707b", entrance + offset, 129, 1, 14);
    }
    block2(ctx2, "#e9a06b", entrance, 125, 46, 4);
    block2(ctx2, "#ffcb8e", entrance + 1, 125, 44, 1);
    label(ctx2, "B LINE", entrance + 23, 121);
    block2(ctx2, "#956b70", 0, 238, 480, 2);
    block2(ctx2, "#4e3c50", 0, 240, 480, 12);
    for (let i = 0; i < 34; i++) block2(ctx2, "#645166", i * 27 - camera, 242 + i % 2 * 5, 22, 1);
  }
  var zombieColors = {
    walker: { coat: "#596457", seam: "#8a8970", skin: "#a4aa7d", shade: "#687759" },
    runner: { coat: "#785549", seam: "#ab856a", skin: "#bd9c70", shade: "#806148" },
    crawler: { coat: "#6b5750", seam: "#a18568", skin: "#a5ab7d", shade: "#697753" },
    thrower: { coat: "#77614a", seam: "#bba06b", skin: "#a6a275", shade: "#797350" },
    armored: { coat: "#4a505c", seam: "#828b91", skin: "#a5a780", shade: "#6b7359" },
    brute: { coat: "#595265", seam: "#8e7b82", skin: "#9ca07d", shade: "#636855" }
  };
  function drawZombie(ctx2, entity, x, y, time) {
    const heavy = entity.kind === "brute" ? 3 : 0;
    const lean = entity.kind === "runner" ? 3 : 0;
    const step = [0, 1, 2, 1, 0, -1, -2, -1][Math.floor(time * (lean ? 19 : 11)) % 8];
    const { coat, seam, skin: skin2, shade: shade2 } = zombieColors[entity.kind];
    const ink2 = "#25212d";
    ctx2.save();
    ctx2.translate(Math.round(x), Math.round(y));
    ctx2.scale(entity.facing, 1);
    block2(ctx2, "#282535", -9 - heavy, -1, 19 + heavy * 2, 3);
    if (entity.kind === "crawler") {
      block2(ctx2, ink2, -12, -8, 19, 8);
      block2(ctx2, coat, -10, -7, 12, 5);
      block2(ctx2, seam, -8, -6, 5, 1);
      block2(ctx2, shade2, 1, -10, 7, 7);
      block2(ctx2, skin2, 4, -9, 4, 3);
      block2(ctx2, ink2, 6, -8, 2, 1);
      block2(ctx2, shade2, 3, -3, 8 + step, 2);
      block2(ctx2, skin2, 8 + step, -4, 3, 2);
      block2(ctx2, "#49404a", -14 - step, -3, 7, 2);
      ctx2.restore();
      return;
    }
    for (const near of [false, true]) {
      const stride = near ? step : -step;
      const hip = near ? 1 : -5;
      const foot = hip + stride;
      block2(ctx2, ink2, hip, -10, 5 + heavy, 8);
      block2(ctx2, near ? "#54505b" : "#383644", hip + 1, -8, 3 + heavy, 5);
      block2(ctx2, ink2, foot, -4, 5, 4);
      block2(ctx2, near ? "#675454" : "#483e47", foot + 1, -3, 4, 2);
    }
    const shoulder = -21 - heavy + Math.abs(step) % 2;
    const headX = lean + heavy;
    block2(ctx2, ink2, -7 - heavy, shoulder, 13 + heavy * 2, 13 + heavy);
    block2(ctx2, entity.hurt > 0.05 ? "#e5baa2" : coat, -6 - heavy, shoulder + 1, 11 + heavy * 2, 10 + heavy);
    block2(ctx2, seam, -5 - heavy, shoulder + 2, 5 + heavy, 2);
    block2(ctx2, "#38323b", -2, shoulder + 4, 2, 6 + heavy);
    block2(ctx2, "#733f43", 1, shoulder + 6, 3, 3);
    block2(ctx2, seam, 2, shoulder + 9, 2, 1);
    if (entity.armor > 0) {
      block2(ctx2, "#343947", -6, shoulder + 1, 11, 8);
      block2(ctx2, "#8b9191", -5, shoulder + 1, 10, 2);
      block2(ctx2, "#646c75", -4, shoulder + 4, 8, 3);
      block2(ctx2, "#b4a48c", 2, shoulder + 5, 1, 1);
    }
    if (entity.kind === "thrower") block2(ctx2, "#a4895d", -8, shoulder + 4, 4, 7);
    const reach = 9 + lean + heavy;
    block2(ctx2, ink2, 2, shoulder + 3, reach - 1, 5);
    block2(ctx2, coat, 3, shoulder + 4, reach - 5, 3);
    block2(ctx2, shade2, reach - 2, shoulder + 5, 5, 3);
    block2(ctx2, skin2, reach, shoulder + 5, 3, 1);
    block2(ctx2, skin2, reach + 2, shoulder + 7, 1, 2);
    const crown = shoulder - 9;
    block2(ctx2, ink2, headX - 4, crown, 8 + heavy, 10);
    block2(ctx2, "#393035", headX - 3, crown + 1, 6 + heavy, 3);
    block2(ctx2, shade2, headX - 3, crown + 4, 7 + heavy, 5);
    block2(ctx2, skin2, headX - 1, crown + 3, 5 + heavy, 3);
    block2(ctx2, ink2, headX + 1 + heavy, crown + 4, 3, 2);
    block2(ctx2, "#e8d2a0", headX + 2 + heavy, crown + 4, 1, 1);
    block2(ctx2, "#5a353e", headX + 1 + heavy, crown + 7, 3, 2);
    block2(ctx2, "#c7b795", headX + 2 + heavy, crown + 7, 1, 1);
    ctx2.restore();
  }
  function objectiveProps(ctx2, game2) {
    const { objective } = game2.station;
    if (objective.type === "quota" || objectiveDone(game2)) return [];
    const x = objective.x - game2.camera;
    const y = objective.y;
    const props = [{
      y,
      paint: () => {
        if (objective.type === "defend") {
          const { health, active, hurt } = game2.generator;
          block2(ctx2, "#272536", x - 13, y - 15, 26, 16);
          block2(ctx2, hurt ? "#ec9475" : "#c27446", x - 11, y - 13, 22, 11);
          block2(ctx2, "#484254", x - 7, y - 15, 13, 12);
          for (let i = 0; i < 3; i++) block2(ctx2, "#9a8b83", x - 5, y - 13 + i * 3, 9, 1);
          block2(ctx2, active ? "#d4f28d" : "#ffb668", x + 7, y - 12, 2, 3);
          if (active) {
            block2(ctx2, "#282135", x - 13, y - 20, 26, 3);
            block2(ctx2, "#b1df80", x - 13, y - 20, Math.round(26 * health / 100), 3);
          }
          label(ctx2, "GENERATOR", x, y - 23);
        } else if (objective.type === "assemble") {
          block2(ctx2, "#272536", x - 13, y - 12, 25, 5);
          block2(ctx2, "#b98769", x - 13, y - 13, 25, 2);
          block2(ctx2, "#746068", x - 11, y - 8, 3, 9);
          block2(ctx2, "#746068", x + 7, y - 8, 3, 9);
          block2(ctx2, "#d2ac94", x + 2, y - 16, 6, 2);
          label(ctx2, "WORKBENCH", x, y - 21);
        } else {
          block2(ctx2, "#211e31", x - 6, y - 15, 12, 17);
          block2(ctx2, "#ffbc63", x - 4, y - 13, 8, 5);
          block2(ctx2, "#7d6975", x - 4, y - 6, 8, 3);
          label(ctx2, "PANEL", x, y - 20);
        }
      }
    }];
    for (const part of objective.parts ?? []) {
      if (game2.parts.has(part.name)) continue;
      props.push({
        y: part.y,
        paint: () => {
          const px = part.x - game2.camera;
          const py = part.y - 7 - Math.floor(game2.time * 4) % 3;
          block2(ctx2, "#272536", px - 7, part.y, 14, 2);
          block2(ctx2, "#342536", px - 5, py - 5, 10, 9);
          block2(ctx2, part.name === "Fuse" ? "#f4d088" : "#d68867", px - 4, py - 4, 8, 7);
          block2(ctx2, "#544153", px - 2, py - 2, 4, 3);
          label(ctx2, part.name.toUpperCase(), px, py - 9);
        }
      });
    }
    return props;
  }
  function draw(ctx2, game2, aim2, keyLabel2) {
    backdrop(ctx2, game2);
    const { station, camera } = game2;
    const ready = objectiveDone(game2);
    const { exit } = station;
    const props = station.obstacles.map((obstacle) => ({
      y: obstacle.y + obstacle.h,
      paint: () => drawStreetObstacle(ctx2, obstacle, camera, game2.time)
    }));
    const gateX = exit.x - camera;
    props.push({ y: exit.y, paint: () => {
      block2(ctx2, "#252233", gateX - 14, exit.y - 29, 28, 31);
      block2(ctx2, ready ? "#a8de82" : "#e28367", gateX - 12, exit.y - 28, 24, 6);
      for (let i = -8; i <= 8; i += 4) block2(ctx2, ready ? "#46695b" : "#684854", gateX + i, exit.y - 20, 2, 20);
      label(ctx2, "EXIT", gateX, exit.y - 35);
    } });
    props.push(...objectiveProps(ctx2, game2));
    for (const zombie of game2.zombies) props.push({ y: zombie.y, paint: () => drawZombie(ctx2, zombie, zombie.x - camera, zombie.y, game2.time) });
    const swing = game2.player.slot === 1 ? game2.effects.find((effect) => effect.kind === "swing") : null;
    props.push({
      y: game2.player.y,
      paint: () => drawPlayer(ctx2, game2.player, game2.player.x - camera, game2.player.y, game2.time, aim2, swing)
    });
    props.sort((a, b) => a.y - b.y).forEach((prop) => prop.paint());
    for (const bullet of game2.bullets) {
      ctx2.save();
      ctx2.translate(Math.round(bullet.x - camera), Math.round(bullet.y));
      ctx2.rotate(Math.atan2(bullet.vy, bullet.vx));
      block2(ctx2, "#382b3b", -4, -2, 8, 4);
      block2(ctx2, "#e69a57", -3, -1, 5, 2);
      block2(ctx2, "#fff4c6", 2, -1, 1, 2);
      ctx2.restore();
    }
    for (const effect of game2.effects) {
      const x = effect.x - camera;
      if (effect.kind === "swing") {
        ctx2.strokeStyle = "#ffe4bd";
        ctx2.lineWidth = 3;
        ctx2.beginPath();
        ctx2.arc(x, effect.y, 27, effect.angle - 0.68, effect.angle + 0.68);
        ctx2.stroke();
      } else {
        const spread = effect.kind === "muzzle" ? 4 : 2 + Math.floor((0.18 - effect.time) * 40);
        block2(ctx2, "#ffb368", x - spread, effect.y, spread * 2 + 1, 1);
        block2(ctx2, "#ffe9b1", x, effect.y - spread, 1, spread * 2 + 1);
      }
    }
    for (const toss of game2.throws) {
      const t = 1 - toss.time / toss.duration;
      const landing = toss.x - camera;
      const x = toss.fromX - camera + (toss.x - toss.fromX) * t;
      const y = toss.fromY + (toss.y - toss.fromY) * t - 96 * t * (1 - t);
      block2(ctx2, "#ad6655", landing - 7, toss.y, 15, 1);
      block2(ctx2, "#ad6655", landing, toss.y - 3, 1, 7);
      block2(ctx2, "#272435", x - 3, y - 2, 7, 5);
      block2(ctx2, "#a28a7d", x - 2, y - 1, 4, 2);
    }
    const target = interaction(game2);
    if (target && game2.phase === "playing") {
      const hint = target.action ? "[" + keyLabel2 + "] " + target.label : target.label;
      label(ctx2, hint, Math.max(76, Math.min(VIEW.width - 76, game2.player.x - camera)), game2.player.y - 40);
    }
    if (aim2 && game2.phase === "playing") {
      block2(ctx2, "#ffd49d", aim2.x - 5, aim2.y, 3, 1);
      block2(ctx2, "#ffd49d", aim2.x + 3, aim2.y, 3, 1);
      block2(ctx2, "#ffd49d", aim2.x, aim2.y - 5, 1, 3);
      block2(ctx2, "#ffd49d", aim2.x, aim2.y + 3, 1, 3);
    }
  }
  function label(ctx2, value, x, y) {
    ctx2.font = "bold 8px monospace";
    ctx2.textAlign = "center";
    ctx2.lineWidth = 3;
    ctx2.strokeStyle = "#211924";
    ctx2.strokeText(value, Math.round(x), Math.round(y));
    ctx2.fillStyle = "#ffe4c4";
    ctx2.fillText(value, Math.round(x), Math.round(y));
  }

  // src/items.mjs
  var sprites = {
    Pistol: [
      "................",
      "................",
      "................",
      "....i.......i...",
      "..iiiii...iii...",
      ".igggggggggggi..",
      ".igssssssswwi...",
      "..idggggggii....",
      "...idtti........",
      "...idti.........",
      "..idgi..........",
      "..idgi..........",
      "..iii...........",
      "................",
      "................",
      "................"
    ],
    Machete: [
      ".............ii.",
      "............iwi.",
      "...........iwsi.",
      "..........iwsi..",
      ".........iwsi...",
      "........iwsi....",
      ".......iwsi.....",
      "......iwsi......",
      ".....iwsi.......",
      "....igsi........",
      "...iiti.........",
      "..idgi..........",
      ".idgi...........",
      ".igi............",
      ".ii.............",
      "................"
    ]
  };
  var palette = { i: "#151521", g: "#737d89", s: "#adb9c5", w: "#e6edf0", d: "#765141", t: "#3b3440" };
  function paintItem(ctx2, item) {
    const sprite = sprites[item];
    if (!sprite) return;
    sprite.forEach((row, y) => {
      [...row].forEach((pixel2, x) => {
        if (!palette[pixel2]) return;
        ctx2.fillStyle = palette[pixel2];
        ctx2.fillRect(x, y, 1, 1);
      });
    });
  }

  // src/main.mjs
  var element = (id) => document.getElementById(id);
  var canvas = element("scene");
  var ctx = canvas.getContext("2d");
  var controls = element("controls-dialog");
  var route = element("route-dialog");
  var primary = element("primary");
  var storage = () => window.localStorage;
  var save = readSave(storage, stations.length);
  var pressed = /* @__PURE__ */ new Set();
  var actionNames = {
    up: "Move up",
    left: "Move left",
    down: "Move down",
    right: "Move right",
    attack: "Attack",
    reload: "Reload pistol",
    interact: "Interact",
    slot1: "Slot 1",
    slot2: "Slot 2",
    slot3: "Slot 3",
    slot4: "Slot 4",
    slot5: "Slot 5"
  };
  var game = createGame(stations[save.unlocked]);
  var aim = null;
  var pendingAttack = false;
  var rebinding = null;
  var currentOverlay = "start";
  function keyLabel(code) {
    const mouse = { Mouse0: "Left click", Mouse1: "Middle click", Mouse2: "Right click" };
    return mouse[code] ?? code.replace(/^Key|^Digit/, "").replace(/^Arrow/, "Arrow ");
  }
  function persist() {
    if (!writeSave(storage, save)) element("hints").dataset.unsaved = "true";
  }
  function setOverlay(type) {
    currentOverlay = type;
    element("overlay").hidden = !type;
    if (!type) return;
    const messages = {
      start: ["SOUTHBOUND", "Battle on Broad", "Fight through 22 stations from Fern Rock to NRG.", save.unlocked || save.finished ? "Continue route" : "Start at Fern Rock"],
      defeated: ["STATION FAILED", game.failure === "generator" ? "Generator lost" : "Overrun", "Try the station again with full health.", "Retry station"],
      cleared: ["STATION CLEARED", game.station.name, "The southbound route is open.", "Next station"],
      won: ["NRG STATION", "Route complete", "You made it through all 22 stops.", "View route map"]
    };
    const [kicker, title, message, button] = messages[type];
    element("overlay-kicker").textContent = kicker;
    element("overlay-title").textContent = title;
    element("overlay-text").textContent = message;
    primary.textContent = button;
    primary.hidden = false;
  }
  function startLevel(index) {
    game = createGame(stations[index]);
    pressed.clear();
    pendingAttack = false;
    setOverlay(null);
    refreshHud();
    refreshHotbar();
  }
  function refreshHud() {
    const { station, player } = game;
    element("stop-number").textContent = `STOP ${String(station.index + 1).padStart(2, "0")} / ${stations.length}`;
    const stationLabel = element("station");
    stationLabel.textContent = station.name;
    stationLabel.title = station.anchor;
    if (element("landmark").textContent !== station.anchor) element("landmark").textContent = station.anchor;
    const text = objectiveText(game);
    if (element("objective").textContent !== text) element("objective").textContent = text;
    element("health").value = player.health;
    const ammo = element("ammo");
    const ammoText = player.reload > 0 ? "Pistol \xB7 Reloading\u2026" : `Pistol \xB7 ${player.rounds}/${MAGAZINE_SIZE}`;
    if (ammo.textContent !== ammoText) ammo.textContent = ammoText;
  }
  function refreshHotbar() {
    const bar = element("hotbar");
    if (!bar.children.length) {
      weapons.forEach((weapon, slot) => {
        const button = document.createElement("button");
        const icon = document.createElement("canvas");
        icon.width = 16;
        icon.height = 16;
        icon.className = "item-icon";
        icon.setAttribute("aria-hidden", "true");
        paintItem(icon.getContext("2d"), weapon);
        const key = document.createElement("span");
        key.className = "item-key";
        key.setAttribute("aria-hidden", "true");
        button.append(icon, key);
        button.addEventListener("click", () => selectSlot(slot));
        bar.append(button);
      });
    }
    [...bar.children].forEach((button, slot) => {
      const key = keyLabel(save.bindings["slot" + (slot + 1)]);
      button.title = `${weapons[slot]} \xB7 ${key}`;
      button.setAttribute("aria-label", `Slot ${slot + 1}, ${weapons[slot]}, ${key}`);
      button.querySelector(".item-key").textContent = key;
      button.setAttribute("aria-pressed", String(game.player.slot === slot));
    });
    const move2 = ["up", "left", "down", "right"].map((key) => keyLabel(save.bindings[key])).join(" / ");
    const hints = element("hints");
    const warning = hints.dataset.unsaved ? " \xB7 Browser storage unavailable" : "";
    hints.textContent = `${move2} Move \xB7 ${keyLabel(save.bindings.attack)} Attack \xB7 ${keyLabel(save.bindings.reload)} Reload \xB7 ${keyLabel(save.bindings.interact)} Interact${warning}`;
  }
  function selectSlot(slot) {
    game.player.slot = slot;
    refreshHotbar();
  }
  function openRoute() {
    const list = element("route-list");
    list.replaceChildren(...stations.map((station, index) => {
      const item = document.createElement("li");
      const button = document.createElement("button");
      button.textContent = station.name + (index > save.unlocked ? " \xB7 Locked" : "");
      button.title = station.anchor;
      button.disabled = index > save.unlocked;
      button.addEventListener("click", () => {
        route.close();
        startLevel(index);
      });
      item.append(button);
      return item;
    }));
    pressed.clear();
    pendingAttack = false;
    route.showModal();
  }
  function renderBindings() {
    const grid = element("bindings");
    grid.replaceChildren(...Object.entries(actionNames).flatMap(([action, name]) => {
      const label2 = document.createElement("span");
      label2.textContent = name;
      const button = document.createElement("button");
      button.textContent = keyLabel(save.bindings[action]);
      button.setAttribute("aria-label", name + ", " + button.textContent);
      button.addEventListener("click", () => {
        rebinding = action;
        element("binding-message").textContent = "Waiting for input for " + name.toLowerCase() + "\u2026";
      });
      return [label2, button];
    }));
  }
  function bind(code) {
    if (!rebinding) return;
    const action = rebinding;
    rebinding = null;
    if (code === "Escape") {
      element("binding-message").textContent = "Binding canceled.";
      return;
    }
    const previous = save.bindings[action];
    const other = Object.keys(actionNames).find((key) => key !== action && save.bindings[key] === code);
    if (other) save.bindings[other] = previous;
    save.bindings[action] = code;
    persist();
    renderBindings();
    refreshHotbar();
    element("binding-message").textContent = actionNames[action] + " set to " + keyLabel(code) + ".";
  }
  function openControls() {
    pressed.clear();
    pendingAttack = false;
    rebinding = null;
    element("binding-message").textContent = "";
    renderBindings();
    controls.showModal();
  }
  function inputDown(code, repeat = false) {
    if (controls.open || route.open || currentOverlay) return false;
    const action = Object.keys(actionNames).find((key) => save.bindings[key] === code);
    if (!action) return false;
    pressed.add(code);
    if (!repeat && action === "attack") pendingAttack = true;
    if (!repeat && action === "reload") reloadPistol(game);
    if (!repeat && action === "interact") interact(game);
    if (!repeat && action.startsWith("slot")) selectSlot(Number(action.slice(4)) - 1);
    return true;
  }
  function pointerPosition(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * VIEW.width / rect.width,
      y: (event.clientY - rect.top) * VIEW.height / rect.height
    };
  }
  window.addEventListener("keydown", (event) => {
    if (controls.open && rebinding) {
      event.preventDefault();
      if (!event.repeat) bind(event.code);
      return;
    }
    if (event.code === "Escape" && !controls.open && !route.open && !currentOverlay) {
      event.preventDefault();
      openControls();
      return;
    }
    if (inputDown(event.code, event.repeat)) event.preventDefault();
  });
  window.addEventListener("keyup", (event) => pressed.delete(event.code));
  window.addEventListener("pointerup", (event) => pressed.delete("Mouse" + event.button));
  window.addEventListener("blur", () => {
    pressed.clear();
    pendingAttack = false;
  });
  canvas.addEventListener("pointermove", (event) => {
    aim = pointerPosition(event);
  });
  canvas.addEventListener("pointerleave", () => {
    pendingAttack = false;
    for (const key of pressed) if (key.startsWith("Mouse")) pressed.delete(key);
    aim = null;
  });
  canvas.addEventListener("pointerdown", (event) => {
    aim = pointerPosition(event);
    if (inputDown("Mouse" + event.button)) event.preventDefault();
  });
  controls.addEventListener("pointerdown", (event) => {
    if (!rebinding) return;
    event.preventDefault();
    bind("Mouse" + event.button);
  });
  controls.addEventListener("close", () => {
    rebinding = null;
  });
  for (const target of [canvas, controls]) target.addEventListener("contextmenu", (event) => event.preventDefault());
  element("controls-button").addEventListener("click", openControls);
  element("route-button").addEventListener("click", openRoute);
  element("reset-bindings").addEventListener("click", () => {
    rebinding = null;
    save.bindings = { ...defaults };
    persist();
    renderBindings();
    refreshHotbar();
    element("binding-message").textContent = "Default controls restored.";
  });
  primary.addEventListener("click", () => {
    if (currentOverlay === "won") openRoute();
    else startLevel(game.station.index + (currentOverlay === "cleared" ? 1 : 0));
  });
  function settleLevel() {
    if (game.phase === "defeated") setOverlay("defeated");
    if (game.phase !== "cleared") return;
    const next = game.station.index + 1;
    save.unlocked = Math.max(save.unlocked, Math.min(next, stations.length - 1));
    if (next === stations.length) save.finished = true;
    persist();
    refreshHotbar();
    setOverlay(next === stations.length ? "won" : "cleared");
  }
  var last = performance.now();
  function frame(now) {
    const dt = Math.min((now - last) / 1e3, 0.05);
    last = now;
    if (!currentOverlay && !controls.open && !route.open) {
      const held = (action) => Number(pressed.has(save.bindings[action]));
      const player = game.player;
      update(game, dt, {
        x: held("right") - held("left"),
        y: held("down") - held("up"),
        attack: pendingAttack || held("attack"),
        aim: aim ?? { x: player.x - game.camera + player.facing * 80, y: player.y - 12 }
      });
      pendingAttack = false;
      refreshHud();
      settleLevel();
    }
    draw(ctx, game, currentOverlay || controls.open || route.open ? null : aim, keyLabel(save.bindings.interact));
    requestAnimationFrame(frame);
  }
  refreshHud();
  refreshHotbar();
  setOverlay("start");
  requestAnimationFrame(frame);
})();

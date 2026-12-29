(() => {
  // src/stations.mjs
  var stops = [
    ["Fern Rock Transit Center", "Fern Rock Transit Center \xB7 Broad Street rail yard", "yard"],
    ["Olney Transit Center", "Broad & Olney \xB7 Olney Transit Center bus bays", "terminal", "Power the bus bay gate"],
    ["Logan", "Broad & Lindley \xB7 historic cast-iron subway stairs", "logan"],
    ["Wyoming", "Broad & Wyoming \xB7 subway entrance and avenue crossing", "wyoming", "Restore the exit lights"],
    ["Hunting Park", "Broad Street \xB7 Hunting Park Avenue and Roosevelt Boulevard junction", "boulevard"],
    ["Erie", "Broad, Erie & Germantown \xB7 Beury Building", "beury"],
    ["Broad\u2013Allegheny", "Temple Health Sciences Center \xB7 Broad & Allegheny", "hospital", "Power the station gate"],
    ["North Philadelphia", "Broad & Lehigh \xB7 rail bridge crossing", "railbridge"],
    ["Susquehanna\u2013Dauphin", "Broad & Dauphin \xB7 station stairs and rowhouse blocks", "dauphin", "Reset the exit panel"],
    ["Cecil B. Moore", "Temple University \xB7 Morgan Hall North", "morgan"],
    ["Broad\u2013Girard", "Broad & Girard \xB7 trolley tracks and overhead wires", "trolley", "Open the southbound gate"],
    ["Fairmount", "Broad & Fairmount \xB7 Divine Lorraine Hotel", "divine"],
    ["Broad\u2013Spring Garden", "Broad & Spring Garden \xB7 Pennsylvania State Office Building", "statebuilding", "Restore the exit lights"],
    ["Race\u2013Vine", "Broad & Vine \xB7 Vine Street Expressway underpass", "underpass"],
    ["City Hall", "Philadelphia City Hall \xB7 Dilworth Park headhouses", "cityhall"],
    ["Walnut\u2013Locust", "Broad & Walnut \xB7 Bellevue Hotel", "bellevue", "Power the station gate"],
    ["Lombard\u2013South", "Broad & South \xB7 Avenue of the Arts streetscape", "avenuearts"],
    ["Ellsworth\u2013Federal", "Broad & Ellsworth/Federal \xB7 subway stairs and cross streets", "southstairs", "Reset the exit panel"],
    ["Tasker\u2013Morris", "Broad & Tasker \xB7 neighborhood storefronts toward East Passyunk", "tasker"],
    ["Snyder", "Broad & Snyder \xB7 wide avenue crossing and station entrance", "snyder", "Open the southbound gate"],
    ["Oregon", "Broad & Oregon \xB7 Marconi Plaza median and trees", "marconi"],
    ["NRG Station", "NRG Station \xB7 South Philadelphia Sports Complex", "stadium"]
  ];
  var daylight = /* @__PURE__ */ new Set(["terminal", "boulevard", "hospital", "morgan", "cityhall", "statebuilding", "southstairs", "stadium"]);
  var defense = /* @__PURE__ */ new Set([4, 10, 14, 21]);
  var assembly = /* @__PURE__ */ new Set([3, 8, 12, 17, 19]);
  var rescueStops = /* @__PURE__ */ new Set([5, 9, 14, 21]);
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
  function streetObstacles(index, width, objective, exit, rescue) {
    const routePoints = [objective, exit, rescue, ...objective.parts ?? [], ...rescue?.survivors ?? []].filter((point) => Number.isFinite(point?.x));
    if (objective.type === "defend") {
      routePoints.push({ ...objective, x: objective.x - 48 }, { ...objective, x: objective.x + 48 });
    }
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
    const rescue = rescueStops.has(index) ? {
      x: 250,
      y: 242,
      survivors: [{ x: 138, y: 178 }, { x: Math.round(width * 0.43), y: 211 }]
    } : null;
    return {
      name,
      anchor,
      scenery,
      width,
      index,
      daylight: daylight.has(scenery),
      objective,
      exit,
      rescue,
      obstacles: streetObstacles(index, width, objective, exit, rescue)
    };
  });

  // src/weapons.mjs
  var categories = [
    {
      name: "Throwables",
      column: 0,
      style: { cooldown: 0.72, rounds: 3, reloadTime: 1.3, range: 145, speed: 180, damage: 2, blast: 29, throwable: true },
      variants: [
        ["Frag Grenade", 0, 6, 6],
        ["Canister Grenade", 1, 6, 7],
        ["Green Canister", 2, 6, 7],
        ["Red Grenade", 3, 6, 7],
        ["Incendiary Bottle", 4, 6, 9],
        ["Disc Charge", 5, 10, 7]
      ]
    },
    {
      name: "Melee",
      column: 0,
      style: { cooldown: 0.42, damage: 2, reach: 44 },
      variants: [
        ["Knife", 8, 4, 10],
        ["Combat Knife", 9, 6, 11],
        ["Shovel", 10, 33, 9],
        ["Fire Axe", 11, 31, 12, { damage: 3 }],
        ["Sledgehammer", 12, 36, 10, { damage: 3 }],
        ["Machete", 13, 39, 5],
        ["Sword", 14, 37, 4, { damage: 3 }],
        ["Blue Energy Blade", 15, 38, 5, { damage: 3 }],
        ["Red Energy Blade", 16, 38, 5, { damage: 3 }],
        ["Green Energy Blade", 17, 38, 5, { damage: 3 }],
        ["Gold Energy Blade", 18, 38, 5, { damage: 3 }],
        ["Double Energy Blade", 19, 70, 5, { damage: 3 }]
      ]
    },
    {
      name: "Handguns",
      column: 1,
      style: { cooldown: 0.27, rounds: 10, reloadTime: 0.85, range: 335, speed: 275, damage: 1 },
      variants: [
        ["Wood-Grip Pistol", 0, 8, 6],
        ["Pistol", 1, 8, 7],
        ["Long-Slide Pistol", 2, 13, 6],
        ["Compact Pistol", 3, 8, 6],
        ["Full-Size Pistol", 4, 11, 7],
        ["Heavy Pistol", 5, 13, 8, { damage: 2 }],
        ["Long-Barrel Revolver", 6, 14, 7, { damage: 2 }],
        ["Service Revolver", 7, 11, 8, { damage: 2 }],
        ["Auto Pistol", 8, 9, 8],
        ["Flare Pistol", 9, 8, 7],
        ["Lever Pistol", 10, 21, 7],
        ["Suppressed Pistol", 11, 18, 9],
        ["Machine Pistol", 12, 18, 12]
      ]
    },
    {
      name: "Submachine guns",
      column: 2,
      style: { cooldown: 0.15, rounds: 18, reloadTime: 1.15, range: 235, speed: 320, damage: 1 },
      label: "SMG",
      sizes: "24x10 15x15 24x15 19x14 18x13 31x9 25x12 28x12 27x15 28x14 25x9 30x14 28x10 30x10"
    },
    {
      name: "Shotguns",
      column: 3,
      style: { cooldown: 0.62, rounds: 5, reloadTime: 1.3, range: 140, speed: 275, damage: 1, pellets: 3 },
      label: "Shotgun",
      sizes: "21x9 39x9 35x8 35x7 28x9 37x8 35x7 29x9 28x11 25x11 28x14"
    },
    {
      name: "Assault rifles",
      column: 4,
      style: { cooldown: 0.36, rounds: 12, reloadTime: 1.25, range: 360, speed: 380, damage: 2 },
      label: "Assault Rifle",
      sizes: "31x12 30x12 37x10 34x10 31x12 33x13 36x17 33x15 32x9 36x10 38x12 41x16 38x10 39x10 44x10 36x10 29x13"
    },
    {
      name: "Single-shot rifles",
      column: 5,
      style: { cooldown: 0.68, rounds: 6, reloadTime: 1.45, range: 435, speed: 480, damage: 4 },
      label: "Single-Shot Rifle",
      sizes: "35x8 39x8 39x8 45x9 46x8 39x12 45x13 45x12 40x10 41x10 43x15 35x12 33x11 42x9"
    },
    {
      name: "Machine guns",
      column: 6,
      style: { cooldown: 0.13, rounds: 28, reloadTime: 2.45, range: 330, speed: 360, damage: 1 },
      label: "Machine Gun",
      sizes: "33x11 39x13 41x11 41x13 46x15 47x13 44x12 45x11 38x15"
    },
    {
      name: "Launchers",
      column: 7,
      style: { cooldown: 0.9, rounds: 2, reloadTime: 2, range: 230, speed: 180, damage: 3, blast: 27 },
      variants: [
        ["Drum Launcher", 0, 33, 12],
        ["Rocket Launcher", 1, 47, 11],
        ["Tube Launcher", 2, 39, 13],
        ["Shoulder Launcher", 3, 38, 12],
        ["Heavy Launcher", 4, 32, 24]
      ]
    },
    {
      name: "Special weapons",
      column: 8,
      style: { cooldown: 0.43, rounds: 8, reloadTime: 1.6, range: 220, speed: 320, damage: 2 },
      variants: [
        ["Flame Gun", 0, 36, 18, { range: 85, cooldown: 0.18 }],
        ["Heavy Blaster", 1, 36, 12],
        ["Chainsaw", 2, 36, 13, { rounds: 0, reach: 25, cooldown: 0.25, damage: 3 }],
        ["Rotary Gun", 3, 37, 24, { rounds: 28, cooldown: 0.15, damage: 1 }],
        ["Tripod Launcher", 4, 24, 24, { rounds: 2, blast: 27, cooldown: 0.9, speed: 180 }]
      ]
    }
  ];
  function atlasVariants(category) {
    return category.variants ?? category.sizes.split(" ").map((size, row) => {
      const [width, height] = size.split("x").map(Number);
      return [`${category.label} ${row + 1}`, row, width, height];
    });
  }
  var weaponGroups = categories.map((category) => ({
    name: category.name,
    weapons: atlasVariants(category).map(([name, row, width, height, stats]) => {
      const id = name.toLowerCase().replaceAll(" ", "-");
      const sprite = {
        x: category.column * 48 + Number(category.column === 7 && row === 4),
        y: row * 24 + Number(category.column === 0 && row === 5),
        width,
        height,
        vertical: category.column === 0 && (row === 8 || row === 9)
      };
      return { id, name, sprite, ...category.style, ...stats };
    })
  }));
  var arsenal = weaponGroups.flatMap(({ weapons }) => weapons);
  var weaponsById = new Map(arsenal.map((weapon) => [weapon.id, weapon]));
  var defaultLoadout = Object.freeze(["pistol", "machete", "", "", ""]);
  var getWeapon = (id) => weaponsById.get(id);
  var equippedWeapon = (player) => getWeapon(player.loadout[player.slot]);
  function readLoadout(saved) {
    return defaultLoadout.map((id, slot) => saved?.[slot] === "" || getWeapon(saved?.[slot]) ? saved[slot] : id);
  }
  function muzzleOffset(weapon) {
    return Math.max(10, Math.min(25, Math.round(weapon.sprite.width * 0.6)));
  }

  // src/perks.mjs
  var PERK_PRICE = 1200;
  var perks = {
    iron: { name: "Iron Tonic", color: "#bd464b", light: "#ffd2b9", effect: "+50 max health" },
    quick: { name: "Quick Fizz", color: "#378658", light: "#cbf197", effect: "35% shorter reloads" },
    twin: { name: "Twin Shot", color: "#d78630", light: "#ffe2a2", effect: "Faster fire and doubled bullet damage" },
    cherry: { name: "Cherry Circuit", color: "#3378a6", light: "#ffc1df", effect: "Reloads shock nearby zombies" },
    scavenger: { name: "Scavenger Brew", color: "#6b733d", light: "#def18f", effect: "Kills can drop points or ammo" },
    reserve: { name: "Reserve Runner", color: "#9b693f", light: "#ffe0a5", effect: "Larger reserves and holstered reloads" }
  };
  function readPerks(saved) {
    return Array.isArray(saved) ? [...new Set(saved.filter((id) => typeof id === "string" && Object.hasOwn(perks, id)))] : [];
  }

  // src/power-ups.mjs
  var powerUps = {
    maxAmmo: { name: "Max Ammo", color: "#a3e9fa" },
    doublePoints: { name: "Double Points", color: "#ffe192", duration: 30 },
    instaKill: { name: "Insta-Kill", color: "#f4b9ff", duration: 30 },
    nuke: { name: "Nuke", color: "#ffac83" }
  };

  // src/allies.mjs
  var roleList = [
    {
      id: "rifle",
      name: "Rifle Fighter",
      style: "rifle",
      hp: 100,
      speed: 48,
      followDistance: 38,
      fireInterval: 0.62,
      range: 275,
      damage: 1,
      projectileSpeed: 350,
      spread: 0.025,
      pellets: 1
    },
    {
      id: "shotgun",
      name: "Shotgun Fighter",
      style: "shotgun",
      hp: 110,
      speed: 51,
      followDistance: 30,
      fireInterval: 0.92,
      range: 155,
      damage: 1,
      projectileSpeed: 270,
      spread: 0.14,
      pellets: 3
    },
    {
      id: "marksman",
      name: "Long-Range Shooter",
      style: "precision",
      hp: 85,
      speed: 43,
      followDistance: 48,
      fireInterval: 1.05,
      range: 400,
      damage: 2,
      projectileSpeed: 500,
      spread: 5e-3,
      pellets: 1
    }
  ];
  var allyRoles = Object.freeze(roleList.map((role) => Object.freeze(role)));
  var allyRolesById = new Map(allyRoles.map((role) => [role.id, role]));
  function mix32(value) {
    let mixed = value >>> 0;
    mixed ^= mixed >>> 16;
    mixed = Math.imul(mixed, 2146121005);
    mixed ^= mixed >>> 15;
    mixed = Math.imul(mixed, 2221713035);
    mixed ^= mixed >>> 16;
    return mixed >>> 0;
  }
  function allyRoleForStation(seed, stationIndex) {
    const campaignSeed = Number.isFinite(seed) ? Math.trunc(seed) : 0;
    const station = Number.isFinite(stationIndex) ? Math.trunc(stationIndex) : 0;
    const stationSeed = campaignSeed ^ Math.imul(station + 1, 2654435761);
    return allyRoles[mix32(stationSeed) % allyRoles.length];
  }

  // src/shops.mjs
  var BOX_PRICE = 950;
  var ALLY_PRICE = 1500;
  var WALL_Y = 147;
  var mysteryBoxStops = /* @__PURE__ */ new Set([5, 9, 15, 20]);
  var hireStops = /* @__PURE__ */ new Set([5, 10, 15, 20]);
  var perkLineup = [
    ["iron", "quick"],
    ["twin"],
    ["cherry"],
    ["scavenger"],
    ["reserve", "iron"],
    ["quick"],
    ["twin", "cherry"],
    ["scavenger"],
    ["reserve"],
    ["iron"],
    ["quick", "twin"],
    ["cherry"],
    ["scavenger", "reserve"],
    ["iron"],
    ["quick", "cherry"],
    ["twin"],
    ["scavenger"],
    ["reserve", "iron"],
    ["quick"],
    ["cherry", "twin"],
    ["scavenger"],
    ["reserve", "iron"]
  ];
  var wallGroups = [
    [1, 500],
    [2, 500],
    [3, 750],
    [4, 1e3],
    [5, 1e3],
    [6, 1250],
    [7, 1500]
  ].map(([group, price]) => weaponGroups[group].weapons.map((weapon) => ({ weapon, price })));
  function hasUpgrade(index, seed = 0) {
    let stop = 5;
    while (stop < index + 1) stop += 4 + mix32(seed ^ stop) % 3;
    return stop === index + 1;
  }
  function stationShops({ index, width, objective }, inventory = {}) {
    const primary2 = wallGroups[2 + index % 5];
    const secondary = wallGroups[index % 2];
    return {
      upgrade: hasUpgrade(index, inventory.hireSeed) ? { x: 220, y: 252, price: 2500 } : null,
      defenses: objective?.type === "defend" ? [
        {
          name: "Turret",
          x: objective.x - 48,
          y: objective.y,
          price: 1500,
          maxHp: 100,
          hp: null,
          fireCooldown: 0,
          role: { range: 165, projectileSpeed: 340, fireInterval: 0.55, damage: 2, pellets: 1, spread: 0 }
        },
        { name: "Barrier", x: objective.x + 48, y: objective.y, price: 500, maxHp: 150, hp: null }
      ] : [],
      health: { x: 220, y: WALL_Y, heal: 50, price: 250 },
      wall: [
        { ...primary2[Math.floor(index / 5) % primary2.length], x: 88, y: WALL_Y },
        { ...secondary[Math.floor(index / 2) % secondary.length], x: width - 92, y: WALL_Y }
      ],
      box: mysteryBoxStops.has(index + 1) ? { x: 103, y: 222, price: BOX_PRICE, reward: null, readyAt: 0 } : null,
      hire: hireStops.has(index + 1) ? { role: allyRoleForStation(inventory.hireSeed ?? 0, index), price: ALLY_PRICE, x: Math.round(width * 0.68), y: WALL_Y } : null,
      perks: (perkLineup[index] ?? perkLineup[0]).map((perk, slot) => ({
        perk,
        price: PERK_PRICE,
        x: slot ? width / 2 : 146,
        y: WALL_Y
      }))
    };
  }

  // src/game.mjs
  var VIEW = { width: 640, height: 300 };
  var STREET = { top: 147, bottom: VIEW.height - 15 };
  var ZOMBIE_ATTACK_TIME = 0.5;
  var ZOMBIE_DEATH_TIME = 0.75;
  var EXPLODER_RADIUS = 38;
  var NUKE_FLASH_TIME = 0.65;
  var PLAYER_HURT_TIME = 0.75;
  var STALKER_POUNCE_TIME = 0.26;
  var BASE_HEALTH = 100;
  var IRON_HEALTH = 50;
  var SURVIVOR_HEALTH = 80;
  var SPARE_MAGAZINES = 4;
  var BONUS_MAGAZINES = 2;
  var HOLSTER_RELOAD_TIME = 3;
  var GENERATOR_HP = 200;
  var POWER_UP_DROP_LIFETIME = 15;
  function levelBalance(index, seed = 0) {
    let hpMultiplier = 1;
    for (let level = 1; level <= index; level++) {
      hpMultiplier *= 1 + (2 + mix32(seed + level) % 4) / 100;
    }
    const dropChance = 0.08 + Math.random() * 0.08;
    let totalWeight = 0;
    const drops = Object.keys(powerUps).map((kind) => {
      totalWeight += (1 + Math.random()) * (kind === "nuke" ? 0.4 : 1);
      return { kind, threshold: totalWeight };
    });
    return { hpMultiplier, dropChance, drops, totalWeight };
  }
  var enemies = {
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
    screamer: { stop: 16, hp: 2, speed: 25, damage: 9, radius: 8 }
  };
  var spawnOrder = Object.keys(enemies).reverse();
  var crowdLimit = (station) => 5 + Math.floor(station.index / 6);
  var clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  var distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  function createSurvivors(rescue, losses) {
    return (rescue?.survivors ?? []).map((point, id) => ({
      ...point,
      id,
      hp: losses.includes(id) ? 0 : SURVIVOR_HEALTH,
      maxHp: SURVIVOR_HEALTH,
      following: false,
      rescued: false,
      hurt: 0
    }));
  }
  function createGame(station, inventory = {}) {
    const ownedPerks = new Set(readPerks(inventory.perks));
    const maxHealth = BASE_HEALTH + (ownedPerks.has("iron") ? IRON_HEALTH : 0);
    const health = Number.isSafeInteger(inventory.health) && inventory.health > 0 ? Math.min(inventory.health, maxHealth) : maxHealth;
    const survivors = createSurvivors(station.rescue, inventory.rescueLosses?.[station.index] ?? []);
    const role = allyRolesById.get(inventory.ally?.id);
    const ally = role && Number.isFinite(inventory.ally?.hp) && inventory.ally.hp > 0 ? {
      id: role.id,
      role,
      hp: Math.min(role.hp, inventory.ally.hp),
      maxHp: role.hp,
      x: station.index === 0 ? 50 : 30,
      y: 206,
      fireCooldown: 0.3,
      hurt: 0,
      angle: 0,
      moving: false
    } : null;
    return {
      balance: levelBalance(station.index, inventory.hireSeed),
      station,
      phase: "playing",
      camera: 0,
      kills: 0,
      taskDone: false,
      player: {
        x: station.index === 0 ? 76 : 54,
        y: 192,
        health,
        maxHealth,
        angle: 0,
        cooldown: 0,
        hurt: 0,
        slot: 0,
        moving: false,
        loadout: [...inventory.loadout ?? defaultLoadout],
        magazines: /* @__PURE__ */ new Map(),
        actionTime: 0,
        perks: ownedPerks,
        upgrades: new Set(inventory.upgrades),
        healAt: 15
      },
      points: inventory.points ?? 0,
      shops: stationShops(station, inventory),
      shopNotice: null,
      ally,
      lastHireStop: inventory.lastHireStop ?? -1,
      rescueRewards: new Set(inventory.rescueRewards ?? []),
      survivors,
      rescueFailed: survivors.some(({ hp }) => hp === 0),
      powerUpTimers: { doublePoints: 0, instaKill: 0 },
      powerUpNotice: null,
      zombies: [],
      bullets: [],
      throws: [],
      acidPools: [],
      drops: [],
      effects: [],
      spawnTimer: 0.65,
      spawned: 0,
      time: 0,
      parts: /* @__PURE__ */ new Set(),
      generator: { active: false, elapsed: 0, health: GENERATOR_HP, hurt: 0 }
    };
  }
  function objectiveDone(game2) {
    const { objective } = game2.station;
    return objective.type === "quota" ? game2.kills >= objective.count : game2.taskDone;
  }
  function objectiveText(game2) {
    const { objective } = game2.station;
    if (game2.time < game2.shops.box?.readyAt) {
      return "Mystery Box \xB7 " + Math.ceil(game2.shops.box.readyAt - game2.time) + "s";
    }
    if (objectiveDone(game2)) return "Exit open \xB7 Head right";
    if (objective.type === "quota") return `Defeat zombies \xB7 ${game2.kills}/${objective.count}`;
    if (objective.type === "defend" && game2.generator.active) {
      return `Defend generator \xB7 ${Math.ceil(objective.duration - game2.generator.elapsed)}s \xB7 ${game2.generator.health} HP`;
    }
    if (objective.type === "assemble") {
      return game2.parts.size === objective.parts.length ? "Combine parts at the workbench" : `${objective.label} \xB7 ${game2.parts.size}/${objective.parts.length}`;
    }
    return objective.label;
  }
  function interaction(game2) {
    const { objective, exit, rescue } = game2.station;
    const exitOpen = objectiveDone(game2);
    if (!exitOpen && objective.type !== "quota") {
      if (objective.type === "assemble") {
        const part = objective.parts.find((point) => !game2.parts.has(point.name) && distance(game2.player, point) < 21);
        if (part) return { action: "collect", label: "TAKE " + part.name.toUpperCase(), part: part.name, point: part };
      }
      if (distance(game2.player, objective) < 26) {
        if (objective.type === "task") return { action: "task", label: "USE PANEL", point: objective };
        if (objective.type === "defend" && !game2.generator.active) return { action: "defend", label: "START GENERATOR", point: objective };
        if (objective.type === "assemble") return game2.parts.size === objective.parts.length ? { action: "task", label: "COMBINE PARTS", point: objective } : { label: "FIND FUSE AND CABLE", point: objective };
      }
    }
    if (distance(game2.player, exit) < 29) {
      if (game2.survivors.some(({ following }) => following)) return { action: "extract", label: "EXTRACT SURVIVORS", point: exit };
      if (exitOpen && game2.time < game2.shops.box?.readyAt) return { label: "WAIT FOR MYSTERY BOX", point: exit };
      return exitOpen ? { action: "exit", label: "TAKE EXIT", point: exit } : { label: "COMPLETE OBJECTIVE", point: exit };
    }
    if (rescue && game2.rescueFailed && distance(game2.player, rescue) < 26) {
      return { label: "RESCUE FAILED", point: rescue };
    }
    if (!game2.rescueFailed) {
      const survivor = game2.survivors.find((person) => person.hp > 0 && !person.following && !person.rescued && distance(game2.player, person) < 22);
      if (survivor) return { action: "rescue", label: "RESCUE SURVIVOR \xB7 OPTIONAL", survivor };
    }
    const health = game2.shops.health;
    if (distance(game2.player, health) < 22) {
      return game2.player.health >= BASE_HEALTH ? { label: "HEALTH STATION \xB7 100 HP CAP", shop: health } : { action: "buy", label: `HEALTH STATION \xB7 +${Math.min(health.heal, BASE_HEALTH - game2.player.health)} HP \xB7 ${health.price} PT`, shop: health };
    }
    const { upgrade, defenses } = game2.shops;
    if (upgrade && distance(game2.player, upgrade) < 23) {
      const weapon = equippedWeapon(game2.player);
      if (!weapon || weapon.throwable) return { label: "SELECT A GUN OR MELEE WEAPON", shop: upgrade };
      if (game2.player.upgrades.has(weapon.id)) return { label: "ALREADY UPGRADED", shop: upgrade };
      return { action: "buy", label: "DOUBLE DAMAGE \xB7 2,500 PT", detail: weapon.name, shop: upgrade };
    }
    const defense2 = defenses.find((item) => distance(game2.player, item) < 21);
    if (defense2 && !game2.taskDone) {
      if (defense2.hp !== null) return { shop: defense2, label: defense2.hp ? defense2.name + " \xB7 " + defense2.hp + " HP" : "DESTROYED" };
      return { action: "buy", label: "BUILD " + defense2.name.toUpperCase() + " \xB7 " + defense2.price + " PT", shop: defense2 };
    }
    const wall = game2.shops.wall.find((offer) => distance(game2.player, offer) < 24);
    if (wall) return { action: "buy", label: `BUY ${wall.weapon.name.toUpperCase()} \xB7 ${wall.price} PT`, shop: wall };
    const { box } = game2.shops;
    if (box && distance(game2.player, box) < 24) {
      if (game2.time < box.readyAt) return { label: "ROLLING \xB7 " + Math.ceil(box.readyAt - game2.time) + "s", shop: box };
      if (box.reward) {
        const detail = game2.player.loadout.includes("") ? "Use first empty slot" : "Replace slot " + (game2.player.slot + 1) + " \xB7 " + equippedWeapon(game2.player).name;
        return { action: "pickup", label: "TAKE " + box.reward.name.toUpperCase(), detail, shop: box };
      }
      return { action: "buy", label: `MYSTERY BOX \xB7 ${box.price} PT`, shop: box };
    }
    const machine = game2.shops.perks.find((offer) => distance(game2.player, offer) < 20);
    if (machine) {
      const { name, effect } = perks[machine.perk];
      return game2.player.perks.has(machine.perk) ? { label: `${name.toUpperCase()} \xB7 OWNED`, shop: machine } : { action: "buy", label: `BUY ${name.toUpperCase()} \xB7 ${machine.price.toLocaleString()} PT`, detail: effect, shop: machine };
    }
    const hire = game2.shops.hire;
    if (hire && distance(game2.player, hire) < 24) {
      if (game2.ally) return { label: "ALLY ALREADY WITH YOU", shop: hire };
      if (game2.station.index <= game2.lastHireStop) return { label: "REPLACEMENT AT NEXT HIRE STOP", shop: hire };
      return { action: "hire", label: `HIRE ${hire.role.name.toUpperCase()} \xB7 ${hire.price.toLocaleString()} PT`, shop: hire };
    }
    return null;
  }
  function buy(game2, shop) {
    const { player } = game2;
    const notify = (message) => {
      game2.shopNotice = { message, expires: game2.time + 3 };
    };
    if (game2.points < shop.price) {
      notify(`Need ${shop.price - game2.points} more points`);
      return;
    }
    if (shop === game2.shops.upgrade) {
      const weapon = equippedWeapon(player);
      player.upgrades.add(weapon.id);
      game2.points -= shop.price;
      notify(weapon.name + " \xB7 Double damage");
      return;
    }
    if (game2.shops.defenses.includes(shop)) {
      shop.hp = shop.maxHp;
      game2.points -= shop.price;
      notify(shop.name + " built");
      return;
    }
    if (shop === game2.shops.box) {
      game2.points -= shop.price;
      shop.readyAt = game2.time + 10 + Math.random() * 5;
      notify("Return to the box in " + Math.ceil(shop.readyAt - game2.time) + "s");
      return;
    }
    if (shop.heal) {
      const restored = Math.min(shop.heal, BASE_HEALTH - player.health);
      player.health += restored;
      game2.points -= shop.price;
      notify(`Restored ${restored} HP`);
      return;
    }
    if (shop.role) {
      if (game2.ally || game2.station.index <= game2.lastHireStop) {
        notify(game2.ally ? "Ally already with you" : "Hire at the next station offer");
        return;
      }
      game2.points -= shop.price;
      game2.lastHireStop = game2.station.index;
      game2.ally = {
        id: shop.role.id,
        role: shop.role,
        hp: shop.role.hp,
        maxHp: shop.role.hp,
        x: game2.player.x - 24,
        y: game2.player.y + 10,
        fireCooldown: 0.3,
        hurt: 0,
        angle: 0,
        moving: false
      };
      notify(`${shop.role.name} joined you`);
      return;
    }
    if (shop.perk) {
      player.perks.add(shop.perk);
      game2.points -= shop.price;
      if (shop.perk === "iron") {
        player.maxHealth += IRON_HEALTH;
        player.health += IRON_HEALTH;
      }
      if (shop.perk === "reserve") {
        for (const ammo of player.magazines.values()) {
          const bonus = ammo.capacity * BONUS_MAGAZINES;
          ammo.reserveCapacity += bonus;
          ammo.reserve += bonus;
        }
      }
      const { name, effect } = perks[shop.perk];
      notify(`${name} \xB7 ${effect}`);
      return;
    }
    if (shop.weapon && game2.shops.box?.reward === shop.weapon) {
      notify("Collect this weapon at the Mystery Box");
      return;
    }
    if (shop.weapon && player.loadout.includes(shop.weapon.id)) {
      notify(`${shop.weapon.name} already equipped`);
      return;
    }
    game2.points -= shop.price;
    equip(game2, shop.weapon);
  }
  function equip(game2, weapon) {
    const { player } = game2;
    const emptySlot = player.loadout.indexOf("");
    const slot = emptySlot >= 0 ? emptySlot : player.slot;
    player.upgrades.delete(player.loadout[slot]);
    player.magazines.delete(player.loadout[slot]);
    player.loadout[slot] = weapon.id;
    player.slot = slot;
    game2.shopNotice = { message: weapon.name + " equipped in slot " + (slot + 1), expires: game2.time + 3 };
  }
  function interact(game2) {
    if (game2.phase !== "playing") return;
    const target = interaction(game2);
    if (target?.action === "rescue") target.survivor.following = true;
    if (target?.action === "extract") {
      for (const survivor of game2.survivors) if (survivor.following) {
        survivor.following = false;
        survivor.rescued = true;
      }
      if (game2.survivors.every(({ rescued }) => rescued) && !game2.rescueRewards.has(game2.station.index)) {
        awardPoints(game2, 500);
        game2.rescueRewards.add(game2.station.index);
        game2.shopNotice = { message: "Survivors safe \xB7 Rescue bonus earned", expires: game2.time + 3 };
      }
    }
    if (target?.action === "collect") game2.parts.add(target.part);
    if (target?.action === "task") game2.taskDone = true;
    if (target?.action === "defend") {
      game2.generator.active = true;
      game2.spawnTimer = 0;
    }
    if (target?.action === "exit") game2.phase = "cleared";
    if (target?.action === "pickup") {
      equip(game2, target.shop.reward);
      target.shop.reward = null;
      target.shop.readyAt = 0;
    }
    if (target?.action === "buy") buy(game2, target.shop);
    if (target?.action === "hire") buy(game2, target.shop);
  }
  function move(game2, entity, dx, dy, margin) {
    const blocked = (x2, y2) => game2.station.obstacles.some((o) => x2 > o.x - margin && x2 < o.x + o.w + margin && y2 > o.y - margin && y2 < o.y + o.h + margin);
    const x = clamp(entity.x + dx, 12, game2.station.width - 12);
    const y = clamp(entity.y + dy, STREET.top, STREET.bottom);
    if (!blocked(x, entity.y)) entity.x = x;
    if (!blocked(entity.x, y)) entity.y = y;
  }
  function spawnZombie(game2, kind, x, y, variant, angle) {
    game2.zombies.push({
      kind,
      ...enemies[kind],
      hp: enemies[kind].hp * game2.balance.hpMultiplier,
      x: clamp(x, 15, game2.station.width - 15),
      y,
      hurt: 0,
      throwCooldown: 0,
      attackTime: 0,
      variant,
      angle,
      moving: false
    });
  }
  function spawn(game2, defending) {
    const { station, player, spawned } = game2;
    const lineup = spawnOrder.filter((kind2) => enemies[kind2].stop <= station.index + 1);
    const kind = lineup[spawned % lineup.length];
    const right = defending ? spawned % 2 === 0 : player.x < station.width / 2;
    const center = defending ? station.objective.x : player.x;
    const offset = defending ? 110 : 245;
    spawnZombie(
      game2,
      kind,
      center + (right ? offset : -offset),
      [182, 222, 153, STREET.bottom - 19][spawned % 4],
      Math.floor(spawned / lineup.length) % 2,
      right ? Math.PI : 0
    );
    game2.spawned++;
  }
  function wakeSleeper(zombie) {
    zombie.dormant = false;
    delete zombie.height;
  }
  function awardPoints(game2, points) {
    game2.points += points * (game2.time < game2.powerUpTimers.doublePoints ? 2 : 1);
  }
  function defeatZombie(game2, zombie, points) {
    zombie.hp = 0;
    game2.kills++;
    awardPoints(game2, points);
    game2.effects.push({ kind: "death", zombie, time: ZOMBIE_DEATH_TIME });
  }
  function hit(game2, zombie, damage, points) {
    const wasDormant = zombie.dormant;
    if (game2.time < game2.powerUpTimers.instaKill) damage = zombie.hp + (zombie.armor ?? 0);
    const absorbed = Math.min(damage, zombie.armor ?? 0);
    if (absorbed) zombie.armor -= absorbed;
    zombie.hp -= damage - absorbed;
    zombie.hurt = 0.14;
    game2.effects.push({ kind: "impact", x: zombie.x, y: zombie.y - (zombie.height ?? 12), time: 0.18 });
    if (zombie.hp <= 0) {
      defeatZombie(game2, zombie, points);
      const roll = Math.random();
      const { x, y } = zombie;
      if (roll >= 1 - game2.balance.dropChance) {
        const pick = Math.random() * game2.balance.totalWeight;
        const { kind } = game2.balance.drops.find(({ threshold }) => pick < threshold);
        game2.drops.push({ x, y, kind, expires: game2.time + POWER_UP_DROP_LIFETIME });
      } else if (roll < 0.35 && game2.player.perks.has("scavenger")) {
        game2.drops.push({ x, y, kind: roll < 0.175 ? "points" : "ammo", expires: game2.time + 14 });
      }
      if (zombie.kind === "exploder") detonateZombie(game2, zombie);
    } else if (wasDormant) {
      wakeSleeper(zombie);
    }
  }
  function weaponAmmo(player, weapon = equippedWeapon(player)) {
    if (!weapon?.rounds) return null;
    const { magazines } = player;
    if (!magazines.has(weapon.id)) {
      const spares = SPARE_MAGAZINES + (player.perks.has("reserve") ? BONUS_MAGAZINES : 0);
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
      } else if (id !== selected && ammo.rounds < ammo.capacity && ammo.reserve && player.perks.has("reserve")) {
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
  function activatePowerUp(game2, kind) {
    const { player } = game2;
    const { duration } = powerUps[kind];
    if (duration) {
      game2.powerUpTimers[kind] = game2.time + duration;
      return;
    }
    if (kind === "maxAmmo") {
      for (const id of player.loadout) {
        const weapon = getWeapon(id);
        if (!weapon?.rounds) continue;
        const ammo = weaponAmmo(player, weapon);
        ammo.rounds = ammo.capacity;
        ammo.reserve = ammo.reserveCapacity;
        ammo.reload = 0;
        ammo.holstered = 0;
      }
    } else if (kind === "nuke") {
      for (const zombie of game2.zombies) {
        if (zombie.hp > 0) defeatZombie(game2, zombie, 100);
      }
      game2.spawnTimer = Math.max(game2.spawnTimer, 3);
      game2.effects.push({ kind: "nuke", x: player.x, y: player.y, time: NUKE_FLASH_TIME });
    }
    game2.powerUpNotice = { kind, expires: game2.time + 3 };
  }
  function collectDrops(game2) {
    const { player } = game2;
    game2.drops = game2.drops.filter((drop) => {
      if (game2.time >= drop.expires) return false;
      const isPowerUp = Object.hasOwn(powerUps, drop.kind);
      if (distance(player, drop) > (isPowerUp ? 19 : 13)) return true;
      if (isPowerUp) {
        activatePowerUp(game2, drop.kind);
        return false;
      }
      if (drop.kind === "points") {
        awardPoints(game2, 50);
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
  function attack(game2, aim2) {
    const { player } = game2;
    const weapon = equippedWeapon(player);
    if (player.cooldown > 0 || !weapon) return;
    const ammo = weaponAmmo(player, weapon);
    if (ammo && (!ammo.rounds || ammo.reload > 0)) return;
    const origin = { x: player.x, y: player.y - 12 };
    const angle = Math.atan2(aim2.y - origin.y, aim2.x - origin.x);
    const vx = Math.cos(angle);
    const vy = Math.sin(angle);
    player.angle = angle;
    const twinShot = Boolean(ammo && !weapon.throwable && !weapon.blast && player.perks.has("twin"));
    player.cooldown = weapon.cooldown * (twinShot ? 0.75 : 1);
    player.actionTime = 0.18;
    const damage = weapon.damage * (player.upgrades.has(weapon.id) ? 2 : 1) * (twinShot ? 2 : 1);
    if (weapon.reach) {
      for (const zombie of game2.zombies) {
        if (zombie.hp <= 0) continue;
        const dx = zombie.x - origin.x;
        const dy = zombie.y - (zombie.height ?? 12) - origin.y;
        const along = dx * vx + dy * vy;
        const across = Math.abs(dx * vy - dy * vx);
        if (along > -4 && Math.hypot(dx, dy) < weapon.reach + zombie.radius && across < 24) {
          hit(game2, zombie, damage, 150);
        }
      }
      game2.effects.push({ kind: "swing", ...origin, angle, time: 0.16 });
      return;
    }
    ammo.rounds--;
    const offset = weapon.throwable ? 8 : muzzleOffset(weapon);
    const muzzle = { x: origin.x + vx * offset, y: origin.y + vy * offset };
    const remaining = weapon.throwable ? clamp(Math.hypot(aim2.x - origin.x, aim2.y - origin.y) - offset, 0, weapon.range) : weapon.range;
    const pellets = weapon.pellets ?? 1;
    for (let i = 0; i < pellets; i++) {
      const direction = angle + (i - (pellets - 1) / 2) * 0.11;
      game2.bullets.push({ ...muzzle, vx: Math.cos(direction), vy: Math.sin(direction), remaining, weapon, damage });
    }
    if (!weapon.throwable) {
      game2.effects.push({ kind: "muzzle", weaponId: weapon.id, time: 0.065 });
      for (const zombie of game2.zombies) {
        if (zombie.hp > 0 && zombie.dormant && distance(zombie, player) <= 145) wakeSleeper(zombie);
      }
    }
  }
  function explode(game2, bullet, travel) {
    const x = bullet.x + bullet.vx * travel;
    const y = bullet.y + bullet.vy * travel;
    const { blast } = bullet.weapon;
    for (const zombie of game2.zombies) {
      if (zombie.hp > 0 && Math.hypot(zombie.x - x, zombie.y - (zombie.height ?? 12) - y) <= blast + zombie.radius) {
        hit(game2, zombie, bullet.damage, 100);
      }
    }
    game2.effects.push({ kind: "blast", x, y, radius: blast, time: 0.24 });
  }
  function advanceBullets(game2, dt) {
    game2.bullets = game2.bullets.filter((bullet) => {
      const { weapon } = bullet;
      const step = Math.min(bullet.remaining, weapon.speed * dt);
      if (dt <= 0) return true;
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
      if (target || weapon.blast && step === bullet.remaining) {
        if (weapon.blast) explode(game2, bullet, closest);
        else hit(game2, target, bullet.damage, 100);
        return false;
      }
      bullet.x += step * bullet.vx;
      bullet.y += step * bullet.vy;
      bullet.remaining -= step;
      return bullet.remaining > 0 && bullet.x > 0 && bullet.x < game2.station.width && bullet.y > 0 && bullet.y < VIEW.height;
    });
  }
  function reloadWeapon(game2) {
    const { player } = game2;
    const weapon = equippedWeapon(player);
    const ammo = weaponAmmo(player, weapon);
    if (game2.phase !== "playing" || !ammo?.reserve || ammo.rounds === ammo.capacity || ammo.reload) return;
    ammo.reload = weapon.reloadTime * (player.perks.has("quick") ? 0.65 : 1);
    if (!player.perks.has("cherry")) return;
    const missing = 1 - ammo.rounds / ammo.capacity;
    const radius = 26 + 18 * missing;
    game2.effects.push({ kind: "shock", x: player.x, y: player.y, radius, time: 0.35 });
    for (const zombie of game2.zombies) {
      if (zombie.hp <= 0 || distance(player, zombie) > radius) continue;
      zombie.stun = 0.5 + 0.65 * missing;
      hit(game2, zombie, missing >= 0.8 ? 2 : 1, 100);
      if (game2.phase !== "playing") return;
    }
  }
  function damageTarget(game2, attacksGenerator, damage, target = null) {
    const [turret, barrier] = game2.shops.defenses;
    const generatorTarget = barrier?.hp > 0 ? barrier : game2.generator;
    const victim = attacksGenerator ? generatorTarget : target ?? game2.player;
    if (victim.hurt > 0) return;
    if (victim === turret || victim === barrier) {
      victim.hp = Math.max(0, victim.hp - damage);
      victim.hurt = 0.5;
      return;
    }
    if (victim === game2.player) game2.player.healAt = game2.time + 15;
    const isAlly = victim === game2.ally;
    const isSurvivor = game2.survivors.includes(victim);
    const healthKey = isAlly || isSurvivor ? "hp" : "health";
    victim[healthKey] = Math.max(0, victim[healthKey] - damage);
    if (isAlly) {
      victim.hurt = PLAYER_HURT_TIME;
      if (victim.hp === 0) {
        game2.ally = null;
        game2.shopNotice = { message: "Your ally was lost \xB7 Hire a replacement at a later stop", expires: game2.time + 4 };
      }
      return;
    }
    if (isSurvivor) {
      victim.hurt = PLAYER_HURT_TIME;
      if (victim.hp === 0) {
        victim.hp = 0;
        game2.rescueFailed = true;
        for (const survivor of game2.survivors) survivor.following = false;
        game2.shopNotice = { message: "A survivor was lost \xB7 Rescue bonus forfeited", expires: game2.time + 4 };
      }
      return;
    }
    victim.hurt = attacksGenerator ? 0.85 : PLAYER_HURT_TIME;
    if (victim.health === 0) {
      game2.phase = "defeated";
      game2.failure = attacksGenerator ? "generator" : "player";
      if (!attacksGenerator) {
        game2.player.perks.clear();
        game2.player.maxHealth = BASE_HEALTH;
      }
    }
  }
  function damageHazard(game2, hazard, radius, damage) {
    if (game2.phase !== "playing") return;
    if (distance(game2.player, hazard) <= radius) damageTarget(game2, false, damage);
    const [turret] = game2.shops.defenses;
    const exposed = [game2.ally, turret?.hp > 0 ? turret : null, ...game2.survivors.filter(({ hp, rescued }) => hp > 0 && !rescued)].filter(Boolean);
    for (const target of exposed) if (game2.phase === "playing" && distance(target, hazard) <= radius) {
      damageTarget(game2, false, damage, target);
    }
    if (game2.phase === "playing" && game2.generator.active && !game2.taskDone && distance(game2.station.objective, hazard) <= radius) damageTarget(game2, true, damage);
  }
  function detonateZombie(game2, zombie) {
    const { x, y, damage } = zombie;
    game2.effects.push({ kind: "zombie-blast", x, y, radius: EXPLODER_RADIUS, time: 0.32 });
    damageHazard(game2, zombie, EXPLODER_RADIUS, damage);
  }
  function advanceAcid(game2, dt) {
    game2.acidPools = game2.acidPools.filter((pool) => {
      if (pool.time <= 0) return false;
      damageHazard(game2, pool, pool.radius, pool.damage);
      pool.time -= dt;
      return pool.time > 0;
    });
  }
  function advanceThrows(game2, dt) {
    game2.throws = game2.throws.filter((toss) => {
      toss.time = Math.max(0, toss.time - dt);
      if (toss.time > 0) return true;
      if (toss.acid) {
        game2.acidPools.push({ x: toss.x, y: toss.y, radius: 19, damage: toss.damage, time: 2.25 });
      } else if (game2.phase === "playing" && distance(toss, toss.generator ? game2.station.objective : toss.targetEntity) < 15) {
        damageTarget(game2, toss.generator, toss.damage, toss.targetEntity);
      }
      if (!toss.acid) game2.effects.push({ kind: "impact", x: toss.x, y: toss.y, time: 0.18 });
      return false;
    });
  }
  function attackAtRange(game2, zombie, target, attacksGenerator, range, dt) {
    const acid = zombie.kind === "spitter";
    const duration = acid ? 0.85 : 0.8;
    zombie.throwCooldown = Math.max(0, (zombie.throwCooldown ?? 0) - dt);
    if (range < 35 || range > (acid ? 142 : 124)) return false;
    if (zombie.throwCooldown === 0) {
      game2.throws.push({
        fromX: zombie.x,
        fromY: zombie.y - 17,
        x: target.x,
        y: target.y,
        generator: attacksGenerator,
        targetEntity: target,
        damage: zombie.damage,
        time: duration,
        duration,
        acid
      });
      zombie.throwCooldown = acid ? 3.1 : 2.4;
      zombie.attackTime = ZOMBIE_ATTACK_TIME;
    }
    return true;
  }
  function chargeExplosion(game2, zombie, range, dt) {
    if (!zombie.fuse && range > 28) return false;
    if (!zombie.fuse) zombie.fuse = 0.65;
    else {
      zombie.fuse = Math.max(0, zombie.fuse - dt);
      if (!zombie.fuse) {
        zombie.hp = 0;
        detonateZombie(game2, zombie);
      }
    }
    return true;
  }
  function summonReinforcements(game2, zombie, target, range, dt) {
    if (zombie.screamed || !zombie.screamTime && range > 92) return false;
    if (!zombie.screamTime) {
      zombie.screamTime = 0.7;
      return true;
    }
    zombie.screamTime = Math.max(0, zombie.screamTime - dt);
    if (zombie.screamTime) return true;
    zombie.screamed = true;
    zombie.attackTime = ZOMBIE_ATTACK_TIME;
    game2.effects.push({ kind: "scream", x: zombie.x, y: zombie.y - 24, time: 0.4 });
    if (objectiveDone(game2)) return true;
    const alive = game2.zombies.filter(({ hp }) => hp > 0).length;
    const count = Math.min(2, crowdLimit(game2.station) + 2 - alive);
    const side = zombie.x < target.x ? -1 : 1;
    for (let i = 0; i < count; i++) {
      spawnZombie(
        game2,
        "walker",
        zombie.x + side * (70 + i * 21),
        clamp(zombie.y - 13 + i * 26, STREET.top, STREET.bottom),
        i,
        side > 0 ? Math.PI : 0
      );
    }
    return true;
  }
  function pounce(game2, zombie, target, attacksGenerator, range, dt) {
    const dog = zombie.kind === "dog";
    if (!zombie.pounce) {
      zombie.pounceCooldown = Math.max(0, (zombie.pounceCooldown ?? 0) - dt);
      if (zombie.pounceCooldown || range < (dog ? 18 : 25) || range > (dog ? 56 : 75)) return false;
      const duration = dog ? 0.22 : STALKER_POUNCE_TIME;
      zombie.pounce = {
        x: target.x,
        y: target.y,
        targetEntity: target,
        generator: attacksGenerator,
        windup: dog ? 0.22 : 0.42,
        flight: duration,
        duration
      };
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
      const victim = leap.generator ? game2.station.objective : leap.targetEntity;
      if ((!leap.generator || !game2.taskDone) && distance(zombie, victim) <= zombie.radius + 6) {
        damageTarget(game2, leap.generator, zombie.damage, victim);
      }
      zombie.pounce = null;
      zombie.pounceCooldown = dog ? 1.25 : 2;
    }
    return true;
  }
  function specialAttack(game2, zombie, target, attacksGenerator, range, dt) {
    switch (zombie.kind) {
      case "thrower":
      case "spitter":
        return attackAtRange(game2, zombie, target, attacksGenerator, range, dt);
      case "exploder":
        return chargeExplosion(game2, zombie, range, dt);
      case "screamer":
        return summonReinforcements(game2, zombie, target, range, dt);
      case "dog":
      case "stalker":
        return pounce(game2, zombie, target, attacksGenerator, range, dt);
      default:
        return false;
    }
  }
  function updateFollowers(game2, dt) {
    const { player } = game2;
    const [turret] = game2.shops.defenses;
    const fighters = game2.ally ? [game2.ally] : [];
    if (turret?.hp > 0 && game2.generator.active && !game2.taskDone) fighters.push(turret);
    for (const ally of fighters) {
      if (ally !== turret) ally.hurt = Math.max(0, ally.hurt - dt);
      ally.fireCooldown = Math.max(0, ally.fireCooldown - dt);
      const target = game2.zombies.filter(({ hp }) => hp > 0).map((zombie) => ({ zombie, range: distance(ally, zombie) })).filter(({ range }) => range <= ally.role.range).sort((a, b) => a.range - b.range)[0]?.zombie;
      if (target) {
        const angle = Math.atan2(target.y - ally.y, target.x - ally.x);
        ally.angle = angle;
        ally.moving = false;
        if (!ally.fireCooldown) {
          for (let pellet = 0; pellet < ally.role.pellets; pellet++) {
            const direction = angle + (pellet - (ally.role.pellets - 1) / 2) * ally.role.spread;
            game2.bullets.push({
              x: ally.x + Math.cos(direction) * 9,
              y: ally.y - 12 + Math.sin(direction) * 9,
              vx: Math.cos(direction),
              vy: Math.sin(direction),
              remaining: ally.role.range,
              weapon: { speed: ally.role.projectileSpeed, range: ally.role.range },
              damage: ally.role.damage
            });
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
        if (ally.moving && range > 0) move(game2, ally, dx / range * ally.role.speed * dt, dy / range * ally.role.speed * dt, 4);
      }
    }
    for (const survivor of game2.survivors) {
      survivor.hurt = Math.max(0, survivor.hurt - dt);
      if (!survivor.following || survivor.hp <= 0) continue;
      const side = survivor.id === 0 ? 1 : -1;
      const targetX = player.x - Math.cos(player.angle) * (25 + survivor.id * 12) + Math.sin(player.angle) * 12 * side;
      const targetY = player.y - Math.sin(player.angle) * (25 + survivor.id * 12) - Math.cos(player.angle) * 12 * side;
      const dx = targetX - survivor.x;
      const dy = targetY - survivor.y;
      const range = Math.hypot(dx, dy);
      if (range > 12 && range > 0) move(game2, survivor, dx / range * 68 * dt, dy / range * 54 * dt, 4);
    }
  }
  function updateZombies(game2, dt, defending) {
    const [turret] = game2.shops.defenses;
    const { player, station } = game2;
    for (const zombie of game2.zombies) {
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
      const target = guardTarget ? turret : attacksGenerator ? station.objective : [player, game2.ally, ...game2.survivors.filter(({ hp, rescued }) => hp > 0 && !rescued)].filter(Boolean).sort((a, b) => distance(zombie, a) - distance(zombie, b))[0];
      const dx = target.x - zombie.x;
      const dy = target.y - zombie.y;
      const range = Math.hypot(dx, dy);
      if (range > 0) zombie.angle = Math.atan2(dy, dx);
      zombie.moving = false;
      if (specialAttack(game2, zombie, target, attacksGenerator, range, dt)) {
        if (game2.phase !== "playing") return;
        continue;
      }
      if (range > zombie.radius + 5) {
        zombie.moving = true;
        zombie.x += dx / range * zombie.speed * dt;
        zombie.y += dy / range * zombie.speed * dt;
        continue;
      }
      if (!zombie.attackTime) zombie.attackTime = ZOMBIE_ATTACK_TIME;
      damageTarget(game2, attacksGenerator, zombie.damage, target);
      if (game2.phase !== "playing") return;
    }
  }
  function update(game2, dt, input) {
    if (game2.phase !== "playing") return;
    const { player, station, generator } = game2;
    game2.time += dt;
    const { box } = game2.shops;
    if (box?.readyAt && game2.time >= box.readyAt && !box.reward) {
      const available = arsenal.filter((weapon) => !player.loadout.includes(weapon.id));
      box.reward = available[Math.floor(Math.random() * available.length)];
      game2.shopNotice = { message: "Mystery Box ready \xB7 Return to collect your weapon", expires: game2.time + 4 };
    }
    if (game2.time > player.healAt && player.health < player.maxHealth) {
      const amount = Math.floor((game2.time - player.healAt) * 10 + 1e-9);
      player.health = Math.min(player.maxHealth, player.health + amount);
      player.healAt += amount / 10;
    }
    for (const defense2 of game2.shops.defenses) {
      if (defense2.hurt) defense2.hurt = Math.max(0, defense2.hurt - dt);
    }
    game2.spawnTimer -= dt;
    player.cooldown = Math.max(0, player.cooldown - dt);
    player.actionTime = Math.max(0, player.actionTime - dt);
    updateMagazines(player, dt);
    player.hurt = Math.max(0, player.hurt - dt);
    generator.hurt = Math.max(0, generator.hurt - dt);
    game2.effects = game2.effects.filter((effect) => (effect.time -= dt) > 0);
    const magnitude = Math.hypot(input.x, input.y) || 1;
    player.moving = Boolean(input.x || input.y);
    if (player.moving && !player.actionTime) player.angle = Math.atan2(input.y, input.x);
    move(game2, player, input.x * 105 * dt / magnitude, input.y * 83 * dt / magnitude, 4);
    collectDrops(game2);
    updateFollowers(game2, dt);
    game2.camera = clamp(player.x - VIEW.width * 0.4, 0, station.width - VIEW.width);
    advanceBullets(game2, dt);
    if (game2.phase !== "playing") return;
    if (input.attack && input.aim) attack(game2, { x: input.aim.x + game2.camera, y: input.aim.y });
    game2.zombies = game2.zombies.filter((zombie) => zombie.hp > 0);
    if (game2.phase !== "playing") return;
    const defending = station.objective.type === "defend" && generator.active && !game2.taskDone;
    const waitingForDefense = station.objective.type === "defend" && !generator.active;
    if (!waitingForDefense && !objectiveDone(game2) && game2.spawnTimer <= 0 && game2.zombies.length < crowdLimit(station)) {
      spawn(game2, defending);
      game2.spawnTimer = defending ? 1.2 : Math.max(0.48, 1.1 - station.index * 0.03);
    }
    advanceAcid(game2, dt);
    advanceThrows(game2, dt);
    if (game2.phase !== "playing") return;
    updateZombies(game2, dt, defending);
    game2.zombies = game2.zombies.filter((zombie) => zombie.hp > 0);
    if (defending && game2.phase === "playing") {
      generator.elapsed += dt;
      if (generator.elapsed >= station.objective.duration) game2.taskDone = true;
    }
  }

  // src/storage.mjs
  var storageKey = "battle-on-broad.v1";
  var readAlly = (value) => {
    const role = allyRolesById.get(value?.id);
    if (!role || !Number.isFinite(value?.hp) || value.hp <= 0) return null;
    return { id: role.id, hp: Math.max(1, Math.min(role.hp, Math.floor(value.hp))) };
  };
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
      const points = Number.isSafeInteger(save2?.inventory?.points) ? Math.max(0, save2.inventory.points) : 0;
      const inventory = { points, loadout: readLoadout(save2?.inventory?.loadout), perks: readPerks(save2?.inventory?.perks) };
      if (Array.isArray(save2?.inventory?.upgrades)) {
        inventory.upgrades = inventory.loadout.filter((id) => id && save2.inventory.upgrades.includes(id));
      }
      if (Number.isSafeInteger(save2?.inventory?.health) && save2.inventory.health > 0) inventory.health = save2.inventory.health;
      if (Number.isSafeInteger(save2?.inventory?.hireSeed)) inventory.hireSeed = save2.inventory.hireSeed >>> 0;
      if (Number.isInteger(save2?.inventory?.lastHireStop)) inventory.lastHireStop = Math.max(-1, Math.min(stationCount - 1, save2.inventory.lastHireStop));
      if (Object.hasOwn(save2?.inventory ?? {}, "ally")) inventory.ally = readAlly(save2.inventory.ally);
      if (Array.isArray(save2?.inventory?.rescueRewards)) {
        inventory.rescueRewards = [...new Set(save2.inventory.rescueRewards.filter((index) => Number.isInteger(index) && index >= 0 && index < stationCount))];
      }
      const losses = save2?.inventory?.rescueLosses;
      if (losses && typeof losses === "object" && !Array.isArray(losses)) {
        inventory.rescueLosses = {};
        for (const [key, ids] of Object.entries(losses)) {
          const index = Number(key);
          if (String(index) !== key || !Number.isInteger(index) || index < 0 || index >= stationCount || !Array.isArray(ids)) continue;
          const validIds = [...new Set(ids.filter((id) => id === 0 || id === 1))];
          if (validIds.length) inventory.rescueLosses[index] = validIds;
        }
      }
      return { unlocked, finished: unlocked === stationCount - 1 && save2?.finished === true, bindings, inventory };
    } catch {
      return { unlocked: 0, finished: false, bindings: { ...defaults }, inventory: { points: 0, loadout: readLoadout(), perks: [] } };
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

  // src/dog-art.mjs
  var outline = "#231f28";
  var fur = "#555849";
  var highlight = "#83846b";
  var wound = "#a24e4f";
  function dogPixel(ctx2, color, x, y, width, height) {
    ctx2.fillStyle = color;
    ctx2.fillRect(x, y, width, height);
  }
  function drawProfile(ctx2, stride, crouching, biting, hurt) {
    const low = crouching ? 2 : 0;
    dogPixel(ctx2, "#3e393d", -8 - stride, -6, 3, 6);
    dogPixel(ctx2, "#3e393d", 4 + stride, -6, 3, 6);
    dogPixel(ctx2, outline, -11, -9 + low, 5, 3);
    dogPixel(ctx2, outline, -14, -12 + low, 3, 4);
    dogPixel(ctx2, fur, -13, -11 + low, 3, 2);
    dogPixel(ctx2, outline, -9, -13 + low, 18, 9);
    dogPixel(ctx2, hurt ? "#c3a592" : fur, -8, -12 + low, 16, 7);
    dogPixel(ctx2, highlight, -7, -12 + low, 13, 2);
    dogPixel(ctx2, wound, -5, -9 + low, 5, 3);
    dogPixel(ctx2, "#dbad88", -4, -9 + low, 1, 2);
    dogPixel(ctx2, "#dbad88", -2, -9 + low, 1, 2);
    dogPixel(ctx2, outline, -7 + stride, -6 + low, 4, 7 - low);
    dogPixel(ctx2, outline, 6 - stride, -7 + low, 4, 8 - low);
    dogPixel(ctx2, highlight, -6 + stride, -5 + low, 2, 4 - low);
    dogPixel(ctx2, fur, 7 - stride, -6 + low, 2, 5 - low);
    dogPixel(ctx2, outline, 5, -15 + low, 9, 8);
    dogPixel(ctx2, outline, 6, -18 + low, 3, 5);
    dogPixel(ctx2, "#766759", 7, -17 + low, 1, 4);
    dogPixel(ctx2, fur, 6, -14 + low, 7, 5);
    dogPixel(ctx2, "#f8c66c", 11, -13 + low, 1, 1);
    dogPixel(ctx2, biting ? wound : outline, 12, -12 + low, 5, biting ? 5 : 3);
    dogPixel(ctx2, "#ead8ac", 13, -10 + low, biting ? 3 : 1, 1);
    if (biting) dogPixel(ctx2, "#ead8ac", 14, -8 + low, 2, 1);
  }
  function drawEndOn(ctx2, stride, fromBehind, crouching, biting, hurt) {
    const low = crouching ? 2 : 0;
    const coat = hurt ? "#c3a592" : fur;
    dogPixel(ctx2, outline, -7, -16 + low, 14, 12);
    dogPixel(ctx2, coat, -6, -15 + low, 12, 10);
    dogPixel(ctx2, highlight, -5, -15 + low, 10, 2);
    dogPixel(ctx2, outline, -6, -7 + Math.max(0, stride), 4, 7 - Math.max(0, stride));
    dogPixel(ctx2, outline, 2, -7 + Math.max(0, -stride), 4, 7 - Math.max(0, -stride));
    dogPixel(ctx2, fur, -5, -5, 2, 4);
    dogPixel(ctx2, fur, 3, -5, 2, 4);
    if (fromBehind) {
      dogPixel(ctx2, "#3e393d", -1, -13 + low, 3, 10);
      dogPixel(ctx2, wound, 4, -11 + low, 2, 4);
      return;
    }
    dogPixel(ctx2, outline, -6, -18 + low, 3, 6);
    dogPixel(ctx2, outline, 3, -18 + low, 3, 6);
    dogPixel(ctx2, "#766759", -5, -17 + low, 1, 3);
    dogPixel(ctx2, "#766759", 4, -17 + low, 1, 3);
    dogPixel(ctx2, "#f8c66c", -4, -12 + low, 2, 1);
    dogPixel(ctx2, "#f8c66c", 2, -12 + low, 2, 1);
    dogPixel(ctx2, biting ? wound : outline, -3, -10 + low, 6, biting ? 5 : 3);
    dogPixel(ctx2, "#ead8ac", -2, -8 + low, 4, 1);
  }
  function drawZombieDog(ctx2, zombie, x, direction, time, deathTime) {
    const leap = zombie.pounce;
    const lift = leap && !leap.windup ? 13 * Math.sin(Math.PI * (1 - leap.flight / leap.duration)) : 0;
    const stride = zombie.moving ? [0, 2, 1, -2][Math.floor(time * 16) % 4] : 0;
    ctx2.save();
    ctx2.translate(Math.round(x), Math.round(zombie.y));
    ctx2.globalAlpha *= 0.35;
    dogPixel(ctx2, outline, -11, -1, 24, 3);
    ctx2.restore();
    ctx2.save();
    ctx2.translate(Math.round(x), Math.round(zombie.y - lift));
    if (direction === "left") ctx2.scale(-1, 1);
    if (deathTime !== void 0) {
      ctx2.globalAlpha *= Math.min(1, deathTime * 2.6);
      ctx2.scale(1, 0.37);
    }
    const crouching = Boolean(leap?.windup);
    const biting = zombie.attackTime > 0 && deathTime === void 0;
    if (deathTime !== void 0 || direction === "left" || direction === "right") {
      drawProfile(ctx2, stride, crouching, biting, zombie.hurt > 0);
    } else {
      drawEndOn(ctx2, stride, direction === "up", crouching, biting, zombie.hurt > 0);
    }
    ctx2.restore();
  }

  // src/character-sprites.mjs
  var FRAME = 32;
  var DIRECTIONS = { down: 0, left: 1, right: 2, up: 3 };
  var animations = {
    idle: { row: 0, frames: 4, fps: 6, loop: true },
    walk: { row: 4, frames: 6, fps: 8, loop: true },
    attack: { row: 8, frames: 5, fps: 10 },
    hurt: { row: 12, frames: 2, fps: 8 },
    death: { row: 16, frames: 6, fps: 8 }
  };
  var skins = {
    walker: ["walker", "walker_b"],
    runner: ["runner", "runner_b"],
    crawler: ["walker_b", "walker"],
    thrower: ["hazmat_b"],
    armored: ["hazmat"],
    brute: ["brute", "brute_b"]
  };
  var adaptedSkins = {
    sleeper: { source: "walker_b", tint: "#9ea694", opacity: 0.32, size: 39 },
    spitter: { source: "hazmat_b", tint: "#a7ea50", opacity: 0.38, size: 39 },
    stalker: { source: "runner", tint: "#a63957", opacity: 0.32, size: 36 },
    exploder: { source: "brute_b", tint: "#f18857", opacity: 0.36, size: 52 },
    screamer: { source: "walker", tint: "#7e8acb", opacity: 0.36, size: 42 }
  };
  var sheets = /* @__PURE__ */ new Map();
  function tintCharacterSheet(image, tint, opacity) {
    const canvas2 = document.createElement("canvas");
    canvas2.width = image.width;
    canvas2.height = image.height;
    const ctx2 = canvas2.getContext("2d");
    ctx2.drawImage(image, 0, 0);
    ctx2.globalCompositeOperation = "source-atop";
    ctx2.globalAlpha = opacity;
    ctx2.fillStyle = tint;
    ctx2.fillRect(0, 0, canvas2.width, canvas2.height);
    return canvas2;
  }
  async function loadCharacterSprites() {
    const names = new Set(Object.values(skins).flat());
    await Promise.all([...names].map(async (name) => {
      const image = new Image();
      image.src = `./assets/zombies/${name}.png`;
      await image.decode();
      sheets.set(name, image);
    }));
    for (const [name, { source, tint, opacity }] of Object.entries(adaptedSkins)) {
      sheets.set(name, tintCharacterSheet(sheets.get(source), tint, opacity));
    }
  }
  function spriteDirection(angle) {
    if (Math.abs(Math.cos(angle)) >= Math.abs(Math.sin(angle))) return Math.cos(angle) >= 0 ? "right" : "left";
    return Math.sin(angle) >= 0 ? "down" : "up";
  }
  function characterFrameColumn(state, time) {
    const { frames, fps, loop } = animations[state];
    const elapsed = Math.max(0, Math.floor(time * fps));
    return loop ? elapsed % frames : Math.min(elapsed, frames - 1);
  }
  function drawCharacterFrame(ctx2, sheet3, state, direction, time, x, y, size) {
    const { row } = animations[state];
    const column = characterFrameColumn(state, time);
    ctx2.drawImage(
      sheet3,
      column * FRAME,
      (row + DIRECTIONS[direction]) * FRAME,
      FRAME,
      FRAME,
      Math.round(x - size / 2),
      Math.round(y - size * 28 / FRAME),
      size,
      size
    );
  }
  function drawZombie(ctx2, zombie, x, time, deathTime) {
    const direction = spriteDirection(zombie.angle);
    if (zombie.kind === "dog") {
      drawZombieDog(ctx2, zombie, x, direction, time, deathTime);
      return;
    }
    const variants = skins[zombie.kind];
    const name = variants ? variants[(zombie.variant ?? 0) % variants.length] : zombie.kind;
    const sheet3 = sheets.get(name);
    if (!sheet3) return;
    const y = zombie.y;
    const size = adaptedSkins[zombie.kind]?.size ?? (zombie.kind === "brute" ? 46 : 40);
    if (zombie.dormant) {
      drawCharacterFrame(ctx2, sheet3, "death", Math.cos(zombie.angle) < 0 ? "left" : "right", 0.48, x, y, size);
      return;
    }
    if (deathTime !== void 0) {
      const elapsed2 = ZOMBIE_DEATH_TIME - deathTime;
      if (zombie.kind === "crawler") {
        const side = Math.cos(zombie.angle) < 0 ? "left" : "right";
        drawCharacterFrame(ctx2, sheet3, "death", side, 0.375 + elapsed2 / 2, x, y, size);
      } else {
        drawCharacterFrame(ctx2, sheet3, "death", direction, elapsed2, x, y, size);
      }
      return;
    }
    let state = zombie.moving ? "walk" : "idle";
    let elapsed = time * (zombie.kind === "runner" ? 1.5 : 1) + (zombie.variant ?? 0) / 5;
    if (zombie.attackTime > 0) {
      state = "attack";
      elapsed = ZOMBIE_ATTACK_TIME - zombie.attackTime;
    }
    if (zombie.hurt > 0) {
      state = "hurt";
      elapsed = (0.14 - zombie.hurt) * 2;
    }
    if (zombie.kind === "crawler") {
      ctx2.save();
      ctx2.translate(Math.round(x), Math.round(y) - 5);
      ctx2.scale(1, 0.55);
      const reach = Math.sin(elapsed * 9) * 0.12;
      ctx2.rotate(Math.cos(zombie.angle) < 0 ? -1.4 + reach : 1.4 + reach);
      drawCharacterFrame(ctx2, sheet3, state, "down", elapsed, 0, 13, 33);
      ctx2.restore();
      return;
    }
    const leap = zombie.pounce;
    const lift = leap && !leap.windup ? 17 * Math.sin(Math.PI * (1 - leap.flight / leap.duration)) : 0;
    drawCharacterFrame(ctx2, sheet3, state, direction, elapsed, x, y - lift, size);
  }

  // src/items.mjs
  var sheet;
  async function loadWeaponSprites() {
    sheet = new Image();
    sheet.src = "./assets/weapons/sheet.png";
    await sheet.decode();
  }
  function paintItem(ctx2, weapon, x, y, width, height) {
    if (!weapon || !sheet) return;
    const sprite = weapon.sprite;
    const scale = Math.min(width / sprite.width, height / sprite.height, 2);
    const w = Math.max(1, Math.round(sprite.width * scale));
    const h = Math.max(1, Math.round(sprite.height * scale));
    ctx2.imageSmoothingEnabled = false;
    ctx2.drawImage(sheet, sprite.x, sprite.y, sprite.width, sprite.height, Math.round(x - w / 2), Math.round(y - h / 2), w, h);
  }
  function drawHeldWeapon(ctx2, weapon, x, y, angle, kick, flash) {
    if (!sheet) return;
    const sprite = weapon.sprite;
    const sourceWidth = sprite.vertical ? sprite.height : sprite.width;
    const sourceHeight = sprite.vertical ? sprite.width : sprite.height;
    const length = Math.max(11, Math.min(40, sourceWidth));
    const height = Math.max(2, Math.round(sourceHeight * length / sourceWidth));
    const grip = weapon.id === "double-energy-blade" || weapon.throwable ? 0.5 : weapon.reach ? 0.82 : 0.75;
    const tip = Math.round(length * grip);
    ctx2.save();
    ctx2.translate(x, y);
    ctx2.rotate(angle);
    ctx2.translate(tip - kick, 0);
    ctx2.scale(-1, Math.cos(angle) < 0 ? -1 : 1);
    if (flash) {
      ctx2.fillStyle = "#ffb368";
      ctx2.fillRect(-5, -2, 6, 3);
      ctx2.fillStyle = "#ffe9b1";
      ctx2.fillRect(-3, -2, 2, 3);
    }
    if (sprite.vertical) {
      ctx2.rotate(-Math.PI / 2);
      ctx2.drawImage(sheet, sprite.x, sprite.y, sprite.width, sprite.height, -height / 2, 0, height, length);
    } else {
      ctx2.drawImage(sheet, sprite.x, sprite.y, sprite.width, sprite.height, 0, -Math.max(1, Math.round(height * 0.3)), length, height);
    }
    ctx2.restore();
  }

  // src/player-art.mjs
  var sheet2;
  var hurtSheet;
  var PLAYER_SIZE = 40;
  function weaponGrip(state, direction, column, melee) {
    if (direction === "up") return [melee ? 21 : 22, 12.5];
    if (direction === "down") return [16.5, 18];
    const center = state === "hurt" ? 20.5 : state === "attack" ? [24.5, 21.5, 22.5, 24.5, 24.5][column] : 24.5;
    return [direction === "left" ? 32 - center : center, state === "hurt" ? 15.5 : 14.5];
  }
  async function loadPlayerSprite() {
    sheet2 = new Image();
    sheet2.src = "./assets/zombies/survivor.png";
    await sheet2.decode();
    hurtSheet = tintCharacterSheet(sheet2, "#ff473d", 0.68);
  }
  function drawPlayer(ctx2, player, x, y, time, aim2, swing, muzzle) {
    if (!sheet2) return;
    const weapon = equippedWeapon(player);
    const angle = aim2 && weapon && !player.actionTime ? Math.atan2(aim2.y - (y - 12), aim2.x - x) : player.angle;
    const direction = spriteDirection(angle);
    const sweep = swing ? (1 - swing.time / 0.16) * 1.4 - 0.7 : 0;
    const kick = weapon?.rounds && player.actionTime > 0.11 ? 2 : 0;
    const state = player.hurt > 0.64 ? "hurt" : player.actionTime ? "attack" : player.moving ? "walk" : "idle";
    const sinceHit = PLAYER_HURT_TIME - player.hurt;
    const elapsed = state === "hurt" ? sinceHit * 3 : state === "attack" ? (0.18 - player.actionTime) * 2.4 : time;
    const bodySheet = player.hurt > 0 && Math.floor(sinceHit / 0.2) % 2 === 0 ? hurtSheet : sheet2;
    const paintBody = () => drawCharacterFrame(ctx2, bodySheet, state, direction, elapsed, x, y, PLAYER_SIZE);
    if (weapon) {
      const column = characterFrameColumn(state, elapsed);
      const [frameX, frameY] = weaponGrip(state, direction, column, weapon.reach);
      const scale = PLAYER_SIZE / 32;
      const gripX = Math.round(x - PLAYER_SIZE / 2) + Math.round(frameX * scale);
      const gripY = Math.round(y - 28 * scale) + Math.round(frameY * scale);
      if (direction === "up" && weapon.reach) {
        drawHeldWeapon(ctx2, weapon, gripX, gripY, angle + sweep, kick);
        paintBody();
        return;
      }
      paintBody();
      drawHeldWeapon(ctx2, weapon, gripX, gripY, angle + sweep, kick, muzzle?.weaponId === weapon.id);
      ctx2.save();
      ctx2.beginPath();
      ctx2.rect(gripX - 1, gripY - 1, 3, 3);
      ctx2.clip();
      paintBody();
      ctx2.restore();
      return;
    }
    paintBody();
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
    const [shade, paint, trim] = carColors[variant];
    block(ctx2, "#272534", 1, h - 4, w - 2, 5);
    block(ctx2, "#1d1c29", 3, 2, w - 5, 13);
    block(ctx2, "#1d1c29", 15, -9, 25, 15);
    block(ctx2, shade, 17, -8, 21, 9);
    block(ctx2, trim, 18, -8, 19, 2);
    block(ctx2, "#283744", 18, -5, 20, 7);
    block(ctx2, "#68757c", 32, -4, 6, 2);
    block(ctx2, "#90958b", 29, -3, 1, 1);
    block(ctx2, trim, 25, -5, 2, 8);
    block(ctx2, paint, 4, 3, w - 7, 9);
    block(ctx2, trim, 6, 3, w - 11, 2);
    block(ctx2, shade, 5, 10, w - 9, 4);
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
    block(ctx2, shade, 35, 7, 5, 1);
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
  var pixelGlyphs = {
    A: ["010", "101", "111", "101", "101"],
    B: ["110", "101", "110", "101", "110"],
    E: ["111", "100", "110", "100", "111"],
    G: ["011", "100", "101", "101", "011"],
    H: ["101", "101", "111", "101", "101"],
    M: ["101", "111", "111", "101", "101"],
    N: ["101", "111", "111", "111", "101"],
    O: ["111", "101", "101", "101", "111"],
    R: ["110", "101", "110", "101", "101"],
    S: ["011", "100", "010", "001", "110"],
    U: ["101", "101", "101", "101", "111"],
    V: ["101", "101", "101", "101", "010"],
    W: ["101", "101", "111", "111", "101"],
    Y: ["101", "101", "010", "010", "010"],
    "4": ["101", "101", "111", "001", "001"]
  };
  function pixelText(ctx2, text, x, y, color, scale = 1) {
    ctx2.fillStyle = color;
    let cursor = x;
    for (const char of text) {
      if (char === " ") {
        cursor += 3 * scale;
        continue;
      }
      const glyph = pixelGlyphs[char];
      if (!glyph) continue;
      glyph.forEach((row, dy) => {
        for (let dx = 0; dx < row.length; dx++) {
          if (row[dx] === "1") ctx2.fillRect(cursor + dx * scale, y + dy * scale, scale, scale);
        }
      });
      cursor += 4 * scale;
    }
  }
  function subwayStairs(ctx2, x) {
    block2(ctx2, "#242232", x, 99, 52, 35);
    block2(ctx2, "#171b27", x + 4, 103, 44, 31);
    for (let step = 0; step < 7; step++) block2(ctx2, "#8b7275", x + 5 + step * 3, 109 + step * 3, 39 - step * 6, 2);
    block2(ctx2, "#181b28", x - 2, 95, 56, 4);
    block2(ctx2, "#c3a17e", x + 2, 95, 48, 1);
    for (const offset of [2, 8, 42, 48]) block2(ctx2, "#ae8b7c", x + offset, 98, 1, 34);
    block2(ctx2, "#242333", x + 10, 84, 31, 8);
    block2(ctx2, "#d7b184", x + 11, 85, 29, 5);
    pixelText(ctx2, "SUBWAY", x + 13, 86, "#383143");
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
      case "logan":
        building(ctx2, x + 63, 134, 92, 53, color, 16);
        subwayStairs(ctx2, x + 4);
        break;
      case "wyoming":
        building(ctx2, x + 12, 134, 54, 46, color, 12);
        building(ctx2, x + 128, 134, 48, 57, color, 11);
        subwayStairs(ctx2, x + 73);
        block2(ctx2, "#343245", x + 3, 128, 190, 3);
        for (let i = 0; i < 6; i++) block2(ctx2, "#8e7775", x + 14 + i * 32, 129, 1, 5);
        break;
      case "boulevard":
        building(ctx2, x + 2, 134, 36, 47, color, 10);
        building(ctx2, x + 158, 134, 39, 42, color, 11);
        block2(ctx2, "#393547", x + 40, 116, 112, 18);
        block2(ctx2, "#82756f", x + 40, 116, 112, 2);
        for (let lane = 0; lane < 4; lane++) block2(ctx2, "#c4aa82", x + 53 + lane * 27, 123, 13, 1);
        block2(ctx2, "#262538", x + 92, 83, 3, 33);
        block2(ctx2, "#c79e6d", x + 82, 82, 22, 7);
        block2(ctx2, "#e7b679", x + 85, 84, 3, 3);
        block2(ctx2, "#cf7470", x + 97, 84, 3, 3);
        break;
      case "beury":
        building(ctx2, x + 46, 134, 76, 111, "#8e5861", 12);
        block2(ctx2, "#a86667", x + 40, 50, 88, 5);
        block2(ctx2, "#bd7971", x + 49, 44, 70, 6);
        block2(ctx2, "#ce8c78", x + 59, 37, 50, 7);
        block2(ctx2, "#d79b7e", x + 68, 31, 32, 6);
        block2(ctx2, "#c88773", x + 78, 24, 12, 7);
        block2(ctx2, "#dfaa84", x + 81, 18, 6, 6);
        block2(ctx2, "#edb886", x + 47, 55, 2, 78);
        block2(ctx2, "#d37f75", x + 119, 55, 2, 78);
        block2(ctx2, "#be6470", x + 52, 95, 61, 13);
        pixelText(ctx2, "BONER 4EVER", x + 54, 99, "#ffe0a0", 2);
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
        building(ctx2, x + 8, 134, 158, 77, "#b2a0a3", 16);
        for (let floor = 0; floor < 4; floor++) block2(ctx2, "#d2c3bd", x + 8, 72 + floor * 14, 158, 2);
        block2(ctx2, "#f0d8ba", x + 63, 58, 46, 17);
        block2(ctx2, "#a8585f", x + 80, 61, 12, 3);
        block2(ctx2, "#a8585f", x + 84, 57, 4, 11);
        break;
      case "morgan":
        building(ctx2, x + 31, 134, 95, 120, "#657d89", 13);
        block2(ctx2, "#d5d8ce", x + 28, 13, 101, 4);
        block2(ctx2, "#34414e", x + 54, 17, 48, 8);
        pixelText(ctx2, "MORGAN", x + 66, 19, "#e4d6bb");
        block2(ctx2, "#a5bdbe", x + 36, 19, 4, 112);
        block2(ctx2, "#a5bdbe", x + 117, 19, 4, 112);
        for (let floor = 0; floor < 10; floor++) {
          block2(ctx2, "#b6c7c4", x + 36, 24 + floor * 10, 84, 1);
          for (let col = 0; col < 5; col++) {
            block2(ctx2, floor % 3 === 0 ? "#b8d5d6" : "#506570", x + 42 + col * 15, 27 + floor * 10, 9, 6);
            block2(ctx2, "#d6c7b3", x + 40 + col * 15, 33 + floor * 10, 12, 1);
          }
        }
        block2(ctx2, "#e2d7c2", x + 75, 18, 4, 116);
        block2(ctx2, "#495866", x + 46, 116, 64, 18);
        break;
      case "warehouse":
        building(ctx2, x, 134, 162, 50, color, 15);
        block2(ctx2, "#ae8182", x, 86, 162, 3);
        break;
      case "bridge":
        block2(ctx2, "#242132", x, 97, 180, 17);
        block2(ctx2, "#775365", x, 101, 180, 3);
        for (let i = 0; i < 5; i++) block2(ctx2, "#4e414f", x + 8 + i * 40, 113, 7, 23);
        break;
      case "railbridge":
        building(ctx2, x + 5, 134, 44, 48, color, 11);
        building(ctx2, x + 149, 134, 42, 52, color, 11);
        block2(ctx2, "#252434", x + 37, 79, 127, 24);
        block2(ctx2, "#80646d", x + 37, 79, 127, 3);
        block2(ctx2, "#a1847d", x + 39, 84, 123, 2);
        for (let i = 0; i < 5; i++) {
          block2(ctx2, "#423949", x + 47 + i * 23, 88, 13, 15);
          block2(ctx2, "#252434", x + 52 + i * 23, 92, 3, 11);
        }
        block2(ctx2, "#d2ad82", x + 66, 72, 69, 5);
        break;
      case "dauphin":
        for (let i = 0; i < 4; i++) {
          const home = x + i * 44;
          building(ctx2, home, 134, 38, 59 + i % 2 * 7, i % 2 ? "#875968" : "#715465", 12);
          block2(ctx2, "#a87a76", home - 1, 130 - i % 2 * 2, 40, 3);
          block2(ctx2, "#2c2837", home + 16, 120, 9, 14);
        }
        subwayStairs(ctx2, x + 145);
        break;
      case "trolley":
        train(ctx2, x + 38, 111, "#789b82", 99);
        block2(ctx2, "#42394f", x, 95, 180, 2);
        block2(ctx2, "#54445b", x + 95, 97, 2, 14);
        break;
      case "divine":
        building(ctx2, x + 52, 134, 91, 117, "#c39168", 13);
        block2(ctx2, "#dfb47e", x + 46, 19, 103, 8);
        block2(ctx2, "#efc88b", x + 55, 26, 85, 4);
        block2(ctx2, "#f0d39c", x + 64, 31, 67, 3);
        block2(ctx2, "#493a44", x + 58, 38, 79, 2);
        for (let floor = 0; floor < 9; floor++) {
          const y = 43 + floor * 9;
          for (let col = 0; col < 5; col++) {
            const wx = x + 62 + col * 15;
            block2(ctx2, "#463845", wx, y, 9, 7);
            block2(ctx2, "#d4a47a", wx + 2, y + 2, 5, 4);
            block2(ctx2, "#4b3c48", wx + 3, y + 2, 1, 4);
          }
        }
        block2(ctx2, "#473943", x + 88, 116, 20, 18);
        block2(ctx2, "#eed4a1", x + 91, 118, 14, 2);
        break;
      case "statebuilding":
        block2(ctx2, "#777d7c", x + 14, 48, 166, 86);
        block2(ctx2, "#a4a6a0", x + 14, 48, 166, 5);
        block2(ctx2, "#c3bda9", x + 14, 46, 166, 2);
        for (let floor = 0; floor < 6; floor++) {
          block2(ctx2, "#5a6268", x + 20, 60 + floor * 11, 154, 2);
          for (let col = 0; col < 10; col++) block2(ctx2, "#343f4a", x + 23 + col * 15, 64 + floor * 11, 8, 6);
        }
        block2(ctx2, "#353e48", x + 67, 117, 61, 17);
        block2(ctx2, "#bdad89", x + 76, 122, 44, 2);
        break;
      case "underpass":
        block2(ctx2, "#2e3040", x + 1, 74, 197, 60);
        block2(ctx2, "#7d7475", x + 1, 74, 197, 7);
        block2(ctx2, "#a29a8b", x + 1, 72, 197, 2);
        block2(ctx2, "#202737", x + 12, 92, 174, 42);
        block2(ctx2, "#9a8f86", x + 12, 89, 174, 3);
        for (let i = 0; i < 6; i++) block2(ctx2, "#464650", x + 20 + i * 29, 84, 3, 6);
        for (let lane = 0; lane < 4; lane++) block2(ctx2, "#d2b07d", x + 36 + lane * 43, 113, 12, 2);
        break;
      case "bellevue":
        building(ctx2, x + 39, 134, 118, 83, "#89747a", 14);
        block2(ctx2, "#b6a096", x + 35, 47, 126, 6);
        block2(ctx2, "#c4ad9a", x + 41, 42, 114, 5);
        block2(ctx2, "#d2bc9e", x + 48, 36, 100, 6);
        block2(ctx2, "#d7c4a5", x + 61, 31, 73, 5);
        block2(ctx2, "#d9c5a6", x + 76, 26, 43, 5);
        block2(ctx2, "#d0b597", x + 92, 20, 14, 6);
        block2(ctx2, "#463a48", x + 88, 84, 20, 50);
        block2(ctx2, "#d8c4a0", x + 71, 58, 54, 3);
        block2(ctx2, "#d8c4a0", x + 71, 111, 54, 3);
        break;
      case "avenuearts":
        for (let i = 0; i < 4; i++) {
          const shop = x + i * 45;
          building(ctx2, shop, 134, 39, 56 + i % 2 * 16, i % 2 ? "#80606b" : "#665565", 11);
          block2(ctx2, "#d6a16f", shop + 3, 113, 33, 7);
          block2(ctx2, "#2d2938", shop + 5, 121, 29, 13);
          block2(ctx2, "#a57670", shop + 7, 123, 25, 2);
          block2(ctx2, "#d3b388", shop + 3, 134 - (56 + i % 2 * 16), 2, 12);
        }
        block2(ctx2, "#322f3d", x + 42, 128, 139, 2);
        block2(ctx2, "#d5ad7b", x + 50, 127, 125, 1);
        break;
      case "southstairs":
        building(ctx2, x + 6, 134, 56, 47, color, 12);
        building(ctx2, x + 139, 134, 55, 51, color, 12);
        subwayStairs(ctx2, x + 77);
        break;
      case "tasker":
        for (let i = 0; i < 5; i++) {
          const shop = x + i * 37;
          building(ctx2, shop, 134, 33, 38 + i % 3 * 7, i % 2 ? "#735565" : "#87616a", 11);
          block2(ctx2, "#372e3d", shop + 1, 119, 31, 5);
          block2(ctx2, ["#e8bd79", "#d89972", "#a7b27d"][i % 3], shop + 3, 120, 27, 3);
          block2(ctx2, "#342d3b", shop + 5, 125, 23, 9);
        }
        break;
      case "snyder":
        building(ctx2, x + 1, 134, 40, 51, color, 10);
        building(ctx2, x + 157, 134, 42, 49, color, 10);
        subwayStairs(ctx2, x + 73);
        block2(ctx2, "#342f3d", x + 1, 124, 198, 3);
        for (let lane = 0; lane < 5; lane++) block2(ctx2, "#c2a57c", x + 19 + lane * 35, 130, 17, 1);
        block2(ctx2, "#282737", x + 171, 91, 2, 36);
        block2(ctx2, "#cd7370", x + 163, 90, 16, 6);
        break;
      case "marconi":
        for (let i = 0; i < 6; i++) {
          const tree = x + i * 34;
          block2(ctx2, "#54434b", tree + 9, 106, 4, 28);
          block2(ctx2, "#5d7767", tree, 90 - i % 3 * 4, 23, 21);
          block2(ctx2, "#7c9177", tree + 4, 85 - i % 3 * 4, 14, 9);
        }
        block2(ctx2, "#7a6b63", x - 1, 130, 201, 4);
        block2(ctx2, "#c0a77d", x - 1, 128, 201, 2);
        block2(ctx2, "#48424b", x + 91, 93, 15, 35);
        block2(ctx2, "#9f8b77", x + 84, 89, 29, 4);
        block2(ctx2, "#b29c83", x + 88, 84, 21, 5);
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
    const { width, height } = VIEW;
    const curb = STREET.bottom + 1;
    const roadDepth = curb - STREET.top;
    const colors = station.daylight ? daylightPalettes : palettes;
    const [sky, horizon, brick, street] = colors[station.index % colors.length];
    block2(ctx2, sky, 0, 0, width, height);
    for (let y = 27; y < 115; y += 8) {
      ctx2.globalAlpha = (y - 20) / 120;
      block2(ctx2, horizon, 0, y, width, 8);
    }
    ctx2.globalAlpha = 1;
    if (station.daylight) {
      block2(ctx2, "#fff1bf", width - 125, 28, 22, 19);
      block2(ctx2, "#fff1bf", width - 121, 24, 14, 27);
      for (let i = 0; i < Math.ceil(width / 91) + 1; i++) {
        const x = i * 91 - camera * 0.1;
        const y = 26 + i % 3 * 15;
        block2(ctx2, "#c1dfdf", x, y, 36, 5);
        block2(ctx2, "#deece6", x + 8, y - 4, 18, 5);
        block2(ctx2, "#adced4", x + 4, y + 5, 23, 2);
      }
    } else {
      block2(ctx2, "#ffc681", width - 123, 35, 24, 23);
      block2(ctx2, "#ffda9d", width - 119, 31, 16, 31);
      for (let i = 0; i < Math.ceil(width / 18); i++) {
        block2(ctx2, i % 3 ? "#a37691" : "#eed0c0", (i * 83 + 31) % width, 12 + i * 17 % 53, 1 + i % 2, 1);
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
    block2(ctx2, "#594657", 0, 134, width, 13);
    block2(ctx2, "#ad7777", 0, STREET.top - 2, width, 2);
    block2(ctx2, street, 0, STREET.top, width, roadDepth);
    block2(ctx2, "#4f4051", 0, STREET.top + Math.floor(roadDepth / 3), width, 1);
    block2(ctx2, "#504054", 0, STREET.top + Math.floor(roadDepth * 2 / 3), width, 1);
    for (let i = 0; i < 29; i++) {
      const x = i * 35 - camera;
      block2(ctx2, "#8d665f", x, STREET.top + Math.floor(roadDepth / 2), 15, 2);
      block2(ctx2, "#42384c", x + 12, STREET.top + 6 + i * 37 % (roadDepth - 12), 6, 1);
      block2(ctx2, "#7b5d64", x, 140, 1, 4);
    }
    for (let i = 0; i < 22; i++) {
      const x = i * 43 - camera;
      const y = STREET.top + 10 + i * 29 % (roadDepth - 18);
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
      const y = STREET.top + 2 + i * 23 % (roadDepth - 5);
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
    block2(ctx2, "#956b70", 0, curb, width, 2);
    block2(ctx2, "#4e3c50", 0, curb + 2, width, height - curb - 2);
    for (let i = 0; i < 34; i++) block2(ctx2, "#645166", i * 27 - camera, curb + 4 + i % 2 * 5, 22, 1);
  }
  function objectiveProps(ctx2, game2, label) {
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
            block2(ctx2, "#b1df80", x - 13, y - 20, Math.round(26 * health / GENERATOR_HP), 3);
          }
          label("GENERATOR", objective, y - 23);
        } else if (objective.type === "assemble") {
          block2(ctx2, "#272536", x - 13, y - 12, 25, 5);
          block2(ctx2, "#b98769", x - 13, y - 13, 25, 2);
          block2(ctx2, "#746068", x - 11, y - 8, 3, 9);
          block2(ctx2, "#746068", x + 7, y - 8, 3, 9);
          block2(ctx2, "#d2ac94", x + 2, y - 16, 6, 2);
          label("WORKBENCH", objective, y - 21);
        } else {
          block2(ctx2, "#211e31", x - 6, y - 15, 12, 17);
          block2(ctx2, "#ffbc63", x - 4, y - 13, 8, 5);
          block2(ctx2, "#7d6975", x - 4, y - 6, 8, 3);
          label("PANEL", objective, y - 20);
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
          label(part.name.toUpperCase(), part, py - 9);
        }
      });
    }
    return props;
  }
  function rescueProps(ctx2, game2, label) {
    const { rescue } = game2.station;
    if (!rescue || game2.survivors.every(({ rescued }) => rescued)) return [];
    const x = rescue.x - game2.camera;
    const { y } = rescue;
    const props = [{ y, paint: () => {
      block2(ctx2, "#202737", x - 11, y - 20, 22, 22);
      block2(ctx2, "#a9d6cd", x - 8, y - 17, 16, 15);
      block2(ctx2, "#364654", x - 2, y - 15, 4, 10);
      block2(ctx2, "#364654", x - 5, y - 12, 10, 3);
      label(game2.rescueFailed ? "RESCUE FAILED" : "OPTIONAL RESCUE", rescue, y - 25);
    } }];
    for (const survivor of game2.survivors) {
      if (survivor.rescued || survivor.hp <= 0) continue;
      props.push({ y: survivor.y, paint: () => {
        const px = survivor.x - game2.camera;
        drawHuman(ctx2, survivor, px, game2, true);
        block2(ctx2, "#151420", px - 5, survivor.y - 43, 11, 4);
        block2(ctx2, "#80c8b0", px - 4, survivor.y - 42, Math.ceil(9 * survivor.hp / survivor.maxHp), 2);
        label(survivor.following ? "SURVIVOR \xB7 FOLLOWING" : "SURVIVOR", survivor, survivor.y - 46);
      } });
    }
    return props;
  }
  function drawHuman(ctx2, actor, x, game2, survivor = false) {
    const role = actor.role;
    const weaponId = role?.style === "shotgun" ? "shotgun-1" : role?.style === "precision" ? "single-shot-rifle-1" : role ? "assault-rifle-1" : "";
    const character = {
      loadout: [survivor ? "" : weaponId],
      slot: 0,
      angle: actor.angle ?? 0,
      actionTime: role && actor.fireCooldown < 0.14 ? 0.18 : 0,
      moving: actor.moving,
      hurt: actor.hurt ?? 0,
      perks: /* @__PURE__ */ new Set()
    };
    ctx2.save();
    ctx2.filter = survivor ? "hue-rotate(85deg) saturate(1.15)" : role?.style === "shotgun" ? "hue-rotate(105deg) saturate(1.25)" : role?.style === "precision" ? "hue-rotate(205deg) saturate(1.2)" : "hue-rotate(25deg)";
    drawPlayer(ctx2, character, x, actor.y, game2.time, null, null, null);
    ctx2.restore();
    if (survivor) return;
    block2(ctx2, "#151420", x - 12, actor.y - 33, 25, 4);
    block2(ctx2, "#a8dd7b", x - 11, actor.y - 32, Math.ceil(23 * actor.hp / actor.maxHp), 2);
  }
  var perkLogos = {
    iron: ["#########", "#.......#", "#..###..#", "#..###..#", "#.#####.#", ".#.###.#.", ".#.....#.", "..#...#..", "...###..."],
    quick: [".##..##..", "..##..##.", "...##..##", "....##..#", ".....##..", "....##..#", "...##..##", "..##..##.", ".##..##.."],
    twin: ["..#...#..", ".###.###.", ".###.###.", ".###.###.", ".###.###.", ".###.###.", ".###.###.", ".###.###.", ".###.###."],
    cherry: ["...####..", "..#.#....", ".#...#...", ".#....#..", "###..###.", "###..###.", ".#.##.#..", "..###....", "...##...."],
    scavenger: ["#.......#", "##.....##", "###...###", ".##.#.##.", "..#####..", "...#####.", "...###...", "....#....", "...#.#..."],
    reserve: [".....####", "....#.#.#", "...#.#.##", "..#.#.##.", ".#.#.##..", "#.#.##...", "##.##....", "####.....", "###......"]
  };
  function drawPerkMachine(ctx2, game2, { x, y, perk }) {
    x = Math.round(x - game2.camera);
    const { color, light } = perks[perk];
    const owned = game2.player.perks.has(perk);
    block2(ctx2, "#15172578", x - 17, y - 3, 34, 6);
    block2(ctx2, "#211b2b", x - 13, y - 34, 27, 34);
    block2(ctx2, color, x - 12, y - 33, 24, 30);
    block2(ctx2, light, x - 11, y - 33, 22, 2);
    block2(ctx2, "#251e32", x - 9, y - 28, 13, 14);
    for (const offset of [-8, -4, 0]) {
      block2(ctx2, light, x + offset, y - 25, 3, 8);
      block2(ctx2, color, x + offset + 1, y - 24, 2, 5);
    }
    block2(ctx2, "#211b2b", x + 6, y - 28, 4, 14);
    block2(ctx2, owned ? "#6e6573" : light, x + 7, y - 25, 2, 2);
    block2(ctx2, "#211b2b", x - 8, y - 11, 16, 6);
    block2(ctx2, "#5b5463", x - 6, y - 7, 12, 1);
    block2(ctx2, "#211b2b", x - 8, y - 48, 17, 13);
    block2(ctx2, "#211b2b", x - 6, y - 50, 13, 17);
    block2(ctx2, color, x - 6, y - 48, 13, 13);
    perkLogos[perk].forEach((row, dy) => {
      for (let dx = 0; dx < row.length; dx++) {
        if (row[dx] === "#") block2(ctx2, light, x + dx - 4, y + dy - 46, 1, 1);
      }
    });
  }
  function shopProps(ctx2, game2, label) {
    const props = game2.shops.wall.map((offer) => ({ y: offer.y, paint: () => {
      const { x, y, weapon } = offer;
      const screenX = Math.round(x - game2.camera);
      block2(ctx2, "#211b2b", screenX - 25, y - 32, 51, 26);
      block2(ctx2, "#745762", screenX - 24, y - 31, 49, 24);
      block2(ctx2, "#4b4453", screenX - 22, y - 29, 45, 20);
      block2(ctx2, "#ac8273", screenX - 23, y - 30, 1, 21);
      paintItem(ctx2, weapon, screenX, y - 19, 40, 17);
      label(weapon.name.toUpperCase(), offer, y - 36);
    } }));
    const health = game2.shops.health;
    props.push({ y: health.y, paint: () => {
      const x = Math.round(health.x - game2.camera);
      const y = health.y;
      block2(ctx2, "#231d2e", x - 15, y - 33, 30, 34);
      block2(ctx2, "#e0d2c6", x - 13, y - 31, 26, 28);
      block2(ctx2, "#fff3df", x - 12, y - 30, 24, 2);
      block2(ctx2, "#b7494f", x - 10, y - 26, 20, 17);
      block2(ctx2, "#fff3df", x - 2, y - 24, 4, 13);
      block2(ctx2, "#fff3df", x - 6, y - 20, 12, 5);
      block2(ctx2, "#68565d", x - 6, y - 7, 12, 2);
      label("HEALTH STATION", health, y - 38);
    } });
    for (const machine of game2.shops.perks) props.push({ y: machine.y, paint: () => {
      drawPerkMachine(ctx2, game2, machine);
      label(perks[machine.perk].name.toUpperCase(), machine, machine.y - 54);
    } });
    const hire = game2.shops.hire;
    if (hire && !game2.ally && game2.station.index > game2.lastHireStop) props.push({ y: hire.y, paint: () => {
      const x = Math.round(hire.x - game2.camera);
      block2(ctx2, "#16152280", x - 13, hire.y - 2, 26, 5);
      drawHuman(ctx2, { role: hire.role, hp: hire.role.hp, maxHp: hire.role.hp, y: hire.y, moving: false, angle: Math.PI }, x, game2);
      label(hire.role.name.toUpperCase(), hire, hire.y - 39);
    } });
    const { upgrade, defenses, box } = game2.shops;
    if (upgrade) props.push({ y: upgrade.y, paint: () => {
      const x = Math.round(upgrade.x - game2.camera);
      const y = upgrade.y;
      block2(ctx2, "#252036", x - 16, y - 29, 32, 32);
      block2(ctx2, "#ab663b", x - 14, y - 27, 28, 27);
      block2(ctx2, "#432d40", x - 12, y - 24, 24, 15);
      block2(ctx2, "#f5cd73", x - 9, y - 6, 18, 3);
      for (const dx of [-5, 5]) {
        block2(ctx2, "#ffdc89", x + dx - 1, y - 20, 3, 9);
        block2(ctx2, "#ffdc89", x + dx - 4, y - 18, 9, 3);
      }
      label("WEAPON UPGRADE", upgrade, y - 35);
    } });
    for (const item of defenses) props.push({ y: item.y, paint: () => {
      const x = Math.round(item.x - game2.camera);
      const y = item.y;
      const color = item.hurt ? "#ff987c" : item.hp ? "#74bfad" : "#ceb680";
      block2(ctx2, "#272536", x - 14, y - 4, 28, 6);
      if (item.hp === 0) return;
      if (item.role) {
        block2(ctx2, "#45455b", x - 5, y - 14, 10, 12);
        block2(ctx2, color, x - 8, y - 17, 16, 9);
        block2(ctx2, "#272536", x + (Math.cos(item.angle ?? 0) < 0 ? -16 : 4), y - 14, 12, 4);
      } else {
        block2(ctx2, "#373345", x - 13, y - 14, 26, 14);
        for (let i = -11; i <= 9; i += 5) block2(ctx2, color, x + i, y - 13, 3, 12);
      }
      if (item.hp) {
        block2(ctx2, "#282135", x - 13, y - 22, 26, 3);
        block2(ctx2, color, x - 13, y - 22, Math.round(26 * item.hp / item.maxHp), 3);
      }
      label(item.name.toUpperCase(), item, y - 26);
    } });
    if (!box) return props;
    props.push({ y: box.y, paint: () => {
      const x = Math.round(box.x - game2.camera);
      const y = box.y;
      const open = Boolean(box.reward);
      block2(ctx2, "#282134", x - 19, y - 12, 38, 15);
      block2(ctx2, "#51436b", x - 18, y - 12, 36, 11);
      block2(ctx2, "#78678c", x - 17, y - 10, 34, 1);
      block2(ctx2, "#a38fb1", x - 15, y - 11, 3, 10);
      block2(ctx2, "#a38fb1", x + 12, y - 11, 3, 10);
      block2(ctx2, "#e8ba77", x - 2, y - 10, 4, 5);
      block2(ctx2, open ? "#d1a1f0" : "#654e78", x - 19, y - 17, 38, 5);
      if (open) paintItem(ctx2, box.reward, x, y - 25, 32, 15);
      label(open ? "PICK UP WEAPON" : game2.time < box.readyAt ? "ROLLING\u2026" : "MYSTERY BOX", box, y - (open ? 35 : 22));
    } });
    return props;
  }
  function drawThreats(ctx2, game2) {
    const { camera } = game2;
    for (const pool of game2.acidPools) {
      const x = Math.round(pool.x - camera);
      ctx2.save();
      ctx2.globalAlpha = Math.min(0.8, pool.time * 2);
      ctx2.fillStyle = "#50673b";
      ctx2.strokeStyle = "#b4d46b";
      ctx2.lineWidth = 1;
      ctx2.beginPath();
      ctx2.arc(x, pool.y, pool.radius, 0, Math.PI * 2);
      ctx2.fill();
      ctx2.stroke();
      const bubble = Math.floor(game2.time * 8) % 4;
      block2(ctx2, "#cde898", x - 7 + bubble * 4, pool.y - 3, 3, 2);
      block2(ctx2, "#8cb94c", x + 8 - bubble * 3, pool.y + 5, 2, 2);
      ctx2.restore();
    }
    for (const zombie of game2.zombies) {
      const x = zombie.x - camera;
      if (zombie.fuse || zombie.screamTime) {
        const radius = zombie.fuse ? EXPLODER_RADIUS : 23 - Math.floor(zombie.screamTime * 18);
        const color = zombie.fuse ? "#ff886e" : "#c5c8ff";
        ctx2.save();
        ctx2.strokeStyle = color;
        ctx2.lineWidth = 1;
        ctx2.setLineDash([3, 2]);
        ctx2.beginPath();
        ctx2.arc(x, zombie.y - (zombie.fuse ? 0 : 24), radius, 0, Math.PI * 2);
        ctx2.stroke();
        ctx2.restore();
      }
      if (zombie.pounce?.windup) {
        const { x: targetX, y } = zombie.pounce;
        block2(ctx2, "#eca083", targetX - camera - 6, y, 13, 1);
        block2(ctx2, "#eca083", targetX - camera, y - 4, 1, 9);
        ctx2.save();
        ctx2.strokeStyle = "#b67378";
        ctx2.lineWidth = 1;
        ctx2.setLineDash([3, 4]);
        ctx2.beginPath();
        ctx2.moveTo(x, zombie.y);
        ctx2.lineTo(targetX - camera, y);
        ctx2.stroke();
        ctx2.restore();
      }
    }
  }
  var powerUpIcons = {
    maxAmmo: [".#.#.#.", "#######", "#######", "#######", "#.#.#.#", "#######", ".#####."],
    doublePoints: ["###.#.#", "..#..#.", "..#.#.#", "###....", "#......", "#......", "###...."],
    instaKill: [".#####.", "#######", "#.#.#.#", "#.#.#.#", "#######", "..###..", "..#.#.."],
    nuke: ["...#...", "..###..", ".##.##.", "##.#.##", ".##.##.", "..###..", "...#..."]
  };
  function paintPowerUpIcon(ctx2, kind, x = 0, y = 0) {
    const left = Math.round(x);
    const top = Math.round(y);
    ctx2.fillStyle = powerUps[kind].color;
    powerUpIcons[kind].forEach((row, dy) => {
      for (let dx = 0; dx < row.length; dx++) {
        if (row[dx] === "#") ctx2.fillRect(left + dx, top + dy, 1, 1);
      }
    });
  }
  function drawDrops(ctx2, game2, label) {
    for (const drop of game2.drops) {
      const x = drop.x - game2.camera;
      if (x < -10 || x > VIEW.width + 10) continue;
      const y = drop.y - 3;
      if (Object.hasOwn(powerUps, drop.kind)) {
        const { color, name } = powerUps[drop.kind];
        const floatY = y - 8 + Math.round(Math.sin(game2.time * 5) * 2);
        block2(ctx2, "#16172290", x - 6, drop.y - 1, 13, 3);
        block2(ctx2, color, x - 7, floatY - 7, 15, 15);
        block2(ctx2, "#211b2b", x - 6, floatY - 6, 13, 13);
        paintPowerUpIcon(ctx2, drop.kind, x - 3, floatY - 3);
        label(name.toUpperCase(), drop, floatY - 10);
        continue;
      }
      block2(ctx2, "#211b2b", x - 5, y - 5, 11, 8);
      if (drop.kind === "points") {
        block2(ctx2, "#d6a14c", x - 4, y - 4, 9, 6);
        block2(ctx2, "#fff2ae", x - 1, y - 4, 3, 6);
        label("POINTS", drop, y - 9);
      } else {
        for (const offset of [-3, 0, 3]) block2(ctx2, "#c4e577", x + offset, y - 4, 2, 6);
        label("RESERVE AMMO", drop, y - 9);
      }
    }
  }
  function draw(ctx2, labels, displayWidth2, game2, aim2, keyLabel2) {
    const scale = displayWidth2 / VIEW.width;
    labels.clearRect(0, 0, displayWidth2, VIEW.height * scale);
    const { station, camera } = game2;
    const target = game2.phase === "playing" ? interaction(game2) : null;
    const targetPoint = target?.shop ?? target?.survivor ?? target?.point;
    let nearest;
    let promptPosition;
    const label = (value, point, y) => {
      if (game2.phase !== "playing") return;
      const x = point.x - camera;
      if (x < 0 || x > VIEW.width) return;
      if (point === targetPoint) {
        promptPosition = { x, y };
        return;
      }
      const range = distance(game2.player, point);
      if (range < (nearest?.range ?? 44)) nearest = { value, x, y, range };
    };
    backdrop(ctx2, game2);
    drawThreats(ctx2, game2);
    const ready = objectiveDone(game2) && !(game2.time < game2.shops.box?.readyAt);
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
      label("EXIT", exit, exit.y - 35);
    } });
    props.push(...objectiveProps(ctx2, game2, label));
    props.push(...rescueProps(ctx2, game2, label));
    props.push(...shopProps(ctx2, game2, label));
    for (const zombie of game2.zombies) {
      props.push({ y: zombie.y, paint: () => {
        const x = zombie.x - camera;
        drawZombie(ctx2, zombie, x, game2.time);
        if (zombie.stun > 0) {
          const sparkY = zombie.y - (zombie.height ?? 18);
          block2(ctx2, "#b8efff", x - 7, sparkY, 3, 1);
          block2(ctx2, "#f0c3ff", x + 6, sparkY - 4, 1, 3);
        }
      } });
    }
    if (game2.ally) props.push({ y: game2.ally.y, paint: () => {
      drawHuman(ctx2, game2.ally, game2.ally.x - camera, game2);
      label(game2.ally.role.name.toUpperCase(), game2.ally, game2.ally.y - 39);
    } });
    for (const effect of game2.effects) {
      if (effect.kind !== "death") continue;
      const { zombie } = effect;
      props.push({ y: zombie.y, paint: () => drawZombie(ctx2, zombie, zombie.x - camera, game2.time, effect.time) });
    }
    const swing = game2.effects.findLast((effect) => effect.kind === "swing");
    const muzzle = game2.effects.findLast((effect) => effect.kind === "muzzle");
    props.push({
      y: game2.player.y,
      paint: () => drawPlayer(ctx2, game2.player, game2.player.x - camera, game2.player.y, game2.time, aim2, swing, muzzle)
    });
    props.sort((a, b) => a.y - b.y).forEach((prop) => prop.paint());
    drawDrops(ctx2, game2, label);
    for (const bullet of game2.bullets) {
      if (bullet.weapon.throwable) {
        paintItem(ctx2, bullet.weapon, bullet.x - camera, bullet.y, 8, 8);
        continue;
      }
      ctx2.save();
      ctx2.translate(Math.round(bullet.x - camera), Math.round(bullet.y));
      ctx2.rotate(Math.atan2(bullet.vy, bullet.vx));
      block2(ctx2, "#382b3b", -4, -2, 8, 4);
      block2(ctx2, "#e69a57", -3, -1, 5, 2);
      block2(ctx2, "#fff4c6", 2, -1, 1, 2);
      ctx2.restore();
    }
    for (const effect of game2.effects) {
      if (effect.kind === "death" || effect.kind === "muzzle") continue;
      const x = effect.x - camera;
      if (effect.kind === "blast" || effect.kind === "zombie-blast" || effect.kind === "scream") {
        const { kind, time } = effect;
        const [color, duration, radius] = kind === "scream" ? ["185, 197, 248", 0.4, 45] : kind === "zombie-blast" ? ["255, 125, 105", 0.32, effect.radius] : ["255, 181, 114", 0.24, effect.radius];
        ctx2.strokeStyle = `rgba(${color}, ${time / duration})`;
        ctx2.lineWidth = 3;
        ctx2.beginPath();
        const scale2 = kind === "blast" ? 1 - time : 1 - 0.72 * time / duration;
        ctx2.arc(x, effect.y, radius * scale2, 0, Math.PI * 2);
        ctx2.stroke();
      } else if (effect.kind === "nuke") {
        const life = effect.time / NUKE_FLASH_TIME;
        const radius = 12 + (1 - life) * VIEW.width;
        ctx2.save();
        ctx2.globalAlpha = life * 0.18;
        block2(ctx2, powerUps.nuke.color, 0, 0, VIEW.width, VIEW.height);
        ctx2.globalAlpha = life * 0.8;
        ctx2.strokeStyle = "#ffe6bf";
        ctx2.lineWidth = 3;
        ctx2.beginPath();
        ctx2.ellipse(x, effect.y, radius, radius * 0.5, 0, 0, Math.PI * 2);
        ctx2.stroke();
        ctx2.restore();
      } else if (effect.kind === "shock") {
        ctx2.save();
        ctx2.globalAlpha = effect.time / 0.35;
        ctx2.strokeStyle = "#b8efff";
        ctx2.lineWidth = 2;
        ctx2.beginPath();
        const radius = effect.radius * (1 - 1.7 * effect.time);
        ctx2.ellipse(x, effect.y, radius, radius * 0.68, 0, 0, Math.PI * 2);
        ctx2.stroke();
        ctx2.restore();
      } else if (effect.kind === "swing") {
        ctx2.strokeStyle = "#ffe4bd";
        ctx2.lineWidth = 3;
        ctx2.beginPath();
        ctx2.arc(x, effect.y, 27, effect.angle - 0.68, effect.angle + 0.68);
        ctx2.stroke();
      } else {
        const spread = 2 + Math.floor((0.18 - effect.time) * 40);
        block2(ctx2, "#ffb368", x - spread, effect.y, spread * 2 + 1, 1);
        block2(ctx2, "#ffe9b1", x, effect.y - spread, 1, spread * 2 + 1);
      }
    }
    for (const toss of game2.throws) {
      const t = 1 - toss.time / toss.duration;
      const landing = toss.x - camera;
      const x = toss.fromX - camera + (toss.x - toss.fromX) * t;
      const y = toss.fromY + (toss.y - toss.fromY) * t - 96 * t * (1 - t);
      const warning = toss.acid ? "#c2df6d" : "#ad6655";
      block2(ctx2, warning, landing - 7, toss.y, 15, 1);
      block2(ctx2, warning, landing, toss.y - 3, 1, 7);
      block2(ctx2, "#272435", x - 3, y - 2, 7, 5);
      block2(ctx2, toss.acid ? "#b2dc59" : "#a28a7d", x - 2, y - 1, 4, 2);
    }
    if (target) {
      const hint = target.action ? "[" + keyLabel2 + "] " + target.label : target.label;
      const { x, y } = promptPosition ?? { x: game2.player.x - camera, y: game2.player.y - 42 };
      paintLabel(labels, hint, x, y, displayWidth2, scale, { prominent: true, detail: target.detail });
    } else if (nearest) {
      paintLabel(labels, nearest.value, nearest.x, nearest.y, displayWidth2, scale);
    }
    if (aim2 && game2.phase === "playing") {
      block2(ctx2, "#ffd49d", aim2.x - 5, aim2.y, 3, 1);
      block2(ctx2, "#ffd49d", aim2.x + 3, aim2.y, 3, 1);
      block2(ctx2, "#ffd49d", aim2.x, aim2.y - 5, 1, 3);
      block2(ctx2, "#ffd49d", aim2.x, aim2.y + 3, 1, 3);
    }
  }
  function paintLabel(ctx2, value, x, y, width, scale, { prominent = false, detail } = {}) {
    if (x < 0 || x > VIEW.width) return;
    const size = Math.max(prominent ? 13 : 10, Math.round(scale * (prominent ? 10 : 8)));
    const titleFont = `700 ${size}px system-ui, sans-serif`;
    const detailSize = Math.max(12, Math.round(scale * 8));
    const detailFont = `500 ${detailSize}px system-ui, sans-serif`;
    ctx2.font = titleFont;
    let textWidth = ctx2.measureText(value).width;
    if (detail) {
      ctx2.font = detailFont;
      textWidth = Math.max(textWidth, ctx2.measureText(detail).width);
    }
    const padding = prominent ? 7 : 4;
    const boxWidth = Math.min(width - 8, Math.ceil(textWidth) + padding * 2);
    const sideMargin = boxWidth / 2 + 4;
    const center = Math.min(width - sideMargin, Math.max(sideMargin, x * scale));
    const height = size + 6 + (detail ? detailSize + 4 : 0);
    const top = Math.round(y * scale) - height;
    ctx2.fillStyle = prominent ? "#151420f5" : "#16151fe6";
    ctx2.fillRect(Math.round(center - boxWidth / 2), top, boxWidth, height);
    ctx2.textAlign = "center";
    ctx2.textBaseline = "top";
    ctx2.font = titleFont;
    ctx2.fillStyle = "#fff3df";
    ctx2.fillText(value, center, top + 3, boxWidth - padding * 2);
    if (detail) {
      ctx2.font = detailFont;
      ctx2.fillStyle = "#e2dbe6";
      ctx2.fillText(detail, center, top + size + 7, boxWidth - padding * 2);
    }
  }

  // src/main.mjs
  var element = (id) => document.getElementById(id);
  var canvas = element("scene");
  var ctx = canvas.getContext("2d");
  var labelCanvas = element("scene-labels");
  var labelCtx = labelCanvas.getContext("2d");
  var powerUpStatus = element("power-up-status");
  var powerUpNotice = element("power-up-notice");
  var powerUpBadges = [...powerUpStatus.querySelectorAll(".power-up-timer")];
  var pause = element("pause-dialog");
  var controls = element("controls-dialog");
  var route = element("route-dialog");
  var primary = element("primary");
  var hotbar = element("hotbar");
  var storage = () => window.localStorage;
  var save = readSave(storage, stations.length);
  var needsHireSeed = !Number.isSafeInteger(save.inventory.hireSeed);
  save.inventory.hireSeed ??= Math.floor(Math.random() * 4294967296);
  save.inventory.lastHireStop ??= -1;
  save.inventory.ally ??= null;
  save.inventory.rescueRewards ??= [];
  save.inventory.rescueLosses ??= {};
  var pressed = /* @__PURE__ */ new Set();
  var actionNames = {
    up: "Move up",
    left: "Move left",
    down: "Move down",
    right: "Move right",
    attack: "Attack",
    reload: "Reload",
    interact: "Interact",
    slot1: "Slot 1",
    slot2: "Slot 2",
    slot3: "Slot 3",
    slot4: "Slot 4",
    slot5: "Slot 5"
  };
  var game = createGame(stations[save.unlocked], save.inventory);
  var aim = null;
  var pendingAttack = false;
  var rebinding = null;
  var currentOverlay = "start";
  var displayWidth = VIEW.width;
  function keyLabel(code) {
    const mouse = { Mouse0: "Left click", Mouse1: "Middle click", Mouse2: "Right click" };
    return mouse[code] ?? code.replace(/^Key|^Digit/, "").replace(/^Arrow/, "Arrow ");
  }
  function persist() {
    if (!writeSave(storage, save)) element("hints").dataset.unsaved = "true";
  }
  if (needsHireSeed) persist();
  function setOverlay(type) {
    currentOverlay = type;
    element("overlay").hidden = !type;
    hotbar.hidden = Boolean(type);
    if (!type) return;
    const messages = {
      start: ["SOUTHBOUND", "Battle on Broad", "Fight through 22 stations from Fern Rock to NRG.", save.unlocked || save.finished ? "Continue route" : "Start Game"],
      defeated: ["STATION FAILED", game.failure === "generator" ? "Generator lost" : "Overrun", game.failure === "generator" ? "Perks kept. Retry with your starting health, points and weapons." : "Perks lost. Retry with your health, points, and weapons from the start of the station.", "Retry station"],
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
    game = createGame(stations[index], save.inventory);
    pressed.clear();
    pendingAttack = false;
    aim = null;
    setOverlay(null);
    refreshHud();
    refreshHotbar();
    refreshPerks();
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
    const health = element("health");
    health.max = player.maxHealth;
    health.value = player.health;
    const healthValue = element("health-value");
    const healthText = `${player.health}/${player.maxHealth}`;
    if (healthValue.textContent !== healthText) healthValue.textContent = healthText;
    const weapon = equippedWeapon(player);
    const magazine = weaponAmmo(player, weapon);
    const ammo = element("ammo");
    const weaponName = player.upgrades.has(weapon?.id) ? weapon.name + " \xD72" : weapon?.name;
    const ammoText = !magazine ? weaponName ?? "Empty slot" : `${weaponName} \xB7 ${magazine.reload ? "Reloading\u2026" : `${magazine.rounds}/${magazine.capacity}`} \xB7 ${magazine.reserve} reserve`;
    if (ammo.textContent !== ammoText) ammo.textContent = ammoText;
    const points = element("points");
    const pointsText = `${game.points.toLocaleString()} PT`;
    if (points.textContent !== pointsText) points.textContent = pointsText;
    const allyStatus = element("ally-status");
    if (game.ally) {
      const allyText = `${game.ally.role.name} \xB7 ${Math.ceil(game.ally.hp)}/${game.ally.maxHp} HP`;
      if (allyStatus.textContent !== allyText) allyStatus.textContent = allyText;
      allyStatus.hidden = false;
    } else allyStatus.hidden = true;
    const notice = element("shop-notice");
    const noticeText = game.shopNotice?.expires > game.time ? game.shopNotice.message : "";
    if (notice.textContent !== noticeText) notice.textContent = noticeText;
    refreshPowerUps();
  }
  function refreshPowerUps() {
    const active = game.phase === "playing";
    const notice = game.powerUpNotice;
    const noticeText = active && notice?.expires > game.time ? powerUps[notice.kind].name : "";
    if (powerUpNotice.textContent !== noticeText) powerUpNotice.textContent = noticeText;
    powerUpNotice.hidden = !noticeText;
    for (const badge of powerUpBadges) {
      const seconds = Math.ceil(game.powerUpTimers[badge.dataset.powerUp] - game.time);
      badge.hidden = !active || seconds <= 0;
      const count = badge.lastElementChild;
      if (!badge.hidden && count.textContent !== `${seconds}s`) count.textContent = `${seconds}s`;
    }
    powerUpStatus.hidden = powerUpNotice.hidden && powerUpBadges.every((badge) => badge.hidden);
  }
  function refreshPerks() {
    const list = element("active-perks");
    list.replaceChildren(...[...game.player.perks].map((id) => {
      const { name, color, light, effect } = perks[id];
      const item = document.createElement("li");
      item.textContent = name;
      item.title = effect;
      item.style.setProperty("--perk-edge", color);
      item.style.color = light;
      return item;
    }));
    list.hidden = !list.children.length;
  }
  function refreshHotbar() {
    if (!hotbar.children.length) {
      game.player.loadout.forEach((_, slot) => {
        const button = document.createElement("button");
        const icon = document.createElement("canvas");
        icon.width = 34;
        icon.height = 24;
        icon.className = "item-icon";
        icon.setAttribute("aria-hidden", "true");
        const key = document.createElement("span");
        key.className = "item-key";
        key.setAttribute("aria-hidden", "true");
        const tooltip = document.createElement("span");
        tooltip.className = "item-tooltip";
        tooltip.setAttribute("aria-hidden", "true");
        button.append(icon, key, tooltip);
        button.addEventListener("click", () => selectSlot(slot));
        hotbar.append(button);
      });
    }
    [...hotbar.children].forEach((button, slot) => {
      const id = game.player.loadout[slot];
      const weapon = getWeapon(id);
      const name = weapon ? weapon.name + (game.player.upgrades.has(id) ? " \xB7 2\xD7" : "") : "Empty slot";
      const icon = button.querySelector("canvas");
      const iconContext = icon.getContext("2d");
      iconContext.clearRect(0, 0, icon.width, icon.height);
      paintItem(iconContext, weapon, icon.width / 2, icon.height / 2, icon.width, icon.height);
      const key = keyLabel(save.bindings["slot" + (slot + 1)]);
      button.setAttribute("aria-label", `Slot ${slot + 1}, ${name}, ${key}`);
      button.querySelector(".item-tooltip").textContent = name;
      button.querySelector(".item-key").textContent = key;
      button.setAttribute("aria-pressed", String(game.player.slot === slot));
    });
    const move2 = ["up", "left", "down", "right"].map((key) => keyLabel(save.bindings[key])).join(" / ");
    const hints = element("hints");
    const warning = hints.dataset.unsaved ? " \xB7 Browser storage unavailable" : "";
    hints.textContent = `${move2} Move \xB7 ${keyLabel(save.bindings.attack)} Attack \xB7 ${keyLabel(save.bindings.reload)} Reload \xB7 ${keyLabel(save.bindings.interact)} Interact \xB7 Esc Pause${warning}`;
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
      if (index <= save.unlocked && hasUpgrade(index, save.inventory.hireSeed)) button.textContent += " \xB7 Upgrade";
      button.title = station.anchor;
      button.disabled = index > save.unlocked || !currentOverlay && game.time < game.shops.box?.readyAt;
      button.addEventListener("click", () => {
        route.close();
        if (!currentOverlay && game.phase === "playing") checkpointInventory();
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
      const label = document.createElement("span");
      label.textContent = name;
      const button = document.createElement("button");
      button.textContent = keyLabel(save.bindings[action]);
      button.setAttribute("aria-label", name + ", " + button.textContent);
      button.addEventListener("click", () => {
        rebinding = action;
        element("binding-message").textContent = "Waiting for input for " + name.toLowerCase() + "\u2026";
      });
      return [label, button];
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
  function openPause() {
    const { station, player, kills, points } = game;
    pressed.clear();
    pendingAttack = false;
    element("pause-station").textContent = `Stop ${station.index + 1} \xB7 ${station.name}`;
    element("pause-objective").textContent = objectiveText(game);
    element("pause-kills").textContent = kills.toLocaleString();
    element("pause-points").textContent = points.toLocaleString();
    element("pause-health").textContent = `${player.health}/${player.maxHealth}`;
    pause.showModal();
  }
  function gameplayActive() {
    return !currentOverlay && !pause.open && !controls.open && !route.open;
  }
  function inputDown(code, repeat = false) {
    if (!gameplayActive()) return false;
    const action = Object.keys(actionNames).find((key) => save.bindings[key] === code);
    if (!action) return false;
    pressed.add(code);
    if (!repeat && action === "attack") pendingAttack = true;
    if (!repeat && action === "reload") {
      reloadWeapon(game);
      settleLevel();
      if (game.phase === "defeated") refreshHud();
    }
    if (!repeat && action === "interact") {
      interact(game);
      refreshHotbar();
      refreshPerks();
      if (game.phase === "cleared") settleLevel();
    }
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
    if (event.code === "Escape") {
      if (event.repeat || controls.open || route.open || !currentOverlay) event.preventDefault();
      if (event.repeat) return;
      if (controls.open) {
        if (rebinding) bind(event.code);
        else controls.close();
      } else if (route.open) route.close();
      else if (pause.open) pause.close();
      else if (!currentOverlay) openPause();
      return;
    }
    if (controls.open && rebinding) {
      event.preventDefault();
      if (!event.repeat) bind(event.code);
      return;
    }
    if (hotbar.contains(event.target) && ["Tab", "Enter", "Space"].includes(event.code)) return;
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
  element("keybinds-button").addEventListener("click", openControls);
  element("pause-keybinds-button").addEventListener("click", openControls);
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
  function checkpointInventory() {
    save.inventory = {
      points: game.points,
      health: game.player.health,
      loadout: [...game.player.loadout],
      perks: [...game.player.perks],
      upgrades: [...game.player.upgrades],
      hireSeed: save.inventory.hireSeed,
      lastHireStop: game.lastHireStop,
      ally: game.ally ? { id: game.ally.id, hp: Math.ceil(game.ally.hp) } : null,
      rescueRewards: [...game.rescueRewards],
      rescueLosses: save.inventory.rescueLosses
    };
    persist();
  }
  function settleLevel() {
    if (game.rescueFailed) {
      const stop = game.station.index;
      const lostIds = game.survivors.filter(({ hp }) => hp === 0).map(({ id }) => id);
      if (lostIds.length > (save.inventory.rescueLosses[stop]?.length ?? 0)) {
        save.inventory.rescueLosses[stop] = lostIds;
        persist();
      }
    }
    if (game.phase === "defeated") {
      save.inventory.perks = [...game.player.perks];
      save.inventory.health = Math.min(save.inventory.health ?? 100, game.player.maxHealth);
      persist();
      refreshPerks();
      setOverlay("defeated");
    }
    if (game.phase !== "cleared") return;
    const next = game.station.index + 1;
    save.unlocked = Math.max(save.unlocked, Math.min(next, stations.length - 1));
    if (next === stations.length) save.finished = true;
    checkpointInventory();
    refreshHotbar();
    setOverlay(next === stations.length ? "won" : "cleared");
  }
  function resizeLabels() {
    const { width, height } = canvas.getBoundingClientRect();
    if (!width || !height) return;
    const ratio = window.devicePixelRatio;
    const pixelsWide = Math.round(width * ratio);
    const pixelsHigh = Math.round(height * ratio);
    if (labelCanvas.width !== pixelsWide || labelCanvas.height !== pixelsHigh) {
      labelCanvas.width = pixelsWide;
      labelCanvas.height = pixelsHigh;
    }
    labelCtx.setTransform(pixelsWide / width, 0, 0, pixelsHigh / height, 0, 0);
    displayWidth = width;
  }
  var last = performance.now();
  function frame(now) {
    const dt = Math.min((now - last) / 1e3, 0.05);
    last = now;
    if (gameplayActive()) {
      const held = (action) => Number(pressed.has(save.bindings[action]));
      const player = game.player;
      update(game, dt, {
        x: held("right") - held("left"),
        y: held("down") - held("up"),
        attack: pendingAttack || held("attack"),
        aim: aim ?? { x: player.x - game.camera + Math.cos(player.angle) * 80, y: player.y - 12 + Math.sin(player.angle) * 80 }
      });
      pendingAttack = false;
      refreshHud();
      settleLevel();
    }
    draw(ctx, labelCtx, displayWidth, game, gameplayActive() ? aim : null, keyLabel(save.bindings.interact));
    requestAnimationFrame(frame);
  }
  async function boot() {
    try {
      await Promise.all([loadCharacterSprites(), loadPlayerSprite(), loadWeaponSprites()]);
    } catch (error) {
      console.error(error);
      element("overlay-text").textContent = "Could not load the game art. Check that the assets folder is beside index.html and reload.";
      return;
    }
    ctx.imageSmoothingEnabled = false;
    for (const badge of powerUpBadges) paintPowerUpIcon(badge.querySelector("canvas").getContext("2d"), badge.dataset.powerUp);
    resizeLabels();
    new ResizeObserver(resizeLabels).observe(canvas);
    window.addEventListener("resize", resizeLabels);
    refreshHud();
    refreshHotbar();
    refreshPerks();
    setOverlay("start");
    requestAnimationFrame(frame);
  }
  boot();
})();

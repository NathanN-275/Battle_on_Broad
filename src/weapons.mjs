// The atlas places the muzzle or blade tip on the left, at the start of each cell.
const categories = [
  {
    name: 'Throwables', column: 0, style: { cooldown: .72, rounds: 3, reloadTime: 1.3, range: 145, speed: 180, damage: 2, blast: 29, throwable: true },
    variants: [
      ['Frag Grenade', 0, 6, 6], ['Canister Grenade', 1, 6, 7], ['Green Canister', 2, 6, 7],
      ['Red Grenade', 3, 6, 7], ['Incendiary Bottle', 4, 6, 9], ['Disc Charge', 5, 10, 7],
    ],
  },
  {
    name: 'Melee', column: 0, style: { cooldown: .42, damage: 2, reach: 44 },
    variants: [
      ['Knife', 8, 4, 10], ['Combat Knife', 9, 6, 11], ['Shovel', 10, 33, 9], ['Fire Axe', 11, 31, 12, { damage: 3 }],
      ['Sledgehammer', 12, 36, 10, { damage: 3 }], ['Machete', 13, 39, 5], ['Sword', 14, 37, 4, { damage: 3 }],
      ['Blue Energy Blade', 15, 38, 5, { damage: 3 }], ['Red Energy Blade', 16, 38, 5, { damage: 3 }], ['Green Energy Blade', 17, 38, 5, { damage: 3 }],
      ['Gold Energy Blade', 18, 38, 5, { damage: 3 }], ['Double Energy Blade', 19, 70, 5, { damage: 3 }],
    ],
  },
  {
    name: 'Handguns', column: 1, style: { cooldown: .27, rounds: 10, reloadTime: .85, range: 335, speed: 275, damage: 1 },
    variants: [
      ['Wood-Grip Pistol', 0, 8, 6], ['Pistol', 1, 8, 7], ['Long-Slide Pistol', 2, 13, 6], ['Compact Pistol', 3, 8, 6],
      ['Full-Size Pistol', 4, 11, 7], ['Heavy Pistol', 5, 13, 8, { damage: 2 }], ['Long-Barrel Revolver', 6, 14, 7, { damage: 2 }],
      ['Service Revolver', 7, 11, 8, { damage: 2 }], ['Auto Pistol', 8, 9, 8], ['Flare Pistol', 9, 8, 7],
      ['Lever Pistol', 10, 21, 7], ['Suppressed Pistol', 11, 18, 9], ['Machine Pistol', 12, 18, 12],
    ],
  },
  {
    name: 'Submachine guns', column: 2, style: { cooldown: .15, rounds: 18, reloadTime: 1.15, range: 235, speed: 320, damage: 1 },
    label: 'SMG', sizes: '24x10 15x15 24x15 19x14 18x13 31x9 25x12 28x12 27x15 28x14 25x9 30x14 28x10 30x10',
  },
  {
    name: 'Shotguns', column: 3, style: { cooldown: .62, rounds: 5, reloadTime: 1.3, range: 140, speed: 275, damage: 1, pellets: 3 },
    label: 'Shotgun', sizes: '21x9 39x9 35x8 35x7 28x9 37x8 35x7 29x9 28x11 25x11 28x14',
  },
  {
    name: 'Assault rifles', column: 4, style: { cooldown: .36, rounds: 12, reloadTime: 1.25, range: 360, speed: 380, damage: 2 },
    label: 'Assault Rifle', sizes: '31x12 30x12 37x10 34x10 31x12 33x13 36x17 33x15 32x9 36x10 38x12 41x16 38x10 39x10 44x10 36x10 29x13',
  },
  {
    name: 'Single-shot rifles', column: 5, style: { cooldown: .68, rounds: 6, reloadTime: 1.45, range: 435, speed: 480, damage: 4 },
    label: 'Single-Shot Rifle', sizes: '35x8 39x8 39x8 45x9 46x8 39x12 45x13 45x12 40x10 41x10 43x15 35x12 33x11 42x9',
  },
  {
    name: 'Machine guns', column: 6, style: { cooldown: .13, rounds: 28, reloadTime: 2.45, range: 330, speed: 360, damage: 1 },
    label: 'Machine Gun', sizes: '33x11 39x13 41x11 41x13 46x15 47x13 44x12 45x11 38x15',
  },
  {
    name: 'Launchers', column: 7, style: { cooldown: .9, rounds: 2, reloadTime: 2, range: 230, speed: 180, damage: 3, blast: 27 },
    variants: [
      ['Drum Launcher', 0, 33, 12], ['Rocket Launcher', 1, 47, 11], ['Tube Launcher', 2, 39, 13],
      ['Shoulder Launcher', 3, 38, 12], ['Heavy Launcher', 4, 32, 24],
    ],
  },
  {
    name: 'Special weapons', column: 8, style: { cooldown: .43, rounds: 8, reloadTime: 1.6, range: 220, speed: 320, damage: 2 },
    variants: [
      ['Flame Gun', 0, 36, 18, { range: 85, cooldown: .18 }], ['Heavy Blaster', 1, 36, 12],
      ['Chainsaw', 2, 36, 13, { rounds: 0, reach: 25, cooldown: .25, damage: 3 }],
      ['Rotary Gun', 3, 37, 24, { rounds: 28, cooldown: .15, damage: 1 }],
      ['Tripod Launcher', 4, 24, 24, { rounds: 2, blast: 27, cooldown: .9, speed: 180 }],
    ],
  },
];

function atlasVariants(category) {
  return category.variants ?? category.sizes.split(' ').map((size, row) => {
    const [width, height] = size.split('x').map(Number);
    return [`${category.label} ${row + 1}`, row, width, height];
  });
}

export const weaponGroups = categories.map((category) => ({
  name: category.name,
  weapons: atlasVariants(category).map(([name, row, width, height, stats]) => {
    const id = name.toLowerCase().replaceAll(' ', '-');
    const sprite = {
      x: category.column * 48 + Number(category.column === 7 && row === 4),
      y: row * 24 + Number(category.column === 0 && row === 5), width, height,
      vertical: category.column === 0 && (row === 8 || row === 9),
    };
    return { id, name, sprite, ...category.style, ...stats };
  }),
}));

export const arsenal = weaponGroups.flatMap(({ weapons }) => weapons);
const weaponsById = new Map(arsenal.map((weapon) => [weapon.id, weapon]));
export const defaultLoadout = Object.freeze(['pistol', 'machete', '', '', '']);
export const getWeapon = (id) => weaponsById.get(id);
export const equippedWeapon = (player) => getWeapon(player.loadout[player.slot]);

export function readLoadout(saved) {
  return defaultLoadout.map((id, slot) => saved?.[slot] === '' || getWeapon(saved?.[slot]) ? saved[slot] : id);
}

export function muzzleOffset(weapon) {
  return Math.max(10, Math.min(25, Math.round(weapon.sprite.width * .6)));
}

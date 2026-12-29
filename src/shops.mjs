import { weaponGroups } from './weapons.mjs';
import { PERK_PRICE } from './perks.mjs';
import { allyRoleForStation, mix32 } from './allies.mjs';

export const BOX_PRICE = 950;
export const ALLY_PRICE = 1_500;
const WALL_Y = 147;
const mysteryBoxStops = new Set([5, 9, 15, 20]);
const hireStops = new Set([5, 10, 15, 20]);
const perkLineup = [
  ['iron', 'quick'], ['twin'], ['cherry'], ['scavenger'], ['reserve', 'iron'], ['quick'],
  ['twin', 'cherry'], ['scavenger'], ['reserve'], ['iron'], ['quick', 'twin'], ['cherry'],
  ['scavenger', 'reserve'], ['iron'], ['quick', 'cherry'], ['twin'], ['scavenger'], ['reserve', 'iron'],
  ['quick'], ['cherry', 'twin'], ['scavenger'], ['reserve', 'iron'],
];

const wallGroups = [
  [1, 500], [2, 500], [3, 750], [4, 1_000], [5, 1_000], [6, 1_250], [7, 1_500],
].map(([group, price]) => weaponGroups[group].weapons.map((weapon) => ({ weapon, price })));

export function hasUpgrade(index, seed = 0) {
  let stop = 5;
  while (stop < index + 1) stop += 4 + mix32(seed ^ stop) % 3;
  return stop === index + 1;
}

export function stationShops({ index, width, objective }, inventory = {}) {
  const primary = wallGroups[2 + index % 5];
  const secondary = wallGroups[index % 2];
  return {
    upgrade: hasUpgrade(index, inventory.hireSeed) ? { x: 220, y: 252, price: 2500 } : null,
    defenses: objective?.type === 'defend' ? [
      { name: 'Turret', x: objective.x - 48, y: objective.y, price: 1500, maxHp: 100, hp: null, fireCooldown: 0,
        role: { range: 165, projectileSpeed: 340, fireInterval: .55, damage: 2, pellets: 1, spread: 0 } },
      { name: 'Barrier', x: objective.x + 48, y: objective.y, price: 500, maxHp: 150, hp: null },
    ] : [],
    health: { x: 220, y: WALL_Y, heal: 50, price: 250 },
    wall: [
      { ...primary[Math.floor(index / 5) % primary.length], x: 88, y: WALL_Y },
      { ...secondary[Math.floor(index / 2) % secondary.length], x: width - 92, y: WALL_Y },
    ],
    box: mysteryBoxStops.has(index + 1)
      ? { x: 103, y: 222, price: BOX_PRICE, reward: null, readyAt: 0 }
      : null,
    hire: hireStops.has(index + 1)
      ? { role: allyRoleForStation(inventory.hireSeed ?? 0, index), price: ALLY_PRICE, x: Math.round(width * .68), y: WALL_Y }
      : null,
    perks: (perkLineup[index] ?? perkLineup[0]).map((perk, slot) => ({
      perk, price: PERK_PRICE, x: slot ? width / 2 : 146, y: WALL_Y,
    })),
  };
}

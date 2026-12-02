import { weaponGroups } from './weapons.mjs';
import { PERK_PRICE } from './perks.mjs';

export const BOX_PRICE = 950;
const WALL_Y = 147;
const mysteryBoxStops = new Set([5, 9, 15, 20]);
const perkLineup = [
  ['iron', 'quick'], ['twin'], ['cherry'], ['scavenger'], ['reserve', 'iron'], ['quick'],
  ['twin', 'cherry'], ['scavenger'], ['reserve'], ['iron'], ['quick', 'twin'], ['cherry'],
  ['scavenger', 'reserve'], ['iron'], ['quick', 'cherry'], ['twin'], ['scavenger'], ['reserve', 'iron'],
  ['quick'], ['cherry', 'twin'], ['scavenger'], ['reserve', 'iron'],
];

const wallGroups = [
  [1, 500], [2, 500], [3, 750], [4, 1_000], [5, 1_000], [6, 1_250], [7, 1_500],
].map(([group, price]) => weaponGroups[group].weapons.map((weapon) => ({ weapon, price })));

export function stationShops({ index, width }) {
  const primary = wallGroups[2 + index % 5];
  const secondary = wallGroups[index % 2];
  return {
    wall: [
      { ...primary[Math.floor(index / 5) % primary.length], x: 88, y: WALL_Y },
      { ...secondary[Math.floor(index / 2) % secondary.length], x: width - 92, y: WALL_Y },
    ],
    box: mysteryBoxStops.has(index + 1)
      ? { x: 103, y: 222, price: BOX_PRICE, reward: null, revealedUntil: 0 }
      : null,
    perks: (perkLineup[index] ?? perkLineup[0]).map((perk, slot) => ({
      perk, price: PERK_PRICE, x: slot ? width / 2 : 146, y: WALL_Y,
    })),
  };
}

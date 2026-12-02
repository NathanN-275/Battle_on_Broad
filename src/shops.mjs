import { weaponGroups } from './weapons.mjs';

export const BOX_PRICE = 950;
const mysteryBoxStops = new Set([5, 9, 15, 20]);

const wallGroups = [
  [1, 500], [2, 500], [3, 750], [4, 1_000], [5, 1_000], [6, 1_250], [7, 1_500],
].map(([group, price]) => weaponGroups[group].weapons.map((weapon) => ({ weapon, price })));

export function stationShops({ index, width }) {
  const primary = wallGroups[2 + index % 5];
  const secondary = wallGroups[index % 2];
  return {
    wall: [
      { ...primary[Math.floor(index / 5) % primary.length], x: 88, y: 147 },
      { ...secondary[Math.floor(index / 2) % secondary.length], x: width - 92, y: 147 },
    ],
    box: mysteryBoxStops.has(index + 1)
      ? { x: 103, y: 222, price: BOX_PRICE, reward: null, revealedUntil: 0 }
      : null,
  };
}

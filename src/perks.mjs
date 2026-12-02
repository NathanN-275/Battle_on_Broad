export const PERK_PRICE = 1_200;

export const perks = {
  iron: { name: 'Iron Tonic', color: '#bd464b', light: '#ffd2b9', effect: '+50 max health' },
  quick: { name: 'Quick Fizz', color: '#378658', light: '#cbf197', effect: '35% shorter reloads' },
  twin: { name: 'Twin Shot', color: '#d78630', light: '#ffe2a2', effect: 'Faster fire and doubled bullet damage' },
  cherry: { name: 'Cherry Circuit', color: '#3378a6', light: '#ffc1df', effect: 'Reloads shock nearby zombies' },
  scavenger: { name: 'Scavenger Brew', color: '#6b733d', light: '#def18f', effect: 'Kills can drop points or ammo' },
  reserve: { name: 'Reserve Runner', color: '#9b693f', light: '#ffe0a5', effect: 'Larger reserves and holstered reloads' },
};

export function readPerks(saved) {
  return Array.isArray(saved) ? [...new Set(saved.filter((id) => typeof id === 'string' && Object.hasOwn(perks, id)))] : [];
}

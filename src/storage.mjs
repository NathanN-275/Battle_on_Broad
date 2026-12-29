import { readLoadout } from './weapons.mjs';
import { readPerks } from './perks.mjs';
import { allyRolesById } from './allies.mjs';

const storageKey = 'battle-on-broad.v1';
const readAlly = (value) => {
  const role = allyRolesById.get(value?.id);
  if (!role || !Number.isFinite(value?.hp) || value.hp <= 0) return null;
  return { id: role.id, hp: Math.max(1, Math.min(role.hp, Math.floor(value.hp))) };
};

export const defaults = Object.freeze({
  up: 'KeyW', left: 'KeyA', down: 'KeyS', right: 'KeyD', attack: 'Mouse0', interact: 'KeyE', reload: 'KeyR',
  slot1: 'Digit1', slot2: 'Digit2', slot3: 'Digit3', slot4: 'Digit4', slot5: 'Digit5',
});

export function readSave(storage, stationCount) {
  try {
    const save = JSON.parse(storage().getItem(storageKey));
    const unlocked = Number.isInteger(save?.unlocked) ? Math.max(0, Math.min(stationCount - 1, save.unlocked)) : 0;
    const keys = Object.keys(defaults);
    const saved = { ...save?.bindings };
    if (saved.reload === undefined) {
      const used = new Set(Object.values(saved));
      saved.reload = [defaults.reload, ...'FGHJKLUXCVB'.split('').map((letter) => 'Key' + letter)]
        .find((code) => !used.has(code));
    }
    const values = keys.map((key) => saved[key]);
    const valid = values.every((value) => typeof value === 'string' && value.length > 0 && value !== 'Escape')
      && new Set(values).size === keys.length;
    const bindings = valid ? Object.fromEntries(keys.map((key, index) => [key, values[index]])) : { ...defaults };
    const points = Number.isSafeInteger(save?.inventory?.points) ? Math.max(0, save.inventory.points) : 0;
    const inventory = { points, loadout: readLoadout(save?.inventory?.loadout), perks: readPerks(save?.inventory?.perks) };
    if (Array.isArray(save?.inventory?.upgrades)) {
      inventory.upgrades = inventory.loadout.filter((id) => id && save.inventory.upgrades.includes(id));
    }
    if (Number.isSafeInteger(save?.inventory?.health) && save.inventory.health > 0) inventory.health = save.inventory.health;
    if (Number.isSafeInteger(save?.inventory?.hireSeed)) inventory.hireSeed = save.inventory.hireSeed >>> 0;
    if (Number.isInteger(save?.inventory?.lastHireStop)) inventory.lastHireStop = Math.max(-1, Math.min(stationCount - 1, save.inventory.lastHireStop));
    if (Object.hasOwn(save?.inventory ?? {}, 'ally')) inventory.ally = readAlly(save.inventory.ally);
    if (Array.isArray(save?.inventory?.rescueRewards)) {
      inventory.rescueRewards = [...new Set(save.inventory.rescueRewards.filter((index) =>
        Number.isInteger(index) && index >= 0 && index < stationCount))];
    }
    const losses = save?.inventory?.rescueLosses;
    if (losses && typeof losses === 'object' && !Array.isArray(losses)) {
      inventory.rescueLosses = {};
      for (const [key, ids] of Object.entries(losses)) {
        const index = Number(key);
        if (String(index) !== key || !Number.isInteger(index) || index < 0 || index >= stationCount || !Array.isArray(ids)) continue;
        const validIds = [...new Set(ids.filter((id) => id === 0 || id === 1))];
        if (validIds.length) inventory.rescueLosses[index] = validIds;
      }
    }
    return { unlocked, finished: unlocked === stationCount - 1 && save?.finished === true, bindings, inventory };
  } catch {
    return { unlocked: 0, finished: false, bindings: { ...defaults }, inventory: { points: 0, loadout: readLoadout(), perks: [] } };
  }
}

export function writeSave(storage, save) {
  try {
    storage().setItem(storageKey, JSON.stringify(save));
    return true;
  } catch {
    return false;
  }
}

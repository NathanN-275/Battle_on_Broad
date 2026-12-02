import { readLoadout } from './weapons.mjs';
import { readPerks } from './perks.mjs';

const storageKey = 'battle-on-broad.v1';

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

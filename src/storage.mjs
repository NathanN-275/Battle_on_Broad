const storageKey = 'battle-on-broad.v1';

export const defaults = Object.freeze({
  up: 'KeyW', left: 'KeyA', down: 'KeyS', right: 'KeyD', attack: 'Mouse0', interact: 'KeyE',
  slot1: 'Digit1', slot2: 'Digit2', slot3: 'Digit3', slot4: 'Digit4', slot5: 'Digit5',
});

export function readSave(storage, stationCount) {
  try {
    const save = JSON.parse(storage().getItem(storageKey));
    const unlocked = Number.isInteger(save?.unlocked) ? Math.max(0, Math.min(stationCount - 1, save.unlocked)) : 0;
    const keys = Object.keys(defaults);
    const values = keys.map((key) => save?.bindings?.[key]);
    const valid = values.every((value) => typeof value === 'string' && value.length > 0 && value !== 'Escape')
      && new Set(values).size === keys.length;
    const bindings = valid ? Object.fromEntries(keys.map((key, index) => [key, values[index]])) : { ...defaults };
    return { unlocked, finished: unlocked === stationCount - 1 && save?.finished === true, bindings };
  } catch {
    return { unlocked: 0, finished: false, bindings: { ...defaults } };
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

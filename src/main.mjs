import { stations } from './stations.mjs';
import { VIEW, createGame, interact, objectiveText, reloadWeapon, update, weaponAmmo } from './game.mjs';
import { defaults, readSave, writeSave } from './storage.mjs';
import { draw, paintPowerUpIcon } from './art.mjs';
import { loadWeaponSprites, paintItem } from './items.mjs';
import { loadCharacterSprites } from './character-sprites.mjs';
import { loadPlayerSprite } from './player-art.mjs';
import { hasUpgrade } from './shops.mjs';
import { equippedWeapon, getWeapon } from './weapons.mjs';
import { perks } from './perks.mjs';
import { powerUps } from './power-ups.mjs';

const element = (id) => document.getElementById(id);
const canvas = element('scene');
const ctx = canvas.getContext('2d');
const labelCanvas = element('scene-labels');
const labelCtx = labelCanvas.getContext('2d');
const powerUpStatus = element('power-up-status');
const powerUpNotice = element('power-up-notice');
const powerUpBadges = [...powerUpStatus.querySelectorAll('.power-up-timer')];
const pause = element('pause-dialog');
const controls = element('controls-dialog');
const route = element('route-dialog');
const primary = element('primary');
const hotbar = element('hotbar');
const storage = () => window.localStorage;
const save = readSave(storage, stations.length);
const needsHireSeed = !Number.isSafeInteger(save.inventory.hireSeed);
save.inventory.hireSeed ??= Math.floor(Math.random() * 0x1_0000_0000);
save.inventory.lastHireStop ??= -1;
save.inventory.ally ??= null;
save.inventory.rescueRewards ??= [];
save.inventory.rescueLosses ??= {};
const pressed = new Set();
const actionNames = {
  up: 'Move up', left: 'Move left', down: 'Move down', right: 'Move right',
  attack: 'Attack', reload: 'Reload', interact: 'Interact',
  slot1: 'Slot 1', slot2: 'Slot 2', slot3: 'Slot 3', slot4: 'Slot 4', slot5: 'Slot 5',
};
let game = createGame(stations[save.unlocked], save.inventory);
let aim = null;
let pendingAttack = false;
let rebinding = null;
let currentOverlay = 'start';
let displayWidth = VIEW.width;

function keyLabel(code) {
  const mouse = { Mouse0: 'Left click', Mouse1: 'Middle click', Mouse2: 'Right click' };
  return mouse[code] ?? code.replace(/^Key|^Digit/, '').replace(/^Arrow/, 'Arrow ');
}

function persist() {
  if (!writeSave(storage, save)) element('hints').dataset.unsaved = 'true';
}

if (needsHireSeed) persist();

function setOverlay(type) {
  currentOverlay = type;
  element('overlay').hidden = !type;
  hotbar.hidden = Boolean(type);
  if (!type) return;
  const messages = {
    start: ['SOUTHBOUND', 'Battle on Broad', 'Fight through 22 stations from Fern Rock to NRG.', save.unlocked || save.finished ? 'Continue route' : 'Start Game'],
    defeated: ['STATION FAILED', game.failure === 'generator' ? 'Generator lost' : 'Overrun', game.failure === 'generator' ? 'Perks kept. Retry with your starting health, points and weapons.' : 'Perks lost. Retry with your health, points, and weapons from the start of the station.', 'Retry station'],
    cleared: ['STATION CLEARED', game.station.name, 'The southbound route is open.', 'Next station'],
    won: ['NRG STATION', 'Route complete', 'You made it through all 22 stops.', 'View route map'],
  };
  const [kicker, title, message, button] = messages[type];
  element('overlay-kicker').textContent = kicker;
  element('overlay-title').textContent = title;
  element('overlay-text').textContent = message;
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
  element('stop-number').textContent = `STOP ${String(station.index + 1).padStart(2, '0')} / ${stations.length}`;
  const stationLabel = element('station');
  stationLabel.textContent = station.name;
  stationLabel.title = station.anchor;
  if (element('landmark').textContent !== station.anchor) element('landmark').textContent = station.anchor;
  const text = objectiveText(game);
  if (element('objective').textContent !== text) element('objective').textContent = text;
  const health = element('health');
  health.max = player.maxHealth;
  health.value = player.health;
  const healthValue = element('health-value');
  const healthText = `${player.health}/${player.maxHealth}`;
  if (healthValue.textContent !== healthText) healthValue.textContent = healthText;
  const weapon = equippedWeapon(player);
  const magazine = weaponAmmo(player, weapon);
  const ammo = element('ammo');
  const weaponName = player.upgrades.has(weapon?.id) ? weapon.name + ' ×2' : weapon?.name;
  const ammoText = !magazine ? weaponName ?? 'Empty slot'
    : `${weaponName} · ${magazine.reload ? 'Reloading…' : `${magazine.rounds}/${magazine.capacity}`} · ${magazine.reserve} reserve`;
  if (ammo.textContent !== ammoText) ammo.textContent = ammoText;
  const points = element('points');
  const pointsText = `${game.points.toLocaleString()} PT`;
  if (points.textContent !== pointsText) points.textContent = pointsText;
  const allyStatus = element('ally-status');
  if (game.ally) {
    const allyText = `${game.ally.role.name} · ${Math.ceil(game.ally.hp)}/${game.ally.maxHp} HP`;
    if (allyStatus.textContent !== allyText) allyStatus.textContent = allyText;
    allyStatus.hidden = false;
  } else allyStatus.hidden = true;
  const notice = element('shop-notice');
  const noticeText = game.shopNotice?.expires > game.time ? game.shopNotice.message : '';
  if (notice.textContent !== noticeText) notice.textContent = noticeText;
  refreshPowerUps();
}

function refreshPowerUps() {
  const active = game.phase === 'playing';
  const notice = game.powerUpNotice;
  const noticeText = active && notice?.expires > game.time ? powerUps[notice.kind].name : '';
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
  const list = element('active-perks');
  list.replaceChildren(...[...game.player.perks].map((id) => {
    const { name, color, light, effect } = perks[id];
    const item = document.createElement('li');
    item.textContent = name;
    item.title = effect;
    item.style.setProperty('--perk-edge', color);
    item.style.color = light;
    return item;
  }));
  list.hidden = !list.children.length;
}

function refreshHotbar() {
  if (!hotbar.children.length) {
    game.player.loadout.forEach((_, slot) => {
      const button = document.createElement('button');
      const icon = document.createElement('canvas');
      icon.width = 34;
      icon.height = 24;
      icon.className = 'item-icon';
      icon.setAttribute('aria-hidden', 'true');
      const key = document.createElement('span');
      key.className = 'item-key';
      key.setAttribute('aria-hidden', 'true');
      const tooltip = document.createElement('span');
      tooltip.className = 'item-tooltip';
      tooltip.setAttribute('aria-hidden', 'true');
      button.append(icon, key, tooltip);
      button.addEventListener('click', () => selectSlot(slot));
      hotbar.append(button);
    });
  }
  [...hotbar.children].forEach((button, slot) => {
    const id = game.player.loadout[slot];
    const weapon = getWeapon(id);
    const name = weapon ? weapon.name + (game.player.upgrades.has(id) ? ' · 2×' : '') : 'Empty slot';
    const icon = button.querySelector('canvas');
    const iconContext = icon.getContext('2d');
    iconContext.clearRect(0, 0, icon.width, icon.height);
    paintItem(iconContext, weapon, icon.width / 2, icon.height / 2, icon.width, icon.height);
    const key = keyLabel(save.bindings['slot' + (slot + 1)]);
    button.setAttribute('aria-label', `Slot ${slot + 1}, ${name}, ${key}`);
    button.querySelector('.item-tooltip').textContent = name;
    button.querySelector('.item-key').textContent = key;
    button.setAttribute('aria-pressed', String(game.player.slot === slot));
  });
  const move = ['up', 'left', 'down', 'right'].map((key) => keyLabel(save.bindings[key])).join(' / ');
  const hints = element('hints');
  const warning = hints.dataset.unsaved ? ' · Browser storage unavailable' : '';
  hints.textContent = `${move} Move · ${keyLabel(save.bindings.attack)} Attack · ${keyLabel(save.bindings.reload)} Reload · ${keyLabel(save.bindings.interact)} Interact · Esc Pause${warning}`;
}

function selectSlot(slot) {
  game.player.slot = slot;
  refreshHotbar();
}

function openRoute() {
  const list = element('route-list');
  list.replaceChildren(...stations.map((station, index) => {
    const item = document.createElement('li');
    const button = document.createElement('button');
    button.textContent = station.name + (index > save.unlocked ? ' · Locked' : '');
    if (index <= save.unlocked && hasUpgrade(index, save.inventory.hireSeed)) button.textContent += ' · Upgrade';
    button.title = station.anchor;
    button.disabled = index > save.unlocked || (!currentOverlay && game.time < game.shops.box?.readyAt);
    button.addEventListener('click', () => {
      route.close();
      if (!currentOverlay && game.phase === 'playing') checkpointInventory();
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
  const grid = element('bindings');
  grid.replaceChildren(...Object.entries(actionNames).flatMap(([action, name]) => {
    const label = document.createElement('span');
    label.textContent = name;
    const button = document.createElement('button');
    button.textContent = keyLabel(save.bindings[action]);
    button.setAttribute('aria-label', name + ', ' + button.textContent);
    button.addEventListener('click', () => {
      rebinding = action;
      element('binding-message').textContent = 'Waiting for input for ' + name.toLowerCase() + '…';
    });
    return [label, button];
  }));
}

function bind(code) {
  if (!rebinding) return;
  const action = rebinding;
  rebinding = null;
  if (code === 'Escape') {
    element('binding-message').textContent = 'Binding canceled.';
    return;
  }
  const previous = save.bindings[action];
  const other = Object.keys(actionNames).find((key) => key !== action && save.bindings[key] === code);
  if (other) save.bindings[other] = previous;
  save.bindings[action] = code;
  persist();
  renderBindings();
  refreshHotbar();
  element('binding-message').textContent = actionNames[action] + ' set to ' + keyLabel(code) + '.';
}

function openControls() {
  pressed.clear();
  pendingAttack = false;
  rebinding = null;
  element('binding-message').textContent = '';
  renderBindings();
  controls.showModal();
}

function openPause() {
  const { station, player, kills, points } = game;
  pressed.clear();
  pendingAttack = false;
  element('pause-station').textContent = `Stop ${station.index + 1} · ${station.name}`;
  element('pause-objective').textContent = objectiveText(game);
  element('pause-kills').textContent = kills.toLocaleString();
  element('pause-points').textContent = points.toLocaleString();
  element('pause-health').textContent = `${player.health}/${player.maxHealth}`;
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
  if (!repeat && action === 'attack') pendingAttack = true;
  if (!repeat && action === 'reload') {
    reloadWeapon(game);
    settleLevel();
    if (game.phase === 'defeated') refreshHud();
  }
  if (!repeat && action === 'interact') {
    interact(game);
    refreshHotbar();
    refreshPerks();
    if (game.phase === 'cleared') settleLevel();
  }
  if (!repeat && action.startsWith('slot')) selectSlot(Number(action.slice(4)) - 1);
  return true;
}

function pointerPosition(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * VIEW.width / rect.width,
    y: (event.clientY - rect.top) * VIEW.height / rect.height,
  };
}

window.addEventListener('keydown', (event) => {
  if (event.code === 'Escape') {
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
  if (hotbar.contains(event.target) && ['Tab', 'Enter', 'Space'].includes(event.code)) return;
  if (inputDown(event.code, event.repeat)) event.preventDefault();
});
window.addEventListener('keyup', (event) => pressed.delete(event.code));
window.addEventListener('pointerup', (event) => pressed.delete('Mouse' + event.button));
window.addEventListener('blur', () => {
  pressed.clear();
  pendingAttack = false;
});
canvas.addEventListener('pointermove', (event) => { aim = pointerPosition(event); });
canvas.addEventListener('pointerleave', () => {
  pendingAttack = false;
  for (const key of pressed) if (key.startsWith('Mouse')) pressed.delete(key);
  aim = null;
});
canvas.addEventListener('pointerdown', (event) => {
  aim = pointerPosition(event);
  if (inputDown('Mouse' + event.button)) event.preventDefault();
});
controls.addEventListener('pointerdown', (event) => {
  if (!rebinding) return;
  event.preventDefault();
  bind('Mouse' + event.button);
});
controls.addEventListener('close', () => { rebinding = null; });
for (const target of [canvas, controls]) target.addEventListener('contextmenu', (event) => event.preventDefault());

element('keybinds-button').addEventListener('click', openControls);
element('pause-keybinds-button').addEventListener('click', openControls);
element('route-button').addEventListener('click', openRoute);
element('reset-bindings').addEventListener('click', () => {
  rebinding = null;
  save.bindings = { ...defaults };
  persist();
  renderBindings();
  refreshHotbar();
  element('binding-message').textContent = 'Default controls restored.';
});
primary.addEventListener('click', () => {
  if (currentOverlay === 'won') openRoute();
  else startLevel(game.station.index + (currentOverlay === 'cleared' ? 1 : 0));
});

function checkpointInventory() {
  save.inventory = {
    points: game.points, health: game.player.health, loadout: [...game.player.loadout], perks: [...game.player.perks],
    upgrades: [...game.player.upgrades],
    hireSeed: save.inventory.hireSeed, lastHireStop: game.lastHireStop,
    ally: game.ally ? { id: game.ally.id, hp: Math.ceil(game.ally.hp) } : null,
    rescueRewards: [...game.rescueRewards],
    rescueLosses: save.inventory.rescueLosses,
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
  if (game.phase === 'defeated') {
    save.inventory.perks = [...game.player.perks];
    save.inventory.health = Math.min(save.inventory.health ?? 100, game.player.maxHealth);
    persist();
    refreshPerks();
    setOverlay('defeated');
  }
  if (game.phase !== 'cleared') return;
  const next = game.station.index + 1;
  save.unlocked = Math.max(save.unlocked, Math.min(next, stations.length - 1));
  if (next === stations.length) save.finished = true;
  checkpointInventory();
  refreshHotbar();
  setOverlay(next === stations.length ? 'won' : 'cleared');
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

let last = performance.now();
function frame(now) {
  const dt = Math.min((now - last) / 1000, .05);
  last = now;
  if (gameplayActive()) {
    const held = (action) => Number(pressed.has(save.bindings[action]));
    const player = game.player;
    update(game, dt, {
      x: held('right') - held('left'),
      y: held('down') - held('up'),
      attack: pendingAttack || held('attack'),
      aim: aim ?? { x: player.x - game.camera + Math.cos(player.angle) * 80, y: player.y - 12 + Math.sin(player.angle) * 80 },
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
    element('overlay-text').textContent = 'Could not load the game art. Check that the assets folder is beside index.html and reload.';
    return;
  }
  ctx.imageSmoothingEnabled = false;
  for (const badge of powerUpBadges) paintPowerUpIcon(badge.querySelector('canvas').getContext('2d'), badge.dataset.powerUp);
  resizeLabels();
  new ResizeObserver(resizeLabels).observe(canvas);
  window.addEventListener('resize', resizeLabels);
  refreshHud();
  refreshHotbar();
  refreshPerks();
  setOverlay('start');
  requestAnimationFrame(frame);
}

boot();

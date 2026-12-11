import './style.css';
import { renderResearch } from './research.js';
import { crystalPortrait, gem, icon, specimens } from './hud-art.js';
import { createBoard } from './board.js';
import { bindCameraInput } from './camera-input.js';
import { Ward, coreCapacity, cuts, elements, inventorySize, freezeDuration, magmaDuration, maxMudDepth, mudSlowPerEntry, reactionNames, shockDamage, steamInterval, waveCount } from './ward.js';

import level from './furnace-level.json';
const { sites } = level;

const magmaOpening = new URLSearchParams(location.search).get('opening') === 'magma';

function freshWard() {
  const game = new Ward(level);
  game.openingPicks = 0;
  game.offer = [];
  game.phase = 'ready';
  for (const [index, element] of ['fire', magmaOpening ? 'earth' : 'water'].entries()) {
    game.addCrystal(element);
    const site = sites.findIndex(site => site.name === (element === 'fire' ? 'Intake ledge' : 'Upper gallery'));
    game.build(site, game.crystals[index].id);
    game.pointAt(site, -2.5, -3.5);
  }
  return game;
}

function revealGame() {
  document.documentElement.removeAttribute('data-loading');
  document.querySelector('#loading-screen').remove();
}

const arena = document.querySelector('.arena');
const viewport = document.querySelector('#viewport');
const hotspots = document.querySelector('#site-hotspots');
const buildOptions = document.querySelector('#build-options');
const tree = document.querySelector('#tree');
renderResearch(tree);
document.querySelectorAll('[data-icon]').forEach((node) => {
  node.innerHTML = icon(node.dataset.icon);
  if (node.matches('button')) node.setAttribute('aria-label', node.title);
});
const buildButtons = Array.from({ length: inventorySize }, () => {
  const button = document.createElement('button');
  buildOptions.append(button);
  return button;
});
const specimenFor = element => specimens.find(([name]) => name === elements[element]);
const crystalLabel = crystal => [crystal.name, crystal.cut?.name].filter(Boolean).join(', ');
document.querySelector('#close-tree').addEventListener('click', () => tree.close());
let armed = null;
const move = document.querySelector('#move');
const aim = document.querySelector('#aim');
const cancelAction = document.querySelector('#cancel-action');
let moving = false;
const lighting = document.querySelector('#lighting');
let nightLighting = false;
const fullscreen = document.querySelector('#fullscreen');
fullscreen.hidden = !document.fullscreenEnabled;
function syncFullscreen() {
  const active = Boolean(document.fullscreenElement);
  fullscreen.title = active ? 'Exit fullscreen' : 'Enter fullscreen';
  fullscreen.setAttribute('aria-label', fullscreen.title);
  fullscreen.setAttribute('aria-pressed', String(active));
}
document.addEventListener('fullscreenchange', syncFullscreen);
fullscreen.addEventListener('click', async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    status.textContent = 'Fullscreen is unavailable in this browser window.';
  }
});
const wave = document.querySelector('#wave');
const fastForward = document.querySelector('#fast-forward');
let doubleSpeed = false;
function setDoubleSpeed(active) {
  doubleSpeed = active;
  fastForward.setAttribute('aria-pressed', String(active));
  fastForward.title = active ? 'Return to normal speed (F)' : 'Fast forward 2× (F)';
}
const menu = document.querySelector('#game-menu');
const menuButton = document.querySelector('#open-menu');
const menuOptions = document.querySelector('#menu-options');
const confirmation = document.querySelector('#confirm-reset');
const reset = document.querySelector('#reset');
const restartWave = document.querySelector('#restart-wave');
const core = document.querySelector('#core');
const coreValue = document.querySelector('#core-value');
core.max = coreCapacity;
const waveNumber = document.querySelector('#wave-number');
const compactWave = document.querySelector('#wave-compact');
const enemyCounts = document.querySelectorAll('.wave-enemies [data-kind]');
const status = document.querySelector('#status');
const ui = { selected: -1, hovered: -1, crossing: null };
let mouseAiming = false;
let aimPointer = null;
let originalFacing;
let snappedPack = null;
let lastAim = null;
const reticle = document.querySelector('#pack-reticle');
const aimingTimeScale = 1 / 3;
function clearSnap() {
  snappedPack = lastAim = null;
  reticle.hidden = true;
}
const lockedHint = 'Crystals are locked. Restart the wave to adjust them.';
const readyHint = 'Select a crystal or a beam crossing.';
let board;
const saveKey = magmaOpening ? 'prism-ward.moonwell-magma' : 'prism-ward.furnace-run';
let session;
let waveStart = null;
let ward;
try {
  const saved = JSON.parse(localStorage.getItem(saveKey));
  if ([1, 2, 3].includes(saved?.version)) {
    // Only legacy openings had spare Ice and Earth. Wave selection can now bring earned crystals back to wave 1.
    if (saved.version === 2 && saved.ward.waveIndex === 0) {
      for (const state of [saved.ward, saved.waveStart]) {
        if (state?.crystals.length !== 4) continue;
        const [ice, earth] = state.crystals.slice(2);
        if (ice.element === 'ice' && earth.element === 'earth' && ice.site === null && earth.site === null) {
          state.crystals.length = 2;
        }
      }
    }
    ward = Ward.restore(saved.ward, level);
    // Completed runs from the shorter furnace can continue with their earned reward.
    if (ward.phase === 'won' && ward.waveIndex + 1 < waveCount) ward.dealDraft();
    session = saved;
    if (saved.waveStart?.phase === 'ready' && saved.waveStart.waveIndex === ward.waveIndex) {
      waveStart = Ward.restore(saved.waveStart, level).snapshot();
    } else if (['running', 'paused', 'lost', 'won'].includes(ward.phase)) {
      // Older saves record the living and banished counts but no wave-start checkpoint.
      const breaches = ward.spawned - ward.banished - ward.enemies.length;
      waveStart = { ...ward.snapshot(), phase: 'ready', core: Math.min(coreCapacity, ward.core + breaches),
        enemies: [], spawned: 0, banished: 0, spawnIn: 0, magma: [], mud: [] };
    }
  }
} catch (error) {
  console.warn('Could not load the saved ward.', error);
}
ward ??= freshWard();
let draftStep = null;
let storageWarningShown = false;

function saveRun() {
  if (!board) return;
  try {
    localStorage.setItem(saveKey, JSON.stringify({
      version: 3, ward: ward.snapshot(), waveStart, doubleSpeed, view: board.view,
      night: nightLighting,
      selected: ui.selected, armed: armed?.id, crossing: ui.crossing,
      status: status.textContent, draftStep,
      researchTab: tree.querySelector('[aria-selected="true"]')?.dataset.path,
    }));
  } catch (error) {
    if (!storageWarningShown) console.warn('Could not save this ward.', error);
    storageWarningShown = true;
  }
}

const details = document.querySelector('#crystal-details');
const beamEffects = { fire: 'Burns enemies in the beam.', water: 'Soaks enemies in the beam.',
  ice: 'Slows enemies while they occupy the beam.', earth: 'Strips the Stone Golem’s armor plates during contact.' };
const draft = document.querySelector('#draft');
const choices = document.querySelector('#draft-options');
const picker = document.querySelector('#reward-picker');
const cancelPick = picker.querySelector('button');
let targeting = null;

function setTargeting(selection) {
  targeting = selection;
  ui.rewardTargets = selection?.eligible;
  picker.hidden = !selection;
  document.querySelector('.game').classList.toggle('targeting', Boolean(selection));
  updateControls();
}

cancelPick.onclick = () => showDraft();
draft.addEventListener('cancel', event => {
  event.preventDefault();
  choices.querySelector('.draft-back')?.click();
});

function showDraft(step = null) {
  if (targeting) setTargeting(null);
  draftStep = null;
  const opening = ward.openingPicks > 0;
  document.querySelector('#draft-stage').textContent = opening
    ? `Opening draft · Pick ${3 - ward.openingPicks} of 2` : `Wave ${ward.waveIndex + 1} cleared`;
  document.querySelector('#draft-title').textContent = opening ? 'Choose a starting crystal' : 'Choose a wave reward';
  function accept(card, target, cut) {
    if (!ward.chooseReward(card.id, target?.id, cut?.id)) return;
    const reward = target ?? ward.crystals.at(-1);
    ui.crossing = null;
    ui.selected = reward.site ?? -1;
    armed = reward.site === null && ward.towers.size < sites.length ? reward : null;
    updateControls();
    updateHud();
    if (ward.phase === 'draft') return showDraft();
    draftStep = null;
    draft.close();
    status.textContent = cut ? `${crystalLabel(target)} sharpened.` : target ? `${crystalLabel(target)} upgraded to ${target.damage} damage/s.` :
      `${crystalLabel(ward.crystals.at(-1))} ready to place.`;
    if (armed) arena.focus({ preventScroll: true });
  }

  function showOptions(title, content, backLabel, goBack) {
    document.querySelector('#draft-title').textContent = title;
    const back = document.createElement('button');
    back.className = 'draft-back';
    back.textContent = backLabel;
    back.onclick = goBack;
    choices.style.setProperty('--offers', content.length);
    choices.replaceChildren(...content, back);
    if (!draft.open) draft.showModal();
    content[0].focus();
  }

  function chooseCut(card, crystal) {
    draftStep = { card: card.id, crystal: crystal.id };
    const buttons = cuts[crystal.element].map(cut => {
      const button = document.createElement('button');
      const specimen = specimenFor(crystal.element);
      button.style.setProperty('--gem', specimen[1]);
      button.innerHTML = `${gem(specimen)}<strong>${cut.name}</strong><small>${cut.description}</small>`;
      button.onclick = () => accept(card, crystal, cut);
      return button;
    });
    showOptions(`Choose a cut for ${crystalLabel(crystal)}`, buttons, 'Back to crystals', () => chooseTarget(card));
  }

  function chooseTarget(card) {
    draftStep = { card: card.id };
    draft.close();
    const sharpening = card.id === 'sharpen';
    const eligible = sharpening ? ward.sharpenTargets : ward.crystals;
    const sources = [];
    if (eligible.some(crystal => crystal.site !== null)) sources.push('a highlighted pedestal');
    if (eligible.some(crystal => crystal.site === null)) sources.push('an unplaced crystal');
    const action = sharpening ? 'choose a cut' : `add ${card.bonus} DPS`;
    picker.querySelector('span').textContent = `Select ${sources.join(' or ')} to ${action}.`;
    setTargeting({
      eligible,
      select(crystal) {
        if (!eligible.includes(crystal)) return;
        setTargeting(null);
        if (sharpening) chooseCut(card, crystal);
        else accept(card, crystal);
      },
    });
    cancelPick.focus({ preventScroll: true });
  }

  const offers = ward.offer.filter(card => !card.crystal || ward.crystals.length < sites.length);
  const cards = offers.map(card => {
    const button = document.createElement('button');
    if (card.crystal) {
      const specimen = specimenFor(card.crystal);
      const effect = beamEffects[card.crystal];
      button.style.setProperty('--gem', specimen[1]);
      button.innerHTML = `${gem(specimen)}<strong>${card.name}</strong><span>+1 ${elements[card.crystal]} crystal</span><small>${card.damage} damage/s. ${effect}</small>`;
      button.onclick = () => accept(card);
    } else {
      button.style.setProperty('--gem', 'var(--accent)');
      const descriptions = {
        veiled: 'Receive a random Fire or Water crystal with one damage upgrade.',
        upgrade: `+${card.bonus} beam DPS. Also increases Steam and Magma damage from this crystal.`,
        sharpen: 'Choose one of two cuts for an unsharpened crystal.',
      };
      button.innerHTML = `${icon(card.id === 'veiled' ? 'prism' : 'upgrade')}<strong>${card.name}</strong><small>${descriptions[card.id]}</small>`;
      button.onclick = () => card.id === 'veiled' ? accept(card) : chooseTarget(card);
    }
    return button;
  });
  choices.style.setProperty('--offers', cards.length);
  choices.replaceChildren(...cards);
  if (!draft.open) draft.showModal();
  cards[0].focus();
  const card = ward.offer.find(option => option.id === step?.card);
  if (card && ['sharpen', 'upgrade'].includes(card.id)) {
    const targets = card.id === 'sharpen' ? ward.sharpenTargets : ward.crystals;
    const crystal = targets.find(item => item.id === step.crystal);
    if (crystal && card.id === 'sharpen') chooseCut(card, crystal);
    else chooseTarget(card);
  }
}

const waveActions = {
  draft: 'Choose a reward',
  ready: 'Start wave',
  running: 'Pause wave',
  paused: 'Resume wave',
  won: 'Play again',
  lost: 'Retry wave',
};

const siteButtons = sites.map((_, index) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'site-hotspot';
  button.setAttribute('aria-controls', 'shelf');
  button.addEventListener('click', (event) => selectSite(index, event.detail === 0));
  button.addEventListener('contextmenu', (event) => rightClick(event, index));
  button.addEventListener('pointerenter', (event) => {
    if (event.pointerType === 'mouse') ui.hovered = index;
  });
  button.addEventListener('pointerleave', () => { ui.hovered = -1; });
  button.addEventListener('focus', () => { ui.hovered = index; });
  button.addEventListener('blur', () => { ui.hovered = -1; });
  hotspots.append(button);
  return button;
});

const crossingInfo = document.querySelector('#crossing-info');
const crossingButtons = new Map();
const crossingDetails = {
  steam: ['Fire + Water', 'Hot steam scalds every enemy that enters the cloud. The longer they stay, the more it hurts.'],
  shock: ['Fire + Ice', 'A sudden blast of heat and cold hurts enemies even through armor.'],
  freeze: ['Water + Ice', 'Enemies get soaked and freeze in place for a moment.'],
  magma: ['Fire + Earth', 'A pool of molten rock burns enemies as they cross it. It stays hot for a while after the beams move apart.'],
  mud: ['Water + Earth', 'Each enemy churns up the mud, slowing down the ones behind it.'],
  fracture: ['Ice + Earth', 'The crossing shatters enemy armor, leaving them open to the next attack.'],
};

function updateCrossingControls() {
  const selected = ward.crossings.get(ui.crossing);
  if (!selected) ui.crossing = null;
  crossingInfo.hidden = !selected;
  details.hidden = Boolean(selected || targeting);
  if (selected) {
    const [pair, effect] = crossingDetails[selected.reaction];
    const gems = pair.split(' + ').map(name => gem(specimenFor(name.toLowerCase()))).join('');
    crossingInfo.innerHTML = `
      <div class="reaction-gems" aria-hidden="true">${gems}</div>
      <div class="identity"><strong>${reactionNames[selected.reaction]}</strong><small>${pair}</small></div>
      ${reactionStats(selected)}
      <p>${effect}</p>`;
  }
  for (const [key, button] of crossingButtons) {
    if (ward.crossings.has(key)) continue;
    button.remove();
    crossingButtons.delete(key);
  }
  for (const key of ward.crossings.keys()) {
    let button = crossingButtons.get(key);
    if (!button) {
      button = document.createElement('button');
      button.type = 'button';
      button.className = 'site-hotspot crossing-hotspot';
      button.setAttribute('aria-controls', 'crossing-info');
      button.setAttribute('aria-label', 'Inspect ' + reactionNames[ward.crossings.get(key).reaction] + ' crossing');
      button.onclick = () => {
        if (armed || moving) return;
        ui.crossing = ui.crossing === key ? null : key;
        ui.selected = -1;
        armed = null;
        updateControls();
      };
      crossingButtons.set(key, button);
      hotspots.append(button);
    }
    button.setAttribute('aria-pressed', String(ui.crossing === key));
  }
  layoutBoard();
}

function layoutBoard() {
  if (!board) return;
  siteButtons.forEach((button, index) => {
    const { x, y, visible } = board.boardPosition(sites[index].x, sites[index].z);
    button.hidden = !visible;
    button.style.left = `${x}px`;
    button.style.top = `${y}px`;
  });
  for (const [key, button] of crossingButtons) {
    const tile = ward.crossings.get(key);
    const corners = [[-.5,-.5], [.5,-.5], [.5,.5], [-.5,.5]].map(([dx,dz]) =>
      board.boardPosition(tile.x + dx, tile.z + dz, .15));
    const left = Math.min(...corners.map(p => p.x)), top = Math.min(...corners.map(p => p.y));
    button.style.left = left + 'px';
    button.style.top = top + 'px';
    button.style.width = Math.max(...corners.map(p => p.x)) - left + 'px';
    button.style.height = Math.max(...corners.map(p => p.y)) - top + 'px';
    button.style.clipPath = 'polygon(' + corners.map(p => (p.x-left) + 'px ' + (p.y-top) + 'px').join(',') + ')';
    button.hidden = !corners.some(p => p.visible);
  }
}

function reactionStats(tile) {
  const timing = ['Trigger', 'On entry'];
  const rowsForReaction = {
    magma: () => [['Damage', Number(tile.magmaDps.toFixed(2)) + ' DPS'], ['Lingers', magmaDuration + ' s']],
    steam: () => [['Pulse damage', Number(tile.steamDamage.toFixed(2))], ['Interval', steamInterval + ' s']],
    shock: () => [['Damage', shockDamage], timing],
    freeze: () => [['Freeze duration', freezeDuration + ' s'], timing],
    mud: () => [['Max slow', Math.round(maxMudDepth * mudSlowPerEntry * 100) + '%'], timing],
    fracture: () => [['Armor removed', '100%'], timing],
  };
  return `<div class="stats">${rowsForReaction[tile.reaction]().map(([label, value], index) =>
    statRow(label, value, { secondary: index === 1 })).join('')}</div>`;
}

function statRow(label, value, { secondary = false, meter = '', title = '' } = {}) {
  return `<div${secondary ? ' class="secondary-stat"' : ''}${title ? ` title="${title}"` : ''}>
    <span>${label}</span> <b>${value}</b>${meter}
  </div>`;
}

function crystalStats(attack) {
  const maximum = Math.max(1, ...ward.crystals.map(item => item.damage));
  return `<div class="stats">
    ${statRow('Attack', attack, {
      title: 'Damage per second of contact, compared with your strongest crystal',
      meter: `<meter class="hud-meter" aria-label="Attack" max="${maximum}" value="${attack}"></meter>`,
    })}
    ${statRow('Rate of fire', 'Continuous', {
      secondary: true,
      meter: '<meter class="hud-meter" aria-label="Rate of fire" aria-valuetext="Continuous" value="1"></meter>',
    })}
  </div>`;
}

function inspectCrystal(crystal) {
  if (!crystal) {
    details.replaceChildren();
    return;
  }
  const placed = crystal.site !== null;
  const hint = moving ? 'Choose a pedestal to move or swap.' :
    mouseAiming ? (matchMedia('(pointer: coarse)').matches ? 'Drag on the board and release to lock.' : 'Click to lock. Esc or right-click to cancel.') :
    !placed ? 'Select an empty pedestal to place this crystal.' : beamEffects[crystal.element];
  details.innerHTML = `
    ${gem(specimenFor(crystal.element))}
    <div class="identity"><strong>${elements[crystal.element]}</strong>
      ${crystal.cut ? `<small>${crystal.cut.name}</small>` : ''}</div>
    ${crystalStats(crystal.damage)}
    ${crystalPortrait(specimenFor(crystal.element))}
    <p>${hint}</p>`;
}

function updateControls() {
  wave.disabled = menuButton.disabled = !board;
  siteButtons.forEach((button, index) => {
    const tower = ward.towers.get(index);
    button.disabled = !board || (targeting ? !targeting.eligible.includes(tower?.crystal) : !ward.canEditCrystals && !tower);
    button.setAttribute('aria-pressed', String(ui.selected === index));
    const description = tower ? `${crystalLabel(tower.crystal)}, ${tower.crystal.damage} damage/s, bearing ${Math.round(tower.facing * 90)}°` : 'Empty pedestal';
    button.setAttribute('aria-label', description);
  });
  const selected = ward.towers.get(ui.selected);
  inspectCrystal(armed ?? selected?.crystal);
  updateCrossingControls();
  const editing = moving || mouseAiming;
  move.parentElement.hidden = !selected || !ward.canEditCrystals || Boolean(ui.crossing);
  move.hidden = aim.hidden = editing;
  cancelAction.hidden = !editing;
  wave.disabled ||= editing || Boolean(armed || targeting);
  ui.placing = Boolean(armed);
  buildOptions.hidden = editing || !ward.inventory.some(crystal => crystal && crystal !== armed) || (!ward.canEditCrystals && !targeting);
  buildButtons.forEach((button, index) => {
    const crystal = ward.inventory[index];
    button.hidden = !crystal || crystal === armed;
    button.disabled = !board || !crystal || (targeting ? !targeting.eligible.includes(crystal) : !ward.canEditCrystals || ward.towers.size === sites.length);
    button.setAttribute('aria-pressed', String(Boolean(crystal && armed === crystal)));
    if (!crystal) {
      button.replaceChildren();
      button.removeAttribute('data-element');
      button.title = 'Empty inventory slot';
    } else {
      const specimen = specimenFor(crystal.element);
      button.dataset.element = crystal.element;
      button.style.setProperty('--gem', specimen[1]);
      button.innerHTML = `${gem(specimen)}<span>${elements[crystal.element]}</span>`;
      button.title = `${crystalLabel(crystal)} · ${crystal.damage} damage/s`;
    }
    button.setAttribute('aria-label', button.title);
  });
}

function relocate(from, to) {
  const swap = ward.towers.has(to);
  if (!ward.relocate(from, to)) return;
  moving = false;
  armed = null;
  ui.selected = to;
  ui.crossing = null;
  status.textContent = swap ? 'Crystals swapped.' : 'Crystal moved.';
  updateControls();
  saveRun();
}

function place(index, crystal) {
  if (!ward.build(index, crystal.id)) return;
  armed = null;
  ui.selected = index;
  status.textContent = `${crystalLabel(crystal)} placed.`;
  updateControls();
}

function closeSite(restoreFocus = false) {
  moving = false;
  mouseAiming = false;
  clearSnap();
  armed = null;
  status.textContent = ward.canEditCrystals ? readyHint : lockedHint;
  const button = crossingButtons.get(ui.crossing) ?? siteButtons[ui.selected];
  ui.selected = -1;
  ui.crossing = null;
  updateControls();
  if (restoreFocus && button && !button.hidden) button.focus({ preventScroll: true });
}

function selectSite(index, focusAction = false) {
  if (targeting) return targeting.select(ward.towers.get(index)?.crystal);
  if (!ward.canEditCrystals) {
    if (!ward.towers.has(index) || ui.selected === index) return closeSite(focusAction);
    ui.selected = index;
    ui.crossing = null;
    status.textContent = lockedHint;
    updateControls();
    return;
  }
  if (moving) {
    if (index >= 0) relocate(ui.selected, index);
    return;
  }
  if (armed) {
    if (index >= 0 && !ward.towers.has(index)) place(index, armed);
    return;
  }
  if (index < 0 || (index === ui.selected && !ward.towers.has(index))) {
    closeSite(focusAction);
    return;
  }
  ui.crossing = null;
  armed = null;
  ui.selected = index;
  status.textContent = ward.towers.has(index) ? crystalLabel(ward.towers.get(index).crystal) : readyHint;
  updateControls();
  if (focusAction) {
    const action = ward.towers.has(index) ? move : buildButtons[ward.inventory.findIndex(Boolean)];
    if (action && !action.disabled) action.focus({ preventScroll: true });
  }
}

function turn(index) {
  if (!ward.canEditCrystals || !ward.towers.has(index)) return;
  ward.rotate(index);
  const facing = ward.towers.get(index).facing;
  status.textContent = `${crystalLabel(ward.towers.get(index).crystal)} now faces ${Math.round(facing * 90)}°.`;
  updateControls();
}

function rightClick(event, index) {
  if (!ward.towers.has(index)) return;
  event.preventDefault();
  turn(index);
}

function updateHud() {
  core.value = ward.core;
  coreValue.textContent = `${ward.core}/${coreCapacity}`;
  waveNumber.textContent = `Wave ${ward.waveIndex + 1} of ${waveCount}`;
  compactWave.textContent = `${ward.waveIndex + 1}/${waveCount}`;
  const counts = ward.waveComposition;
  for (const item of enemyCounts) {
    const count = counts[item.dataset.kind];
    item.querySelector('b').textContent = count;
    item.classList.toggle('absent', count === 0);
  }
  const action = waveActions[ward.phase];
  wave.querySelector('span').textContent = action;
  const shortcut = canToggleWave();
  wave.title = shortcut ? `${action} (Space)` : action;
  wave.ariaKeyShortcuts = shortcut ? 'Space' : null;
  const symbol = wave.querySelector('i');
  const actionIcon = ward.phase === 'running' ? 'pause' : 'play';
  if (symbol.dataset.icon !== actionIcon) {
    symbol.dataset.icon = actionIcon;
    symbol.innerHTML = icon(actionIcon);
  }
}

function canToggleWave() {
  return ['ready', 'running', 'paused'].includes(ward.phase);
}

try {
  board = await createBoard(viewport, layoutBoard);
} catch (error) {
  console.error(error);
  document.querySelector('#board-error').hidden = false;
  status.textContent = 'Open the prototype in a browser with WebGL 2 support.';
}

if (board) {
  layoutBoard();
  let aimedClick = false;
  const isPlayfield = target => target === board.canvas || target.matches('.site-hotspot');
  function trackPack() {
    if (snappedPack === null) return;
    const members = ward.enemies.filter(enemy => (enemy.packId ?? enemy) === snappedPack);
    if (!members.length) return clearSnap();
    const x = members.reduce((sum, enemy) => sum + enemy.x, 0) / members.length;
    const z = members.reduce((sum, enemy) => sum + enemy.z, 0) / members.length;
    // Keep the shot on a construct if the group spreads out around a corner.
    const distance = enemy => Math.hypot(enemy.x - x, enemy.z - z);
    const target = members.reduce((best, enemy) => distance(enemy) < distance(best) ? enemy : best);
    ward.pointAt(ui.selected, target.x, target.z);
    const screen = board.boardPosition(target.x, target.z, .34);
    reticle.hidden = !screen.visible;
    reticle.style.left = screen.x + 'px';
    reticle.style.top = screen.y + 'px';
    updateCrossingControls();
  }

  function steer(event) {
    if (mouseAiming && event.target === siteButtons[ui.selected]) return;
    const rect = viewport.getBoundingClientRect();
    const x = event.clientX - rect.left, y = event.clientY - rect.top;
    // A stationary pointer keeps following its pack until the player locks.
    if (snappedPack !== null && lastAim && Math.hypot(x-lastAim.x, y-lastAim.y) < 3) return;
    lastAim = { x, y };
    let nearest = null, nearestDistance = Infinity;
    for (const enemy of ward.enemies) {
      const pack = enemy.packId ?? enemy;
      const screen = board.boardPosition(enemy.x, enemy.z, .34);
      const edge = board.boardPosition(enemy.x + .50, enemy.z, .34);
      const radius = Math.max(10, Math.min(28, Math.hypot(edge.x-screen.x, edge.y-screen.y)));
      const distance = Math.hypot(screen.x-x, screen.y-y);
      const retained = snappedPack === pack;
      if (!screen.visible || distance > radius * (retained ? 1.4 : 1)) continue;
      const score = distance / (retained ? 1.4 : 1);
      if (score < nearestDistance) {
        nearest = pack;
        nearestDistance = score;
      }
    }
    snappedPack = nearest;
    if (nearest !== null) return trackPack();
    reticle.hidden = true;
    const point = board.aimPoint(event.clientX, event.clientY);
    if (point) ward.pointAt(ui.selected, point.x, point.z);
    updateCrossingControls();
  }
  arena.addEventListener('pointerdown', event => {
    if (!ward.canEditCrystals) return;
    aimedClick = false;
    if (event.pointerType === 'mouse') {
      if (mouseAiming && event.button === 0 && isPlayfield(event.target)) event.stopImmediatePropagation();
      return;
    }
    if (!mouseAiming) return;
    if (event.button !== 0 || !event.isPrimary || !ward.towers.has(ui.selected)) return;
    if (!isPlayfield(event.target)) return;
    originalFacing = ward.towers.get(ui.selected).facing;
    mouseAiming = false;
    aimPointer = event.pointerId;
    aimedClick = true;
    board.canvas.setPointerCapture(aimPointer);
    event.stopImmediatePropagation();
    steer(event);
  }, true);
  arena.addEventListener('pointermove', event => {
    if (event.pointerId === aimPointer ||
        (mouseAiming && event.pointerType === 'mouse' && isPlayfield(event.target))) steer(event);
  });
  function cancelAim() {
    ward.setBearing(ui.selected, originalFacing);
    const pointer = aimPointer;
    aimPointer = null;
    if (pointer !== null && board.canvas.hasPointerCapture(pointer)) board.canvas.releasePointerCapture(pointer);
    mouseAiming = false;
    clearSnap();
    updateControls();
    saveRun();
  }

  arena.addEventListener('contextmenu', event => {
    if (!mouseAiming && aimPointer === null) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    cancelAim();
  }, true);

  function releaseAim(event) {
    if (event.pointerId !== aimPointer) return;
    if (event.type !== 'pointerup') return cancelAim();
    aimPointer = null;
    clearSnap();
    updateControls();
    saveRun();
  }
  arena.addEventListener('pointerup', releaseAim);
  arena.addEventListener('pointercancel', releaseAim);
  arena.addEventListener('lostpointercapture', releaseAim);
  function pedestalAt(event) {
    const target = document.elementFromPoint(event.clientX, event.clientY);
    const index = siteButtons.indexOf(target);
    if (index >= 0) return index;
    return target && isPlayfield(target) ? board.siteAt(event.clientX, event.clientY) : -1;
  }

  function beginCrystalDrag(event) {
    if (!ward.canEditCrystals || targeting || armed || mouseAiming || moving) return;
    const from = pedestalAt(event);
    const crystal = ward.towers.get(from)?.crystal;
    if (!crystal) return;
    let ghost;
    return {
      move(event) {
        if (!ghost) {
          ghost = document.createElement('div');
          ghost.className = 'drag-crystal';
          ghost.innerHTML = gem(specimenFor(crystal.element));
          document.body.append(ghost);
        }
        ghost.style.left = event.clientX + 'px';
        ghost.style.top = event.clientY + 'px';
        ui.hovered = pedestalAt(event);
      },
      drop(event) {
        const to = pedestalAt(event);
        if (to >= 0) relocate(from, to);
      },
      cancel() {
        ghost?.remove();
        ui.hovered = -1;
      },
    };
  }

  const cancelCameraInput = bindCameraInput(arena, board, () => {
    ui.hovered = -1;
    if (!moving && !armed) closeSite();
  }, beginCrystalDrag);
  arena.addEventListener('click', event => {
    if (!ward.canEditCrystals) return;
    if (mouseAiming && event.pointerType === 'mouse' && event.detail && isPlayfield(event.target)) {
      steer(event);
      mouseAiming = false;
      clearSnap();
      status.textContent = 'Crystal direction locked.';
      event.stopImmediatePropagation();
      updateControls();
      saveRun();
      return;
    }
    if (aimedClick && event.detail !== 0) {
      aimedClick = false;
      event.stopImmediatePropagation();
    }
  }, true);


  board.canvas.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse' || arena.hasAttribute('data-panning')) return;
    ui.hovered = board.siteAt(event.clientX, event.clientY);
    board.canvas.style.cursor = ui.hovered >= 0 ? 'pointer' : '';
  });
  board.canvas.addEventListener('pointerleave', () => { ui.hovered = -1; });
  board.canvas.addEventListener('click', (event) => selectSite(board.siteAt(event.clientX, event.clientY)));
  board.canvas.addEventListener('contextmenu', (event) => rightClick(event, board.siteAt(event.clientX, event.clientY)));
  buildButtons.forEach((button, index) => {
    button.addEventListener('click', () => {
      const crystal = ward.inventory[index];
      if (targeting) return targeting.select(crystal);
      if (ui.selected >= 0 && !ward.towers.has(ui.selected)) {
        place(ui.selected, crystal);
        move.focus({ preventScroll: true });

      } else {
        closeSite();
        armed = crystal;
        status.textContent = `${crystalLabel(crystal)} · ${crystal.damage} damage/s · Select an empty pedestal`;
        updateControls();
      }
    });
  });
  move.onclick = () => {
    moving = true;
    updateControls();
  };
  aim.onclick = () => {
    originalFacing = ward.towers.get(ui.selected).facing;
    mouseAiming = true;
    updateControls();
  };
  cancelAction.onclick = () => {
    if (mouseAiming) return cancelAim();
    moving = false;
    updateControls();
  };

  function setLighting(night) {
    board.setNightLighting(night);
    nightLighting = night;
    lighting.querySelector('i').innerHTML = icon(night ? 'sun' : 'moon');
    lighting.querySelector('span').textContent = night ? 'Day lighting' : 'Night lighting';
  }
  lighting.onclick = () => setLighting(!nightLighting);

  const waveChoices = document.querySelector('#wave-choices');
  for (let index = 0; index < waveCount; index++) {
    const button = document.createElement('button');
    button.className = 'hud-button';
    button.textContent = index + 1;
    button.setAttribute('aria-label', `Wave ${index + 1}`);
    button.onclick = () => prepareWave(index);
    waveChoices.append(button);
  }

  function showMenu() {
    if (mouseAiming || aimPointer !== null) cancelAim();
    cancelCameraInput();
    menuOptions.hidden = false;
    confirmation.hidden = true;
    restartWave.disabled = waveStart?.waveIndex !== ward.waveIndex;
    Array.from(waveChoices.children).forEach((button, index) => {
      button.setAttribute('aria-current', String(index === ward.waveIndex));
    });
    menu.showModal();
  }
  menuButton.onclick = showMenu;
  document.querySelector('#return-game').onclick = () => menu.close();
  document.querySelector('#close-menu').onclick = () => menu.close();
  const keepGame = document.querySelector('#keep-game');
  reset.onclick = () => {
    menuOptions.hidden = true;
    confirmation.hidden = false;
    keepGame.focus();
  };
  keepGame.onclick = () => {
    confirmation.hidden = true;
    menuOptions.hidden = false;
    reset.focus();
  };
  menu.addEventListener('cancel', event => {
    if (confirmation.hidden) return;
    event.preventDefault();
    keepGame.click();
  });

  window.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key === 'Tab' || event.key === ' ') {
      // Keep browser focus off the last clicked control, including on key repeat.
      event.preventDefault();
      if (event.target instanceof HTMLButtonElement) event.target.blur();
      if (event.key === 'Tab') return;
    }
    if (event.key === 'Escape' && event.repeat) return event.preventDefault();
    if (tree.open || menu.open) return;
    if (event.key === 'Escape') {
      if (draft.open && choices.querySelector('.draft-back')) return;
      event.preventDefault();
      if (targeting) return cancelPick.click();
      if (mouseAiming || aimPointer !== null) return cancelAim();
      if (moving) return cancelAction.click();
      return showMenu();
    }
    if (targeting || draft.open) return;
    if (event.repeat) return;
    if (event.key === ' ' && canToggleWave()) wave.click();
    if (event.key.toLowerCase() === 'f') fastForward.click();
    if (event.key.toLowerCase() === 'r') turn(ui.selected);
  });

  fastForward.addEventListener('click', () => setDoubleSpeed(!doubleSpeed));

  wave.addEventListener('click', () => {
    if (targeting) return showDraft();
    if (ward.phase === 'lost') return prepareWave(ward.waveIndex);
    if (ward.phase === 'won') return restartLevel();
    const starting = ward.phase === 'ready';
    if (starting) waveStart = ward.snapshot();
    ward.toggleWave();
    if (starting) {
      aimPointer = null;
      aimedClick = false;
      closeSite();
    }
    status.textContent = ward.phase === 'paused' ? 'Wave paused.' : 'The constructs are approaching the core.';
    updateHud();
  });
  function returnToBoard() {
    menu.close();
    draft.close();
    draftStep = null;
    if (targeting) setTargeting(null);
    waveStart = null;
    ui.hovered = -1;
    closeSite();
    updateHud();
    wave.focus({ preventScroll: true });
  }
  function prepareWave(index) {
    const checkpoint = waveStart?.waveIndex === ward.waveIndex ? waveStart : null;
    const pending = armed?.id;
    ward = ward.prepareWave(index, checkpoint);
    returnToBoard();
    if (pending) {
      armed = ward.crystals.find(crystal => crystal.id === pending);
      updateControls();
      arena.focus({ preventScroll: true });
    }
  }
  restartWave.onclick = () => prepareWave(ward.waveIndex);
  function restartLevel() {
    setDoubleSpeed(false);
    ward = freshWard();
    board.showIntake();
    returnToBoard();
  }
  document.querySelector('#start-over').onclick = restartLevel;
  if (session) {
    setDoubleSpeed(session.doubleSpeed === true);
    board.restoreView(session.view);
    setLighting(session.night === true);
    ui.selected = Number.isInteger(session.selected) && sites[session.selected] ? session.selected : -1;
    armed = ward.canEditCrystals && ward.towers.size < sites.length ? ward.crystals.find(crystal => crystal.site === null && crystal.id === session.armed) ?? null : null;
    ui.crossing = ward.crossings.has(session.crossing) ? session.crossing : null;
    const savedStatus = /#\d+/.test(session.status) || sites.some(site => session.status?.includes(site.name)) ? readyHint : session.status;
    status.textContent = ward.canEditCrystals ? savedStatus ?? readyHint : lockedHint;
    [...tree.querySelectorAll('[role="tab"]')].find(tab => tab.dataset.path === session.researchTab)?.click();
  }
  if (ward.phase === 'draft') showDraft(session?.draftStep);

  saveRun();
  document.addEventListener('click', saveRun);
  window.addEventListener('keydown', saveRun);
  window.addEventListener('pagehide', saveRun);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) saveRun();
  });
  if (import.meta.hot) import.meta.hot.on('vite:beforeFullReload', saveRun);
  let lastCheckpoint = performance.now();

  let previous = performance.now();
  let elapsed = 0;
  let crystalTime = 0;
  function frame(now) {
    // Bound a step after returning from a background tab.
    const frameSeconds = (now - previous) / 1000;
    const dt = Math.min(frameSeconds, 0.06);
    previous = now;
    if (menu.open) {
      board.draw(ward, ui, [], 0, elapsed, crystalTime);
      requestAnimationFrame(frame);
      return;
    }
    let gameTime = dt;
    const { phase: previousPhase, core: previousCore } = ward;
    const steering = (mouseAiming || aimPointer !== null) && ward.towers.has(ui.selected);
    const slow = steering && ward.phase === 'running' && !tree.open && !draft.open;
    if (steering && !tree.open && !draft.open) trackPack();
    else if (!reticle.hidden) clearSnap();
    const step = slow ? dt * aimingTimeScale : dt;
    const events = ward.update(step);
    // Keep collision and reaction checks at normal intervals, even at 2×.
    if (doubleSpeed && ward.phase === 'running') {
      events.push(...ward.update(step));
      gameTime += dt;
    }
    elapsed += gameTime;
    crystalTime += frameSeconds;
    if (previousPhase !== ward.phase || previousCore !== ward.core) updateHud();
    if (previousPhase !== ward.phase) {
      const messages = {
        draft: `Wave ${ward.waveIndex + 1} cleared. Choose a reward.`,
        running: `Wave ${ward.waveIndex + 1} is approaching the core.`,
        won: `All ${waveCount} waves cleared. The core is defended.`,
        lost: 'The core has fallen.',
      };
      status.textContent = messages[ward.phase];
      if (['draft', 'won', 'lost'].includes(ward.phase)) {
        mouseAiming = false;
        aimPointer = null;
        clearSnap();
      }
      if (ward.phase === 'draft') {
        armed = null;
        ui.selected = -1;
        ui.crossing = null;
        updateControls();
        showDraft();
      }
    }
    if (previousPhase !== ward.phase || (ward.phase === 'running' && now - lastCheckpoint >= 1000)) {
      saveRun();
      lastCheckpoint = now;
    }
    board.draw(ward, ui, events, gameTime, elapsed, crystalTime);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(now => {
    frame(now);
    revealGame();
  });
} else {
  revealGame();
}

updateControls();
updateHud();

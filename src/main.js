import './style.css';
import { renderResearch } from './research.js';
import { gem, icon, specimens } from './hud-art.js';
import { createBoard } from './board.js';
import { bindCameraInput } from './camera-input.js';
import { Ward, coreCapacity, cuts, elements, inventorySize, reactionNames, reactionRoles, steamMultiplier, waveCount } from './ward.js';

import level from './furnace-level.json';
const { sites } = level;

function freshWard() {
  const game = new Ward(level);
  for (const [index, element] of ['fire', 'water'].entries()) {
    game.chooseReward(element);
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
const crystalLabel = crystal => `${crystal.cut?.name ?? crystal.name} #${crystal.id}`;
document.querySelector('#skills').addEventListener('click', () => tree.showModal());
document.querySelector('#close-tree').addEventListener('click', () => tree.close());
let armed = null;
const rotate = document.querySelector('#rotate');
const lift = document.querySelector('#lift');
const lighting = document.querySelector('#lighting');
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
const reset = document.querySelector('#reset');
const restartWave = document.querySelector('#restart-wave');
const core = document.querySelector('#core');
const banished = document.querySelector('#banished');
const waveNumber = document.querySelector('#wave-number');
const phase = document.querySelector('#phase');
const status = document.querySelector('#status');
const ui = { selected: -1, hovered: -1, crossing: null };
let mouseAiming = false;
let aimPointer = null;
let originalFacing;
let snappedPack = null;
let lastAim = null;
const reticle = document.querySelector('#pack-reticle');
const aimSpeed = document.querySelector('#aim-speed');
const aimingTimeScale = 1 / 3;
function clearSnap() {
  snappedPack = lastAim = null;
  reticle.hidden = true;
}
const lockedHint = 'Crystals are locked. Restart the wave to adjust them.';
const readyHint = window.matchMedia('(pointer: coarse)').matches
  ? 'Drag a crystal to move or swap. Tap it, then drag on the road to aim.'
  : 'Drag a crystal to move or swap. Click to aim, then click to lock.';
let board;
const saveKey = 'prism-ward.furnace-run';
let session;
let waveStart = null;
let ward;
try {
  const saved = JSON.parse(localStorage.getItem(saveKey));
  if ([1, 2].includes(saved?.version)) {
    // Drop unused starter extras from old openings, preserving placed crystals and earned rewards.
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
ui.selected = 0;
let draftStep = null;
let storageWarningShown = false;

function saveRun() {
  if (!board) return;
  try {
    localStorage.setItem(saveKey, JSON.stringify({
      version: 2, ward: ward.snapshot(), waveStart, view: board.view,
      night: lighting.getAttribute('aria-pressed') === 'true',
      selected: ui.selected, armed: armed?.id, crossing: ui.crossing,
      status: status.textContent, draftStep, researchOpen: tree.open,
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
    updateControls();
    updateScore();
    if (ward.phase === 'draft') return showDraft();
    draftStep = null;
    draft.close();
    status.textContent = cut ? `${crystalLabel(target)} sharpened.` : target ? `${crystalLabel(target)} upgraded to ${target.damage} damage/s.` :
      `${crystalLabel(ward.crystals.at(-1))} added to inventory.`;
    buildButtons.find(item => !item.disabled)?.focus();
  }

  function showOptions(title, content, backLabel, goBack) {
    document.querySelector('#draft-title').textContent = title;
    const back = document.createElement('button');
    back.className = 'draft-back';
    back.textContent = backLabel;
    back.onclick = goBack;
    choices.replaceChildren(...content, back);
    if (!draft.open) draft.showModal();
    (content[0].matches('button') ? content[0] : back).focus();
  }

  function chooseCut(card, crystal) {
    draftStep = { card: card.id, crystal: crystal.id };
    const buttons = cuts[crystal.element].map(cut => {
      const button = document.createElement('button');
      const specimen = specimenFor(crystal.element);
      button.style.setProperty('--gem', specimen[1]);
      button.innerHTML = `${gem(specimen)}<strong>${cut.name}</strong><small>${cut.description}</small>`;
      button.onclick = () => preview(card, crystal, cut);
      return button;
    });
    showOptions(`Choose a cut for ${crystalLabel(crystal)}`, buttons, 'Back to crystals', () => chooseTarget(card));
  }

  function preview(card, crystal, cut) {
    draftStep = { card: card.id, crystal: crystal.id, cut: cut?.id, preview: true };
    const bonus = cut ? cut.bonus ?? 0 : card.bonus;
    const after = crystal.damage + bonus;
    const summary = document.createElement('div');
    summary.className = 'reward-summary';
    summary.innerHTML = `<p>${crystalLabel(crystal)}</p>
      <div class="reward-dps">Beam DPS <span>${crystal.damage} → <strong>${after}</strong></span></div>
      ${cut ? `<small>${cut.description}</small>` : ''}`;
    const confirm = document.createElement('button');
    confirm.className = 'confirm-reward';
    confirm.textContent = 'Confirm';
    confirm.onclick = () => accept(card, crystal, cut);
    showOptions(cut ? `Apply ${cut.name}?` : 'Upgrade crystal?', [summary, confirm], 'Cancel',
      () => cut ? chooseCut(card, crystal) : chooseTarget(card));
  }

  function chooseTarget(card) {
    draftStep = { card: card.id };
    draft.close();
    const sharpening = card.id === 'sharpen';
    const eligible = sharpening ? ward.sharpenTargets : ward.crystals;
    const sources = [];
    if (eligible.some(crystal => crystal.site !== null)) sources.push('a highlighted pedestal');
    if (eligible.some(crystal => crystal.site === null)) sources.push('an inventory crystal');
    picker.querySelector('span').textContent = `Tap ${sources.join(' or ')} to ${card.id}.`;
    setTargeting({
      eligible,
      select(crystal) {
        if (!eligible.includes(crystal)) return;
        setTargeting(null);
        if (sharpening) chooseCut(card, crystal);
        else preview(card, crystal);
      },
    });
    cancelPick.focus({ preventScroll: true });
  }

  const cards = ward.offer.map(card => {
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
  choices.replaceChildren(...cards);
  if (!draft.open) draft.showModal();
  cards[0].focus();
  const card = ward.offer.find(option => option.id === step?.card);
  if (card && ['sharpen', 'upgrade'].includes(card.id)) {
    const targets = card.id === 'sharpen' ? ward.sharpenTargets : ward.crystals;
    const crystal = targets.find(item => item.id === step.crystal);
    const cut = cuts[crystal?.element]?.find(option => option.id === step.cut);
    if (step.preview && crystal && (card.id === 'upgrade' || cut)) return preview(card, crystal, cut);
    if (crystal && card.id === 'sharpen') chooseCut(card, crystal);
    else chooseTarget(card);
  }
}

const phaseLabels = {
  draft: ['Drafting', 'Choose a reward'],
  ready: ['Ready', 'Start wave'],
  running: ['Active', 'Pause wave'],
  paused: ['Paused', 'Resume wave'],
  won: ['Defended', 'Play again'],
  lost: ['Lost', 'Retry wave'],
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
  steam: ['Fire × Water', ({ steamDamage }) => `Four steam hits deal ${4 * steamDamage} damage before armor (${steamMultiplier}× combined beam DPS).`],
  shock: ['Fire × Ice', 'An enemy entering the crossing takes a burst of damage that bypasses armor.'],
  freeze: ['Water × Ice', 'Water soaks an enemy as it enters, and Ice briefly freezes it in place.'],
  magma: ['Fire × Earth', ({ magmaDps }) => `Burns enemies in the pool for ${Number(magmaDps.toFixed(2))} damage per second. Lingers for 2.4 seconds after the beams separate.`],
  mud: ['Water × Earth', 'Each arrival deepens the ruts, slowing followers. The ruts last while the beams cross.'],
  fracture: ['Ice × Earth', 'Breaks all armor on entry. Later hits deal full damage.'],
};

function updateCrossingControls() {
  const selected = ward.crossings.get(ui.crossing);
  if (!selected) ui.crossing = null;
  crossingInfo.hidden = !selected;
  if (selected) {
    const [pair, effect] = crossingDetails[selected.reaction];
    crossingInfo.querySelector('h2').textContent = `${pair} · ${reactionRoles[selected.reaction]}`;
    crossingInfo.querySelector('strong').textContent = reactionNames[selected.reaction];
    crossingInfo.querySelector('p').textContent = typeof effect === 'function' ? effect(selected) : effect;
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

let beamStatusLabel = null;

function updateBeamStatus(crystal) {
  if (!beamStatusLabel) return;
  const state = ward.firingReach(crystal?.site) ? 'Firing' : 'Ready';
  if (beamStatusLabel.textContent !== state) beamStatusLabel.textContent = state;
}

function inspectCrystal(crystal) {
  beamStatusLabel = null;
  if (!crystal) {
    details.textContent = ward.canEditCrystals ? 'Select a crystal in the inventory or on a pedestal.' : lockedHint;
    return;
  }
  let hint = beamEffects[crystal.element];
  if (!ward.canEditCrystals) hint = lockedHint;
  else if (crystal.site !== null) hint = mouseAiming ? 'Click to lock. Esc or right-click to cancel.' : readyHint;
  details.innerHTML = `
    <div class="crystal-identity">${gem(specimenFor(crystal.element))}<strong>${elements[crystal.element]} #${crystal.id}</strong>${crystal.site === null ? '' : '<small data-beam-status></small>'}</div>
    ${crystal.cut ? `<p>${crystal.cut.name}</p>` : ''}
    <dl><div><dt>Beam DPS</dt><dd>${crystal.damage}</dd></div><div><dt>Upgrades</dt><dd>${crystal.upgrades}</dd></div></dl>
    <p>${hint}</p>`;
  beamStatusLabel = details.querySelector('[data-beam-status]');
  updateBeamStatus(crystal);
}

function updateControls() {
  wave.disabled = reset.disabled = lighting.disabled = !board;
  siteButtons.forEach((button, index) => {
    const tower = ward.towers.get(index);
    button.disabled = !board || (targeting ? !targeting.eligible.includes(tower?.crystal) : !ward.canEditCrystals && !tower);
    button.setAttribute('aria-pressed', String(ui.selected === index));
    const description = tower ? `${crystalLabel(tower.crystal)}, ${tower.crystal.damage} damage/s, bearing ${Math.round(tower.facing * 90)}°` : 'Empty pedestal';
    button.setAttribute('aria-label', `Pedestal ${index + 1}, ${description}`);
  });
  const selected = ward.towers.get(ui.selected);
  inspectCrystal(armed ?? selected?.crystal);
  updateCrossingControls();
  rotate.disabled = !ward.canEditCrystals || !selected;
  lift.disabled = !ward.canEditCrystals || !selected || !ward.inventory.includes(null);
  buildButtons.forEach((button, index) => {
    const crystal = ward.inventory[index];
    button.classList.toggle('empty-slot', !crystal);
    button.disabled = !board || !crystal || (targeting ? !targeting.eligible.includes(crystal) : !ward.canEditCrystals);
    button.setAttribute('aria-pressed', String(Boolean(crystal && armed === crystal)));
    if (!crystal) {
      button.replaceChildren();
      button.removeAttribute('data-element');
      button.title = 'Empty inventory slot';
    } else {
      const specimen = specimenFor(crystal.element);
      button.dataset.element = crystal.element;
      button.style.setProperty('--gem', specimen[1]);
      button.innerHTML = `${gem(specimen)}<span><span class="slot-element">${elements[crystal.element]} </span>#${crystal.id}</span><b class="quantity">${crystal.upgrades ? '+' + crystal.upgrades : ''}</b>`;
      button.title = `${crystalLabel(crystal)} · ${crystal.damage} damage/s`;
    }
    button.setAttribute('aria-label', button.title);
  });
}

function place(index, crystal) {
  if (!ward.build(index, crystal.id)) return;
  armed = null;
  ui.selected = index;
  status.textContent = `${crystalLabel(crystal)} placed.`;
  updateControls();
}

function closeSite(restoreFocus = false) {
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
  if (index >= 0 && armed && !ward.towers.has(index)) {
    place(index, armed);
    return;
  }
  if (index < 0 || (index === ui.selected && (armed || !ward.towers.has(index)))) {
    closeSite(focusAction);
    return;
  }
  ui.crossing = null;
  armed = null;
  ui.selected = index;
  armed = ward.towers.get(index)?.crystal ?? null;
  status.textContent = armed ? `${crystalLabel(armed)} · ${readyHint}` : 'Choose a crystal.';
  updateControls();
  if (focusAction) {
    const action = ward.towers.has(index) ? rotate : buildButtons[ward.inventory.findIndex(Boolean)];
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

function updateScore() {
  restartWave.hidden = !waveStart || !['running', 'paused', 'won'].includes(ward.phase);
  core.textContent = `${ward.core}/${coreCapacity}`;
  banished.textContent = `${ward.banished}/${ward.waveSize}`;
  const [state, action] = phaseLabels[ward.phase];
  waveNumber.textContent = `Wave ${ward.waveIndex + 1} of ${waveCount}`;
  phase.textContent = state;
  wave.querySelector('span').textContent = action;
  wave.querySelector('i').innerHTML = icon(ward.phase === 'running' ? 'pause' : 'play');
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
    mouseAiming = false;
    if (event.button !== 0 || !event.isPrimary || !ward.towers.has(ui.selected)) return;
    if (event.target !== board.canvas && !event.target.matches('.crossing-hotspot')) return;
    if (board.siteAt(event.clientX, event.clientY) >= 0) return;
    originalFacing = ward.towers.get(ui.selected).facing;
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
    closeSite();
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
    if (!ward.canEditCrystals || targeting || mouseAiming) return;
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
        const swap = ward.towers.has(to);
        if (to < 0 || !ward.relocate(from, to)) return;
        armed = null;
        ui.selected = to;
        ui.crossing = null;
        status.textContent = swap ? 'Crystals swapped.' : 'Crystal moved.';
        updateControls();
        saveRun();
      },
      cancel() {
        ghost?.remove();
        ui.hovered = -1;
      },
    };
  }

  bindCameraInput(arena, board, () => {
    ui.hovered = -1;
    closeSite();
  }, beginCrystalDrag);
  arena.addEventListener('click', event => {
    if (!ward.canEditCrystals) return;
    if (event.pointerType === 'mouse' && event.detail && isPlayfield(event.target)) {
      if (mouseAiming) {
        steer(event);
        mouseAiming = false;
        clearSnap();
        status.textContent = 'Crystal direction locked.';
      } else {
        const index = siteButtons.includes(event.target) ? siteButtons.indexOf(event.target) : board.siteAt(event.clientX, event.clientY);
        if (!ward.towers.has(index) || arena.hasAttribute('data-panning')) return;
        ui.selected = index;
        ui.crossing = null;
        armed = ward.towers.get(index).crystal;
        clearSnap();
        originalFacing = ward.towers.get(index).facing;
        mouseAiming = true;
        status.textContent = 'Click to lock. Esc or right-click to cancel.';
      }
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
        rotate.focus({ preventScroll: true });

      } else {
        closeSite();
        armed = crystal;
        status.textContent = `${crystalLabel(crystal)} · ${crystal.damage} damage/s · Select an empty pedestal`;
        updateControls();
      }
    });
  });
  rotate.addEventListener('click', () => turn(ui.selected));
  lift.addEventListener('click', () => {
    const crystal = ward.towers.get(ui.selected)?.crystal;
    if (!ward.remove(ui.selected)) return;
    closeSite();
    armed = crystal;
    updateControls();
    buildButtons[ward.inventory.indexOf(crystal)].focus({ preventScroll: true });
    status.textContent = "Crystal returned to inventory.";
  });

  lighting.addEventListener('click', () => {
    const night = lighting.getAttribute('aria-pressed') !== 'true';
    board.setNightLighting(night);
    lighting.setAttribute('aria-pressed', String(night));
  });
  window.addEventListener('keydown', (event) => {
    if (tree.open || draft.open) return;
    if (targeting) {
      if (event.key === 'Escape') cancelPick.click();
      return;
    }
    if (event.key === 'Escape' && (ui.selected >= 0 || armed || ui.crossing)) {
      event.preventDefault();
      if (mouseAiming || aimPointer !== null) return cancelAim();
      closeSite(true);
    }
    if (event.key.toLowerCase() !== 'r' || event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
    turn(ui.selected);
  });

  wave.addEventListener('click', () => {
    if (targeting) return showDraft();
    if (ward.phase === 'lost') return retryWave();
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
    updateScore();
  });
  function retryWave() {
    if (!waveStart) return;
    const crystals = ward.snapshot().crystals;
    ward = Ward.restore({ ...waveStart, crystals }, level);
    waveStart = null;
    closeSite();
    ui.hovered = -1;
    updateScore();
    status.textContent = 'Wave reset. Adjust your crystals, then start the wave.';
    wave.focus({ preventScroll: true });
  }
  restartWave.addEventListener('click', retryWave);
  function restartLevel() {
    waveStart = null;
    closeSite();
    ward = freshWard();
    board.showIntake();
    ui.selected = -1;
    ui.hovered = -1;
    status.textContent = readyHint;
    updateControls();
    updateScore();
  }
  reset.addEventListener('click', () => {
    if (!window.confirm('Start a new game at wave 1? Your progress and upgrades will be lost. You’ll get fresh Fire, Water, Ice and Earth crystals.')) return;
    restartLevel();
    wave.focus({ preventScroll: true });
  });
  if (session) {
    board.restoreView(session.view);
    board.setNightLighting(session.night === true);
    lighting.setAttribute('aria-pressed', String(session.night === true));
    ui.selected = Number.isInteger(session.selected) && sites[session.selected] ? session.selected : -1;
    armed = ward.canEditCrystals ? ward.crystals.find(crystal => crystal.id === session.armed) ?? null : null;
    ui.crossing = ward.crossings.has(session.crossing) ? session.crossing : null;
    const savedStatus = sites.some(site => session.status?.includes(site.name)) ? readyHint : session.status;
    status.textContent = ward.canEditCrystals ? savedStatus ?? readyHint : lockedHint;
    [...tree.querySelectorAll('[role="tab"]')].find(tab => tab.dataset.path === session.researchTab)?.click();
  }
  if (ward.phase === 'draft') showDraft(session?.draftStep);
  if (session?.researchOpen) tree.showModal();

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
  function frame(now) {
    // Bound a step after returning from a background tab.
    const frameSeconds = (now - previous) / 1000;
    const dt = Math.min(frameSeconds, 0.06);
    previous = now;
    elapsed += dt;
    const before = [ward.phase, ward.core, ward.banished];
    const steering = (mouseAiming || aimPointer !== null) && ward.towers.has(ui.selected);
    const slow = steering && ward.phase === 'running' && !tree.open && !draft.open;
    aimSpeed.hidden = !slow;
    if (steering && !tree.open && !draft.open) trackPack();
    else if (!reticle.hidden) clearSnap();
    const events = ward.update(slow ? dt * aimingTimeScale : dt);
    if (before[0] !== ward.phase || before[1] !== ward.core || before[2] !== ward.banished) updateScore();
    if (before[0] !== ward.phase) {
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
    if (before[0] !== ward.phase || (ward.phase === 'running' && now - lastCheckpoint >= 1000)) {
      saveRun();
      lastCheckpoint = now;
    }
    updateBeamStatus(armed ?? ward.towers.get(ui.selected)?.crystal);
    board.draw(ward, ui, events, dt, elapsed);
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
updateScore();

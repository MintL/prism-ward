import './style.css';
import { renderResearch } from './research.js';
import { gem, icon, specimens } from './hud-art.js';
import { createBoard } from './board.js';
import { bindCameraInput } from './camera-input.js';
import { Ward, coreCapacity, cuts, directions, elements, inventorySize, reactionNames, sites, waveCount } from './ward.js';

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
function crystalLocation(crystal) {
  return crystal.site === null ? 'In inventory' : sites[crystal.site].name;
}
document.querySelector('#skills').addEventListener('click', () => tree.showModal());
document.querySelector('#close-tree').addEventListener('click', () => tree.close());
let armed = null;
const rotate = document.querySelector('#rotate');
const lift = document.querySelector('#lift');
const lighting = document.querySelector('#lighting');
const zoomIn = document.querySelector('#zoom-in');
const zoomOut = document.querySelector('#zoom-out');
const wave = document.querySelector('#wave');
const reset = document.querySelector('#reset');
const core = document.querySelector('#core');
const banished = document.querySelector('#banished');
const waveNumber = document.querySelector('#wave-number');
const phase = document.querySelector('#phase');
const status = document.querySelector('#status');
const ui = { selected: -1, hovered: -1, previewRotation: false, previewElement: 'fire' };
const readyHint = status.textContent;
let board;
const saveKey = 'prism-ward.run';
let session;
let ward;
try {
  const saved = JSON.parse(localStorage.getItem(saveKey));
  if (saved?.version === 1) {
    ward = Ward.restore(saved.ward);
    session = saved;
  }
} catch (error) {
  console.warn('Could not load the saved ward.', error);
}
ward ??= new Ward();
let draftStep = null;
let storageWarningShown = false;

function saveRun() {
  if (!board) return;
  try {
    localStorage.setItem(saveKey, JSON.stringify({
      version: 1, ward: ward.snapshot(), view: board.view,
      night: lighting.getAttribute('aria-pressed') === 'true',
      selected: ui.selected, armed: armed?.id, previewElement: ui.previewElement,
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
draft.addEventListener('cancel', event => event.preventDefault());

function showDraft(step = null) {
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

  function showOptions(title, buttons, backLabel, goBack) {
    document.querySelector('#draft-title').textContent = title;
    const back = document.createElement('button');
    back.className = 'draft-back';
    back.textContent = backLabel;
    back.onclick = goBack;
    choices.replaceChildren(...buttons, back);
    buttons[0].focus();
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
    const sharpening = card.id === 'sharpen';
    const targets = (sharpening ? ward.sharpenTargets : ward.crystals).map(crystal => {
      const button = document.createElement('button');
      const specimen = specimenFor(crystal.element);
      button.style.setProperty('--gem', specimen[1]);
      const effect = sharpening ? 'Choose a permanent cut' : `${crystal.damage} → ${crystal.damage + card.bonus} damage/s`;
      button.innerHTML = `${gem(specimen)}<strong>${crystalLabel(crystal)}</strong><span>${crystalLocation(crystal)}</span><small>${effect}</small>`;
      button.onclick = () => sharpening ? chooseCut(card, crystal) : accept(card, crystal);
      return button;
    });
    showOptions(`Choose a crystal to ${card.id}`, targets, 'Back to rewards', showDraft);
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
        upgrade: `Add ${card.bonus ?? 0} damage per second to any owned crystal. Repeatable.`,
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
    const crystal = ward.sharpenTargets.find(item => item.id === step.crystal);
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
  lost: ['Lost', 'Retry run'],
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

function layoutBoard() {
  if (!board) return;
  siteButtons.forEach((button, index) => {
    const { x, y, visible } = board.sitePosition(index);
    button.hidden = !visible;
    button.style.left = `${x}px`;
    button.style.top = `${y}px`;
  });
  zoomIn.disabled = !board.canZoomIn;
  zoomOut.disabled = !board.canZoomOut;
}

function inspectCrystal(crystal) {
  if (!crystal) {
    details.textContent = 'Select a crystal in the inventory or on a pedestal.';
    return;
  }
  details.innerHTML = `
    <div class="crystal-identity">${gem(specimenFor(crystal.element))}<strong>${elements[crystal.element]} #${crystal.id}</strong></div>
    ${crystal.cut ? `<p>${crystal.cut.name}</p>` : ''}
    <dl><div><dt>Beam DPS</dt><dd>${crystal.damage}</dd></div><div><dt>Upgrades</dt><dd>${crystal.upgrades}</dd></div></dl>
    <p>${beamEffects[crystal.element]}</p>`;
}

function updateControls() {
  ui.movingFrom = armed?.site ?? null;
  wave.disabled = reset.disabled = lighting.disabled = !board;
  siteButtons.forEach((button, index) => {
    const tower = ward.towers.get(index);
    button.disabled = !board;
    button.setAttribute('aria-pressed', String(ui.selected === index));
    const description = tower ? `${crystalLabel(tower.crystal)}, ${tower.crystal.damage} damage/s, facing ${directions[tower.facing].label}` : 'Empty pedestal';
    button.setAttribute('aria-label', `${sites[index].name}, ${description}`);
  });
  const selected = ward.towers.get(ui.selected);
  inspectCrystal(armed ?? selected?.crystal);
  if (selected) {
    const current = [...ward.crossings.values()].filter(tile => selected.coverage.has(tile.x + ',' + tile.z));
    if (current.length) {
      const line = document.createElement('p');
      line.textContent = current.map(tile => reactionNames[tile.reaction]).join(' · ');
      details.append(line);
    }
    const proposed = ward.previewCrossings(ui.selected, (selected.facing + 1) % 4, selected.element);
    const names = [...proposed.values()].map(tile => reactionNames[tile.reaction]);
    rotate.title = ['Rotate clockwise (R)', ...names].join(' · ');
    rotate.setAttribute('aria-label', rotate.title);
  }
  rotate.disabled = !selected;
  lift.disabled = !selected || !ward.inventory.includes(null);
  buildButtons.forEach((button, index) => {
    const crystal = ward.inventory[index];
    button.classList.toggle('empty-slot', !crystal);
    button.disabled = !board || !crystal;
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
      button.title = `${crystalLabel(crystal)} · ${crystal.damage} damage/s · ${crystalLocation(crystal)}`;
    }
    button.setAttribute('aria-label', button.title);
  });
}

function place(index, crystal) {
  if (!ward.build(index, crystal.id)) return;
  armed = null;
  ui.selected = index;
  const crossings = ward.previewCrossings(index, sites[index].facing, crystal.element);
  status.textContent = [crystalLabel(crystal), sites[index].name, ...Array.from(crossings.values(), tile => reactionNames[tile.reaction])].join(' · ');
  updateControls();
}

function closeSite(restoreFocus = false) {
  armed = null;
  status.textContent = readyHint;
  const button = siteButtons[ui.selected];
  ui.selected = -1;
  ui.previewRotation = false;
  updateControls();
  if (restoreFocus && button && !button.hidden) button.focus({ preventScroll: true });
}

function selectSite(index, focusAction = false) {
  if (index >= 0 && armed && !ward.towers.has(index)) {
    place(index, armed);
    return;
  }
  if (index < 0 || (index === ui.selected && (armed || !ward.towers.has(index)))) {
    closeSite(focusAction);
    return;
  }
  ui.previewRotation = false;
  armed = null;
  ui.selected = index;
  armed = ward.towers.get(index)?.crystal ?? null;
  ui.previewElement = armed?.element ?? ward.inventory.find(Boolean)?.element;
  status.textContent = armed ? `${crystalLabel(armed)} · Select an empty pedestal to move` : `${sites[index].name} · Choose a crystal`;
  updateControls();
  if (focusAction) {
    const action = ward.towers.has(index) ? rotate : buildButtons[ward.inventory.findIndex(Boolean)];
    if (action && !action.disabled) action.focus({ preventScroll: true });
  }
}

function turn(index) {
  if (!ward.towers.has(index)) return;
  ward.rotate(index);
  const facing = ward.towers.get(index).facing;
  status.textContent = `${sites[index].name} now faces ${directions[facing].label.toLowerCase()}.`;
  updateControls();
}

function rightClick(event, index) {
  if (!ward.towers.has(index)) return;
  event.preventDefault();
  turn(index);
}

function updateScore() {
  core.textContent = `${ward.core}/${coreCapacity}`;
  banished.textContent = `${ward.banished}/${ward.waveSize}`;
  const [state, action] = phaseLabels[ward.phase];
  waveNumber.textContent = `Wave ${ward.waveIndex + 1} of ${waveCount}`;
  phase.textContent = state;
  wave.querySelector('span').textContent = action;
  wave.querySelector('i').innerHTML = icon(ward.phase === 'running' ? 'pause' : 'play');
}

try {
  board = createBoard(viewport, layoutBoard);
} catch (error) {
  console.error(error);
  document.querySelector('#board-error').hidden = false;
  zoomIn.disabled = zoomOut.disabled = true;
  status.textContent = 'Open the prototype in a browser with WebGL 2 support.';
}

if (board) {
  layoutBoard();
  bindCameraInput(arena, board, () => {
    ui.hovered = -1;
    closeSite();
  });

  board.canvas.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse' || arena.hasAttribute('data-panning')) return;
    ui.hovered = board.siteAt(event.clientX, event.clientY);
    board.canvas.style.cursor = ui.hovered >= 0 ? 'pointer' : '';
  });
  board.canvas.addEventListener('pointerleave', () => { ui.hovered = -1; });
  board.canvas.addEventListener('click', (event) => selectSite(board.siteAt(event.clientX, event.clientY)));
  board.canvas.addEventListener('contextmenu', (event) => rightClick(event, board.siteAt(event.clientX, event.clientY)));
  buildButtons.forEach((button, index) => {
    const preview = () => {
      const crystal = ward.inventory[index];
      if (!armed && crystal?.site === null) ui.previewElement = crystal.element;
    };
    button.addEventListener('focus', preview);
    button.addEventListener('pointerenter', preview);
    button.addEventListener('click', () => {
      const crystal = ward.inventory[index];
      if (ui.selected >= 0 && !ward.towers.has(ui.selected)) {
        place(ui.selected, crystal);
        rotate.focus({ preventScroll: true });

      } else {
        closeSite();
        armed = crystal;
        ui.previewElement = crystal.element;
        status.textContent = `${crystalLabel(crystal)} · ${crystal.damage} damage/s · Select an empty pedestal`;
        updateControls();
      }
    });
  });
  rotate.addEventListener('click', () => turn(ui.selected));
  rotate.addEventListener('pointerenter', (event) => {
    if (event.pointerType === 'mouse') ui.previewRotation = true;
  });
  rotate.addEventListener('pointerleave', () => { ui.previewRotation = false; });
  rotate.addEventListener('focus', () => { ui.previewRotation = rotate.matches(':focus-visible'); });
  rotate.addEventListener('blur', () => { ui.previewRotation = false; });
  lift.addEventListener('click', () => {
    const crystal = ward.towers.get(ui.selected)?.crystal;
    if (!ward.remove(ui.selected)) return;
    closeSite();
    armed = crystal;
    ui.previewElement = crystal.element;
    updateControls();
    buildButtons[ward.inventory.indexOf(crystal)].focus({ preventScroll: true });
    status.textContent = "Crystal returned to inventory.";
  });

  lighting.addEventListener('click', () => {
    const night = lighting.getAttribute('aria-pressed') !== 'true';
    board.setNightLighting(night);
    lighting.setAttribute('aria-pressed', String(night));
  });
  zoomIn.addEventListener('click', () => {
    closeSite();
    board.zoomBy(Math.SQRT2);
  });
  zoomOut.addEventListener('click', () => {
    closeSite();
    board.zoomBy(1 / Math.SQRT2);
  });
  window.addEventListener('keydown', (event) => {
    if (tree.open || draft.open) return;
    if (event.key === 'Escape' && (ui.selected >= 0 || armed)) {
      event.preventDefault();
      closeSite(true);
    }
    if (event.key.toLowerCase() !== 'r' || event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
    turn(ui.selected);
  });

  wave.addEventListener('click', () => {
    if (ward.phase === 'won' || ward.phase === 'lost') return restartLevel();
    ward.toggleWave();
    status.textContent = ward.phase === 'paused' ? 'Wave paused.' : 'The constructs are approaching the core.';
    updateScore();
  });
  function restartLevel() {
    closeSite();
    ward = new Ward();
    ui.hovered = -1;
    status.textContent = readyHint;
    updateControls();
    updateScore();
    showDraft();
  }
  reset.addEventListener('click', restartLevel);
  if (session) {
    board.restoreView(session.view);
    board.setNightLighting(session.night === true);
    lighting.setAttribute('aria-pressed', String(session.night === true));
    ui.selected = Number.isInteger(session.selected) && sites[session.selected] ? session.selected : -1;
    armed = ward.crystals.find(crystal => crystal.id === session.armed) ?? null;
    ui.previewElement = Object.hasOwn(elements, session.previewElement) ? session.previewElement : 'fire';
    status.textContent = session.status ?? readyHint;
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
    const events = ward.update(dt);
    if (before[0] !== ward.phase || before[1] !== ward.core || before[2] !== ward.banished) updateScore();
    if (before[0] !== ward.phase) {
      const messages = {
        draft: `Wave ${ward.waveIndex + 1} cleared. Choose a reward.`,
        running: `Wave ${ward.waveIndex + 1} is approaching the core.`,
        won: 'All three waves cleared. The core is defended.',
        lost: 'The core has fallen.',
      };
      status.textContent = messages[ward.phase];
      if (ward.phase === 'draft') {
        armed = null;
        ui.selected = -1;
        ui.previewRotation = false;
        updateControls();
        showDraft();
      }
    }
    if (before[0] !== ward.phase || (ward.phase === 'running' && now - lastCheckpoint >= 1000)) {
      saveRun();
      lastCheckpoint = now;
    }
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

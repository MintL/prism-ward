import './style.css';
import { renderResearch } from './research.js';
import { gem, icon, specimens } from './hud-art.js';
import { createBoard } from './board.js';
import { bindCameraInput } from './camera-input.js';
import { Ward, beamTiers, coreCapacity, directions, elements, sites, towerLimit, waveSize } from './ward.js';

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
const buildButtons = specimens.map((specimen) => {
  const [name, color] = specimen;
  const element = name.toLowerCase();
  const available = Object.hasOwn(elements, element);
  const button = document.createElement('button');
  button.dataset.element = element;
  button.style.setProperty('--gem', color);
  button.title = available ? `Build ${name} tower` : `${name} tower · locked`;
  button.setAttribute('aria-label', button.title);
  button.innerHTML = `${gem(specimen)}<span>${name}</span>${available ? '' : icon('lock')}`;
  buildOptions.append(button);
  return button;
});
document.querySelector('#skills').addEventListener('click', () => tree.showModal());
document.querySelector('#close-tree').addEventListener('click', () => tree.close());
let armed = null;
const rotate = document.querySelector('#rotate');
const widen = document.querySelector('#widen');
const lift = document.querySelector('#lift');
const zoomIn = document.querySelector('#zoom-in');
const zoomOut = document.querySelector('#zoom-out');
const wave = document.querySelector('#wave');
const reset = document.querySelector('#reset');
const core = document.querySelector('#core');
const banished = document.querySelector('#banished');
const phase = document.querySelector('#phase');
const status = document.querySelector('#status');
const supply = document.querySelector('#supply');
const ui = { selected: -1, hovered: -1, previewRotation: false, previewElement: 'fire' };
const readyHint = status.textContent;
let board;
let ward = new Ward();

const phaseLabels = {
  ready: ['Ready', 'Start wave'],
  running: ['Active', 'Pause wave'],
  paused: ['Paused', 'Resume wave'],
  won: ['Defended', 'Replay wave'],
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

function updateControls() {
  wave.disabled = reset.disabled = !board;
  supply.textContent = `${ward.towers.size} / ${towerLimit} towers`;
  siteButtons.forEach((button, index) => {
    const tower = ward.towers.get(index);
    button.disabled = !board;
    button.setAttribute('aria-pressed', String(ui.selected === index));
    const description = tower ? `${elements[tower.element]} tower, facing ${directions[tower.facing].label}, beam width ${tower.tier}/${beamTiers}` : 'Empty build site';
    button.setAttribute('aria-label', `${sites[index].name}, ${description}`);
  });
  const selected = ward.towers.get(ui.selected);
  widen.disabled = !selected || selected.tier >= beamTiers;
  widen.textContent = !selected ? 'Widen beam' : selected.tier === beamTiers ? 'Full width · 3/3' : `Widen · ${selected.tier}/3 → ${selected.tier + 1}/3`;
  rotate.disabled = lift.disabled = !selected;
  for (const button of buildButtons) {
    const { element } = button.dataset;
    button.disabled = !board || !elements[element] || ward.towers.size >= towerLimit;
    button.setAttribute('aria-pressed', String(armed === element));
  }
}

function place(index, element) {
  if (!ward.build(index, element)) return;
  armed = null;
  ui.selected = index;
  status.textContent = `${elements[element]} · ${sites[index].name}${ward.crossings.size ? ' · Steam Burst' : ''}`;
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
  if (index < 0 || index === ui.selected) {
    closeSite(focusAction);
    return;
  }
  ui.previewRotation = false;
  armed = null;
  ui.selected = index;
  status.textContent = ward.towers.has(index) ? `${sites[index].name} · ${elements[ward.towers.get(index).element]}` : `${sites[index].name} · Choose a tower`;
  ui.previewElement = [...ward.towers.values()][0]?.element === 'fire' ? 'water' : 'fire';
  updateControls();
  if (focusAction) {
    const action = ward.towers.has(index) ? rotate : buildButtons.find((button) => button.dataset.element === ui.previewElement);
    if (!action.disabled) action.focus({ preventScroll: true });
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
  banished.textContent = `${ward.banished}/${waveSize}`;
  const [state, action] = phaseLabels[ward.phase];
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
  for (const button of buildButtons) {
    const { element } = button.dataset;
    if (!elements[element]) continue;
    const preview = () => { if (!armed) ui.previewElement = element; };
    button.addEventListener('focus', preview);
    button.addEventListener('pointerenter', preview);
    button.addEventListener('click', () => {
      if (ui.selected >= 0 && !ward.towers.has(ui.selected)) {
        place(ui.selected, element);
        rotate.focus({ preventScroll: true });
        return;
      }
      closeSite();
      armed = ui.previewElement = element;
      status.textContent = `${elements[element]} · Select an empty site`;
      updateControls();
    });
  }
  widen.addEventListener('click', () => {
    if (!ward.widen(ui.selected)) return;
    status.textContent = `${sites[ui.selected].name} beam widened to ${ward.towers.get(ui.selected).tier}/${beamTiers} of a square.`;
    updateControls();
  });
  rotate.addEventListener('click', () => turn(ui.selected));
  rotate.addEventListener('pointerenter', (event) => {
    if (event.pointerType === 'mouse') ui.previewRotation = true;
  });
  rotate.addEventListener('pointerleave', () => { ui.previewRotation = false; });
  rotate.addEventListener('focus', () => { ui.previewRotation = rotate.matches(':focus-visible'); });
  rotate.addEventListener('blur', () => { ui.previewRotation = false; });
  lift.addEventListener('click', () => {
    if (!ward.remove(ui.selected)) return;
    status.textContent = `Tower removed from ${sites[ui.selected].name}.`;
    closeSite(document.activeElement === lift);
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
    if (tree.open) return;
    if (event.key === 'Escape' && (ui.selected >= 0 || armed)) {
      event.preventDefault();
      closeSite(true);
    }
    if (event.key.toLowerCase() !== 'r' || event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
    turn(ui.selected);
  });

  wave.addEventListener('click', () => {
    ward.toggleWave();
    status.textContent = ward.phase === 'paused' ? 'Wave paused.' : 'The constructs are approaching the core.';
    updateScore();
  });
  reset.addEventListener('click', () => {
    closeSite();
    ward = new Ward();
    ui.hovered = -1;
    status.textContent = readyHint;
    updateControls();
    updateScore();
  });

  let previous = performance.now();
  let elapsed = 0;
  function frame(now) {
    // Bound a step after returning from a background tab.
    const dt = Math.min((now - previous) / 1000, 0.06);
    previous = now;
    elapsed += dt;
    const before = [ward.phase, ward.core, ward.banished];
    const events = ward.update(dt);
    if (before[0] !== ward.phase || before[1] !== ward.core || before[2] !== ward.banished) updateScore();
    if (before[0] !== ward.phase) {
      status.textContent = ward.phase === 'won' ? 'The core is defended.' : 'The core has fallen.';
    }
    board.draw(ward, ui, events, dt, elapsed);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

updateControls();
updateScore();

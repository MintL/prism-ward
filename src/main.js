import './style.css';
import { createBoard } from './board.js';
import { bindCameraInput } from './camera-input.js';
import { Ward, coreCapacity, directions, elements, sites, towerLimit, waveSize } from './ward.js';

const arena = document.querySelector('.arena');
const viewport = document.querySelector('#viewport');
const hotspots = document.querySelector('#site-hotspots');
const menu = document.querySelector('#site-menu');
const siteName = document.querySelector('#site-name');
const buildOptions = document.querySelector('#build-options');
const buildButtons = [...buildOptions.querySelectorAll('button')];
const buildLimit = document.querySelector('#build-limit');
const reactionHint = document.querySelector('#reaction-hint');
const steamKey = document.querySelector('#steam-key');
const towerActions = document.querySelector('#tower-actions');
const rotate = document.querySelector('#rotate');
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
  button.setAttribute('aria-controls', 'site-menu');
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

function positionMenu() {
  if (menu.hidden || !board) return;
  const { x, y, visible } = board.sitePosition(ui.selected);
  if (!visible) {
    closeSite();
    return;
  }
  const { offsetWidth: width, offsetHeight: height } = menu;
  const { clientWidth: areaWidth, clientHeight: areaHeight } = arena;
  const edge = 10;
  const gap = 29;
  let left = x + gap;
  let top = y - height / 2;
  const fitsRight = left + width <= areaWidth - edge;
  const fitsLeft = x - gap - width >= edge;
  if (areaWidth <= 540 || (!fitsRight && !fitsLeft)) {
    left = x - width / 2;
    top = y > areaHeight / 2 ? y + gap : y - gap - height;
    if (top < edge || top + height > areaHeight - edge) {
      top = y - gap - height >= edge ? y - gap - height : y + gap;
    }
  } else if (!fitsRight) {
    left = x - gap - width;
  }
  menu.style.left = `${Math.max(edge, Math.min(left, areaWidth - width - edge))}px`;
  menu.style.top = `${Math.max(edge, Math.min(top, areaHeight - height - edge))}px`;
}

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
  positionMenu();
}

function updateControls() {
  wave.disabled = reset.disabled = !board;
  supply.textContent = `${ward.towers.size} / ${towerLimit} towers`;
  steamKey.hidden = ward.crossings.size === 0;
  siteButtons.forEach((button, index) => {
    const tower = ward.towers.get(index);
    button.disabled = !board;
    button.setAttribute('aria-expanded', String(ui.selected === index));
    const description = tower ? `${elements[tower.element]} tower, facing ${directions[tower.facing].label}` : 'Empty build site';
    button.setAttribute('aria-label', `${sites[index].name}, ${description}`);
  });
  menu.hidden = ui.selected < 0;
  if (menu.hidden) return;
  const tower = ward.towers.get(ui.selected);
  siteName.textContent = tower
    ? `${sites[ui.selected].name} · ${elements[tower.element]} · ${directions[tower.facing].label}`
    : sites[ui.selected].name;
  towerActions.hidden = !tower;
  buildOptions.hidden = Boolean(tower);
  const atLimit = ward.towers.size >= towerLimit;
  buildButtons.forEach((button) => { button.disabled = atLimit; });
  buildLimit.hidden = Boolean(tower) || !atLimit;
  updateReactionHint();
}

function updateReactionHint() {
  const site = sites[ui.selected];
  const canBuild = site && !ward.towers.has(ui.selected) && ward.towers.size < towerLimit;
  reactionHint.hidden = !canBuild || !ward.previewCrossing(ui.selected, site.facing, ui.previewElement);
  positionMenu();
}

function closeSite(restoreFocus = false) {
  if (ui.selected < 0) return;
  const button = siteButtons[ui.selected];
  ui.selected = -1;
  ui.previewRotation = false;
  updateControls();
  if (restoreFocus && !button.hidden) button.focus({ preventScroll: true });
}

function selectSite(index, focusAction = false) {
  if (index < 0 || index === ui.selected) {
    closeSite(focusAction);
    return;
  }
  ui.previewRotation = false;
  ui.selected = index;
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
  core.firstChild.nodeValue = ward.core;
  core.lastChild.textContent = ` / ${coreCapacity}`;
  banished.firstChild.nodeValue = ward.banished;
  banished.lastChild.textContent = ` / ${waveSize}`;
  [phase.textContent, wave.textContent] = phaseLabels[ward.phase];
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
  if (window.matchMedia('(pointer: coarse)').matches) {
    document.documentElement.classList.add('touch-controls');
    status.textContent = 'Tap a site to build. Pinch or use the buttons to zoom.';
  }
  const readyStatus = status.textContent;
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
  document.addEventListener('click', (event) => {
    if (!arena.contains(event.target)) closeSite();
  });

  for (const button of buildButtons) {
    const { element } = button.dataset;
    function preview() {
      ui.previewElement = element;
      updateReactionHint();
    }
    button.addEventListener('focus', preview);
    button.addEventListener('pointerenter', (event) => {
      if (event.pointerType === 'mouse') preview();
    });
    button.addEventListener('click', () => {
      if (!ward.build(ui.selected, element)) return;
      const reaction = ward.crossings.size ? ' Steam Burst is ready.' : '';
      status.textContent = `${elements[element]} tower placed at ${sites[ui.selected].name}.${reaction}`;
      const focused = document.activeElement === button;
      updateControls();
      if (focused) rotate.focus({ preventScroll: true });
    });
  }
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
    if (event.key === 'Escape' && ui.selected >= 0) {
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
    status.textContent = readyStatus;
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

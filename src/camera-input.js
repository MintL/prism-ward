export function bindCameraInput(arena, board, closeMenu, beginCrystalDrag) {
  const pointers = new Map();
  let origin, crystalDrag;
  let dragged = false;
  const isBoard = (target) => target === board.canvas || target.classList.contains('site-hotspot');
  function position(event) {
    const rect = board.canvas.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  function startDrag() {
    if (dragged) return;
    dragged = true;
    arena.setAttribute('data-panning', '');
    closeMenu();
  }

  arena.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || !isBoard(event.target) || pointers.size === 2) return;
    const point = position(event);
    if (!pointers.size) {
      origin = point;
      crystalDrag = beginCrystalDrag(event);
      dragged = false;
    }
    pointers.set(event.pointerId, point);
    event.target.setPointerCapture(event.pointerId);
    if (pointers.size === 2) {
      crystalDrag?.cancel();
      crystalDrag = null;
      dragged = false;
      startDrag();
    }
  });

  arena.addEventListener('pointermove', (event) => {
    const previous = pointers.get(event.pointerId);
    if (!previous) return;
    const point = position(event);
    pointers.set(event.pointerId, point);
    if (pointers.size === 2) {
      const [a, b] = pointers.values();
      const dx = (point.x - previous.x) / 2, dy = (point.y - previous.y) / 2;
      board.panBy(dx, dy, { x: (a.x + b.x) / 2 - dx, y: (a.y + b.y) / 2 - dy });
      return;
    }
    if (!dragged && Math.hypot(point.x - origin.x, point.y - origin.y) < 6) return;
    if (crystalDrag) {
      dragged = true;
      crystalDrag.move(event);
      return;
    }
    const last = dragged ? previous : origin;
    startDrag();
    board.panBy(point.x - last.x, point.y - last.y, last);
  });

  function endPointer(event) {
    if (!pointers.delete(event.pointerId)) return;
    if (crystalDrag) {
      if (dragged && event.type === 'pointerup') crystalDrag.drop(event);
      crystalDrag.cancel();
      crystalDrag = null;
    }
    if (!pointers.size) arena.removeAttribute('data-panning');
  }
  arena.addEventListener('pointerup', endPointer);
  arena.addEventListener('pointercancel', endPointer);
  arena.addEventListener('lostpointercapture', endPointer);
  arena.addEventListener('click', (event) => {
    if (!dragged || event.detail === 0 || !isBoard(event.target)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, { capture: true });

  arena.addEventListener('keydown', (event) => {
    if (event.target !== arena) return;
    const offsets = { ArrowLeft: [56, 0], ArrowRight: [-56, 0], ArrowUp: [0, 56], ArrowDown: [0, -56] };
    const offset = offsets[event.key];
    if (!offset) return;
    event.preventDefault();
    closeMenu();
    board.panBy(...offset);
  });

  return function cancelCameraInput() {
    for (const pointerId of pointers.keys()) endPointer({ pointerId, type: 'pointercancel' });
  };
}

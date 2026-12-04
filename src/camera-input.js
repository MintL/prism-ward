export function bindCameraInput(arena, board, closeMenu) {
  const pointers = new Map();
  let origin;
  let dragged = false;
  const isBoard = (target) => target === board.canvas || target.classList.contains('site-hotspot');
  const position = (event) => ({ x: event.clientX, y: event.clientY });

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
      dragged = false;
    }
    pointers.set(event.pointerId, point);
    event.target.setPointerCapture(event.pointerId);
    if (pointers.size === 2) startDrag();
  });

  arena.addEventListener('pointermove', (event) => {
    const previous = pointers.get(event.pointerId);
    if (!previous) return;
    const point = position(event);
    pointers.set(event.pointerId, point);
    if (pointers.size === 2) {
      const other = [...pointers].find(([id]) => id !== event.pointerId)[1];
      const oldDistance = Math.hypot(previous.x - other.x, previous.y - other.y);
      const newDistance = Math.hypot(point.x - other.x, point.y - other.y);
      if (oldDistance > 0) {
        board.zoomBy(newDistance / oldDistance, (previous.x + other.x) / 2, (previous.y + other.y) / 2);
      }
      board.panBy((point.x - previous.x) / 2, (point.y - previous.y) / 2);
      return;
    }
    if (!dragged && Math.hypot(point.x - origin.x, point.y - origin.y) < 6) return;
    const last = dragged ? previous : origin;
    startDrag();
    board.panBy(point.x - last.x, point.y - last.y);
  });

  function endPointer(event) {
    if (!pointers.delete(event.pointerId)) return;
    if (!pointers.size) arena.removeAttribute('data-panning');
  }
  arena.addEventListener('pointerup', endPointer);
  arena.addEventListener('pointercancel', endPointer);
  arena.addEventListener('lostpointercapture', endPointer);
  arena.addEventListener('click', (event) => {
    if (!dragged || event.detail === 0 || !isBoard(event.target)) return;
    event.preventDefault();
    event.stopPropagation();
  }, { capture: true });

  arena.addEventListener('wheel', (event) => {
    if (!isBoard(event.target) || event.deltaY === 0) return;
    event.preventDefault();
    if (event.deltaY < 0 ? !board.canZoomIn : !board.canZoomOut) return;
    closeMenu();
    const scale = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? arena.clientHeight : 1;
    board.zoomBy(Math.exp(-event.deltaY * scale * 0.002), event.clientX, event.clientY);
  }, { passive: false });

  arena.addEventListener('keydown', (event) => {
    if (event.target !== arena || !board.canZoomOut) return;
    const offsets = { ArrowLeft: [56, 0], ArrowRight: [-56, 0], ArrowUp: [0, 56], ArrowDown: [0, -56] };
    const offset = offsets[event.key];
    if (!offset) return;
    event.preventDefault();
    closeMenu();
    board.panBy(...offset);
  });
}

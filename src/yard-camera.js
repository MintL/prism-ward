import * as THREE from 'three';

const target = new THREE.Vector3(0, .35, -.65);
const sightline = new THREE.Vector3(1.7, 15, 16).normalize();
const right = new THREE.Vector3(sightline.z, 0, -sightline.x).normalize();
const up = new THREE.Vector3().crossVectors(sightline, right);
const forward = new THREE.Vector3(right.z, 0, -right.x);
// Existing saves measure ground travel along the original camera's up axis.
const savedPanScale = new THREE.Vector3(1.7, 10, 16).normalize().y;

// Fit the actual outline of the encounter. An enclosing box would include
// empty space beside the near bridge, shrinking the road in perspective.
const intake = [[-7.3, 1.35, -5.3], [-7.3, 0, -4.1], [-2, 1.35, -5.3]];
const distance = 16;

export function createYardCamera(bounds, onViewChange) {
  const camera = new THREE.PerspectiveCamera(36, 1, .5, 160);
  const opening = target.clone();
  const focus = target.clone();
  const offset = new THREE.Vector3();
  const dragStart = new THREE.Vector3();
  const dragEnd = new THREE.Vector3();
  const tangent = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  let atOpening = true;
  camera.position.copy(target).addScaledVector(sightline, distance);
  camera.lookAt(target);

  function applyView() {
    focus.x = THREE.MathUtils.clamp(focus.x, bounds.minX, bounds.maxX);
    focus.z = THREE.MathUtils.clamp(focus.z, bounds.minZ, bounds.maxZ);
    camera.position.copy(focus).addScaledVector(sightline, distance);
    camera.updateMatrixWorld();
    onViewChange();
  }

  function showIntake() {
    atOpening = true;
    focus.copy(opening);
    applyView();
  }

  function resize(width, height, leftInset, bottomInset, topInset = 0) {
    camera.setViewOffset(width, height, -leftInset / 2, (bottomInset - topInset) / 2, width, height);
    const clearWidth = width - leftInset;
    const clearHeight = height - topInset - bottomInset;
    // Reveal more of the road as space opens up. Keep eye height and pitch
    // fixed so a narrow desktop window has the same perspective as a wide one.
    const { lerp, clamp } = THREE.MathUtils;
    const reach = clamp((clearWidth / height - .54) / .65, 0, 1);
    const wide = clamp((camera.aspect - 1.6) / .7, 0, 1);
    opening.set(lerp(-3.6, .1, reach), .35, lerp(lerp(-3.8, -3.15, reach), -1.6, wide));
    // Measure the vertical span at the focal plane in tiles. Base the lens
    // on the window so switching inspector docks doesn't magnify the road.
    const span = lerp(13.5, 9.5, wide);
    let zoom = 2 * distance * tangent / span;
    function fit(x, y, z) {
      offset.set(x, y, z).sub(opening);
      const depth = distance - offset.dot(sightline);
      zoom = Math.min(zoom,
        depth * tangent * clearWidth / (height * Math.abs(offset.dot(right))),
        depth * tangent * clearHeight / (height * Math.abs(offset.dot(up))));
    }
    for (const point of intake) fit(...point);
    // Extend the near and right edges of the fit from the crossing to the bend.
    fit(lerp(-4.5, -6.55, reach), 0, lerp(-1.5, .55, reach));
    fit(lerp(.1, 6.5, reach), 0, lerp(-1.6, 1.5, reach));
    fit(lerp(.1, 7.5, reach), .4, -1.5);
    camera.zoom = zoom * .97;
    camera.updateProjectionMatrix();
    if (atOpening) showIntake();
    else applyView();
  }

  function deckPoint(x, y, result) {
    const { fullWidth, fullHeight } = camera.view;
    result.set(2 * x / fullWidth - 1, 1 - 2 * y / fullHeight, 0).unproject(camera).sub(camera.position);
    // Rays above the far gallery approach the horizon. Use center-speed
    // panning there instead of letting a small drag fling the camera away.
    if (result.y > result.dot(sightline) * sightline.y / 2) return false;
    result.multiplyScalar(-camera.position.y / result.y);
    result.y = 0;
    return true;
  }

  function panBy(dx, dy, from) {
    atOpening = false;
    if (from && deckPoint(from.x, from.y, dragStart) && deckPoint(from.x + dx, from.y + dy, dragEnd)) {
      focus.add(dragStart.sub(dragEnd));
    } else {
      const scale = 2 * tangent * distance / (camera.view.fullHeight * camera.zoom);
      focus.addScaledVector(right, -dx * scale).addScaledVector(forward, dy * scale / sightline.y);
    }
    applyView();
  }

  return {
    camera, resize, showIntake, panBy,
    distance,
    get view() {
      offset.copy(focus).sub(target);
      return { panX: offset.dot(right), panY: offset.dot(forward) * savedPanScale, zoom: camera.zoom, atOpening };
    },
    restoreView(view) {
      if (!view || ![view.panX, view.panY, view.zoom].every(Number.isFinite)) return;
      if (view.atOpening || (view.atOpening === undefined && view.panX === 0 && view.panY === 0 && view.zoom === 1)) {
        showIntake();
        return;
      }
      atOpening = false;
      focus.copy(target).addScaledVector(right, view.panX).addScaledVector(forward, view.panY / savedPanScale);
      applyView();
    },
  };
}

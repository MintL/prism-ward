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
const firstBend = [...intake, [-6.55, 0, .55], [6.5, 0, 1.5], [7.5, .4, -1.5]];
const firstCrossing = [...intake, [-4.5, 0, -1.5], [.1, 0, -1.6]];

export function createYardCamera(bounds, onViewChange) {
  const camera = new THREE.PerspectiveCamera(36, 1, .5, 160);
  const opening = target.clone();
  const focus = target.clone();
  const offset = new THREE.Vector3();
  const dragStart = new THREE.Vector3();
  const dragEnd = new THREE.Vector3();
  const tangent = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  let distance = 16;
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
    const horizontalFit = (width - leftInset) / width;
    const verticalFit = (height - topInset - bottomInset) / height;
    // Keep the eye close to the bridges even in portrait. Fit the opening
    // with the lens alone so narrow screens retain the depth of the works.
    const phone = Math.min(width, height) <= 540 && Math.max(width, height) <= 1000;
    distance = phone ? 12 : 16;
    opening.set(phone ? -3.6 : .1, .35, phone ? -3.8 : -3.15);
    let zoom = 3;
    for (const [x, y, z] of phone ? firstCrossing : firstBend) {
      offset.set(x, y, z).sub(opening);
      const depth = distance - offset.dot(sightline);
      zoom = Math.min(zoom,
        depth * tangent * camera.aspect * horizontalFit / Math.abs(offset.dot(right)),
        depth * tangent * verticalFit / Math.abs(offset.dot(up)));
    }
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
    get distance() { return distance; },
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

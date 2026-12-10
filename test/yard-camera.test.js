import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import level from '../src/furnace-level.json' with { type: 'json' };
import { createYardCamera } from '../src/yard-camera.js';

const desktop = [1280, 800, 325, 0];
const portrait = [390, 844, 0, 120];
const landscape = [844, 390, 0, 135, 125];

function project(camera, x, y, z) {
  const point = new Vector3(x, y, z).project(camera);
  return {
    x: (1 + point.x) * camera.view.fullWidth / 2,
    y: (1 - point.y) * camera.view.fullHeight / 2,
  };
}

test('the raised opening keeps the intake, starting crystals and crossing clear of the inspector', () => {
  const rig = createYardCamera(level.bounds, () => {});
  const tall = [1024, 1440, 298, 0, 60];
  const shallow = [1480, 510, 0, 112, 60];
  for (const size of [desktop, portrait, landscape, tall, shallow]) {
    const [width, height, left, bottom, top = 0] = size;
    rig.resize(...size);
    const points = [[-7.3, 1.35, -5.3], [-4, 0, -2], [-2, 1, -5], [-2.5, .15, -3.5]];
    if (size === desktop || size === shallow) points.push([6.5, 0, 1.5], [7, 0, -2]);
    for (const point of points) {
      const { x, y } = project(rig.camera, ...point);
      assert.ok(x > left && x < width && y > top && y < height - bottom, point.join(', '));
    }
    const direction = rig.camera.getWorldDirection(new Vector3());
    assert.ok(-direction.y > Math.sin(40 * Math.PI / 180));
  }
});

test('resizing across desktop layout boundaries keeps the crossing at a consistent scale', () => {
  const rig = createYardCamera(level.bounds, () => {});
  function tileWidth(size) {
    rig.resize(...size);
    return project(rig.camera, -2, .15, -3.5).x - project(rig.camera, -3, .15, -3.5).x;
  }
  for (const [before, after] of [
    [[540, 1000, 0, 84, 48], [541, 1000, 0, 84, 48]],
    [[959, 850, 0, 112, 60], [960, 850, 298, 0, 60]],
    [[960, 579, 0, 112, 60], [960, 580, 298, 0, 60]],
    [[1640, 579, 0, 112, 60], [1640, 580, 350, 0, 60]],
  ]) {
    const width = tileWidth(before);
    const eyeHeight = rig.camera.position.y;
    assert.ok(Math.abs(tileWidth(after) / width - 1) < .05, before.join(', '));
    assert.equal(rig.camera.position.y, eyeHeight);
  }
  // A tall split window should show less road without miniaturizing the tiles.
  assert.ok(tileWidth([610, 1024, 0, 84, 52]) > tileWidth(desktop));
});

test('dragging tracks the grabbed paving while each farther layer moves less', () => {
  for (const size of [desktop, portrait, landscape]) {
    const rig = createYardCamera(level.bounds, () => {});
    rig.resize(...size);
    const layers = [[-4, 0, -2], [0, -1.48, -13.6], [1, -1, -19.5], [0, 0, -24.5]];
    const positions = () => layers.map(point => project(rig.camera, ...point));
    const before = positions();
    rig.panBy(80, 0, before[0]);
    const [deck, pipe, flue, wall] = positions().map((p, i) => p.x - before[i].x);
    assert.ok(Math.abs(deck - 80) < 1e-6);
    assert.ok(deck > pipe && pipe > flue && flue > wall && wall > 0);
    assert.ok(wall < deck * .6);
    const bridge = project(rig.camera, -1, 0, 0);
    rig.panBy(-25, -35, bridge);
    const end = project(rig.camera, -1, 0, 0);
    assert.ok(Math.abs(end.x - bridge.x + 25) < 1e-6 && Math.abs(end.y - bridge.y + 35) < 1e-6);
  }
});

test('old saves keep their ground focus across tilt and screen changes, and reset returns to the intake', () => {
  const rig = createYardCamera(level.bounds, () => {});
  rig.resize(...desktop);
  const opening = rig.camera.position.clone();
  // Previous camera offsets for the phone intake at (-3.6, -3.8).
  rig.restoreView({ panX: -3.2470359407076494, panY: 1.8542309962979493, zoom: 1, atOpening: false });
  rig.resize(...portrait);
  const center = project(rig.camera, -3.6, .35, -3.8);
  assert.ok(Math.abs(center.x - 195) < 1 && Math.abs(center.y - 362) < 1);
  rig.panBy(-56, -56);
  const saved = rig.view;
  const position = rig.camera.position.clone();
  rig.showIntake();
  rig.restoreView(saved);
  assert.ok(rig.camera.position.distanceTo(position) < 1e-6);
  rig.resize(...desktop);
  rig.showIntake();
  assert.ok(rig.camera.position.distanceTo(opening) < 1e-6);
});

test('extreme drags and high sky gestures cannot lose the yard', () => {
  const rig = createYardCamera(level.bounds, () => {});
  rig.resize(...portrait);
  for (const sign of [-1, 1]) {
    rig.panBy(5000 * sign, 5000 * sign, { x: 150, y: 1 });
    const focus = rig.camera.getWorldDirection(new Vector3()).multiplyScalar(rig.distance).add(rig.camera.position);
    assert.ok(Math.abs(focus.x) <= 8.001 && focus.z >= -6.001 && focus.z <= 7.001);
  }
});

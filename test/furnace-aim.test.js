import test from 'node:test';
import assert from 'node:assert/strict';
import level from '../src/furnace-level.json' with { type: 'json' };
import { Ward, cellKey } from '../src/ward.js';
import { aimedBeam, beamIntersection, touchesBeam } from '../src/free-beam.js';

function setup() {
  const ward = new Ward(level);
  for (const [site, element] of ['fire', 'water'].entries()) {
    ward.chooseReward(element);
    ward.build(site, site + 1);
    ward.pointAt(site, 0, 0);
  }
  return ward;
}

test('free aim clips at the yard boundary and rejects parallel or backwards intersections', () => {
  const east = aimedBeam({ x: 0, z: 0 }, 1, level.bounds);
  assert.equal(east.length, 8.5);
  assert.ok(touchesBeam(east, { x: 1.5, z: .20 }));
  assert.ok(!touchesBeam(east, { x: 9, z: 0 }));
  assert.ok(!touchesBeam(east, { x: 1.5, z: .26 }));
  for (const [x, facing] of [[2, 1], [-2, 0]]) {
    assert.equal(beamIntersection(east, aimedBeam({ x, z: 2 }, facing, level.bounds)), null);
  }
});

test('sweeping Fire onto a stationary enemy bursts once, including across a save', () => {
  const ward = setup();
  const water = ward.towers.get(1).ray;
  ward.toggleWave();
  ward.update(0);
  ward.spawned = ward.waveSize;
  const enemy = ward.enemies[0];
  Object.assign(enemy, { x: -.20, z: -.50, health: 500 });
  ward.enemies = [enemy];
  assert.equal(ward.update(0).length, 0);
  ward.pointAt(0, enemy.x, enemy.z);
  assert.deepEqual(ward.update(0).map(e => e.type), ['steam']);
  assert.equal(ward.towers.get(1).ray, water);
  const resumed = Ward.restore(JSON.parse(JSON.stringify(ward.snapshot())), level);
  assert.equal(resumed.update(0).length, 0);
  resumed.pointAt(0, -6, 6);
  resumed.update(0);
  resumed.pointAt(0, enemy.x, enemy.z);
  assert.equal(resumed.update(0)[0].type, 'steam');
});

test('the wave walks both switchbacks before reaching the furnace core', () => {
  const ward = setup();
  ward.toggleWave();
  ward.update(0);
  const walked = new Set(ward.enemies[0].path.map(p => cellKey(Math.round(p.x), Math.round(p.z))));
  for (const {x,z} of level.route) assert.ok(walked.has(cellKey(x,z)));
  for (const step of walked) assert.ok(ward.roadCells.has(step));
});

test('four beams meeting on one tile resolve each distinct pair once', () => {
  const ward = setup();
  ward.addCrystal('ice');
  ward.addCrystal('earth');
  ward.build(2, 3);
  ward.build(3, 4);
  ward.pointAt(2, 0, 0);
  ward.pointAt(3, 0, 0);
  assert.equal(ward.crossings.size, 6);
  ward.toggleWave();
  ward.update(0);
  ward.spawned = ward.waveSize;
  const enemy = ward.enemies[0];
  Object.assign(enemy, {x: 0, z: 0, health: 500, heavy: true});
  ward.enemies = [enemy];
  assert.deepEqual(ward.update(0).map(event => event.type).sort(),
    ['freeze', 'heave', 'magma', 'mud', 'shock', 'steam']);
  assert.deepEqual(Ward.restore(ward.snapshot(), level).update(0), []);
});

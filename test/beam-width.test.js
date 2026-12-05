import test from 'node:test';
import assert from 'node:assert/strict';
import { Ward, waveSize } from '../src/ward.js';

test('each width hits only the covered part of its row', () => {
  const ward = new Ward();
  ward.build(0, 'fire');
  for (const tier of [1, 2, 3]) {
    ward.phase = 'ready';
    ward.toggleWave();
    ward.update(.01);
    const example = ward.enemies[0];
    ward.enemies = [0, .29, .37, .49].map(offset => ({ ...example, z: 1 + offset }));
    ward.update(.01);
    assert.deepEqual(ward.enemies.map(enemy => enemy.burning), [true, true, tier >= 2, tier === 3]);
    assert.equal(ward.widen(0), tier < 3);
  }
  ward.rotate(0);
  assert.equal(ward.towers.get(0).tier, 3);
  ward.remove(0);
  ward.build(0, 'water');
  assert.equal(ward.towers.get(0).tier, 1);
});

test('crossing triggers on entering both strips within the same tile', () => {
  const ward = new Ward();
  ward.build(0, 'fire');
  ward.build(3, 'water');
  ward.toggleWave();
  ward.update(.01);
  const enemy = ward.enemies[0];
  ward.enemies = [enemy];
  Object.assign(enemy, { x: 2.30, z: 1, health: 500 });
  assert.equal(ward.update(.01).length, 0);
  ward.widen(3);
  Object.assign(enemy, { x: 2.30, z: 1 });
  assert.equal(ward.update(.01)[0].type, 'steam');
  Object.assign(enemy, { x: 2.30, z: 1 });
  assert.equal(ward.update(.01).length, 0);
  assert.deepEqual(ward.previewCrossing(3, 0, 'water'), { x: 2, z: 1, width: 2/3, depth: 1/3 });
});

test('groups take separate files around the bend and finish the wave', () => {
  const ward = new Ward();
  ward.toggleWave();
  // Keep the unprotected core alive to observe every breach.
  ward.core = waveSize + 1;
  let breaches = 0;
  let spawned = 0;
  for (let frame = 0; frame < 3600 && ward.phase === 'running'; frame++) {
    const events = ward.update(1/60);
    breaches += events.filter(event => event.type === 'breached').length;
    const count = ward.spawned - spawned;
    if (count) {
      assert.ok(count <= 3);
      const group = ward.enemies.slice(-count);
      assert.equal(new Set(group.map(enemy => enemy.z)).size, count);
      spawned += count;
    }
    for (const enemy of ward.enemies) {
      assert.ok(Math.abs(enemy.z - 1) < .5 || Math.abs(enemy.x - 2) < .5);
    }
  }
  assert.equal(breaches, waveSize);
  assert.equal(ward.phase, 'won');
});

test('full-width crossing reacts to body contact across a tile boundary', () => {
  const ward = new Ward();
  ward.build(0, 'fire');
  ward.build(3, 'water');
  ward.widen(3);
  ward.widen(3);
  ward.toggleWave();
  ward.update(.01);
  const enemy = ward.enemies[0];
  ward.enemies = [enemy];
  Object.assign(enemy, { x: 2.55, z: 1, health: 500 });
  assert.equal(ward.update(.01)[0].type, 'steam');
  Object.assign(enemy, { x: 2.60, z: 1 });
  assert.equal(ward.update(.01).length, 0);
  assert.equal(enemy.lastCrossing, null);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { Ward, coreCapacity } from '../src/ward.js';

test('early send and countdown advance one wave each and preserve the ward', () => {
  const ward = new Ward();
  ward.build(0, 'fire');
  ward.toggleWave();
  ward.core--;
  const sizes = [];
  for (let index = 0; index < 3; index++) {
    assert.equal(ward.waveIndex, index);
    assert.equal(ward.phase, 'running');
    sizes.push(ward.waveSize);

    // Resolve the last enemy to exercise the normal end-of-wave transition.
    ward.update(0);
    ward.spawned = ward.waveSize;
    for (const enemy of ward.enemies) enemy.health = 0;
    ward.update(0);
    if (index === 2) break;

    assert.equal(ward.phase, 'intermission');
    const duration = ward.countdown;
    ward.update(duration / 2);
    assert.equal(ward.countdown, duration / 2);
    if (index === 0) ward.toggleWave();
    else ward.update(ward.countdown);
    assert.equal(ward.core, coreCapacity - 1);
    assert.equal(ward.towers.get(0).element, 'fire');
    assert.equal(ward.banished, 0);
  }
  assert.ok(sizes[0] < sizes[1] && sizes[1] < sizes[2]);
  assert.equal(ward.phase, 'won');
  ward.update(60);
  assert.equal(ward.phase, 'won');
  ward.toggleWave();
  assert.equal(ward.waveIndex, 0);
  assert.equal(ward.core, coreCapacity);
});

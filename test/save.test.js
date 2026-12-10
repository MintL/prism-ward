import test from 'node:test';
import assert from 'node:assert/strict';
import { Ward } from '../src/ward.js';

const reload = ward => Ward.restore(JSON.parse(JSON.stringify(ward.snapshot())));

test('score counts banishments across waves, saves and retries without counting breaches', () => {
  const ward = new Ward();
  ward.chooseReward('fire');
  ward.chooseReward('water');
  assert.equal(ward.score, 0);
  ward.toggleWave();
  while (ward.spawned < ward.waveSize) {
    ward.spawnIn = 0;
    ward.update(0);
  }
  const cleared = ward.waveSize - 1;
  for (const enemy of ward.enemies.slice(0, cleared)) enemy.health = 0;
  ward.update(120);
  assert.equal(ward.phase, 'draft');
  assert.equal(ward.score, cleared);
  ward.chooseReward('upgrade', 1);
  const checkpoint = ward.snapshot();
  assert.equal(ward.banished, 0);
  assert.equal(ward.score, cleared);
  ward.toggleWave();
  ward.update(0);
  ward.enemies[0].health = 0;
  ward.update(0);
  assert.equal(reload(ward).score, cleared + 1);
  assert.equal(Ward.restore(checkpoint).score, cleared);

  // Older saves retained the previous wave's spawn count until the next start.
  delete checkpoint.previousBanishes;
  assert.equal(Ward.restore(checkpoint).score, cleared);
  const legacy = ward.snapshot();
  delete legacy.previousBanishes;
  assert.equal(Ward.restore(legacy).score, cleared + 1);
});

test('restored draft cards still grant the chosen rewards', () => {
  const ward = reload(new Ward());
  assert.equal(ward.chooseReward('veiled'), true);
  const next = reload(ward);
  assert.deepEqual(next.offer, ward.offer);
  next.chooseReward('water');
  next.dealDraft();
  const reward = reload(next);
  reward.chooseReward('upgrade', 1);
  assert.equal(reward.inventory[0], reward.crystals[0]);
  assert.equal(reward.inventory[0].upgrades, 2);
});

for (const cut of ['kiln', 'ember']) {
  test('reload preserves combat and crystal references for the ' + cut + ' cut', () => {
    const ward = new Ward();
    ward.chooseReward('fire');
    ward.chooseReward('water');
    ward.build(0, 1);
    ward.build(1, 2);
    ward.dealDraft();
    ward.chooseReward('sharpen', 1, cut);
    ward.toggleWave();
    ward.update(.05);
    ward.toggleWave();
    const restored = reload(ward);
    assert.deepEqual(restored.snapshot(), ward.snapshot());
    assert.deepEqual(restored.crossings, ward.crossings);
    for (const game of [ward, restored]) {
      if (cut === 'ember') game.rotate(0);
      game.toggleWave();
      game.update(.05);
    }
    assert.deepEqual(restored.snapshot(), ward.snapshot());
  });
}

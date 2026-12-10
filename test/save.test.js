import test from 'node:test';
import assert from 'node:assert/strict';
import { Ward } from '../src/ward.js';

const reload = ward => Ward.restore(JSON.parse(JSON.stringify(ward.snapshot())));

test('the 15-life core preserves damage on reload and when upgrading five-life saves', () => {
  const ward = new Ward();
  assert.equal(ward.core, 15);
  ward.core = 12;
  assert.equal(reload(ward).core, 12);
  const old = ward.snapshot();
  delete old.coreCapacity;
  for (const [core, expected] of [[5, 15], [2, 12], [0, 0]]) {
    assert.equal(Ward.restore({ ...old, core }).core, expected);
  }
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

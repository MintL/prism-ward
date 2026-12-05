import test from 'node:test';
import assert from 'node:assert/strict';
import { Ward } from '../src/ward.js';

test('two opening picks, one reward between waves, and a fresh level inventory', () => {
  for (const element of ['fire', 'water']) {
    const ward = new Ward();
    assert.deepEqual(ward.inventory, { fire: 0, water: 0 });
    for (let pick = 0; pick < 2; pick++) {
      assert.equal(ward.openingPicks, 2 - pick);
      ward.toggleWave();
      assert.equal(ward.phase, 'draft');
      assert.equal(new Set(ward.offer.map(card => card.id)).size, 3);
      assert.ok(ward.offer.every(card => card.crystal));
      assert.ok(ward.offer.some(card => pick ? card.stat === element : card.stat === card.crystal));
      assert.ok(ward.chooseReward(ward.offer.find(card => card.crystal === element).id));
    }
    assert.equal(ward.inventory[element], 2);
    ward.build(0, element);
    ward.build(1, element);
    assert.equal(ward.chooseReward('ember'), false);

    for (let wave = 0; wave < 3; wave++) {
      assert.equal(ward.waveIndex, wave);
      assert.equal(ward.phase, 'ready');
      ward.toggleWave();
      ward.update(0);
      ward.spawned = ward.waveSize;
      for (const enemy of ward.enemies) enemy.health = 0;
      ward.update(0);
      if (wave === 2) break;
      ward.update(120);
      ward.toggleWave();
      assert.equal(ward.phase, 'draft');
      assert.equal(new Set(ward.offer.map(card => card.id)).size, 3);
      assert.equal(ward.chooseReward('unknown'), false);
      const oldDamage = ward.damage[element];
      assert.ok(ward.chooseReward(ward.offer.find(card => card.stat === element).id));
      assert.ok(ward.damage[element] > oldDamage);
      assert.equal(ward.towers.size, 2);
    }
    assert.equal(ward.phase, 'won');
    const fresh = new Ward();
    assert.deepEqual(fresh.inventory, { fire: 0, water: 0 });
    assert.equal(fresh.towers.size, 0);
    assert.equal(fresh.openingPicks, 2);
    assert.ok(fresh.damage[element] < ward.damage[element]);
  }
});

test('a Water-only opening can draft direct beam damage and apply it without a crossing', () => {
  const ward = new Ward();
  ward.chooseReward(ward.offer.find(card => card.crystal === 'water').id);
  assert.ok(ward.chooseReward('scald'));
  ward.build(0, 'water');
  ward.toggleWave();
  ward.update(0);
  const target = ward.enemies[0];
  const before = target.health;
  ward.update(.25);
  assert.equal(ward.crossings.size, 0);
  assert.equal(before - target.health, ward.damage.water * .25);
});

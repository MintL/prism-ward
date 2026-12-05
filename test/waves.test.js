import test from 'node:test';
import assert from 'node:assert/strict';
import { Ward } from '../src/ward.js';

test('two opening picks, one reward between waves, and a fresh level inventory', () => {
  for (const element of ['fire', 'water']) {
    const ward = new Ward();
    assert.deepEqual(ward.inventory, []);
    for (let pick = 0; pick < 2; pick++) {
      assert.equal(ward.openingPicks, 2 - pick);
      ward.toggleWave();
      assert.equal(ward.phase, 'draft');
      assert.equal(new Set(ward.offer.map(card => card.id)).size, 3);
      assert.ok(ward.offer.every(card => card.crystal));
      assert.ok(ward.offer.every(card => card.damage > 0));
      assert.ok(ward.chooseReward(ward.offer.find(card => card.crystal === element).id));
    }
    assert.equal(ward.inventory.length, 2);
    ward.build(0, 1);
    const [first, second] = ward.inventory;
    const firstDamage = first.damage;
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
      assert.equal(ward.chooseReward('sharpen', 999), false);
      if (wave === 0) {
        const oldDamage = second.damage;
        assert.ok(ward.chooseReward('sharpen', second.id));
        assert.equal(second.damage, oldDamage + 12);
        assert.equal(first.damage, firstDamage);
        ward.build(1, second.id);
      } else {
        const oldDamage = second.damage;
        assert.deepEqual(ward.upgradeTargets, [first]);
        assert.equal(ward.chooseReward('sharpen', second.id), false);
        assert.equal(second.damage, oldDamage);
        assert.ok(ward.chooseReward('sharpen', first.id));
        assert.equal(first.damage, firstDamage + 12);
      }
      assert.equal(ward.towers.size, 2);
    }
    assert.equal(ward.phase, 'won');
    ward.dealDraft();
    assert.equal(new Set(ward.offer.map(card => card.id)).size, 3);
    assert.ok(ward.offer.every(card => card.crystal));
    const fresh = new Ward();
    assert.deepEqual(fresh.inventory, []);
    assert.equal(fresh.towers.size, 0);
    assert.equal(fresh.openingPicks, 2);
  }
});

test('a Water-only opening can draft direct beam damage and apply it without a crossing', () => {
  const ward = new Ward();
  ward.chooseReward(ward.offer.find(card => card.crystal === 'water').id);
  assert.ok(ward.chooseReward('scald'));
  ward.build(0, 2);
  ward.toggleWave();
  ward.update(0);
  const target = ward.enemies[0];
  const before = target.health;
  ward.update(.25);
  assert.equal(ward.crossings.size, 0);
  assert.equal(before - target.health, ward.inventory[1].damage * .25);
});

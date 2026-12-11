import test from 'node:test';
import assert from 'node:assert/strict';
import { Ward, fragmentLifetime } from '../src/ward.js';

test('two opening picks, one reward between waves, and a fresh level inventory', () => {
  for (const element of ['fire', 'water']) {
    const ward = new Ward();
    assert.deepEqual(ward.inventory, Array(8).fill(null));
    for (let pick = 0; pick < 2; pick++) {
      assert.equal(ward.openingPicks, 2 - pick);
      ward.toggleWave();
      assert.equal(ward.phase, 'draft');
      assert.equal(new Set(ward.offer.map(card => card.id)).size, 3);
      assert.ok(ward.offer.some(card => card.damage > 0));
      assert.ok(ward.chooseReward(ward.offer.find(card => card.crystal === element).id));
    }
    assert.equal(ward.inventory.filter(Boolean).length, 2);
    ward.build(0, 1);
    const [first, second] = ward.crystals;
    const firstDamage = first.damage;
    assert.equal(ward.chooseReward('ember'), false);

    for (let wave = 0; wave < 10; wave++) {
      assert.equal(ward.waveIndex, wave);
      assert.equal(ward.phase, 'ready');
      ward.toggleWave();
      ward.update(0);
      ward.spawned = ward.waveSize;
      for (const enemy of ward.enemies) enemy.health = 0;
      ward.update(0);
      assert.equal(ward.phase, 'running');
      const balance = ward.fragments;
      const pending = ward.fragmentDrops.length;
      assert.ok(pending > 0);
      ward.update(fragmentLifetime - .1);
      const resumed = Ward.restore(ward.snapshot());
      resumed.update(.11);
      ward.update(.11);
      assert.equal(ward.fragments, balance + pending);
      assert.equal(resumed.fragments, ward.fragments);
      assert.equal(ward.fragmentDrops.length, 0);
      if (wave === 9) break;
      ward.update(120);
      ward.toggleWave();
      assert.equal(ward.phase, 'draft');
      assert.equal(new Set(ward.offer.map(card => card.id)).size, 3);
      assert.equal(ward.chooseReward('unknown'), false);
      assert.equal(ward.chooseReward('sharpen', 999), false);
      assert.ok(ward.chooseReward('upgrade', second.id));
      assert.equal(second.upgrades, wave + 1);
      assert.equal(second.damage, firstDamage + 6 * (wave + 1));
      assert.equal(first.damage, firstDamage);
      if (wave === 0) ward.build(1, second.id);
      assert.equal(ward.towers.size, 2);
    }
    assert.equal(ward.phase, 'won');
    ward.dealDraft();
    assert.equal(new Set(ward.offer.map(card => card.id)).size, 3);
    assert.ok(ward.offer.some(card => card.id === 'upgrade'));
    const fresh = new Ward();
    assert.deepEqual(fresh.inventory, Array(8).fill(null));
    assert.equal(fresh.towers.size, 0);
    assert.equal(fresh.openingPicks, 2);
  }
});

test('a Water-only opening can draft direct beam damage and apply it without a crossing', () => {
  const ward = new Ward();
  ward.chooseReward(ward.offer.find(card => card.crystal === 'water').id);
  assert.ok(ward.chooseReward('water'));
  ward.build(0, 2);
  ward.toggleWave();
  ward.update(0);
  const target = ward.enemies[0];
  const before = target.health;
  ward.update(.25);
  assert.equal(ward.crossings.size, 0);
  assert.equal(before - target.health, ward.towers.get(0).crystal.damage * .25);
});

test('each elemental cut survives moves and upgrades in either order', () => {
  for (const [element, cut] of [['fire', 'ember'], ['fire', 'kiln'], ['water', 'undertow'], ['water', 'pressure']]) {
    const ward = new Ward();
    ward.chooseReward(element);
    ward.chooseReward('veiled');
    const [target, veiled] = ward.inventory;
    assert.equal(veiled.upgrades, 1);
    assert.equal(veiled.cut, null);
    const base = target.damage;
    ward.build(0, target.id);
    for (const [reward, branch] of [['upgrade'], ['sharpen', cut], ['upgrade']]) {
      ward.dealDraft();
      if (reward === 'sharpen') assert.equal(ward.chooseReward(reward, target.id, 'invalid'), false);
      assert.ok(ward.chooseReward(reward, target.id, branch));
    }
    ward.dealDraft();
    assert.equal(ward.chooseReward('sharpen', target.id, cut), false);
    assert.equal(target.damage, base + 12 + (target.cut.bonus ?? 0));
    assert.equal(target.cut.id, cut);
    assert.ok(ward.build(3, target.id));
    assert.equal(ward.towers.has(0), false);
    assert.equal(ward.towers.get(3).crystal, target);
  }
});

test('later waves grow in size and durability, with fast unarmored runners from wave four', () => {
  const ward = new Ward();
  ward.chooseReward('fire');
  ward.chooseReward('water');
  let previousSize = 0;
  let previousAverage = 0;
  for (let wave = 0; wave < 10; wave++) {
    ward.waveIndex = wave;
    ward.phase = 'ready';
    ward.toggleWave();
    while (ward.spawned < ward.waveSize) {
      ward.spawnIn = 0;
      ward.update(0);
    }
    const average = ward.enemies.reduce((sum, enemy) => sum + enemy.maxHealth, 0) / ward.waveSize;
    assert.ok(ward.waveSize > previousSize);
    assert.ok(average > previousAverage);
    previousSize = ward.waveSize;
    previousAverage = average;
    const runners = ward.enemies.filter(enemy => enemy.kind === 'runner');
    assert.equal(runners.length > 0, wave >= 3);
    if (!runners.length) continue;
    assert.ok(runners.every(enemy => !enemy.heavy && !enemy.armor));
    const resumed = Ward.restore(ward.snapshot());
    resumed.update(.25);
    const runner = resumed.enemies.find(enemy => enemy.kind === 'runner');
    const walker = resumed.enemies[0];
    assert.ok(runner.distance > walker.distance);
    assert.ok(runner.maxHealth < walker.maxHealth);
  }
});

test('wave preview counts match every enemy spawned, including runners and golems', () => {
  const ward = new Ward();
  ward.chooseReward('fire');
  ward.chooseReward('water');
  for (let index = 0; index < 10; index++) {
    ward.waveIndex = index;
    ward.phase = 'running';
    ward.enemies = [];
    ward.spawned = 0;
    const counts = ward.waveComposition;
    assert.equal(counts.golem > 0, index > 0);
    assert.equal(counts.runner > 0, index >= 3);
    while (ward.spawned < ward.waveSize) {
      ward.spawnIn = 0;
      ward.update(0);
    }
    for (const [kind, count] of Object.entries(counts)) {
      assert.equal(ward.enemies.filter(enemy => enemy.kind === kind).length, count);
    }
  }
});

test('wave selection keeps the defense and restores wave-start life without carrying combat forward', () => {
  const ward = new Ward();
  ward.chooseReward('fire');
  ward.chooseReward('water');
  ward.build(0, 1);
  ward.dealDraft();
  ward.chooseReward('upgrade', 1);
  ward.core = 12;
  const checkpoint = ward.snapshot();
  ward.toggleWave();
  ward.update(.1);
  ward.core = 7;

  const last = ward.prepareWave(9, checkpoint);
  assert.equal(last.phase, 'ready');
  assert.equal(last.core, 12);
  assert.equal(last.waveIndex, 9);
  assert.deepEqual(last.snapshot().crystals, checkpoint.crystals);
  assert.equal(last.enemies.length, 0);
  assert.equal(last.spawned, 0);
  assert.equal(last.banished, 0);
  assert.equal(last.spawnIn, 0);
  assert.deepEqual(ward.prepareWave(1, checkpoint).snapshot(), checkpoint);

  const lastCheckpoint = last.snapshot();
  last.toggleWave();
  last.update(.1);
  last.spawned = last.waveSize;
  last.phase = 'lost';
  last.core = 0;
  const first = last.prepareWave(0, lastCheckpoint);
  assert.equal(first.waveIndex, 0);
  assert.equal(first.core, 12);
  assert.deepEqual(Ward.restore(first.snapshot()).snapshot(), first.snapshot());
});

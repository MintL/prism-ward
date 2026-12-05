import test from 'node:test';
import assert from 'node:assert/strict';
import { Ward, roadCells, cellKey } from '../src/ward.js';

test('Fire damages every construct in covered cells, including the outer margins', () => {
  const ward = new Ward();
  ward.chooseReward('fire');
  ward.chooseReward('water');
  ward.build(0, 1);
  ward.toggleWave();
  ward.update(.01);
  const example = ward.enemies[0];
  const positions = [[-4.49,.51],[-2,1.49],[5.49,1],[-4.51,1],[0,1.51],[5.51,1]];
  ward.enemies = positions.map(([x,z]) => ({ ...example, x, z, health: 40 }));
  ward.update(.01);
  assert.deepEqual(ward.enemies.map(enemy => enemy.health < 40), [true,true,true,false,false,false]);
});

test('the entire crossing cell soaks and bursts once per entry', () => {
  const ward = new Ward();
  ward.chooseReward('fire');
  ward.chooseReward('water');
  ward.build(0, 1);
  ward.build(3, 2);
  ward.toggleWave();
  ward.update(.01);
  const enemy = ward.enemies[0];
  ward.enemies = [enemy];
  Object.assign(enemy, { x: 2.49, z: 1.49, health: 500 });
  assert.equal(ward.update(0)[0].type, 'steam');
  assert.ok(enemy.burning && enemy.wetFor > 0);
  assert.equal(ward.update(0).length, 0);
  enemy.x = 2.51;
  ward.update(0);
  assert.equal(enemy.lastCrossing, null);
  enemy.x = 2.49;
  assert.equal(ward.update(0)[0].type, 'steam');
  ward.rotate(3);
  assert.equal(ward.crossings.size, 0);
});

test('groups move laterally, round the bend and reach the core on the paved road', t => {
  let seed = 49;
  t.mock.method(Math, 'random', () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2**32;
  });
  const ward = new Ward();
  ward.chooseReward('fire');
  ward.chooseReward('water');
  ward.toggleWave();
  ward.core = ward.waveSize + 1;
  let breaches = 0, largestGroup = 0;
  let drifted = false, roundedBend = false;
  for (let frame = 0; frame < 3600 && ward.phase === 'running'; frame++) {
    const previousDistance = new Map(ward.enemies.map(enemy => [enemy, enemy.distance]));
    const spawned = ward.spawned;
    const events = ward.update(1/60);
    breaches += events.filter(event => event.type === 'breached').length;
    const count = ward.spawned - spawned;
    largestGroup = Math.max(largestGroup, count);
    if (count > 1) {
      const starts = ward.enemies.slice(-count).map(enemy => enemy.path[0].x);
      assert.ok(Math.max(...starts) - Math.min(...starts) > .4);
    }
    for (const enemy of ward.enemies) {
      const step = enemy.distance - (previousDistance.get(enemy) ?? 0);
      assert.ok(Math.abs(step - 1/60) < 1e-10);
      assert.ok(roadCells.has(cellKey(Math.round(enemy.x), Math.round(enemy.z))));
      if (enemy.x < 1 && Math.abs(enemy.z - enemy.path[0].z) > .08) drifted = true;
      if (Math.abs(enemy.x - 2) < .5 && Math.abs(enemy.z - 1) < .5 &&
          enemy.facing > Math.PI * .6 && enemy.facing < Math.PI * .9) roundedBend = true;
    }
  }
  assert.ok(drifted && roundedBend);
  assert.equal(largestGroup, 3);
  assert.equal(breaches, ward.waveSize);
  assert.equal(ward.phase, 'draft');
});

test('only the Ember cut keeps burning after its beam rotates away', () => {
  for (const cut of ['ember', 'kiln']) {
    const ward = new Ward();
    ward.chooseReward('fire');
    ward.chooseReward('water');
    ward.dealDraft();
    assert.ok(ward.chooseReward('sharpen', 1, cut));
    ward.build(0, 1);
    ward.toggleWave();
    ward.update(.01);
    const enemy = ward.enemies[0];
    enemy.health = 100;
    ward.rotate(0);
    ward.update(.75);
    ward.update(.75);
    assert.equal(enemy.health, cut === 'ember' ? 100 - ward.towers.get(0).crystal.damage : 100);
  }
});

test('Kiln triples only continuous, fully heated contact and starts cold on re-entry', () => {
  const ward = new Ward();
  ward.chooseReward('fire');
  ward.chooseReward('water');
  ward.dealDraft();
  ward.chooseReward('sharpen', 1, 'kiln');
  ward.dealDraft();
  ward.chooseReward('upgrade', 1);
  ward.build(0, 1);
  ward.toggleWave();
  ward.update(0);
  ward.spawned = ward.waveSize;
  const enemy = ward.enemies[0];
  enemy.health = 500;
  const dps = ward.towers.get(0).crystal.damage;
  ward.update(1.5);
  assert.equal(enemy.health, 500 - 1.5 * dps);
  assert.equal(enemy.overheated, false);
  ward.update(1);
  assert.equal(enemy.health, 500 - 3.5 * dps);
  assert.equal(enemy.overheated, true);
  enemy.z = 0;
  ward.update(.1);
  enemy.z = 1;
  const before = enemy.health;
  ward.update(.5);
  assert.equal(enemy.health, before - .5 * dps);
  assert.equal(enemy.overheated, false);
});

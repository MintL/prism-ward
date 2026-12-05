import test from 'node:test';
import assert from 'node:assert/strict';
import { Ward, sites } from '../src/ward.js';

test('no two build sites can fire along the same line', () => {
  assert.equal(new Set(sites.map(site => site.x)).size, sites.length);
  assert.equal(new Set(sites.map(site => site.z)).size, sites.length);
});

test('each Fire and Water crossing follows its towers through placement, removal and rotation', () => {
  const ward = new Ward();
  ward.crystals = ['fire', 'fire', 'water', 'water'].map((element, index) => ({
    element, id: index + 1, site: null,
  }));
  ward.inventory.splice(0, 4, ...ward.crystals);
  assert.ok(ward.build(1, 3));
  assert.ok(ward.build(3, 4));
  const tiles = ['-1,1', '2,1'];
  assert.deepEqual([...ward.previewCrossings(0, 1, 'fire').keys()].sort(), tiles);
  assert.ok(ward.build(0, 1));
  assert.ok(ward.build(2, 2));
  assert.equal(ward.build(2, 4), false);
  assert.deepEqual([...ward.crossings.keys()].sort(), [...tiles, '2,-1'].sort());
  ward.remove(0);
  assert.deepEqual([...ward.crossings.keys()], ['2,-1']);
  ward.rotate(2);
  assert.equal(ward.crossings.size, 0);
});

test('a specific crystal frees its cell while socketed and returns intact when lifted', () => {
  const ward = new Ward();
  ward.chooseReward('fire');
  ward.chooseReward('fire');
  const [first, second] = ward.inventory;
  assert.ok(ward.build(0, second.id));
  assert.ok(ward.build(1, second.id));
  assert.equal(ward.towers.has(0), false);
  assert.ok(ward.build(0, second.id));
  assert.equal(ward.build(0, first.id), false);
  ward.rotate(0);
  assert.equal(ward.towers.get(0).crystal, second);
  assert.ok(ward.remove(0));
  assert.equal(second.site, null);
  assert.equal(ward.inventory[1], second);
  assert.ok(ward.build(3, second.id));
  assert.equal(ward.inventory[1], null);
  assert.equal(ward.inventory[0], first);
  assert.equal(ward.towers.get(3).crystal, second);
  assert.equal(first.site, null);
});

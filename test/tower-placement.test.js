import test from 'node:test';
import assert from 'node:assert/strict';
import { Ward, sites } from '../src/ward.js';

test('no two build sites can fire along the same line', () => {
  assert.equal(new Set(sites.map(site => site.x)).size, sites.length);
  assert.equal(new Set(sites.map(site => site.z)).size, sites.length);
});

test('each Fire and Water crossing follows its towers through placement, removal and rotation', () => {
  const ward = new Ward();
  ward.inventory = { fire: 2, water: 2 };
  assert.ok(ward.build(1, 'water'));
  assert.ok(ward.build(3, 'water'));
  const tiles = ['-1,1', '2,1'];
  assert.deepEqual([...ward.previewCrossings(0, 1, 'fire').keys()].sort(), tiles);
  assert.ok(ward.build(0, 'fire'));
  assert.ok(ward.build(2, 'fire'));
  assert.equal(ward.build(2, 'water'), false);
  assert.deepEqual([...ward.crossings.keys()].sort(), [...tiles, '2,-1'].sort());
  ward.remove(0);
  assert.deepEqual([...ward.crossings.keys()], ['2,-1']);
  ward.rotate(2);
  assert.equal(ward.crossings.size, 0);
});

test('each element has two crystals that can be lifted and socketed again', () => {
  const ward = new Ward();
  ward.inventory = { fire: 2, water: 2 };
  for (const element of ['fire', 'water']) {
    assert.equal(ward.inventory[element], 2);
    assert.ok(ward.build(0, element));
    assert.equal(ward.build(0, element), false);
    assert.ok(ward.build(1, element));
    ward.rotate(0);
    assert.equal(ward.inventory[element], 0);
    assert.equal(ward.build(2, element), false);
    assert.ok(ward.remove(0));
    assert.equal(ward.remove(0), false);
    assert.equal(ward.inventory[element], 1);
    assert.ok(ward.build(2, element));
    ward.remove(1);
    ward.remove(2);
    assert.equal(ward.inventory[element], 2);
  }
});

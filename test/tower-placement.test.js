import test from 'node:test';
import assert from 'node:assert/strict';
import { Ward, sites } from '../src/ward.js';

test('no two build sites can fire along the same line', () => {
  assert.equal(new Set(sites.map(site => site.x)).size, sites.length);
  assert.equal(new Set(sites.map(site => site.z)).size, sites.length);
});

test('each Fire and Water crossing follows its towers through placement, removal and rotation', () => {
  const ward = new Ward();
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

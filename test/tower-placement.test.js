import test from 'node:test';
import assert from 'node:assert/strict';
import { Ward } from '../src/ward.js';

test('all sites support towers and track overlapping Steam Burst crossings by tile', () => {
  const ward = new Ward();
  assert.ok(ward.build(1, 'water'));
  assert.ok(ward.build(3, 'water'));
  const tiles = ['-1,1', '2,1'];
  assert.deepEqual([...ward.previewCrossings(0, 1, 'fire').keys()].sort(), tiles);
  assert.ok(ward.build(0, 'fire'));
  assert.ok(ward.build(2, 'fire'));
  assert.equal(ward.build(2, 'water'), false);
  assert.deepEqual([...ward.crossings.keys()].sort(), tiles);
  ward.remove(0);
  assert.deepEqual([...ward.crossings.keys()].sort(), tiles);
  ward.rotate(2);
  assert.equal(ward.crossings.size, 0);
});

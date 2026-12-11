import test from 'node:test';
import assert from 'node:assert/strict';
import level from '../src/furnace-level.json' with { type: 'json' };
import { Ward, cellKey, magmaRadius, reactionRadius, steamRadius } from '../src/ward.js';
import { aimedBeam, beamIntersection, touchesBeam } from '../src/free-beam.js';

function setup(layout = level, startingSites = [5, 1], target = [-2.5, -3.5]) {
  const ward = new Ward(layout);
  for (const [site, element] of ['fire', 'water'].entries()) {
    ward.chooseReward(element);
    ward.build(startingSites[site], site + 1);
    ward.pointAt(startingSites[site], ...target);
  }
  return ward;
}

test('free aim clips at the yard boundary and rejects parallel or backwards intersections', () => {
  const east = aimedBeam({ x: 0, z: 0 }, 1, level);
  assert.equal(east.length, level.beamRange);
  assert.equal(aimedBeam({ x: 7, z: 0 }, 1, level).length, 1.5);
  assert.equal(aimedBeam({ x: 0, z: 0 }, .5, level).length, east.length);
  assert.ok(touchesBeam(east, { x: east.length, z: 0 }));
  assert.ok(!touchesBeam(east, { x: east.length + .01, z: 0 }));
  for (const [x, reachable] of [[east.length, true], [east.length + .01, false]]) {
    assert.equal(Boolean(beamIntersection(east, aimedBeam({ x, z: 1 }, 0, level))), reachable);
  }
  assert.ok(touchesBeam(east, { x: 1.5, z: .20 }));
  assert.ok(!touchesBeam(east, { x: 9, z: 0 }));
  assert.ok(!touchesBeam(east, { x: 1.5, z: .26 }));
  for (const [x, facing] of [[2, 1], [-2, 0]]) {
    assert.equal(beamIntersection(east, aimedBeam({ x, z: 2 }, facing, level)), null);
  }
});

test('running and paused waves lock the layout, including after reload', () => {
  const ward = setup();
  const before = ward.snapshot().crystals;
  for (const phase of ['running', 'paused']) {
    ward.toggleWave();
    for (const game of [ward, Ward.restore(ward.snapshot(), level)]) {
      assert.equal(game.phase, phase);
      game.pointAt(5, 0, 0);
      game.rotate(1);
      assert.equal(game.build(3, 1), false);
      assert.equal(game.remove(5), false);
      assert.deepEqual(game.snapshot().crystals, before);
    }
  }
});

test('entering Steam bursts once until the enemy leaves, including across a save', () => {
  const ward = setup();
  const water = ward.towers.get(1).ray;
  ward.toggleWave();
  ward.update(0);
  ward.spawned = ward.waveSize;
  const enemy = ward.enemies[0];
  Object.assign(enemy, { x: -3, z: -2, health: 500 });
  ward.enemies = [enemy];
  assert.equal(ward.update(0).length, 0);
  Object.assign(enemy, { x: -2.5, z: -3.5 });
  assert.deepEqual(ward.update(0).map(e => e.type), ['steam']);
  assert.equal(ward.towers.get(1).ray, water);
  const resumed = Ward.restore(JSON.parse(JSON.stringify(ward.snapshot())), level);
  assert.equal(resumed.update(0).length, 0);
  resumed.enemies[0].x = -6;
  resumed.update(0);
  resumed.enemies[0].x = enemy.x;
  assert.equal(resumed.update(0)[0].type, 'steam');
});

test('the wave walks both switchbacks before reaching the furnace core', () => {
  const ward = setup();
  ward.toggleWave();
  ward.update(0);
  const walked = new Set(ward.enemies[0].path.map(p => cellKey(Math.round(p.x), Math.round(p.z))));
  for (const {x,z} of level.route) assert.ok(walked.has(cellKey(x,z)));
  for (const step of walked) assert.ok(ward.roadCells.has(step));
});

test('four beams meeting at one point combine into two reactions', () => {
  const layout = { ...level, sites: [
    { x: -2, z: 0 }, { x: 0, z: -2 }, { x: 2, z: 2 }, { x: -2, z: 2 },
  ].map(site => ({ ...site, facing: 0 })) };
  const ward = setup(layout, [0, 1], [0, 0]);
  ward.addCrystal('ice');
  ward.addCrystal('earth');
  ward.build(2, 3);
  ward.build(3, 4);
  ward.pointAt(2, 0, 0);
  ward.pointAt(3, 0, 0);
  assert.equal(ward.crossings.size, 2);
  ward.toggleWave();
  ward.update(0);
  ward.spawned = ward.waveSize;
  const enemy = ward.enemies[0];
  Object.assign(enemy, {x: 0, z: 0, health: 500, heavy: true});
  ward.enemies = [enemy];
  assert.deepEqual(ward.update(0).map(event => event.type).sort(),
    ['fracture', 'steam']);
  assert.deepEqual(Ward.restore(ward.snapshot(), layout).update(0), []);
});

test('older furnace saves preserve damage taken when construct health changes', () => {
  const ward = setup();
  ward.toggleWave();
  ward.update(0);
  const old = ward.snapshot();
  delete old.enemyHealthScale;
  Object.assign(old.crystals[0], { damage: 24, upgrades: 1 });
  Object.assign(old.enemies[0], { health: 60, maxHealth: 80 });
  const resumed = Ward.restore(old, level);
  assert.equal(resumed.crystals[0].damage, 16);
  assert.equal(resumed.enemies[0].maxHealth, 22);
  assert.equal(resumed.enemies[0].health, 16.5);
  const again = Ward.restore(resumed.snapshot(), level);
  assert.equal(again.enemies[0].health, 16.5);
});

test('the first crossing consumes both beams and releases them when aim changes', () => {
  const layout = { ...level, sites: [
    { x: -3, z: 0, facing: 1 }, { x: 2, z: -1, facing: 2 }, { x: -1, z: -5, facing: 2 },
  ] };
  const ward = setup(layout, [0, 1], [2, 0]);
  const fire = ward.towers.get(0).ray;
  const water = ward.towers.get(1).ray;
  assert.equal(fire.length, 5);
  assert.deepEqual([...ward.previewCrossings(2, 2, 'ice').keys()], ['0/2/shock']);
  assert.equal(fire.length, 5);
  ward.addCrystal('ice');
  ward.build(2, 3);
  assert.deepEqual([...ward.crossings.keys()], ['0/2/shock']);
  assert.ok(Math.abs(fire.length - 2) < 1e-8);
  assert.equal(water.length, water.range);
  assert.ok(!touchesBeam(fire, { x: 0, z: 0 }));
  assert.ok(!touchesBeam(ward.towers.get(2).ray, { x: -1, z: 1 }));
  ward.rotate(2);
  assert.deepEqual([...ward.crossings.keys()], ['0/1/steam']);
  assert.equal(fire.length, 5);
  ward.remove(1);
  assert.equal(fire.length, fire.range);
});

test('Steam triggers at the cloud edge and hits only constructs inside it', () => {
  const ward = setup();
  const [tile] = ward.crossings.values();
  ward.toggleWave();
  ward.update(0);
  ward.spawned = ward.waveSize;
  const [lead] = ward.enemies;
  ward.enemies = [steamRadius + .01, steamRadius + .05, steamRadius + .1].map(offset =>
    ({ ...lead, x: tile.x + offset, z: tile.z, health: 500 }));
  assert.deepEqual(ward.update(0), []);
  ward.enemies[0].x = tile.x + steamRadius - .01;
  assert.deepEqual(ward.update(0).map(event => event.type), ['steam']);
  assert.deepEqual(ward.enemies.map(enemy => enemy.health < 500), [true, false, false]);
  const firstHit = ward.enemies[0].health;
  ward.enemies[1].x = tile.x - steamRadius + .01;
  const [burst] = ward.update(0);
  assert.equal(burst.type, 'steam');
  assert.deepEqual(burst.targets, [ward.enemies[1]]);
  assert.equal(ward.enemies[0].health, firstHit);
  assert.deepEqual(ward.update(0), []);
  assert.deepEqual(ward.enemies.map(enemy => enemy.health < 500), [true, true, false]);

  const last = ward.enemies[2];
  last.health = 1;
  last.x = tile.x;
  const [finalBurst, death] = ward.update(0);
  assert.ok(finalBurst.targets.includes(last));
  assert.equal(death.type, 'banished');
  assert.equal(death.enemy, last);
  assert.ok(!ward.enemies.includes(last));
});

test('Fracture breaks armor at the circle edge even outside the beam segments', () => {
  const ward = setup();
  ward.remove(5);
  ward.remove(1);
  ward.addCrystal('ice');
  ward.addCrystal('earth');
  ward.build(5, 3);
  ward.build(1, 4);
  ward.pointAt(5, -2.5, -3.5);
  ward.pointAt(1, -2.5, -3.5);
  const [tile] = ward.crossings.values();
  ward.toggleWave();
  ward.update(0);
  ward.spawned = ward.waveSize;
  const enemy = ward.enemies[0];
  ward.enemies = [enemy];
  Object.assign(enemy, { x: tile.x + reactionRadius + .01, z: tile.z, armor: 3 });
  assert.deepEqual(ward.update(0), []);
  assert.equal(enemy.armor, 3);
  enemy.x -= .02;
  assert.equal(ward.update(0)[0].type, 'fracture');
  assert.equal(enemy.armor, 0);
});

test('Steam drains health in small steps and preserves the timer through a save', () => {
  const ward = setup();
  const [tile] = ward.crossings.values();
  ward.toggleWave();
  ward.update(0);
  ward.spawned = ward.waveSize;
  const [enemy] = ward.enemies;
  ward.enemies = [enemy];
  Object.assign(enemy, { x: tile.x + 1, z: tile.z, health: 50, frozenFor: 3 });
  ward.update(.04);
  assert.equal(enemy.health, 43.625);
  const resumed = Ward.restore(JSON.parse(JSON.stringify(ward.snapshot())), level);
  const [target] = resumed.enemies;
  assert.deepEqual(resumed.update(.63), []);
  assert.equal(target.health, 43.625);
  assert.deepEqual(resumed.update(.01), []);
  assert.equal(target.health, 37.25);
  resumed.update(1.36);
  assert.equal(target.health, 24.5);
  target.x += 1;
  resumed.update(1.36);
  assert.equal(target.health, 24.5);
});

test('the opening steam clears wave one, then needs an upgrade or a third beam to prevent leaks', t => {
  let seed = 41;
  t.mock.method(Math, 'random', () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 2 ** 32);
  const ward = setup();
  const play = game => {
    game.toggleWave();
    for (let frame = 0; frame < 3600 && game.phase === 'running'; frame++) game.update(1 / 60);
  };
  const damage = ward.crystals.map(crystal => crystal.damage);
  for (const crystal of ward.crystals) crystal.damage = 0;
  play(ward);
  assert.equal(ward.banished, 12);
  assert.equal(ward.core, 15);
  ward.crystals.forEach((crystal, i) => { crystal.damage = damage[i]; });
  const reward = ward.offer.find(card => card.crystal);
  for (const choice of ['unused', 'upgrade', 'placed']) {
    const next = Ward.restore(ward.snapshot(), level);
    assert.ok(next.chooseReward(choice === 'upgrade' ? 'upgrade' : reward.id, 1));
    if (choice === 'placed') {
      next.build(3, 3);
      next.pointAt(3, 0, 0);
    }
    play(next);
    if (choice === 'unused') assert.ok(next.core < 15);
    else assert.equal(next.core, 15);
  }
});

test('Steam follows both permanent beam values through upgrades, cuts and reloads', () => {
  for (const [id, cut, total] of [[1, 'kiln', 34.5], [2, 'pressure', 46.5]]) {
    const ward = setup();
    const damage = game => [...game.crossings.values()][0].steamDamage * 4;
    assert.equal(damage(ward), 25.5);
    ward.dealDraft();
    assert.ok(ward.chooseReward('upgrade', id));
    assert.equal(damage(ward), 34.5);
    ward.dealDraft();
    assert.ok(ward.chooseReward('sharpen', id, cut));
    assert.equal(damage(ward), total);
    assert.equal(damage(Ward.restore(ward.snapshot(), level)), total);
  }
});

test('Magma burns continuously within its smaller radius and keeps its strength after loading', () => {
  const ward = setup();
  ward.remove(1);
  ward.addCrystal('earth');
  ward.build(1, 3);
  ward.pointAt(1, -2.5, -3.5);
  const [tile] = ward.crossings.values();
  assert.equal(tile.magmaDps, 10);
  ward.toggleWave();
  ward.update(0);
  ward.spawned = ward.waveSize;
  const [lead] = ward.enemies;
  assert.ok(magmaRadius < steamRadius);
  ward.enemies = [magmaRadius - .01, magmaRadius + .01].map(offset => ({
    ...lead, x: tile.x + offset, z: tile.z, frozenFor: 4, health: 100,
  }));
  assert.deepEqual(ward.update(.1).map(event => event.type), ['magma']);
  assert.deepEqual(ward.enemies.map(enemy => enemy.health), [99, 100]);
  const restored = Ward.restore(JSON.parse(JSON.stringify(ward.snapshot())), level);
  assert.deepEqual(restored.update(.4), []);
  assert.deepEqual(restored.enemies.map(enemy => enemy.health), [95, 100]);
  restored.enemies[0].x += .05;
  restored.update(.5);
  assert.equal(restored.enemies[0].health, 95);
});

test('relocation swaps crystals at fixed bearings or moves to a vacant socket without inventory', () => {
  const ward = setup();
  const [fire, water] = ward.crystals;
  const bearings = [...ward.towers.values()].map(tower => tower.facing);
  assert.ok(ward.relocate(5, 1));
  assert.equal(ward.towers.get(1).crystal, fire);
  assert.equal(ward.towers.get(5).crystal, water);
  assert.deepEqual([fire.site, water.site], [1, 5]);
  assert.deepEqual([...ward.towers.values()].map(tower => tower.facing), bearings);
  assert.equal([...ward.crossings.values()][0].reaction, 'steam');
  assert.ok(ward.relocate(1, 3));
  assert.equal(ward.towers.has(1), false);
  assert.equal(ward.towers.get(3).crystal, fire);
  assert.equal(ward.towers.get(3).facing, level.sites[3].facing);
  assert.equal(ward.towers.get(5).element, 'water');
  assert.ok(ward.inventory.every(value => value === null));
  assert.equal(ward.relocate(3, 3), false);
  assert.equal(ward.relocate(1, 3), false);
  ward.toggleWave();
  assert.equal(ward.relocate(3, 5), false);
  ward.toggleWave();
  assert.equal(ward.relocate(3, 1), false);
});

test('restoring the exact pre-aim bearing brings back the original crossing', () => {
  const ward = setup();
  const { facing } = ward.towers.get(5);
  const crossings = [...ward.crossings.keys()];
  ward.pointAt(5, -7, 2);
  assert.equal(ward.crossings.size, 0);
  ward.setBearing(5, facing);
  assert.equal(ward.towers.get(5).facing, facing);
  assert.deepEqual([...ward.crossings.keys()], crossings);
});

test('preview keeps the live reaction until commit, then the turn survives pause and reload', () => {
  const ward = setup();
  const original = ward.towers.get(5).facing;
  ward.toggleWave();
  ward.update(0);
  const enemy = ward.enemies[0];
  Object.assign(enemy, { x: -2.5, z: -3.5, frozenFor: 10, health: 100 });
  ward.enemies = [enemy];
  assert.ok(ward.beginAim(5));
  ward.pointAt(5, -4, 0);
  assert.equal(ward.crossings.size, 1);
  assert.ok(ward.update(.1).some(event => event.type === 'steam'));
  assert.ok(enemy.health < 100);
  ward.finishAim(5, false);
  assert.equal(ward.towers.get(5).facing, original);

  ward.beginAim(5);
  ward.pointAt(5, -4, 0);
  Object.assign(enemy, { x: -4, z: 0, health: 100 });
  ward.update(.1);
  assert.equal(enemy.health, 100);
  ward.finishAim(5, true);
  assert.equal(ward.crossings.size, 0);
  assert.equal(ward.beginAim(5), false);
  ward.update(1);
  assert.equal(enemy.health, 100);
  ward.toggleWave();
  const restored = Ward.restore(ward.snapshot(), level);
  restored.update(.5);
  assert.equal(restored.towers.get(5).turn.elapsed, 1);
  restored.toggleWave();
  restored.update(2.4);
  assert.equal(restored.enemies[0].health, 100);
  restored.update(.3);
  assert.ok(Math.abs(restored.enemies[0].health - 97) < 1e-8);
  assert.equal(restored.beginAim(5), false);
  restored.update(4 - restored.towers.get(5).turn.elapsed);
  assert.ok(restored.beginAim(5));
});

test('the preview predicts the committed reaction without moving the live crossing', () => {
  const pairs = [['fire', 'water'], ['fire', 'earth'], ['fire', 'ice'],
    ['water', 'earth'], ['water', 'ice'], ['earth', 'ice']];
  for (const [first, second] of pairs) {
    const ward = setup();
    for (const [site, element] of [[5, first], [1, second]]) {
      ward.remove(site);
      assert.ok(ward.addCrystal(element));
      assert.ok(ward.build(site, ward.crystals.at(-1).id));
      ward.pointAt(site, -2.5, -3.5);
    }
    const original = [...ward.crossings.values()][0];
    const tower = ward.towers.get(5);
    ward.beginAim(5);
    assert.equal(tower.pendingAim.meeting.reaction, original.reaction);
    ward.pointAt(5, -4, 0);
    assert.equal(tower.pendingAim.meeting, undefined);
    ward.pointAt(5, -3, -2);
    const predicted = tower.pendingAim.meeting;
    assert.equal(predicted.reaction, original.reaction);
    assert.notEqual(predicted.z, original.z);
    assert.equal([...ward.crossings.values()][0], original);
    ward.finishAim(5, true);
    assert.equal(ward.crossings.size, 0);
    ward.update(4);
    const actual = [...ward.crossings.values()][0];
    assert.equal(actual.reaction, predicted.reaction);
    assert.ok(Math.hypot(actual.x - predicted.x, actual.z - predicted.z) < 1e-9);
  }
});

test('Ready previews preserve the crossing and a committed turn finishes before combat', () => {
  const ward = setup();
  ward.beginAim(5);
  ward.pointAt(5, -4, 0);
  assert.equal(ward.crossings.size, 1);
  ward.finishAim(5, true);
  assert.ok(ward.towers.get(5).turn);
  ward.update(4);
  assert.equal(ward.towers.get(5).turn, undefined);
  assert.equal(ward.phase, 'ready');
  assert.equal(ward.crossings.size, 0);
});

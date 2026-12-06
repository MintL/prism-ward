import test from 'node:test';
import assert from 'node:assert/strict';
import { Ward, affectedByCrossing, golemArmor, heaveDuration } from '../src/ward.js';

function setup(first, second) {
  const ward = new Ward();
  ward.chooseReward('fire');
  ward.chooseReward('water');
  const data = ward.snapshot();
  data.crystals[0].element = first;
  data.crystals[1].element = second;
  const game = Ward.restore(data);
  game.build(0, 1);
  game.build(1, 2);
  game.toggleWave();
  game.update(0);
  game.enemies = [game.enemies[0]];
  game.spawned = game.waveSize;
  const enemy = game.enemies[0];
  Object.assign(enemy, { x: -1, z: 1, health: 500, kind: 'golem', armor: golemArmor, heavy: true });
  return { game, enemy };
}

for (const [first, second, reaction] of [
  ['ice', 'fire', 'shock'], ['ice', 'water', 'freeze'], ['earth', 'fire', 'magma'],
  ['earth', 'water', 'mud'], ['earth', 'ice', 'heave'],
]) {
  test(reaction + ' resolves in either order and fires once per entry', () => {
    for (const [a, b] of [[first, second], [second, first]]) {
      const { game } = setup(a, b);
      assert.equal(game.previewCrossings(0, 1, a).get('-1,1').reaction, reaction);
      assert.deepEqual(game.update(0).map(e => e.type), [reaction]);
      const restored = Ward.restore(JSON.parse(JSON.stringify(game.snapshot())));
      assert.deepEqual(restored.snapshot(), game.snapshot());
      assert.deepEqual(restored.update(0), []);
    }
  });
}

test('armor protects against ordinary hits and Thermal Shock bypasses it', () => {
  const { game, enemy } = setup('ice', 'fire');
  game.update(0);
  const armoredHit = 500 - enemy.health;
  assert.ok(armoredHit > 0);
  enemy.lastCrossing = null;
  enemy.armor = 0;
  game.update(0);
  assert.equal(500 - armoredHit - enemy.health, armoredHit);
  game.remove(1);
  enemy.armor = golemArmor;
  const start = enemy.health;
  game.update(.1);
  assert.ok(start - enemy.health < game.crystals[0].damage * .1);
  assert.ok(enemy.speedFactor < 1);
});

test('dry entry freezes before movement; armor is stripped and only heavy targets heave', () => {
  const { game, enemy } = setup('ice', 'water');
  assert.equal(enemy.wetFor, 0);
  game.update(.1);
  assert.ok(enemy.frozenFor > 0);
  assert.equal(enemy.distance, 0);
  const { game: heave, enemy: golem } = setup('ice', 'earth');
  const tile = heave.crossings.get('-1,1');
  golem.heavy = false;
  assert.equal(affectedByCrossing(tile, golem), false);
  assert.deepEqual(heave.update(0), []);
  golem.heavy = true;
  golem.lastCrossing = null;
  assert.equal(affectedByCrossing(tile, golem), true);
  heave.update(.1);
  assert.ok(golem.armor < golemArmor && golem.heaveFor > 0);
  heave.remove(0);
  heave.remove(1);
  const health = golem.health;
  heave.update(heaveDuration);
  assert.ok(golem.health < health);
  const dropped = golem.health;
  heave.update(.1);
  assert.equal(golem.health, dropped);
});

test('Magma damages later arrivals after rotation and then expires', () => {
  const { game, enemy } = setup('fire', 'earth');
  game.update(0);
  game.remove(0);
  game.remove(1);
  enemy.lastCrossing = null;
  const health = enemy.health;
  game.update(.1);
  assert.ok(enemy.health < health);
  assert.equal(game.magma.size, 1);
  game.update(3);
  assert.equal(game.magma.size, 0);
});

test('Mud remembers followers across gaps and resets when a beam turns', () => {
  const { game, enemy } = setup('earth', 'water');
  game.update(0);
  const first = enemy.speedFactor;
  enemy.x = 0;
  game.update(0);
  enemy.x = -1;
  game.update(0);
  assert.ok(enemy.speedFactor < first);
  game.rotate(1);
  assert.equal(game.mud.size, 0);
});

test('both newcomers occur in ordinary rewards, accept upgrades and exclude Sharpen', t => {
  let seed = 391;
  t.mock.method(Math, 'random', () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2**32));
  const game = new Ward();
  assert.deepEqual(game.offer.map(c => c.id).sort(), ['fire', 'veiled', 'water']);
  game.chooseReward('fire');
  game.chooseReward('water');
  for (const element of ['ice', 'earth']) {
    for (let i = 0; i < 80; i++) {
      game.dealDraft();
      if (game.offer.some(c => c.id === element)) break;
    }
    assert.ok(game.chooseReward(element));
    const crystal = game.crystals.at(-1);
    game.dealDraft();
    assert.ok(!game.sharpenTargets.includes(crystal));
    assert.equal(game.chooseReward('sharpen', crystal.id, 'kiln'), false);
    assert.ok(game.chooseReward('upgrade', crystal.id));
  }
});

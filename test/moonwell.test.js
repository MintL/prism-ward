import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import bend from '../art/moonwell/s-bend.json' with { type: 'json' };
import hairpin from '../art/moonwell/hairpin.json' with { type: 'json' };
import furnace from '../src/furnace-level.json' with { type: 'json' };

// The first GLB chunk is JSON. Inspect the exported contract without a WebGL context.
const bytes = readFileSync(new URL('../art/moonwell/moonwell.glb', import.meta.url));
const gltf = JSON.parse(bytes.toString('utf8', 20, 20 + bytes.readUInt32LE(12)));
const roots = gltf.scenes[gltf.scene].nodes.map(i => gltf.nodes[i]);
const ids = roots.map(root => root.extras.asset);

test('Moonwell catalog keeps the 42 origins, packed maps, clips and attachment points', () => {
  const expected = [...'ABCDEFG'].flatMap(letter => [...'123456'].map(n => letter + n));
  assert.deepEqual([...ids].sort(), expected);
  for (const root of roots) {
    assert.deepEqual(root.translation ?? [0, 0, 0], [0, 0, 0], root.name);
    assert.ok(root.children.length, root.name);
  }
  assert.equal(gltf.images.length, 5);
  assert.ok(gltf.images.every(image => Number.isInteger(image.bufferView)));
  const animated = gltf.animations.map(clip => clip.name.slice(0, 2));
  assert.deepEqual(animated.sort(), expected.filter(id => /^[FG]/.test(id)));
  const names = new Set(gltf.nodes.map(node => node.name));
  for (const id of ids.filter(id => id === 'A6' || id.startsWith('F'))) {
    assert.ok(names.has(id + '_Seat') && names.has(id + '_Beam'), id);
  }
  assert.ok(names.has('B4_Mount') && names.has('C2_Heart'));
});

for (const [name, layout, tiles] of [['S-bend', bend, 84], ['Hairpin', hairpin, 48]]) {
  test(name + ' uses catalog parts and puts one bracket and socket at each site', () => {
    const positions = pattern => layout.instances.filter(([id]) => pattern.test(id))
      .map(([, x, , z]) => [x, z].join(',')).sort();
    for (const [id, ...transform] of layout.instances) {
      assert.ok(ids.includes(id), id);
      assert.equal(transform.length, 7);
      assert.ok(transform.every(Number.isFinite));
    }
    const deck = positions(/^A[123]$/);
    assert.equal(deck.length, tiles);
    assert.equal(new Set(deck).size, tiles);
    const sites = layout.sites.map(p => p.join(',')).sort();
    assert.ok(sites.every(site => !deck.includes(site)));
    assert.deepEqual(positions(/^B4$/), sites);
    assert.deepEqual(positions(/^(A6|F[1-6])$/), sites);
  });
}

test('the S-bend matches the furnace route and socket locations', () => {
  const point = ({ x, z }) => [x, z];
  assert.deepEqual(bend.route, furnace.route.map(point));
  assert.deepEqual(bend.sites, furnace.sites.map(point));
});

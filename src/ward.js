export const bounds = { minX: -5, maxX: 5, minZ: -3, maxZ: 3 };
export const route = [{ x: -4, z: 1 }, { x: 2, z: 1 }, { x: 2, z: -3 }];
export const directions = [
  { x: 0, z: -1, label: 'North' },
  { x: 1, z: 0, label: 'East' },
  { x: 0, z: 1, label: 'South' },
  { x: -1, z: 0, label: 'West' },
];

export const sites = [
  { name: 'West gate', x: -5, z: 1, facing: 1 },
  { name: 'Upper ledge', x: -1, z: 0, facing: 2 },
  { name: 'Bend', x: 3, z: 1, facing: 3 },
  { name: 'South spur', x: 2, z: 2, facing: 0 },
];

export const coreCapacity = 5;
export const towerLimit = 2;
export const elements = { fire: 'Fire', water: 'Water' };
// Starting values for the prototype. An aligned tower should stop the early
// constructs and leak late ones. Adjust durability if two well-aimed towers
// can't clear the wave or one tower can clear it on its own.
const fireDamage = 12;
// Steam should make a well-placed Fire and Water pair viable. Increase its
// damage if the pair leaks. Adjust the radius if bursts rarely catch a group.
const steamDamage = 52;
const steamRadius = 1.35;
const soakDuration = 1.6;
const spawnInterval = 1.05;
const wave = [34, 38, 42, 44, 47, 50, 89, 94, 98, 102, 106, 110];
export const waveSize = wave.length;

const legs = route.slice(1).map((end, index) => {
  const start = route[index];
  return { start, end, length: Math.hypot(end.x - start.x, end.z - start.z) };
});
const routeLength = legs.reduce((length, leg) => length + leg.length, 0);

function routePosition(distance) {
  for (const { start, end, length } of legs) {
    if (distance < length) {
      const progress = distance / length;
      return {
        x: start.x + (end.x - start.x) * progress,
        z: start.z + (end.z - start.z) * progress,
        facing: Math.atan2(end.x - start.x, end.z - start.z),
      };
    }
    distance -= length;
  }
  return { ...route.at(-1), facing: Math.PI };
}

export const cellKey = (x, z) => `${x},${z}`;

export function beamCells(site, facing) {
  const direction = directions[facing];
  const cells = [];
  let x = site.x + direction.x;
  let z = site.z + direction.z;
  while (x >= bounds.minX && x <= bounds.maxX && z >= bounds.minZ && z <= bounds.maxZ) {
    cells.push({ x, z });
    x += direction.x;
    z += direction.z;
  }
  return cells;
}

function makeTower(index, facing, element) {
  const cells = beamCells(sites[index], facing);
  return { element, facing, cells, coverage: new Set(cells.map(({ x, z }) => cellKey(x, z))) };
}

function steamBetween(first, second) {
  if (!first || !second || first.element === second.element) return [];
  const firstDirection = directions[first.facing];
  const secondDirection = directions[second.facing];
  if (firstDirection.x * secondDirection.x + firstDirection.z * secondDirection.z !== 0) return [];
  return first.cells.filter(({ x, z }) => second.coverage.has(cellKey(x, z)));
}

export class Ward {
  towers = new Map();
  crossings = new Map();
  enemies = [];
  phase = 'ready';
  core = coreCapacity;
  banished = 0;
  spawned = 0;
  spawnIn = 0;

  build(index, element) {
    if (!sites[index] || !Object.hasOwn(elements, element) || this.towers.has(index) || this.towers.size >= towerLimit) return false;
    this.aim(index, sites[index].facing, element);
    return true;
  }

  aim(index, facing, element) {
    this.towers.set(index, makeTower(index, facing, element));
    this.updateCrossings();
  }

  rotate(index) {
    const tower = this.towers.get(index);
    if (tower) this.aim(index, (tower.facing + 1) % directions.length, tower.element);
  }

  remove(index) {
    if (!this.towers.delete(index)) return false;
    this.updateCrossings();
    return true;
  }

  updateCrossings() {
    const [first, second] = this.towers.values();
    this.crossings = new Map(steamBetween(first, second).map((tile) => [cellKey(tile.x, tile.z), tile]));
  }

  previewCrossing(index, facing, element) {
    const other = [...this.towers].find(([site]) => site !== index)?.[1];
    return steamBetween(makeTower(index, facing, element), other)[0];
  }

  toggleWave() {
    if (this.phase === 'running') {
      this.phase = 'paused';
    } else if (this.phase === 'paused') {
      this.phase = 'running';
    } else {
      this.enemies = [];
      this.core = coreCapacity;
      this.banished = 0;
      this.spawned = 0;
      this.spawnIn = 0;
      this.phase = 'running';
    }
  }

  update(dt) {
    if (this.phase !== 'running') return [];
    const events = [];
    this.spawnIn -= dt;
    if (this.spawned < waveSize && this.spawnIn <= 0) {
      const health = wave[this.spawned];
      this.enemies.push({
        ...routePosition(0),
        health,
        maxHealth: health,
        distance: 0,
        heavy: this.spawned >= waveSize / 2,
        burning: false,
        wetFor: 0,
        lastCell: null,
      });
      this.spawned += 1;
      this.spawnIn += spawnInterval;
    }

    const bursts = [];
    for (const enemy of this.enemies) {
      const key = cellKey(Math.round(enemy.x), Math.round(enemy.z));
      let hits = 0;
      let inWater = false;
      for (const tower of this.towers.values()) {
        if (!tower.coverage.has(key)) continue;
        if (tower.element === 'fire') hits += 1;
        else inWater = true;
      }
      enemy.burning = hits > 0;
      enemy.health -= hits * fireDamage * dt;
      enemy.wetFor = inWater ? soakDuration : Math.max(0, enemy.wetFor - dt);
      if (key !== enemy.lastCell && this.crossings.has(key)) bursts.push(this.crossings.get(key));
      enemy.lastCell = key;
    }

    for (const { x, z } of bursts) {
      events.push({ type: 'steam', x, z });
      for (const enemy of this.enemies) {
        if (Math.hypot(enemy.x - x, enemy.z - z) <= steamRadius) enemy.health -= steamDamage;
      }
    }

    this.enemies = this.enemies.filter((enemy) => {
      if (enemy.health <= 0) {
        this.banished += 1;
        events.push({ type: 'banished', x: enemy.x, z: enemy.z });
        return false;
      }

      enemy.distance += (enemy.heavy ? 1.04 : 0.94) * dt;
      Object.assign(enemy, routePosition(enemy.distance));
      if (enemy.distance >= routeLength) {
        if (this.core > 0) {
          this.core -= 1;
          events.push({ type: 'breached', x: enemy.x, z: enemy.z });
        }
        return false;
      }
      return true;
    });

    if (this.core === 0) this.phase = 'lost';
    else if (this.spawned === waveSize && this.enemies.length === 0) this.phase = 'won';
    return events;
  }
}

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

export const beamTiers = 3;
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

// Offset each leg to the same side of travel. At a right-angle bend the
// two offsets meet at a shared corner, keeping each file continuous.
function enemyPath(offset) {
  const normals = legs.map(({ start, end, length }) => ({
    x: (start.z - end.z) / length, z: (end.x - start.x) / length,
  }));
  return route.map((point, i) => {
    const incoming = normals[i - 1], outgoing = normals[i];
    return {
      x: point.x + offset * ((incoming?.x ?? 0) + (outgoing?.x ?? 0)),
      z: point.z + offset * ((incoming?.z ?? 0) + (outgoing?.z ?? 0)),
    };
  });
}

function routePosition(path, distance) {
  for (let i = 1; i < path.length; i++) {
    const start = path[i - 1], end = path[i];
    const dx = end.x - start.x, dz = end.z - start.z;
    const length = Math.hypot(dx, dz);
    if (distance < length) {
      return { x: start.x + dx * distance / length, z: start.z + dz * distance / length,
        facing: Math.atan2(dx, dz), arrived: false };
    }
    distance -= length;
  }
  return { ...path.at(-1), arrived: true };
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

function makeTower(index, facing, element, tier = 1) {
  const cells = beamCells(sites[index], facing);
  return { element, facing, tier, cells, coverage: new Set(cells.map(({ x, z }) => cellKey(x, z))) };
}

// Beams and paths are axis-aligned. Use the construct's shoulder span and
// front-to-back depth, swapping the axes when it turns at the bend.
function touchesBeam(enemy, tower) {
  if (!tower.cells.length) return false;
  const first = tower.cells[0], last = tower.cells.at(-1);
  const horizontal = directions[tower.facing].x !== 0;
  const width = tower.tier / beamTiers;
  const size = enemy.heavy ? 1.21 : 1;
  const halfSpan = .14 * size, halfDepth = .075 * size;
  const walkingAcross = Math.abs(Math.sin(enemy.facing)) > .5;
  const reachX = (walkingAcross ? halfDepth : halfSpan) + (horizontal ? 1 : width) / 2;
  const reachZ = (walkingAcross ? halfSpan : halfDepth) + (horizontal ? width : 1) / 2;
  return enemy.x >= Math.min(first.x, last.x) - reachX && enemy.x <= Math.max(first.x, last.x) + reachX
    && enemy.z >= Math.min(first.z, last.z) - reachZ && enemy.z <= Math.max(first.z, last.z) + reachZ;
}

function steamBetween(first, second) {
  if (!first || !second || first.element === second.element) return [];
  const firstDirection = directions[first.facing];
  const secondDirection = directions[second.facing];
  if (firstDirection.x * secondDirection.x + firstDirection.z * secondDirection.z !== 0) return [];
  const vertical = firstDirection.z ? first : second;
  const horizontal = firstDirection.x ? first : second;
  return first.cells.filter(({ x, z }) => second.coverage.has(cellKey(x, z)))
    .map(tile => ({ ...tile, width: vertical.tier / beamTiers, depth: horizontal.tier / beamTiers }));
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
    this.towers.set(index, makeTower(index, facing, element, this.towers.get(index)?.tier));
    this.updateCrossings();
  }

  rotate(index) {
    const tower = this.towers.get(index);
    if (tower) this.aim(index, (tower.facing + 1) % directions.length, tower.element);
  }

  widen(index) {
    const tower = this.towers.get(index);
    if (!tower || tower.tier >= beamTiers) return false;
    tower.tier++;
    this.updateCrossings();
    return true;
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
    return steamBetween(makeTower(index, facing, element, this.towers.get(index)?.tier), other)[0];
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
      const offsets = [-(.28 + Math.random() * .10), (Math.random() - .5) * .06, .28 + Math.random() * .10];
      const count = Math.min(waveSize - this.spawned, 1 + Math.floor(Math.random() * offsets.length));
      for (let i = 0; i < count; i++) {
        const [offset] = offsets.splice(Math.floor(Math.random() * offsets.length), 1);
        const path = enemyPath(offset);
        const health = wave[this.spawned];
        this.enemies.push({
          ...routePosition(path, 0), path, health, maxHealth: health, distance: 0,
          heavy: this.spawned >= waveSize / 2, burning: false, wetFor: 0, lastCrossing: null,
        });
        this.spawned++;
      }
      this.spawnIn += count * spawnInterval;
    }

    const bursts = [];
    for (const enemy of this.enemies) {
      let hits = 0;
      let inWater = false;
      for (const tower of this.towers.values()) {
        if (!touchesBeam(enemy, tower)) continue;
        if (tower.element === 'fire') hits += 1;
        else inWater = true;
      }
      enemy.burning = hits > 0;
      enemy.health -= hits * fireDamage * dt;
      enemy.wetFor = inWater ? soakDuration : Math.max(0, enemy.wetFor - dt);
      const crossing = hits && inWater ? this.crossings.keys().next().value : null;
      if (crossing && crossing !== enemy.lastCrossing) bursts.push(this.crossings.get(crossing));
      enemy.lastCrossing = crossing;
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
      Object.assign(enemy, routePosition(enemy.path, enemy.distance));
      if (enemy.arrived) {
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

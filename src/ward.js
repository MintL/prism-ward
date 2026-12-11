import { aimedBeam, contactDistance, resolveMeetings, touchesBeam, beamIntersection } from './free-beam.js';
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
  { name: 'Bend', x: 3, z: -1, facing: 3 },
  { name: 'South spur', x: 2, z: 2, facing: 0 },
];

export const coreCapacity = 15;
export const elements = { fire: 'Fire', water: 'Water', ice: 'Ice', earth: 'Earth' };
// Starting values for the prototype. An aligned tower should stop the early
// constructs and leak late ones. Adjust durability if two well-aimed towers
// can't clear the wave or one tower can clear it on its own.
const fireDamage = 10;
// At one tile per second a full crossing lasts 2.7 seconds.
export const steamMultiplier = 1.5;
export const steamInterval = .68;
export const steamRadius = 1.35;
export const magmaRadius = 1.2;
export const reactionRadius = .65;
const soakDuration = 1.6;
const walkingSpeed = 1; // squares per second
// Starting balance: each wave adds constructs and raises durability. If a
// full shelf with two Steam crossings leaks regularly, reduce late-wave health.
const waves = [
  { count: 12, light: [68, 78], heavy: [82, 89], interval: 1.05 },
  { count: 16, light: [84, 100], heavy: [116, 132], interval: .95 },
  { count: 20, light: [105, 130], heavy: [145, 205], interval: .85 },
  { count: 24, light: [125, 150], heavy: [165, 225], interval: .80, runnerEvery: 6 },
  { count: 28, light: [145, 170], heavy: [185, 245], interval: .75, runnerEvery: 6 },
  { count: 32, light: [165, 190], heavy: [205, 265], interval: .70, runnerEvery: 6 },
  { count: 36, light: [185, 210], heavy: [225, 285], interval: .66, runnerEvery: 3 },
  { count: 40, light: [205, 230], heavy: [245, 305], interval: .62, runnerEvery: 3 },
  { count: 44, light: [225, 250], heavy: [265, 325], interval: .58, runnerEvery: 3 },
  { count: 48, light: [245, 270], heavy: [285, 345], interval: .54, runnerEvery: 3 },
];
export const waveCount = waves.length;

function enemyKind(waveIndex, slot) {
  const wave = waves[waveIndex];
  // Offset runners from golem slots so they can overtake the armored line.
  if (wave.runnerEvery && slot % wave.runnerEvery === 1) return 'runner';
  if (waveIndex > 0 && slot >= wave.count / 2 && slot % 3 === 0) return 'golem';
  return 'clay';
}

const openingPool = [
  { id: 'fire', name: 'Fire crystal', crystal: 'fire', damage: fireDamage },
  { id: 'water', name: 'Water crystal', crystal: 'water', damage: 7 },
];
const pickups = [
  ...openingPool,
  { id: 'ice', name: 'Ice crystal', crystal: 'ice', damage: 5 },
  { id: 'earth', name: 'Earth crystal', crystal: 'earth', damage: 8 },
];
export const highestBaseDps = Math.max(...pickups.map(crystal => crystal.damage));

// Starting values for isolated crossing tests. Shorten holds if a single tile
// stalls a pack indefinitely; increase abrasion if no plate falls in a straightaway.
export const golemArmor = 3;
const iceSpeed = .65;
const armorStrippedPerSecond = 1.5;
export const shockDamage = 38;
export const freezeDuration = 1.1;
export const magmaDuration = 2.4;
// Keep burn rate independent of the size of either reaction.
const magmaReferenceSeconds = 2.7;
const magmaDps = combinedDps => combinedDps * steamMultiplier / magmaReferenceSeconds;
export const maxMudDepth = 4;
export const mudSlowPerEntry = .13;
const reactionPairs = {
  'fire/water': 'steam', 'fire/ice': 'shock', 'ice/water': 'freeze',
  'earth/fire': 'magma', 'earth/water': 'mud', 'earth/ice': 'fracture',
};
export const reactionNames = { steam: 'Steam Burst', shock: 'Thermal Shock', freeze: 'Flash Freeze',
  magma: 'Magma', mud: 'Mud', fracture: 'Fracture' };
export const reactionRoles = {
  steam: 'Crowd damage', magma: 'Crowd damage', freeze: 'Control', mud: 'Control',
  shock: 'Armor penetration', fracture: 'Armor penetration',
};

export function reactionFootprint(reaction) {
  return reaction === 'steam' ? steamRadius : reaction === 'magma' ? magmaRadius : reactionRadius;
}

function insideReaction(tile, enemy) {
  const radius = reactionFootprint(tile.reaction);
  return Math.hypot(enemy.x - tile.x, enemy.z - tile.z) <= radius;
}

function damageEnemy(enemy, amount) {
  enemy.health -= amount * (1 - .5 * (enemy.armor ?? 0) / golemArmor);
}
const veiled = { id: 'veiled', name: 'Veiled crystal' };
const upgrade = { id: 'upgrade', name: 'Upgrade a crystal', bonus: 6 };
export function crystalDpsBonus({ upgrades, cut }) {
  return upgrades * upgrade.bonus + (cut?.bonus ?? 0);
}

const sharpen = { id: 'sharpen', name: 'Sharpen a crystal' };
export const cuts = {
  fire: [
    { id: 'kiln', name: 'Kiln cut', heatTime: 2, description: 'After 2 seconds of continuous contact, this beam deals triple damage to that enemy until it leaves.' },
    { id: 'ember', name: 'Ember cut', afterburn: 1, description: 'Keeps burning for 1 second after the enemy leaves the beam.' },
  ],
  water: [
    { id: 'pressure', name: 'Pressure cut', bonus: 8, description: '+8 beam damage per second.' },
    { id: 'undertow', name: 'Undertow cut', speed: 0.65, description: 'Slows enemies by 35% while they are inside the beam.' },
  ],
};

function shuffled(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export const cellKey = (x, z) => `${x},${z}`;
function traceRoad(route) {
  const roadCells = new Set();
  for (let i = 1; i < route.length; i++) {
    let { x, z } = route[i - 1];
    const end = route[i];
    roadCells.add(cellKey(x, z));
    while (x !== end.x || z !== end.z) {
      x += Math.sign(end.x - x);
      z += Math.sign(end.z - z);
      roadCells.add(cellKey(x, z));
    }
  }
  return roadCells;
}
export const roadCells = traceRoad(route);

// The yard is static, so all constructs can share a shortest-path field.
function pathsToCore(route, roadCells) {
  const end = route.at(-1);
  const next = new Map([[cellKey(end.x, end.z), null]]);
  const queue = [end];
  for (const cell of queue) {
    for (const direction of directions) {
      const x = cell.x + direction.x, z = cell.z + direction.z;
      const key = cellKey(x, z);
      if (!roadCells.has(key) || next.has(key)) continue;
      next.set(key, cell);
      queue.push({ x, z });
    }
  }
  return next;
}
const intakeLevel = { route, sites, bounds };

function walkingPath(route, nextCell, offset, groupDrift, entryDepth) {
  const points = [];
  let previous = route[0];
  for (let cell = previous; cell; cell = nextCell.get(cellKey(cell.x, cell.z))) {
    const next = nextCell.get(cellKey(cell.x, cell.z)) ?? cell;
    const dx = next.x - previous.x, dz = next.z - previous.z;
    // Leave room to round the inside corner. Neighbours share the broad
    // motion of their group, with smaller individual changes of heading.
    const bend = dx !== 0 && dz !== 0;
    const sway = groupDrift[points.length] + (Math.random() - .5) * .075;
    const lateral = Math.max(-.32, Math.min(.32, offset + sway)) * .68 * (bend ? .65 : 1);
    const length = Math.hypot(dx, dz) || 1;
    const forward = points.length === 0 ? entryDepth : 0;
    points.push({
      x: cell.x + (forward * dx - lateral * dz) / length,
      z: cell.z + (forward * dz + lateral * dx) / length,
    });
    previous = cell;
  }

  // Round each waypoint between its neighbouring midpoints. Sampling the
  // curve once lets movement advance by world distance at any frame rate.
  const path = [points[0]];
  for (let i = 1; i < points.length - 1; i++) {
    const a = points[i - 1], b = points[i], c = points[i + 1];
    for (let step = 0; step <= 8; step++) {
      if (step === 0 && i > 1) continue;
      const t = step / 8;
      const wa = .5 * (1 - t) ** 2, wc = .5 * t ** 2, wb = 1 - wa - wc;
      path.push({ x: wa*a.x + wb*b.x + wc*c.x, z: wa*a.z + wb*b.z + wc*c.z });
    }
  }
  path.push(points.at(-1));
  return path;
}

function advance(enemy, dt) {
  let travel = walkingSpeed * dt * (enemy.kind === 'runner' ? 1.7 : 1);
  while (enemy.waypoint < enemy.path.length && travel > 0) {
    const target = enemy.path[enemy.waypoint];
    const dx = target.x - enemy.x, dz = target.z - enemy.z;
    const distance = Math.hypot(dx, dz);
    const step = Math.min(travel, distance);
    if (distance > 0) {
      enemy.facing = Math.atan2(dx, dz);
      enemy.x += dx * step / distance;
      enemy.z += dz * step / distance;
    }
    enemy.distance += step;
    travel -= step;
    if (step === distance) enemy.waypoint++;
  }
  return enemy.waypoint === enemy.path.length;
}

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

function makeTower(index, facing, element, level) {
  if (level.freeAim) return { element, facing, ray: aimedBeam(level.sites[index], facing, level) };
  const cells = beamCells(sites[index], facing);
  return { element, facing, cells, coverage: new Set(cells.map(({ x, z }) => cellKey(x, z))) };
}

function reactionsBetween(first, second) {
  if (!first || !second || first.element === second.element) return [];
  if (first.ray) {
    const point = beamIntersection(first.ray, second.ray);
    const reaction = reactionPairs[[first.element, second.element].sort().join('/')];
    return point && reaction ? [{ ...point, reaction, rays: [first.ray, second.ray] }] : [];
  }
  const firstDirection = directions[first.facing];
  const secondDirection = directions[second.facing];
  if (firstDirection.x * secondDirection.x + firstDirection.z * secondDirection.z !== 0) return [];
  const reaction = reactionPairs[[first.element, second.element].sort().join('/')];
  return first.cells.filter(({ x, z }) => second.coverage.has(cellKey(x, z))).map(tile => ({ ...tile, reaction }));
}

function identifyCrossing(tile, firstSite, secondSite) {
  // Keep ground effects centered on fractional crossings while aiming.
  tile.cell = cellKey(Math.round(tile.x * 100) / 100, Math.round(tile.z * 100) / 100);
  tile.key = tile.rays
    ? `${Math.min(firstSite, secondSite)}/${Math.max(firstSite, secondSite)}/${tile.reaction}`
    : tile.cell;
  return tile;
}

export const aimCycleSeconds = 4;
export const turnSeconds = aimCycleSeconds * .85;

export function beamOffline(tower) {
  return Boolean(tower?.turn && tower.turn.elapsed < turnSeconds);
}

function resolveCrossings(towers, freeAim, previewTower) {
  const entries = [...towers.entries()].filter(([, tower]) => !beamOffline(tower));
  const candidates = [];
  for (let i = 0; i < entries.length; i++) {
    const [site, tower] = entries[i];
    if (freeAim) {
      tower.ray.length = tower.ray.range;
      tower.ray.combined = false;
    }
    for (let j = 0; j < i; j++) {
      const [otherSite, other] = entries[j];
      if (!freeAim && previewTower && tower !== previewTower) continue;
      for (const tile of reactionsBetween(tower, other)) {
        if (tile.reaction === 'steam') {
          // Crystal damage includes permanent cuts and upgrades. Kiln heat is per enemy.
          tile.steamDamage = (tower.crystal.damage + other.crystal.damage) * steamMultiplier / 4;
        } else if (tile.reaction === 'magma') {
          tile.magmaDps = magmaDps(tower.crystal.damage + other.crystal.damage);
        }
        candidates.push(identifyCrossing(tile, site, otherSite));
      }
    }
  }
  const active = freeAim ? resolveMeetings(candidates) : candidates;
  return new Map(active.map(tile => [tile.key, tile]));
}

// All fragment timing uses simulation seconds so pausing and fast-forward stay in sync.
export const fragmentRiseAt = 2.8;
export const fragmentLifetime = fragmentRiseAt + 1.15;
export const inventorySize = 8;

export class Ward {
  crystals = [];
  inventory = Array(inventorySize).fill(null);
  openingPicks = 2;
  towers = new Map();
  crossings = new Map();
  magma = new Map();
  mud = new Map();
  enemies = [];
  fragmentDrops = [];
  fragments = 0;
  phase = 'draft';
  waveIndex = 0;
  constructor(level = intakeLevel) {
    this.level = level;
    this.roadCells = traceRoad(level.route);
    this.nextCell = pathsToCore(level.route, this.roadCells);
    this.dealDraft();
  }

  snapshot() {
    return {
      enemyHealthScale: this.level.enemyHealthScale ?? 1,
      phase: this.phase, waveIndex: this.waveIndex, openingPicks: this.openingPicks,
      coreCapacity, core: this.core, banished: this.banished, spawned: this.spawned, spawnIn: this.spawnIn,
      fragments: this.fragments, fragmentDrops: this.fragmentDrops.map(drop => ({ ...drop })),
      turns: [...this.towers].filter(([, tower]) => tower.turn)
        .map(([site, tower]) => ({ site, ...tower.turn })),
      magma: [...this.magma], mud: [...this.mud],
      offer: this.offer.map(card => card.id),
      crystals: this.crystals.map(({ id, element, cut, upgrades, damage, site }) => ({
        id, element, cut: cut?.id ?? null, upgrades, damage, site,
        position: site === null ? this.inventory.findIndex(item => item?.id === id) : this.towers.get(site).facing,
      })),
      enemies: this.enemies.map(enemy => ({
        ...enemy,
        embers: Array.from(enemy.embers ?? [], ([crystal, remaining]) => [crystal.id, remaining]),
        heat: [...this.towers].filter(([, tower]) => tower.heat?.has(enemy))
          .map(([site, tower]) => [site, tower.heat.get(enemy)]),
      })),
    };
  }

  static restore(data, level = intakeLevel) {
    const ward = new Ward(level);
    const integer = (value, min, max) => Number.isInteger(value) && value >= min && value <= max;
    function requireValid(condition) {
      if (!condition) throw new Error('Invalid ward save');
    }
    requireValid(['draft', 'ready', 'running', 'paused', 'won', 'lost'].includes(data.phase));
    requireValid(integer(data.waveIndex, 0, waveCount - 1) && integer(data.openingPicks, 0, 2));
    const savedCapacity = data.coreCapacity ?? 5;
    requireValid(integer(savedCapacity, 1, coreCapacity));
    requireValid(integer(data.core, 0, savedCapacity) && Number.isFinite(data.spawnIn));
    for (const key of ['spawned', 'banished']) requireValid(integer(data[key], 0, waves[data.waveIndex].count));
    for (const key of ['phase', 'waveIndex', 'openingPicks', 'core', 'banished', 'spawned', 'spawnIn']) {
      ward[key] = data[key];
    }
    ward.fragments = data.fragments ?? 0;
    requireValid(Number.isSafeInteger(ward.fragments) && ward.fragments >= 0);
    ward.fragmentDrops = (data.fragmentDrops ?? []).map(drop => {
      requireValid(['clay', 'runner', 'golem'].includes(drop.kind) &&
        [drop.x, drop.z, drop.facing, drop.age].every(Number.isFinite) &&
        drop.age >= 0 && drop.age < fragmentLifetime);
      return { ...drop };
    });
    // Preserve damage from five-life saves without reviving a defeated core.
    if (ward.core > 0) ward.core += coreCapacity - savedCapacity;
    const cards = [...pickups, veiled, upgrade, sharpen];
    ward.offer = data.offer.map(id => cards.find(card => card.id === id));
    requireValid(ward.offer.every(Boolean) && ward.offer.length === (ward.phase === 'draft' ? 3 : 0));
    for (const { id, element, cut, upgrades, damage, site, position } of data.crystals) {
      const pickup = pickups.find(card => card.crystal === element);
      requireValid(pickup && id === ward.crystals.length + 1 && Number.isFinite(damage) && Number.isInteger(upgrades));
      const crystal = { id, element, name: pickup.name, upgrades, damage, site, cut: null };
      if (cut !== null) {
        crystal.cut = cuts[element].find(option => option.id === cut);
        requireValid(crystal.cut);
      }
      // Reapply current balance to saved crystals while keeping earned upgrades and cuts.
      crystal.damage = pickup.damage + crystalDpsBonus(crystal);
      ward.crystals.push(crystal);
      if (site === null) {
        requireValid(integer(position, 0, inventorySize - 1) && !ward.inventory[position]);
        ward.inventory[position] = crystal;
      } else {
        const validFacing = level.freeAim ? Number.isFinite(position) && position >= 0 && position < 4 : integer(position, 0, 3);
        requireValid(integer(site, 0, level.sites.length - 1) && !ward.towers.has(site) && validFacing);
        ward.#aim(site, position, crystal);
      }
    }
    for (const { site, from, elapsed, afterglow } of data.turns ?? []) {
      const tower = ward.towers.get(site);
      requireValid(tower?.ray && Number.isFinite(from) && from >= 0 && from < 4 &&
        Number.isFinite(elapsed) && elapsed >= 0 && elapsed < aimCycleSeconds);
      tower.turn = { from, elapsed };
      if (afterglow) {
        requireValid(Number.isFinite(afterglow.length) && afterglow.length >= 0 && afterglow.length <= level.beamRange + 1e-8);
        tower.turn.afterglow = { length: afterglow.length, combined: !!afterglow.combined, firing: !!afterglow.firing };
      }
    }
    ward.updateCrossings();
    const previousScale = data.enemyHealthScale ?? 1;
    requireValid(Number.isFinite(previousScale) && previousScale > 0);
    const healthRatio = (level.enemyHealthScale ?? 1) / previousScale;
    ward.enemies = data.enemies.map(({ embers, heat, ...enemy }) => {
      requireValid(Array.isArray(enemy.path) && integer(enemy.waypoint, 0, enemy.path.length));
      requireValid(enemy.path.every(point => Number.isFinite(point.x) && Number.isFinite(point.z)));
      requireValid(['x', 'z', 'health', 'distance', 'maxHealth', 'facing', 'wetFor'].every(key => Number.isFinite(enemy[key])));
      if (healthRatio !== 1) {
        requireValid(enemy.maxHealth > 0);
        const maxHealth = Math.max(1, Math.round(enemy.maxHealth * healthRatio));
        enemy.health = enemy.health / enemy.maxHealth * maxHealth;
        enemy.maxHealth = maxHealth;
      }
      enemy.embers = new Map(embers.map(([id, remaining]) => {
        const crystal = ward.crystals.find(item => item.id === id);
        requireValid(crystal && Number.isFinite(remaining));
        return [crystal, remaining];
      }));
      for (const [site, seconds] of heat) {
        const tower = ward.towers.get(site);
        requireValid(tower && Number.isFinite(seconds));
        (tower.heat ??= new WeakMap()).set(enemy, seconds);
      }
      return enemy;
    });
    for (const [key, saved] of data.magma ?? []) {
      // Older saves stored only the time left in a pool.
      const remaining = saved.remaining ?? saved;
      const live = [...ward.crossings.values()].find(tile => tile.cell === key && tile.reaction === 'magma');
      const dps = live?.magmaDps ?? saved.dps ?? magmaDps(fireDamage + pickups.find(card => card.id === 'earth').damage);
      requireValid(Number.isFinite(dps) && dps > 0);
      const [x, z] = key.split(',').map(Number);
      const inside = x >= level.bounds.minX && x <= level.bounds.maxX && z >= level.bounds.minZ && z <= level.bounds.maxZ;
      requireValid((level.freeAim ? inside : ward.roadCells.has(key)) && Number.isFinite(remaining) && remaining > 0);
      ward.magma.set(key, { remaining, dps });
    }
    for (const [key, depth] of data.mud ?? []) {
      requireValid(integer(depth, 1, maxMudDepth));
      // Older furnace saves can contain ruts beyond the new beam tips.
      if (level.freeAim && !ward.hasGroundCrossing(key, 'mud')) continue;
      requireValid(ward.hasGroundCrossing(key, 'mud'));
      ward.mud.set(key, depth);
    }
    return ward;
  }

  get sharpenTargets() {
    return this.crystals.filter(crystal => !crystal.cut && cuts[crystal.element]);
  }

  dealDraft() {
    const pool = shuffled(pickups);
    if (this.openingPicks) this.offer = shuffled([...openingPool, veiled]);
    else if (this.sharpenTargets.length) this.offer = shuffled([upgrade, sharpen, pool[0]]);
    else this.offer = shuffled([upgrade, ...pool.slice(0, 2)]);
    this.phase = 'draft';
  }

  addCrystal(element, upgrades = 0) {
    const pickup = pickups.find(card => card.crystal === element);
    const slot = this.inventory.indexOf(null);
    if (!pickup || slot < 0) return false;
    const crystal = {
      id: this.crystals.length + 1, element: pickup.crystal, name: pickup.name, cut: null,
      damage: pickup.damage + upgrades * upgrade.bonus, upgrades, site: null,
    };
    this.crystals.push(crystal);
    this.inventory[slot] = crystal;
    return true;
  }

  chooseReward(id, targetId, cutId) {
    const card = this.offer.find(option => option.id === id);
    if (this.phase !== 'draft' || !card) return false;
    if (card.crystal || card === veiled) {
      const pickup = card === veiled ? openingPool[Math.floor(Math.random() * openingPool.length)] : card;
      const upgrades = Number(card === veiled);
      if (!this.addCrystal(pickup.crystal, upgrades)) return false;
    } else {
      const target = this.crystals.find(crystal => crystal.id === targetId);
      if (!target) return false;
      if (card === upgrade) {
        target.damage += card.bonus;
        target.upgrades++;
      } else {
        const cut = cuts[target.element]?.find(option => option.id === cutId);
        if (target.cut || !cut) return false;
        target.cut = cut;
        target.damage += cut.bonus ?? 0;
      }
      this.updateCrossings();
    }
    if (this.openingPicks) this.openingPicks--;
    else this.waveIndex++;
    if (this.openingPicks) this.dealDraft();
    else {
      this.offer = [];
      this.phase = 'ready';
      this.banished = 0;
    }
    return true;
  }

  get waveComposition() {
    const counts = { clay: 0, golem: 0, runner: 0 };
    for (let slot = 0; slot < this.waveSize; slot++) counts[enemyKind(this.waveIndex, slot)]++;
    return counts;
  }

  get waveSize() {
    return waves[this.waveIndex].count;
  }

  core = coreCapacity;
  banished = 0;
  spawned = 0;
  spawnIn = 0;

  get canEditCrystals() {
    return !this.level.freeAim || this.phase === 'ready' || this.openingPicks > 0;
  }

  build(index, crystalId) {
    if (!this.canEditCrystals) return false;
    const crystal = this.crystals.find(item => item.id === crystalId);
    if (!this.level.sites[index] || !crystal || this.towers.has(index)) return false;
    if (crystal.site !== null) this.towers.delete(crystal.site);
    else this.inventory[this.inventory.indexOf(crystal)] = null;
    crystal.site = index;
    this.#aim(index, this.level.sites[index].facing, crystal);
    return true;
  }

  relocate(from, to) {
    const source = this.towers.get(from);
    if (!this.canEditCrystals || !source || from === to) return false;
    const destination = this.towers.get(to);
    if (!destination) return this.build(to, source.crystal.id);

    // Keep each pedestal's aim and resolve reactions only after both crystals move.
    [source.crystal, destination.crystal] = [destination.crystal, source.crystal];
    for (const tower of [source, destination]) tower.element = tower.crystal.element;
    source.crystal.site = from;
    destination.crystal.site = to;
    this.updateCrossings();
    return true;
  }

  #aim(index, facing, crystal) {
    this.towers.set(index, { ...makeTower(index, facing, crystal.element, this.level), crystal });
    this.updateCrossings();
  }

  beginAim(index) {
    const tower = this.towers.get(index);
    if (!['running', 'ready'].includes(this.phase) || !tower?.ray || tower.turn ||
        [...this.towers.values()].some(t => t.pendingAim)) return false;
    this.#previewAim(index, tower, tower.facing);
    return true;
  }

  finishAim(index, commit) {
    const tower = this.towers.get(index);
    if (!tower?.pendingAim) return;
    const proposed = tower.pendingAim;
    delete tower.pendingAim;
    if (!commit) return;
    tower.turn = {
      from: tower.facing, elapsed: 0,
      afterglow: { length: tower.ray.length, combined: tower.ray.combined, firing: tower.contactReach > 0 },
    };
    tower.facing = proposed.facing;
    tower.ray = proposed.ray;
    tower.contactReach = 0;
    delete tower.heat;
    this.updateCrossings();
  }

  pointAt(index, x, z) {
    const tower = this.towers.get(index);
    if (!tower?.ray || (!this.canEditCrystals && !tower.pendingAim)) return;
    const dx = x - tower.ray.x, dz = z - tower.ray.z;
    if (Math.hypot(dx, dz) < .05) return;
    const facing = (Math.atan2(dx, -dz) * 2 / Math.PI + 4) % 4;
    if (tower.pendingAim) {
      this.#previewAim(index, tower, facing);
    } else {
      this.setBearing(index, facing);
    }
  }

  #previewAim(index, tower, facing) {
    const ray = aimedBeam(this.level.sites[index], facing, this.level);
    const [meeting] = this.previewCrossings(index, facing, tower.element).values();
    if (meeting) {
      ray.length = Math.hypot(meeting.x - ray.x, meeting.z - ray.z);
      ray.combined = true;
    }
    tower.pendingAim = { facing, ray, meeting };
  }

  setBearing(index, facing) {
    const tower = this.towers.get(index);
    if (!this.canEditCrystals || !tower?.ray || !Number.isFinite(facing)) return;
    tower.facing = facing;
    tower.ray = aimedBeam(this.level.sites[index], tower.facing, this.level);
    this.updateCrossings();
  }

  rotate(index) {
    if (!this.canEditCrystals) return;
    const tower = this.towers.get(index);
    if (tower) this.#aim(index, (tower.facing + 1) % directions.length, tower.crystal);
  }

  remove(index) {
    if (!this.canEditCrystals) return false;
    const tower = this.towers.get(index);
    const slot = this.inventory.indexOf(null);
    if (!tower || slot < 0) return false;
    this.inventory[slot] = tower.crystal;
    this.towers.delete(index);
    tower.crystal.site = null;
    this.updateCrossings();
    return true;
  }

  updateCrossings() {
    const previous = this.crossings;
    this.crossings = resolveCrossings(this.towers, this.level.freeAim);
    for (const [site, tower] of this.towers) {
      if (tower.pendingAim) this.#previewAim(site, tower, tower.pendingAim.facing);
    }
    for (const key of this.mud.keys()) {
      if (!this.hasGroundCrossing(key, 'mud')) this.mud.delete(key);
    }
    for (const enemy of this.enemies) {
      const key = enemy.lastCrossing;
      if (!this.level.freeAim && previous.get(key)?.reaction !== this.crossings.get(key)?.reaction) enemy.lastCrossing = null;
    }
  }

  hasGroundCrossing(cell, reaction) {
    return [...this.crossings.values()].some(tile => tile.cell === cell && tile.reaction === reaction);
  }

  previewCrossings(index, facing, element, movingFrom = null) {
    const proposed = makeTower(index, facing, element, this.level);
    const source = this.towers.get(movingFrom ?? index)?.crystal;
    proposed.crystal = source?.element === element ? source : pickups.find(card => card.crystal === element);
    const preview = new Map();
    for (const [site, tower] of this.towers) {
      if (site === index || site === movingFrom) continue;
      preview.set(site, tower.ray ? { ...tower, ray: { ...tower.ray } } : tower);
    }
    preview.set(index, proposed);
    const crossings = resolveCrossings(preview, this.level.freeAim, proposed);
    for (const [key, tile] of crossings) {
      if (tile.rays && !tile.rays.includes(proposed.ray)) crossings.delete(key);
    }
    return crossings;
  }

  firingReach(site) {
    return this.phase === 'running' ? this.towers.get(site)?.contactReach ?? 0 : 0;
  }

  // Retry from the checkpoint, or carry the current build into a different wave.
  prepareWave(waveIndex, checkpoint) {
    const state = this.snapshot();
    if (checkpoint?.waveIndex === waveIndex) {
      return Ward.restore({ ...checkpoint, crystals: state.crystals, turns: [] }, this.level);
    }
    return Ward.restore({
      ...state, fragmentDrops: [], turns: [], waveIndex, phase: 'ready', core: checkpoint?.core ?? this.core,
      offer: [], openingPicks: 0, enemies: [], spawned: 0, banished: 0, spawnIn: 0, magma: [], mud: [],
    }, this.level);
  }

  toggleWave() {
    if (this.phase === 'running') {
      this.phase = 'paused';
    } else if (this.phase === 'paused') {
      this.phase = 'running';
    } else if (this.phase === 'ready') {
      this.enemies = [];
      this.banished = 0;
      this.spawned = 0;
      this.spawnIn = 0;
      this.phase = 'running';
    }
  }

  update(dt) {
    if (this.phase === 'lost') this.#collectFragments(dt);
    if (this.phase !== 'running' && this.phase !== 'ready') return [];
    const turning = [...this.towers.values()].filter(tower => tower.turn);
    if (!turning.length) return this.#updateWave(dt);
    // Split at ignition so a frame spanning the turn never damages along the sweep.
    const ignition = Math.min(...turning.filter(beamOffline).map(t => turnSeconds - t.turn.elapsed));
    const step = Math.min(dt, ignition);
    const events = this.#updateWave(step);
    let changed = false;
    for (const tower of turning) {
      const offline = beamOffline(tower);
      tower.turn.elapsed += step;
      if (tower.turn.elapsed >= aimCycleSeconds || !['running', 'ready'].includes(this.phase)) {
        delete tower.turn;
        changed = true;
      }
      if (offline !== beamOffline(tower)) changed = true;
    }
    if (changed) {
      this.updateCrossings();
      events.push({ type: 'pedestal-ready' });
    }
    if (dt > step) events.push(...this.update(dt - step));
    return events;
  }

  #collectFragments(dt) {
    for (let i = this.fragmentDrops.length - 1; i >= 0; i--) {
      const drop = this.fragmentDrops[i];
      drop.age += dt;
      if (drop.age < fragmentLifetime) continue;
      this.fragments += 1;
      this.fragmentDrops.splice(i, 1);
    }
  }

  #updateWave(dt) {
    if (this.phase !== 'running') return [];
    this.#collectFragments(dt);
    const wave = waves[this.waveIndex];
    const waveSize = wave.count;
    const events = [];
    this.spawnIn -= dt;
    if (this.spawned < waveSize && this.spawnIn <= 0) {
      const offsets = [-(.28 + Math.random() * .10), (Math.random() - .5) * .06, .28 + Math.random() * .10];
      const count = Math.min(waveSize - this.spawned, 1 + Math.floor(Math.random() * offsets.length));
      const packId = this.spawned;
      const groupDrift = Array.from(this.roadCells, () => (Math.random() - .5) * .26);
      for (let i = 0; i < count; i++) {
        const [offset] = offsets.splice(Math.floor(Math.random() * offsets.length), 1);
        // Random lane selection determines who leads. Spread each group across
        // the depth of the intake cell, leaving a margin at both ends.
        const entryDepth = count === 1 ? 0 : .37 - .74 * i / (count - 1) + (Math.random() - .5) * .10;
        const path = walkingPath(this.level.route, this.nextCell, offset, groupDrift, entryDepth);
        const half = waveSize / 2;
        const kind = enemyKind(this.waveIndex, this.spawned);
        const runner = kind === 'runner';
        const heavy = !runner && this.spawned >= half;
        const [min, max] = heavy ? wave.heavy : wave.light;
        const baseHealth = min + (max - min) * (this.spawned % half) / (half - 1);
        const golem = kind === 'golem';
        // Wave two introduces armor. Keep its effective HP within one upgraded crossing.
        const armorScale = golem && this.waveIndex === 1 ? .5 : 1;
        const health = Math.max(1, Math.round(baseHealth * (runner ? .65 : armorScale) * (this.level.enemyHealthScale ?? 1)));
        this.enemies.push({
          ...path[0], path, packId, waypoint: 1, facing: 0, health, maxHealth: health, distance: 0,
          kind, armor: golem ? golemArmor : 0, heavy, burning: false, wetFor: 0, lastCrossing: null,
        });
        this.spawned++;
      }
      this.spawnIn += count * wave.interval;
    }

    for (const tower of this.towers.values()) tower.contactReach = 0;
    const bursts = new Map();
    for (const enemy of this.enemies) {
      const key = cellKey(Math.round(enemy.x), Math.round(enemy.z));
      let burning = false;
      enemy.overheated = false;
      let damage = 0;
      const lingering = enemy.embers ??= new Map();
      let waterHits = 0;
      enemy.chilled = false;
      enemy.speedFactor = 1;
      for (const tower of this.towers.values()) {
        if (beamOffline(tower)) continue;
        const reach = tower.ray ? contactDistance(tower.ray, enemy) : Number(tower.coverage.has(key));
        if (!reach) {
          tower.heat?.delete(enemy);
          continue;
        }
        tower.contactReach = Math.max(tower.contactReach, reach);
        damage += tower.crystal.damage * dt;
        if (tower.element === 'water') waterHits++;
        if (tower.element === 'fire') burning = true;
        if (tower.element === 'ice') {
          enemy.chilled = true;
          enemy.speedFactor = Math.min(enemy.speedFactor, iceSpeed);
        }
        if (tower.element === 'earth' && enemy.armor > 0) enemy.armor = Math.max(0, enemy.armor - dt * armorStrippedPerSecond);
        const cut = tower.crystal.cut;
        if (cut?.heatTime) {
          const heat = tower.heat ??= new WeakMap();
          const previous = heat.get(enemy) ?? 0;
          const warming = Math.min(dt, cut.heatTime - previous);
          heat.set(enemy, previous + warming);
          damage += 2 * tower.crystal.damage * (dt - warming);
          if (previous + warming >= cut.heatTime) enemy.overheated = true;
        }
        if (cut?.afterburn) lingering.set(tower.crystal, cut.afterburn + dt);
        if (cut?.speed) enemy.speedFactor = Math.min(enemy.speedFactor, cut.speed);
      }
      for (const [crystal, remaining] of lingering) {
        const source = this.towers.get(crystal.site);
        const touching = !beamOffline(source) && (source?.ray ? touchesBeam(source.ray, enemy) : source?.coverage.has(key));
        if (!touching) {
          damage += crystal.damage * Math.min(dt, remaining);
          burning = true;
        }
        if (remaining <= dt) lingering.delete(crystal);
        else lingering.set(crystal, remaining - dt);
      }
      enemy.burning = burning;
      damageEnemy(enemy, damage);
      enemy.wetFor = waterHits ? soakDuration : Math.max(0, enemy.wetFor - dt);
      const active = this.level.freeAim
        ? [...this.crossings.values()].filter(tile => insideReaction(tile, enemy))
        : [this.crossings.get(key)].filter(Boolean);
      // Each construct has its own cadence, even when clouds overlap or a pack arrives together.
      const steam = active.find(tile => tile.reaction === 'steam');
      if (steam) {
        const entering = enemy.steamIn == null;
        const remaining = (enemy.steamIn ?? 0) - dt;
        const hits = remaining <= 1e-9 ? 1 + Math.floor((1e-9 - remaining) / steamInterval) : 0;
        enemy.steamIn = remaining + hits * steamInterval;
        if (hits) damageEnemy(enemy, hits * steam.steamDamage);
        // Reserve the tall plume and strong recoil for entry.
        if (entering) {
          if (!bursts.has(steam)) bursts.set(steam, []);
          bursts.get(steam).push(enemy);
        }
      } else {
        enemy.steamIn = null;
      }
      for (const tile of active) {
        if (tile.reaction === 'steam') continue;
        const entered = this.level.freeAim
          ? !(enemy.crossingPairs ?? []).includes(tile.key) && enemy.lastCrossing !== tile.reaction
          : tile.key !== enemy.lastCrossing;
        if (entered) {
          const reactionCell = tile.cell;
          switch (tile.reaction) {
            case 'shock': enemy.health -= shockDamage; break;
            case 'freeze':
              if (tile.rays) enemy.wetFor = soakDuration;
              if (enemy.wetFor > 0) enemy.frozenFor = freezeDuration;
              break;
            case 'magma': this.magma.set(reactionCell, { remaining: magmaDuration, dps: tile.magmaDps }); break;
            case 'mud': {
              const depth = Math.min(maxMudDepth, (this.mud.get(reactionCell) ?? 0) + 1);
              this.mud.set(reactionCell, depth);
              enemy.mudSpeed = 1 - depth * mudSlowPerEntry;
              break;
            }
            case 'fracture': enemy.armor = 0; break;
          }
          events.push({ type: tile.reaction, x: tile.x, z: tile.z });
        }
        if (tile.reaction === 'mud') enemy.speedFactor = Math.min(enemy.speedFactor, enemy.mudSpeed ?? 1);
      }
      if (this.level.freeAim) enemy.crossingPairs = active.map(tile => tile.key);
      enemy.lastCrossing = this.level.freeAim ? null : active[0]?.key ?? null;
    }

    for (const [{ x, z }, targets] of bursts) {
      events.push({ type: 'steam', x, z, targets });
    }

    const pools = [];
    if (this.level.freeAim) {
      for (const [key, pool] of this.magma) {
        const [x, z] = key.split(',').map(Number);
        pools.push({ reaction: 'magma', x, z, ...pool });
      }
    }
    this.enemies = this.enemies.filter((enemy) => {
      const pool = this.level.freeAim
        ? pools.find(area => insideReaction(area, enemy))
        : this.magma.get(cellKey(Math.round(enemy.x), Math.round(enemy.z)));
      if (pool) {
        damageEnemy(enemy, pool.dps * Math.min(dt, pool.remaining));
        enemy.burning = true;
      }
      const held = enemy.frozenFor ?? 0;
      enemy.frozenFor = Math.max(0, (enemy.frozenFor ?? 0) - dt);
      if (enemy.health <= 0) {
        this.banished += 1;
        const drop = { kind: enemy.kind ?? 'clay', facing: enemy.facing, x: enemy.x, z: enemy.z, age: 0 };
        this.fragmentDrops.push(drop);
        events.push({ type: 'banished', enemy, drop, x: enemy.x, z: enemy.z });
        return false;
      }

      if (advance(enemy, Math.max(0, dt - held) * enemy.speedFactor)) {
        if (this.core > 0) {
          this.core -= 1;
          events.push({ type: 'breached', x: enemy.x, z: enemy.z });
        }
        return false;
      }
      return true;
    });

    for (const [key, pool] of this.magma) {
      if (this.hasGroundCrossing(key, 'magma')) continue;
      if (pool.remaining <= dt) this.magma.delete(key);
      else this.magma.set(key, { ...pool, remaining: pool.remaining - dt });
    }
    if (this.core === 0) this.phase = 'lost';
    else if (this.spawned === waveSize && this.enemies.length === 0 && this.fragmentDrops.length === 0) {
      if (this.waveIndex + 1 === waveCount) this.phase = 'won';
      else this.dealDraft();
    }
    return events;
  }
}

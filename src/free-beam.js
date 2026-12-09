// Facing uses clockwise quarter-turns from north, including fractional turns.
export function aimedBeam(site, facing, { bounds, beamRange }) {
  const angle = facing * Math.PI / 2;
  const dx = Math.sin(angle), dz = -Math.cos(angle);
  const reach = (origin, direction, min, max) => Math.abs(direction) < 1e-10
    ? Infinity : ((direction > 0 ? max + .5 : min - .5) - origin) / direction;
  const length = Math.min(beamRange, reach(site.x, dx, bounds.minX, bounds.maxX), reach(site.z, dz, bounds.minZ, bounds.maxZ));
  return { x: site.x, z: site.z, dx, dz, length, range: length };
}

export function contactDistance(ray, point) {
  const x = point.x - ray.x, z = point.z - ray.z;
  const along = x * ray.dx + z * ray.dz;
  return along >= .39 && along <= ray.length + 1e-9 && Math.abs(x * ray.dz - z * ray.dx) <= .25 ? along : 0;
}

export function touchesBeam(ray, point) {
  return contactDistance(ray, point) > 0;
}

export function beamIntersection(a, b) {
  const det = a.dx * b.dz - a.dz * b.dx;
  if (Math.abs(det) < 1e-8) return null;
  const x = b.x - a.x, z = b.z - a.z;
  const t = (x * b.dz - z * b.dx) / det;
  const u = (x * a.dz - z * a.dx) / det;
  if (t < .39 || u < .39 || t > a.length || u > b.length) return null;
  return { x: a.x + t * a.dx, z: a.z + t * a.dz };
}

// Prefer a meeting that is first along both rays. For a cycle with no
// mutual first choice, the shortest combined path breaks the deadlock.
export function resolveMeetings(candidates) {
  const meetings = [];
  const distances = new Map();
  for (const tile of candidates) {
    distances.set(tile, tile.rays.map(ray => Math.hypot(tile.x - ray.x, tile.z - ray.z)));
  }
  const total = tile => distances.get(tile)[0] + distances.get(tile)[1];
  candidates.sort((a, b) => total(a) - total(b) || a.key.localeCompare(b.key));
  while (candidates.length) {
    const nearest = new Map();
    for (const tile of candidates) {
      tile.rays.forEach((ray, i) => {
        nearest.set(ray, Math.min(nearest.get(ray) ?? Infinity, distances.get(tile)[i]));
      });
    }
    const meeting = candidates.find(tile => tile.rays.every((ray, i) =>
      distances.get(tile)[i] <= nearest.get(ray) + 1e-9)) ?? candidates[0];
    meetings.push(meeting);
    meeting.rays.forEach((ray, i) => {
      ray.length = distances.get(meeting)[i];
      ray.combined = true;
    });
    candidates = candidates.filter(tile => !tile.rays.some(ray => ray.combined));
  }
  return meetings;
}

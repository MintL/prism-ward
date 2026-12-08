import { BufferGeometry, Float32BufferAttribute, LatheGeometry, Vector2, Vector3 } from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

// Keep the original cut and tips. An inset triangle confines the transition
// from the facet normal to the shared ridge normal to a narrow polished edge.
export function polishedCut(geometry) {
  const smooth = toCreasedNormals(geometry, Math.PI);
  const position = smooth.getAttribute('position');
  const normal = smooth.getAttribute('normal');
  const positions = [], normals = [], indices = [];
  for (let i = 0; i < position.count; i += 3) {
    const corners = [0, 1, 2].map(j => new Vector3().fromBufferAttribute(position, i + j));
    const [a, b, c] = corners;
    const face = new Vector3().subVectors(b, a).cross(new Vector3().subVectors(c, a)).normalize();
    const center = new Vector3().add(a).add(b).add(c).divideScalar(3);
    const base = positions.length / 3;
    for (const [j, corner] of corners.entries()) {
      positions.push(...corner, ...corner.clone().lerp(center, .16));
      normals.push(...new Vector3().fromBufferAttribute(normal, i + j), ...face);
      const outer = base + j * 2, next = base + ((j + 1) % 3) * 2;
      indices.push(outer, next, next + 1, outer, next + 1, outer + 1);
    }
    indices.push(base + 1, base + 3, base + 5);
  }
  const result = new BufferGeometry();
  result.setAttribute('position', new Float32BufferAttribute(positions, 3));
  result.setAttribute('normal', new Float32BufferAttribute(normals, 3));
  result.setIndex(indices);
  return result;
}

export function turnedCollar(top, bottom, height, bevel, segments) {
  const y = height / 2;
  const profile = [[0, -y], [bottom - bevel, -y], [bottom, -y + bevel],
    [top, y - bevel], [top - bevel, y], [0, y]];
  return new LatheGeometry(profile.map(([r, h]) => new Vector2(r, h)), segments);
}

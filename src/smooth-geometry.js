import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

// Average normals across coincident vertices, including UV and triangle seams.
export function smoothGeometry(geometry) {
  return toCreasedNormals(geometry, Math.PI);
}

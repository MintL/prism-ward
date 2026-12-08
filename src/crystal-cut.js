import { smoothGeometry } from './smooth-geometry.js';
import * as THREE from 'three';
import { specimens } from './hud-art.js';

// Front faces reference the icon perimeter first, then its raised ridge points.
// Half-depths follow the same vertex order, in world units along the sightline.
const cuts = {
  Fire: {
    ridges: [[15, 23]],
    halfDepth: [0, .13, .11, 0, .14, .025, .08, .27],
    faces: [[0, 1, 7], [1, 2, 7], [2, 3, 7], [3, 4, 7],
      [4, 5, 6], [4, 6, 7], [6, 0, 7]],
  },
  Ice: {
    ridges: [[16, 22]],
    halfDepth: [0, .08, 0, .1, 0, .09, 0, .08, .23],
    faces: [[0, 1, 8], [1, 2, 8], [2, 3, 8], [3, 4, 8],
      [4, 5, 8], [5, 6, 8], [6, 7, 8], [7, 0, 8]],
  },
  Earth: {
    ridges: [[11, 17], [21, 15]],
    halfDepth: [.05, .09, .12, .09, .04, .13, .1, .26, .28],
    faces: [[0, 1, 8], [0, 8, 7], [1, 2, 8], [2, 3, 8], [3, 7, 8],
      [3, 4, 7], [4, 5, 7], [5, 6, 7], [6, 0, 7]],
  },
  Water: {
    ridges: [[12, 22], [19, 22]],
    halfDepth: [0, .14, .12, 0, .12, .14, .28, .28],
    faces: [[0, 1, 7], [0, 7, 6], [0, 6, 5], [1, 2, 7],
      [2, 3, 7], [3, 6, 7], [3, 4, 6], [4, 5, 6]],
  },
};

const readPoints = path => path.split(' ').map(pair => pair.split(',').map(Number));

export function makeCrystalCut(name, camera) {
  const [, color, outline, facets] = specimens.find(([label]) => label === name);
  const { ridges, faces, halfDepth } = cuts[name];
  const rim = readPoints(outline);
  const points = [...rim, ...ridges];
  const forward = new THREE.Vector3(0, 0, 1).applyQuaternion(camera.quaternion);
  const up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);

  // Lift icon rows vertically above the socket. Depth along the orthographic
  // sightline gives each facet relief while preserving its on-screen vertices.
  function vertex([x, y], depth) {
    const height = (33 - y) * .022;
    return new THREE.Vector3((x - 16) * .022, height, height * forward.y / up.y + depth)
      .applyQuaternion(camera.quaternion);
  }
  const front = points.map((point, i) => vertex(point, halfDepth[i]));
  const back = points.map((point, i) => vertex(point, -halfDepth[i]));
  const positions = [];
  for (const [a, b, c] of faces) {
    for (const point of [front[c], front[b], front[a], back[a], back[b], back[c]]) {
      positions.push(point.x, point.y, point.z);
    }
  }
  for (let i = 0; i < rim.length; i++) {
    const next = (i + 1) % rim.length;
    // The front and back meet at each tip, leaving a single triangular side there.
    if (halfDepth[next]) positions.push(...front[i], ...front[next], ...back[next]);
    if (halfDepth[i]) positions.push(...front[i], ...back[next], ...back[i]);
  }
  const body = new THREE.BufferGeometry();
  body.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  const seams = readPoints(facets).map(([x, y]) => {
    const i = points.findIndex(point => point[0] === x && point[1] === y);
    return front[i].clone().addScaledVector(forward, .002);
  });
  return { body: smoothGeometry(body), seams: new THREE.BufferGeometry().setFromPoints(seams), color };
}

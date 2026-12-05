import * as THREE from 'three';
import { specimens } from './hud-art.js';

// Front faces reference the icon perimeter first, then its raised ridge points.
const cuts = {
  Fire: {
    ridges: [[15, 23]],
    faces: [[0, 1, 7], [1, 2, 7], [2, 3, 7], [3, 4, 7],
      [4, 5, 6], [4, 6, 7], [6, 0, 7]],
  },
  Water: {
    ridges: [[12, 22], [19, 22]],
    faces: [[0, 1, 7], [0, 7, 6], [0, 6, 5], [1, 2, 7],
      [2, 3, 7], [3, 6, 7], [3, 4, 6], [4, 5, 6]],
  },
};

const readPoints = path => path.split(' ').map(pair => pair.split(',').map(Number));

export function makeCrystalCut(name, camera) {
  const [, color, outline, facets] = specimens.find(([label]) => label === name);
  const { ridges, faces } = cuts[name];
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
  const front = points.map((point, i) => vertex(point, i < rim.length ? 0 : .14));
  const back = points.map((point, i) => vertex(point, i < rim.length ? -.035 : -.14));
  const positions = [];
  for (const [a, b, c] of faces) {
    for (const point of [front[c], front[b], front[a], back[a], back[b], back[c]]) {
      positions.push(point.x, point.y, point.z);
    }
  }
  for (let i = 0; i < rim.length; i++) {
    const next = (i + 1) % rim.length;
    for (const point of [front[i], front[next], back[next], front[i], back[next], back[i]]) {
      positions.push(point.x, point.y, point.z);
    }
  }
  const body = new THREE.BufferGeometry();
  body.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  body.computeVertexNormals();
  const seams = readPoints(facets).map(([x, y]) => {
    const i = points.findIndex(point => point[0] === x && point[1] === y);
    return vertex(points[i], (i < rim.length ? 0 : .14) + .002);
  });
  return { body, seams: new THREE.BufferGeometry().setFromPoints(seams), color };
}

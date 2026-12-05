import * as THREE from 'three';
import { route, roadCells, cellKey } from './ward.js';

export function makeFoundry(scene) {
  const iron = '#384055', steel = '#697485', copper = '#3e706d';
  const soot = '#222735', brick = '#80574d', rail = '#a09683';
  const cube = new THREE.BoxGeometry();
  const drum = new THREE.CylinderGeometry(.5, .5, 1, 24);
  const roof = new THREE.CylinderGeometry(.27, .5, 1, 4).rotateY(Math.PI / 4);
  // One masonry bay with a real vaulted opening and a visible inner reveal.
  const archProfile = new THREE.Shape();
  archProfile.moveTo(-.5, 0);
  archProfile.lineTo(-.31, 0);
  archProfile.lineTo(-.31, .37);
  archProfile.absarc(0, .37, .31, Math.PI, 0, true);
  archProfile.lineTo(.31, 0);
  archProfile.lineTo(.5, 0);
  archProfile.lineTo(.5, 1);
  archProfile.lineTo(-.5, 1);
  archProfile.closePath();
  const arch = new THREE.ExtrudeGeometry(archProfile, {depth: .22, bevelEnabled: false, curveSegments: 6});
  const material = new THREE.MeshStandardMaterial({ roughness: .82, metalness: .14, flatShading: true });
  const hot = new THREE.MeshBasicMaterial();
  const batches = new Map();
  const transform = new THREE.Object3D();
  function part(geometry, color, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0, mat = material) {
    if (!batches.has(mat)) batches.set(mat, new Map());
    const shapes = batches.get(mat);
    if (!shapes.has(geometry)) shapes.set(geometry, []);
    transform.position.set(x, y, z);
    transform.scale.set(w, h, d);
    transform.rotation.set(rx, ry, rz);
    transform.updateMatrix();
    shapes.get(geometry).push([transform.matrix.clone(), color]);
  }
  function slab(...args) { part(cube, ...args); }
  function cylinder(...args) { part(drum, ...args); }

  // The casting trench continues underneath the access bridge and out of view.
  slab('#425d70', 0, -2.35, 0, 140, .3, 140);
  for (const x of [-4, 4]) {
    slab('#4a4b53', x, -.72, -.5, 7, 1.24, 10);
    slab('#777174', x, -.22, -.5, 7, .14, 10);
  }
  for (const x of [-.49, .24]) {
    cylinder(copper, x, -1.22, -.5, .26, 10, .26, Math.PI/2);
    for (let z = -5; z <= 4; z += 1.5) cylinder(steel, x, -1.22, z, .33, .09, .33, Math.PI/2);
  }
  for (let z = -5; z <= 4; z += 1.5) slab(iron, 0, -.77, z, 1.45, .16, .15);

  const paving = ['#938777', '#978c7c', '#908575'];
  for (let x = -7; x <= 7; x++) {
    for (let z = -5; z <= 4; z++) {
      const road = roadCells.has(cellKey(x,z));
      if (x === 0 && !road) continue;
      const color = road ? '#cbbb9d' : paving[Math.abs(x*5 + z*7) % paving.length];
      slab(color, x, -.095, z, .984, .21, .984);
      if (!road) continue;
      for (const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]) {
        if (roadCells.has(cellKey(x+dx,z+dz))) continue;
        slab('#ac9581', x + .453*dx, .012, z + .453*dz, dx ? .035 : .92, .004, dz ? .035 : .92);
      }
    }
  }
  for (const x of [-.58, .58]) slab(steel, x, -.12, -.5, .16, .24, 10);
  for (const z of [.48,1.52]) {
    slab(iron, 0,-.17,z,1.65,.35,.095);
    for (let x = -.7; x <= .71; x += .2) slab(rail,x,.018,z,.09,.014,.06);
  }
  // Coordinates designate the first occupied tile. All ledges, arches and
  // roof caps stay inside the resulting rectangular footprint.
  const sandstone = '#ae8066', coping = '#c9ab83', tile = '#42646d';
  function gallery(firstX, firstZ, width, depth, height, furnace = false) {
    const x = firstX + (width - 1) / 2;
    const z = firstZ + (depth - 1) / 2;
    const front = firstZ + depth - .5;
    slab(brick, x, height / 2, z - .17, width, height, depth - .34);
    for (let bay = firstX; bay < firstX + width; bay++) {
      part(arch, sandstone, bay, 0, front - .22, 1, height, 1);
      const glowing = furnace && bay === route[0].x;
      slab(glowing ? '#ff8e42' : soot, bay, height * .32, front - .32, .68, height * .66, .025,
        0, 0, 0, glowing ? hot : material);
    }
    slab(coping, x, height + .045, z, width, .09, depth);
    slab(iron, x, height + .125, z, width, .07, depth);
    slab(tile, x, height + .20, z, width - .16, .10, depth - .16);
    for (const side of [-1, 1]) {
      slab(coping, x, height + .26, z + side * (depth / 2 - .09), width - .12, .13, .12);
    }
  }

  function cornerTower(firstX, firstZ, size, height) {
    gallery(firstX, firstZ, size, size, height);
    const x = firstX + (size - 1) / 2;
    const z = firstZ + (size - 1) / 2;
    const span = size - .24;
    part(roof, copper, x, height + .26 + span * .19, z, span * Math.SQRT2, span * .38, span * Math.SQRT2);
    slab('#bc9168', x, height + .30 + span * .38, z, span * .54, .08, span * .54);
  }

  // The intake and core house are part of the courtyard walls.
  const gate = route[0], core = route.at(-1);
  gallery(-4, -2, 3, 2, .92, true);
  cornerTower(-6, -2, 2, 1.27);
  gallery(-7, -5, 7, 2, 1.2);
  gallery(1, -5, 3, 2, 1.18);
  cornerTower(4, -5, 2, 1.43);
  gallery(4, -3, 2, 3, .78);
  // Octagonal flues sit within single roof cells above the casting galleries.
  const flue = new THREE.CylinderGeometry(.39, .46, 1, 8);
  for (const [x, z, deck] of [[-3, -2, 1.17], [-2, -2, 1.17], [5, -2, 1.03]]) {
    slab(iron, x, deck + .065, z, .94, .13, .94);
    part(flue, '#ae7150', x, deck + .34, z, 1, .42, 1);
    cylinder(iron, x, deck + .57, z, .75, .08, .75);
    cylinder(soot, x, deck + .615, z, .55, .02, .55);
  }
  const fireboxLight = new THREE.PointLight('#ff943f', 9, 4);
  fireboxLight.position.set(gate.x, .48, -.35);
  scene.add(fireboxLight);

  // The front parapet stays low enough to see the last playable row.
  gallery(-5, 4, 5, 1, .32);
  gallery(1, 4, 5, 1, .32);
  cornerTower(-7, 3, 2, .58);
  cornerTower(6, 3, 2, .58);

  for (const [mat, shapes] of batches) {
    for (const [geometry, parts] of shapes) {
      const mesh = new THREE.InstancedMesh(geometry,mat,parts.length);
      parts.forEach(([matrix,color],index) => {
        mesh.setMatrixAt(index,matrix);
        mesh.setColorAt(index,new THREE.Color(color));
      });
      mesh.castShadow = mesh.receiveShadow = mat === material;
      scene.add(mesh);
    }
  }

  // Faded stencils identify buildings from the overhead camera.
  function roofStencil(label,x,y,z,width,depth) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 96;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#d7e6ea';
    ctx.font = 'bold 69px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(label,256,73);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    const ink = new THREE.MeshBasicMaterial({map, transparent:true, opacity:.72, depthWrite:false});
    const stencil = new THREE.Mesh(new THREE.PlaneGeometry(width,depth),ink);
    stencil.position.set(x,y,z);
    stencil.rotation.x = -Math.PI/2;
    scene.add(stencil);
  }
  roofStencil('INTAKE',gate.x,1.175,-1.14,1.15,.22);
  roofStencil('CORE HOUSE',core.x,1.435,-4.13,1.9,.26);

  // Road paint lies below beam previews, including at the bend.
  for (const [x,z,heading] of [[-2.7,1,Math.PI/2],[.6,1,Math.PI/2],[2,-.7,0],[2,-1.7,0]]) {
    const arrow = new THREE.Shape();
    arrow.moveTo(-.12,-.09);
    arrow.lineTo(0,.045); arrow.lineTo(.12,-.09);
    arrow.lineTo(.12,-.015); arrow.lineTo(0,.12); arrow.lineTo(-.12,-.015);
    arrow.closePath();
    const paint = new THREE.Mesh(new THREE.ShapeGeometry(arrow), new THREE.MeshBasicMaterial({color:'#333e50'}));
    paint.rotation.order = 'YXZ';
    paint.rotation.set(-Math.PI/2,-heading,0);
    paint.position.set(x,.018,z);
    scene.add(paint);
  }
}

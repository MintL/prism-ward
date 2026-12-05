import * as THREE from 'three';
import { route, roadCells, cellKey } from './ward.js';

export function makeFoundry(scene) {
  const iron = '#384055', steel = '#697485', copper = '#3e706d';
  const soot = '#222735', brick = '#80574d', rail = '#a09683';
  const cube = new THREE.BoxGeometry();
  const drum = new THREE.CylinderGeometry(.5, .5, 1, 24);
  const vessel = new THREE.CylinderGeometry(.5, .5, 1, 8);
  const shoulder = new THREE.CylinderGeometry(.27, .5, 1, 8);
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

  const paving = ['#758084', '#788286', '#727d81'];
  for (let x = -7; x <= 7; x++) {
    for (let z = -5; z <= 4; z++) {
      const road = roadCells.has(cellKey(x,z));
      if (x === 0 && !road) continue;
      const color = road ? '#b7ac97' : paving[Math.abs(x*5 + z*7) % paving.length];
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
  const gate = route[0], core = route.at(-1);
  // The firebox occupies three cells across the north edge of the intake.
  const fx = gate.x, fz = gate.z - 1;
  // Cut the corners in plan and bevel the top so the hood catches the light
  // on broad planes, like the faces of the crystal beside it.
  const plateProfile = new THREE.Shape();
  plateProfile.moveTo(-.38, -.40);
  for (const [x, y] of [[.38,-.40],[.46,-.27],[.46,.27],[.38,.40],[-.38,.40],[-.46,.27],[-.46,-.27]]) {
    plateProfile.lineTo(x, y);
  }
  plateProfile.closePath();
  const plate = new THREE.ExtrudeGeometry(plateProfile, {
    depth: .12, bevelThickness: .06, bevelSize: .04, bevelSegments: 1,
  }).rotateX(-Math.PI / 2);
  const ink = '#141524';
  part(plate, ink, fx, .075, fz, 3, 1, 1.12);
  slab(soot, fx, .51, fz - .17, 2.52, .78, .54);
  for (const side of [-1, 1]) {
    part(plate, '#495b68', fx + side * .99, .32, fz, .95, 2.8, 1.04);
  }
  slab('#ff973c', fx, .49, fz + .14, 1.12, .57, .05, 0, 0, 0, hot);
  for (const dx of [-.35, 0, .35]) {
    slab(iron, fx + dx, .49, fz + .33, .115, .65, .14);
  }
  part(plate, ink, fx, .83, fz, 3, .65, 1.12);
  part(plate, '#586c79', fx, .94, fz, 2.94, 1.25, 1.06);
  const fireboxLight = new THREE.PointLight('#ff943f', 6, 3);
  fireboxLight.position.set(fx, .55, fz + .57);
  scene.add(fireboxLight);

  // The faceted vessels and their service ladders fit on two-by-two plinths.
  function retort(firstX, firstZ, height) {
    const x = firstX + .5, z = firstZ + .5;
    slab(iron, x, .13, z, 2, .26, 2);
    part(vessel, copper, x, .26 + height / 2, z, 1.76, height, 1.76);
    for (const y of [.30, .26 + height * .48, .23 + height]) {
      part(vessel, iron, x, y, z, 1.84, .10, 1.84);
    }
    part(shoulder, '#679588', x, height + .44, z, 1.76, .36, 1.76);
    cylinder(iron, x, height + .69, z, .98, .14, .98);
    cylinder(soot, x, height + .769, z, .74, .022, .74);
    for (const dx of [-.16, .16]) slab(rail, x + dx, .25 + height / 2, z + .93, .04, height, .05);
    for (let y = .34; y < .26 + height; y += .22) slab(steel, x, y, z + .95, .36, .036, .04);
  }
  retort(-4, -2, 1.08);
  retort(-6, -3, 1.45);
  retort(4, -2, 1.22);

  for (const x of [-6, -5, -4]) {
    slab(iron, x, .12, -4, 1, .24, 1);
    part(shoulder, brick, x, 1.42, -4, .91, 2.6, .91);
    cylinder(iron, x, 2.73, -4, .58, .16, .58);
    cylinder(soot, x, 2.818, -4, .38, .02, .38);
  }

  // The refinery spans three columns and two rows behind the core.
  const cz = core.z - 1.5;
  slab(brick, core.x, .51, cz - .06, 3, 1.02, 1.88);
  slab(iron, core.x, 1.08, cz, 3, .12, 2);
  slab(soot, core.x, 1.23, cz - .33, 2.68, .18, .66);
  for (let i = -6; i <= 6; i++) slab(steel, core.x + i * .19, 1.35, cz - .33, .09, .06, .64);
  for (const dx of [-1.25, -.71, .71, 1.25]) {
    slab(steel, core.x + dx, .50, cz + .93, .12, 1, .14);
  }

  // One utility row carries both mains and the grating above them.
  for (const z of [3.77, 4.23]) {
    cylinder(z < 4 ? copper : steel, 0, .24, z, .34, 15, .34, 0, 0, Math.PI / 2);
    for (let x = -7; x <= 7; x += 2) {
      cylinder(iron, x, .24, z, .42, .11, .42, 0, 0, Math.PI / 2);
      slab(soot, x, .07, z, .24, .14, .43);
    }
  }
  for (const x of [-5, 4]) {
    for (const dx of [-.43, .43]) slab(iron, x + dx, .48, 4, .10, .12, 1);
    for (let i = -3; i <= 3; i++) slab(steel, x, .56, 4 + i * .14, 1, .06, .08);
  }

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
  roofStencil('INTAKE',fx,1.171,fz,1.0,.22);
  roofStencil('CORE HOUSE',core.x,1.145,cz + .48,1.9,.26);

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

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
  // The side castings rake up toward the vaulted hearth. A smaller matching
  // profile leaves a copper keeper strap seated across each casting.
  function casting(profile, depth) {
    const shape = new THREE.Shape(profile.map(([x, y]) => new THREE.Vector2(x, y)));
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth, bevelThickness: .018, bevelSize: .018, bevelSegments: 1,
    });
    return geometry.translate(0, 0, -depth / 2);
  }

  slab('#262b32', fx, .08, fz, 2.92, .16, .95);
  const buttress = casting([[.65,.14],[1.42,.14],[1.42,.32],[1.26,.43],
    [1.12,.78],[.83,.98],[.65,.92]], .76);
  for (const side of [-1, 1]) {
    const turn = side < 0 ? Math.PI : 0;
    part(buttress, '#48545b', fx, 0, fz, 1, 1, 1, 0, turn);
    part(buttress, '#996b4f', fx, .026, fz + .19, 1.006, 1, .14, 0, turn);
    cylinder(iron, fx + side * 1.08, .43, fz + .40, .25, .085, .25, Math.PI / 2);
    part(vessel, '#aa8566', fx + side * 1.08, .43, fz + .45, .13, .045, .13, Math.PI / 2);
  }

  // Wedge-shaped blocks carry the span. Their recess exposes both the
  // thickness of the arch and the firebrick lining from the board camera.
  const spring = .36, inside = .60, outside = .85;
  const segmentCount = 7;
  const bricks = ['#545e62', '#697174', '#596365'];
  for (let i = 0; i < segmentCount; i++) {
    const a = i * Math.PI / segmentCount + .009;
    const b = (i + 1) * Math.PI / segmentCount - .009;
    const key = i === 3;
    const radius = outside + (key ? .07 : 0);
    const wedge = casting([[inside * Math.cos(a), inside * Math.sin(a)],
      [radius * Math.cos(a), radius * Math.sin(a)],
      [radius * Math.cos(b), radius * Math.sin(b)],
      [inside * Math.cos(b), inside * Math.sin(b)]], key ? .91 : .84);
    part(wedge, key ? '#a98161' : bricks[i % bricks.length], fx, spring, fz, 1, 1, 1);
  }
  for (const side of [-1, 1]) {
    slab('#53403c', fx + side * .70, .25, fz, .25, .34, .86);
  }

  // A dark rear wall silhouettes the coals. The hottest seams lie between
  // pieces of black clinker, deeper inside the hearth.
  slab('#342126', fx, .50, fz - .35, 1.32, .94, .16);
  slab('#9a3822', fx, .19, fz + .05, 1.18, .07, .72, 0, 0, 0, hot);
  const coal = new THREE.IcosahedronGeometry(1, 0);
  const emberColors = ['#9e3020', '#ed5525', '#ffc066', '#5a2523'];
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 5; col++) {
      const x = fx + (col - 2) * .22 + (row % 2) * .045;
      const z = fz - .19 + row * .22;
      const twist = row * 1.3 + col * 2.4;
      part(coal, emberColors[(col + row * 2) % 4], x, .27, z, .15, .12, .15, .1, twist, .2, hot);
      part(coal, '#443032', x - .016, .32, z + .018, .125, .085, .12, .1, twist, .2);
    }
  }
  slab('#6d5144', fx, .14, fz + .41, 1.28, .10, .14);
  for (const dx of [-.38, 0, .38]) {
    slab(iron, fx + dx, .28, fz + .42, .067, .28, .075, -.16);
  }
  const fireboxLight = new THREE.PointLight('#ff8c43', .85, 1.45);
  fireboxLight.position.set(fx, .36, fz + .18);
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

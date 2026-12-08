import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { turnedCollar } from './smooth-geometry.js';
import * as THREE from 'three';
import { route, roadCells, cellKey } from './ward.js';

// Recenter on whole texture repeats so distant pans keep the masonry fixed in world space.
export function makeYardFloor(scene) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#303a43';
  ctx.fillRect(0, 0, 256, 256);
  const stone = ['#495359', '#454f56', '#485157', '#465258'];
  for (let row = 0; row < 4; row++) {
    for (let col = -1; col < 2; col++) {
      ctx.fillStyle = stone[(row + (col + 2) % 2 * 2) % 4];
      ctx.fillRect(col * 128 + (row % 2) * 64 + 1, row * 64 + 1, 126, 62);
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(1, 1),
    new THREE.MeshStandardMaterial({ map: texture, roughness: .96 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -2.2;
  floor.receiveShadow = true;
  scene.add(floor);
  return (camera) => {
    const size = 8 * Math.ceil((Math.max(camera.right, camera.top) * 4 / camera.zoom + 80) / 8);
    floor.scale.set(size, size, 1);
    floor.position.x = 8 * Math.round(camera.position.x / 8);
    floor.position.z = 8 * Math.round(camera.position.z / 8);
    texture.repeat.set(size / 8, size / 8);
    // Keep the plane's lower UV corner aligned when its size changes.
    texture.offset.setScalar((size / 16) % 1);
  };
}

export function makeFoundry(scene) {
  const iron = '#384055', steel = '#697485', copper = '#3e706d';
  const soot = '#222735', brick = '#80574d', rail = '#a09683';
  const cube = new RoundedBoxGeometry(1, 1, 1, 1, .035);
  const drum = turnedCollar(.5, .5, 1, .025, 24);
  const vessel = turnedCollar(.5, .5, 1, .035, 16);
  const material = new THREE.MeshStandardMaterial({ roughness: .82, metalness: .14 });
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
  for (const x of [-4, 4]) {
    slab('#4a4b53', x, -.72, -.5, 7, 1.24, 10);
    slab('#777174', x, -.22, -.5, 7.02, .14, 10.02);
  }
  for (const x of [-.49, .24]) {
    cylinder(copper, x, -1.22, -.5, .26, 96, .26, Math.PI/2);
    for (let z = -47; z <= 46; z += 1.5) cylinder(steel, x, -1.22, z, .33, .09, .33, Math.PI/2);
  }
  for (let z = -47; z <= 46; z += 3) slab(iron, -.12, -1.78, z, 1.34, .84, .34);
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
        slab('#ac9581', x + .453*dx, .012, z + .453*dz, dx ? .035 : .87, .004, dz ? .035 : .87);
      }
    }
  }
  for (const x of [-.56, .56]) slab(steel, x, -.12, -.5, .16, .24, 10.04);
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
      depth, bevelThickness: .018, bevelSize: .018, bevelSegments: 2,
    });
    return toCreasedNormals(geometry.translate(0, 0, -depth / 2), Math.PI / 3);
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
  slab('#342126', fx, .50, fz - .36, 1.32, .94, .16);
  slab('#9a3822', fx, .19, fz + .05, 1.18, .07, .72, 0, 0, 0, hot);
  const coal = new THREE.IcosahedronGeometry(1, 1);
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

  // Turn broad pressure-vessel courses and hollow flue rims on the same
  // eight-sided section as the tower plinths.
  function turned(profile) {
    return new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 8);
  }
  const shell = turned([[.46,0],[.67,.11],[.82,.31],[.82,.68],[.74,.79],[.54,.95],[.34,1]]);
  const hatch = turned([[.37,0],[.44,.05],[.44,.13],[.33,.16],[.27,.12],[.27,.04]]);
  const foot = casting([[-.17,0],[.17,0],[.13,.14],[.08,.40],[-.11,.40]], .32);

  function retort(firstX, firstZ, height) {
    const x = firstX + .5, z = firstZ + .5;
    slab('#2b3443', x, .09, z, 2, .18, 2);
    for (const dx of [-.54, .54]) {
      for (const dz of [-.50, .50]) part(foot, iron, x + dx, .18, z + dz, 1, 1, 1);
    }
    const base = .38, lid = base + height;
    part(shell, '#527773', x, base, z, 1, height, 1);
    const seam = base + height * .54;
    part(vessel, iron, x, seam, z, 1.77, .12, 1.77);
    part(vessel, '#a67b60', x, seam + .04, z, 1.79, .035, 1.79);
    for (let i = 0; i < 8; i++) {
      const angle = i * Math.PI / 4;
      part(vessel, '#6d7578', x + .82 * Math.sin(angle), seam + .088,
        z + .82 * Math.cos(angle), .095, .065, .095);
    }
    part(hatch, '#89694f', x, lid - .05, z, 1, 1, 1);
    part(vessel, soot, x, lid, z, .57, .06, .57);
    // The bridge clamp bears on opposite sides of the recessed access hatch.
    for (const side of [-1, 1]) slab(iron, x + side * .30, lid + .13, z, .13, .20, .19);
    slab('#707c80', x, lid + .24, z, .74, .10, .17);
    part(vessel, '#b48f69', x, lid + .31, z, .18, .07, .18);
    // An angled drain projects from the lower course into the plinth.
    cylinder(iron, x, base + .28, z + .73, .32, .24, .32, Math.PI / 2);
    cylinder(copper, x, base + .15, z + .86, .18, .41, .18, -.35);
  }
  retort(-4, -2, 1.54);
  retort(-6, -3, 1.82);
  retort(4, -2, 1.64);

  // Service sheds on the lower works floor. Broad pitched roofs distinguish
  // the surrounding foundry from the small square build sites above it.
  const shedRoof = casting([[-2.2,0],[2.2,0],[2.2,.18],[.25,.93],[-.25,.93],[-2.2,.18]], 6.4);
  for (const [x, z, turn] of [[-12,-4,0],[12,-6,Math.PI/2],[-8,-13,Math.PI/2],
    [6,-15,0],[-13,11,0],[11,12,Math.PI/2]]) {
    slab('#343e47', x, -2.03, z, 4.65, .34, 6.8, 0, turn);
    slab('#635854', x, -1.21, z, 4.12, 1.38, 6.08, 0, turn);
    part(shedRoof, '#47575c', x, -.52, z, 1, 1, 1, 0, turn);
    slab('#313e46', x, .48, z, .68, .15, 3.8, 0, turn);
    slab('#586465', x, .62, z, .84, .13, 4, 0, turn);
  }

  const chimney = turned([[.44,0],[.44,.12],[.35,.20],[.27,.82],[.28,1]]);
  const crown = turned([[.28,0],[.35,.08],[.35,.20],[.24,.20],[.21,.14],[.21,-.19]]);
  for (const [x, height] of [[-6,2.38],[-5,2.74],[-4,2.22]]) {
    slab(iron, x, .13, -4, 1, .26, 1);
    part(chimney, brick, x, .26, -4, 1, height, 1);
    for (const [level, diameter] of [[.23,.74],[.76,.61]]) {
      part(vessel, '#514748', x, .26 + height * level, -4, diameter, .11, diameter);
    }
    const lip = .26 + height;
    part(crown, '#81685a', x, lip, -4, 1, 1, 1);
    part(vessel, soot, x, lip - .17, -4, .44, .04, .44);
  }

  // A pair of raked armour castings encloses the core's recessed shutter.
  // The open centre lets the crystal light catch the jambs from the lane.
  const cz = core.z - 1.5;
  slab('#2b3443', core.x, .09, cz, 3, .18, 2);
  const pier = casting([[.48,.17],[1.44,.17],[1.44,.47],[1.28,.62],
    [1.13,1.02],[.84,1.36],[.58,1.28],[.48,1.08]], 1.36);
  for (const side of [-1, 1]) {
    const turn = side < 0 ? Math.PI : 0;
    part(pier, '#55616b', core.x, 0, cz, 1, 1, 1, 0, turn);
    part(pier, '#96775e', core.x, .025, cz + .38, 1.006, 1, .12, 0, turn);
    part(vessel, iron, core.x + side * .94, .64, cz + .71, .31, .12, .31, Math.PI / 2);
    part(vessel, '#a68b70', core.x + side * .94, .64, cz + .79, .16, .055, .16, Math.PI / 2);
  }
  const vault = casting([[-.69,.99],[-.64,1.24],[-.33,1.48],[.33,1.48],
    [.64,1.24],[.69,.99],[.44,.99],[.28,1.18],[-.28,1.18],[-.44,.99]], 1.60);
  part(vault, '#69747a', core.x, 0, cz - .10, 1, 1, 1);
  slab(soot, core.x, .72, cz + .05, 1.18, 1.14, .52);
  for (const side of [-1, 1]) {
    slab('#514e61', core.x + side * .235, .62, cz + .34, .44, .88, .10);
  }
  for (let i = 0; i < 3; i++) slab('#6b6b70', core.x, .10 + i * .06, cz + .86 - i * .19, 1.10, .10, .19);

  // Each character occupies one board cell. Wall caps meet at the cell edges;
  // tower blocks join perpendicular runs or terminate them at a passage.
  const wallFace = casting([[-.48,.10],[.48,.10],[.48,.59],[.39,.76],
    [-.39,.76],[-.48,.59]], .69);
  const towerCap = turned([[.46,0],[.48,.07],[.44,.15],[.34,.27],[.27,.27],[.27,.16]]);
  function wallCell(x, z, alongZ) {
    const turn = alongZ ? Math.PI / 2 : 0;
    slab('#2b3443', x, .09, z, .99, .18, .99);
    part(wallFace, '#626c70', x, 0, z, 1, 1, 1, 0, turn);
    part(cube, '#404852', x, .75, z, .98, .10, .79, 0, turn);
    part(cube, '#9d8b76', x, .83, z, .97, .07, .73, 0, turn);
  }
  function towerCell(x, z) {
    slab('#2b3443', x, .10, z, .99, .20, .99);
    part(vessel, iron, x, .55, z, .96, .78, .96);
    part(vessel, '#a67b60', x, .86, z, .98, .08, .98);
    part(vessel, '#58666c', x, 1.10, z, .91, .44, .91);
    part(towerCap, '#79878b', x, 1.31, z, 1, 1, 1);
    part(vessel, soot, x, 1.46, z, .57, .05, .57);
  }
  const enclosure = [
    // x increases from -7 to +7; the first row is z = -5.
    'T----T     T--T',
    '|    |        |',
    '|    T     T--T',
    '|             |',
    '|             |',
    'T             T',
    '               ',
    'T             T',
    'T- T--     T--T',
  ];
  enclosure.forEach((row, rowIndex) => {
    Array.from(row).forEach((tile, column) => {
      const x = column - 7, z = rowIndex - 5;
      if (tile === 'T') towerCell(x, z);
      if (tile === '-' || tile === '|') wallCell(x, z, tile === '|');
    });
  });

  // One utility row carries both mains and the grating above them.
  for (const z of [3.77, 4.23]) {
    cylinder(z < 4 ? copper : steel, 0, .24, z, .34, 96, .34, 0, 0, Math.PI / 2);
    for (let x = -47; x <= 47; x += 2) {
      cylinder(iron, x, .24, z, .42, .11, .42, 0, 0, Math.PI / 2);
      slab(soot, x, .07, z, .24, .14, .43);
    }
  }
  for (let x = -47; x <= 47; x += 2) {
    if (Math.abs(x) < 8) continue;
    slab('#485155', x, -1.13, 4, .37, 2.14, 1.04);
    slab(iron, x, -.03, 4, .48, .12, 1.14);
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

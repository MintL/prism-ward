import * as THREE from 'three';
import { route, roadCells, cellKey } from './ward.js';

export function makeFoundry(scene) {
  const iron = '#384055', steel = '#697485', copper = '#3e706d';
  const soot = '#222735', brick = '#80574d', rail = '#a09683';
  const cube = new THREE.BoxGeometry();
  const drum = new THREE.CylinderGeometry(.5, .5, 1, 24);
  // Revolve a cutaway profile through six faces to form a hollow casting cell.
  const cellWall = new THREE.LatheGeometry([
    [.75, 0], [.85, .09], [.85, .70], [1, .84], [1, 1], [.77, 1], [.72, .87], [.72, .58],
  ].map(([r, y]) => new THREE.Vector2(r, y)), 6);
  const hex = new THREE.CylinderGeometry(1, 1, 1, 6);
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
  slab(soot, 0, -2.35, 0, 140, .3, 140);
  for (const x of [-35.35, 35.35]) slab('#292d3b', x, -1.12, 0, 69.3, 2.15, 110);
  for (const x of [-.49, .24]) {
    cylinder(copper, x, -1.22, 0, .26, 44, .26, Math.PI/2);
    for (let z = -18; z < 20; z += 1.65) cylinder(steel, x, -1.22, z, .33, .09, .33, Math.PI/2);
  }
  for (let z = -15; z <= 15; z += 1.8) slab(iron, 0, -.77, z, 1.45, .16, .15);

  const paving = ['#67727a', '#69747b', '#657078'];
  for (let x = -12; x <= 12; x++) {
    for (let z = -11; z <= 11; z++) {
      const road = roadCells.has(cellKey(x,z));
      if (x === 0 && !road) continue;
      const color = road ? '#aa9f89' : paving[Math.abs(x*5 + z*7) % paving.length];
      slab(color, x, -.095, z, .984, .21, .984);
      if (!road) continue;
      for (const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]) {
        if (roadCells.has(cellKey(x+dx,z+dz))) continue;
        slab('#ac9581', x + .453*dx, .012, z + .453*dz, dx ? .035 : .92, .004, dz ? .035 : .92);
      }
    }
  }
  for (const x of [-.62,.62]) {
    for (const z of [-5,6]) slab(steel, x, -.12, z, .24,.24,10);
  }
  for (const z of [.48,1.52]) {
    slab(iron, 0,-.17,z,1.65,.35,.095);
    for (let x = -.7; x <= .71; x += .2) slab(rail,x,.018,z,.09,.014,.06);
  }
  // Furnace intake behind the spawn point: a recessed firebox and brick lintel.
  const gate = route[0];
  const gx = gate.x, gz = gate.z - 1.04;
  const fireboxLight = new THREE.PointLight('#ff943f', 14, 4);
  fireboxLight.position.set(gx, .55, gz + .72);
  scene.add(fireboxLight);
  slab(brick,gx,.40,gz-.22,1.64,.8,1.05);
  slab(soot,gx,.35,gz+.32,1.08,.7,.08);
  slab('#dc773c',gx,.25,gz+.37,.85,.39,.025,0,0,0,hot);
  for (let i=-3;i<=3;i++) slab(iron,gx+i*.135,.27,gz+.40,.055,.5,.08);
  for (const side of [-1,1]) {
    slab('#b58368',gx+.68*side,.36,gz+.29,.31,.76,.35);
    slab(steel,gx+.68*side,.72,gz+.29,.35,.1,.4);
  }
  slab(iron,gx,.83,gz,1.72,.16,1.3);
  for (let i=0;i<9;i++) slab(steel,gx-.57+i*.14,.925,gz-.15,.055,.045,.59);
  slab(steel,gx,.017,gate.z-.49,.94,.011,.64);
  for (const dx of [-.42,.42]) slab(rail,gx+dx,.026,gate.z-.49,.034,.008,.64);
  for (const dx of [-.45,.45]) {
    cylinder(copper,gx+dx,.46,gz-1.11,.22,1.05,.22,Math.PI/2);
    cylinder(iron,gx+dx,.46,gz-1.02,.29,.09,.29,Math.PI/2);
  }

  // Banks of casting cells share side walls and step up away from the work lane.
  function castingBank(x, z, radius, heights) {
    const offsets = [[0, 0], [1, 0], [-.5, -1], [.5, -1], [1.5, -1]];
    heights.forEach((height, i) => {
      const [column, row] = offsets[i];
      const cx = x + column * Math.sqrt(3) * radius;
      const cz = z + row * 1.5 * radius;
      part(hex, iron, cx, .08, cz, radius, .16, radius);
      part(cellWall, i % 2 ? '#53817e' : '#687e91', cx, .16, cz, radius, height, radius);
      part(hex, '#243949', cx, .16 + .59 * height, cz, .74 * radius, .05, .74 * radius);
      part(hex, i % 2 ? '#739e99' : '#8d9fab', cx, .16 + .62 * height, cz, .4 * radius, .09, .4 * radius);
    });
  }
  castingBank(-4.75, -1.60, .74, [.64, .48, 1.30, 1.05, .84]);
  castingBank(3.75, -1.85, .65, [.52, .78, .97, 1.28, 1.05]);

  // The core terminates the paved lane in the face of the refinery.
  const core = route.at(-1);
  slab(brick,core.x,.5,core.z-1.42,3.05,1,1.66);
  slab(iron,core.x,1.04,core.z-1.42,3.18,.12,1.77);
  slab(soot,core.x,1.18,core.z-1.58,2.52,.23,.55);
  for (let i=-7;i<=7;i++) slab(steel,core.x+i*.158,1.315,core.z-1.58,.075,.05,.57);
  for (const dx of [-1.22,-.74,.74,1.22]) {
    slab(steel,core.x+dx,.51,core.z-.56,.14,1.02,.16);
  }
  for (const dx of [-.44,.44]) cylinder(copper,core.x+dx,.21,core.z-.34,.13,.86,.13,Math.PI/2);
  for (let i=0;i<9;i++) {
    const h=(i+1)*.119;
    slab('#6c7889',core.x-1.79,h/2,core.z-.34-i*.15,.46,h,.152);
  }

  // Low cells border the service yard, leaving the foreground lane open.
  castingBank(-4.25, 4.65, .68, [.62, .78, .39, .50, .33]);
  castingBank(3.60, 4.75, .73, [.85, .65, .37, .49, .43]);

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
  roofStencil('INTAKE',gx,.918,gz+.40,1.45,.27);
  roofStencil('CORE HOUSE',core.x,1.104,core.z-.83,2.3,.32);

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

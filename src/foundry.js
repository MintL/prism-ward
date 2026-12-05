import * as THREE from 'three';
import { route, cellKey } from './ward.js';

// Cast machinery has broad silhouettes. Keep finer joints, wear and fittings
// in the surface finish so the playable floor stays quiet at tactical zoom.
function castingTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#dbdbdb';
  ctx.fillRect(0, 0, 256, 256);
  let seed = 193;
  function random() {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  for (let i = 0; i < 4200; i++) {
    ctx.fillStyle = i % 4 ? '#29384b12' : '#e8eff945';
    ctx.fillRect(random()*256, random()*256, 1 + random()*3, 1 + random()*5);
  }
  for (let i = 0; i < 55; i++) {
    ctx.fillStyle = '#34374912';
    ctx.fillRect(random()*256, random()*256, 1 + random()*4, 8 + random()*65);
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

export function makeFoundry(scene) {
  const iron = '#344051', steel = '#556b7c', copper = '#477873';
  const soot = '#252c39', brick = '#504956', rail = '#85a4ab';
  const cube = new THREE.BoxGeometry();
  const drum = new THREE.CylinderGeometry(.5, .5, 1, 24);
  const shoulder = new THREE.CylinderGeometry(.30, .5, 1, 24);
  const material = new THREE.MeshStandardMaterial({ map: castingTexture(), roughness: .8, metalness: .2 });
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
  for (const x of [-35.35, 35.35]) slab('#343e4f', x, -1.12, 0, 69.3, 2.15, 110);
  for (const x of [-.49, .24]) {
    cylinder(copper, x, -1.22, 0, .26, 44, .26, Math.PI/2);
    for (let z = -18; z < 20; z += 1.65) cylinder(steel, x, -1.22, z, .33, .09, .33, Math.PI/2);
  }
  for (let z = -15; z <= 15; z += 1.8) slab(iron, 0, -.77, z, 1.45, .16, .15);

  const lane = new Set();
  for (let i = 1; i < route.length; i++) {
    let { x, z } = route[i-1];
    const end = route[i];
    lane.add(cellKey(x,z));
    while (x !== end.x || z !== end.z) {
      x += Math.sign(end.x-x);
      z += Math.sign(end.z-z);
      lane.add(cellKey(x,z));
    }
  }
  const paving = ['#495668', '#465263', '#4d596a'];
  for (let x = -12; x <= 12; x++) {
    for (let z = -11; z <= 11; z++) {
      const road = lane.has(cellKey(x,z));
      if (x === 0 && !road) continue;
      const color = road ? '#93a1b7' : paving[Math.abs(x*5 + z*7) % paving.length];
      slab(color, x, -.095, z, .993, .21, .99);
      if (!road) continue;
      for (const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]) {
        if (lane.has(cellKey(x+dx,z+dz))) continue;
        slab('#566679', x + .453*dx, .012, z + .453*dz, dx ? .035 : .92, .004, dz ? .035 : .92);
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
  slab(brick,gx,.40,gz-.22,1.64,.8,1.05);
  slab(soot,gx,.35,gz+.32,1.08,.7,.08);
  slab('#dc773c',gx,.25,gz+.37,.85,.39,.025,0,0,0,hot);
  for (let i=-3;i<=3;i++) slab(iron,gx+i*.135,.27,gz+.40,.055,.5,.08);
  for (const side of [-1,1]) {
    slab('#655a69',gx+.68*side,.36,gz+.29,.31,.76,.35);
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

  // Retorts and their banded exhaust stacks establish the scale of the works.
  function retort(x,z,r,h) {
    cylinder(soot,x,.14,z,r*2.35,.28,r*2.35);
    cylinder(copper,x,h/2+.24,z,r*2,h,r*2);
    for (const y of [.29,h*.52+.24,h+.21]) cylinder(iron,x,y,z,r*2.09,.09,r*2.09);
    part(shoulder,'#547575',x,h+.43,z,r*2,.4,r*2);
    cylinder(soot,x,h+.68,z,r*.95,.18,r*.95);
    cylinder('#739490',x,h+.79,z,r*.82,.06,r*.82);
    cylinder('#252c37',x,h+.825,z,r*.63,.018,r*.63);
    for (const dx of [-.12,.12]) slab(rail,x+dx,h*.5+.26,z+r+.04,.033,h,.035);
    for (let y=.33;y<h+.25;y+=.17) slab(steel,x,y,z+r+.055,.27,.028,.04);
  }
  retort(-3.95,-2.36,.96,1.23);
  retort(-6.07,-2.94,.76,1.64);
  retort(5.58,-3.65,1.04,1.59);
  for (const x of [-6.25,-5.7,-5.15]) {
    cylinder(brick,x,1.6,-4.75,.48,3.2,.48);
    for (const y of [.7,2.1,3.14]) cylinder(iron,x,y,-4.75,.54,.11,.54);
    cylinder(soot,x,3.209,-4.75,.35,.022,.35);
  }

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

  // Utility mains run beyond the camera, with flanged joints and raised saddles.
  for (const z of [3.62,4.03,4.51]) {
    cylinder(z===4.03 ? copper : steel,0,-.04,z,.32,30,.32,0,0,Math.PI/2);
    for (let x=-13;x<=13;x+=2.05) {
      cylinder(iron,x,-.04,z,.41,.09,.41,0,0,Math.PI/2);
      slab(soot,x,-.19,z,.19,.3,.49);
    }
  }
  for (const [x,z] of [[-5.8,4.05],[4.4,4.05],[7,-.75]]) {
    slab(iron,x,.29,z,.96,.16,2.14);
    for (let i=0;i<13;i++) slab(steel,x,.389,z-.93+i*.155,.86,.036,.055);
    for (const side of [-1,1]) {
      slab(rail,x+side*.47,.65,z,.035,.035,2.1);
      for (const dz of [-1,0,1]) slab(steel,x+side*.47,.50,z+dz,.035,.31,.035);
    }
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
  roofStencil('INTAKE',gx,.918,gz+.40,1.45,.27);
  roofStencil('CORE HOUSE',core.x,1.104,core.z-.83,2.3,.32);

  // Road paint lies below beam previews, including at the bend.
  for (const [x,z,heading] of [[-2.7,1,Math.PI/2],[.6,1,Math.PI/2],[2,-.7,0],[2,-1.7,0]]) {
    const arrow = new THREE.Shape();
    arrow.moveTo(-.12,-.09);
    arrow.lineTo(0,.045); arrow.lineTo(.12,-.09);
    arrow.lineTo(.12,-.015); arrow.lineTo(0,.12); arrow.lineTo(-.12,-.015);
    arrow.closePath();
    const paint = new THREE.Mesh(new THREE.ShapeGeometry(arrow), new THREE.MeshBasicMaterial({color:'#455870'}));
    paint.rotation.order = 'YXZ';
    paint.rotation.set(-Math.PI/2,-heading,0);
    paint.position.set(x,.018,z);
    scene.add(paint);
  }
}

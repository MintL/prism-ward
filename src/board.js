import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { polishedCut, turnedCollar } from './smooth-geometry.js';
import { makeCrystalCut } from './crystal-cut.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import yardURL from './assets/furnace-yard.glb?url';
import level from './furnace-level.json';
import * as THREE from 'three';
import { elements, golemArmor, magmaRadius, reactionRadius, steamRadius } from './ward.js';

const { route, sites } = level;
const beamWidth = .5;
const beamHeight = .14;
const emitterHeight = .225;
const emitterReach = .39;
const barWidth = .86;
const stone = (color, options = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.78, ...options });
const flat = (color, options = {}) => new THREE.MeshBasicMaterial({ color, ...options });
const white = new THREE.Color(0xffffff);
const box = new RoundedBoxGeometry(1, 1, 1, 2, .065);
const octahedron = polishedCut(new THREE.OctahedronGeometry(1));
const ring = new THREE.RingGeometry(0.91, 1, 32).rotateX(-Math.PI / 2);
const nickel = stone('#79919c', { metalness: 0.47 });
const darkStone = stone('#2b3443');
const fireCrystal = stone('#ff973c', { emissive: '#e65f15', emissiveIntensity: 0.65, roughness: 0.28 });
const waterCrystal = stone('#67cce6', { emissive: '#187eaa', emissiveIntensity: 0.55, roughness: 0.26 });
const ember = flat('#ffae52');
const drop = flat('#96e4fa');
const selectedRing = flat('#cfffe9');
const rewardCrystalEdge = flat('#80ffcf', { side: THREE.BackSide, toneMapped: false });
const selectedCrystalEdge = flat('#cfffe9', { side: THREE.BackSide });
const hoverRing = flat('#84dcbe');
const idleRing = flat('#93a8b8');
const steamColor = flat('#e0f8fc');
// Overlapping soft lobes give each wisp a lit crown and a cooler, ragged base.
function makeSteamTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 96;
  const ctx = canvas.getContext('2d');
  for (const [x, y, radius, color] of [
    [48, 57, 34, '179,201,207'], [30, 52, 23, '211,225,228'],
    [65, 48, 26, '223,235,236'], [45, 37, 28, '251,253,249'],
  ]) {
    const mist = ctx.createRadialGradient(x, y, 0, x, y, radius);
    mist.addColorStop(0, `rgba(${color},0.95)`);
    mist.addColorStop(.52, `rgba(${color},0.8)`);
    mist.addColorStop(1, `rgba(${color},0)`);
    ctx.fillStyle = mist;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
const coreStone = stone('#685e82', { metalness: 0.2 });
const crystalMaterial = stone('#d8b8ff', { emissive: '#a673e9', emissiveIntensity: 0.6, roughness: 0.27 });
const bodyMaterials = [stone('#a36b4c'), stone('#8c7560')];
const overheatedMaterial = stone('#ffc36a', { emissive: '#ff941f', emissiveIntensity: 0.8 });
const burningMaterials = bodyMaterials.map((material) => {
  const lit = material.clone();
  lit.emissive.set('#fc631b');
  lit.emissiveIntensity = 0.48;
  return lit;
});

function mesh(parent, geometry, material, x, y, z) {
  const object = new THREE.Mesh(geometry, material);
  object.position.set(x, y, z);
  parent.add(object);
  return object;
}

const outlineInk = flat('#141524', { side: THREE.BackSide });

function addOutline(object, scale) {
  const shell = mesh(object, object.geometry, outlineInk, 0, 0, 0);
  shell.scale.setScalar(scale);
}

function block(parent, material, x, y, z, width, height, depth, shadow = false) {
  const object = mesh(parent, box, material, x, y, z);
  object.scale.set(width, height, depth);
  object.castShadow = shadow;
  object.receiveShadow = true;
  return object;
}

const baseGeometry = turnedCollar(.36, .43, .19, .025, 12);
const collarGeometry = turnedCollar(.26, .33, .095, .014, 16);
const socketGeometry = turnedCollar(.27, .29, .075, .012, 16);
const shoulderGeometry = new THREE.DodecahedronGeometry(1, 1);
const armorGeometry = new RoundedBoxGeometry(1.7, 1.6, 1.4, 2, .24);
const torsoGeometry = new RoundedBoxGeometry(0.28, 0.3, 0.22, 2, .032);
const headGeometry = new RoundedBoxGeometry(0.18, 0.16, 0.17, 2, .021);
const footGeometry = new RoundedBoxGeometry(0.09, 0.13, 0.14, 2, .016);
const enemyBand = stone('#493e33');
const eyes = flat('#ffdbcc');
const barTrack = flat('#291f30');
const hitFlash = flat('#ffdab0');
const healthBar = flat('#ff9f9e');
const armorBar = flat('#ffda30', { toneMapped: false });
// A chamfered aperture gives the beam a broad face and distinct lit edges.
const aperture = new THREE.Shape();
aperture.moveTo(-.36, -.5);
for (const [x, y] of [[.36, -.5], [.5, -.34], [.5, .34], [.36, .5], [-.36, .5], [-.5, .34], [-.5, -.34]]) {
  aperture.lineTo(x, y);
}
aperture.closePath();
const beamGeometry = new THREE.ExtrudeGeometry(aperture, { depth: 1, bevelEnabled: false });
beamGeometry.translate(0, 0, -.5);
const apertureRim = new THREE.TorusGeometry(1, .10, 6, 8).rotateZ(Math.PI / 8);

function beamMaterial(color) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: {
      tint: { value: new THREE.Color(color) }, beamLength: { value: 1 },
      phase: { value: 0 }, firing: { value: 0 }, combined: { value: false },
    },
    vertexShader: `
      varying vec3 localPos;
      varying vec3 face;
      void main() {
        localPos = position;
        face = normal;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(localPos, 1.);
      }`,
    fragmentShader: `
      uniform vec3 tint;
      uniform float beamLength, phase, firing;
      uniform bool combined;
      varying vec3 localPos;
      varying vec3 face;
      void main() {
        float distanceFromMouth = (.5 - localPos.z) * beamLength;
        float wave = sin(6.2831853 * (distanceFromMouth / 2.8 - phase));
        float intensity = 1.15 + .55 * wave;
        float facet = .65 + .35 * max(face.y, 0.);
        float edge = smoothstep(.32, .50, abs(localPos.x));
        vec3 light = tint * facet * intensity * (1. + .55 * edge);
        light += (tint + vec3(.55)) * exp(-6. * distanceFromMouth);
        float crest = smoothstep(.05, .95, wave);
        float core = 1. - smoothstep(.05, .43, abs(localPos.x));
        light += firing * (tint * (2.2 + 3. * crest) + vec3(core * (.65 + 2.4 * crest)));
        float fadeLength = min(1., beamLength * .35);
        float fade = combined ? 1. : smoothstep(0., fadeLength, beamLength - distanceFromMouth);
        gl_FragColor = vec4(light, fade * (.64 + .10 * edge + .22 * firing));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

const towerVisuals = {
  ice: { crystal: stone('#a7d6ff', { emissive: '#758cc9' }), nozzle: flat('#dfedff'), beam: beamMaterial('#c4cbff') },
  earth: { crystal: stone('#cfac79', { emissive: '#75572a' }), nozzle: flat('#eac181'), beam: beamMaterial('#b9a366') },
  fire: { crystal: fireCrystal, nozzle: ember, beam: beamMaterial('#ff7728') },
  water: { crystal: waterCrystal, nozzle: drop, beam: beamMaterial('#35c6f3') },
};

const facetLine = new THREE.LineBasicMaterial({ color: '#fff3e4', transparent: true, opacity: .7 });
function makeCrystal(parent, material, x, y, z, width, height) {
  const crystal = mesh(parent, octahedron, material.clone(), x, y, z);
  crystal.scale.set(width, height, width);
  addOutline(crystal, 1.09);
  crystal.userData.restScale = crystal.scale.clone();
  crystal.castShadow = true;
  return crystal;
}

function makeCore(scene) {
  const { x, z } = route.at(-1);
  addOutline(mesh(scene, baseGeometry, darkStone, x, 0.11, z), 1.055);
  mesh(scene, collarGeometry, coreStone, x, 0.245, z);
  mesh(scene, ring, flat('#b993dd'), x, 0.025, z).scale.setScalar(0.47);
  for (const tilt of [-.62,.62]) {
    const orbit = mesh(scene,new THREE.TorusGeometry(.36,.018,5,32),nickel,x,.57,z);
    orbit.rotation.set(.41,tilt,.25);
    orbit.rotation.x += tilt;
  }
  const light = new THREE.PointLight('#b38bff', 5, 3.2);
  light.position.set(x, .85, z);
  scene.add(light);
  return makeCrystal(scene, crystalMaterial, x, .71, z, .32, .55);
}

function makeSite(scene, site, cuts) {
  const root = new THREE.Group();
  root.position.set(site.x, 0.023, site.z);
  scene.add(root);
  const outline = mesh(root, ring, idleRing, 0, 0.009, 0);
  outline.scale.setScalar(0.495);
  const tower = new THREE.Group();
  root.add(tower);
  const plinth = mesh(tower, baseGeometry, darkStone, 0, .103, 0);
  plinth.scale.set(1.10, 1, 1.10);
  plinth.castShadow = true;
  addOutline(plinth, 1.055);
  for (let i = 0; i < 8; i++) {
    const angle = i * Math.PI / 4;
    const inlay = block(tower, nickel, Math.sin(angle) * .338, .199, Math.cos(angle) * .338, .026, .009, .042);
    inlay.rotation.y = angle;
  }
  mesh(tower, collarGeometry, nickel, 0, 0.225, 0).castShadow = true;
  const rotor = new THREE.Group();
  tower.add(rotor);
  mesh(tower, socketGeometry, darkStone, 0, 0.28, 0);
  const crystal = mesh(tower, cuts.fire.body, fireCrystal.clone(), 0, .30, 0);
  crystal.castShadow = true;
  crystal.userData.restScale = crystal.scale.clone();
  const highlight = mesh(crystal, crystal.geometry, selectedCrystalEdge, 0, -.055, 0);
  highlight.scale.setScalar(1.2);
  highlight.visible = false;
  const seams = new THREE.Line(cuts.fire.seams, facetLine);
  crystal.add(seams);
  // The metal flange and luminous lip frame the same opening as the beam.
  const flange = mesh(rotor, apertureRim, nickel, 0, emitterHeight, -emitterReach + .035);
  flange.scale.set(.27, .23, .42);
  const nozzle = mesh(rotor, apertureRim, ember, 0, emitterHeight, -emitterReach);
  nozzle.scale.set(.25, .21, .19);
  for (const side of [-1, 1]) {
    block(rotor, nickel, side * .215, .115, -.22, .07, .16, .33, true);
  }
  crystal.visible = rotor.visible = false;

  const beam = mesh(rotor, beamGeometry, towerVisuals.fire.beam.clone(), 0, emitterHeight, 0);
  const impact = mesh(rotor, octahedron, flat('#ffffff'), 0, emitterHeight, 0);
  impact.scale.setScalar(.095);
  const emitterLight = new THREE.PointLight(0xffffff, 0, 2.4);
  emitterLight.position.set(0, .55, -.44);
  rotor.add(emitterLight);
  beam.visible = false;
  return { root, outline, plinth, rotor, crystal, highlight, seams, nozzle, impact, beam, emitterLight };
}

const reactionColors = {
  steam: steamColor, freeze: flat('#65e7ff'), fracture: flat('#dfaaff'),
  shock: flat('#ffdb61'), mud: flat('#bc8447'),
};
const rangeDisk = new THREE.CircleGeometry(1, 64).rotateX(-Math.PI / 2);
const rangeEdge = new THREE.RingGeometry(.96, 1, 64).rotateX(-Math.PI / 2);
const rangeInk = new THREE.RingGeometry(.92, 1, 64).rotateX(-Math.PI / 2);
const darkRim = flat('#292133', { transparent: true, opacity: .8, depthWrite: false });

// Keep a low bank of vapor at the edge while taller wisps rise from the center.
function makeSimmer(texture) {
  const count = 120;
  const geometry = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1));
  const seeds = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    const radius = steamRadius * .96 * Math.sqrt((i + .5) / count);
    const angle = i * 2.4;
    seeds.set([radius * Math.cos(angle), radius * Math.sin(angle), (i * .413) % 1, (i * .723) % 1], i * 4);
  }
  geometry.setAttribute('source', new THREE.InstancedBufferAttribute(seeds, 4));
  geometry.instanceCount = count;
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { mist: { value: texture }, time: { value: 0 }, radius: { value: steamRadius } },
    vertexShader: `
      attribute vec4 source;
      uniform float time, radius;
      varying vec2 texCoord;
      varying float opacity;
      void main() {
        float age = fract(time * (.65 + source.w * .85) + source.z);
        float edge = smoothstep(.60, .93, length(source.xy) / radius);
        float height = mix(.13 + age * (.24 + .38 * source.w), .09 + age * .12, edge);
        vec3 center = vec3(source.x, height, source.y);
        center.xz += .09 * age * vec2(sin(time * 3. + source.x * 7.), cos(time * 4. + source.y * 7.));
        vec4 view = modelViewMatrix * vec4(center, 1.);
        float size = (.27 + .48 * age) * (.8 + .5 * source.w);
        view.xy += position.xy * size;
        gl_Position = projectionMatrix * view;
        texCoord = uv;
        opacity = mix(.40, .72, edge) * smoothstep(0., .16, age) * (1. - smoothstep(.38, 1., age));
      }`,
    fragmentShader: `
      uniform sampler2D mist;
      varying vec2 texCoord;
      varying float opacity;
      void main() {
        vec4 puff = texture2D(mist, texCoord);
        gl_FragColor = vec4(puff.rgb, puff.a * opacity);
        #include <colorspace_fragment>
      }`,
  });
  const simmer = new THREE.Mesh(geometry, material);
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), steamRadius + .6);
  return simmer;
}

// The same pool marks a live crossing and the molten patch left after it breaks.
function makeMagma(marker) {
  const time = { value: 0 };
  marker.userData.magmaTime = time;
  const surface = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { time },
    vertexShader: `
      varying vec2 point;
      void main() {
        point = position.xz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      uniform float time;
      varying vec2 point;
      void main() {
        // Warped cells form drifting crust with hot seams between the plates.
        vec2 p = point * 3.4 + .25 * sin(point.yx * 7. + time * .28);
        vec2 cell = floor(p);
        vec2 nearest = vec2(5.);
        for (int x = -1; x <= 1; x++) {
          for (int y = -1; y <= 1; y++) {
            vec2 id = cell + vec2(float(x), float(y));
            vec2 phase = vec2(dot(id, vec2(13.7, 45.3)), dot(id, vec2(71.1, 23.7)));
            float d = length(id + .5 + .37 * sin(phase + time * .32) - p);
            nearest = vec2(min(nearest.x, d), min(nearest.y, max(nearest.x, d)));
          }
        }
        float seam = 1. - smoothstep(.01, .22, nearest.y - nearest.x);
        float heat = .5 + .25 * sin(p.x * 2. + time * .36) + .25 * cos(p.y * 1.7 - time * .36);
        vec3 lava = mix(vec3(.115,.012,.008), vec3(.60,.065,.008), heat);
        lava = mix(lava, vec3(.91,.13 + .19 * heat,.012), seam);
        // Let the hot seams cool into a translucent scorch before the road shows through.
        float radius = length(point);
        float edge = radius + .05 * sin(4. * p.x) * cos(3. * p.y);
        float cooling = smoothstep(.54, .93, edge);
        lava = mix(lava, vec3(.19, .053, .022), cooling * .82);
        float fade = 1. - smoothstep(.56, 1., mix(edge, radius, smoothstep(.8, 1., radius)));
        gl_FragColor = vec4(lava, .84 * fade);
        #include <colorspace_fragment>
      }`,
  });
  mesh(marker, rangeDisk, surface, 0, .055, 0).scale.setScalar(magmaRadius);

  // Stagger the stones so each rolls slowly through the molten surface.
  const count = 36;
  const geometry = new THREE.InstancedBufferGeometry().copy(new THREE.DodecahedronGeometry(1));
  const seeds = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    const radius = magmaRadius * .87 * Math.sqrt((i + .5) / count);
    seeds.set([radius * Math.cos(i * 2.4), radius * Math.sin(i * 2.4), i * .537 % 1, i * .713 % 1], i * 4);
  }
  geometry.setAttribute('source', new THREE.InstancedBufferAttribute(seeds, 4));
  geometry.instanceCount = count;
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), magmaRadius + .5);
  const stones = new THREE.ShaderMaterial({
    uniforms: { time, radius: { value: magmaRadius } },
    vertexShader: `
      attribute vec4 source;
      uniform float time, radius;
      varying float height;
      varying float light;
      mat2 turn(float a) {
        return mat2(cos(a), sin(a), -sin(a), cos(a));
      }
      void main() {
        float phase = time * (1.05 + .58 * source.w) + source.z * 6.283;
        float lift = .5 + .5 * sin(phase);
        float shore = smoothstep(.54, .91, length(source.xy) / radius);
        float size = (.125 + .107 * source.w) * (1. - .64 * shore);
        vec3 rock = position * vec3(1., .66, .8);
        vec3 face = normal / vec3(1., .66, .8);
        mat2 roll = turn(.45 * cos(phase));
        mat2 yaw = turn(6.283 * source.w + .21 * sin(phase));
        rock.xy = roll * rock.xy;
        face.xy = roll * face.xy;
        rock.xz = yaw * rock.xz;
        face.xz = yaw * face.xz;
        vec3 center = vec3(source.x, .055 + size * (mix(-.72, .24, lift) - .42 * shore), source.y);
        center.xz += .032 * vec2(cos(phase), sin(phase));
        vec3 pos = center + rock * size;
        height = (pos.y - .055) / size;
        light = .5 + .5 * dot(normalize(face), normalize(vec3(-.4,.85,.35)));
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.);
      }`,
    fragmentShader: `
      varying float height;
      varying float light;
      void main() {
        if (height < 0.) discard;
        vec3 crust = mix(vec3(.026,.012,.014), vec3(.16,.058,.032), light * light);
        vec3 molten = vec3(.94,.13,.009) * (.6 + .4 * light);
        gl_FragColor = vec4(mix(molten, crust, smoothstep(.01,.58,height)), 1.);
        #include <colorspace_fragment>
      }`,
  });
  marker.add(new THREE.Mesh(geometry, stones));
}

function makeCrossingMarker(scene, reaction, steamTexture) {
  const marker = new THREE.Group();
  scene.add(marker);
  const color = reactionColors[reaction];
  if (reaction === 'steam') {
    marker.userData.simmer = makeSimmer(steamTexture);
    marker.add(marker.userData.simmer);
    return marker;
  }
  if (reaction === 'magma') {
    makeMagma(marker);
    return marker;
  }
  const radius = reactionRadius;
  const wash = flat(color.color, { transparent: true, opacity: .18, depthWrite: false });
  mesh(marker, rangeDisk, wash, 0, .055, 0).scale.setScalar(radius);
  mesh(marker, rangeInk, darkRim, 0, .064, 0).scale.setScalar(radius);
  mesh(marker, rangeEdge, color, 0, .072, 0).scale.setScalar(radius);
  marker.userData.wash = wash;

  // Low relief at the meeting point keeps walking bodies and their bars visible.
  if (reaction === 'shock' || reaction === 'fracture') {
    mesh(marker, rangeDisk, darkStone, 0, .085, 0).scale.setScalar(.46);
  }
  if (reaction === 'freeze') {
    for (let i = 0; i < 6; i++) {
      const angle = i * Math.PI / 3;
      const shard = mesh(marker, octahedron, color, .37 * Math.sin(angle), .15, .37 * Math.cos(angle));
      shard.scale.set(.075, .19, .075);
    }
  } else if (reaction === 'mud') {
    for (const x of [-.18, .18]) block(marker, rutStone, x, .09, 0, .13, .06, .76);
  } else if (reaction === 'shock') {
    for (let i = 0; i < 4; i++) {
      const spoke = block(marker, color, 0, .155, 0, .082, .06, .86);
      spoke.rotation.y = i * Math.PI / 4;
    }
  } else {
    for (const side of [-1, 1]) {
      const plate = block(marker, armorStone, side * .19, .11, 0, .26, .10, .63);
      plate.rotation.y = side * .27;
      const crack = block(marker, color, side * .04, .18, side * .16, .075, .045, .43);
      crack.rotation.y = side * .48;
    }
  }
  return marker;
}

const armorStone = stone('#84948f');
const frozenStone = stone('#afdfff', { emissive: '#5381a4', emissiveIntensity: .65 });
const exposedStone = stone('#585860');
const rutStone = stone('#73583f');
function setBarFill(fill, fraction) {
  fill.scale.x = barWidth * fraction;
  fill.position.x = -(1 - fraction) * barWidth / 2;
}

function enemyScale(enemy) {
  return enemy.kind === 'runner' ? .68 : enemy.heavy ? 1.21 : 1;
}

function makeEnemy(scene, golem) {
  const root = new THREE.Group();
  root.scale.setScalar(1.16);
  const model = new THREE.Group();
  root.add(model);
  scene.add(root);
  const body = mesh(model, torsoGeometry, bodyMaterials[0], 0, 0.32, 0);
  body.castShadow = true;
  const head = mesh(model, headGeometry, bodyMaterials[0], 0, 0.56, 0.012);
  head.castShadow = true;
  addOutline(head, 1.15);
  addOutline(body, 1.12);
  block(model, eyes, 0, 0.564, 0.099, 0.112, 0.023, 0.014);
  block(model, enemyBand, 0, 0.4, 0, 0.325, 0.079, 0.239);
  for (const side of [-1, 1]) {
    const shoulder = mesh(model, shoulderGeometry, bodyMaterials[1], side*.16,.39,0);
    shoulder.scale.set(.115,.12,.12);
    block(model,enemyBand,side*.19,.24,.02,.11,.14,.12,true);
  }
  const chest = mesh(model,octahedron,ember,0,.34,.12);
  chest.scale.set(.043,.061,.022);
  const feet = [-0.08, 0.08].map((x) => mesh(model, footGeometry, enemyBand, x, 0.09, 0));
  const plates = [];
  if (golem) {
    body.scale.set(1.38, 1.12, 1.3);
    head.scale.set(1.15, .95, 1.15);
    for (const [x, y, z, width, height, depth] of [
      [0, .39, .13, .22, .16, .08], [-.21, .46, 0, .13, .16, .16], [.21, .46, 0, .13, .16, .16],
    ]) {
      const plate = mesh(model, armorGeometry, armorStone, x, y, z);
      plate.scale.set(width, height, depth);
      addOutline(plate, 1.07);
      plates.push(plate);
    }
  }
  const bar = new THREE.Group();
  bar.scale.setScalar(.60);
  root.add(bar);
  block(bar, barTrack, 0, 0, 0, barWidth + .08, .155, 0.012);
  const fill = block(bar, healthBar, 0, 0, 0.009, barWidth, .095, 0.012);
  let armorTrack, armorFill;
  if (golem) {
    armorTrack = block(bar, barTrack, 0, .155, 0, barWidth + .08, .155, .012);
    armorFill = block(bar, armorBar, 0, .155, .009, barWidth, .095, .012);
  }
  const soaked = mesh(root, octahedron, drop, 0.19, 0.2, 0.09);
  soaked.scale.set(0.055, 0.11, 0.055);
  soaked.visible = false;
  return { root, model, body, head, feet, bar, fill, armorTrack, armorFill, soaked, plates };
}

export async function createBoard(container, onViewChange) {
  const touch = window.matchMedia('(pointer: coarse)').matches;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  container.append(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#30383d');
  scene.fog = new THREE.Fog('#555359', 24, 50);
  const target = new THREE.Vector3(0, .35, -.65);
  const camera = new THREE.PerspectiveCamera(36, 1, .5, 160);
  const sightline = new THREE.Vector3(1.7, 10, 16).normalize();
  camera.position.copy(target).addScaledVector(sightline, 22);
  camera.lookAt(target);
  const home = camera.position.clone();
  const cameraRight = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
  const cameraUp = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
  // Move across the ground at a fixed altitude. Compensate for camera tilt
  // so a vertical drag moves the board by the same number of screen pixels.
  const panForward = new THREE.Vector3(cameraRight.z, 0, -cameraRight.x);
  panForward.divideScalar(panForward.dot(cameraUp));
  let halfHeight;
  const maxZoom = 3;
  const openingTarget = new THREE.Vector3(-.25, .35, -3.4);
  const openingOffset = new THREE.Vector3();
  let atOpening = true;
  let panX = 0;
  let panY = 0;
  const ambient = new THREE.HemisphereLight();
  const keyLight = new THREE.DirectionalLight();
  keyLight.position.set(-7, 8, 3);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.setScalar(touch ? 512 : 1024);
  Object.assign(keyLight.shadow.camera, { left: -9, right: 9, top: 8, bottom: -8, near: 0.25, far: 26 });
  keyLight.shadow.normalBias = 0.036;
  scene.add(ambient, keyLight);

  function setNightLighting(night) {
    scene.fog.color.set(night ? '#232a38' : '#59565a');
    scene.background.copy(scene.fog.color);
    ambient.color.set(night ? '#bbcfff' : '#eff7ff');
    ambient.groundColor.set(night ? '#413744' : '#cbb89c');
    ambient.intensity = night ? .72 : 1.85;
    keyLight.color.set(night ? '#c1d0ff' : '#fff1d2');
    keyLight.intensity = night ? 1.25 : 3.2;
    renderer.toneMappingExposure = night ? 1.0 : 1.15;
  }
  setNightLighting(false);
  const yard = (await new GLTFLoader().loadAsync(yardURL)).scene;
  const yardMaterials = new Set();
  yard.traverse(object => {
    if (!object.isMesh) return;
    object.castShadow = object.receiveShadow = true;
    yardMaterials.add(object.material);
  });
  // Below the furnace deck, suspended ash collects in the service galleries.
  for (const material of yardMaterials) {
    material.onBeforeCompile = shader => {
      shader.vertexShader = shader.vertexShader.replace('#include <fog_vertex>', `
        #include <fog_vertex>
        #ifdef USE_FOG
          float depthBelowDeck = max(0.0, -(modelMatrix * vec4(transformed, 1.0)).y - 2.0);
          vFogDepth += 2.6 * depthBelowDeck;
        #endif
      `);
    };
  }
  scene.add(yard);
  for (const z of [-1.6, 2.55]) {
    const hearth = new THREE.PointLight('#ff7833', 26, 9);
    hearth.position.set(.7, -2.4, z);
    scene.add(hearth);
  }
  const core = makeCore(scene);
  const cuts = Object.fromEntries(Object.entries(elements).map(([id, name]) => [id, makeCrystalCut(name, camera)]));
  const siteViews = sites.map((site) => makeSite(scene, site, cuts));
  const activeMarkers = {};
  const groundEffects = new Map();
  const enemies = new Map();
  const breakups = [];
  const particles = [];
  const steamEffects = [];
  const steamTexture = makeSteamTexture();
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const hit = new THREE.Vector3();
  const projected = new THREE.Vector3();
  const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.028);
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function applyView() {
    camera.position.copy(home).addScaledVector(cameraRight, panX).addScaledVector(panForward, panY);

    camera.updateMatrixWorld();
    camera.updateProjectionMatrix();
    onViewChange();
  }

  function showIntake() {
    atOpening = true;
    panX = openingOffset.dot(cameraRight);
    panY = openingOffset.dot(cameraUp);
    applyView();
  }

  function resize() {
    const { width, height } = container.getBoundingClientRect();
    if (!width || !height) return;
    camera.aspect = width / height;
    const tangent = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const panel = document.querySelector('#shelf');
    const shelf = panel.getBoundingClientRect();
    const side = getComputedStyle(panel).getPropertyValue('--dock').trim() === 'left';
    const leftInset = side ? shelf.right + 6 : 0;
    const bottomInset = side ? 0 : Math.min(height - 1, height - shelf.top + 6);
    camera.setViewOffset(width, height, -leftInset / 2, bottomInset / 2, width, height);
    const horizontalFit = (width - leftInset) / width;
    const verticalFit = (height - bottomInset) / height;
    let distance = 0;
    for (const x of [-7.8, 8.3]) for (const z of [-5.6, 6.7]) for (const y of [-.35, 1.2]) {
      const corner = new THREE.Vector3(x, y, z).sub(target);
      distance = Math.max(distance, corner.dot(sightline) + Math.max(
        Math.abs(corner.dot(cameraRight)) / (tangent * camera.aspect * horizontalFit),
        Math.abs(corner.dot(cameraUp)) / (tangent * verticalFit)));
    }
    distance *= 0.99;
    home.copy(target).addScaledVector(sightline, distance);
    // Anchor the clear zone to the road when portrait framing pulls the camera back.
    scene.fog.near = distance + 2.0;
    scene.fog.far = distance + 29.0;
    halfHeight = tangent * distance;
    // On phones, frame the first encounter; the rest of the gallery is a pan away.
    const phone = Math.min(width, height) <= 540 && Math.max(width, height) <= 1000;
    openingTarget.set(phone ? -3.6 : -.25, .35, phone ? -3.8 : -3.4);
    openingOffset.copy(openingTarget).sub(target);
    const openingX = phone ? [-7.3, .1] : [-7.3, 6.4];
    const openingZ = phone ? [-5.3, -1.6] : [-5.3, .65];
    let openingZoom = maxZoom;
    for (const x of openingX) for (const z of openingZ) for (const y of [0, 1.35]) {
      const corner = new THREE.Vector3(x, y, z).sub(openingTarget);
      const depth = distance - corner.dot(sightline);
      openingZoom = Math.min(openingZoom,
        depth * tangent * camera.aspect * horizontalFit / Math.abs(corner.dot(cameraRight)),
        depth * tangent * verticalFit / Math.abs(corner.dot(cameraUp)));
    }
    camera.zoom = openingZoom * .97;
    renderer.setDrawingBufferSize(width, height, window.devicePixelRatio);
    if (atOpening) showIntake();
    else applyView();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(container);
  observer.observe(document.querySelector('#shelf'));
  resize();

  function pointerRay(clientX, clientY) {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.set((clientX - rect.left) / rect.width * 2 - 1, 1 - (clientY - rect.top) / rect.height * 2);
    raycaster.setFromCamera(pointer, camera);
  }

  function siteAt(clientX, clientY) {
    pointerRay(clientX, clientY);
    const tower = siteViews.findIndex(({ plinth, crystal }) => {
      const targets = crystal.visible ? [plinth, crystal] : [plinth];
      return raycaster.intersectObjects(targets, false).length > 0;
    });
    if (tower >= 0) return tower;
    if (!raycaster.ray.intersectPlane(ground, hit)) return -1;
    return sites.findIndex((site) => Math.abs(hit.x - site.x) < 0.52 && Math.abs(hit.z - site.z) < 0.52);
  }

  function boardPosition(x, z, height = .028) {
    projected.set(x, height, z).project(camera);
    return {
      x: (projected.x + 1) * container.clientWidth / 2,
      y: (1 - projected.y) * container.clientHeight / 2,
      visible: Math.abs(projected.x) <= 1 && Math.abs(projected.y) <= 1,
    };
  }

  function panBy(dx, dy) {
    atOpening = false;
    const worldPerPixel = 2 * halfHeight / (container.clientHeight * camera.zoom);
    panX -= dx * worldPerPixel;
    panY += dy * worldPerPixel;
    applyView();
  }

  function animateCrystal(crystal, time, intensity) {
    const pulse = reducedMotion ? 0 : Math.sin(time * 2.4);
    crystal.rotation.y = reducedMotion ? .4 : time * .75;
    crystal.scale.copy(crystal.userData.restScale).multiplyScalar(1 + .085 * pulse);
    crystal.material.emissiveIntensity = intensity * (1 + .43 * pulse);
    return pulse;
  }

  function syncTowers(ward, ui, time) {
    siteViews.forEach((view, index) => {
      const tower = ward.towers.get(index);
      view.crystal.visible = view.rotor.visible = Boolean(tower);
      view.outline.material = index === ui.selected || (ui.placing && !tower) ? selectedRing : index === ui.hovered ? hoverRing : idleRing;
      view.highlight.visible = Boolean(tower) && (ui.rewardTargets
        ? ui.rewardTargets.includes(tower.crystal)
        : index === ui.selected);
      if (view.highlight.visible) {
        view.highlight.material = ui.rewardTargets ? rewardCrystalEdge : selectedCrystalEdge;
        view.highlight.scale.setScalar(ui.rewardTargets ? 1.32 : 1.2);
        view.highlight.position.y = ui.rewardTargets ? -.09 : -.055;
      }
      view.outline.scale.setScalar(index === ui.selected && tower ? .56 : .495);
      const reach = ward.firingReach(index);
      view.beam.visible = Boolean(tower);
      view.impact.visible = reach > 0;
      view.emitterLight.visible = Boolean(tower);
      if (!tower) return;

      const visual = towerVisuals[tower.element];
      if (view.element !== tower.element) {
        const cut = cuts[tower.element];
        view.crystal.geometry = view.highlight.geometry = cut.body;
        view.seams.geometry = cut.seams;
        view.crystal.material.copy(visual.crystal);
        view.crystal.material.color.set(cut.color);
        view.nozzle.material = visual.nozzle;
        view.beam.material.uniforms.tint.value.copy(visual.beam.uniforms.tint.value);
        view.impact.material.color.copy(visual.beam.uniforms.tint.value).lerp(white, .65);
        view.emitterLight.color.copy(visual.beam.uniforms.tint.value);
        view.element = tower.element;
      }

      const pulse = animateCrystal(view.crystal, time + index * .57, visual.crystal.emissiveIntensity);
      view.beam.material.uniforms.phase.value = reducedMotion ? 0 : time * (reach ? 1.8 : .48) + index * .2;
      view.beam.material.uniforms.firing.value = reach ? 1 : 0;
      view.emitterLight.intensity = (reach ? 3.8 : 2.1) + .6 * pulse;
      const angle = -tower.facing * Math.PI / 2;
      view.rotor.rotation.y = angle;
      view.impact.position.z = -reach;
      const length = Math.max(.001, tower.ray.length - emitterReach);
      view.beam.material.uniforms.combined.value = tower.ray.combined;
      view.beam.material.uniforms.beamLength.value = length;
      view.beam.position.z = -emitterReach - length / 2;
      view.beam.scale.set(beamWidth, beamHeight, length);
    });

    const markers = [...ward.crossings.values()];
    for (const key of ward.magma.keys()) {
      if (ward.hasGroundCrossing(key, 'magma')) continue;
      const [x, z] = key.split(',').map(Number);
      markers.push({ reaction: 'magma', x, z });
    }
    syncCrossingMarkers(markers, ui.crossing, time);
  }

  function syncCrossingMarkers(tiles, selected, time) {
    const counts = new Map();
    for (const tile of tiles) {
      const index = counts.get(tile.reaction) ?? 0;
      const pool = activeMarkers[tile.reaction] ??= [];
      const marker = pool[index] ??= makeCrossingMarker(scene, tile.reaction, steamTexture);
      const simmer = marker.userData.simmer;
      if (simmer) simmer.material.uniforms.time.value = reducedMotion ? 0 : time + index * .37;
      if (marker.userData.magmaTime) marker.userData.magmaTime.value = reducedMotion ? 0 : time + index * .37;
      marker.visible = true;
      marker.position.set(tile.x, .002 * index, tile.z);
      if (marker.userData.wash) marker.userData.wash.opacity = tile.key === selected ? .4 : .18;
      counts.set(tile.reaction, index + 1);
    }
    for (const [reaction, pool] of Object.entries(activeMarkers)) {
      for (let i = counts.get(reaction) ?? 0; i < pool.length; i++) pool[i].visible = false;
    }
  }

  function syncGround(ward) {
    for (const [key, view] of groundEffects) {
      if (!ward.mud.has(key)) {
        view.removeFromParent();
        groundEffects.delete(key);
      }
    }
    for (const [key, strength] of ward.mud) {
      let view = groundEffects.get(key);
      if (!view) {
        const [x, z] = key.split(',').map(Number);
        view = new THREE.Group();
        scene.add(view);
        view.position.set(x, .18, z);
        for (let i = 0; i < 4; i++) block(view, rutStone, -.29 + i * .19, 0, 0, .085, .042, .78);
        groundEffects.set(key, view);
      }
      view.children.forEach((rut, i) => { rut.visible = i < strength; });
    }
  }

  function breakApart(enemy, time) {
    const view = enemies.get(enemy) ?? makeEnemy(scene, enemy.kind === 'golem');
    enemies.delete(enemy);
    view.root.position.set(enemy.x, .02, enemy.z);
    view.model.rotation.set(0, enemy.facing, 0);
    view.model.scale.setScalar(enemyScale(enemy));
    view.bar.visible = view.soaked.visible = false;
    view.plates.forEach((plate, i) => { plate.visible = enemy.armor > i; });
    view.body.material = view.head.material = hitFlash;
    const parts = view.model.children.map((mesh, i) => {
      const angle = i * 2.4;
      return {
        mesh, origin: mesh.position.clone(), scale: mesh.scale.clone(),
        dx: mesh.position.x * 1.7 + Math.cos(angle) * .22,
        dz: Math.sin(angle) * .36, lift: .12 + .06 * (i % 3),
      };
    });
    breakups.push({ view, parts, start: time, material: enemy.kind === 'golem' ? exposedStone : bodyMaterials[Number(enemy.heavy)] });
  }

  function syncBreakups(time, reset) {
    for (let i = breakups.length - 1; i >= 0; i--) {
      const { view, parts, start, material } = breakups[i];
      const age = time - start;
      const t = Math.max(0, (age - .065) / .36);
      if (reset || t >= 1) {
        view.root.removeFromParent();
        breakups.splice(i, 1);
        continue;
      }
      if (age > .09) view.body.material = view.head.material = material;
      for (const { mesh, origin, scale, dx, dz, lift } of parts) {
        const y = origin.y * (1 - t * t) + 4 * lift * t * (1 - t);
        mesh.position.set(origin.x + dx * t, y, origin.z + dz * t);
        mesh.rotation.set(dz * t * 6, 0, -dx * t * 7);
        mesh.scale.copy(scale).multiplyScalar(1 - t ** 3);
      }
    }
  }

  function syncEnemies(ward, time, events) {
    const steamHits = new Set();
    for (const event of events) {
      if (event.type === 'steam') for (const target of event.targets) steamHits.add(target);
      if (event.type === 'banished' && !reducedMotion) breakApart(event.enemy, time);
    }
    syncBreakups(time, ward.phase === 'ready');
    const active = new Set();
    for (const enemy of ward.enemies) {
      active.add(enemy);
      if (!enemies.has(enemy)) enemies.set(enemy, makeEnemy(scene, enemy.kind === 'golem'));
      const view = enemies.get(enemy);
      const type = Number(enemy.heavy);
      const elapsed = reducedMotion ? 0 : enemy.distance * (enemy.kind === 'runner' ? 24 : 18);
      view.root.position.set(enemy.x, 0.02, enemy.z);
      view.plates.forEach((plate, i) => { plate.visible = enemy.armor > i; });
      view.model.rotation.y = enemy.facing;
      view.model.scale.setScalar(enemyScale(enemy));
      view.head.position.y = 0.56 + Math.sin(elapsed) * 0.02;
      view.body.material = view.head.material = enemy.burning ? burningMaterials[type] : bodyMaterials[type];
      if (enemy.kind === 'golem' && !enemy.burning) view.body.material = view.head.material = exposedStone;
      if (enemy.chilled || enemy.frozenFor > 0) view.head.material = frozenStone;
      if (enemy.frozenFor > 0) view.body.material = frozenStone;
      if (enemy.overheated) view.body.material = view.head.material = overheatedMaterial;
      const burst = steamHits.has(enemy);
      if (burst || (enemy.health < (view.previousHealth ?? enemy.maxHealth) && time >= (view.nextFlash ?? 0))) {
        view.hitTime = time;
        view.recoil = burst ? .24 : .08;
        view.flashUntil = time + .12;
        view.nextFlash = time + .65;
      }
      view.previousHealth = enemy.health;
      if (!reducedMotion && time < view.flashUntil) {
        view.body.material = view.head.material = hitFlash;
      }
      if (!reducedMotion && view.hitTime !== undefined) {
        const t = Math.min(1, (time - view.hitTime) / .22);
        view.model.rotation.order = 'YXZ';
        view.model.rotation.x = -view.recoil * Math.sin(Math.PI * Math.sqrt(t));
      }
      view.soaked.visible = enemy.wetFor > 0;
      view.feet[0].position.z = Math.sin(elapsed) * 0.07;
      view.feet[1].position.z = -view.feet[0].position.z;
      view.bar.position.y = enemy.kind === 'runner' ? .54 : enemy.heavy ? .90 : .76;
      view.bar.quaternion.copy(camera.quaternion);
      view.bar.visible = enemy.armor > 0 || enemy.health < enemy.maxHealth;
      setBarFill(view.fill, Math.max(0, enemy.health / enemy.maxHealth));
      if (view.armorFill) {
        view.armorTrack.visible = view.armorFill.visible = enemy.armor > 0;
        setBarFill(view.armorFill, (enemy.armor ?? 0) / golemArmor);
      }
    }
    for (const [enemy, view] of enemies) {
      if (active.has(enemy)) continue;
      view.root.removeFromParent();
      enemies.delete(enemy);
    }
  }

  function showEvents(events, dt) {
    for (const event of events) {
      if (event.type === 'steam') {
        const cloud = new THREE.Group();
        cloud.position.set(event.x, .28, event.z);
        scene.add(cloud);
        const count = reducedMotion ? 1 : 7;
        for (let i = 0; i < count; i++) {
          const material = new THREE.SpriteMaterial({ map: steamTexture, depthWrite: false });
          material.rotation = (Math.random() - .5) * 1.4;
          cloud.add(new THREE.Sprite(material));
        }
        steamEffects.push({ cloud, age: 0, heading: Math.random() * Math.PI * 2 });
      } else if (reactionColors[event.type] && !reducedMotion) {
        for (let index = 0; index < 6; index += 1) {
          const angle = index * Math.PI / 3;
          const spark = mesh(scene, octahedron, reactionColors[event.type], event.x, 0.3, event.z);
          spark.scale.setScalar(0.046);
          particles.push({ spark, age: 0, dx: Math.cos(angle) * 1.45, dz: Math.sin(angle) * 1.45 });
        }
      }
    }
    for (let index = steamEffects.length - 1; index >= 0; index -= 1) {
      const effect = steamEffects[index];
      effect.age += dt;
      const progress = effect.age / (reducedMotion ? .6 : 1.05);
      if (progress >= 1) {
        effect.cloud.removeFromParent();
        effect.cloud.children.forEach(puff => puff.material.dispose());
        steamEffects.splice(index, 1);
        continue;
      }
      effect.cloud.children.forEach((puff, i) => {
        // The outer wisps vent sideways first, then rise and thin out.
        const t = reducedMotion ? 0 : progress;
        const angle = effect.heading + i * 2.4 + t * .45;
        const spread = (.12 + (i % 3) * .32) * (1 - (1 - t) ** 3);
        puff.position.set(Math.cos(angle) * spread, .14 + t * (.68 + (i % 3) * .21), Math.sin(angle) * spread);
        const size = reducedMotion ? 1.05 : .42 + Math.sqrt(t) * (.8 + (i % 3) * .13);
        puff.scale.set(size, size * (1 + t * .25), 1);
        puff.material.opacity = .78 * (1 - progress) ** 1.25;
      });
    }
    for (let index = particles.length - 1; index >= 0; index -= 1) {
      const particle = particles[index];
      particle.age += dt;
      particle.spark.position.x += particle.dx * dt;
      particle.spark.position.y += (1.7 - particle.age * 4) * dt;
      particle.spark.position.z += particle.dz * dt;
      particle.spark.scale.setScalar(Math.max(0, 0.046 * (1 - particle.age / 0.5)));
      if (particle.age < 0.5) continue;
      particle.spark.removeFromParent();
      particles.splice(index, 1);
    }
  }

  return {
    canvas: renderer.domElement,
    setNightLighting,
    showIntake,
    get view() { return { panX, panY, zoom: camera.zoom, atOpening }; },
    restoreView(view) {
      if (!view || ![view.panX, view.panY, view.zoom].every(Number.isFinite)) return;
      if (view.atOpening || (view.atOpening === undefined && view.panX === 0 && view.panY === 0 && view.zoom === 1)) {
        showIntake();
        return;
      }
      atOpening = false;
      panX = view.panX;
      panY = view.panY;
      applyView();
    },
    siteAt,
    aimPoint(x, y) {
      pointerRay(x, y);
      return raycaster.ray.intersectPlane(ground, hit);
    },
    boardPosition,
    panBy,
    draw(ward, ui, events, dt, time) {
      // Moving the window between displays can change density without a layout resize.
      if (renderer.getPixelRatio() !== window.devicePixelRatio) resize();
      animateCrystal(core, time, .19 + ward.core * .082);
      core.position.y = .71 + (reducedMotion ? 0 : Math.sin(time * 2) * .05);
      syncTowers(ward, ui, time);
      syncGround(ward);
      syncEnemies(ward, time, events);
      showEvents(events, dt);
      renderer.render(scene, camera);
    },
  };
}

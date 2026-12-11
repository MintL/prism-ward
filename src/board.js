import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { polishedCut } from './smooth-geometry.js';
import { createYardCamera } from './yard-camera.js';
import { loadMoonwell } from '../art/moonwell/moonwell.js';
import layout from '../art/moonwell/s-bend.json';
import level from './furnace-level.json';
import * as THREE from 'three';
import { fragmentLifetime, fragmentRiseAt, aimCycleSeconds, beamOffline, turnSeconds, golemArmor, reactionFootprint, magmaRadius, reactionRadius, steamRadius } from './ward.js';

const { sites } = level;
const beamWidth = .5;
const beamHeight = .14;
const emitterHeight = .46;
const emitterReach = .30;
const barWidth = .86;
const stone = (color, options = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.78, ...options });
const flat = (color, options = {}) => new THREE.MeshBasicMaterial({ color, ...options });
const white = new THREE.Color(0xffffff);
const box = new RoundedBoxGeometry(1, 1, 1, 2, .065);
const octahedron = polishedCut(new THREE.OctahedronGeometry(1));
const ring = new THREE.RingGeometry(0.91, 1, 32).rotateX(-Math.PI / 2);
const darkStone = stone('#2b3443');
const drop = flat('#96e4fa');
const selectedRing = flat('#cfffe9');
const rewardRing = flat('#80ffcf', { toneMapped: false });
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
const bodyMaterials = [stone('#ffc5a1', { vertexColors: true }), stone('#ffccb0', { vertexColors: true })];
const overheatedMaterial = stone('#ffc36a', { vertexColors: true, emissive: '#ff941f', emissiveIntensity: 0.8 });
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

function block(parent, material, x, y, z, width, height, depth, shadow = false) {
  const object = mesh(parent, box, material, x, y, z);
  object.scale.set(width, height, depth);
  object.castShadow = shadow;
  object.receiveShadow = true;
  return object;
}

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

function beamMaterial(color) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: {
      tint: { value: new THREE.Color(color) }, beamLength: { value: 1 },
      strength: { value: 1 }, phase: { value: 0 }, firing: { value: 0 }, combined: { value: false },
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
      uniform float beamLength, phase, firing, strength;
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
        gl_FragColor = vec4(light, strength * fade * (.64 + .10 * edge + .22 * firing));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

const beamMaterials = {
  fire: beamMaterial('#ff7728'), water: beamMaterial('#35c6f3'),
  earth: beamMaterial('#b9a366'), ice: beamMaterial('#c4cbff'),
};
const towerAssets = { fire: 'F1', water: 'F2', earth: 'F3', ice: 'F4' };

// A short first strike, a deep dropout, then a longer, uneven recovery.
const shutdownSeconds = aimCycleSeconds * .09;
const ignitionKeys = [[0, 0], [.18, 1.4], [.38, .08], [.7, 1.15], [.84, .64], [1, 1]];
function restartGlow(elapsed, start, reducedMotion) {
  const progress = (elapsed - start) / (aimCycleSeconds - start);
  if (reducedMotion) return THREE.MathUtils.smoothstep(progress, 0, 1);
  for (let i = 1; i < ignitionKeys.length; i++) {
    const [end, to] = ignitionKeys[i];
    if (progress <= end) {
      const [begin, from] = ignitionKeys[i - 1];
      return THREE.MathUtils.lerp(from, to, THREE.MathUtils.smootherstep(progress, begin, end));
    }
  }
  return 1;
}

const lensHousing = new THREE.CylinderGeometry(.207, .18, .09, 24).rotateX(Math.PI / 2);
const lensRim = new THREE.TorusGeometry(.19, .014, 8, 24);
const lensGlass = new THREE.SphereGeometry(1, 24, 12);
const brass = stone('#ab8651', { metalness: .48, roughness: .36 });

function makeSite(scene, site) {
  const root = new THREE.Group();
  root.position.set(site.x, .023, site.z);
  scene.add(root);
  const outline = mesh(root, ring, idleRing, 0, .015, 0);
  const rotor = new THREE.Group();
  root.add(rotor);
  const beam = mesh(rotor, beamGeometry, beamMaterials.fire.clone(), 0, emitterHeight, 0);
  mesh(rotor, lensHousing, darkStone, 0, emitterHeight, -.245);
  mesh(rotor, lensRim, brass, 0, emitterHeight, -.289);
  const lens = mesh(rotor, lensGlass, stone('#ffffff', { roughness: .17, metalness: .18 }), 0, emitterHeight, -.289);
  lens.scale.set(.18, .18, .019);
  const previewPivot = new THREE.Group();
  root.add(previewPivot);
  const preview = mesh(previewPivot, beamGeometry, beamMaterials.fire.clone(), 0, emitterHeight, 0);
  preview.material.uniforms.strength.value = .8;
  const impact = mesh(rotor, octahedron, flat('#ffffff'), 0, emitterHeight, 0);
  impact.scale.setScalar(.095);
  const emitterLight = new THREE.PointLight(0xffffff, 0, 2.4);
  emitterLight.position.set(0, .55, -.44);
  rotor.add(emitterLight);
  beam.visible = false;
  return { root, outline, rotor, impact, beam, lens, previewPivot, preview, emitterLight };
}

const reactionColors = {
  steam: steamColor, freeze: flat('#65e7ff'), fracture: flat('#dfaaff'),
  shock: flat('#ffdb61'), mud: flat('#bc8447'),
};
const rangeDisk = new THREE.CircleGeometry(1, 64).rotateX(-Math.PI / 2);
const rangeEdge = new THREE.RingGeometry(.96, 1, 64).rotateX(-Math.PI / 2);
const rangeInk = new THREE.RingGeometry(.92, 1, 64).rotateX(-Math.PI / 2);
const darkRim = flat('#292133', { transparent: true, opacity: .8, depthWrite: false });

// A broken perimeter marks the predicted footprint alongside the live reaction.
function makeReactionPreview(scene) {
  const group = new THREE.Group();
  scene.add(group);
  const fill = flat('#ffffff', { transparent: true, opacity: .20, depthWrite: false });
  mesh(group, rangeDisk, fill, 0, .084, 0);
  const edge = new THREE.RingGeometry(.955, 1, 96).rotateX(-Math.PI / 2);
  const triangles = Array.from(edge.index.array);
  edge.setIndex(triangles.filter((_, i) => Math.floor(i / 6) % 6 < 4));
  mesh(group, edge, flat('#292133'), 0, .09, 0);
  const highlight = mesh(group, edge, flat('#fff1d2'), 0, .094, 0);
  highlight.scale.setScalar(.975);
  group.visible = false;
  return { group, fill };
}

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
const frozenStone = stone('#afdfff', { vertexColors: true, emissive: '#5381a4', emissiveIntensity: .65 });
const rutStone = stone('#73583f');
function setBarFill(fill, fraction) {
  fill.scale.x = barWidth * fraction;
  fill.position.x = -(1 - fraction) * barWidth / 2;
}

function makeEnemy(scene, kit, enemy) {
  const golem = enemy.kind === 'golem';
  const id = golem ? 'G2' : enemy.kind === 'runner' ? 'G3' : 'G1';
  const { object: model, mixer } = kit.create(id);
  const root = new THREE.Group();
  root.add(model);
  scene.add(root);
  const plates = golem ? [
    block(model.getObjectByName('G2_Torso'), armorStone, 0, .68, .325, .28, .23, .065),
    ...['Left', 'Right'].map(side => block(model.getObjectByName('G2_' + side + 'Arm'),
      armorStone, 0, -.02, .19, .26, .21, .075)),
  ] : [];
  const surfaces = [];
  model.traverse(part => {
    if (part.isMesh) surfaces.push({ part, material: part.material });
  });
  const height = new THREE.Box3().setFromObject(model).max.y;
  const limbs = model.getObjectByName(id + '_Stride').children;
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
  return { root, model, mixer, height, limbs, surfaces, plates, bar, fill, armorTrack, armorFill, soaked };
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
  const yardCamera = createYardCamera(level.bounds, onViewChange);
  const { camera } = yardCamera;
  const ambient = new THREE.HemisphereLight();
  const keyLight = new THREE.DirectionalLight();
  keyLight.position.set(-7, 8, 3);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.setScalar(touch ? 512 : 1024);
  Object.assign(keyLight.shadow.camera, { left: -9, right: 9, top: 8, bottom: -8, near: 0.25, far: 26 });
  keyLight.shadow.normalBias = 0.036;
  scene.add(ambient, keyLight);

  function setNightLighting(night) {
    scene.fog.color.set(night ? '#20344c' : '#b9ddf1');
    scene.background.copy(scene.fog.color);
    ambient.color.set(night ? '#bbcfff' : '#eff7ff');
    ambient.groundColor.set(night ? '#413744' : '#cbb89c');
    ambient.intensity = night ? .72 : 1.85;
    keyLight.color.set(night ? '#c1d0ff' : '#fff1d2');
    keyLight.intensity = night ? 1.25 : 3.2;
    renderer.toneMappingExposure = night ? 1.0 : 1.15;
  }
  setNightLighting(false);
  const kit = await loadMoonwell();
  // The simulation owns sockets, occupied towers and moving constructs.
  const scenery = kit.buildLevel({ instances: layout.instances.filter(([id]) =>
    id !== 'A6' && !id.startsWith('F') && !id.startsWith('G')) });
  scene.add(scenery.group);
  const coreLight = new THREE.PointLight('#c296ff', 2, 3);
  scenery.group.getObjectByName('C2_Heart').add(coreLight);
  const siteViews = sites.map(site => makeSite(scene, site));
  const activeMarkers = {};
  const forecast = makeReactionPreview(scene);
  const groundEffects = new Map();
  const enemies = new Map();
  const breakups = new Map();
  const particles = [];
  const steamEffects = [];
  const steamTexture = makeSteamTexture();
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const hit = new THREE.Vector3();
  const projected = new THREE.Vector3();
  const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.028);
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const panel = document.querySelector('#shelf');
  const hud = document.querySelector('.hud-row');

  function resize() {
    const { width, height } = container.getBoundingClientRect();
    if (!width || !height) return;
    const style = getComputedStyle(panel);
    const side = style.getPropertyValue('--dock').trim() === 'left';
    const leftInset = side ? panel.getBoundingClientRect().right + 6 : 0;
    // Reserve the same space for an idle inspector and its changing contents.
    const bottomInset = side ? 0 : Math.min(height - 1, parseFloat(style.bottom) + parseFloat(style.minHeight) + 6);
    const topInset = Math.min(height - bottomInset - 1, hud.getBoundingClientRect().bottom + 6);
    yardCamera.resize(width, height, leftInset, bottomInset, topInset);
    scene.fog.near = yardCamera.distance + 2;
    scene.fog.far = yardCamera.distance + 25;
    renderer.setDrawingBufferSize(width, height, window.devicePixelRatio);
  }
  const observer = new ResizeObserver(resize);
  observer.observe(container);
  observer.observe(panel);
  observer.observe(hud);
  resize();

  function pointerRay(clientX, clientY) {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.set((clientX - rect.left) / rect.width * 2 - 1, 1 - (clientY - rect.top) / rect.height * 2);
    raycaster.setFromCamera(pointer, camera);
  }

  function siteAt(clientX, clientY) {
    pointerRay(clientX, clientY);
    const tower = siteViews.findIndex(({ actor }) =>
      actor && raycaster.intersectObject(actor.object, true).length > 0);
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

  function syncTowers(ward, ui, time, crystalTime) {
    const meeting = ward.towers.get(ui.selected)?.pendingAim?.meeting;
    forecast.group.visible = Boolean(meeting);
    if (meeting) {
      forecast.group.position.set(meeting.x, 0, meeting.z);
      const radius = reactionFootprint(meeting.reaction);
      forecast.group.scale.set(radius, 1, radius);
      forecast.fill.color.copy(meeting.reaction === 'magma' ? beamMaterials.fire.uniforms.tint.value : reactionColors[meeting.reaction].color);
    }
    siteViews.forEach((view, index) => {
      const tower = ward.towers.get(index);
      const id = tower ? towerAssets[tower.element] : 'A6';
      if (view.asset !== id) {
        view.actor?.object.removeFromParent();
        view.actor = kit.create(id);
        for (const facet of view.facets?.keys() ?? []) facet.dispose();
        view.facets = new Map();
        view.actor.object.traverse(node => {
          if (node.isMesh && /^MW_(Fire|Water|Ice|Earth)/.test(node.material.name)) {
            const facet = node.material.clone();
            view.facets.set(facet, facet.emissiveIntensity);
            node.material = facet;
          }
        });
        view.root.add(view.actor.object);
        view.asset = id;
      }
      view.actor.mixer?.setTime(reducedMotion ? 0 : crystalTime + index * .57);
      view.rotor.visible = Boolean(tower);
      const highlighted = tower && ui.rewardTargets?.includes(tower.crystal);
      view.outline.material = highlighted ? rewardRing : index === ui.selected || (ui.placing && !tower)
        ? selectedRing : index === ui.hovered ? hoverRing : idleRing;
      view.outline.scale.setScalar(highlighted || index === ui.selected ? .57 : .49);
      const reach = ward.firingReach(index);
      const offline = beamOffline(tower);
      view.previewPivot.visible = false;
      view.beam.visible = Boolean(tower) && !offline;
      view.impact.visible = reach > 0;
      view.emitterLight.visible = Boolean(tower);
      if (!tower) return;

      const tint = beamMaterials[tower.element].uniforms.tint.value;
      if (view.element !== tower.element) {
        view.beam.material.uniforms.tint.value.copy(tint);
        view.preview.material.uniforms.tint.value.copy(tint);
        view.impact.material.color.copy(tint).lerp(white, .65);
        view.emitterLight.color.copy(tint);
        view.element = tower.element;
      }

      const pulse = reducedMotion ? 0 : Math.sin(time * 2.4 + index);
      view.beam.material.uniforms.phase.value = reducedMotion ? 0 : time * (reach ? 1.8 : .48) + index * .2;
      view.beam.material.uniforms.firing.value = reach ? 1 : 0;
      view.emitterLight.intensity = (reach ? 3.8 : 2.1) + .6 * pulse;
      const turn = tower.turn;
      const fading = turn?.afterglow && turn.elapsed < shutdownSeconds;
      const visibleRay = fading ? turn.afterglow : tower.ray;
      let facing = tower.facing;
      let crystalGlow = 1, lensGlow = 1, beamGlow = 1;
      if (turn) {
        const eased = THREE.MathUtils.smoothstep(turn.elapsed, shutdownSeconds, turnSeconds);
        const delta = (tower.facing - turn.from + 6) % 4 - 2;
        facing = turn.from + eased * delta;
        crystalGlow = restartGlow(turn.elapsed, aimCycleSeconds * .71, reducedMotion);
        lensGlow = restartGlow(turn.elapsed, aimCycleSeconds * .78, reducedMotion);
        beamGlow = restartGlow(turn.elapsed, turnSeconds, reducedMotion);
        if (fading) {
          beamGlow = 1 - THREE.MathUtils.smootherstep(turn.elapsed, 0, shutdownSeconds);
          crystalGlow = lensGlow = beamGlow;
          view.beam.visible = true;
          view.beam.material.uniforms.firing.value = turn.afterglow.firing ? 1 : 0;
        }
      }
      for (const [facet, intensity] of view.facets) facet.emissiveIntensity = intensity * crystalGlow;
      view.rotor.rotation.y = -facing * Math.PI / 2;
      view.actor.object.rotation.y = view.rotor.rotation.y;
      view.lens.material.color.copy(tint);
      view.lens.material.emissive.copy(tint);
      view.lens.material.emissiveIntensity = .55 * lensGlow;
      view.beam.material.uniforms.strength.value = beamGlow;
      view.emitterLight.intensity *= lensGlow;
      view.impact.scale.setScalar(.095 * beamGlow);
      view.impact.position.z = -reach;
      const length = Math.max(.001, visibleRay.length - emitterReach);
      // Extend the partner's preview when its live beam stops at an earlier crossing.
      const partnerRay = meeting?.rays.find(ray => ray.x === tower.ray.x && ray.z === tower.ray.z);
      const previewRay = tower.pendingAim?.ray ?? partnerRay;
      const start = tower.pendingAim ? emitterReach : tower.ray.length;
      view.previewPivot.visible = Boolean(previewRay && previewRay.length > start);
      if (view.previewPivot.visible) {
        const facing = tower.pendingAim?.facing ?? tower.facing;
        const ray = previewRay;
        const span = ray.length - start;
        view.previewPivot.rotation.y = -facing * Math.PI / 2;
        view.preview.position.z = -start - span / 2;
        view.preview.scale.set(beamWidth, beamHeight, span);
        view.preview.material.uniforms.beamLength.value = span;
        view.preview.material.uniforms.combined.value = Boolean(ray.combined);
      }
      view.beam.material.uniforms.combined.value = visibleRay.combined;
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
    if (meeting && !markers.some(tile => tile.reaction === meeting.reaction &&
        Math.hypot(tile.x - meeting.x, tile.z - meeting.z) < .02)) {
      markers.push(meeting);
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

  function breakApart(drop, enemy) {
    const view = enemies.get(enemy) ?? makeEnemy(scene, kit, drop);
    enemies.delete(enemy);
    view.mixer.setTime(0);
    view.root.position.set(drop.x, .02, drop.z);
    view.model.rotation.set(0, drop.facing, 0);
    view.root.updateMatrixWorld(true);
    view.bar.visible = view.soaked.visible = false;
    view.plates.forEach(plate => { plate.visible = false; });
    const materials = new Map();
    for (const { part, material } of view.surfaces) {
      if (!materials.has(material)) {
        const fading = material.clone();
        fading.transparent = true;
        materials.set(material, fading);
      }
      part.material = materials.get(material);
    }

    const parts = view.limbs.map((mesh, i) => {
      const origin = mesh.position.clone();
      const scale = mesh.scale.clone();
      const angle = i * 2.4 + drop.facing;
      const radius = .22 + (i % 3) * .075;
      // Measure the resting pose so each differently shaped limb sits on the road.
      const tilt = (i % 2 ? 1 : -1) * (1.1 + .18 * i);
      mesh.rotation.set(tilt, 0, tilt * .4);
      mesh.scale.copy(scale).multiplyScalar(.64);
      const bottom = new THREE.Box3().setFromObject(mesh).min.y;
      const restY = origin.y + .035 - bottom;
      return { mesh, origin, scale, angle, radius, tilt, restY };
    });
    breakups.set(drop, { root: view.root, parts, materials });
  }

  function syncBreakups(drops) {
    for (const [drop, view] of breakups) {
      if (drops.includes(drop)) continue;
      view.root.removeFromParent();
      for (const material of view.materials.values()) material.dispose();
      breakups.delete(drop);
    }
    for (const drop of drops) {
      if (!breakups.has(drop)) breakApart(drop);
      const { parts, materials } = breakups.get(drop);
      const fall = reducedMotion ? 1 : Math.min(1, drop.age / .48);
      const rise = THREE.MathUtils.smoothstep(drop.age, fragmentRiseAt, fragmentLifetime);
      const fade = THREE.MathUtils.smoothstep(drop.age, fragmentRiseAt + .35, fragmentLifetime);
      for (const material of materials.values()) material.opacity = 1 - fade;
      for (const { mesh, origin, scale, angle, radius, tilt, restY } of parts) {
        const orbit = angle + (reducedMotion ? 0 : rise * 2.7);
        const spread = radius * fall * (1 - rise * .48);
        mesh.position.set(
          origin.x + Math.cos(orbit) * spread,
          THREE.MathUtils.lerp(origin.y, restY, fall * fall) + .55 * fall * (1 - fall) + rise * (reducedMotion ? .08 : .82),
          origin.z + Math.sin(orbit) * spread,
        );
        mesh.rotation.set(tilt * fall, reducedMotion ? 0 : rise * 2, tilt * .4 * fall);
        mesh.scale.copy(scale).multiplyScalar(1 - .36 * fall);
      }
    }
  }

  function syncEnemies(ward, time, events) {
    const steamHits = new Set();
    for (const event of events) {
      if (event.type === 'steam') for (const target of event.targets) steamHits.add(target);
      if (event.type === 'banished') breakApart(event.drop, event.enemy);
    }
    syncBreakups(ward.fragmentDrops);
    const active = new Set();
    for (const enemy of ward.enemies) {
      active.add(enemy);
      if (!enemies.has(enemy)) enemies.set(enemy, makeEnemy(scene, kit, enemy));
      const view = enemies.get(enemy);
      const type = Number(enemy.heavy);
      view.root.position.set(enemy.x, .02, enemy.z);
      view.plates.forEach((plate, i) => { plate.visible = enemy.armor > i; });
      view.model.rotation.y = enemy.facing;
      view.mixer.setTime(reducedMotion ? 0 : enemy.distance * 1.6);
      let tint = enemy.burning ? burningMaterials[type] : null;
      if (enemy.chilled || enemy.frozenFor > 0) tint = frozenStone;
      if (enemy.overheated) tint = overheatedMaterial;
      const burst = steamHits.has(enemy);
      if (burst || (enemy.health < (view.previousHealth ?? enemy.maxHealth) && time >= (view.nextFlash ?? 0))) {
        view.hitTime = time;
        view.recoil = burst ? .24 : .08;
        view.flashUntil = time + .12;
        view.nextFlash = time + .65;
      }
      view.previousHealth = enemy.health;
      if (!reducedMotion && time < view.flashUntil) {
        tint = hitFlash;
      }
      if (!reducedMotion && view.hitTime !== undefined) {
        const t = Math.min(1, (time - view.hitTime) / .22);
        view.model.rotation.order = 'YXZ';
        view.model.rotation.x = -view.recoil * Math.sin(Math.PI * Math.sqrt(t));
      }
      for (const { part, material } of view.surfaces) part.material = tint === hitFlash || (tint && material.name === 'MW_Paint') ? tint : material;
      view.soaked.visible = enemy.wetFor > 0;
      view.bar.position.y = view.height + .09;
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
    showIntake: yardCamera.showIntake,
    get view() { return yardCamera.view; },
    restoreView: yardCamera.restoreView,
    siteAt,
    aimPoint(x, y) {
      pointerRay(x, y);
      return raycaster.ray.intersectPlane(ground, hit);
    },
    boardPosition,
    panBy: yardCamera.panBy,
    draw(ward, ui, events, dt, time, crystalTime = time) {
      // Moving the window between displays can change density without a layout resize.
      if (renderer.getPixelRatio() !== window.devicePixelRatio) resize();
      coreLight.intensity = (.4 + ward.core * .17) * (reducedMotion ? 1 : 1 + .12 * Math.sin(time * 2));
      if (!reducedMotion) kit.setWaterTime(time);
      syncTowers(ward, ui, time, crystalTime);
      syncGround(ward);
      syncEnemies(ward, time, events);
      showEvents(events, dt);
      renderer.render(scene, camera);
    },
  };
}

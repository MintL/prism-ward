import { makeFoundry } from './foundry.js';
import * as THREE from 'three';
import { beamCells, bounds, cellKey, directions, route, sites, towerLimit } from './ward.js';

const beamWidth = .5;
const stone = (color, options = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.78, ...options });
const flat = (color, options = {}) => new THREE.MeshBasicMaterial({ color, ...options });
const box = new THREE.BoxGeometry(1, 1, 1);
const octahedron = new THREE.OctahedronGeometry(1);
const ring = new THREE.RingGeometry(0.91, 1, 32).rotateX(-Math.PI / 2);
const nickel = stone('#79919c', { metalness: 0.47 });
const darkStone = stone('#2b3443');
const fireCrystal = stone('#ff973c', { emissive: '#e65f15', emissiveIntensity: 0.65, roughness: 0.28 });
const waterCrystal = stone('#67cce6', { emissive: '#187eaa', emissiveIntensity: 0.55, roughness: 0.26 });
const ember = flat('#ffae52');
const drop = flat('#96e4fa');
const selectedRing = flat('#cfffe9');
const hoverRing = flat('#84dcbe');
const idleRing = flat('#93a8b8');
const previewMaterial = flat('#ec9f53', { transparent: true, opacity: 0.22, depthWrite: false });
const waterPreview = flat('#72cddd', { transparent: true, opacity: 0.25, depthWrite: false });
const steamColor = flat('#e0f8fc');
const steamCloud = flat('#d2edef', { transparent: true, opacity: 0.72, depthWrite: false });
const steamPlate = flat('#b6e2e8', { transparent: true, opacity: 0.31, depthWrite: false });
const coreStone = stone('#685e82', { metalness: 0.2 });
const crystalMaterial = stone('#d8b8ff', { emissive: '#a673e9', emissiveIntensity: 0.6, roughness: 0.27 });
const bodyMaterials = [stone('#a36b4c'), stone('#8c7560')];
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

const baseGeometry = new THREE.CylinderGeometry(0.36, 0.43, 0.19, 8);
const collarGeometry = new THREE.CylinderGeometry(0.26, 0.33, 0.095, 8);
const socketGeometry = new THREE.CylinderGeometry(0.27, 0.29, 0.075, 8);
const shoulderGeometry = new THREE.DodecahedronGeometry(1);
const torsoGeometry = new THREE.BoxGeometry(0.28, 0.3, 0.22);
const headGeometry = new THREE.BoxGeometry(0.18, 0.16, 0.17);
const footGeometry = new THREE.BoxGeometry(0.09, 0.13, 0.14);
const enemyBand = stone('#493e33');
const eyes = flat('#ffdbcc');
const barTrack = flat('#291f30');
const healthBar = flat('#ff9f9e');
const beamGeometry = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);

function beamMaterial(edge, body, center) {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 1;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createLinearGradient(0, 0, canvas.width, 0);
  gradient.addColorStop(0, edge);
  gradient.addColorStop(.12, body);
  gradient.addColorStop(.5, center);
  gradient.addColorStop(.88, body);
  gradient.addColorStop(1, edge);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, 1);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return flat('#ffffff', { map, transparent: true, opacity: .84, depthWrite: false, toneMapped: false });
}

const towerVisuals = {
  fire: { crystal: fireCrystal, nozzle: ember, beam: beamMaterial('#ee561b', '#ff9236', '#ffd77e'), preview: previewMaterial },
  water: { crystal: waterCrystal, nozzle: drop, beam: beamMaterial('#168daf', '#42ccea', '#a8f4ff'), preview: waterPreview },
};

const shardGeometry = new THREE.LatheGeometry([
  new THREE.Vector2(.055, 0), new THREE.Vector2(.12, .09),
  new THREE.Vector2(.115, .40), new THREE.Vector2(0, .56),
], 5).toNonIndexed();
shardGeometry.computeVertexNormals();
function makeCore(scene) {
  const { x, z } = route.at(-1);
  mesh(scene, baseGeometry, darkStone, x, 0.11, z);
  mesh(scene, collarGeometry, coreStone, x, 0.245, z);
  mesh(scene, ring, flat('#b993dd'), x, 0.025, z).scale.setScalar(0.47);
  for (const tilt of [-.62,.62]) {
    const orbit = mesh(scene,new THREE.TorusGeometry(.36,.018,5,32),nickel,x,.57,z);
    orbit.rotation.set(.41,tilt,.25);
    orbit.rotation.x += tilt;
  }
  const crystal = mesh(scene, octahedron, crystalMaterial.clone(), x, 0.64, z);
  crystal.scale.set(0.27, 0.47, 0.27);
  crystal.castShadow = true;
  return crystal;
}

function makeSite(scene, site) {
  const root = new THREE.Group();
  root.position.set(site.x, 0.023, site.z);
  scene.add(root);
  const outline = mesh(root, ring, idleRing, 0, 0.009, 0);
  outline.scale.setScalar(0.43);
  const pad = mesh(root, new THREE.CylinderGeometry(0.31, 0.33, 0.055, 8), darkStone, 0, 0.012, 0);
  pad.receiveShadow = true;
  const plus = new THREE.Group();
  root.add(plus);
  block(plus, idleRing, 0, 0.043, 0, 0.23, 0.012, 0.042);
  block(plus, idleRing, 0, 0.043, 0, 0.042, 0.012, 0.23);

  const tower = new THREE.Group();
  root.add(tower);
  mesh(tower, baseGeometry, darkStone, 0, 0.103, 0).castShadow = true;
  mesh(tower, collarGeometry, nickel, 0, 0.225, 0).castShadow = true;
  const rotor = new THREE.Group();
  tower.add(rotor);
  mesh(rotor, socketGeometry, darkStone, 0, 0.28, 0);
  const crystal = mesh(rotor, octahedron, fireCrystal, 0, 0.48, 0);
  crystal.scale.set(0.20, 0.37, 0.20);
  for (const side of [-1, 1]) {
    const prong = mesh(rotor, shardGeometry, nickel, side*.19,.21,.06);
    prong.scale.set(.55,.65,.55);
    prong.rotation.z = -side*.24;
  }
  crystal.castShadow = true;
  block(rotor, nickel, 0, 0.21, -0.29, 0.17, 0.095, 0.24, true);
  const nozzle = block(rotor, ember, 0, 0.255, -0.37, 0.095, 0.018, 0.07);
  tower.visible = false;

  const beam = mesh(scene, beamGeometry, towerVisuals.fire.beam, 0, .04, 0);
  beam.visible = false;
  return { root, outline, plus, tower, rotor, crystal, nozzle, beam, facing: undefined };
}

function makeCrossingMarker(scene, preview) {
  const marker = new THREE.Group();
  scene.add(marker);
  for (const side of [-.5, .5]) {
    block(marker, steamColor, side, .153, 0, .035, .006, 1);
    block(marker, steamColor, 0, .153, side, 1, .006, .035);
  }
  if (!preview) block(marker, steamPlate, 0, .151, 0, 1, .004, 1);
  const center = mesh(marker, ring, steamColor, 0, .16, 0);
  center.scale.setScalar(.28);
  marker.visible = false;
  return marker;
}

function makeEnemy(scene) {
  const root = new THREE.Group();
  root.scale.setScalar(.53);
  const model = new THREE.Group();
  root.add(model);
  scene.add(root);
  const body = mesh(model, torsoGeometry, bodyMaterials[0], 0, 0.32, 0);
  body.castShadow = true;
  const head = mesh(model, headGeometry, bodyMaterials[0], 0, 0.56, 0.012);
  head.castShadow = true;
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
  const bar = new THREE.Group();
  root.add(bar);
  block(bar, barTrack, 0, 0, 0, 0.36, 0.053, 0.012);
  const fill = block(bar, healthBar, 0, 0, 0.009, 0.332, 0.026, 0.012);
  const soaked = mesh(root, octahedron, drop, 0.19, 0.2, 0.09);
  soaked.scale.set(0.055, 0.11, 0.055);
  soaked.visible = false;
  return { root, model, body, head, feet, bar, fill, soaked };
}

export function createBoard(container, onViewChange) {
  const touch = window.matchMedia('(pointer: coarse)').matches;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.28;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  container.append(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 75);
  camera.position.set(2.6, 16, 11.8);
  camera.lookAt(0, 0, 0);
  const home = camera.position.clone();
  const cameraRight = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
  const cameraUp = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
  const maxZoom = 3;
  let panX = 0;
  let panY = 0;
  const ambient = new THREE.HemisphereLight('#d3eaff', '#bfab8c', 1.85);
  const keyLight = new THREE.DirectionalLight('#fff0d4', 3.15);
  keyLight.position.set(-6, 10, 4);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.setScalar(touch ? 512 : 1024);
  Object.assign(keyLight.shadow.camera, { left: -9, right: 9, top: 8, bottom: -8, near: 0.25, far: 26 });
  keyLight.shadow.normalBias = 0.036;
  scene.add(ambient, keyLight);

  makeFoundry(scene);
  const core = makeCore(scene);
  const siteViews = sites.map((site) => makeSite(scene, site));
  const activeCrossing = makeCrossingMarker(scene, false);
  const previewCrossing = makeCrossingMarker(scene, true);
  const markers = Array.from({ length: bounds.maxX - bounds.minX }, () =>
    block(scene, previewMaterial, 0, 0.037, 0, 0.87, 0.006, 0.87),
  );
  const enemies = new Map();
  const particles = [];
  const steamEffects = [];
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const hit = new THREE.Vector3();
  const projected = new THREE.Vector3();
  const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.028);
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function applyView() {
    // Keep the viewport inside the original camera frame at every zoom level.
    const excess = 1 - 1 / camera.zoom;
    panX = THREE.MathUtils.clamp(panX, -camera.right * excess, camera.right * excess);
    panY = THREE.MathUtils.clamp(panY, -camera.top * excess, camera.top * excess);
    camera.position.copy(home).addScaledVector(cameraRight, panX).addScaledVector(cameraUp, panY);
    camera.updateMatrixWorld();
    camera.updateProjectionMatrix();
    onViewChange();
  }

  function resize() {
    const { width, height } = container.getBoundingClientRect();
    if (!width || !height) return;
    const aspect = width / height;
    const halfHeight = Math.max(3.72, 5.86 / aspect);
    camera.left = -halfHeight * aspect;
    camera.right = halfHeight * aspect;
    camera.top = halfHeight;
    camera.bottom = -halfHeight;
    renderer.setDrawingBufferSize(width, height, window.devicePixelRatio);
    applyView();
  }
  new ResizeObserver(resize).observe(container);
  resize();

  function siteAt(clientX, clientY) {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.set((clientX - rect.left) / rect.width * 2 - 1, 1 - (clientY - rect.top) / rect.height * 2);
    raycaster.setFromCamera(pointer, camera);
    const tower = siteViews.findIndex((view) => view.tower.visible && raycaster.intersectObject(view.tower).length > 0);
    if (tower >= 0) return tower;
    if (!raycaster.ray.intersectPlane(ground, hit)) return -1;
    return sites.findIndex((site) => Math.abs(hit.x - site.x) < 0.52 && Math.abs(hit.z - site.z) < 0.52);
  }

  function sitePosition(index) {
    const { x, z } = sites[index];
    projected.set(x, 0.028, z).project(camera);
    return {
      x: (projected.x + 1) * container.clientWidth / 2,
      y: (1 - projected.y) * container.clientHeight / 2,
      visible: Math.abs(projected.x) <= 1 && Math.abs(projected.y) <= 1,
    };
  }

  function zoomBy(factor, clientX, clientY) {
    const nextZoom = THREE.MathUtils.clamp(camera.zoom * factor, 1, maxZoom);
    if (nextZoom === camera.zoom) return;
    if (clientX !== undefined && clientY !== undefined) {
      const rect = container.getBoundingClientRect();
      const normalizedX = (clientX - rect.left) / rect.width * 2 - 1;
      const normalizedY = 1 - (clientY - rect.top) / rect.height * 2;
      const change = 1 / camera.zoom - 1 / nextZoom;
      panX += normalizedX * camera.right * change;
      panY += normalizedY * camera.top * change;
    }
    camera.zoom = nextZoom;
    applyView();
  }

  function panBy(dx, dy) {
    if (camera.zoom === 1) return;
    const worldPerPixel = 2 * camera.top / (container.clientHeight * camera.zoom);
    panX -= dx * worldPerPixel;
    panY += dy * worldPerPixel;
    applyView();
  }

  function syncTowers(ward, ui, dt) {
    siteViews.forEach((view, index) => {
      const tower = ward.towers.get(index);
      view.tower.visible = Boolean(tower);
      view.plus.visible = !tower;
      view.outline.material = index === ui.selected ? selectedRing : index === ui.hovered ? hoverRing : idleRing;
      view.beam.visible = Boolean(tower?.cells.length);
      if (!tower) {
        view.facing = undefined;
        return;
      }

      if (view.element !== tower.element) {
        const visual = towerVisuals[tower.element];
        view.crystal.material = visual.crystal;
        view.nozzle.material = visual.nozzle;
        view.beam.material = visual.beam;
        view.element = tower.element;
      }

      const angle = -tower.facing * Math.PI / 2;
      if (view.facing === undefined || reducedMotion) view.rotor.rotation.y = angle;
      const delta = Math.atan2(Math.sin(angle - view.rotor.rotation.y), Math.cos(angle - view.rotor.rotation.y));
      view.rotor.rotation.y += delta * Math.min(1, dt * 20);
      view.facing = tower.facing;
      if (!tower.cells.length) return;
      const { x, z } = sites[index];
      const direction = directions[tower.facing];
      const center = 0.5 + tower.cells.length / 2;
      view.beam.position.set(x + direction.x * center, .04, z + direction.z * center);
      view.beam.rotation.y = angle;
      view.beam.scale.set(beamWidth, 1, tower.cells.length);
    });

    const rotating = ui.previewRotation && ward.towers.has(ui.selected);
    const selectedEmpty = ui.selected >= 0 && !ward.towers.has(ui.selected);
    const previewSite = rotating || selectedEmpty ? ui.selected : ui.hovered;
    const existing = ward.towers.get(previewSite);
    const canPreview = previewSite >= 0 && (rotating || (!existing && ward.towers.size < towerLimit));
    const facing = rotating ? (existing.facing + 1) % directions.length : sites[previewSite]?.facing;
    const element = rotating ? existing.element : ui.previewElement;
    const preview = canPreview ? beamCells(sites[previewSite], facing) : [];
    markers.forEach((marker, index) => {
      const tile = preview[index];
      marker.visible = Boolean(tile);
      if (tile) {
        marker.scale.set(directions[facing].x ? .96 : beamWidth, .006, directions[facing].z ? .96 : beamWidth);
        marker.material = towerVisuals[element].preview;
        marker.position.set(tile.x, 0.05, tile.z);
      }
    });
    const active = ward.crossings.values().next().value;
    const potential = canPreview ? ward.previewCrossing(previewSite, facing, element) : undefined;
    activeCrossing.visible = Boolean(active);
    previewCrossing.visible = Boolean(potential && !ward.crossings.has(cellKey(potential.x, potential.z)));
    if (active) {
      activeCrossing.position.set(active.x, 0, active.z);
    }
    if (potential) {
      previewCrossing.position.set(potential.x, 0, potential.z);
    }
  }

  function syncEnemies(ward, time) {
    const active = new Set();
    for (const enemy of ward.enemies) {
      active.add(enemy);
      if (!enemies.has(enemy)) enemies.set(enemy, makeEnemy(scene));
      const view = enemies.get(enemy);
      const type = Number(enemy.heavy);
      const elapsed = reducedMotion ? 0 : enemy.distance * 18;
      view.root.position.set(enemy.x, 0.02, enemy.z);
      view.model.rotation.y = enemy.facing;
      view.model.scale.setScalar(enemy.heavy ? 1.21 : 1);
      view.head.position.y = 0.56 + Math.sin(elapsed) * 0.02;
      view.body.material = view.head.material = enemy.burning ? burningMaterials[type] : bodyMaterials[type];
      view.soaked.visible = enemy.wetFor > 0;
      view.feet[0].position.z = Math.sin(elapsed) * 0.07;
      view.feet[1].position.z = -view.feet[0].position.z;
      view.bar.position.y = enemy.heavy ? 0.865 : 0.765;
      view.bar.quaternion.copy(camera.quaternion);
      view.bar.visible = enemy.health < enemy.maxHealth;
      const fraction = Math.max(0, enemy.health / enemy.maxHealth);
      view.fill.scale.x = 0.332 * fraction;
      view.fill.position.x = -(1 - fraction) * 0.166;
    }
    for (const [enemy, view] of enemies) {
      if (active.has(enemy)) continue;
      view.root.removeFromParent();
      enemies.delete(enemy);
    }
    core.rotation.y = reducedMotion ? 0.4 : time * 0.45;
    core.position.y = 0.64 + (reducedMotion ? 0 : Math.sin(time * 2) * 0.05);
    core.material.emissiveIntensity = 0.19 + ward.core * 0.082;
  }

  function showEvents(events, dt) {
    for (const event of events) {
      if (event.type === 'steam') {
        const wave = mesh(scene, ring, steamColor, event.x, 0.23, event.z);
        const puffs = [];
        if (!reducedMotion) {
          for (let index = 0; index < 7; index += 1) {
            const puff = mesh(scene, octahedron, steamCloud, event.x, 0.3, event.z);
            puffs.push(puff);
          }
        }
        steamEffects.push({ wave, puffs, age: 0 });
      } else if (event.type === 'banished' && !reducedMotion) {
        for (let index = 0; index < 6; index += 1) {
          const angle = index * Math.PI / 3;
          const spark = mesh(scene, octahedron, ember, event.x, 0.3, event.z);
          spark.scale.setScalar(0.046);
          particles.push({ spark, age: 0, dx: Math.cos(angle) * 1.45, dz: Math.sin(angle) * 1.45 });
        }
      }
    }
    for (let index = steamEffects.length - 1; index >= 0; index -= 1) {
      const effect = steamEffects[index];
      effect.age += dt;
      const progress = effect.age / 0.56;
      if (progress >= 1) {
        effect.wave.removeFromParent();
        effect.puffs.forEach((puff) => puff.removeFromParent());
        steamEffects.splice(index, 1);
        continue;
      }
      const spread = reducedMotion ? 0.62 : 0.3 + progress * 0.93;
      effect.wave.scale.setScalar(spread);
      effect.puffs.forEach((puff, puffIndex) => {
        const angle = puffIndex / effect.puffs.length * Math.PI * 2;
        puff.position.set(
          effect.wave.position.x + Math.cos(angle) * spread * 0.62,
          0.24 + progress * (0.62 + (puffIndex % 3) * 0.23),
          effect.wave.position.z + Math.sin(angle) * spread * 0.62,
        );
        puff.scale.setScalar(Math.sin(progress * Math.PI) * 0.25);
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
    siteAt,
    sitePosition,
    zoomBy,
    panBy,
    get canZoomIn() { return camera.zoom < maxZoom; },
    get canZoomOut() { return camera.zoom > 1; },
    draw(ward, ui, events, dt, time) {
      // Moving the window between displays can change density without a layout resize.
      if (renderer.getPixelRatio() !== window.devicePixelRatio) resize();
      syncTowers(ward, ui, dt);
      syncEnemies(ward, time);
      showEvents(events, dt);
      renderer.render(scene, camera);
    },
  };
}

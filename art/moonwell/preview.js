import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { loadMoonwell } from './moonwell.js';
import bend from './s-bend.json';
import hairpin from './hairpin.json';

const layouts = { 's-bend': bend, hairpin };
// Extend the foreground pool when zooming out, especially on tall screens.
for (const layout of Object.values(layouts)) {
  for (const [id, x, y, z] of layout.instances.filter(([id, , , z]) => id === 'D4' && z === 8)) {
    for (let row = 1; row <= 3; row++) layout.instances.push([id, x, y, z + row * 8, 0, 4, 1, 4]);
  }
}
const viewport = document.querySelector('main');
const status = document.querySelector('output');
const view = document.querySelector('#view');
const pause = document.querySelector('#pause');
const light = document.querySelector('#light');

async function preview() {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, .02, 120);
  const orbit = new OrbitControls(camera, renderer.domElement);
  const sun = new THREE.DirectionalLight();
  sun.position.set(-7, 9, 3);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(1536);
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 10, bottom: -10, near: .25, far: 32 });
  sun.shadow.normalBias = .025;
  const sky = new THREE.HemisphereLight();
  scene.add(sun, sky);
  const kit = await loadMoonwell();
  for (const id of kit.ids) {
    const { object } = kit.create(id);
    view.add(new Option(id + '  ' + object.userData.label, id));
  }

  let level, night = false, paused = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let dirty = true;
  orbit.addEventListener('change', () => { dirty = true; });
  function lighting() {
    dirty = true;
    light.setAttribute('aria-pressed', night);
    scene.background = new THREE.Color(night ? 0x20344c : 0xb9ddf1);
    sky.color.set(night ? 0xbbcfff : 0xeff7ff);
    sky.groundColor.set(night ? 0x413744 : 0xcbb89c);
    sky.intensity = night ? .72 : 1.85;
    sun.color.set(night ? 0xc1d0ff : 0xfff1d2);
    sun.intensity = night ? 1.25 : 3.2;
  }
  function frame() {
    dirty = true;
    const isBoard = Boolean(layouts[view.value]);
    let distance;
    if (isBoard) {
      // Frame the road and sockets. The water and distant cliffs extend far beyond them.
      const wide = view.value === 's-bend';
      orbit.target.set(wide ? .25 : -.5, .25, wide ? .65 : -.45);
      distance = wide ? Math.max(20, 30 / camera.aspect) : Math.max(17, 27 / camera.aspect);
      camera.position.set(1.7, 15, 16);
      orbit.minDistance = 2;
    } else {
      const size = new THREE.Box3().setFromObject(level.group).getBoundingSphere(new THREE.Sphere());
      orbit.target.copy(size.center);
      distance = size.radius * 3.65 / Math.min(1, camera.aspect);
      camera.position.set(3, 4, 8);
      orbit.minDistance = size.radius * 1.2;
    }
    camera.position.setLength(distance).add(orbit.target);
    orbit.maxDistance = Math.max(34, distance * 1.2);
    orbit.maxPolarAngle = isBoard ? Math.PI * .48 : Math.PI;
    orbit.update();
  }
  function show() {
    level?.dispose();
    level = kit.buildLevel(layouts[view.value] ?? { instances: [[view.value, 0, 0, 0, 0, 1, 1, 1]] });
    scene.add(level.group);
    scene.fog = layouts[view.value] ? new THREE.Fog(scene.background, 19, 34) : null;
    frame();
  }
  function resize() {
    const { clientWidth: width, clientHeight: height } = viewport;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    if (level) frame();
  }
  function updatePause() { pause.textContent = paused ? 'Play' : 'Pause'; }
  view.onchange = show;
  light.onclick = () => { night = !night; lighting(); scene.fog?.color.copy(scene.background); };
  pause.onclick = () => { paused = !paused; updatePause(); };
  document.querySelector('#reset').onclick = frame;
  status.remove();
  viewport.appendChild(renderer.domElement);
  view.disabled = false;
  resize();
  lighting();
  updatePause();
  show();
  new ResizeObserver(resize).observe(viewport);
  let previous = 0, time = 0;
  renderer.setAnimationLoop(ms => {
    const dt = paused ? 0 : Math.min(.1, (ms - previous) / 1000);
    previous = ms;
    if (paused && !dirty) return;
    dirty = false;
    time += dt;
    level.update(dt);
    kit.setWaterTime(time);
    if (scene.fog) {
      scene.fog.near = orbit.getDistance() + 1;
      scene.fog.far = scene.fog.near + 15;
    }
    renderer.render(scene, camera);
  });
}

preview().catch(error => {
  status.textContent = 'Could not open Moonwell. ' + error.message;
  console.error(error);
});

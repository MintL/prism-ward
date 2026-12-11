import { AnimationMixer, Group, InstancedMesh, Object3D } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import catalogURL from './moonwell.glb?url';

// The GLB is a parts bin. All prototype roots are at (0, 0, 0).
export async function loadMoonwell(url = catalogURL) {
  const { scene, animations } = await new GLTFLoader().loadAsync(url);
  const assets = new Map(scene.children.map(node => [node.userData.asset, node]));
  const clips = new Map(animations.map(clip => [clip.name.slice(0, 2), clip]));
  const maps = new Map();
  scene.updateMatrixWorld(true);
  scene.traverse(node => {
    if (!node.isMesh) return;
    const { material } = node;
    if (material.map) maps.set(material.name, material.map);
    node.receiveShadow = true;
    node.castShadow = !material.transparent && !['MW_Lake', 'MW_Silk'].includes(material.name);
  });

  function prototype(id) {
    if (!assets.has(id)) throw new Error('Unknown Moonwell asset ' + id);
    return assets.get(id);
  }

  // Geometry, textures and materials are shared. Each actor has its own clock.
  function create(id) {
    const object = prototype(id).clone(true);
    const clip = clips.get(id);
    const mixer = clip ? new AnimationMixer(object) : null;
    if (mixer) mixer.clipAction(clip).play();
    return { object, mixer };
  }

  function buildLevel({ instances }) {
    const group = new Group();
    const actors = [];
    const batches = new Map();
    const transform = new Object3D();
    for (const [id, x, y, z, yaw, sx, sy, sz] of instances) {
      transform.position.set(x, y, z);
      transform.rotation.y = yaw;
      transform.scale.set(sx, sy, sz);
      transform.updateMatrix();
      if (clips.has(id) || id === 'A6' || id === 'C2') {
        const actor = create(id);
        actor.object.applyMatrix4(transform.matrix);
        group.add(actor.object);
        actors.push(actor);
        continue;
      }
      prototype(id).traverse(mesh => {
        if (!mesh.isMesh) return;
        if (!batches.has(mesh)) batches.set(mesh, []);
        batches.get(mesh).push(transform.matrix.clone().multiply(mesh.matrixWorld));
      });
    }
    for (const [mesh, matrices] of batches) {
      const batch = new InstancedMesh(mesh.geometry, mesh.material, matrices.length);
      batch.name = mesh.name;
      batch.castShadow = mesh.castShadow;
      batch.receiveShadow = true;
      matrices.forEach((matrix, i) => batch.setMatrixAt(i, matrix));
      group.add(batch);
    }
    return {
      group, actors,
      update(seconds) {
        for (const { mixer } of actors) mixer?.update(seconds);
      },
      dispose() {
        group.removeFromParent();
        group.traverse(node => { if (node.isInstancedMesh) node.dispose(); });
        for (const { mixer } of actors) mixer?.stopAllAction();
      },
    };
  }

  // Call once per frame per catalog, even if several layouts share its textures.
  function setWaterTime(seconds) {
    maps.get('MW_Silk').offset.y = -seconds * 0.63;
    maps.get('MW_Lake').offset.set(seconds * 0.009, seconds * 0.004);
  }

  function dispose() {
    const materials = new Set();
    scene.traverse(node => {
      if (!node.isMesh) return;
      node.geometry.dispose();
      materials.add(node.material);
    });
    for (const material of materials) material.dispose();
    for (const texture of maps.values()) {
      texture.dispose();
      texture.source.data?.close?.();
    }
  }

  return { ids: [...assets.keys()].sort(), create, buildLevel, setWaterTime, dispose };
}

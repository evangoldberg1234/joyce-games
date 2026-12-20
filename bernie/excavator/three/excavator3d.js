/* 3D excavator assembled from tracks, cab, counterweight, boom, stick, and bucket. */
import * as THREE from '../../../avatar-universe/vendor/three.module.min.js';
import { stdMat } from '../../loader/three/materials.js';

export const PART_IDS = ['tracks', 'cab', 'counterweight', 'boom', 'stick', 'bucket'];

function shadows(obj) {
  obj.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
}

function ghostMat() {
  return new THREE.MeshStandardMaterial({
    color: '#5ecbff',
    emissive: '#3bb5ff',
    emissiveIntensity: 0.25,
    transparent: true,
    opacity: 0.55,
    depthWrite: false
  });
}

function box(w, h, d, mat) {
  return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
}

export function createExcavator3D() {
  const root = new THREE.Group();
  root.scale.setScalar(1.35);
  const yellow = stdMat('#f2b718', { roughness: 0.36, metalness: 0.16 });
  const dark = stdMat('#2c3138', { roughness: 0.55, metalness: 0.4 });
  const steel = stdMat('#6b7280', { roughness: 0.4, metalness: 0.45 });
  const glass = new THREE.MeshPhysicalMaterial({
    color: '#9ad6f8', roughness: 0.1, metalness: 0.05, transparent: true, opacity: 0.45, depthWrite: false
  });

  const bounce = new THREE.Group();
  root.add(bounce);

  const tracks = new THREE.Group();
  for (const side of [-1, 1]) {
    const tread = box(0.42, 0.42, 2.6, dark);
    tread.position.set(side * 0.72, 0.28, 0);
    tracks.add(tread);
    for (let i = 0; i < 5; i++) {
      const roller = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.46, 12), steel);
      roller.rotation.z = Math.PI / 2;
      roller.position.set(side * 0.72, 0.28, -1.0 + i * 0.5);
      tracks.add(roller);
    }
  }
  const belly = box(1.3, 0.28, 2.1, dark);
  belly.position.set(0, 0.52, 0);
  tracks.add(belly);
  shadows(tracks);

  const house = new THREE.Group();
  house.position.y = 0.7;
  bounce.add(tracks);
  bounce.add(house);

  const cab = new THREE.Group();
  const cabBody = box(1.15, 1.05, 1.15, yellow);
  cabBody.position.set(-0.15, 0.7, 0.15);
  cab.add(cabBody);
  const windowMesh = box(0.9, 0.55, 0.08, glass);
  windowMesh.position.set(-0.15, 0.82, 0.74);
  cab.add(windowMesh);
  shadows(cab);

  const counterweight = new THREE.Group();
  const cw = box(1.35, 0.85, 0.55, dark);
  cw.position.set(0, 0.55, -0.95);
  counterweight.add(cw);
  shadows(counterweight);

  const boomPivot = new THREE.Group();
  boomPivot.position.set(0.35, 0.85, 0.55);
  const boom = new THREE.Group();
  const boomBeam = box(0.28, 0.28, 2.1, yellow);
  boomBeam.position.set(0, 0.2, 1.0);
  boomBeam.rotation.x = -0.55;
  boom.add(boomBeam);
  shadows(boom);

  const stickPivot = new THREE.Group();
  stickPivot.position.set(0, 1.15, 1.85);
  const stick = new THREE.Group();
  const stickBeam = box(0.22, 0.22, 1.55, yellow);
  stickBeam.position.set(0, -0.15, 0.7);
  stickBeam.rotation.x = 0.7;
  stick.add(stickBeam);
  shadows(stick);

  const bucketPivot = new THREE.Group();
  bucketPivot.position.set(0, -0.7, 1.25);
  const bucket = new THREE.Group();
  const scoop = box(0.85, 0.42, 0.7, steel);
  scoop.position.set(0, -0.1, 0.2);
  bucket.add(scoop);
  const teeth = box(0.85, 0.08, 0.18, dark);
  teeth.position.set(0, -0.28, 0.52);
  bucket.add(teeth);
  const load = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), stdMat('#8d5b2b', { roughness: 0.9 }));
  load.position.set(0, 0.02, 0.15);
  load.visible = false;
  bucket.add(load);
  shadows(bucket);

  house.add(cab);
  house.add(counterweight);
  house.add(boomPivot);
  boomPivot.add(boom);
  boom.add(stickPivot);
  stickPivot.add(stick);
  stick.add(bucketPivot);
  bucketPivot.add(bucket);

  const groups = { tracks, cab, counterweight, boom, stick, bucket };
  const ghosts = {};
  PART_IDS.forEach((id) => {
    const g = groups[id].clone();
    g.traverse((child) => {
      if (child.isMesh) child.material = ghostMat();
    });
    ghosts[id] = g;
    if (id === 'tracks') bounce.add(g);
    else if (id === 'cab' || id === 'counterweight') house.add(g);
    else if (id === 'boom') boomPivot.add(g);
    else if (id === 'stick') stickPivot.add(g);
    else bucketPivot.add(g);
  });

  const state = {
    placedSet: new Set(),
    targetId: '',
    swing: 0,
    boom: 0.35,
    stick: 0.4,
    bucket: 0.1,
    load: 0,
    bounceAge: 99
  };

  function applyPose() {
    house.rotation.y = state.swing;
    boomPivot.rotation.x = -0.15 - state.boom * 0.9;
    stickPivot.rotation.x = 0.35 + state.stick * 0.9;
    bucketPivot.rotation.x = -0.2 + state.bucket * 1.1;
    load.visible = state.load > 0.05;
  }

  function setPlacedParts(placedIds, opts = {}) {
    const list = Array.isArray(placedIds) ? placedIds : [];
    state.placedSet = new Set(list);
    state.targetId = opts.targetId || '';
    const showGhosts = opts.showGhosts !== false;
    PART_IDS.forEach((id) => {
      const has = state.placedSet.has(id);
      groups[id].visible = has;
      ghosts[id].visible = showGhosts && !has;
    });
  }

  function setPose(next) {
    if (typeof next.swing === 'number') state.swing = Math.max(-1.2, Math.min(1.2, next.swing));
    if (typeof next.boom === 'number') state.boom = Math.max(0, Math.min(1, next.boom));
    if (typeof next.stick === 'number') state.stick = Math.max(0, Math.min(1, next.stick));
    if (typeof next.bucket === 'number') state.bucket = Math.max(-0.4, Math.min(1, next.bucket));
    applyPose();
  }

  function setBucketLoad(amount) {
    state.load = Math.max(0, Math.min(1, amount));
    applyPose();
  }

  function triggerBounce() {
    state.bounceAge = 0;
  }

  function getPartFocusWorld(partId, targetVec = new THREE.Vector3()) {
    const g = groups[partId] || root;
    g.updateMatrixWorld(true);
    return g.getWorldPosition(targetVec);
  }

  function update(dt, elapsed) {
    PART_IDS.forEach((id) => {
      if (!ghosts[id].visible) return;
      const mat = ghosts[id].children[0] && ghosts[id].children[0].material;
      ghosts[id].traverse((child) => {
        if (!child.isMesh || !child.material) return;
        if (id === state.targetId) {
          const pulse = 0.5 + 0.5 * Math.sin(elapsed * 5.2);
          child.material.color.set('#ffe047');
          child.material.emissive.set('#ffb703');
          child.material.emissiveIntensity = 0.4 + pulse * 0.6;
          child.material.opacity = 0.62 + pulse * 0.22;
        } else {
          child.material.color.set('#5ecbff');
          child.material.emissive.set('#3bb5ff');
          child.material.emissiveIntensity = 0.28;
          child.material.opacity = 0.42;
        }
      });
      void mat;
    });
    if (state.bounceAge < 0.55) {
      state.bounceAge += dt;
      const p = Math.min(1, state.bounceAge / 0.55);
      bounce.position.y = Math.sin(p * Math.PI) * 0.22;
    } else {
      bounce.position.y = 0;
    }
  }

  applyPose();
  setPlacedParts([], { showGhosts: true });

  return {
    root,
    state,
    setPlacedParts,
    setPose,
    setBucketLoad,
    triggerBounce,
    getPartFocusWorld,
    update
  };
}

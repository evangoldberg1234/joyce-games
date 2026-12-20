/* 3D engine assembled from block, pistons, head, intake, turbo, alternator, and exhaust. */
import * as THREE from '../../../avatar-universe/vendor/three.module.min.js';
import { stdMat } from '../../loader/three/materials.js';

export const PART_IDS = ['block', 'pistons', 'head', 'intake', 'turbo', 'alternator', 'exhaust'];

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
    color: '#5ecbff', emissive: '#3bb5ff', emissiveIntensity: 0.25,
    transparent: true, opacity: 0.55, depthWrite: false
  });
}

function box(w, h, d, mat) {
  return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
}

export function createEngine3D() {
  const root = new THREE.Group();
  root.scale.setScalar(1.55);
  const iron = stdMat('#4b5563', { roughness: 0.42, metalness: 0.45 });
  const steel = stdMat('#9ca3af', { roughness: 0.32, metalness: 0.55 });
  const dark = stdMat('#1f2937', { roughness: 0.5, metalness: 0.35 });
  const orange = stdMat('#f97316', { roughness: 0.45, metalness: 0.12 });
  const turboMat = stdMat('#6b7280', {
    roughness: 0.28, metalness: 0.6, emissive: '#fb923c', emissiveIntensity: 0.05
  });

  const bounce = new THREE.Group();
  root.add(bounce);

  const block = new THREE.Group();
  const body = box(1.8, 1.15, 1.15, iron);
  body.position.y = 0.85;
  block.add(body);
  shadows(block);

  const pistons = new THREE.Group();
  const pistonMeshes = [];
  for (let i = 0; i < 4; i++) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.42, 14), steel);
    p.position.set(-0.6 + i * 0.4, 1.15, 0);
    pistons.add(p);
    pistonMeshes.push(p);
  }
  shadows(pistons);

  const head = new THREE.Group();
  const headMesh = box(1.9, 0.32, 1.22, steel);
  headMesh.position.y = 1.58;
  head.add(headMesh);
  shadows(head);

  const intake = new THREE.Group();
  const filter = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.7, 16), orange);
  filter.rotation.z = Math.PI / 2;
  filter.position.set(-1.25, 1.35, 0.15);
  intake.add(filter);
  shadows(intake);

  const turbo = new THREE.Group();
  const snail = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.12, 10, 18), turboMat);
  snail.position.set(1.15, 1.25, 0.35);
  turbo.add(snail);
  const turboCore = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.28, 12), steel);
  turboCore.rotation.z = Math.PI / 2;
  turboCore.position.copy(snail.position);
  turbo.add(turboCore);
  shadows(turbo);

  const alternator = new THREE.Group();
  const alt = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.42, 16), dark);
  alt.rotation.z = Math.PI / 2;
  alt.position.set(0.95, 0.7, 0.7);
  alternator.add(alt);
  const pulleyA = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.08, 16), steel);
  pulleyA.rotation.z = Math.PI / 2;
  pulleyA.position.set(0.95, 0.7, 0.95);
  alternator.add(pulleyA);
  const pulleyB = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.08, 16), steel);
  pulleyB.rotation.z = Math.PI / 2;
  pulleyB.position.set(0.15, 0.55, 0.95);
  alternator.add(pulleyB);
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.035, 8, 24), dark);
  belt.position.set(0.55, 0.62, 0.95);
  alternator.add(belt);
  shadows(alternator);

  const exhaust = new THREE.Group();
  const manifold = box(1.5, 0.18, 0.22, steel);
  manifold.position.set(0, 1.35, -0.7);
  exhaust.add(manifold);
  for (let i = 0; i < 4; i++) {
    const plug = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.22, 8), stdMat('#e5e7eb', { roughness: 0.3 }));
    plug.position.set(-0.6 + i * 0.4, 1.78, -0.2);
    exhaust.add(plug);
  }
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.8, 10), steel);
  pipe.rotation.z = Math.PI / 2;
  pipe.position.set(1.15, 1.2, -0.7);
  exhaust.add(pipe);
  shadows(exhaust);

  const groups = { block, pistons, head, intake, turbo, alternator, exhaust };
  PART_IDS.forEach((id) => bounce.add(groups[id]));

  const ghosts = {};
  PART_IDS.forEach((id) => {
    const g = groups[id].clone();
    g.traverse((child) => {
      if (child.isMesh) child.material = ghostMat();
    });
    ghosts[id] = g;
    bounce.add(g);
  });

  const state = {
    placedSet: new Set(),
    targetId: '',
    running: false,
    rpm: 0,
    bounceAge: 99
  };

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

  function setRunning(on, rpm) {
    state.running = !!on;
    state.rpm = on ? (rpm || 1) : 0;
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
    });

    if (state.running) {
      const spin = dt * (4 + state.rpm * 10);
      pulleyA.rotation.x += spin;
      pulleyB.rotation.x += spin * 0.8;
      turboCore.rotation.x += spin * 1.6;
      pistonMeshes.forEach((p, i) => {
        p.position.y = 1.15 + Math.sin(elapsed * (8 + state.rpm * 10) + i) * 0.12;
      });
      turboMat.emissiveIntensity = 0.35 + state.rpm * 1.4;
    } else {
      turboMat.emissiveIntensity = 0.05;
    }

    if (state.bounceAge < 0.55) {
      state.bounceAge += dt;
      const p = Math.min(1, state.bounceAge / 0.55);
      bounce.position.y = Math.sin(p * Math.PI) * 0.18;
    } else {
      bounce.position.y = 0;
    }
  }

  setPlacedParts([], { showGhosts: true });

  return {
    root,
    state,
    setPlacedParts,
    setRunning,
    triggerBounce,
    getPartFocusWorld,
    update
  };
}

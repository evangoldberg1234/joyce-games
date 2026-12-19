/* 3D Environments for Bernie's Damstrong Wheel Loader:
   1. Sunny Workshop Garage Bay (Build Phase)
   2. Sunny Dirt Construction Yard with Dirt Mounds, Rocks, Safety Cones, Trees & 3D Dump Truck (Drive Phase) */
import * as THREE from '../../../avatar-universe/vendor/three.module.min.js';
import {
  stdMat,
  garageFloorTexture,
  yardDirtTexture,
  hazardStripeTexture,
  signTexture,
  tireTreadTexture
} from './materials.js';

export const YARD_RADIUS = 20.5;

function enableShadows(obj) {
  obj.traverse((c) => {
    if (c.isMesh) {
      c.castShadow = true;
      c.receiveShadow = true;
    }
  });
}

function makeSafetyCone() {
  const g = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(0.54, 0.08, 0.54),
    stdMat('#22262b', { roughness: 0.75 })
  );
  base.position.y = 0.04;
  const body = new THREE.Mesh(
    new THREE.ConeGeometry(0.22, 0.72, 12),
    stdMat('#ff6a1a', { roughness: 0.42 })
  );
  body.position.y = 0.42;
  const stripe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.115, 0.155, 0.16, 12),
    stdMat('#ffffff', { roughness: 0.35, emissive: '#ffffff', emissiveIntensity: 0.12 })
  );
  stripe.position.y = 0.46;
  g.add(base, body, stripe);
  enableShadows(g);
  return g;
}

function makeTree(variant = 0) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.36, 1.8, 10),
    stdMat('#7a4b28', { roughness: 0.9 })
  );
  trunk.position.y = 0.9;
  g.add(trunk);

  if (variant % 2 === 0) {
    // Layered sunny pine tree
    const greens = ['#3f9a46', '#4eb354', '#60c464'];
    for (let i = 0; i < 3; i++) {
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(1.45 - i * 0.3, 1.65 - i * 0.15, 10),
        stdMat(greens[i], { roughness: 0.8 })
      );
      cone.position.y = 1.9 + i * 0.95;
      g.add(cone);
    }
  } else {
    // Cheerful rounded oak tree
    const puffs = [
      [0, 2.5, 0, 1.25, '#4aa84f'],
      [-0.75, 2.15, 0.45, 0.88, '#5bc05d'],
      [0.78, 2.2, -0.35, 0.92, '#3d9444'],
      [0.15, 3.15, 0.2, 0.82, '#69cf68']
    ];
    for (const [x, y, z, r, col] of puffs) {
      const m = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), stdMat(col, { roughness: 0.82 }));
      m.position.set(x, y, z);
      g.add(m);
    }
  }
  enableShadows(g);
  return g;
}

/* =========================================================================
   1. SUNNY 3D WORKSHOP GARAGE BAY (BUILD PHASE)
   ========================================================================= */
export function createWorkshopBay() {
  const group = new THREE.Group();

  // Outer sunny lawn + rolling distant hills
  const outerGrass = new THREE.Mesh(
    new THREE.CircleGeometry(62, 48),
    stdMat('#77c35c', { roughness: 0.92, metalness: 0 })
  );
  outerGrass.rotation.x = -Math.PI / 2;
  outerGrass.position.y = -0.06;
  outerGrass.receiveShadow = true;
  group.add(outerGrass);

  const hillCols = ['#6bb952', '#5ca647', '#82cc65'];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.25;
    const dist = 34 + (i % 3) * 6;
    const hill = new THREE.Mesh(
      new THREE.SphereGeometry(10 + (i % 3) * 3, 18, 12),
      stdMat(hillCols[i % hillCols.length], { roughness: 0.92 })
    );
    hill.scale.set(1.6, 0.42, 1.3);
    hill.position.set(Math.cos(a) * dist, -1.2, Math.sin(a) * dist);
    group.add(hill);
  }

  // Concrete workshop bay slab
  const slab = new THREE.Mesh(
    new THREE.BoxGeometry(14.5, 0.16, 12.5),
    stdMat('#ffffff', { map: garageFloorTexture(), roughness: 0.82, metalness: 0.04 })
  );
  slab.position.set(0, -0.08, -0.4);
  slab.receiveShadow = true;
  group.add(slab);

  // Circular steel turntable bay mat beneath the loader
  const hazardMat = stdMat('#ffffff', { map: hazardStripeTexture(), roughness: 0.45 });
  const turntableRing = new THREE.Mesh(
    new THREE.CylinderGeometry(4.15, 4.35, 0.12, 42),
    hazardMat
  );
  turntableRing.position.set(0, 0.02, 0.2);
  turntableRing.receiveShadow = true;
  group.add(turntableRing);

  const turntablePad = new THREE.Mesh(
    new THREE.CylinderGeometry(3.82, 3.82, 0.14, 42),
    stdMat('#525860', { roughness: 0.72, metalness: 0.18 })
  );
  turntablePad.position.set(0, 0.025, 0.2);
  turntablePad.receiveShadow = true;
  group.add(turntablePad);

  // Open-air steel workshop gantry / bay arch behind the loader
  const steelBlue = stdMat('#3c5574', { roughness: 0.48, metalness: 0.35 });
  const yellowBeam = stdMat('#f2b718', { roughness: 0.38, metalness: 0.2 });
  for (const sx of [-5.8, 5.8]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.45, 4.9, 0.45), steelBlue);
    col.position.set(sx, 2.45, -5.0);
    col.castShadow = true;
    col.receiveShadow = true;
    group.add(col);

    const basePlate = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.2, 0.85), hazardMat);
    basePlate.position.set(sx, 0.1, -5.0);
    group.add(basePlate);
  }
  const overheadBeam = new THREE.Mesh(new THREE.BoxGeometry(12.4, 0.52, 0.52), yellowBeam);
  overheadBeam.position.set(0, 4.75, -5.0);
  overheadBeam.castShadow = true;
  group.add(overheadBeam);

  // Workshop header sign ("DAMSTRONG WORKSHOP")
  const banner = new THREE.Mesh(
    new THREE.BoxGeometry(6.6, 1.38, 0.14),
    stdMat('#ffffff', { map: signTexture('DAMSTRONG', 'WORKSHOP BAY'), roughness: 0.42 })
  );
  banner.position.set(0, 4.75, -4.7);
  group.add(banner);

  // Red rolling tool chest on back-left
  const toolChest = new THREE.Group();
  const chestBody = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.55, 0.85), stdMat('#d93829', { roughness: 0.38, metalness: 0.25 }));
  chestBody.position.y = 0.88;
  toolChest.add(chestBody);
  for (let d = 0; d < 4; d++) {
    const handle = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.06, 0.08), stdMat('#e4ebf2', { roughness: 0.2, metalness: 0.8 }));
    handle.position.set(0, 0.45 + d * 0.32, 0.45);
    toolChest.add(handle);
  }
  toolChest.position.set(-4.3, 0, -3.5);
  toolChest.rotation.y = 0.38;
  enableShadows(toolChest);
  group.add(toolChest);

  // Stacked spare rubber tires on back-right
  const spareTireMat = stdMat('#23262b', { map: tireTreadTexture(), roughness: 0.88 });
  for (let i = 0; i < 2; i++) {
    const spare = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.22, 10, 22), spareTireMat);
    spare.rotation.x = Math.PI / 2;
    spare.position.set(4.45, 0.22 + i * 0.42, -3.4);
    spare.castShadow = true;
    spare.receiveShadow = true;
    group.add(spare);
  }

  // Cheerful orange safety cones framing the bay
  for (const [cx, cz] of [[-5.2, 3.6], [5.2, 3.6], [4.9, -1.6]]) {
    const cone = makeSafetyCone();
    cone.position.set(cx, 0, cz);
    group.add(cone);
  }

  // A few sunny trees outside the workshop
  for (const [tx, tz, v] of [[-12, -10, 0], [11, -11, 1], [-15, 2, 1], [14, -1, 0]]) {
    const tree = makeTree(v);
    tree.position.set(tx, -0.04, tz);
    group.add(tree);
  }

  return { group, turntablePad };
}

/* =========================================================================
   2. CHUNKY 3D DUMP TRUCK (FOR CONSTRUCTION YARD)
   ========================================================================= */
function createDumpTruck3D() {
  const root = new THREE.Group();
  const yellowMat = stdMat('#f0b216', { roughness: 0.36, metalness: 0.18 });
  const yellowDark = stdMat('#d4940c', { roughness: 0.44, metalness: 0.2 });
  const steelMat = stdMat('#2d333a', { roughness: 0.55, metalness: 0.45 });
  const bedInsideMat = stdMat('#554a3f', { roughness: 0.85, metalness: 0.15 });
  const glassMat = stdMat('#8fd4f8', { roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.72 });
  const tireMat = stdMat('#212428', { map: tireTreadTexture(), roughness: 0.88 });
  const hazardMat = stdMat('#ffffff', { map: hazardStripeTexture(), roughness: 0.45 });

  // Chassis frame (dump truck faces +Z, bed is at the rear -Z)
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.52, 6.2), steelMat);
  chassis.position.set(0, 0.9, 0);
  root.add(chassis);

  // 6 heavy off-road wheels
  const wheelZ = [1.95, -0.95, -2.25];
  for (const wz of wheelZ) {
    for (const sx of [-1.18, 1.18]) {
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.66, 0.46, 20), tireMat);
      tire.rotation.z = Math.PI / 2;
      tire.position.set(sx, 0.66, wz);
      root.add(tire);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.5, 16), yellowMat);
      rim.rotation.z = Math.PI / 2;
      rim.position.set(sx, 0.66, wz);
      root.add(rim);
    }
  }

  // Front truck cab & nose hood
  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.92, 1.05, 1.45), yellowMat);
  hood.position.set(0, 1.62, 2.42);
  root.add(hood);

  const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.36, 0.32), hazardMat);
  bumper.position.set(0, 0.98, 3.22);
  root.add(bumper);

  // Front headlights
  const hlMat = stdMat('#fff5c0', { emissive: '#ffe98a', emissiveIntensity: 0.65, roughness: 0.2 });
  for (const sx of [-0.72, 0.72]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.2, 0.08), hlMat);
    hl.position.set(sx, 1.44, 3.16);
    root.add(hl);
  }

  const cab = new THREE.Mesh(new THREE.BoxGeometry(2.05, 1.62, 1.45), yellowMat);
  cab.position.set(0, 2.15, 1.25);
  root.add(cab);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.68, 0.08), glassMat);
  windshield.position.set(0, 2.4, 1.98);
  root.add(windshield);

  for (const sx of [-1.03, 1.03]) {
    const sideWin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.64, 0.96), glassMat);
    sideWin.position.set(sx, 2.4, 1.25);
    root.add(sideWin);
  }

  // Exhaust stack behind cab
  const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 1.85, 10), stdMat('#cfd6de', { roughness: 0.25, metalness: 0.8 }));
  stack.position.set(-1.08, 2.45, 0.42);
  root.add(stack);

  // Articulated Dump Bed (pivots at rear hinge so it can celebrate-tip!)
  const bedPivot = new THREE.Group();
  bedPivot.position.set(0, 1.25, -2.7);
  root.add(bedPivot);

  const bedGroup = new THREE.Group();
  bedGroup.position.set(0, 0, 1.3); // centered around z = -1.4 in root coords
  bedPivot.add(bedGroup);

  // Bed floor
  const floor = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.16, 3.65), bedInsideMat);
  floor.position.set(0, 0.08, 0);
  bedGroup.add(floor);

  // Bed side walls with vertical strengthening ribs
  for (const sx of [-1.22, 1.22]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.28, 3.7), yellowMat);
    wall.position.set(sx, 0.72, 0);
    bedGroup.add(wall);
    for (let r = -1.3; r <= 1.35; r += 0.88) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.18, 0.14), yellowDark);
      rib.position.set(sx, 0.72, r);
      bedGroup.add(rib);
    }
  }
  // Front headboard + cab canopy visor
  const frontWall = new THREE.Mesh(new THREE.BoxGeometry(2.58, 1.45, 0.18), yellowMat);
  frontWall.position.set(0, 0.8, 1.82);
  bedGroup.add(frontWall);
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(2.46, 0.14, 1.1), yellowDark);
  canopy.position.set(0, 1.56, 2.3);
  bedGroup.add(canopy);

  // Rear tailgate lip (slightly lower so loader can easily dump right over it!)
  const rearLip = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.65, 0.16), yellowDark);
  rearLip.position.set(0, 0.42, -1.82);
  bedGroup.add(rearLip);

  // Progressive 3-level dirt + boulders inside the dump bed!
  const loadLayers = [];
  const dirtCols = ['#9c6b36', '#8d5d2b', '#ad793f'];
  const rockCols = ['#8c867c', '#6e7378', '#b89468', '#9f998f'];
  for (let lvl = 0; lvl < 3; lvl++) {
    const layer = new THREE.Group();
    const baseY = 0.24 + lvl * 0.34;
    const mound = new THREE.Mesh(
      new THREE.SphereGeometry(1.08 - lvl * 0.08, 14, 10),
      stdMat(dirtCols[lvl], { roughness: 0.94 })
    );
    mound.scale.set(0.95, 0.42, 1.38);
    mound.position.set(0, baseY, -0.05);
    layer.add(mound);

    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * Math.PI * 2 + lvl * 0.7;
      const dist = 0.38 + (k % 3) * 0.26;
      const rock = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.24 + (k % 2) * 0.07, 0),
        stdMat(rockCols[(k + lvl) % rockCols.length], { roughness: 0.88 })
      );
      rock.position.set(Math.cos(a) * dist * 0.85, baseY + 0.24 + (k % 2) * 0.1, Math.sin(a) * dist * 1.15);
      rock.rotation.set(k * 1.2, lvl * 1.4, k * 0.8);
      layer.add(rock);
    }
    layer.visible = false;
    bedGroup.add(layer);
    loadLayers.push(layer);
  }

  // World marker right over the center of the dump truck bed
  const bedTargetMarker = new THREE.Object3D();
  bedTargetMarker.position.set(0, 1.35, 0);
  bedGroup.add(bedTargetMarker);

  enableShadows(root);

  let fillLevel = 0;
  let celebrateTime = 0;
  function setFill(level) {
    fillLevel = Math.max(0, Math.min(3, level));
    for (let i = 0; i < 3; i++) {
      loadLayers[i].visible = i < fillLevel;
    }
  }

  function triggerCelebrate() {
    celebrateTime = 2.6;
  }

  function update(dt) {
    if (celebrateTime > 0) {
      celebrateTime = Math.max(0, celebrateTime - dt);
      const wave = Math.sin((2.6 - celebrateTime) * 3.8);
      bedPivot.rotation.x = Math.max(0, wave * 0.32);
      root.position.y = Math.abs(Math.sin((2.6 - celebrateTime) * 7.5)) * 0.18;
    } else {
      bedPivot.rotation.x *= Math.max(0, 1 - dt * 6);
      root.position.y = 0;
    }
  }

  return {
    root,
    bedTargetMarker,
    setFill,
    triggerCelebrate,
    update,
    getFill: () => fillLevel
  };
}

/* =========================================================================
   3. INTERACTIVE 3D DIRT & ROCK MOUNDS
   ========================================================================= */
function createDirtMound(x, z, scale = 1) {
  const root = new THREE.Group();
  root.position.set(x, 0, z);

  const moundGroup = new THREE.Group();
  root.add(moundGroup);

  const earthBase = new THREE.Mesh(
    new THREE.ConeGeometry(2.65 * scale, 1.95 * scale, 18),
    stdMat('#a67038', { roughness: 0.95 })
  );
  earthBase.position.y = 0.92 * scale;
  moundGroup.add(earthBase);

  const earthCap = new THREE.Mesh(
    new THREE.SphereGeometry(1.75 * scale, 14, 10),
    stdMat('#b87f42', { roughness: 0.94 })
  );
  earthCap.scale.set(1.18, 0.56, 1.15);
  earthCap.position.y = 0.82 * scale;
  moundGroup.add(earthCap);

  const sideHump = new THREE.Mesh(
    new THREE.SphereGeometry(1.3 * scale, 12, 10),
    stdMat('#9a6530', { roughness: 0.95 })
  );
  sideHump.scale.set(1.1, 0.62, 1.0);
  sideHump.position.set(0.82 * scale, 0.48 * scale, 0.45 * scale);
  moundGroup.add(sideHump);

  // Cluster of chunky boulders embedded in the mound
  const rockCols = ['#9c968d', '#7d776f', '#c29c6d', '#686d73', '#b3aca2'];
  const rocks = [];
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2 + (i % 2) * 0.3;
    const rDist = (0.45 + (i % 3) * 0.62) * scale;
    const yH = (1.35 - (i % 3) * 0.42) * scale;
    const rad = (0.34 + (i % 3) * 0.11) * scale;
    const rock = new THREE.Mesh(
      new THREE.DodecahedronGeometry(rad, 0),
      stdMat(rockCols[i % rockCols.length], { roughness: 0.88 })
    );
    rock.position.set(Math.cos(a) * rDist, Math.max(0.26, yH), Math.sin(a) * rDist);
    rock.rotation.set(i * 1.1, i * 0.7, i * 0.5);
    moundGroup.add(rock);
    rocks.push(rock);
  }
  enableShadows(moundGroup);

  // Glowing ground beacon ring (visible when bucket is empty to guide Bernie!)
  const ringMat = new THREE.MeshBasicMaterial({
    color: '#ffe14a',
    transparent: true,
    opacity: 0.65,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const guideRing = new THREE.Mesh(new THREE.RingGeometry(2.55 * scale, 3.05 * scale, 32), ringMat);
  guideRing.rotation.x = -Math.PI / 2;
  guideRing.position.y = 0.04;
  root.add(guideRing);

  const mound = {
    root,
    moundGroup,
    guideRing,
    ringMat,
    x,
    z,
    radius: 2.35 * scale,
    remaining: 3,
    targetScaleY: 1,
    currentScaleY: 1,
    takeScoop() {
      this.remaining = Math.max(0, this.remaining - 1);
      this.targetScaleY = this.remaining === 0 ? 0.16 : (0.38 + (this.remaining / 3) * 0.62);
      // Hide top rocks progressively
      for (let i = 0; i < rocks.length; i++) {
        rocks[i].visible = i < Math.ceil((this.remaining / 3) * rocks.length);
      }
    },
    refill() {
      this.remaining = 3;
      this.targetScaleY = 1;
      for (const r of rocks) r.visible = true;
    },
    update(dt, elapsed, highlight) {
      this.currentScaleY += (this.targetScaleY - this.currentScaleY) * Math.min(1, dt * 8);
      this.moundGroup.scale.set(
        0.72 + this.currentScaleY * 0.28,
        this.currentScaleY,
        0.72 + this.currentScaleY * 0.28
      );
      this.guideRing.visible = highlight && this.remaining > 0;
      if (this.guideRing.visible) {
        const pulse = 0.5 + 0.5 * Math.sin(elapsed * 4.5);
        this.ringMat.opacity = 0.35 + pulse * 0.45;
        const s = 0.96 + pulse * 0.08;
        this.guideRing.scale.set(s, s, 1);
      }
    }
  };
  return mound;
}

/* =========================================================================
   4. SUNNY 3D CONSTRUCTION YARD (DRIVE & SCOOP PHASE)
   ========================================================================= */
export function createConstructionYard() {
  const group = new THREE.Group();

  // Outer lush green meadow & rolling hills
  const meadow = new THREE.Mesh(
    new THREE.CircleGeometry(76, 48),
    stdMat('#76c459', { roughness: 0.94, metalness: 0 })
  );
  meadow.rotation.x = -Math.PI / 2;
  meadow.position.y = -0.08;
  meadow.receiveShadow = true;
  group.add(meadow);

  // Main playable dirt construction yard
  const dirtFloor = new THREE.Mesh(
    new THREE.CircleGeometry(YARD_RADIUS + 1.4, 48),
    stdMat('#ffffff', { map: yardDirtTexture(), roughness: 0.92, metalness: 0 })
  );
  dirtFloor.rotation.x = -Math.PI / 2;
  dirtFloor.position.y = 0;
  dirtFloor.receiveShadow = true;
  group.add(dirtFloor);

  // Subtle gravel work-path loop across the yard
  const trackLoop = new THREE.Mesh(
    new THREE.RingGeometry(8.2, 12.2, 48),
    stdMat('#c3904f', { roughness: 0.96, transparent: true, opacity: 0.45 })
  );
  trackLoop.rotation.x = -Math.PI / 2;
  trackLoop.position.y = 0.01;
  trackLoop.receiveShadow = true;
  group.add(trackLoop);

  // Distant sunny green hills
  const hillCols = ['#68b84e', '#5aa545', '#82cc64'];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const dist = 42 + (i % 3) * 8;
    const hill = new THREE.Mesh(
      new THREE.SphereGeometry(12 + (i % 3) * 4, 18, 12),
      stdMat(hillCols[i % hillCols.length], { roughness: 0.92 })
    );
    hill.scale.set(1.7, 0.44, 1.3);
    hill.position.set(Math.cos(a) * dist, -1.6, Math.sin(a) * dist);
    group.add(hill);
  }

  // Cheerful construction perimeter fence posts & hazard rails around yard edge
  const postMat = stdMat('#8a5828', { roughness: 0.85 });
  const hazardMat = stdMat('#ffffff', { map: hazardStripeTexture(), roughness: 0.48 });
  const fenceCount = 24;
  for (let i = 0; i < fenceCount; i++) {
    const a = (i / fenceCount) * Math.PI * 2;
    const r = YARD_RADIUS + 1.1;
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.25, 0.28), postMat);
    post.position.set(Math.cos(a) * r, 0.6, Math.sin(a) * r);
    post.castShadow = true;
    group.add(post);

    if (i % 3 === 0) {
      const aNext = ((i + 1) / fenceCount) * Math.PI * 2;
      const mx = (Math.cos(a) + Math.cos(aNext)) * 0.5 * r;
      const mz = (Math.sin(a) + Math.sin(aNext)) * 0.5 * r;
      const railLen = 2 * r * Math.sin(Math.PI / fenceCount);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(railLen, 0.28, 0.12), hazardMat);
      rail.position.set(mx, 0.9, mz);
      rail.lookAt(0, 0.9, 0);
      rail.castShadow = true;
      group.add(rail);
    }
  }

  // "DAMSTRONG YARD" welcome sign at back edge
  const signGroup = new THREE.Group();
  for (const sx of [-2.2, 2.2]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.2, 0.24), postMat);
    p.position.set(sx, 1.6, -0.18);
    signGroup.add(p);
  }
  const signBoard = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 1.55, 0.16),
    stdMat('#ffffff', { map: signTexture('DAMSTRONG YARD', 'SCOOP & DUMP!'), roughness: 0.45 })
  );
  signBoard.position.set(0, 2.85, 0);
  signGroup.add(signBoard);
  signGroup.position.set(0, 0, -YARD_RADIUS + 0.2);
  enableShadows(signGroup);
  group.add(signGroup);

  // Sunny trees around the outside of the yard
  const treeCoords = [
    [-25, -14, 0], [-20, -22, 1], [-8, -26, 0], [10, -26, 1],
    [22, -20, 0], [26, -6, 1], [25, 11, 0], [15, 24, 1],
    [-14, 24, 0], [-25, 12, 1], [-27, -2, 0]
  ];
  for (const [tx, tz, v] of treeCoords) {
    const t = makeTree(v);
    t.position.set(tx, -0.06, tz);
    const sc = 0.95 + ((Math.abs(tx) + Math.abs(tz)) % 5) * 0.12;
    t.scale.setScalar(sc);
    group.add(t);
  }

  // Decorative perimeter boulders
  for (const [bx, bz, br] of [[-17, -11, 1.1], [17, -12, 1.25], [-16, 12, 0.95], [16, 13, 1.05]]) {
    const b = new THREE.Mesh(
      new THREE.DodecahedronGeometry(br, 1),
      stdMat('#8b857c', { roughness: 0.9 })
    );
    b.scale.set(1.25, 0.72, 1.1);
    b.position.set(bx, br * 0.36, bz);
    b.castShadow = true;
    b.receiveShadow = true;
    group.add(b);
  }

  // 3 Interactive 3D Dirt & Rock Mounds!
  // Mound 0 is straight ahead-left of spawn so Bernie sees it right away!
  const mounds = [
    createDirtMound(-7.8, -5.8, 1.08),
    createDirtMound(-12.2, 4.6, 0.95),
    createDirtMound(-2.2, -13.2, 0.95)
  ];
  for (const m of mounds) group.add(m.root);

  // Chunky 3D Dump Truck parked ahead-right of spawn in a 3/4 profile showing off its big open bed!
  const dumpTruck = createDumpTruck3D();
  dumpTruck.root.position.set(8.6, 0, -5.0);
  dumpTruck.root.rotation.y = -1.12;
  group.add(dumpTruck.root);

  // Compute ideal dump-approach spot just beside the open yellow dump truck bed
  const dumpZone = new THREE.Vector3(4.8, 0, -3.4);
  const dumpRingMat = new THREE.MeshBasicMaterial({
    color: '#3ecf8e',
    transparent: true,
    opacity: 0.7,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const dumpGuideRing = new THREE.Mesh(new THREE.RingGeometry(2.05, 2.55, 32), dumpRingMat);
  dumpGuideRing.rotation.x = -Math.PI / 2;
  dumpGuideRing.position.set(dumpZone.x, 0.05, dumpZone.z);
  dumpGuideRing.visible = false;
  group.add(dumpGuideRing);

  // Playful interactive safety cones scattered around the yard (they wobble when bumped!)
  const conePositions = [
    [-3.2, -1.6], [3.6, -1.4], [-11.5, -1.2], [11.6, 3.8],
    [0.5, -8.5], [-6.5, 9.2], [6.2, 8.8]
  ];
  const cones = [];
  for (const [cx, cz] of conePositions) {
    const mesh = makeSafetyCone();
    mesh.position.set(cx, 0, cz);
    group.add(mesh);
    cones.push({
      mesh,
      x: cx,
      z: cz,
      wobbleX: 0,
      wobbleZ: 0,
      velX: 0,
      velZ: 0,
      bump(dx, dz) {
        const len = Math.hypot(dx, dz) || 1;
        this.velX += (dz / len) * 6.5;
        this.velZ -= (dx / len) * 6.5;
      },
      update(dt) {
        // Spring-damper upright wobble
        const k = 42;
        const damp = 6.2;
        this.velX += (-k * this.wobbleX - damp * this.velX) * dt;
        this.velZ += (-k * this.wobbleZ - damp * this.velZ) * dt;
        this.wobbleX = Math.max(-1.05, Math.min(1.05, this.wobbleX + this.velX * dt));
        this.wobbleZ = Math.max(-1.05, Math.min(1.05, this.wobbleZ + this.velZ * dt));
        this.mesh.rotation.x = this.wobbleX;
        this.mesh.rotation.z = this.wobbleZ;
      }
    });
  }

  function update(dt, elapsed, carrying) {
    dumpTruck.update(dt);
    for (const m of mounds) m.update(dt, elapsed, !carrying);
    for (const c of cones) c.update(dt);
    dumpGuideRing.visible = !!carrying;
    if (dumpGuideRing.visible) {
      const pulse = 0.5 + 0.5 * Math.sin(elapsed * 5.2);
      dumpRingMat.opacity = 0.4 + pulse * 0.45;
      const s = 0.94 + pulse * 0.1;
      dumpGuideRing.scale.set(s, s, 1);
    }
  }

  return {
    group,
    mounds,
    dumpTruck,
    dumpZone,
    cones,
    update
  };
}

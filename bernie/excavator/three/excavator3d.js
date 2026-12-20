/* Realistic PBR 3D hydraulic excavator assembled from 6 buildable parts:
   tracks, cab, counterweight, boom, stick, and bucket.
   Features beveled extrusions, individual grouser track pads, tinted glass cab with interior
   seat & joysticks, dynamic telescoping chrome hydraulic cylinders, curved hoses, and smooth damping. */
import * as THREE from '../../../avatar-universe/vendor/three.module.min.js';
import {
  pbrMat,
  damp,
  createBeveledBox,
  paintedSteelMaps,
  castMetalMaps,
  brushedMetalMaps,
  excavatorSideTexture,
  counterweightTexture
} from '../../shared/pbr3d.js';

export const PART_IDS = ['tracks', 'cab', 'counterweight', 'boom', 'stick', 'bucket'];

function shadows(obj) {
  obj.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
}

function makeGhostMat() {
  return new THREE.MeshStandardMaterial({
    color: '#5ecbff',
    emissive: '#3bb5ff',
    emissiveIntensity: 0.25,
    transparent: true,
    opacity: 0.52,
    depthWrite: false
  });
}

/* Extrude a 2D side profile drawn in (z, y) coords, centered on X = 0. */
function extrudeSideProfile(shape, width, bevel = 0.025, bevelSegs = 2) {
  const inner = Math.max(0.02, width - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: inner,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: bevelSegs,
    curveSegments: 12
  });
  geo.translate(0, 0, -inner / 2);
  geo.rotateY(-Math.PI / 2);
  return geo;
}

/* Dynamic hydraulic cylinder pair whose barrel and chrome rod always point straight at each other. */
function createHydraulicCylinder(hostParent, anchorAParent, localA, anchorBParent, localB, opts = {}) {
  const barrelRadius = opts.barrelRadius || 0.055;
  const barrelLen = opts.barrelLen || 0.85;
  const rodRadius = opts.rodRadius || barrelRadius * 0.58;
  const rodLen = opts.rodLen || 0.88;
  const barrelMat = opts.barrelMat;
  const chromeMat = opts.chromeMat;
  const darkMat = opts.darkMat;

  const nodeA = new THREE.Object3D();
  nodeA.position.copy(localA);
  anchorAParent.add(nodeA);

  const nodeB = new THREE.Object3D();
  nodeB.position.copy(localB);
  anchorBParent.add(nodeB);

  const cylGroup = new THREE.Group();
  hostParent.add(cylGroup);

  const barrelPivot = new THREE.Group();
  cylGroup.add(barrelPivot);

  const barrel = new THREE.Mesh(
    new THREE.CylinderGeometry(barrelRadius, barrelRadius, barrelLen, 14),
    barrelMat
  );
  barrel.rotation.x = Math.PI / 2;
  barrel.position.z = barrelLen * 0.5;
  barrelPivot.add(barrel);

  // Machined seal gland collar at barrel mouth
  const gland = new THREE.Mesh(
    new THREE.CylinderGeometry(barrelRadius * 1.24, barrelRadius * 1.24, 0.08, 14),
    darkMat
  );
  gland.rotation.x = Math.PI / 2;
  gland.position.z = barrelLen - 0.03;
  barrelPivot.add(gland);

  // Rear clevis cap
  const clevisA = new THREE.Mesh(
    new THREE.CylinderGeometry(barrelRadius * 1.15, barrelRadius * 1.15, barrelRadius * 2.4, 12),
    darkMat
  );
  clevisA.rotation.z = Math.PI / 2;
  barrelPivot.add(clevisA);

  const rodPivot = new THREE.Group();
  cylGroup.add(rodPivot);

  const rod = new THREE.Mesh(
    new THREE.CylinderGeometry(rodRadius, rodRadius, rodLen, 14),
    chromeMat
  );
  rod.rotation.x = Math.PI / 2;
  rod.position.z = rodLen * 0.5;
  rodPivot.add(rod);

  const clevisB = new THREE.Mesh(
    new THREE.CylinderGeometry(barrelRadius * 0.95, barrelRadius * 0.95, barrelRadius * 2.1, 12),
    darkMat
  );
  clevisB.rotation.z = Math.PI / 2;
  rodPivot.add(clevisB);

  const _wA = new THREE.Vector3();
  const _wB = new THREE.Vector3();
  const _lA = new THREE.Vector3();
  const _lB = new THREE.Vector3();

  function update() {
    if (!anchorAParent.visible || !anchorBParent.visible) {
      cylGroup.visible = false;
      return;
    }
    cylGroup.visible = true;
    nodeA.getWorldPosition(_wA);
    nodeB.getWorldPosition(_wB);
    _lA.copy(_wA);
    _lB.copy(_wB);
    cylGroup.worldToLocal(_lA);
    cylGroup.worldToLocal(_lB);

    barrelPivot.position.copy(_lA);
    rodPivot.position.copy(_lB);
    barrelPivot.lookAt(_wB);
    rodPivot.lookAt(_wA);
  }

  return { group: cylGroup, update };
}

function makePinBoss(radius, width, mat, bushingMat) {
  const g = new THREE.Group();
  const outer = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 16), mat);
  outer.rotation.z = Math.PI / 2;
  g.add(outer);
  if (bushingMat) {
    const inner = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.54, radius * 0.54, width + 0.04, 14),
      bushingMat
    );
    inner.rotation.z = Math.PI / 2;
    g.add(inner);
  }
  return g;
}

function makeHose(points, radius, mat) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
  return new THREE.Mesh(new THREE.TubeGeometry(curve, 18, radius, 7, false), mat);
}

export function createExcavator3D() {
  const root = new THREE.Group();
  root.scale.setScalar(1.24);

  const paintMaps = paintedSteelMaps('#f2b518', 'excavator-yellow');
  const darkPaintMaps = paintedSteelMaps('#272d35', 'excavator-charcoal');
  const ironMaps = castMetalMaps('#2d333b', 'excavator-iron');
  const steelMaps = brushedMetalMaps('#8a929e', 'excavator-steel');

  const yellow = pbrMat('#ffffff', {
    map: paintMaps.map,
    roughnessMap: paintMaps.roughnessMap,
    roughness: 0.42,
    metalness: 0.22,
    envMapIntensity: 1.15
  });
  const yellowSideMat = pbrMat('#ffffff', {
    map: excavatorSideTexture(),
    roughnessMap: paintMaps.roughnessMap,
    roughness: 0.38,
    metalness: 0.2,
    envMapIntensity: 1.1
  });
  const dark = pbrMat('#ffffff', {
    map: darkPaintMaps.map,
    roughnessMap: darkPaintMaps.roughnessMap,
    roughness: 0.58,
    metalness: 0.42
  });
  const trackSteel = pbrMat('#22262c', {
    map: ironMaps.map,
    bumpMap: ironMaps.bumpMap,
    bumpScale: 0.03,
    roughness: 0.68,
    metalness: 0.55
  });
  const steel = pbrMat('#ffffff', {
    map: steelMaps.map,
    bumpMap: steelMaps.bumpMap,
    bumpScale: 0.015,
    roughness: 0.38,
    metalness: 0.72,
    envMapIntensity: 1.25
  });
  const bucketSteel = pbrMat('#3d434c', {
    map: ironMaps.map,
    bumpMap: ironMaps.bumpMap,
    bumpScale: 0.04,
    roughness: 0.56,
    metalness: 0.62
  });
  const bronze = pbrMat('#b88946', { roughness: 0.32, metalness: 0.8 });
  const chrome = pbrMat('#edf2f7', { roughness: 0.1, metalness: 0.96, envMapIntensity: 1.45 });
  const hoseMat = pbrMat('#15171a', { roughness: 0.78, metalness: 0.08 });
  const seatMat = pbrMat('#2e3136', { roughness: 0.86, metalness: 0.04 });
  const cwMat = pbrMat('#ffffff', {
    map: counterweightTexture(),
    bumpMap: ironMaps.bumpMap,
    bumpScale: 0.025,
    roughness: 0.5,
    metalness: 0.36
  });
  const glass = new THREE.MeshPhysicalMaterial({
    color: '#88c9ed',
    roughness: 0.08,
    metalness: 0.06,
    transparent: true,
    opacity: 0.38,
    reflectivity: 0.9,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    depthWrite: false
  });
  const lightLensMat = pbrMat('#fff6c9', {
    emissive: '#ffe685',
    emissiveIntensity: 0.85,
    roughness: 0.18,
    metalness: 0.05
  });
  const beaconMat = pbrMat('#ff9f1c', {
    emissive: '#ff8a00',
    emissiveIntensity: 0.95,
    roughness: 0.2,
    transparent: true,
    opacity: 0.9
  });

  const bounce = new THREE.Group();
  root.add(bounce);

  /* =========================================================================
     1. UNDERCARRIAGE & STEEL GROUSER TRACKS
     ========================================================================= */
  const tracks = new THREE.Group();
  const trackX = 0.84;
  const trackHalfLen = 1.18;
  const wheelR = 0.24;
  const trackCenterY = 0.29;
  const trackW = 0.48;

  for (const side of [-1, 1]) {
    const sideG = new THREE.Group();
    sideG.position.x = side * trackX;

    // Beveled side track frame beam
    const frameGeo = createBeveledBox(0.32, 0.26, trackHalfLen * 2 - 0.1, 0.05, 0.025);
    const frame = new THREE.Mesh(frameGeo, dark);
    frame.position.set(0, trackCenterY, 0);
    sideG.add(frame);

    // Rock guard skirt along lower frame edge
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.07, trackHalfLen * 1.48), trackSteel);
    guard.position.set(0, trackCenterY - 0.12, 0);
    sideG.add(guard);

    // Front idler wheel (smooth rim)
    const idler = new THREE.Mesh(new THREE.CylinderGeometry(wheelR, wheelR, 0.34, 22), trackSteel);
    idler.rotation.z = Math.PI / 2;
    idler.position.set(0, trackCenterY, trackHalfLen);
    sideG.add(idler);
    const idlerHub = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.39, 14), steel);
    idlerHub.rotation.z = Math.PI / 2;
    idlerHub.position.set(0, trackCenterY, trackHalfLen);
    sideG.add(idlerHub);

    // Rear final drive sprocket with forged teeth
    const sprocketG = new THREE.Group();
    sprocketG.position.set(0, trackCenterY, -trackHalfLen);
    const sprocketCore = new THREE.Mesh(new THREE.CylinderGeometry(wheelR - 0.01, wheelR - 0.01, 0.32, 20), trackSteel);
    sprocketCore.rotation.z = Math.PI / 2;
    sprocketG.add(sprocketCore);
    const finalDrive = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.42, 16), yellow);
    finalDrive.rotation.z = Math.PI / 2;
    sprocketG.add(finalDrive);
    for (let t = 0; t < 12; t++) {
      const ang = (t / 12) * Math.PI * 2;
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.055), steel);
      tooth.position.set(0, Math.sin(ang) * wheelR, Math.cos(ang) * wheelR);
      tooth.rotation.x = -ang;
      sprocketG.add(tooth);
    }
    sideG.add(sprocketG);

    // 6 bottom track rollers
    for (let i = 0; i < 6; i++) {
      const rz = -0.82 + i * 0.33;
      const roller = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.38, 12), steel);
      roller.rotation.z = Math.PI / 2;
      roller.position.set(0, 0.125, rz);
      sideG.add(roller);
    }

    // 2 upper carrier rollers
    for (const rz of [-0.46, 0.46]) {
      const cr = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.36, 12), steel);
      cr.rotation.z = Math.PI / 2;
      cr.position.set(0, 0.47, rz);
      sideG.add(cr);
    }

    // Continuous stadium loop of individual steel grouser track pads!
    const padR = wheelR + 0.03;
    const straightLen = trackHalfLen * 2;
    const arcLen = Math.PI * padR;
    const perimeter = straightLen * 2 + arcLen * 2;
    const padCount = 30;
    const padBaseGeo = new THREE.BoxGeometry(trackW, 0.042, 0.18);
    const grouserGeo = new THREE.BoxGeometry(trackW - 0.02, 0.036, 0.045);

    for (let p = 0; p < padCount; p++) {
      let s = (p / padCount) * perimeter;
      let py = 0;
      let pz = 0;
      let rx = 0;
      if (s < straightLen) {
        pz = -trackHalfLen + s;
        py = trackCenterY + padR;
        rx = 0;
      } else if (s < straightLen + arcLen) {
        const a = (s - straightLen) / padR;
        pz = trackHalfLen + Math.sin(a) * padR;
        py = trackCenterY + Math.cos(a) * padR;
        rx = a;
      } else if (s < straightLen * 2 + arcLen) {
        pz = trackHalfLen - (s - straightLen - arcLen);
        py = trackCenterY - padR;
        rx = Math.PI;
      } else {
        const a = (s - straightLen * 2 - arcLen) / padR;
        pz = -trackHalfLen - Math.sin(a) * padR;
        py = trackCenterY - Math.cos(a) * padR;
        rx = Math.PI + a;
      }
      const padG = new THREE.Group();
      padG.position.set(0, py, pz);
      padG.rotation.x = rx;
      const plate = new THREE.Mesh(padBaseGeo, trackSteel);
      const ridge = new THREE.Mesh(grouserGeo, dark);
      ridge.position.set(0, 0.032, 0);
      padG.add(plate, ridge);
      sideG.add(padG);
    }

    tracks.add(sideG);
  }

  // Heavy X-frame carbody connecting both tracks
  const carbody = new THREE.Mesh(createBeveledBox(1.48, 0.22, 0.88, 0.06, 0.025), dark);
  carbody.position.set(0, 0.42, 0);
  tracks.add(carbody);
  for (const ang of [0.58, -0.58]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.18, 0.28), trackSteel);
    leg.position.set(0, 0.34, 0);
    leg.rotation.y = ang;
    tracks.add(leg);
  }

  // Machined slew ring bearing gear on top of undercarriage
  const slewRing = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.65, 0.18, 28), steel);
  slewRing.position.set(0, 0.6, 0);
  tracks.add(slewRing);
  const slewSeal = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.035, 8, 28), dark);
  slewSeal.rotation.x = Math.PI / 2;
  slewSeal.position.set(0, 0.67, 0);
  tracks.add(slewSeal);
  shadows(tracks);

  /* =========================================================================
     2. ROTATING UPPER HOUSE & DETAILED CAB
     ========================================================================= */
  const house = new THREE.Group();
  house.position.y = 0.68;
  bounce.add(tracks);
  bounce.add(house);

  const cab = new THREE.Group();

  // Lower deck chassis plate
  const deck = new THREE.Mesh(createBeveledBox(1.66, 0.18, 2.08, 0.09, 0.028), dark);
  deck.position.set(0, 0.11, -0.05);
  cab.add(deck);

  // Rear engine hood body with rounded profile & side louvers decal
  const hoodShape = new THREE.Shape();
  hoodShape.moveTo(-0.98, 0.2);
  hoodShape.lineTo(0.32, 0.2);
  hoodShape.lineTo(0.32, 0.72);
  hoodShape.quadraticCurveTo(0.28, 0.88, 0.1, 0.89);
  hoodShape.lineTo(-0.78, 0.89);
  hoodShape.quadraticCurveTo(-0.98, 0.86, -1.0, 0.68);
  hoodShape.lineTo(-1.0, 0.22);
  const hood = new THREE.Mesh(extrudeSideProfile(hoodShape, 1.56, 0.04, 3), yellow);
  cab.add(hood);

  // Crisp side decal panels on left & right of upper house
  const decalGeo = new THREE.PlaneGeometry(1.18, 0.56);
  for (const side of [-1, 1]) {
    const decal = new THREE.Mesh(decalGeo, yellowSideMat);
    decal.position.set(side * 0.79, 0.54, -0.34);
    decal.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
    cab.add(decal);
  }

  // Right-side hydraulic tank / step deck beside boom mount
  const toolBox = new THREE.Mesh(createBeveledBox(0.58, 0.42, 0.96, 0.05, 0.02), yellow);
  toolBox.position.set(0.52, 0.42, 0.52);
  cab.add(toolBox);

  // Non-slip foot step & handrail on right side
  const stepPlate = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.44), dark);
  stepPlate.position.set(0.88, 0.22, 0.55);
  cab.add(stepPlate);
  const grabRail = makeHose(
    [[0.78, 0.68, 0.32], [0.88, 0.82, 0.32], [0.88, 1.04, 0.32], [0.76, 1.06, 0.32]],
    0.022,
    dark
  );
  cab.add(grabRail);

  // Exhaust stack with bent rain-tip & heat shield behind cab
  const exhaustBase = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.28, 14), dark);
  exhaustBase.position.set(0.28, 0.98, -0.62);
  cab.add(exhaustBase);
  const stackPipe = makeHose(
    [[0.28, 1.08, -0.62], [0.28, 1.48, -0.62], [0.28, 1.56, -0.74]],
    0.058,
    chrome
  );
  cab.add(stackPipe);

  // Air intake pre-cleaner dome
  const airStem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.2, 12), dark);
  airStem.position.set(-0.34, 0.98, -0.66);
  cab.add(airStem);
  const airCap = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.1, 0.1, 14), dark);
  airCap.position.set(-0.34, 1.1, -0.66);
  cab.add(airCap);

  // Operator Cab shell (positioned on left side x = -0.34, classic excavator layout)
  const cabX = -0.36;
  const cabFloor = new THREE.Mesh(createBeveledBox(0.84, 0.12, 1.24, 0.04, 0.018), dark);
  cabFloor.position.set(cabX, 0.26, 0.38);
  cab.add(cabFloor);

  // Lower cab door panel
  const cabLower = new THREE.Mesh(createBeveledBox(0.82, 0.42, 1.2, 0.05, 0.022), yellow);
  cabLower.position.set(cabX, 0.49, 0.38);
  cab.add(cabLower);

  // Interior operator seat (cushion + angled backrest + armrests + headrest)
  const seatBase = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.18, 12), dark);
  seatBase.position.set(cabX, 0.62, 0.22);
  cab.add(seatBase);
  const seatCushion = new THREE.Mesh(createBeveledBox(0.38, 0.1, 0.38, 0.03, 0.015), seatMat);
  seatCushion.position.set(cabX, 0.72, 0.24);
  cab.add(seatCushion);
  const seatBack = new THREE.Mesh(createBeveledBox(0.36, 0.46, 0.09, 0.03, 0.015), seatMat);
  seatBack.position.set(cabX, 0.96, 0.06);
  seatBack.rotation.x = -0.16;
  cab.add(seatBack);
  const headrest = new THREE.Mesh(createBeveledBox(0.24, 0.14, 0.08, 0.03, 0.012), seatMat);
  headrest.position.set(cabX, 1.24, 0.01);
  cab.add(headrest);

  // Dual joystick control consoles
  for (const jx of [-0.22, 0.22]) {
    const consoleBox = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.22, 0.26), dark);
    consoleBox.position.set(cabX + jx, 0.74, 0.42);
    cab.add(consoleBox);
    const stickRod = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.19, 8), steel);
    stickRod.position.set(cabX + jx, 0.91, 0.48);
    stickRod.rotation.x = 0.2;
    cab.add(stickRod);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), yellow);
    knob.position.set(cabX + jx, 1.0, 0.5);
    cab.add(knob);
  }

  // ROPS cab pillars (slim beveled dark steel corner posts)
  const pillarCoords = [
    [cabX - 0.36, 1.08, 0.88, -0.16],
    [cabX + 0.36, 1.08, 0.88, -0.16],
    [cabX - 0.36, 1.08, -0.16, 0.04],
    [cabX + 0.36, 1.08, -0.16, 0.04]
  ];
  for (const [px, py, pz, tilt] of pillarCoords) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.9, 0.08), dark);
    p.position.set(px, py, pz);
    p.rotation.x = tilt;
    cab.add(p);
  }

  // Cab roof canopy with front sun visor & overhead skylight
  const roof = new THREE.Mesh(createBeveledBox(0.88, 0.11, 1.24, 0.06, 0.025), yellow);
  roof.position.set(cabX, 1.5, 0.34);
  cab.add(roof);
  const visor = new THREE.Mesh(createBeveledBox(0.86, 0.055, 0.24, 0.02, 0.01), dark);
  visor.position.set(cabX, 1.48, 0.98);
  visor.rotation.x = 0.22;
  cab.add(visor);

  // Rotating amber safety beacon on roof
  const beaconBase = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 0.05, 12), dark);
  beaconBase.position.set(cabX - 0.22, 1.58, -0.04);
  cab.add(beaconBase);
  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.056, 0.11, 14), beaconMat);
  beacon.position.set(cabX - 0.22, 1.66, -0.04);
  cab.add(beacon);

  // Dual cab roof LED worklights
  for (const lx of [-0.26, 0.26]) {
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.09), dark);
    housing.position.set(cabX + lx, 1.54, 0.94);
    cab.add(housing);
    const lens = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.055), lightLensMat);
    lens.position.set(cabX + lx, 1.54, 0.988);
    cab.add(lens);
  }

  // Tinted physical glass windows + wiper blade
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.78, 0.03), glass);
  windshield.position.set(cabX, 1.07, 0.88);
  windshield.rotation.x = -0.16;
  cab.add(windshield);
  const wiper = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.56, 0.02), dark);
  wiper.position.set(cabX - 0.06, 1.06, 0.91);
  wiper.rotation.x = -0.16;
  wiper.rotation.z = -0.25;
  cab.add(wiper);

  for (const sx of [-0.38, 0.38]) {
    const sideWin = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.72, 0.92), glass);
    sideWin.position.set(cabX + sx, 1.07, 0.36);
    cab.add(sideWin);
  }
  const rearWin = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.7, 0.03), glass);
  rearWin.position.set(cabX, 1.07, -0.16);
  cab.add(rearWin);

  // Side-view mirror on front-left corner
  const mirrorArm = makeHose([[cabX - 0.41, 1.32, 0.78], [cabX - 0.58, 1.32, 0.86], [cabX - 0.58, 1.16, 0.86]], 0.014, dark);
  cab.add(mirrorArm);
  const mirrorHead = new THREE.Mesh(createBeveledBox(0.06, 0.24, 0.14, 0.02, 0.01), dark);
  mirrorHead.position.set(cabX - 0.58, 1.14, 0.86);
  cab.add(mirrorHead);

  // Boom mounting ears welded onto house frame
  const boomMountBase = new THREE.Group();
  boomMountBase.position.set(0.28, 0.62, 0.42);
  for (const ex of [-0.19, 0.19]) {
    const ear = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.44, 0.54), yellow);
    ear.position.set(ex, 0.08, 0);
    boomMountBase.add(ear);
  }
  cab.add(boomMountBase);

  shadows(cab);

  /* =========================================================================
     3. HEAVY CURVED CAST COUNTERWEIGHT
     ========================================================================= */
  const counterweight = new THREE.Group();
  const cwBody = new THREE.Mesh(createBeveledBox(1.66, 0.88, 0.58, 0.16, 0.045, 3), dark);
  cwBody.position.set(0, 0.52, -1.16);
  counterweight.add(cwBody);

  // Crisp flat rear hazard decal plane (proper 0..1 UVs, zero bevel wrap)
  const cwRearDecal = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 0.72), cwMat);
  cwRearDecal.position.set(0, 0.52, -1.455);
  cwRearDecal.rotation.y = Math.PI;
  counterweight.add(cwRearDecal);

  // Curved top lip cap
  const cwCap = new THREE.Mesh(createBeveledBox(1.56, 0.14, 0.46, 0.12, 0.025), yellow);
  cwCap.position.set(0, 0.94, -1.14);
  counterweight.add(cwCap);

  // Forged lifting-eye lugs on top of counterweight
  for (const lx of [-0.52, 0.52]) {
    const lug = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.02, 8, 14), steel);
    lug.position.set(lx, 1.02, -1.1);
    counterweight.add(lug);
  }
  shadows(counterweight);

  /* =========================================================================
     4. CURVED GOOSE-NECK BOOM + WORKLIGHT + HYDRAULIC HOSES
     ========================================================================= */
  const boomPivot = new THREE.Group();
  boomPivot.position.set(0.28, 0.68, 0.46);

  const boom = new THREE.Group();
  // Iconic curved goose-neck boom silhouette drawn in (z, y) coords!
  const boomShape = new THREE.Shape();
  boomShape.moveTo(-0.14, -0.18);
  boomShape.lineTo(0.88, 0.96);
  boomShape.quadraticCurveTo(1.18, 1.3, 1.62, 1.38);
  boomShape.lineTo(2.48, 1.48);
  boomShape.lineTo(2.48, 1.24);
  boomShape.lineTo(1.58, 1.06);
  boomShape.quadraticCurveTo(1.22, 0.98, 0.98, 0.72);
  boomShape.lineTo(0.18, -0.2);
  boomShape.closePath();
  const boomGeo = extrudeSideProfile(boomShape, 0.34, 0.028, 2);
  const boomMesh = new THREE.Mesh(boomGeo, yellow);
  boom.add(boomMesh);

  // Boom pivot pin bosses & bronze bushings
  const boomBaseBoss = makePinBoss(0.13, 0.42, dark, bronze);
  boomBaseBoss.position.set(0, 0, 0);
  boom.add(boomBaseBoss);
  const boomTipBoss = makePinBoss(0.11, 0.4, dark, bronze);
  boomTipBoss.position.set(0, 1.36, 2.42);
  boom.add(boomTipBoss);

  // Mid-boom welded bracket for lift cylinders & stick cylinder
  const liftBracket = makePinBoss(0.08, 0.56, yellow, dark);
  liftBracket.position.set(0, 1.02, 1.05);
  boom.add(liftBracket);
  const stickMountEar = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.24, 0.26), dark);
  stickMountEar.position.set(0, 1.44, 1.18);
  boom.add(stickMountEar);

  // Side LED worklight on boom
  const boomLight = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.09, 0.12), dark);
  boomLight.position.set(-0.22, 1.14, 1.32);
  boom.add(boomLight);
  const boomLens = new THREE.Mesh(new THREE.PlaneGeometry(0.075, 0.06), lightLensMat);
  boomLens.position.set(-0.22, 1.14, 1.385);
  boom.add(boomLens);

  // Rigid/flexible hydraulic hoses routed neatly along both sides of the boom
  for (const sx of [-0.19, 0.19]) {
    boom.add(
      makeHose(
        [[sx, 0.24, 0.16], [sx, 0.92, 0.8], [sx, 1.28, 1.24], [sx, 1.42, 1.88], [sx, 1.38, 2.28]],
        0.022,
        hoseMat
      )
    );
  }
  shadows(boom);

  /* =========================================================================
     5. TAPERED DIPPER STICK + HOSES
     ========================================================================= */
  const stickPivot = new THREE.Group();
  stickPivot.position.set(0, 1.36, 2.42);

  const stick = new THREE.Group();
  const stickShape = new THREE.Shape();
  stickShape.moveTo(-0.24, 0.34);
  stickShape.lineTo(0.26, 0.38);
  stickShape.lineTo(0.32, 0.05);
  stickShape.lineTo(0.18, -1.52);
  stickShape.lineTo(-0.08, -1.52);
  stickShape.lineTo(-0.2, 0.02);
  stickShape.closePath();
  const stickGeo = extrudeSideProfile(stickShape, 0.26, 0.024, 2);
  const stickMesh = new THREE.Mesh(stickGeo, yellow);
  stick.add(stickMesh);

  const stickTopBoss = makePinBoss(0.095, 0.34, dark, bronze);
  stickTopBoss.position.set(0, 0, 0);
  stick.add(stickTopBoss);
  const stickTipBoss = makePinBoss(0.085, 0.32, dark, bronze);
  stickTipBoss.position.set(0, -1.48, 0.05);
  stick.add(stickTipBoss);

  // Welded bracket for bucket curl cylinder
  const bucketCylEar = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.2, 0.2), dark);
  bucketCylEar.position.set(0, -0.05, 0.3);
  stick.add(bucketCylEar);

  // Flexible hydraulic hoses hugging stick cleanly
  for (const sx of [-0.145, 0.145]) {
    stick.add(
      makeHose(
        [[sx, 0.1, -0.14], [sx, 0.18, 0.08], [sx, -0.45, 0.2], [sx, -1.18, 0.14]],
        0.017,
        hoseMat
      )
    );
  }
  shadows(stick);

  /* =========================================================================
     6. HEAVY-DUTY CURVED TOOTHED DIGGING BUCKET + LINKAGE
     ========================================================================= */
  const bucketPivot = new THREE.Group();
  bucketPivot.position.set(0, -1.48, 0.05);

  const bucket = new THREE.Group();
  // Curved scoop shell using ExtrudeGeometry for side cheeks + thick curved bottom!
  const shellShape = new THREE.Shape();
  shellShape.moveTo(-0.18, 0.16);
  shellShape.lineTo(0.24, 0.14);
  shellShape.lineTo(0.28, -0.16);
  shellShape.quadraticCurveTo(0.18, -0.56, -0.26, -0.64);
  shellShape.lineTo(-0.62, -0.56);
  shellShape.lineTo(-0.56, -0.44);
  shellShape.lineTo(-0.22, -0.49);
  shellShape.quadraticCurveTo(0.06, -0.43, 0.08, -0.16);
  shellShape.lineTo(-0.18, 0.02);
  shellShape.closePath();

  const bucketW = 0.86;
  const shellGeo = extrudeSideProfile(shellShape, bucketW, 0.016, 2);
  const shell = new THREE.Mesh(shellGeo, bucketSteel);
  bucket.add(shell);

  // Side cheek wear plates
  const cheekShape = new THREE.Shape();
  cheekShape.moveTo(-0.18, 0.16);
  cheekShape.lineTo(0.24, 0.14);
  cheekShape.lineTo(0.22, -0.2);
  cheekShape.quadraticCurveTo(0.12, -0.52, -0.24, -0.58);
  cheekShape.lineTo(-0.58, -0.5);
  cheekShape.lineTo(-0.18, -0.05);
  cheekShape.closePath();
  for (const sx of [-bucketW / 2 - 0.01, bucketW / 2 + 0.01]) {
    const cheek = new THREE.Mesh(extrudeSideProfile(cheekShape, 0.055, 0.008, 1), dark);
    cheek.position.x = sx;
    bucket.add(cheek);
  }

  // Bucket hinge mounting ears & H-linkage bars
  const bktBoss = makePinBoss(0.08, 0.36, dark, bronze);
  bktBoss.position.set(0, 0.04, 0.02);
  bucket.add(bktBoss);
  const linkEar = makePinBoss(0.065, 0.28, yellow, dark);
  linkEar.position.set(0, 0.12, 0.28);
  bucket.add(linkEar);

  // Reinforced cutting edge lip bar + 5 forged tapered bucket teeth
  const lipBar = new THREE.Mesh(new THREE.BoxGeometry(bucketW + 0.06, 0.075, 0.16), dark);
  lipBar.position.set(0, -0.51, -0.58);
  lipBar.rotation.x = 0.16;
  bucket.add(lipBar);

  for (let i = 0; i < 5; i++) {
    const tx = -0.32 + i * 0.16;
    const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.046, 0.22, 4), steel);
    tooth.rotation.x = -Math.PI * 0.44;
    tooth.rotation.y = Math.PI / 4;
    tooth.position.set(tx, -0.55, -0.72);
    bucket.add(tooth);
  }

  // Sculpted dirt & boulder load nestled inside the bucket when carrying
  const load = new THREE.Group();
  const dirtMat = pbrMat('#936031', { roughness: 0.94, metalness: 0.02 });
  const rockMat = pbrMat('#7c766d', { roughness: 0.9, metalness: 0.05 });
  const mainDirt = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 10), dirtMat);
  mainDirt.scale.set(1.18, 0.72, 1.05);
  mainDirt.position.set(0, -0.26, -0.22);
  load.add(mainDirt);
  for (const [rx, ry, rz, rs] of [[-0.22, -0.18, -0.28, 0.12], [0.18, -0.12, -0.18, 0.1], [0.02, -0.06, -0.32, 0.095]]) {
    const r = new THREE.Mesh(new THREE.DodecahedronGeometry(rs, 0), rockMat);
    r.position.set(rx, ry, rz);
    r.rotation.set(rx * 5, rz * 7, ry * 3);
    load.add(r);
  }
  load.visible = false;
  bucket.add(load);
  shadows(bucket);

  // Assemble hierarchy
  house.add(cab);
  house.add(counterweight);
  house.add(boomPivot);
  boomPivot.add(boom);
  boom.add(stickPivot);
  stickPivot.add(stick);
  stick.add(bucketPivot);
  bucketPivot.add(bucket);

  // Dynamic telescoping hydraulic cylinders!
  const hydCyls = [
    // Left & right main boom lift cylinders
    createHydraulicCylinder(
      house,
      cab, new THREE.Vector3(0.06, 0.44, 0.86),
      boom, new THREE.Vector3(-0.24, 1.02, 1.05),
      { barrelRadius: 0.056, barrelLen: 0.94, rodLen: 0.96, barrelMat: yellow, chromeMat: chrome, darkMat: dark }
    ),
    createHydraulicCylinder(
      house,
      cab, new THREE.Vector3(0.5, 0.44, 0.86),
      boom, new THREE.Vector3(0.24, 1.02, 1.05),
      { barrelRadius: 0.056, barrelLen: 0.94, rodLen: 0.96, barrelMat: yellow, chromeMat: chrome, darkMat: dark }
    ),
    // Stick (dipper crowd) cylinder on top of boom
    createHydraulicCylinder(
      boom,
      boom, new THREE.Vector3(0, 1.48, 1.2),
      stick, new THREE.Vector3(0, 0.34, -0.06),
      { barrelRadius: 0.052, barrelLen: 0.86, rodLen: 0.88, barrelMat: yellow, chromeMat: chrome, darkMat: dark }
    ),
    // Bucket curl cylinder along front/back of stick
    createHydraulicCylinder(
      stick,
      stick, new THREE.Vector3(0, -0.04, 0.32),
      bucket, new THREE.Vector3(0, 0.12, 0.28),
      { barrelRadius: 0.046, barrelLen: 0.86, rodLen: 0.88, barrelMat: yellow, chromeMat: chrome, darkMat: dark }
    )
  ];

  // Ghosts for build quiz mode
  const groups = { tracks, cab, counterweight, boom, stick, bucket };
  const ghosts = {};
  PART_IDS.forEach((id) => {
    const g = groups[id].clone();
    g.traverse((child) => {
      if (child.isMesh) {
        child.material = makeGhostMat();
        child.castShadow = false;
        child.receiveShadow = false;
      }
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
    // Smooth target vs current hydraulic positions
    targetSwing: 0,
    targetBoom: 0.38,
    targetStick: 0.42,
    targetBucket: 0.15,
    swing: 0,
    boom: 0.38,
    stick: 0.42,
    bucket: 0.15,
    load: 0,
    bounceAge: 99,
    idleVib: 0,
    beaconAngle: 0,
    snapAges: {}
  };

  function applyPose() {
    house.rotation.y = state.swing;
    // Lower boom value = reaching lower/forward; higher = lifted proudly
    boomPivot.rotation.x = 0.22 - state.boom * 0.92;
    // Higher stick value = curled closer; lower = extended forward
    stickPivot.rotation.x = -0.35 + state.stick * 1.15;
    // Bucket curl rotation
    bucketPivot.rotation.x = -0.35 + state.bucket * 1.45;
    load.visible = state.load > 0.05;
    const loadScale = 0.75 + Math.min(1, state.load) * 0.35;
    load.scale.setScalar(loadScale);

    root.updateMatrixWorld(true);
    for (const c of hydCyls) c.update();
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
    if (opts.justPlacedId && groups[opts.justPlacedId]) {
      state.snapAges[opts.justPlacedId] = 0;
    }
    applyPose();
  }

  function setPose(next, immediate = false) {
    if (typeof next.swing === 'number') state.targetSwing = Math.max(-1.4, Math.min(1.4, next.swing));
    if (typeof next.boom === 'number') state.targetBoom = Math.max(0, Math.min(1, next.boom));
    if (typeof next.stick === 'number') state.targetStick = Math.max(0, Math.min(1, next.stick));
    if (typeof next.bucket === 'number') state.targetBucket = Math.max(-0.35, Math.min(1.1, next.bucket));
    if (immediate) {
      state.swing = state.targetSwing;
      state.boom = state.targetBoom;
      state.stick = state.targetStick;
      state.bucket = state.targetBucket;
    }
    applyPose();
  }

  function setBucketLoad(amount) {
    state.load = Math.max(0, Math.min(1, amount));
    applyPose();
  }

  function setIdleVibration(amount) {
    state.idleVib = Math.max(0, Math.min(1, amount));
  }

  function triggerBounce() {
    state.bounceAge = 0;
  }

  function getPartFocusWorld(partId, targetVec = new THREE.Vector3()) {
    const g = groups[partId] || root;
    g.updateMatrixWorld(true);
    return g.getWorldPosition(targetVec);
  }

  function getBucketTipWorld(targetVec = new THREE.Vector3()) {
    bucket.updateMatrixWorld(true);
    targetVec.set(0, -0.5, -0.52);
    return bucket.localToWorld(targetVec);
  }

  function getExhaustTipWorld(targetVec = new THREE.Vector3()) {
    cab.updateMatrixWorld(true);
    targetVec.set(0.28, 1.56, -0.74);
    return cab.localToWorld(targetVec);
  }

  function update(dt, elapsed) {
    // Smooth 60fps exponential damping for all hydraulic joints
    state.swing = damp(state.swing, state.targetSwing, 8.5, dt);
    state.boom = damp(state.boom, state.targetBoom, 8.0, dt);
    state.stick = damp(state.stick, state.targetStick, 8.5, dt);
    state.bucket = damp(state.bucket, state.targetBucket, 9.5, dt);

    // Subtle diesel engine idle tremble when assembled & running
    const vib = state.idleVib * 0.008;
    house.position.y = 0.68 + Math.sin(elapsed * 38) * vib;

    // Beacon pulse
    const bPulse = 0.55 + 0.45 * Math.sin(elapsed * 6.5);
    beaconMat.emissiveIntensity = 0.5 + bPulse * 1.1;

    // Part snap-in spring scale pop
    PART_IDS.forEach((id) => {
      if (state.snapAges[id] !== undefined) {
        state.snapAges[id] += dt;
        const p = Math.min(1, state.snapAges[id] / 0.42);
        const overshoot = p < 1 ? 1 + Math.sin(p * Math.PI) * 0.14 * (1 - p * 0.5) : 1;
        groups[id].scale.setScalar(overshoot);
        if (p >= 1) {
          groups[id].scale.setScalar(1);
          delete state.snapAges[id];
        }
      }
    });

    // Ghost pulse highlight
    PART_IDS.forEach((id) => {
      if (!ghosts[id].visible) return;
      ghosts[id].traverse((child) => {
        if (!child.isMesh || !child.material) return;
        if (id === state.targetId) {
          const pulse = 0.5 + 0.5 * Math.sin(elapsed * 5.2);
          child.material.color.set('#ffe047');
          child.material.emissive.set('#ffb703');
          child.material.emissiveIntensity = 0.4 + pulse * 0.6;
          child.material.opacity = 0.58 + pulse * 0.24;
        } else {
          child.material.color.set('#5ecbff');
          child.material.emissive.set('#3bb5ff');
          child.material.emissiveIntensity = 0.25;
          child.material.opacity = 0.36;
        }
      });
    });

    // Joyful hop bounce
    if (state.bounceAge < 0.55) {
      state.bounceAge += dt;
      const p = Math.min(1, state.bounceAge / 0.55);
      bounce.position.y = Math.sin(p * Math.PI) * 0.2;
    } else {
      bounce.position.y = 0;
    }

    applyPose();
  }

  applyPose();
  setPlacedParts([], { showGhosts: true });

  return {
    root,
    state,
    setPlacedParts,
    setPose,
    setBucketLoad,
    setIdleVibration,
    triggerBounce,
    getPartFocusWorld,
    getBucketTipWorld,
    getExhaustTipWorld,
    update
  };
}

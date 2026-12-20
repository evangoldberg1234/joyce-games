/* Realistic PBR 3D cutaway turbocharged inline-4 engine on a rolling shop stand.
   Parts order: block, pistons, head, intake, turbo, alternator, exhaust.
   True slider-crank kinematics (firing order 1-3-4-2), scrolling ribbed serpentine belt,
   spinning twin cam gears, turbo impeller, exhaust header heat glow, and smooth damping. */
import * as THREE from '../../../avatar-universe/vendor/three.module.min.js';
import {
  pbrMat,
  damp,
  createBeveledBox,
  castMetalMaps,
  brushedMetalMaps,
  pleatedFilterTexture,
  ribbedBeltTexture,
  valveCoverTexture
} from '../../shared/pbr3d.js';

export const PART_IDS = ['block', 'pistons', 'head', 'intake', 'turbo', 'alternator', 'exhaust'];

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
    opacity: 0.5,
    depthWrite: false
  });
}

function makeTube(points, radius, mat, tubularSegs = 22, radialSegs = 12) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
  return new THREE.Mesh(new THREE.TubeGeometry(curve, tubularSegs, radius, radialSegs, false), mat);
}

/* Rolling red tubular-steel workshop engine stand (grounded at y = 0). */
function createEngineStand(redMat, darkMat, steelMat) {
  const stand = new THREE.Group();

  // Rear crossbar and caster legs extending forward under engine center
  const rearBar = new THREE.Mesh(createBeveledBox(0.14, 0.12, 1.38, 0.025, 0.012), redMat);
  rearBar.position.set(-1.38, 0.14, 0);
  stand.add(rearBar);

  for (const sz of [-0.58, 0.58]) {
    const leg = new THREE.Mesh(createBeveledBox(1.88, 0.1, 0.1, 0.02, 0.01), redMat);
    leg.position.set(-0.48, 0.14, sz);
    stand.add(leg);
    // Swivel caster wheel
    const fork = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.09), steelMat);
    fork.position.set(0.38, 0.09, sz);
    stand.add(fork);
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.055, 14), darkMat);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(0.38, 0.068, sz);
    stand.add(wheel);
  }
  for (const sz of [-0.64, 0.64]) {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.055, 14), darkMat);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(-1.38, 0.068, sz);
    stand.add(wheel);
  }

  // Angled upright main post
  const upright = new THREE.Mesh(createBeveledBox(0.13, 1.15, 0.13, 0.02, 0.012), redMat);
  upright.position.set(-1.26, 0.66, 0);
  upright.rotation.z = -0.15;
  stand.add(upright);

  // Diagonal gusset brace
  const brace = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.08, 0.08), redMat);
  brace.position.set(-1.08, 0.34, 0);
  brace.rotation.z = -0.78;
  stand.add(brace);

  // Rotating head collar + circular mounting plate
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.28, 16), darkMat);
  collar.rotation.z = Math.PI / 2;
  collar.position.set(-1.12, 1.08, 0);
  stand.add(collar);

  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.56, 10), steelMat);
  handle.position.set(-1.28, 1.24, 0);
  handle.rotation.z = 0.2;
  stand.add(handle);

  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.04, 18), darkMat);
  plate.rotation.z = Math.PI / 2;
  plate.position.set(-0.98, 1.08, 0);
  stand.add(plate);

  shadows(stand);
  return stand;
}

/* Grooved machined aluminum pulley wheel with spokes. */
function makePulley(radius, width, rimMat, hubMat, boltMat, spokeCount = 6) {
  const g = new THREE.Group();
  const outer = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 24), rimMat);
  outer.rotation.z = Math.PI / 2;
  g.add(outer);
  // Grooved lips
  for (const sx of [-width * 0.42, width * 0.42]) {
    const lip = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.05, radius * 1.05, 0.018, 24), rimMat);
    lip.rotation.z = Math.PI / 2;
    lip.position.x = sx;
    g.add(lip);
  }
  const recess = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.78, radius * 0.78, width + 0.01, 20), hubMat);
  recess.rotation.z = Math.PI / 2;
  g.add(recess);
  const center = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.3, radius * 0.3, width + 0.03, 14), boltMat);
  center.rotation.z = Math.PI / 2;
  g.add(center);
  for (let i = 0; i < spokeCount; i++) {
    const a = (i / spokeCount) * Math.PI * 2;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(width + 0.025, radius * 0.16, radius * 1.48), rimMat);
    spoke.rotation.x = a;
    g.add(spoke);
  }
  return g;
}

export function createEngine3D() {
  const root = new THREE.Group();
  root.scale.setScalar(1.38);

  const castIronMaps = castMetalMaps('#3e454e', 'eng-iron');
  const castAlumMaps = castMetalMaps('#b8c0ca', 'eng-alum-cast');
  const brushMaps = brushedMetalMaps('#d2d8e0', 'eng-brush');
  const beltTex = ribbedBeltTexture();

  const iron = pbrMat('#ffffff', {
    map: castIronMaps.map,
    bumpMap: castIronMaps.bumpMap,
    bumpScale: 0.025,
    roughness: 0.62,
    metalness: 0.58
  });
  const bronze = pbrMat('#b88946', { roughness: 0.34, metalness: 0.8 });
  const alum = pbrMat('#ffffff', {
    map: castAlumMaps.map,
    bumpMap: castAlumMaps.bumpMap,
    bumpScale: 0.014,
    roughness: 0.36,
    metalness: 0.78,
    envMapIntensity: 1.25
  });
  const polished = pbrMat('#f0f4f8', {
    map: brushMaps.map,
    roughness: 0.16,
    metalness: 0.94,
    envMapIntensity: 1.45
  });
  const chrome = pbrMat('#f5f8fc', {
    roughness: 0.1,
    metalness: 0.97,
    envMapIntensity: 1.5
  });
  const dark = pbrMat('#1f242b', { roughness: 0.56, metalness: 0.38 });
  const redStand = pbrMat('#c82424', { roughness: 0.38, metalness: 0.28 });
  const valveCoverRed = pbrMat('#ffffff', {
    map: valveCoverTexture(),
    roughness: 0.42,
    metalness: 0.26,
    envMapIntensity: 1.2
  });
  const siliconeBlue = pbrMat('#1d6fd6', { roughness: 0.44, metalness: 0.06 });
  const anodizedBlue = pbrMat('#2268d6', { roughness: 0.26, metalness: 0.75 });
  const oilFilterBlue = pbrMat('#1e57b8', { roughness: 0.34, metalness: 0.3 });
  const brass = pbrMat('#d2a24c', { roughness: 0.28, metalness: 0.85 });
  const copper = pbrMat('#c87137', { roughness: 0.32, metalness: 0.82 });
  const filterMat = pbrMat('#ffffff', { map: pleatedFilterTexture(), roughness: 0.82, metalness: 0.05 });
  const beltMat = pbrMat('#ffffff', { map: beltTex, roughness: 0.86, metalness: 0.04 });

  // Exhaust & turbine materials that smoothly glow warm cherry-orange when revving!
  const headerMat = pbrMat('#9ca3af', {
    map: castAlumMaps.map,
    roughness: 0.34,
    metalness: 0.82,
    emissive: '#ff4800',
    emissiveIntensity: 0
  });
  const turbineMat = pbrMat('#5a463a', {
    map: castIronMaps.map,
    bumpMap: castIronMaps.bumpMap,
    bumpScale: 0.03,
    roughness: 0.64,
    metalness: 0.68,
    emissive: '#ff5200',
    emissiveIntensity: 0
  });

  // Grounded engine stand (always visible so the engine never floats!)
  const stand = createEngineStand(redStand, dark, chrome);
  root.add(stand);

  // Engine assembly wrapper (torque-rocks around crankshaft axis X when revving!)
  const enginePivot = new THREE.Group();
  enginePivot.position.set(0, 1.08, 0);
  root.add(enginePivot);

  const bounce = new THREE.Group();
  enginePivot.add(bounce);

  // Engine layout constants
  const cylX = [-0.57, -0.19, 0.19, 0.57];
  const crankY = -0.26;
  const crankRadius = 0.11;
  const rodLen = 0.36;
  const phaseOffsets = [0, Math.PI, Math.PI, 0]; // true I4 firing order 1-3-4-2

  /* =========================================================================
     1. CAST-IRON ENGINE BLOCK (with front cutaway cylinder bores!)
     ========================================================================= */
  const block = new THREE.Group();

  // Rear block wall (solid cast iron behind cylinders)
  const rearWall = new THREE.Mesh(createBeveledBox(1.66, 0.72, 0.34, 0.04, 0.018), iron);
  rearWall.position.set(0, 0.08, -0.26);
  block.add(rearWall);

  // External cooling ribs along rear wall
  for (let r = 0; r < 5; r++) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.032, 0.05), iron);
    rib.position.set(0, -0.14 + r * 0.12, -0.44);
    block.add(rib);
  }
  // Brass freeze plugs along rear block wall
  for (const fx of [-0.46, 0, 0.46]) {
    const fp = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.03, 16), brass);
    fp.rotation.x = Math.PI / 2;
    fp.position.set(fx, 0.1, -0.435);
    block.add(fp);
  }

  // Left & right block end walls
  for (const sx of [-0.82, 0.82]) {
    const endWall = new THREE.Mesh(createBeveledBox(0.12, 0.76, 0.78, 0.03, 0.015), iron);
    endWall.position.set(sx, 0.08, -0.02);
    block.add(endWall);
  }

  // Cutaway semi-circular honed cylinder sleeves (back half solid, front +Z wide open toward camera!)
  const sleeveMat = pbrMat('#c8d1dc', { roughness: 0.22, metalness: 0.88 });
  for (const cx of cylX) {
    const sleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.162, 0.162, 0.56, 20, 1, true, Math.PI * 0.5, Math.PI),
      sleeveMat
    );
    sleeve.position.set(cx, 0.16, 0);
    sleeve.material.side = THREE.DoubleSide;
    block.add(sleeve);
  }

  // Upper deck flange rim with head stud bosses
  const deckBar = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.055, 0.48), alum);
  deckBar.position.set(0, 0.45, -0.18);
  block.add(deckBar);

  // Lower cutaway crankcase skirt & finned oil pan sump
  const sump = new THREE.Mesh(createBeveledBox(1.58, 0.24, 0.76, 0.05, 0.02), dark);
  sump.position.set(0, -0.48, 0);
  block.add(sump);
  for (let i = -3; i <= 3; i++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.04, 0.035), dark);
    fin.position.set(0, -0.61, i * 0.09);
    block.add(fin);
  }
  const drainPlug = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.05, 6), brass);
  drainPlug.rotation.z = Math.PI / 2;
  drainPlug.position.set(0.81, -0.52, 0.12);
  block.add(drainPlug);

  // Spin-on oil filter canister mounted near front-bottom
  const filterCan = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.24, 18), oilFilterBlue);
  filterCan.rotation.x = Math.PI / 2;
  filterCan.position.set(-0.56, -0.26, 0.48);
  block.add(filterCan);
  const filterRing = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.03, 18), chrome);
  filterRing.rotation.x = Math.PI / 2;
  filterRing.position.set(-0.56, -0.26, 0.37);
  block.add(filterRing);

  // Front timing cover flange plate (+X end)
  const frontCover = new THREE.Mesh(createBeveledBox(0.08, 0.72, 0.74, 0.04, 0.015), alum);
  frontCover.position.set(0.9, 0.06, -0.02);
  block.add(frontCover);

  // Rear bellhousing ring & flywheel (-X end bolted to stand)
  const bellRing = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.08, 28), dark);
  bellRing.rotation.z = Math.PI / 2;
  bellRing.position.set(-0.92, 0.0, 0);
  block.add(bellRing);

  shadows(block);

  /* =========================================================================
     2. PISTONS, CONNECTING RODS, CRANKSHAFT & FLYWHEEL (TRUE KINEMATICS!)
     ========================================================================= */
  const pistons = new THREE.Group();

  // Spinning crankshaft with counterweights & crankpins
  const crankGroup = new THREE.Group();
  crankGroup.position.set(0, crankY, 0);
  const mainJournal = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.9, 16), steelMatOrDefault(polished));
  mainJournal.rotation.z = Math.PI / 2;
  crankGroup.add(mainJournal);

  cylX.forEach((cx, i) => {
    const phi = phaseOffsets[i];
    const wy = Math.cos(phi) * crankRadius;
    const wz = Math.sin(phi) * crankRadius;
    for (const side of [-0.075, 0.075]) {
      const web = new THREE.Mesh(createBeveledBox(0.032, 0.24, 0.14, 0.02, 0.006), iron);
      web.position.set(cx + side, -wy * 0.45, -wz * 0.45);
      web.rotation.x = phi;
      crankGroup.add(web);
    }
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.13, 12), chrome);
    pin.rotation.z = Math.PI / 2;
    pin.position.set(cx, wy, wz);
    crankGroup.add(pin);
  });
  pistons.add(crankGroup);

  // Rear toothed flywheel connected to crankshaft!
  const flywheel = new THREE.Group();
  flywheel.position.set(-0.88, crankY, 0);
  const fwDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.048, 28), iron);
  fwDisc.rotation.z = Math.PI / 2;
  flywheel.add(fwDisc);
  for (let t = 0; t < 20; t++) {
    const a = (t / 20) * Math.PI * 2;
    const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.035, 0.03), polished);
    tooth.position.set(0, Math.sin(a) * 0.33, Math.cos(a) * 0.33);
    tooth.rotation.x = -a;
    flywheel.add(tooth);
  }
  pistons.add(flywheel);

  // 4 detailed pistons + articulated I-beam connecting rods + combustion glow rings!
  const pistonRigs = [];
  const glowRings = [];
  cylX.forEach((cx, i) => {
    const pGroup = new THREE.Group();
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.2, 22), polished);
    pGroup.add(crown);
    // Piston compression rings + oil ring
    for (const ry of [0.068, 0.032, -0.005]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.146, 0.008, 6, 22), ry < 0 ? bronze : dark);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = ry;
      pGroup.add(ring);
    }
    // Wrist pin boss visible through cutaway
    const wristPin = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.24, 12), chrome);
    wristPin.rotation.z = Math.PI / 2;
    wristPin.position.y = -0.04;
    pGroup.add(wristPin);

    pGroup.position.set(cx, 0.2, 0);
    pistons.add(pGroup);

    // Forged I-beam connecting rod pivoting from crankpin
    const rodPivot = new THREE.Group();
    const rodBeam = new THREE.Mesh(new THREE.BoxGeometry(0.042, rodLen, 0.062), alum);
    rodBeam.position.y = rodLen * 0.5;
    rodPivot.add(rodBeam);
    const bigEnd = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.072, 14), iron);
    bigEnd.rotation.z = Math.PI / 2;
    rodPivot.add(bigEnd);
    const smallEnd = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.06, 12), iron);
    smallEnd.rotation.z = Math.PI / 2;
    smallEnd.position.y = rodLen;
    rodPivot.add(smallEnd);
    pistons.add(rodPivot);

    // Combustion ember flash disc above piston crown
    const flashMat = new THREE.MeshBasicMaterial({
      color: '#ff922b',
      transparent: true,
      opacity: 0,
      depthWrite: false
    });
    const flash = new THREE.Mesh(new THREE.CylinderGeometry(0.138, 0.138, 0.025, 18), flashMat);
    flash.position.set(cx, 0.42, 0);
    pistons.add(flash);

    pistonRigs.push({ pGroup, rodPivot, cx, phi: phaseOffsets[i] });
    glowRings.push({ flash, flashMat, phi: phaseOffsets[i] });
  });
  shadows(pistons);

  /* =========================================================================
     3. CYLINDER HEAD, RED ANODIZED VALVE COVER, CAM GEARS & SPARK PLUGS
     ========================================================================= */
  const head = new THREE.Group();

  // Machined aluminum cylinder head base (raised neatly so pistons remain visible below!)
  const headBase = new THREE.Mesh(createBeveledBox(1.72, 0.22, 0.72, 0.04, 0.018), alum);
  headBase.position.set(0, 0.58, -0.02);
  head.add(headBase);

  // Iconic red crinkle-coat DOHC valve cover
  const valveRedSolid = pbrMat('#b91c1c', { roughness: 0.44, metalness: 0.24, envMapIntensity: 1.15 });
  const valveCover = new THREE.Mesh(createBeveledBox(1.56, 0.22, 0.62, 0.055, 0.022), valveRedSolid);
  valveCover.position.set(0, 0.79, -0.02);
  head.add(valveCover);
  const valveTopPlate = new THREE.Mesh(new THREE.PlaneGeometry(1.44, 0.5), valveCoverRed);
  valveTopPlate.rotation.x = -Math.PI / 2;
  valveTopPlate.position.set(0, 0.903, -0.02);
  head.add(valveTopPlate);

  // Polished oil filler cap on valve cover
  const oilCap = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.08, 16), chrome);
  oilCap.position.set(0.56, 0.93, 0.06);
  head.add(oilCap);

  // Chrome flange bolts around valve cover perimeter
  for (let bx = -0.68; bx <= 0.7; bx += 0.34) {
    for (const bz of [-0.26, 0.22]) {
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.04, 6), chrome);
      bolt.position.set(bx, 0.91, bz);
      head.add(bolt);
    }
  }

  // 4 Coil-on-plug spark plug boots & silicone ignition wires
  cylX.forEach((cx) => {
    const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, 0.14, 12), anodizedBlue);
    boot.position.set(cx, 0.93, -0.02);
    head.add(boot);
    const wire = makeTube(
      [[cx, 0.99, -0.02], [cx, 1.03, -0.18], [cx - 0.1, 0.99, -0.34]],
      0.014,
      siliconeBlue,
      12,
      8
    );
    head.add(wire);
  });

  // Twin exposed anodized DOHC cam gears at front (+X)
  const camGears = [];
  for (const cz of [-0.17, 0.13]) {
    const gear = makePulley(0.145, 0.065, anodizedBlue, alum, chrome, 5);
    gear.position.set(0.95, 0.68, cz);
    head.add(gear);
    camGears.push(gear);
  }
  shadows(head);

  /* =========================================================================
     4. INTAKE MANIFOLD, FUEL RAIL & PLEATED CONE AIR FILTER
     ========================================================================= */
  const intake = new THREE.Group();

  // Intake plenum chamber sitting neatly along upper-left-front edge (clear of cutaway & valve cover label)
  const plenum = new THREE.Mesh(createBeveledBox(1.38, 0.14, 0.16, 0.05, 0.018), alum);
  plenum.position.set(-0.08, 0.6, 0.52);
  intake.add(plenum);

  // 4 curved intake runners curving up into head ports
  cylX.forEach((cx) => {
    const runner = makeTube(
      [[cx, 0.6, 0.44], [cx, 0.59, 0.36], [cx, 0.58, 0.26]],
      0.048,
      alum,
      12,
      10
    );
    intake.add(runner);
  });

  // Anodized fuel rail + 4 injector pods
  const fuelRail = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 1.4, 12), anodizedBlue);
  fuelRail.rotation.z = Math.PI / 2;
  fuelRail.position.set(0, 0.68, 0.4);
  intake.add(fuelRail);
  cylX.forEach((cx) => {
    const inj = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.09, 10), redStand);
    inj.position.set(cx, 0.63, 0.36);
    inj.rotation.x = 0.45;
    intake.add(inj);
  });

  // Throttle body + brushed charge pipe curving around front-left to pleated cone air filter
  const throttle = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.14, 18), polished);
  throttle.rotation.z = Math.PI / 2;
  throttle.position.set(-0.84, 0.6, 0.52);
  intake.add(throttle);

  const coupler = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.12, 18), siliconeBlue);
  coupler.rotation.z = Math.PI / 2;
  coupler.position.set(-0.96, 0.6, 0.52);
  intake.add(coupler);

  const filterCone = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.21, 0.46, 28), filterMat);
  filterCone.rotation.z = Math.PI / 2;
  filterCone.position.set(-1.24, 0.6, 0.52);
  intake.add(filterCone);
  const filterCap = new THREE.Mesh(new THREE.CylinderGeometry(0.138, 0.138, 0.04, 24), chrome);
  filterCap.rotation.z = Math.PI / 2;
  filterCap.position.set(-1.48, 0.6, 0.52);
  intake.add(filterCap);
  const clamp = new THREE.Mesh(new THREE.TorusGeometry(0.097, 0.014, 6, 20), chrome);
  clamp.rotation.y = Math.PI / 2;
  clamp.position.set(-1.01, 0.6, 0.52);
  intake.add(clamp);
  shadows(intake);

  /* =========================================================================
     5. TURBOCHARGER (Polished Snail Compressor + Bronze Turbine + Impeller!)
     ========================================================================= */
  const turbo = new THREE.Group();
  const turboCenter = new THREE.Vector3(0.45, 0.44, -0.78);

  // Polished aluminum compressor snail volute
  const compSnail = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.105, 16, 28), polished);
  compSnail.position.set(turboCenter.x + 0.16, turboCenter.y, turboCenter.z);
  compSnail.rotation.y = Math.PI / 2;
  turbo.add(compSnail);

  // Compressor discharge outlet horn pointing upward toward intercooler/intake
  const compOutlet = makeTube(
    [
      [turboCenter.x + 0.16, turboCenter.y + 0.2, turboCenter.z],
      [turboCenter.x + 0.16, turboCenter.y + 0.54, turboCenter.z + 0.14],
      [turboCenter.x + 0.16, turboCenter.y + 0.56, turboCenter.z + 0.6]
    ],
    0.072,
    polished,
    18,
    12
  );
  turbo.add(compOutlet);

  // Blue silicone coupler joining charge pipe
  const turboCoupler = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.14, 16), siliconeBlue);
  turboCoupler.position.set(turboCenter.x + 0.16, turboCenter.y + 0.36, turboCenter.z + 0.06);
  turboCoupler.rotation.x = 0.25;
  turbo.add(turboCoupler);

  // Compressor inlet bellmouth + spinning billet impeller wheel!
  const inletBell = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.18, 22, 1, true), chrome);
  inletBell.rotation.z = Math.PI / 2;
  inletBell.position.set(turboCenter.x + 0.28, turboCenter.y, turboCenter.z);
  inletBell.material.side = THREE.DoubleSide;
  turbo.add(inletBell);

  const impeller = new THREE.Group();
  impeller.position.set(turboCenter.x + 0.24, turboCenter.y, turboCenter.z);
  const impHub = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.12, 14), chrome);
  impHub.rotation.z = -Math.PI / 2;
  impeller.add(impHub);
  for (let b = 0; b < 9; b++) {
    const a = (b / 9) * Math.PI * 2;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.015, 0.13), alum);
    blade.position.set(0, Math.sin(a) * 0.072, Math.cos(a) * 0.072);
    blade.rotation.x = -a;
    blade.rotation.y = 0.55;
    impeller.add(blade);
  }
  turbo.add(impeller);

  // Center bearing cartridge housing (CHRA)
  const chra = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.2, 16), iron);
  chra.rotation.z = Math.PI / 2;
  chra.position.set(turboCenter.x, turboCenter.y, turboCenter.z);
  turbo.add(chra);

  // Cast-iron turbine snail housing (warms orange when revving!)
  const turbSnail = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.098, 16, 26), turbineMat);
  turbSnail.position.set(turboCenter.x - 0.18, turboCenter.y, turboCenter.z);
  turbSnail.rotation.y = Math.PI / 2;
  turbo.add(turbSnail);

  // Wastegate actuator canister + chrome linkage rod
  const wgCan = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.1, 16), brass);
  wgCan.rotation.z = Math.PI / 2;
  wgCan.position.set(turboCenter.x + 0.14, turboCenter.y - 0.24, turboCenter.z - 0.16);
  turbo.add(wgCan);
  const wgRod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.34, 8), chrome);
  wgRod.rotation.z = Math.PI / 2;
  wgRod.position.set(turboCenter.x - 0.05, turboCenter.y - 0.24, turboCenter.z - 0.16);
  turbo.add(wgRod);

  shadows(turbo);

  /* =========================================================================
     6. ALTERNATOR, GROOVED SERPENTINE PULLEYS & SCROLLING RIBBED BELT
     ========================================================================= */
  const alternator = new THREE.Group();
  const beltX = 1.03;

  // Finned cast-aluminum alternator body shifted neatly forward/right so cylinder #4 stays unobstructed
  const altPos = new THREE.Vector3(0.86, 0.04, 0.54);
  const altBody = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.165, 0.28, 20), alum);
  altBody.rotation.z = Math.PI / 2;
  altBody.position.copy(altPos);
  alternator.add(altBody);

  // Visible copper stator core peeking through cooling vent slots
  const statorRing = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.075, 18), copper);
  statorRing.rotation.z = Math.PI / 2;
  statorRing.position.set(altPos.x - 0.01, altPos.y, altPos.z);
  alternator.add(statorRing);

  // Cooling vent rib ring on front face
  const altCap = new THREE.Mesh(new THREE.CylinderGeometry(0.168, 0.168, 0.035, 18), dark);
  altCap.rotation.z = Math.PI / 2;
  altCap.position.set(altPos.x - 0.12, altPos.y, altPos.z);
  alternator.add(altCap);

  // Mounting bracket arm joining engine block
  const altBracket = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 0.28), dark);
  altBracket.position.set(0.86, 0.01, 0.34);
  alternator.add(altBracket);

  // Grooved pulleys on +X front accessory plane!
  const crankPulley = makePulley(0.21, 0.09, dark, alum, chrome, 6);
  crankPulley.position.set(beltX, crankY, 0);
  alternator.add(crankPulley);

  const waterPulley = makePulley(0.14, 0.08, polished, dark, chrome, 4);
  waterPulley.position.set(beltX, 0.22, -0.02);
  alternator.add(waterPulley);

  const altPulley = makePulley(0.1, 0.08, polished, dark, chrome, 5);
  altPulley.position.set(beltX, altPos.y, altPos.z);
  alternator.add(altPulley);

  const idlerPulley = makePulley(0.085, 0.075, chrome, dark, chrome, 4);
  idlerPulley.position.set(beltX, 0.2, 0.28);
  alternator.add(idlerPulley);

  // Continuous ribbed serpentine belt loop hugging the pulleys
  const beltPts = [
    new THREE.Vector3(beltX, crankY - 0.21, 0),
    new THREE.Vector3(beltX, crankY - 0.14, 0.21),
    new THREE.Vector3(beltX, altPos.y - 0.09, altPos.z + 0.08),
    new THREE.Vector3(beltX, altPos.y + 0.1, altPos.z + 0.02),
    new THREE.Vector3(beltX, 0.29, 0.26),
    new THREE.Vector3(beltX, 0.36, -0.02),
    new THREE.Vector3(beltX, 0.24, -0.17),
    new THREE.Vector3(beltX, crankY, -0.21)
  ];
  const beltCurve = new THREE.CatmullRomCurve3(beltPts, true, 'catmullrom', 0.3);
  const beltMesh = new THREE.Mesh(new THREE.TubeGeometry(beltCurve, 56, 0.028, 8, true), beltMat);
  alternator.add(beltMesh);

  shadows(alternator);

  /* =========================================================================
     7. TUBULAR EXHAUST HEADERS (4-into-1 Collector + Downpipe, glows on rev!)
     ========================================================================= */
  const exhaust = new THREE.Group();

  // Welded cylinder head flange bar
  const flange = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.14, 0.06), iron);
  flange.position.set(0, 0.56, -0.4);
  exhaust.add(flange);

  // 4 sweeping tubular steel exhaust header runners feeding turbo collector!
  const collector = [0.27, 0.44, -0.78];
  cylX.forEach((cx, i) => {
    const midY = 0.56 + (i % 2 === 0 ? 0.18 : 0.06);
    const midZ = -0.68 - (i < 2 ? 0.06 : 0.0);
    const runner = makeTube(
      [
        [cx, 0.56, -0.41],
        [cx * 0.92, midY, midZ],
        [collector[0] + (cx - 0.15) * 0.18, collector[1] + 0.06, collector[2] + 0.16],
        collector
      ],
      0.052,
      headerMat,
      24,
      12
    );
    exhaust.add(runner);
  });

  // Downpipe curving smoothly down from turbine outlet
  const downpipe = makeTube(
    [
      [turboCenter.x - 0.28, turboCenter.y, turboCenter.z],
      [turboCenter.x - 0.58, turboCenter.y - 0.12, turboCenter.z - 0.16],
      [turboCenter.x - 0.72, -0.32, turboCenter.z - 0.16],
      [turboCenter.x - 1.15, -0.42, turboCenter.z - 0.16]
    ],
    0.078,
    headerMat,
    24,
    12
  );
  exhaust.add(downpipe);
  shadows(exhaust);

  // Add parts + build ghosts
  const groups = { block, pistons, head, intake, turbo, alternator, exhaust };
  PART_IDS.forEach((id) => bounce.add(groups[id]));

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
    bounce.add(g);
  });

  const state = {
    placedSet: new Set(),
    targetId: '',
    running: false,
    rpm: 0,
    targetRpm: 0,
    crankAngle: 0,
    headerHeat: 0,
    bounceAge: 99,
    snapAges: {}
  };

  function updateKinematics() {
    const theta = state.crankAngle;
    crankGroup.rotation.x = -theta;
    flywheel.rotation.x = -theta;

    pistonRigs.forEach((rig) => {
      const angle = theta + rig.phi;
      const pinY = crankY + Math.cos(angle) * crankRadius;
      const pinZ = Math.sin(angle) * crankRadius;
      const horiz = -pinZ;
      const underRoot = Math.max(0.001, rodLen * rodLen - horiz * horiz);
      const wristY = pinY + Math.sqrt(underRoot);

      rig.pGroup.position.y = wristY;
      rig.rodPivot.position.set(rig.cx, pinY, pinZ);
      rig.rodPivot.rotation.x = Math.atan2(horiz, wristY - pinY);
    });

    // Subtle combustion flashes right near Top Dead Center
    glowRings.forEach((gr) => {
      const phase = ((theta + gr.phi) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
      const powerWindow = phase < 0.7 ? (1 - phase / 0.7) : 0;
      const intensity = state.rpm > 0.08 ? Math.pow(powerWindow, 2) * Math.min(0.85, 0.25 + state.rpm * 0.45) : 0;
      gr.flashMat.opacity = intensity;
    });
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
    updateKinematics();
  }

  function setRunning(on, rpm) {
    state.running = !!on;
    state.targetRpm = on ? Math.max(0, Math.min(2.0, rpm || 0.6)) : 0;
  }

  function triggerBounce() {
    state.bounceAge = 0;
  }

  function getPartFocusWorld(partId, targetVec = new THREE.Vector3()) {
    const g = groups[partId] || root;
    g.updateMatrixWorld(true);
    return g.getWorldPosition(targetVec);
  }

  function getExhaustTipWorld(targetVec = new THREE.Vector3()) {
    exhaust.updateMatrixWorld(true);
    targetVec.set(turboCenter.x - 1.15, -0.42, turboCenter.z - 0.16);
    return exhaust.localToWorld(targetVec);
  }

  function update(dt, elapsed) {
    // Smooth RPM ramp up / natural engine braking down
    const rate = state.targetRpm > state.rpm ? 5.5 : 2.6;
    state.rpm = damp(state.rpm, state.targetRpm, rate, dt);

    // Always gently turn over at slow idle when running, rev rapidly when throttled!
    const omega = state.rpm > 0.02 ? (2.2 + state.rpm * 14.5) : 0;
    state.crankAngle += omega * dt;
    updateKinematics();

    // Rotate pulleys, cam gears (half crank speed!), alternator, and turbo impeller!
    crankPulley.rotation.x = -state.crankAngle;
    waterPulley.rotation.x = -state.crankAngle * 1.35;
    altPulley.rotation.x = -state.crankAngle * 2.1;
    idlerPulley.rotation.x = -state.crankAngle * 1.8;
    for (const cg of camGears) cg.rotation.x = -state.crankAngle * 0.5;
    impeller.rotation.x += omega * 2.8 * dt;

    // Scroll ribbed serpentine belt texture smoothly in sync with crankshaft speed
    if (omega > 0) {
      beltTex.offset.x = (beltTex.offset.x - omega * 0.095 * dt) % 1;
    }

    // Subtle realistic engine torque rock on revving
    const rock = state.rpm > 0.08
      ? Math.sin(elapsed * (18 + state.rpm * 24)) * (0.008 + state.rpm * 0.01) + state.rpm * 0.022
      : 0;
    enginePivot.rotation.x = damp(enginePivot.rotation.x, rock, 10, dt);

    // Gradual exhaust header & turbine thermal glow when revving hard
    const wantHeat = Math.max(0, (state.rpm - 0.45) * 0.85);
    state.headerHeat = damp(state.headerHeat, wantHeat, 2.2, dt);
    headerMat.emissiveIntensity = state.headerHeat * 0.72;
    turbineMat.emissiveIntensity = state.headerHeat * 0.95;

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

    if (state.bounceAge < 0.55) {
      state.bounceAge += dt;
      const p = Math.min(1, state.bounceAge / 0.55);
      bounce.position.y = Math.sin(p * Math.PI) * 0.14;
    } else {
      bounce.position.y = 0;
    }
  }

  function steelMatOrDefault(m) {
    return m;
  }

  setPlacedParts([], { showGhosts: true });

  return {
    root,
    state,
    setPlacedParts,
    setRunning,
    triggerBounce,
    getPartFocusWorld,
    getExhaustTipWorld,
    update
  };
}

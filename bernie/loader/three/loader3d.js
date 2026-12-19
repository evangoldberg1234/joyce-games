/* Authentic 3D articulated yellow Damstrong wheel loader built from the 6 buildable parts.
   Parts order matches bernie/shared/questions.js:
   ["rear-wheel", "front-wheel", "engine", "cab", "arms", "bucket"]. */
import * as THREE from '../../../avatar-universe/vendor/three.module.min.js';
import {
  stdMat,
  damstrongDecalTexture,
  tireTreadTexture,
  hazardStripeTexture,
  grilleTexture
} from './materials.js';

export const PART_IDS = ['rear-wheel', 'front-wheel', 'engine', 'cab', 'arms', 'bucket'];

function addShadows(obj) {
  obj.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
}

function makeTireMesh(treadTex, yellowMat, darkSteelMat) {
  const wheelGroup = new THREE.Group();
  const radius = 0.78;
  const width = 0.56;

  // Main rubber carcass with chevron tread texture
  const rubberMat = stdMat('#23262b', {
    roughness: 0.88,
    metalness: 0.04,
    map: treadTex,
    bumpMap: treadTex,
    bumpScale: 0.06
  });
  const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 28), rubberMat);
  tire.rotation.z = Math.PI / 2;
  wheelGroup.add(tire);

  // Rounded rubber shoulders so tires look chunky and real
  const shoulderGeo = new THREE.TorusGeometry(radius - 0.08, 0.095, 10, 28);
  const shoulderMat = stdMat('#1c1e22', { roughness: 0.9, metalness: 0.03 });
  for (const side of [-1, 1]) {
    const sh = new THREE.Mesh(shoulderGeo, shoulderMat);
    sh.rotation.y = Math.PI / 2;
    sh.position.x = side * (width / 2 - 0.06);
    wheelGroup.add(sh);
  }

  // Deep chunky tread lugs around outer circumference for silhouette punch
  const lugGeo = new THREE.BoxGeometry(0.18, 0.075, 0.14);
  const lugCount = 14;
  for (let i = 0; i < lugCount; i++) {
    const a = (i / lugCount) * Math.PI * 2;
    for (const side of [-1, 1]) {
      const aOff = a + (side > 0 ? Math.PI / lugCount : 0);
      const lug = new THREE.Mesh(lugGeo, shoulderMat);
      lug.position.set(side * 0.14, Math.cos(aOff) * (radius - 0.01), Math.sin(aOff) * (radius - 0.01));
      lug.rotation.x = -aOff;
      lug.rotation.y = side * 0.28;
      wheelGroup.add(lug);
    }
  }

  // Golden yellow steel rim & hub
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, width + 0.03, 22), yellowMat);
  rim.rotation.z = Math.PI / 2;
  wheelGroup.add(rim);

  const innerDish = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, width + 0.07, 18), stdMat('#d99e10', { roughness: 0.38, metalness: 0.25 }));
  innerDish.rotation.z = Math.PI / 2;
  wheelGroup.add(innerDish);

  const hubCap = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, width + 0.11, 14), yellowMat);
  hubCap.rotation.z = Math.PI / 2;
  wheelGroup.add(hubCap);

  // Wheel lug bolts
  const boltGeo = new THREE.CylinderGeometry(0.028, 0.028, width + 0.1, 8);
  for (let b = 0; b < 8; b++) {
    const ang = (b / 8) * Math.PI * 2;
    const bolt = new THREE.Mesh(boltGeo, darkSteelMat);
    bolt.rotation.z = Math.PI / 2;
    bolt.position.set(0, Math.cos(ang) * 0.26, Math.sin(ang) * 0.26);
    wheelGroup.add(bolt);
  }

  return wheelGroup;
}

export function createLoader3D() {
  const root = new THREE.Group();
  root.name = 'damstrong-loader';

  // Core industrial materials matching Evan's Damstrong loader
  const yellowMat = stdMat('#f2b718', { roughness: 0.34, metalness: 0.18 });
  const yellowDeepMat = stdMat('#d99a0c', { roughness: 0.42, metalness: 0.2 });
  const darkSteelMat = stdMat('#2c3138', { roughness: 0.55, metalness: 0.45 });
  const charcoalMat = stdMat('#1f2328', { roughness: 0.62, metalness: 0.35 });
  const chromeMat = stdMat('#e4ebf2', { roughness: 0.14, metalness: 0.88 });
  const redAccentMat = stdMat('#c8242c', { roughness: 0.38, metalness: 0.15 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#9ad6f8',
    roughness: 0.1,
    metalness: 0.05,
    transparent: true,
    opacity: 0.42,
    depthWrite: false
  });

  const treadTex = tireTreadTexture();
  const decalMat = stdMat('#ffffff', { map: damstrongDecalTexture('#f2b718'), roughness: 0.34, metalness: 0.14 });
  const grilleMat = stdMat('#ffffff', { map: grilleTexture(), roughness: 0.65, metalness: 0.35 });
  const hazardMat = stdMat('#ffffff', { map: hazardStripeTexture(), roughness: 0.45, metalness: 0.15 });

  // Bounce wrapper for joyful horn/celebration hops
  const bodyBounce = new THREE.Group();
  root.add(bodyBounce);

  // =========================================================================
  // REAR HALF OF ARTICULATED CHASSIS (always visible base + rear parts)
  // =========================================================================
  const rearFrame = new THREE.Group();
  bodyBounce.add(rearFrame);

  // Base rear chassis & articulation hinge block (always visible in workshop)
  const rearBase = new THREE.Group();
  const rearChassis = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.56, 2.05), darkSteelMat);
  rearChassis.position.set(0, 0.94, -1.08);
  rearBase.add(rearChassis);

  // Upper yellow deck collar under cab
  const cabDeck = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.24, 1.32), yellowMat);
  cabDeck.position.set(0, 1.34, -0.45);
  rearBase.add(cabDeck);

  // Articulation center pivot tower & hydraulic pins
  const hingeLower = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.85, 16), charcoalMat);
  hingeLower.position.set(0, 0.98, 0.0);
  rearBase.add(hingeLower);
  for (const yPin of [0.64, 1.32]) {
    const lugPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.12, 16), yellowDeepMat);
    lugPlate.position.set(0, yPin, 0.0);
    rearBase.add(lugPlate);
  }

  // Side step ladders & fuel tank boxes (iconic detail from ghost.webp)
  for (const side of [-1, 1]) {
    const tank = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.52, 0.72), darkSteelMat);
    tank.position.set(side * 0.82, 0.92, -0.35);
    rearBase.add(tank);

    for (const stepY of [0.58, 0.82, 1.06]) {
      const rung = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.36), charcoalMat);
      rung.position.set(side * 0.95, stepY, -0.35);
      rearBase.add(rung);
    }
    for (const railZ of [-0.52, -0.18]) {
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.68, 8), charcoalMat);
      rail.position.set(side * 0.98, 0.85, railZ);
      rearBase.add(rail);
    }
    // Curved rear mudguard fender
    const fender = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 1.15), darkSteelMat);
    fender.position.set(side * 0.96, 1.62, -1.25);
    rearBase.add(fender);
  }
  rearFrame.add(rearBase);

  // =========================================================================
  // FRONT HALF OF ARTICULATED CHASSIS (pivots on steering!)
  // =========================================================================
  const frontFrame = new THREE.Group();
  frontFrame.position.set(0, 0, 0);
  bodyBounce.add(frontFrame);

  // Base front chassis & boom mounting tower (always visible in workshop)
  const frontBase = new THREE.Group();
  const frontBeam = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.48, 1.45), yellowMat);
  frontBeam.position.set(0, 0.92, 0.76);
  frontBase.add(frontBeam);

  // Twin yellow boom tower cheeks flanking front frame
  for (const side of [-1, 1]) {
    const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.98, 0.92), yellowMat);
    cheek.position.set(side * 0.56, 1.48, 0.92);
    frontBase.add(cheek);

    const mudFlap = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 0.65), charcoalMat);
    mudFlap.position.set(side * 0.94, 1.54, 0.92);
    mudFlap.rotation.x = -0.35;
    frontBase.add(mudFlap);
  }
  const frontCross = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.34, 0.52), yellowDeepMat);
  frontCross.position.set(0, 1.68, 0.92);
  frontBase.add(frontCross);

  // Twin front work headlights on black stalks (togglable!)
  const headlightLenses = [];
  const headlightCones = [];
  const headlightSpots = [];
  const lensOffMat = stdMat('#dce6ef', { roughness: 0.2, metalness: 0.1, emissive: '#fff4b8', emissiveIntensity: 0.08 });
  const coneMat = new THREE.MeshBasicMaterial({
    color: '#fff6b8',
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    side: THREE.DoubleSide
  });

  for (const side of [-1, 1]) {
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.34, 8), charcoalMat);
    stalk.position.set(side * 0.72, 1.98, 1.02);
    frontBase.add(stalk);

    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 0.18), charcoalMat);
    housing.position.set(side * 0.72, 2.16, 1.04);
    frontBase.add(housing);

    const lens = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.18), lensOffMat.clone());
    lens.position.set(side * 0.72, 2.16, 1.135);
    frontBase.add(lens);
    headlightLenses.push(lens);

    const cone = new THREE.Mesh(new THREE.ConeGeometry(1.25, 4.4, 16, 1, true), coneMat.clone());
    cone.rotation.x = -Math.PI / 2 - 0.18;
    cone.position.set(side * 0.72, 1.72, 3.25);
    cone.visible = false;
    frontBase.add(cone);
    headlightCones.push(cone);

    const spot = new THREE.SpotLight('#fff2b0', 0, 16, Math.PI / 4.2, 0.55, 1.2);
    spot.position.set(side * 0.72, 2.16, 1.16);
    const spotTarget = new THREE.Object3D();
    spotTarget.position.set(side * 0.72, 0.2, 6.2);
    frontBase.add(spotTarget);
    spot.target = spotTarget;
    frontBase.add(spot);
    headlightSpots.push(spot);
  }
  frontFrame.add(frontBase);

  // =========================================================================
  // PART 1: REAR WHEELS ("rear-wheel")
  // =========================================================================
  const rearWheelPart = new THREE.Group();
  const rearAxle = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 1.72, 14), charcoalMat);
  rearAxle.rotation.z = Math.PI / 2;
  rearAxle.position.set(0, 0.78, -1.25);
  rearWheelPart.add(rearAxle);
  const rearDiff = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), charcoalMat);
  rearDiff.position.set(0, 0.78, -1.25);
  rearWheelPart.add(rearDiff);

  const spinningWheels = [];
  for (const side of [-1, 1]) {
    const tire = makeTireMesh(treadTex, yellowMat, darkSteelMat);
    tire.position.set(side * 0.98, 0.78, -1.25);
    rearWheelPart.add(tire);
    spinningWheels.push(tire);
  }
  rearFrame.add(rearWheelPart);

  // =========================================================================
  // PART 2: FRONT WHEELS ("front-wheel")
  // =========================================================================
  const frontWheelPart = new THREE.Group();
  const frontAxle = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 1.72, 14), charcoalMat);
  frontAxle.rotation.z = Math.PI / 2;
  frontAxle.position.set(0, 0.78, 1.18);
  frontWheelPart.add(frontAxle);
  const frontDiff = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), charcoalMat);
  frontDiff.position.set(0, 0.78, 1.18);
  frontWheelPart.add(frontDiff);

  for (const side of [-1, 1]) {
    const tire = makeTireMesh(treadTex, yellowMat, darkSteelMat);
    tire.position.set(side * 0.98, 0.78, 1.18);
    frontWheelPart.add(tire);
    spinningWheels.push(tire);
  }
  frontFrame.add(frontWheelPart);

  // =========================================================================
  // PART 3: ENGINE HOOD + EXHAUST + COUNTERWEIGHT ("engine")
  // =========================================================================
  const enginePart = new THREE.Group();

  // Main diesel engine cowling
  const hoodMain = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.88, 1.54), yellowMat);
  hoodMain.position.set(0, 1.72, -1.48);
  enginePart.add(hoodMain);

  // Sloped upper hood cap
  const hoodTop = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.16, 1.4), yellowDeepMat);
  hoodTop.position.set(0, 2.2, -1.46);
  enginePart.add(hoodTop);

  // Side mesh vents & blue/red DAMSTRONG decals
  for (const side of [-1, 1]) {
    const vent = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.36, 0.88), grilleMat);
    vent.position.set(side * 0.695, 1.62, -1.52);
    enginePart.add(vent);

    const decal = new THREE.Mesh(new THREE.PlaneGeometry(1.26, 0.24), decalMat);
    decal.position.set(side * 0.702, 2.0, -1.48);
    decal.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
    enginePart.add(decal);

    // Grab rail on hood top
    const grab = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.95, 8), yellowDeepMat);
    grab.rotation.x = Math.PI / 2;
    grab.position.set(side * 0.56, 2.34, -1.45);
    enginePart.add(grab);
  }

  // Rear radiator grille
  const rearGrille = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.68, 0.08), grilleMat);
  rearGrille.position.set(0, 1.68, -2.26);
  enginePart.add(rearGrille);

  // Heavy yellow rear counterweight bumper + hazard trim + red tail lights
  const counterweight = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.58, 0.52), yellowMat);
  counterweight.position.set(0, 1.02, -2.28);
  enginePart.add(counterweight);

  const bumperStripe = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.14, 0.06), hazardMat);
  bumperStripe.position.set(0, 0.84, -2.55);
  enginePart.add(bumperStripe);

  const tailLightMat = stdMat('#ff3030', { roughness: 0.25, emissive: '#ff1818', emissiveIntensity: 0.55 });
  for (const side of [-1, 1]) {
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.06), tailLightMat);
    tail.position.set(side * 0.58, 1.14, -2.55);
    enginePart.add(tail);
  }

  // Chrome vertical diesel exhaust stack with curved rain tip
  const exhaustBase = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.42, 12), charcoalMat);
  exhaustBase.position.set(-0.34, 2.38, -1.06);
  enginePart.add(exhaustBase);

  const exhaustPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.92, 14), chromeMat);
  exhaustPipe.position.set(-0.34, 2.95, -1.06);
  enginePart.add(exhaustPipe);

  const exhaustCurvedTip = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.24, 12), chromeMat);
  exhaustCurvedTip.position.set(-0.34, 3.42, -1.14);
  exhaustCurvedTip.rotation.x = -0.65;
  enginePart.add(exhaustCurvedTip);

  const exhaustTipMarker = new THREE.Object3D();
  exhaustTipMarker.position.set(-0.34, 3.55, -1.24);
  enginePart.add(exhaustTipMarker);

  // Air intake pre-cleaner mushroom cap
  const intakeStem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.34, 10), charcoalMat);
  intakeStem.position.set(0.36, 2.4, -1.22);
  enginePart.add(intakeStem);
  const intakeCap = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.12, 0.14, 14), charcoalMat);
  intakeCap.position.set(0.36, 2.6, -1.22);
  enginePart.add(intakeCap);

  rearFrame.add(enginePart);

  // =========================================================================
  // PART 4: ROPS GLASS CAB ("cab")
  // =========================================================================
  const cabPart = new THREE.Group();

  // Lower yellow cab skirt
  const cabSkirt = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.42, 1.32), yellowMat);
  cabSkirt.position.set(0, 1.66, -0.26);
  cabPart.add(cabSkirt);

  // 4 Charcoal ROPS safety pillars
  const pillarPositions = [
    [-0.64, 2.42, 0.32],
    [0.64, 2.42, 0.32],
    [-0.64, 2.42, -0.84],
    [0.64, 2.42, -0.84]
  ];
  for (const [px, py, pz] of pillarPositions) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.24, 0.11), charcoalMat);
    pillar.position.set(px, py, pz);
    cabPart.add(pillar);
  }

  // Upper cab frame collar + bright yellow overhanging roof cap
  const cabUpperFrame = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.12, 1.32), charcoalMat);
  cabUpperFrame.position.set(0, 3.04, -0.26);
  cabPart.add(cabUpperFrame);

  const cabRoof = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.14, 1.5), yellowMat);
  cabRoof.position.set(0, 3.16, -0.22);
  cabPart.add(cabRoof);

  // Translucent tinted ROPS glass windows (front, back, left, right)
  const frontGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 1.12), glassMat);
  frontGlass.position.set(0, 2.42, 0.37);
  cabPart.add(frontGlass);

  const rearGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 1.12), glassMat);
  rearGlass.position.set(0, 2.42, -0.89);
  rearGlass.rotation.y = Math.PI;
  cabPart.add(rearGlass);

  for (const side of [-1, 1]) {
    const sideGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 1.12), glassMat);
    sideGlass.position.set(side * 0.69, 2.42, -0.26);
    sideGlass.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
    cabPart.add(sideGlass);

    // Side mirrors on brackets
    const mirrorArm = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 0.04), charcoalMat);
    mirrorArm.position.set(side * 0.82, 2.86, 0.3);
    cabPart.add(mirrorArm);
    const mirrorHead = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.28, 0.16), charcoalMat);
    mirrorHead.position.set(side * 0.94, 2.74, 0.34);
    cabPart.add(mirrorHead);
  }

  // Interior operator seat, steering wheel, and cute hard-hat operator silhouette!
  const seatBase = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.22, 0.48), charcoalMat);
  seatBase.position.set(0, 1.98, -0.42);
  cabPart.add(seatBase);
  const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.56, 0.14), charcoalMat);
  seatBack.position.set(0, 2.3, -0.62);
  seatBack.rotation.x = -0.14;
  cabPart.add(seatBack);

  const dash = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.38, 0.28), darkSteelMat);
  dash.position.set(0, 2.04, 0.16);
  cabPart.add(dash);
  const steerCol = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.42, 8), charcoalMat);
  steerCol.position.set(0, 2.26, 0.06);
  steerCol.rotation.x = -0.5;
  cabPart.add(steerCol);
  const steerWheel = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.03, 8, 18), charcoalMat);
  steerWheel.position.set(0, 2.42, -0.02);
  steerWheel.rotation.x = 1.05;
  cabPart.add(steerWheel);

  // Friendly toddler-appealing mini driver in a bright yellow hard hat!
  const driverTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.42, 12), stdMat('#2b74e4', { roughness: 0.6 }));
  driverTorso.position.set(0, 2.24, -0.36);
  cabPart.add(driverTorso);
  const driverHead = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 12), stdMat('#ffd2a6', { roughness: 0.55 }));
  driverHead.position.set(0, 2.58, -0.34);
  cabPart.add(driverHead);
  const hardHatDome = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), yellowMat);
  hardHatDome.position.set(0, 2.63, -0.34);
  cabPart.add(hardHatDome);
  const hardHatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.03, 14), yellowMat);
  hardHatBrim.position.set(0, 2.63, -0.31);
  cabPart.add(hardHatBrim);

  // Roof work lights + flashing amber safety beacon on roof!
  const roofLightLenses = [];
  for (const side of [-0.46, 0.46]) {
    const rHousing = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, 0.14), charcoalMat);
    rHousing.position.set(side, 3.24, 0.5);
    cabPart.add(rHousing);
    const rLens = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.09), lensOffMat.clone());
    rLens.position.set(side, 3.24, 0.575);
    cabPart.add(rLens);
    roofLightLenses.push(rLens);
  }

  const beaconBase = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.08, 12), charcoalMat);
  beaconBase.position.set(0, 3.27, -0.45);
  cabPart.add(beaconBase);
  const beaconMat = stdMat('#ff9800', { roughness: 0.2, emissive: '#ff8000', emissiveIntensity: 0.35, transparent: true, opacity: 0.92 });
  const beaconDome = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.18, 14), beaconMat);
  beaconDome.position.set(0, 3.39, -0.45);
  cabPart.add(beaconDome);

  rearFrame.add(cabPart);

  // =========================================================================
  // PART 5: HYDRAULIC LIFT ARMS & CYLINDERS ("arms")
  // =========================================================================
  // Boom pivots around (0, 1.84, 0.92) on frontFrame
  const boomPivot = new THREE.Group();
  boomPivot.position.set(0, 1.84, 0.92);
  frontFrame.add(boomPivot);

  const armsPart = new THREE.Group();
  boomPivot.add(armsPart);

  // Twin sloped boom arms from pivot (0, 0, 0) down-forward to bucket hinge (0, -1.06, 1.82)
  const armLen = Math.hypot(1.82, -1.06);
  const armAngle = Math.atan2(-1.06, 1.82); // downward slope in local boom frame
  for (const side of [-1, 1]) {
    const armBeam = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.34, armLen + 0.12), yellowMat);
    armBeam.position.set(side * 0.62, -0.53, 0.91);
    armBeam.rotation.x = -armAngle;
    armsPart.add(armBeam);

    // Signature DAMSTRONG decal along outer flank of each lift arm!
    const armDecal = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 0.22), decalMat);
    armDecal.position.set(side * 0.715, -0.46, 0.86);
    armDecal.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
    armDecal.rotation.order = 'YXZ';
    armDecal.rotation.z = side > 0 ? armAngle : -armAngle;
    armsPart.add(armDecal);

    // Heavy pivot pin bosses
    const rearPin = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.26, 14), charcoalMat);
    rearPin.rotation.z = Math.PI / 2;
    rearPin.position.set(side * 0.62, 0, 0);
    armsPart.add(rearPin);

    const frontPin = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.26, 14), charcoalMat);
    frontPin.rotation.z = Math.PI / 2;
    frontPin.position.set(side * 0.62, -1.06, 1.82);
    armsPart.add(frontPin);

    // Hydraulic lift cylinder barrel + shiny chrome rod tucked underneath each boom arm
    const cylBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.92, 12), charcoalMat);
    cylBarrel.position.set(side * 0.52, -0.62, 0.38);
    cylBarrel.rotation.x = Math.PI / 2 - 0.15;
    armsPart.add(cylBarrel);

    const cylRod = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.85, 12), chromeMat);
    cylRod.position.set(side * 0.52, -0.5, 0.95);
    cylRod.rotation.x = Math.PI / 2 - 0.15;
    armsPart.add(cylRod);
  }

  // Heavy cross-tube connecting the twin arms
  const crossTube = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.3, 14), yellowDeepMat);
  crossTube.rotation.z = Math.PI / 2;
  crossTube.position.set(0, -0.58, 0.98);
  armsPart.add(crossTube);

  // Center Z-bar bellcrank & upper hydraulic dump cylinder
  const dumpCylBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.85, 12), charcoalMat);
  dumpCylBarrel.position.set(0, 0.14, 0.42);
  dumpCylBarrel.rotation.x = Math.PI / 2 + 0.15;
  armsPart.add(dumpCylBarrel);

  const dumpCylRod = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.78, 12), chromeMat);
  dumpCylRod.position.set(0, 0.04, 1.02);
  dumpCylRod.rotation.x = Math.PI / 2 + 0.15;
  armsPart.add(dumpCylRod);

  const bellCrank = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.78, 0.22), yellowMat);
  bellCrank.position.set(0, -0.34, 1.34);
  bellCrank.rotation.x = 0.22;
  armsPart.add(bellCrank);

  const pushLink = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.62), yellowDeepMat);
  pushLink.position.set(0, -0.66, 1.62);
  pushLink.rotation.x = 0.12;
  armsPart.add(pushLink);

  // =========================================================================
  // PART 6: HEAVY FRONT BUCKET ("bucket")
  // =========================================================================
  // Bucket pivots at the boom tip: (0, -1.06, 1.82) in boomPivot local coords
  const bucketPivot = new THREE.Group();
  bucketPivot.position.set(0, -1.06, 1.82);
  boomPivot.add(bucketPivot);

  const bucketPart = new THREE.Group();
  bucketPivot.add(bucketPart);

  const bw = 2.38;
  // Back wall of bucket
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.86, 0.12), yellowMat);
  backWall.position.set(0, 0.02, 0.12);
  backWall.rotation.x = -0.22;
  bucketPart.add(backWall);

  // Floor plate of bucket
  const floorPlate = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.11, 1.05), yellowMat);
  floorPlate.position.set(0, -0.4, 0.66);
  bucketPart.add(floorPlate);

  // Curved heel transition between back & floor
  const heelCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, bw - 0.02, 12, 1, false, Math.PI, Math.PI), yellowDeepMat);
  heelCyl.rotation.z = Math.PI / 2;
  heelCyl.position.set(0, -0.28, 0.24);
  bucketPart.add(heelCyl);

  // Sculpted side cheeks + red coupler accent (matching tile-bucket.webp!)
  const sideShape = new THREE.Shape();
  sideShape.moveTo(0, -0.44);
  sideShape.lineTo(1.16, -0.44);
  sideShape.lineTo(0.86, 0.05);
  sideShape.lineTo(0.24, 0.46);
  sideShape.lineTo(-0.02, 0.42);
  sideShape.closePath();
  const sideExtrude = new THREE.ExtrudeGeometry(sideShape, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 });

  for (const side of [-1, 1]) {
    const cheek = new THREE.Mesh(sideExtrude, yellowMat);
    cheek.rotation.y = -Math.PI / 2;
    cheek.position.set(side * (bw / 2) + (side > 0 ? 0.05 : 0.05), 0, 0.08);
    bucketPart.add(cheek);

    // Signature crimson-red quick-coupler latch tab on side of bucket
    const latch = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.1, 0.36), redAccentMat);
    latch.position.set(side * (bw / 2 + 0.06), 0.16, 0.62);
    latch.rotation.x = 0.5;
    bucketPart.add(latch);
  }

  // Top spill-guard grate bars
  const spillTop = new THREE.Mesh(new THREE.BoxGeometry(bw - 0.14, 0.08, 0.08), yellowDeepMat);
  spillTop.position.set(0, 0.58, 0.22);
  bucketPart.add(spillTop);
  for (let gx = -0.88; gx <= 0.89; gx += 0.44) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.06), yellowDeepMat);
    bar.position.set(gx, 0.46, 0.2);
    bar.rotation.x = 0.22;
    bucketPart.add(bar);
  }

  // Heavy dark-steel cutting edge + 6 forged digging teeth!
  const cuttingEdge = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.04, 0.08, 0.18), charcoalMat);
  cuttingEdge.position.set(0, -0.41, 1.18);
  bucketPart.add(cuttingEdge);

  for (let t = 0; t < 6; t++) {
    const tx = -0.96 + (t / 5) * 1.92;
    const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.32, 4), yellowDeepMat);
    tooth.rotation.x = Math.PI / 2;
    tooth.rotation.z = Math.PI / 4;
    tooth.position.set(tx, -0.41, 1.38);
    bucketPart.add(tooth);
  }

  // World marker at the bucket lip for scooping & dumping particles
  const bucketLipMarker = new THREE.Object3D();
  bucketLipMarker.position.set(0, -0.25, 1.18);
  bucketPart.add(bucketLipMarker);

  // Dynamic 3D dirt + chunky boulders inside the bucket when scooped!
  const bucketLoadGroup = new THREE.Group();
  bucketLoadGroup.position.set(0, -0.18, 0.62);
  const dirtMound = new THREE.Mesh(
    new THREE.SphereGeometry(0.72, 14, 10),
    stdMat('#9c6b36', { roughness: 0.94, metalness: 0 })
  );
  dirtMound.scale.set(1.38, 0.56, 0.72);
  bucketLoadGroup.add(dirtMound);

  const rockOffsets = [
    [-0.62, 0.2, 0.06, 0.22, '#8b857b'],
    [-0.18, 0.32, -0.04, 0.25, '#a8845a'],
    [0.24, 0.34, 0.08, 0.24, '#6e7378'],
    [0.64, 0.18, 0.0, 0.21, '#9c958b'],
    [0.02, 0.22, 0.28, 0.19, '#7a5934'],
    [-0.42, 0.14, 0.24, 0.18, '#666b70'],
    [0.44, 0.16, 0.22, 0.19, '#b5946a']
  ];
  for (const [rx, ry, rz, rr, col] of rockOffsets) {
    const rock = new THREE.Mesh(
      new THREE.DodecahedronGeometry(rr, 0),
      stdMat(col, { roughness: 0.88, metalness: 0.04 })
    );
    rock.position.set(rx, ry, rz);
    rock.rotation.set(rx * 3, ry * 4, rz * 2);
    bucketLoadGroup.add(rock);
  }
  bucketLoadGroup.visible = false;
  bucketLoadGroup.scale.setScalar(0.01);
  bucketPart.add(bucketLoadGroup);

  addShadows(root);

  // =========================================================================
  // WORKSHOP GHOST SILHOUETTES (so Bernie sees where each unplaced part goes!)
  // =========================================================================
  function makeGhostMat() {
    return new THREE.MeshStandardMaterial({
      color: '#5ecbff',
      emissive: '#3bb5ff',
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.22,
      roughness: 0.4,
      depthWrite: false
    });
  }

  function makeWheelGhost(zPos) {
    const g = new THREE.Group();
    const mat = makeGhostMat();
    for (const side of [-1, 1]) {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.76, 0.54, 18), mat);
      m.rotation.z = Math.PI / 2;
      m.position.set(side * 0.98, 0.78, zPos);
      g.add(m);
    }
    return { group: g, mat };
  }

  function makeBoxGhost(w, h, d, x, y, z) {
    const g = new THREE.Group();
    const mat = makeGhostMat();
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    g.add(m);
    return { group: g, mat };
  }

  const ghostRearWheel = makeWheelGhost(-1.25);
  rearFrame.add(ghostRearWheel.group);

  const ghostFrontWheel = makeWheelGhost(1.18);
  frontFrame.add(ghostFrontWheel.group);

  const ghostEngine = makeBoxGhost(1.42, 0.98, 1.62, 0, 1.72, -1.52);
  rearFrame.add(ghostEngine.group);

  const ghostCab = makeBoxGhost(1.44, 1.48, 1.36, 0, 2.42, -0.26);
  rearFrame.add(ghostCab.group);

  const ghostArms = new THREE.Group();
  const ghostArmsMat = makeGhostMat();
  for (const side of [-1, 1]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.34, armLen), ghostArmsMat);
    b.position.set(side * 0.62, -0.53, 0.91);
    b.rotation.x = -armAngle;
    ghostArms.add(b);
  }
  boomPivot.add(ghostArms);

  const ghostBucket = makeBoxGhost(2.38, 0.88, 1.15, 0, -0.02, 0.68);
  bucketPivot.add(ghostBucket.group);

  // Part registry with fly-in vectors & camera focus points
  const parts = {
    'rear-wheel': {
      group: rearWheelPart,
      ghost: ghostRearWheel.group,
      ghostMat: ghostRearWheel.mat,
      basePos: rearWheelPart.position.clone(),
      flyOffset: new THREE.Vector3(0, -1.8, -3.2),
      focusPoint: new THREE.Vector3(0.4, 0.9, -1.25)
    },
    'front-wheel': {
      group: frontWheelPart,
      ghost: ghostFrontWheel.group,
      ghostMat: ghostFrontWheel.mat,
      basePos: frontWheelPart.position.clone(),
      flyOffset: new THREE.Vector3(0, -1.8, 3.2),
      focusPoint: new THREE.Vector3(0.4, 0.9, 1.18)
    },
    engine: {
      group: enginePart,
      ghost: ghostEngine.group,
      ghostMat: ghostEngine.mat,
      basePos: enginePart.position.clone(),
      flyOffset: new THREE.Vector3(0, 3.6, -2.4),
      focusPoint: new THREE.Vector3(0, 1.9, -1.5)
    },
    cab: {
      group: cabPart,
      ghost: ghostCab.group,
      ghostMat: ghostCab.mat,
      basePos: cabPart.position.clone(),
      flyOffset: new THREE.Vector3(0, 4.2, 0),
      focusPoint: new THREE.Vector3(0, 2.5, -0.25)
    },
    arms: {
      group: armsPart,
      ghost: ghostArms,
      ghostMat: ghostArmsMat,
      basePos: armsPart.position.clone(),
      flyOffset: new THREE.Vector3(0, 2.8, 2.8),
      focusPoint: new THREE.Vector3(0, 1.45, 1.85)
    },
    bucket: {
      group: bucketPart,
      ghost: ghostBucket.group,
      ghostMat: ghostBucket.mat,
      basePos: bucketPart.position.clone(),
      flyOffset: new THREE.Vector3(0, 1.8, 4.2),
      focusPoint: new THREE.Vector3(0, 0.95, 3.15)
    }
  };

  // Internal animation state
  const state = {
    placedSet: new Set(PART_IDS),
    targetId: '',
    animations: new Map(), // id -> { age, dur }
    boomLevel: 0.14, // 0 = ground dig, 1 = high dump
    bucketTilt: 0.0, // -0.55 = curled back carry, 0 = flat scoop, +0.9 = tipped forward dump
    loadAmount: 0,
    steerAngle: 0,
    headlightsOn: false,
    bounceAge: 99
  };

  function setPlacedParts(placedIds, opts = {}) {
    const list = Array.isArray(placedIds) ? placedIds : PART_IDS;
    const prevSet = state.placedSet;
    state.placedSet = new Set(list);
    state.targetId = opts.targetId || '';
    const showGhosts = opts.showGhosts !== false;

    for (const id of PART_IDS) {
      const p = parts[id];
      const has = state.placedSet.has(id);
      p.group.visible = has;
      p.ghost.visible = showGhosts && !has;

      if (has && opts.justPlacedId === id && (!prevSet.has(id) || opts.forceAnimate)) {
        state.animations.set(id, { age: 0, dur: 0.62 });
        p.group.position.copy(p.basePos).add(p.flyOffset);
        p.group.scale.setScalar(0.35);
      } else if (has && !state.animations.has(id)) {
        p.group.position.copy(p.basePos);
        p.group.scale.setScalar(1);
      }
    }
  }

  function setArticulation(angle) {
    state.steerAngle = Math.max(-0.48, Math.min(0.48, angle));
    frontFrame.rotation.y = state.steerAngle;
  }

  function spinWheels(deltaDist) {
    const dAngle = deltaDist / 0.78;
    for (const w of spinningWheels) {
      w.rotation.x += dAngle;
    }
  }

  function setBoomAndBucket(boomLevel, bucketTilt) {
    state.boomLevel = Math.max(0, Math.min(1, boomLevel));
    state.bucketTilt = Math.max(-0.65, Math.min(1.05, bucketTilt));
    // Boom lifts from -0.06 rad (digging ground) up to -1.12 rad (high over dump truck bed)
    boomPivot.rotation.x = -0.06 - state.boomLevel * 1.04;
    // Counter-rotate bucket slightly so it stays naturally level unless curled/dumped
    bucketPivot.rotation.x = state.boomLevel * 0.62 + state.bucketTilt;
  }

  function setBucketLoad(amount) {
    state.loadAmount = Math.max(0, Math.min(1, amount));
    bucketLoadGroup.visible = state.loadAmount > 0.02;
    const s = 0.01 + state.loadAmount * 0.99;
    bucketLoadGroup.scale.set(s, s, s);
  }

  function setHeadlights(on) {
    state.headlightsOn = !!on;
    for (const lens of headlightLenses) {
      lens.material.emissiveIntensity = on ? 2.4 : 0.08;
      lens.material.color.set(on ? '#fffce0' : '#dce6ef');
    }
    for (const rLens of roofLightLenses) {
      rLens.material.emissiveIntensity = on ? 2.2 : 0.08;
      rLens.material.color.set(on ? '#fffce0' : '#dce6ef');
    }
    for (const cone of headlightCones) {
      cone.visible = on;
    }
    for (const spot of headlightSpots) {
      spot.intensity = on ? 5.5 : 0;
    }
  }

  function triggerBounce() {
    state.bounceAge = 0;
  }

  function getBucketLipWorld(targetVec = new THREE.Vector3()) {
    root.updateMatrixWorld(true);
    return bucketLipMarker.getWorldPosition(targetVec);
  }

  function getExhaustTipWorld(targetVec = new THREE.Vector3()) {
    root.updateMatrixWorld(true);
    return exhaustTipMarker.getWorldPosition(targetVec);
  }

  function getPartFocusWorld(partId, targetVec = new THREE.Vector3()) {
    const p = parts[partId];
    if (!p) return targetVec.set(0, 1.4, 0);
    root.updateMatrixWorld(true);
    targetVec.copy(p.focusPoint).applyMatrix4(root.matrixWorld);
    return targetVec;
  }

  function update(dt, elapsed) {
    // Animate part fly-ins with crisp elastic bounce overshoot
    for (const [id, anim] of state.animations.entries()) {
      const p = parts[id];
      anim.age += dt;
      const t = Math.min(1, anim.age / anim.dur);
      const easeOut = 1 - Math.pow(1 - t, 3);
      p.group.position.copy(p.basePos).addScaledVector(p.flyOffset, 1 - easeOut);
      // Slight juicy spring scale overshoot near landing
      const s = t < 0.72
        ? 0.35 + (t / 0.72) * 0.75
        : 1.1 - ((t - 0.72) / 0.28) * 0.1;
      p.group.scale.setScalar(s);
      if (t >= 1) {
        p.group.position.copy(p.basePos);
        p.group.scale.setScalar(1);
        state.animations.delete(id);
      }
    }

    // Pulse ghost blueprint silhouettes in build mode
    for (const id of PART_IDS) {
      const p = parts[id];
      if (!p.ghost.visible) continue;
      const isTarget = id === state.targetId;
      if (isTarget) {
        const pulse = 0.5 + 0.5 * Math.sin(elapsed * 5.2);
        p.ghostMat.color.set('#ffe047');
        p.ghostMat.emissive.set('#ffb703');
        p.ghostMat.emissiveIntensity = 0.4 + pulse * 0.65;
        p.ghostMat.opacity = 0.28 + pulse * 0.26;
      } else {
        p.ghostMat.color.set('#5ecbff');
        p.ghostMat.emissive.set('#3bb5ff');
        p.ghostMat.emissiveIntensity = 0.22;
        p.ghostMat.opacity = 0.14;
      }
    }

    // Amber beacon pulse when headlights are on (or gently idling)
    const beaconPulse = 0.5 + 0.5 * Math.sin(elapsed * (state.headlightsOn ? 11 : 3.5));
    beaconMat.emissiveIntensity = state.headlightsOn ? (0.8 + beaconPulse * 1.6) : (0.25 + beaconPulse * 0.25);

    // Joyful hydraulic bounce animation
    if (state.bounceAge < 0.55) {
      state.bounceAge += dt;
      const p = Math.min(1, state.bounceAge / 0.55);
      const hop = Math.sin(p * Math.PI) * 0.28 * (1 - p * 0.25);
      bodyBounce.position.y = hop;
      bodyBounce.rotation.x = -Math.sin(p * Math.PI) * 0.06;
    } else {
      bodyBounce.position.y = 0;
      bodyBounce.rotation.x = 0;
    }
  }

  // Default resting pose
  setBoomAndBucket(0.14, -0.1);
  setPlacedParts(PART_IDS, { showGhosts: false });

  return {
    root,
    parts,
    state,
    setPlacedParts,
    setArticulation,
    spinWheels,
    setBoomAndBucket,
    setBucketLoad,
    setHeadlights,
    triggerBounce,
    getBucketLipWorld,
    getExhaustTipWorld,
    getPartFocusWorld,
    update
  };
}

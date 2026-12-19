/* Three.js 3D Storybook Wooden Meadow Diorama & Handcrafted Animal Figurines.
   Imports vendored Three.js r162 from ../avatar-universe/vendor/three.module.min.js
   so GitHub Pages loads reliably with zero external CDN dependencies. */

import * as THREE from "../avatar-universe/vendor/three.module.min.js";

function stdMat(color, roughness = 0.56, metalness = 0.04) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

function glossMat(color, roughness = 0.14) {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08
  });
}

function makeWoodRingTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = "#c88d51";
  g.fillRect(0, 0, 256, 256);
  for (let r = 12; r < 140; r += 10) {
    g.strokeStyle = r % 20 === 0 ? "rgba(110, 62, 22, 0.28)" : "rgba(255, 232, 186, 0.2)";
    g.lineWidth = 3;
    g.beginPath();
    g.arc(128, 128, r, 0, Math.PI * 2);
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeGrassTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const g = c.getContext("2d");
  const rg = g.createRadialGradient(128, 128, 16, 128, 128, 142);
  rg.addColorStop(0, "#94e673");
  rg.addColorStop(0.55, "#69c456");
  rg.addColorStop(1, "#4aa044");
  g.fillStyle = rg;
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 320; i++) {
    const rx = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
    const ry = Math.abs(Math.sin(i * 78.233 + 1.3) * 24634.6345) % 1;
    const x = rx * 256;
    const y = ry * 256;
    g.fillStyle = i % 3 === 0 ? "rgba(222, 255, 174, 0.24)" : "rgba(38, 112, 38, 0.14)";
    g.beginPath();
    g.arc(x, y, 2 + (i % 3), 0, Math.PI * 2);
    g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function addCuteEyes(parent, y, z, sep, scale = 1) {
  const eyeMat = glossMat("#181622", 0.08);
  const glintMat = new THREE.MeshBasicMaterial({ color: "#ffffff" });
  const cheekMat = stdMat("#ff9ab5", 0.65);

  const eyeGeo = new THREE.SphereGeometry(0.068 * scale, 14, 12);
  const glintGeo = new THREE.SphereGeometry(0.022 * scale, 8, 8);
  const cheekGeo = new THREE.SphereGeometry(0.06 * scale, 12, 10);

  [-1, 1].forEach((side) => {
    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.position.set(side * sep, y, z);
    parent.add(eye);

    const glint = new THREE.Mesh(glintGeo, glintMat);
    glint.position.set(side * sep + 0.022 * scale, y + 0.025 * scale, z + 0.052 * scale);
    parent.add(glint);

    const cheek = new THREE.Mesh(cheekGeo, cheekMat);
    cheek.scale.set(1.1, 0.6, 0.5);
    cheek.position.set(side * (sep + 0.085 * scale), y - 0.06 * scale, z - 0.015 * scale);
    parent.add(cheek);
  });
}

/* Handcrafted adorable 3D wooden/storybook toybox animal figurines */
export function createAnimalFigurine(animalId) {
  const root = new THREE.Group();
  root.userData.animalId = animalId;

  // Small carved wooden round base coin beneath each figurine
  const baseDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.56, 0.6, 0.1, 24),
    stdMat("#deb074", 0.45)
  );
  baseDisc.position.y = 0.05;
  baseDisc.castShadow = true;
  baseDisc.receiveShadow = true;
  root.add(baseDisc);

  const bodyRig = new THREE.Group();
  bodyRig.position.y = 0.1;
  root.add(bodyRig);

  let tail = null;
  let head = null;
  let leftWing = null;
  let rightWing = null;

  if (animalId === "cat") {
    const ginger = stdMat("#f29544", 0.5);
    const cream = stdMat("#fff0d6", 0.55);
    const pink = stdMat("#ff9ab2", 0.55);
    const stripe = stdMat("#c96520", 0.55);

    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.36, 20, 16), ginger);
    torso.scale.set(0.95, 1.08, 0.92);
    torso.position.y = 0.36;
    torso.castShadow = true;
    bodyRig.add(torso);

    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), cream);
    belly.scale.set(0.92, 1.0, 0.7);
    belly.position.set(0, 0.33, 0.19);
    bodyRig.add(belly);

    // Paws
    [-0.16, 0.16].forEach((px) => {
      const paw = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), cream);
      paw.scale.set(1, 0.72, 1.2);
      paw.position.set(px, 0.09, 0.24);
      paw.castShadow = true;
      bodyRig.add(paw);
    });

    head = new THREE.Group();
    head.position.set(0, 0.84, 0.04);
    bodyRig.add(head);

    const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.34, 22, 18), ginger);
    headMesh.scale.set(1.06, 0.96, 0.96);
    headMesh.castShadow = true;
    head.add(headMesh);

    // Forehead tabby stripes
    [-0.08, 0, 0.08].forEach((sx) => {
      const st = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.11, 0.05), stripe);
      st.position.set(sx, 0.22, 0.28);
      head.add(st);
    });

    // Perked triangular cat ears
    const earGeo = new THREE.ConeGeometry(0.13, 0.26, 4);
    const innerGeo = new THREE.ConeGeometry(0.075, 0.17, 4);
    [-1, 1].forEach((s) => {
      const ear = new THREE.Mesh(earGeo, ginger);
      ear.position.set(s * 0.22, 0.3, 0);
      ear.rotation.z = -s * 0.28;
      ear.rotation.y = Math.PI * 0.25;
      ear.castShadow = true;
      head.add(ear);

      const inner = new THREE.Mesh(innerGeo, pink);
      inner.position.set(s * 0.21, 0.28, 0.045);
      inner.rotation.z = -s * 0.28;
      inner.rotation.y = Math.PI * 0.25;
      head.add(inner);
    });

    // Muzzle & pink button nose
    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 12), cream);
    muzzle.scale.set(1.25, 0.8, 0.8);
    muzzle.position.set(0, -0.06, 0.28);
    head.add(muzzle);

    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 10), pink);
    nose.position.set(0, -0.02, 0.36);
    head.add(nose);

    addCuteEyes(head, 0.05, 0.29, 0.135, 1.0);

    // Curled swaying tail
    tail = new THREE.Group();
    tail.position.set(0, 0.26, -0.3);
    const tailCurve = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.42, 6, 12), ginger);
    tailCurve.position.set(0, 0.22, -0.14);
    tailCurve.rotation.x = -0.55;
    tailCurve.castShadow = true;
    tail.add(tailCurve);
    const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), cream);
    tailTip.position.set(0, 0.44, -0.26);
    tail.add(tailTip);
    bodyRig.add(tail);
  } else if (animalId === "dog") {
    const caramel = stdMat("#d8904a", 0.52);
    const darkEar = stdMat("#8e4c1d", 0.55);
    const cream = stdMat("#fff0d4", 0.55);
    const collarMat = glossMat("#e83d54", 0.25);
    const goldMat = glossMat("#ffd644", 0.18);

    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.37, 20, 16), caramel);
    torso.scale.set(0.95, 1.05, 1.05);
    torso.position.y = 0.37;
    torso.castShadow = true;
    bodyRig.add(torso);

    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), cream);
    belly.position.set(0, 0.34, 0.22);
    bodyRig.add(belly);

    // Red collar + gold tag
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.048, 10, 22), collarMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.62, 0.03);
    bodyRig.add(collar);

    const tag = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.025, 14), goldMat);
    tag.rotation.x = Math.PI / 2;
    tag.position.set(0, 0.58, 0.29);
    bodyRig.add(tag);

    [-0.17, 0.17].forEach((px) => {
      const paw = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), cream);
      paw.scale.set(1, 0.72, 1.25);
      paw.position.set(px, 0.09, 0.25);
      paw.castShadow = true;
      bodyRig.add(paw);
    });

    head = new THREE.Group();
    head.position.set(0, 0.88, 0.06);
    bodyRig.add(head);

    const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.34, 22, 18), caramel);
    headMesh.castShadow = true;
    head.add(headMesh);

    // Cute eye patch
    const patch = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 12), darkEar);
    patch.scale.set(1.0, 0.9, 0.5);
    patch.position.set(-0.13, 0.06, 0.26);
    head.add(patch);

    // Floppy puppy ears
    [-1, 1].forEach((s) => {
      const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.24, 8, 12), darkEar);
      ear.position.set(s * 0.34, 0.04, -0.02);
      ear.rotation.z = s * 0.22;
      ear.castShadow = true;
      head.add(ear);
    });

    // Snout & dark button nose + happy pink tongue
    const snout = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 12), cream);
    snout.scale.set(1.15, 0.82, 1.05);
    snout.position.set(0, -0.06, 0.29);
    head.add(snout);

    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 10), glossMat("#231815", 0.14));
    nose.scale.set(1.18, 0.82, 0.9);
    nose.position.set(0, 0.0, 0.41);
    head.add(nose);

    const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), stdMat("#ff6d91", 0.4));
    tongue.scale.set(0.9, 1.15, 0.45);
    tongue.position.set(0, -0.14, 0.37);
    head.add(tongue);

    addCuteEyes(head, 0.07, 0.29, 0.13, 1.02);

    tail = new THREE.Group();
    tail.position.set(0, 0.3, -0.34);
    const tailMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.28, 6, 10), darkEar);
    tailMesh.position.set(0, 0.15, -0.08);
    tailMesh.rotation.x = -0.6;
    tail.add(tailMesh);
    bodyRig.add(tail);
  } else if (animalId === "fox") {
    const russet = stdMat("#e86020", 0.5);
    const snow = stdMat("#fff8ec", 0.55);
    const dark = stdMat("#2c1d18", 0.5);

    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.35, 20, 16), russet);
    torso.scale.set(0.92, 1.08, 0.95);
    torso.position.y = 0.36;
    torso.castShadow = true;
    bodyRig.add(torso);

    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), snow);
    chest.scale.set(0.88, 1.05, 0.7);
    chest.position.set(0, 0.35, 0.21);
    bodyRig.add(chest);

    [-0.15, 0.15].forEach((px) => {
      const paw = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 10), dark);
      paw.scale.set(1, 0.75, 1.25);
      paw.position.set(px, 0.08, 0.24);
      paw.castShadow = true;
      bodyRig.add(paw);
    });

    head = new THREE.Group();
    head.position.set(0, 0.85, 0.05);
    bodyRig.add(head);

    const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.33, 22, 18), russet);
    headMesh.scale.set(1.12, 0.92, 0.98);
    headMesh.castShadow = true;
    head.add(headMesh);

    // Fluffy white cheek tufts
    [-1, 1].forEach((s) => {
      const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 12), snow);
      tuft.scale.set(1.15, 0.72, 0.82);
      tuft.position.set(s * 0.22, -0.07, 0.15);
      head.add(tuft);
    });

    // Tapered fox snout
    const snout = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.26, 14), snow);
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, -0.05, 0.34);
    head.add(snout);

    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 10), glossMat("#1d1414", 0.12));
    nose.position.set(0, -0.04, 0.47);
    head.add(nose);

    // Big pointy dark-tipped fox ears
    [-1, 1].forEach((s) => {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.34, 4), russet);
      ear.position.set(s * 0.23, 0.32, 0);
      ear.rotation.z = -s * 0.25;
      ear.rotation.y = Math.PI * 0.25;
      ear.castShadow = true;
      head.add(ear);

      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.14, 4), dark);
      tip.position.set(s * 0.27, 0.45, 0);
      tip.rotation.z = -s * 0.25;
      tip.rotation.y = Math.PI * 0.25;
      head.add(tip);
    });

    addCuteEyes(head, 0.05, 0.29, 0.135, 1.0);

    // Big fluffy white-tipped fox tail
    tail = new THREE.Group();
    tail.position.set(0, 0.24, -0.28);
    const bush = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 14), russet);
    bush.scale.set(0.85, 0.85, 1.55);
    bush.position.set(0.14, 0.12, -0.22);
    bush.rotation.y = 0.45;
    bush.castShadow = true;
    tail.add(bush);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 12), snow);
    tip.position.set(0.28, 0.18, -0.44);
    tail.add(tip);
    bodyRig.add(tail);
  } else if (animalId === "owl") {
    const cocoa = stdMat("#8d5b3a", 0.56);
    const cream = stdMat("#f9ecd2", 0.58);
    const gold = stdMat("#f7be38", 0.4);
    const wingMat = stdMat("#6b4126", 0.55);

    const body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 22, 18), cocoa);
    body.scale.set(1.0, 1.24, 0.94);
    body.position.y = 0.54;
    body.castShadow = true;
    bodyRig.add(body);

    const tummy = new THREE.Mesh(new THREE.SphereGeometry(0.31, 18, 14), cream);
    tummy.scale.set(0.95, 1.08, 0.6);
    tummy.position.set(0, 0.42, 0.23);
    bodyRig.add(tummy);

    // Cute orange owl feet
    [-0.15, 0.15].forEach((fx) => {
      const foot = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), gold);
      foot.scale.set(1.2, 0.55, 1.35);
      foot.position.set(fx, 0.06, 0.14);
      bodyRig.add(foot);
    });

    // Flapping wings
    const wingGeo = new THREE.SphereGeometry(0.22, 14, 12);
    leftWing = new THREE.Mesh(wingGeo, wingMat);
    leftWing.scale.set(0.46, 1.25, 0.85);
    leftWing.position.set(-0.42, 0.52, 0.0);
    leftWing.rotation.z = 0.22;
    leftWing.castShadow = true;
    bodyRig.add(leftWing);

    rightWing = new THREE.Mesh(wingGeo, wingMat);
    rightWing.scale.set(0.46, 1.25, 0.85);
    rightWing.position.set(0.42, 0.52, 0.0);
    rightWing.rotation.z = -0.22;
    rightWing.castShadow = true;
    bodyRig.add(rightWing);

    head = new THREE.Group();
    head.position.set(0, 0.88, 0.02);
    bodyRig.add(head);

    // Large golden owl spectacles/eye discs
    [-1, 1].forEach((s) => {
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.155, 0.06, 20), cream);
      disc.rotation.x = Math.PI / 2;
      disc.position.set(s * 0.15, 0.04, 0.34);
      head.add(disc);

      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.026, 8, 20), gold);
      ring.position.set(s * 0.15, 0.04, 0.37);
      head.add(ring);

      // Ear feather tufts
      const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.22, 4), wingMat);
      tuft.position.set(s * 0.25, 0.24, 0.02);
      tuft.rotation.z = -s * 0.42;
      head.add(tuft);
    });

    addCuteEyes(head, 0.04, 0.38, 0.15, 1.15);

    // Amber beak
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.16, 4), gold);
    beak.rotation.x = Math.PI * 0.65;
    beak.position.set(0, -0.05, 0.42);
    head.add(beak);
  } else if (animalId === "bear") {
    const brown = stdMat("#8d5429", 0.56);
    const honey = stdMat("#e8be86", 0.55);

    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.42, 22, 18), brown);
    torso.scale.set(1.04, 1.06, 0.96);
    torso.position.y = 0.4;
    torso.castShadow = true;
    bodyRig.add(torso);

    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), honey);
    belly.scale.set(0.95, 1.0, 0.65);
    belly.position.set(0, 0.38, 0.24);
    bodyRig.add(belly);

    // Stubby bear paws & waving arms
    [-1, 1].forEach((s) => {
      const foot = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), brown);
      foot.scale.set(1.0, 0.72, 1.25);
      foot.position.set(s * 0.22, 0.1, 0.24);
      foot.castShadow = true;
      bodyRig.add(foot);

      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.18, 8, 10), brown);
      arm.position.set(s * 0.4, 0.52, 0.1);
      arm.rotation.z = s * 0.58;
      arm.castShadow = true;
      bodyRig.add(arm);
    });

    head = new THREE.Group();
    head.position.set(0, 0.94, 0.04);
    bodyRig.add(head);

    const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.36, 22, 18), brown);
    headMesh.castShadow = true;
    head.add(headMesh);

    // Cute round teddy ears
    [-1, 1].forEach((s) => {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 12), brown);
      ear.position.set(s * 0.27, 0.27, -0.02);
      ear.castShadow = true;
      head.add(ear);

      const inner = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), honey);
      inner.position.set(s * 0.27, 0.27, 0.07);
      head.add(inner);
    });

    const snout = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 12), honey);
    snout.scale.set(1.18, 0.85, 0.9);
    snout.position.set(0, -0.06, 0.29);
    head.add(snout);

    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.062, 12, 10), glossMat("#24150e", 0.14));
    nose.scale.set(1.25, 0.85, 0.8);
    nose.position.set(0, -0.01, 0.41);
    head.add(nose);

    addCuteEyes(head, 0.08, 0.31, 0.145, 0.98);
  } else if (animalId === "frog") {
    const emerald = stdMat("#47bd45", 0.38);
    const lime = stdMat("#c8f582", 0.48);
    const lilyMat = stdMat("#2b8f42", 0.5);
    const gold = glossMat("#ffd84d", 0.2);

    // Perched on a notched green lily pad
    const lily = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.05, 24, 1, false, 0.3, Math.PI * 1.85), lilyMat);
    lily.position.y = 0.03;
    lily.receiveShadow = true;
    bodyRig.add(lily);

    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.38, 22, 18), emerald);
    torso.scale.set(1.16, 0.86, 1.05);
    torso.position.y = 0.36;
    torso.castShadow = true;
    bodyRig.add(torso);

    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), lime);
    belly.scale.set(1.05, 0.82, 0.72);
    belly.position.set(0, 0.31, 0.22);
    bodyRig.add(belly);

    // Springy folded frog legs
    [-1, 1].forEach((s) => {
      const leg = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 12), emerald);
      leg.scale.set(0.85, 0.75, 1.35);
      leg.position.set(s * 0.36, 0.18, -0.02);
      leg.castShadow = true;
      bodyRig.add(leg);

      const foot = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), emerald);
      foot.scale.set(1.2, 0.45, 1.45);
      foot.position.set(s * 0.26, 0.08, 0.28);
      bodyRig.add(foot);
    });

    head = new THREE.Group();
    head.position.set(0, 0.62, 0.06);
    bodyRig.add(head);

    // Big adorable perched top-mounted frog eyes!
    [-1, 1].forEach((s) => {
      const mound = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 12), emerald);
      mound.position.set(s * 0.21, 0.18, 0.14);
      mound.castShadow = true;
      head.add(mound);

      const iris = new THREE.Mesh(new THREE.SphereGeometry(0.105, 14, 12), gold);
      iris.position.set(s * 0.21, 0.2, 0.21);
      head.add(iris);
    });
    addCuteEyes(head, 0.2, 0.26, 0.21, 1.05);

    // Happy wide frog smile arc
    const smile = new THREE.Mesh(
      new THREE.TorusGeometry(0.17, 0.018, 8, 18, Math.PI * 0.8),
      stdMat("#1b5c22", 0.5)
    );
    smile.rotation.z = Math.PI * 1.1;
    smile.position.set(0, 0.01, 0.33);
    head.add(smile);
  } else {
    // Adorable snow-white meadow bunny companion!
    const snow = stdMat("#fffbf2", 0.55);
    const pink = stdMat("#ff9fc0", 0.55);

    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.32, 18, 14), snow);
    torso.scale.set(0.95, 1.05, 1.0);
    torso.position.y = 0.32;
    torso.castShadow = true;
    bodyRig.add(torso);

    head = new THREE.Group();
    head.position.set(0, 0.72, 0.06);
    bodyRig.add(head);

    const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.27, 18, 14), snow);
    headMesh.castShadow = true;
    head.add(headMesh);

    [-1, 1].forEach((s) => {
      const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.3, 8, 10), snow);
      ear.position.set(s * 0.12, 0.36, -0.02);
      ear.rotation.z = -s * 0.14;
      ear.castShadow = true;
      head.add(ear);

      const inner = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.22, 6, 8), pink);
      inner.position.set(s * 0.12, 0.35, 0.03);
      inner.rotation.z = -s * 0.14;
      head.add(inner);
    });

    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 10), pink);
    nose.position.set(0, -0.02, 0.27);
    head.add(nose);

    addCuteEyes(head, 0.05, 0.23, 0.11, 0.9);

    tail = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), snow);
    tail.position.set(0, 0.22, -0.32);
    bodyRig.add(tail);
  }

  // Optional floating golden crown/star for solved animals in parade mode
  const starGeo = new THREE.OctahedronGeometry(0.14, 0);
  const starMat = glossMat("#ffd83d", 0.15);
  const crownStar = new THREE.Mesh(starGeo, starMat);
  crownStar.position.set(0, 1.56, 0);
  crownStar.visible = false;
  root.add(crownStar);

  return {
    id: animalId,
    root,
    bodyRig,
    head,
    tail,
    leftWing,
    rightWing,
    crownStar,
    hopTime: 0,
    hopDuration: 0,
    hopHeight: 0,
    hopSpin: 0,
    shakeTime: 0,
    basePos: new THREE.Vector3(),
    baseRotY: 0,
    baseScale: 1
  };
}

function createTree(scale = 1, kind = "oak") {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12 * scale, 0.18 * scale, 0.85 * scale, 10),
    stdMat("#875229", 0.72)
  );
  trunk.position.y = 0.42 * scale;
  trunk.castShadow = true;
  g.add(trunk);

  if (kind === "pine") {
    const pineMat = stdMat("#2f8a48", 0.68);
    [0.75, 1.15, 1.5].forEach((y, i) => {
      const r = (0.58 - i * 0.14) * scale;
      const cone = new THREE.Mesh(new THREE.ConeGeometry(r, 0.62 * scale, 10), pineMat);
      cone.position.y = y * scale;
      cone.castShadow = true;
      g.add(cone);
    });
  } else {
    const foliageMat = stdMat("#4fb854", 0.65);
    const lightLeaf = stdMat("#74d464", 0.62);
    const main = new THREE.Mesh(new THREE.SphereGeometry(0.55 * scale, 14, 12), foliageMat);
    main.position.y = 1.15 * scale;
    main.castShadow = true;
    g.add(main);
    const puff1 = new THREE.Mesh(new THREE.SphereGeometry(0.38 * scale, 12, 10), lightLeaf);
    puff1.position.set(0.32 * scale, 1.0 * scale, 0.18 * scale);
    g.add(puff1);
    const puff2 = new THREE.Mesh(new THREE.SphereGeometry(0.34 * scale, 12, 10), lightLeaf);
    puff2.position.set(-0.3 * scale, 1.24 * scale, -0.1 * scale);
    g.add(puff2);
  }
  return g;
}

function createFlower(colorHex) {
  const g = new THREE.Group();
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.22, 6), stdMat("#3a9c40", 0.7));
  stem.position.y = 0.11;
  g.add(stem);

  const petalMat = stdMat(colorHex, 0.48);
  const center = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), stdMat("#ffd73d", 0.4));
  center.position.y = 0.23;
  g.add(center);

  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), petalMat);
    p.scale.set(1, 0.55, 1);
    p.position.set(Math.cos(a) * 0.065, 0.22, Math.sin(a) * 0.065);
    g.add(p);
  }
  return g;
}

export class MeadowStage3D {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.onAnimalTap = callbacks.onAnimalTap || (() => {});
    this.reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    this.mode = "parade"; // "parade" | "focus"
    this.activeId = "cat";
    this.solvedIds = new Set();
    this.partyMode = false;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
      preserveDrawingBuffer: true
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;

    this.scene = new THREE.Scene();

    this.camera = new THREE.PerspectiveCamera(36, 1, 0.2, 60);
    this.camPos = new THREE.Vector3(0, 3.2, 7.2);
    this.camGoal = new THREE.Vector3(0, 3.2, 7.2);
    this.lookCurrent = new THREE.Vector3(0, 0.65, 0);
    this.lookGoal = new THREE.Vector3(0, 0.65, 0);

    // Warm sunlit storybook lighting
    const hemi = new THREE.HemisphereLight("#eaf8ff", "#6aa854", 0.96);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight("#fff5d8", 1.5);
    sun.position.set(6, 11, 7);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 28;
    const sc = 6.5;
    sun.shadow.camera.left = -sc;
    sun.shadow.camera.right = sc;
    sun.shadow.camera.top = sc;
    sun.shadow.camera.bottom = -sc;
    sun.shadow.bias = -0.0005;
    this.scene.add(sun);

    const rim = new THREE.DirectionalLight("#ffdbf0", 0.45);
    rim.position.set(-6, 5, -5);
    this.scene.add(rim);

    this.world = new THREE.Group();
    this.scene.add(this.world);

    this.animals = new Map();
    this.trees = [];
    this.clouds = [];
    this.particles = [];
    this.fxGroup = new THREE.Group();
    this.world.add(this.fxGroup);
    this.sparkleGeo = new THREE.OctahedronGeometry(0.085, 0);

    this._buildMeadowEnvironment();
    this._buildFigurines();

    this.raycaster = new THREE.Raycaster();
    this.pointerNdc = new THREE.Vector2();
    this.clock = new THREE.Clock();
    this.elapsed = 0;
    this._destroyed = false;

    this._bindEvents();
    this.resize();
    this._raf = requestAnimationFrame(() => this._loop());
  }

  _buildMeadowEnvironment() {
    const woodTex = makeWoodRingTexture();
    const grassTex = makeGrassTexture();

    // Carved warm oak storybook platter base
    const woodRim = new THREE.Mesh(
      new THREE.CylinderGeometry(4.55, 4.78, 0.46, 40),
      new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.45, metalness: 0.05 })
    );
    woodRim.position.y = -0.25;
    woodRim.receiveShadow = true;
    this.world.add(woodRim);

    // Lush emerald meadow turf top
    const turf = new THREE.Mesh(
      new THREE.CylinderGeometry(4.32, 4.44, 0.16, 40),
      new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.78 })
    );
    turf.position.y = 0.0;
    turf.receiveShadow = true;
    this.world.add(turf);

    // Soft rolling back hills
    const hillMat = stdMat("#5dbe52", 0.75);
    [
      [-2.1, -2.3, 1.5, 0.65],
      [0.1, -2.85, 1.85, 0.78],
      [2.25, -2.2, 1.45, 0.62]
    ].forEach(([hx, hz, hr, hy]) => {
      const hill = new THREE.Mesh(new THREE.SphereGeometry(hr, 18, 12), hillMat);
      hill.scale.set(1.2, hy / hr, 0.9);
      hill.position.set(hx, 0.04, hz);
      hill.receiveShadow = true;
      this.world.add(hill);
    });

    // Central carved tree-stump pedestal for focus mode
    this.pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(0.84, 0.94, 0.24, 24),
      new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.5 })
    );
    this.pedestal.position.set(0, 0.12, 0.18);
    this.pedestal.receiveShadow = true;
    this.pedestal.castShadow = true;
    this.world.add(this.pedestal);

    // Sparkling little blue meadow brook on the right side
    const pond = new THREE.Mesh(
      new THREE.CircleGeometry(0.95, 22),
      glossMat("#5fd2ff", 0.12)
    );
    pond.rotation.x = -Math.PI / 2;
    pond.scale.set(1.25, 0.75, 1);
    pond.position.set(2.3, 0.09, 0.6);
    this.world.add(pond);

    // Wooden fence posts along the rear arc
    const fenceMat = stdMat("#c9945d", 0.6);
    for (let i = -3; i <= 3; i++) {
      const a = Math.PI + i * 0.24;
      const fx = Math.sin(a) * 3.8;
      const fz = Math.cos(a) * 3.6;
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.58, 0.12), fenceMat);
      post.position.set(fx, 0.34, fz);
      post.castShadow = true;
      this.world.add(post);
    }

    // Storybook trees framing the meadow
    const treeSpecs = [
      [-3.15, -1.6, 1.05, "oak"],
      [-2.1, -2.9, 0.95, "pine"],
      [2.15, -2.85, 1.0, "pine"],
      [3.2, -1.45, 1.08, "oak"],
      [-3.4, 0.35, 0.75, "pine"]
    ];
    treeSpecs.forEach(([tx, tz, ts, kind], idx) => {
      const tree = createTree(ts, kind);
      tree.position.set(tx, 0.06, tz);
      tree.userData.phase = idx * 1.1;
      this.world.add(tree);
      this.trees.push(tree);
    });

    // Colorful wildflowers scattered across the grass
    const flowerColors = ["#ff7aa8", "#ffffff", "#ffe252", "#c38dff", "#ff9d5c"];
    const flowerSpots = [
      [-1.7, 1.6], [-0.9, 1.9], [0.95, 1.85], [1.6, 1.45],
      [-2.5, 0.7], [-1.3, -1.5], [1.2, -1.6], [2.75, -0.45],
      [-0.35, -1.85], [0.45, 2.05], [-2.0, -0.8], [1.85, -1.1]
    ];
    flowerSpots.forEach(([fx, fz], i) => {
      const fl = createFlower(flowerColors[i % flowerColors.length]);
      fl.position.set(fx, 0.07, fz);
      fl.rotation.y = i * 0.9;
      this.world.add(fl);
    });

    // Puffy floating storybook clouds
    const cloudMat = stdMat("#ffffff", 0.92);
    [[-2.8, 3.1, -3.2, 0.7], [0.6, 3.45, -3.9, 0.85], [3.1, 2.95, -2.8, 0.65]].forEach(([cx, cy, cz, cs], i) => {
      const cl = new THREE.Group();
      [[-0.38, 0, 0, 0.34], [0, 0.14, 0, 0.44], [0.38, 0.02, 0, 0.32]].forEach(([ox, oy, oz, r]) => {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), cloudMat);
        puff.position.set(ox, oy, oz);
        cl.add(puff);
      });
      cl.scale.setScalar(cs);
      cl.position.set(cx, cy, cz);
      cl.userData.baseX = cx;
      cl.userData.phase = i * 2.1;
      this.world.add(cl);
      this.clouds.push(cl);
    });
  }

  _buildFigurines() {
    const ids = ["cat", "dog", "fox", "owl", "bear", "frog", "bunny"];
    ids.forEach((id) => {
      const fig = createAnimalFigurine(id);
      this.world.add(fig.root);
      this.animals.set(id, fig);
    });
  }

  _bindEvents() {
    this._onPointerDown = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      this.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.pointerNdc, this.camera);

      const hits = this.raycaster.intersectObjects(this.world.children, true);
      let tappedId = null;
      for (const hit of hits) {
        let obj = hit.object;
        while (obj) {
          if (obj.userData && obj.userData.animalId) {
            tappedId = obj.userData.animalId;
            break;
          }
          obj = obj.parent;
        }
        if (tappedId) break;
      }

      if (tappedId) {
        this.hopAnimal(tappedId, "good");
        this.onAnimalTap(tappedId);
      } else if (this.mode === "focus") {
        this.hopAnimal(this.activeId, "good");
        this.onAnimalTap(this.activeId);
      }
    };

    this.canvas.addEventListener("pointerdown", this._onPointerDown);
    if (typeof ResizeObserver !== "undefined" && this.canvas.parentElement) {
      this._ro = new ResizeObserver(() => this.resize());
      this._ro.observe(this.canvas.parentElement);
    }
    this._onWinResize = () => this.resize();
    window.addEventListener("resize", this._onWinResize);
  }

  resize() {
    const parent = this.canvas.parentElement;
    const w = Math.max(120, Math.floor(parent ? parent.clientWidth : window.innerWidth));
    const h = Math.max(96, Math.floor(parent ? parent.clientHeight : 220));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this._updateCameraGoal(true);
  }

  _updateCameraGoal(immediate = false) {
    const aspect = Math.max(0.6, this.camera.aspect || 1.4);
    if (this.mode === "parade") {
      // Wide sunlit overview of all 6 animals + bunny on the meadow island
      const pull = aspect < 1.35 ? 1.26 : 1.02;
      this.camGoal.set(0, 2.85 * pull, 6.55 * pull);
      this.lookGoal.set(0, 0.62, 0.05);
    } else {
      // Generously framed storybook close-up so full figurine + tall ears + jump headroom stay visible
      const pull = aspect > 2.4 ? 1.15 : (aspect < 1.25 ? 1.12 : 1.04);
      this.camGoal.set(0, 2.05 * pull, 4.95 * pull);
      this.lookGoal.set(0, 0.88, 0.15);
    }
    if (immediate) {
      this.camPos.copy(this.camGoal);
      this.lookCurrent.copy(this.lookGoal);
      this.camera.position.copy(this.camPos);
      this.camera.lookAt(this.lookCurrent);
    }
  }

  setParadeMode(solvedList = []) {
    this.mode = "parade";
    this.partyMode = false;
    this.solvedIds = new Set(solvedList);
    this.pedestal.visible = false;

    const layout = [
      { id: "cat",  x: -2.35, z:  0.65, rot:  0.34, s: 1.04 },
      { id: "dog",  x: -1.42, z: -0.45, rot:  0.22, s: 1.04 },
      { id: "fox",  x: -0.48, z:  0.88, rot:  0.08, s: 1.06 },
      { id: "owl",  x:  0.52, z: -0.52, rot: -0.10, s: 1.05 },
      { id: "bear", x:  1.48, z:  0.72, rot: -0.24, s: 1.06 },
      { id: "frog", x:  2.35, z: -0.15, rot: -0.36, s: 1.04 },
      { id: "bunny", x: -0.05, z: -1.25, rot: 0.04, s: 0.85 }
    ];

    layout.forEach((slot) => {
      const fig = this.animals.get(slot.id);
      if (!fig) return;
      fig.root.visible = true;
      fig.basePos.set(slot.x, 0.08, slot.z);
      fig.baseRotY = slot.rot;
      fig.baseScale = slot.s;
      fig.root.position.copy(fig.basePos);
      fig.root.rotation.y = slot.rot;
      fig.root.scale.setScalar(slot.s);
      fig.crownStar.visible = this.solvedIds.has(slot.id);
    });

    this._updateCameraGoal(false);
  }

  setFocusAnimal(animalId, progressRatio = 0, solvedList = []) {
    this.mode = "focus";
    this.activeId = animalId;
    this.partyMode = false;
    this.solvedIds = new Set(solvedList);
    this.pedestal.visible = true;

    // Pick 2 friendly background companions that join as progress grows
    const others = ["bunny", "fox", "owl", "cat", "dog", "bear", "frog"].filter((id) => id !== animalId);
    const comp1 = others[0];
    const comp2 = others[1];

    this.animals.forEach((fig, id) => {
      if (id === animalId) {
        fig.root.visible = true;
        fig.basePos.set(0, 0.24, 0.18);
        fig.baseRotY = 0;
        fig.baseScale = 1.02;
        fig.root.position.copy(fig.basePos);
        fig.root.rotation.y = 0;
        fig.root.scale.setScalar(1.02);
        fig.crownStar.visible = this.solvedIds.has(id);
      } else if (id === comp1) {
        fig.root.visible = true;
        fig.basePos.set(-1.55, 0.08, -0.45);
        fig.baseRotY = 0.45;
        fig.baseScale = 0.86;
        fig.root.position.copy(fig.basePos);
        fig.root.rotation.y = 0.45;
        fig.root.scale.setScalar(0.86);
        fig.crownStar.visible = false;
      } else if (id === comp2 && progressRatio >= 0.35) {
        fig.root.visible = true;
        fig.basePos.set(1.55, 0.08, -0.42);
        fig.baseRotY = -0.45;
        fig.baseScale = 0.86;
        fig.root.position.copy(fig.basePos);
        fig.root.rotation.y = -0.45;
        fig.root.scale.setScalar(0.86);
        fig.crownStar.visible = false;
      } else {
        fig.root.visible = false;
      }
    });

    this._updateCameraGoal(false);
  }

  hopAnimal(animalId, kind = "good") {
    const fig = this.animals.get(animalId);
    if (!fig || !fig.root.visible) return;
    if (kind === "oops") {
      fig.shakeTime = 0.45;
      return;
    }
    fig.hopTime = 0.001;
    if (kind === "word") {
      fig.hopDuration = 0.82;
      fig.hopHeight = 0.82;
      fig.hopSpin = Math.PI * 2;
      this._spawnBurst(fig.basePos.x, fig.basePos.y + 1.0, fig.basePos.z, ["#ffe047", "#ff77a8", "#6cf29a"], 18);
    } else if (kind === "unit") {
      fig.hopDuration = 0.65;
      fig.hopHeight = 0.58;
      fig.hopSpin = Math.PI * 2;
      this._spawnBurst(fig.basePos.x, fig.basePos.y + 0.9, fig.basePos.z, ["#ffe047", "#7be3ff"], 12);
    } else {
      fig.hopDuration = 0.46;
      fig.hopHeight = 0.36;
      fig.hopSpin = 0;
      this._spawnBurst(fig.basePos.x, fig.basePos.y + 0.85, fig.basePos.z, ["#fff078", "#a8f7a0"], 6);
    }
  }

  triggerWinParty(animalId) {
    this.partyMode = true;
    const friends = ["bunny", "cat", "dog", "fox", "owl", "bear", "frog"].filter((id) => id !== animalId);
    const spots = [
      [-1.55, -0.35, 0.48],
      [1.55, -0.35, -0.48],
      [-2.35, 0.55, 0.62],
      [2.35, 0.55, -0.62]
    ];

    const hero = this.animals.get(animalId);
    if (hero) {
      hero.crownStar.visible = true;
      this.hopAnimal(animalId, "word");
    }

    spots.forEach(([x, z, rot], i) => {
      const fid = friends[i];
      const fig = this.animals.get(fid);
      if (!fig) return;
      fig.root.visible = true;
      fig.basePos.set(x, 0.08, z);
      fig.baseRotY = rot;
      fig.baseScale = 0.9;
      fig.root.position.copy(fig.basePos);
      fig.root.rotation.y = rot;
      fig.root.scale.setScalar(0.9);
      this.hopAnimal(fid, "unit");
    });

    this._spawnBurst(0, 1.3, 0.2, ["#ffe047", "#ff6ea9", "#5ae8ff", "#78f084"], 30);
  }

  _spawnBurst(x, y, z, palette, count) {
    if (this.reducedMotion) return;
    for (let i = 0; i < count; i++) {
      const color = palette[i % palette.length];
      const m = new THREE.Mesh(this.sparkleGeo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1 }));
      m.position.set(x, y, z);
      const a = Math.random() * Math.PI * 2;
      const spd = 0.9 + Math.random() * 2.1;
      this.fxGroup.add(m);
      this.particles.push({
        mesh: m,
        vx: Math.cos(a) * spd,
        vy: 1.8 + Math.random() * 2.6,
        vz: Math.sin(a) * spd,
        life: 0,
        maxLife: 0.65 + Math.random() * 0.45
      });
    }
  }

  _loop() {
    if (this._destroyed) return;
    this._raf = requestAnimationFrame(() => this._loop());

    const dt = Math.min(0.05, this.clock.getDelta());
    this.elapsed += dt;

    // Smooth camera transition
    this.camPos.lerp(this.camGoal, Math.min(1, dt * 6));
    this.lookCurrent.lerp(this.lookGoal, Math.min(1, dt * 6));
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.lookCurrent);

    // Gentle tree & cloud motion
    if (!this.reducedMotion) {
      for (const tree of this.trees) {
        tree.rotation.z = Math.sin(this.elapsed * 1.4 + tree.userData.phase) * 0.032;
      }
      for (const cl of this.clouds) {
        cl.position.x = cl.userData.baseX + Math.sin(this.elapsed * 0.3 + cl.userData.phase) * 0.35;
      }
    }

    // Animate visible 3D animal figurines
    let idx = 0;
    this.animals.forEach((fig) => {
      idx++;
      if (!fig.root.visible) return;

      const t = this.elapsed;
      let yOff = 0;
      let rotY = fig.baseRotY;
      let rotZ = 0;
      let squashY = 1;

      if (!this.reducedMotion) {
        // Cozy breathing & playful idle sway
        yOff += Math.abs(Math.sin(t * 2.3 + idx)) * (this.partyMode ? 0.24 : 0.045);
        if (fig.tail) {
          fig.tail.rotation.y = Math.sin(t * (this.partyMode ? 11 : 5.2) + idx) * 0.34;
        }
        if (fig.leftWing && fig.rightWing) {
          const flap = Math.sin(t * (this.partyMode ? 12 : 3.4) + idx) * (this.partyMode ? 0.42 : 0.12);
          fig.leftWing.rotation.z = 0.22 + flap;
          fig.rightWing.rotation.z = -0.22 - flap;
        }
        if (fig.head) {
          fig.head.rotation.z = Math.sin(t * 1.8 + idx) * 0.055;
        }
        if (fig.crownStar.visible) {
          fig.crownStar.rotation.y = t * 2.4;
          fig.crownStar.position.y = 1.56 + Math.sin(t * 3.5 + idx) * 0.06;
        }
      }

      if (fig.hopTime > 0) {
        fig.hopTime += dt;
        const p = Math.min(1, fig.hopTime / fig.hopDuration);
        yOff += Math.sin(p * Math.PI) * fig.hopHeight;
        rotY += p * fig.hopSpin;
        squashY = 1 + Math.sin(p * Math.PI) * 0.12;
        if (p >= 1) fig.hopTime = 0;
      }

      if (fig.shakeTime > 0) {
        fig.shakeTime = Math.max(0, fig.shakeTime - dt);
        rotZ = Math.sin(fig.shakeTime * 34) * 0.18;
      }

      fig.root.position.set(fig.basePos.x, fig.basePos.y + yOff, fig.basePos.z);
      fig.root.rotation.y = rotY;
      fig.root.rotation.z = rotZ;
      fig.bodyRig.scale.set(1 / Math.sqrt(squashY), squashY, 1 / Math.sqrt(squashY));
    });

    // Update celebration sparkle particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.fxGroup.remove(p.mesh);
        p.mesh.material.dispose();
        this.particles.splice(i, 1);
        continue;
      }
      p.vy -= 6.8 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += dt * 6;
      p.mesh.rotation.y += dt * 5;
      const remain = 1 - p.life / p.maxLife;
      p.mesh.scale.setScalar(Math.max(0.01, remain));
      p.mesh.material.opacity = remain;
    }

    this.renderer.render(this.scene, this.camera);
  }

  destroy() {
    this._destroyed = true;
    cancelAnimationFrame(this._raf);
    if (this._ro) this._ro.disconnect();
    window.removeEventListener("resize", this._onWinResize);
    this.canvas.removeEventListener("pointerdown", this._onPointerDown);
    this.renderer.dispose();
  }
}

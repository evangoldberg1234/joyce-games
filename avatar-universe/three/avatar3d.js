/* Stylized rounded 3D Avatar & Pet builder + procedural animations. */
import * as THREE from '../vendor/three.module.min.js';
import { stdMat, isRealistic } from './materials.js';
import { createContactShadow } from './pbr.js';

function lookupColor(listName, id, fallback) {
  const cat = window.AUCatalog;
  if (cat && cat[listName]) {
    const found = cat.byId(cat[listName], id);
    if (found && found.color) return found.color;
  }
  return fallback;
}

function enableShadows(obj) {
  obj.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
}

function makeStarMesh(radius, depth, mat) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? radius : radius * 0.46;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: depth * 0.35, bevelSize: radius * 0.08, bevelSegments: 2 });
  geo.center();
  return new THREE.Mesh(geo, mat);
}

function buildEyes(kind) {
  const group = new THREE.Group();
  const inkMat = stdMat('#24185c', { kind: 'glass', roughness: 0.14, metalness: 0.08 });
  const whiteMat = stdMat('#ffffff', { kind: 'glass', roughness: 0.08, emissive: '#ffffff', emissiveIntensity: 0.18 });
  const goldMat = stdMat('#ffe14a', { kind: 'gold', roughness: 0.22, metalness: 0.35, emissive: '#ffbe0b', emissiveIntensity: 0.28 });

  const makeEye = (side) => {
    const sx = side === 'left' ? -0.145 : 0.145;
    const eye = new THREE.Group();
    eye.position.set(sx, 0.04, 0.355);

    if (kind === 'cool') return eye;
    if (kind === 'wink' && side === 'left') {
      const arc = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.014, 8, 16, Math.PI), inkMat);
      arc.rotation.z = Math.PI;
      arc.position.y = 0.01;
      eye.add(arc);
      return eye;
    }
    if (kind === 'sleepy') {
      const arc = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.014, 8, 16, Math.PI), inkMat);
      arc.position.y = -0.02;
      eye.add(arc);
      return eye;
    }
    if (kind === 'starry') {
      const star = makeStarMesh(0.068, 0.016, goldMat);
      eye.add(star);
      const shine = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 8), whiteMat);
      shine.position.set(0.016, 0.018, 0.018);
      eye.add(shine);
      return eye;
    }
    const ry = kind === 'wow' ? 0.066 : 0.056;
    const rx = kind === 'wow' ? 0.052 : 0.046;
    const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 12), inkMat);
    ball.scale.set(rx, ry, 0.028);
    eye.add(ball);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.017, 8, 8), whiteMat);
    glint.position.set(0.016, 0.018, 0.024);
    eye.add(glint);
    const glint2 = new THREE.Mesh(new THREE.SphereGeometry(0.009, 6, 6), whiteMat);
    glint2.position.set(-0.014, -0.016, 0.023);
    eye.add(glint2);
    return eye;
  };

  const left = makeEye('left');
  const right = makeEye('right');
  group.add(left, right);

  if (kind === 'cool') {
    const shadeMat = stdMat('#1f1942', { kind: 'glass', roughness: 0.06, metalness: 0.45 });
    const rimMat = stdMat('#ffe14a', { kind: 'gold', roughness: 0.22, metalness: 0.5 });
    const lensL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.04), shadeMat);
    lensL.position.set(-0.145, 0.04, 0.37);
    const lensR = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.04), shadeMat);
    lensR.position.set(0.145, 0.04, 0.37);
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.025, 0.03), rimMat);
    bridge.position.set(0, 0.055, 0.375);
    group.add(lensL, lensR, bridge);
  }

  // Cute mouth
  if (kind === 'wow') {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 10), stdMat('#c94a6a', { roughness: 0.4 }));
    m.scale.set(0.95, 1.15, 0.55);
    m.position.set(0, -0.105, 0.36);
    group.add(m);
  } else {
    const smile = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.013, 8, 16, Math.PI * 0.85), inkMat);
    smile.rotation.z = Math.PI + Math.PI * 0.075;
    smile.position.set(0, -0.075, 0.356);
    group.add(smile);
  }

  // Rosy blush cheeks
  const blushMat = stdMat('#ff7fa8', { roughness: 0.7, transparent: true, opacity: 0.55 });
  const cheekL = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), blushMat);
  cheekL.scale.set(1.2, 0.75, 0.35);
  cheekL.position.set(-0.22, -0.045, 0.31);
  const cheekR = cheekL.clone();
  cheekR.position.x = 0.22;
  group.add(cheekL, cheekR);

  group.userData.blinkTargets = [left, right];
  return group;
}

function buildHair(style, hairColor) {
  const group = new THREE.Group();
  if (style === 'bald') return group;
  const mat = stdMat(hairColor, { kind: 'hair', roughness: 0.48, metalness: 0.04 });

  // Base cap on top & back of head (leaves the entire face open and expressive!)
  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(0.415, 22, 18, 0, Math.PI * 2, 0, Math.PI * 0.45),
    mat
  );
  cap.position.set(0, 0.04, -0.02);
  cap.rotation.x = -0.34;
  group.add(cap);

  // Back-of-head hair shell
  const backShell = new THREE.Mesh(
    new THREE.SphereGeometry(0.41, 20, 16, Math.PI * 0.15, Math.PI * 0.7, Math.PI * 0.2, Math.PI * 0.62),
    mat
  );
  backShell.rotation.y = Math.PI;
  backShell.position.set(0, 0.02, -0.03);
  group.add(backShell);

  if (style === 'short') {
    const bangs = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10), mat);
    bangs.scale.set(1.42, 0.44, 0.56);
    bangs.position.set(0, 0.29, 0.22);
    group.add(bangs);
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.2, 10), mat);
    tuft.position.set(0.05, 0.46, 0.08);
    tuft.rotation.z = -0.35;
    group.add(tuft);
  } else if (style === 'bob') {
    const back = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 16), mat);
    back.scale.set(1.04, 1.0, 0.76);
    back.position.set(0, -0.04, -0.14);
    group.add(back);
    for (const s of [-1, 1]) {
      const side = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.22, 8, 12), mat);
      side.position.set(s * 0.36, -0.05, 0.02);
      group.add(side);
    }
    const bangs = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10), mat);
    bangs.scale.set(1.46, 0.42, 0.52);
    bangs.position.set(0, 0.29, 0.22);
    group.add(bangs);
  } else if (style === 'long') {
    const back = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.56, 10, 16), mat);
    back.scale.set(1.22, 1, 0.58);
    back.position.set(0, -0.26, -0.22);
    group.add(back);
    for (const s of [-1, 1]) {
      const lock = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.46, 8, 12), mat);
      lock.position.set(s * 0.36, -0.2, 0.0);
      lock.rotation.z = s * 0.08;
      group.add(lock);
    }
    const bangs = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10), mat);
    bangs.scale.set(1.46, 0.42, 0.52);
    bangs.position.set(0, 0.29, 0.22);
    group.add(bangs);
  } else if (style === 'curly') {
    const puffs = [
      [0, 0.38, 0.06, 0.19],
      [-0.24, 0.3, 0.08, 0.18],
      [0.24, 0.3, 0.08, 0.18],
      [-0.38, 0.08, -0.02, 0.19],
      [0.38, 0.08, -0.02, 0.19],
      [-0.34, -0.14, -0.08, 0.17],
      [0.34, -0.14, -0.08, 0.17],
      [0, 0.14, -0.34, 0.24],
      [-0.22, -0.08, -0.3, 0.2],
      [0.22, -0.08, -0.3, 0.2]
    ];
    for (const [x, y, z, r] of puffs) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), mat);
      m.position.set(x, y, z);
      group.add(m);
    }
  } else if (style === 'puffs') {
    const tieMat = stdMat('#ffe14a', { roughness: 0.4 });
    for (const s of [-1, 1]) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.25, 16, 14), mat);
      puff.position.set(s * 0.48, 0.22, -0.04);
      group.add(puff);
      const tie = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.032, 8, 16), tieMat);
      tie.position.set(s * 0.35, 0.18, -0.02);
      tie.rotation.y = Math.PI / 2;
      group.add(tie);
    }
  } else if (style === 'bun') {
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 14), mat);
    bun.position.set(0, 0.5, -0.06);
    group.add(bun);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.032, 8, 16), stdMat('#ff5d8f', { roughness: 0.4 }));
    band.rotation.x = Math.PI / 2;
    band.position.set(0, 0.39, -0.05);
    group.add(band);
  } else if (style === 'braids') {
    const tieMat = stdMat('#ffe14a', { roughness: 0.35 });
    for (const s of [-1, 1]) {
      for (let k = 0; k < 4; k++) {
        const bead = new THREE.Mesh(new THREE.SphereGeometry(0.105 - k * 0.012, 12, 10), mat);
        bead.position.set(s * (0.37 + k * 0.025), 0.04 - k * 0.15, -0.04 + k * 0.02);
        group.add(bead);
      }
      const tie = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.024, 8, 14), tieMat);
      tie.rotation.x = Math.PI / 2;
      tie.position.set(s * 0.44, -0.44, 0.02);
      group.add(tie);
    }
  }

  return group;
}

function buildHat(kind, clothColor) {
  const group = new THREE.Group();
  if (!kind || kind === 'none') return group;

  if (kind === 'crown') {
    const goldMat = stdMat('#ffd23f', { kind: 'gold', roughness: 0.2, metalness: 0.85, emissive: '#ff9f1c', emissiveIntensity: 0.12 });
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.13, 18), goldMat);
    band.position.y = 0.42;
    group.add(band);
    const gems = ['#ff5d8f', '#49d6ff', '#6ee798', '#ff5d8f', '#49d6ff'];
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.16, 8), goldMat);
      tip.position.set(Math.cos(a) * 0.2, 0.53, Math.sin(a) * 0.2);
      group.add(tip);
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.036, 0), stdMat(gems[i], { kind: 'gem', roughness: 0.1, metalness: 0.15, emissive: gems[i], emissiveIntensity: 0.25 }));
      gem.position.set(Math.cos(a) * 0.23, 0.43, Math.sin(a) * 0.23);
      group.add(gem);
    }
  } else if (kind === 'bow') {
    const bowMat = stdMat('#ff5d8f', { kind: 'fabric', roughness: 0.5 });
    const loopL = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 10), bowMat);
    loopL.scale.set(1.3, 0.78, 0.55);
    loopL.position.set(-0.15, 0.43, 0.12);
    loopL.rotation.z = 0.22;
    const loopR = loopL.clone();
    loopR.position.x = 0.15;
    loopR.rotation.z = -0.22;
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), stdMat('#ffe14a', { roughness: 0.35 }));
    knot.position.set(0, 0.42, 0.14);
    group.add(loopL, loopR, knot);
  } else if (kind === 'cap') {
    const capMat = stdMat(clothColor, { roughness: 0.55 });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.43, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.46), capMat);
    dome.position.y = 0.06;
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.04, 16, 1, false, -Math.PI * 0.45, Math.PI * 0.9), stdMat('#ffe14a', { roughness: 0.45 }));
    brim.position.set(0, 0.2, 0.28);
    brim.rotation.x = 0.12;
    const btn = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), stdMat('#ffffff', { roughness: 0.4 }));
    btn.position.set(0, 0.49, 0);
    group.add(dome, brim, btn);
  } else if (kind === 'flower') {
    const petalMat = stdMat('#ff8bd2', { roughness: 0.45 });
    const flower = new THREE.Group();
    flower.position.set(0.24, 0.4, 0.14);
    flower.rotation.set(0.25, 0.2, -0.35);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), petalMat);
      p.scale.set(1.25, 0.55, 0.9);
      p.position.set(Math.cos(a) * 0.11, 0, Math.sin(a) * 0.11);
      flower.add(p);
    }
    const center = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), stdMat('#ffe14a', { roughness: 0.3 }));
    center.position.y = 0.025;
    flower.add(center);
    group.add(flower);
  } else if (kind === 'phones') {
    const bandMat = stdMat('#3d7eff', { roughness: 0.35, metalness: 0.2 });
    const padMat = stdMat('#ff5d8f', { roughness: 0.5 });
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.04, 10, 24, Math.PI), bandMat);
    band.position.y = 0.05;
    group.add(band);
    for (const s of [-1, 1]) {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.09, 16), padMat);
      cup.rotation.z = Math.PI / 2;
      cup.position.set(s * 0.43, 0.03, 0);
      group.add(cup);
    }
  } else if (kind === 'antenna') {
    const stemMat = stdMat('#d4e4ff', { roughness: 0.3, metalness: 0.5 });
    const orbMat = stdMat('#49d6ff', { roughness: 0.2, emissive: '#49d6ff', emissiveIntensity: 0.6 });
    for (const s of [-1, 1]) {
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.28, 8), stemMat);
      stem.position.set(s * 0.15, 0.48, 0);
      stem.rotation.z = -s * 0.28;
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.072, 12, 10), orbMat);
      orb.position.set(s * 0.2, 0.63, 0);
      group.add(stem, orb);
    }
  }

  return group;
}

function buildPet(kind) {
  const group = new THREE.Group();
  if (!kind || kind === 'none') return group;

  const inkMat = stdMat('#24185c', { roughness: 0.3 });
  const addEyes = (parent, y, z, spacing = 0.075) => {
    for (const s of [-1, 1]) {
      const e = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), inkMat);
      e.position.set(s * spacing, y, z);
      parent.add(e);
    }
  };

  if (kind === 'star') {
    const star = makeStarMesh(0.24, 0.08, stdMat('#ffe14a', { roughness: 0.25, emissive: '#ffb703', emissiveIntensity: 0.45 }));
    addEyes(star, 0.01, 0.07, 0.065);
    group.add(star);
    group.userData.floatY = 0.55;
    return group;
  }

  const colors = {
    cat: '#ffb07c',
    dog: '#c98850',
    bunny: '#fff4f8',
    dragon: '#4cd97b',
    owl: '#8d6bd6'
  };
  const bodyMat = stdMat(colors[kind] || '#ffb07c', { kind: 'fabric', roughness: 0.72 });
  const bellyMat = stdMat('#fff7e8', { kind: 'fabric', roughness: 0.8 });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 14), bodyMat);
  body.scale.set(1, 0.92, 1.05);
  body.position.y = 0.2;
  group.add(body);

  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), bellyMat);
  belly.position.set(0, 0.17, 0.11);
  group.add(belly);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 14), bodyMat);
  head.position.set(0, 0.42, 0.05);
  group.add(head);
  addEyes(head, 0.03, 0.155, 0.065);

  if (kind === 'cat') {
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.14, 8), bodyMat);
      ear.position.set(s * 0.11, 0.59, 0.04);
      ear.rotation.z = -s * 0.22;
      group.add(ear);
    }
    const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.2, 6, 8), bodyMat);
    tail.position.set(0, 0.26, -0.22);
    tail.rotation.x = -0.6;
    group.add(tail);
  } else if (kind === 'dog') {
    const earMat = stdMat('#8a5228', { roughness: 0.6 });
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.12, 6, 8), earMat);
      ear.position.set(s * 0.17, 0.42, 0.04);
      ear.rotation.z = s * 0.25;
      group.add(ear);
    }
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), inkMat);
    nose.position.set(0, 0.41, 0.23);
    group.add(nose);
  } else if (kind === 'bunny') {
    const innerMat = stdMat('#ff9ec4', { roughness: 0.6 });
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.046, 0.2, 6, 10), bodyMat);
      ear.position.set(s * 0.085, 0.68, 0.02);
      ear.rotation.z = -s * 0.1;
      group.add(ear);
      const inner = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.14, 6, 8), innerMat);
      inner.position.set(s * 0.085, 0.68, 0.05);
      inner.rotation.z = -s * 0.1;
      group.add(inner);
    }
    const tail = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), bellyMat);
    tail.position.set(0, 0.18, -0.22);
    group.add(tail);
  } else if (kind === 'dragon') {
    const wingMat = stdMat('#ffe14a', { roughness: 0.4, emissive: '#ffaa00', emissiveIntensity: 0.15 });
    for (const s of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.11, 6), wingMat);
      horn.position.set(s * 0.09, 0.59, 0.02);
      horn.rotation.z = -s * 0.25;
      group.add(horn);
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.13, 0.03), wingMat);
      wing.position.set(s * 0.24, 0.3, -0.06);
      wing.rotation.z = s * 0.35;
      group.add(wing);
    }
  } else if (kind === 'owl') {
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.09, 6), stdMat('#ffb703', { roughness: 0.35 }));
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, 0.41, 0.23);
    group.add(beak);
    for (const s of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), stdMat('#6846b8', { roughness: 0.55 }));
      wing.scale.set(0.45, 1.2, 0.9);
      wing.position.set(s * 0.2, 0.23, 0);
      group.add(wing);
    }
  }

  group.userData.floatY = 0;
  return group;
}

export function createAvatar3D(spec = {}, opts = {}) {
  const skinColor = lookupColor('skins', spec.skin, '#fdc9a3');
  const hairColor = lookupColor('hairColors', spec.hairColor, '#7b4bff');
  const clothColor = lookupColor('clothColors', spec.outfitColor, '#ff5d8f');

  const root = new THREE.Group();
  const rig = new THREE.Group();
  root.add(rig);

  const skinMat = stdMat(skinColor, { kind: 'skin', roughness: 0.58 });
  const clothMat = stdMat(clothColor, { kind: spec.outfit === 'spacesuit' ? 'metal' : 'fabric', roughness: 0.52 });
  const shoeMat = stdMat('#2c225a', { kind: 'leather', roughness: 0.42 });
  const accentMat = stdMat('#fffdf8', { kind: 'fabric', roughness: 0.45 });
  const goldMat = stdMat('#ffe14a', { kind: 'gold', roughness: 0.25, metalness: 0.65 });

  // Torso group
  const torso = new THREE.Group();
  torso.position.y = 0.72;
  rig.add(torso);

  const outfit = spec.outfit || 'dress';
  if (outfit === 'dress') {
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.37, 0.56, 20), clothMat);
    skirt.position.y = -0.02;
    torso.add(skirt);
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.04, 8, 18), accentMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.25;
    torso.add(collar);
  } else if (outfit === 'hoodie') {
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.26, 10, 18), clothMat);
    body.scale.set(1.06, 1, 0.92);
    torso.add(body);
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.14, 0.08), stdMat('#ffffff', { roughness: 0.6, transparent: true, opacity: 0.35 }));
    pocket.position.set(0, -0.08, 0.22);
    torso.add(pocket);
    const hood = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.065, 10, 18), clothMat);
    hood.rotation.x = Math.PI / 2 + 0.2;
    hood.position.set(0, 0.24, -0.05);
    torso.add(hood);
  } else if (outfit === 'spacesuit') {
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.26, 10, 18), accentMat);
    torso.add(body);
    const chest = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.1), clothMat);
    chest.position.set(0, 0.06, 0.22);
    torso.add(chest);
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.16), clothMat);
    pack.position.set(0, 0.04, -0.23);
    torso.add(pack);
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.07, 18), goldMat);
    belt.position.y = -0.11;
    torso.add(belt);
  } else if (outfit === 'overalls') {
    const shirt = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.26, 10, 18), accentMat);
    torso.add(shirt);
    const bibs = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.25, 0.32, 18), clothMat);
    bibs.position.y = -0.07;
    torso.add(bibs);
    for (const s of [-1, 1]) {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.05), clothMat);
      strap.position.set(s * 0.1, 0.13, 0.2);
      torso.add(strap);
      const btn = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), goldMat);
      btn.position.set(s * 0.1, 0.06, 0.235);
      torso.add(btn);
    }
  } else {
    // jumpsuit or cape
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.23, 0.28, 10, 18), clothMat);
    torso.add(body);
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.065, 18), goldMat);
    belt.position.y = -0.08;
    torso.add(belt);
    if (outfit === 'cape') {
      const capePivot = new THREE.Group();
      capePivot.position.set(0, 0.22, -0.2);
      const capeMesh = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.56, 0.04), stdMat('#ff5d8f', { kind: 'fabric', roughness: 0.6 }));
      capeMesh.position.set(0, -0.28, -0.04);
      capeMesh.rotation.x = 0.2;
      capePivot.add(capeMesh);
      torso.add(capePivot);
      root.userData.cape = capePivot;
      const star = makeStarMesh(0.09, 0.02, goldMat);
      star.position.set(0, 0.06, 0.24);
      torso.add(star);
    }
  }

  // Head group
  const head = new THREE.Group();
  head.position.y = 1.28;
  rig.add(head);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.38, 24, 20), skinMat);
  skull.scale.set(1.03, 0.98, 0.98);
  head.add(skull);

  // Cute ears
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), skinMat);
    ear.position.set(s * 0.37, 0.0, -0.02);
    head.add(ear);
  }

  const face = buildEyes(spec.eyes || 'happy');
  head.add(face);
  head.add(buildHair(spec.hair || 'bob', hairColor));
  head.add(buildHat(spec.hat || 'none', clothColor));

  // Arms
  const makeArm = (side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.31, 0.92, 0);
    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.078, 0.2, 8, 12), outfit === 'spacesuit' ? accentMat : clothMat);
    sleeve.position.y = -0.15;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), skinMat);
    hand.position.y = -0.3;
    pivot.add(sleeve, hand);
    pivot.rotation.z = side * 0.16;
    rig.add(pivot);
    return pivot;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  // Legs
  const makeLeg = (side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.125, 0.44, 0);
    const legMat = outfit === 'dress' ? skinMat : clothMat;
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.082, 0.22, 8, 12), legMat);
    leg.position.y = -0.18;
    const shoe = new THREE.Mesh(new THREE.SphereGeometry(0.105, 12, 10), shoeMat);
    shoe.scale.set(0.95, 0.68, 1.32);
    shoe.position.set(0, -0.36, 0.04);
    pivot.add(leg, shoe);
    rig.add(pivot);
    return pivot;
  };
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  // Companion Pet
  let pet = null;
  if (spec.pet && spec.pet !== 'none' && !opts.noPet) {
    pet = buildPet(spec.pet);
    pet.position.set(0.76, pet.userData.floatY || 0, 0.15);
    root.add(pet);
  }

  enableShadows(root);

  // Soft ground contact shadow disc in Realistic Mode
  let contactShadow = null;
  if (isRealistic() && !opts.noShadowDisc) {
    contactShadow = createContactShadow(0.56, 0.85);
    root.add(contactShadow);
  }

  root.userData.rig = rig;
  root.userData.head = head;
  root.userData.torso = torso;
  root.userData.leftArm = leftArm;
  root.userData.rightArm = rightArm;
  root.userData.leftLeg = leftLeg;
  root.userData.rightLeg = rightLeg;
  root.userData.pet = pet;
  root.userData.contactShadow = contactShadow;
  root.userData.blinkTargets = face.userData.blinkTargets || [];
  root.userData.emote = null;
  root.userData.emoteTime = 0;
  root.userData.walkPhase = 0;
  return root;
}

export function triggerAvatarEmote(avatar, emote) {
  if (!avatar) return;
  avatar.userData.emote = emote;
  avatar.userData.emoteTime = 0;
}

export function animateAvatar3D(avatar, dt, time, opts = {}) {
  if (!avatar || !avatar.userData.rig) return;
  const u = avatar.userData;
  const speed = opts.speed || 0;
  const airborne = !!opts.airborne;

  // Idle breathing
  const breathe = Math.sin(time * 2.8);
  u.rig.position.y = breathe * 0.022;
  u.head.rotation.x = Math.sin(time * 1.9) * 0.035;
  u.head.rotation.z = Math.sin(time * 1.3) * 0.03;

  // Periodic blinking
  const blinkCycle = time % 4.2;
  const blinkScaleY = blinkCycle > 4.02 ? Math.max(0.12, Math.abs(Math.sin((blinkCycle - 4.02) * Math.PI / 0.18))) : 1;
  for (const eye of u.blinkTargets) {
    eye.scale.y = blinkScaleY;
  }

  // Walk cycle vs idle
  if (airborne) {
    u.leftArm.rotation.x = -0.9;
    u.rightArm.rotation.x = -0.9;
    u.leftArm.rotation.z = -0.5;
    u.rightArm.rotation.z = 0.5;
    u.leftLeg.rotation.x = 0.4;
    u.rightLeg.rotation.x = -0.35;
  } else if (speed > 0.12) {
    u.walkPhase += dt * Math.min(14, 6 + speed * 1.4);
    const swing = Math.sin(u.walkPhase);
    u.leftLeg.rotation.x = swing * 0.72;
    u.rightLeg.rotation.x = -swing * 0.72;
    u.leftArm.rotation.x = -swing * 0.62;
    u.rightArm.rotation.x = swing * 0.62;
    u.leftArm.rotation.z = -0.18;
    u.rightArm.rotation.z = 0.18;
    u.rig.position.y += Math.abs(swing) * 0.07;
  } else {
    u.leftLeg.rotation.x *= 0.85;
    u.rightLeg.rotation.x *= 0.85;
    u.leftArm.rotation.x *= 0.85;
    u.rightArm.rotation.x *= 0.85;
    u.leftArm.rotation.z = -0.16 - breathe * 0.03;
    u.rightArm.rotation.z = 0.16 + breathe * 0.03;
  }

  // Active playful emote (Wave / Spin / Jump / Dance)
  if (u.emote) {
    u.emoteTime += dt;
    const t = u.emoteTime;
    if (u.emote === 'wave') {
      u.rightArm.rotation.z = 2.4 + Math.sin(t * 14) * 0.35;
      u.rightArm.rotation.x = -0.25;
      u.head.rotation.z = -0.12;
      if (t > 1.8) u.emote = null;
    } else if (u.emote === 'spin') {
      const p = Math.min(1, t / 0.85);
      u.rig.rotation.y = p * Math.PI * 2;
      u.rig.position.y += Math.sin(p * Math.PI) * 0.25;
      u.leftArm.rotation.z = -0.9;
      u.rightArm.rotation.z = 0.9;
      if (t > 0.85) {
        u.rig.rotation.y = 0;
        u.emote = null;
      }
    } else if (u.emote === 'jump') {
      const p = Math.min(1, t / 0.72);
      u.rig.position.y += Math.sin(p * Math.PI) * 0.88;
      u.leftArm.rotation.z = -1.2;
      u.rightArm.rotation.z = 1.2;
      u.leftLeg.rotation.x = 0.35;
      u.rightLeg.rotation.x = -0.35;
      if (t > 0.72) u.emote = null;
    } else if (u.emote === 'dance') {
      u.rig.position.y += Math.abs(Math.sin(t * 9)) * 0.16;
      u.rig.rotation.y = Math.sin(t * 4.5) * 0.5;
      u.leftArm.rotation.z = -1.1 + Math.sin(t * 9) * 0.55;
      u.rightArm.rotation.z = 1.1 + Math.sin(t * 9) * 0.55;
      u.leftLeg.rotation.x = Math.sin(t * 9) * 0.4;
      u.rightLeg.rotation.x = -Math.sin(t * 9) * 0.4;
      u.head.rotation.z = Math.sin(t * 4.5) * 0.18;
      if (t > 2.6) {
        u.rig.rotation.y = 0;
        u.emote = null;
      }
    }
  } else {
    u.rig.rotation.y *= 0.85;
  }

  // Cape flutter
  if (u.cape) {
    u.cape.rotation.x = 0.16 + Math.sin(time * 4.2) * 0.08 + Math.min(0.45, speed * 0.08);
  }

  // Companion pet bobbing
  if (u.pet) {
    const baseY = u.pet.userData.floatY || 0;
    u.pet.position.y = baseY + Math.abs(Math.sin(time * 3.8)) * (baseY > 0 ? 0.18 : 0.12);
    u.pet.rotation.y = Math.sin(time * 1.6) * 0.25;
  }

  // Contact shadow subtly shrinks & softens when leaping
  if (u.contactShadow) {
    const lift = Math.max(0, avatar.position.y + u.rig.position.y);
    const s = Math.max(0.45, 1.0 - lift * 0.25);
    u.contactShadow.scale.setScalar(s);
    u.contactShadow.material.opacity = Math.max(0.18, 0.85 - lift * 0.35);
  }
}

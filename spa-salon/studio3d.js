/* Spa Salon 3D Boutique Studio (Three.js)
   Sunlit salon environment with stylized 3D guest bust, side styling mannequin,
   layered 3D hairstyles, makeup, spa masks + steam particles, and 3D nail studio. */
import * as THREE from '../avatar-universe/vendor/three.module.min.js';
import { OrbitControls } from '../avatar-universe/vendor/OrbitControls.js';

const GUEST_EYES = {
  mia: '#3f8fd4',
  leo: '#6c4223',
  noa: '#218f82',
  ava: '#7d4cb8'
};

const HIGHLIGHTS = {
  none: null,
  rosegold: '#f7a9c8',
  sunlit: '#ffe38a',
  lilac: '#c79dff',
  ocean: '#67e0e8'
};

const MAKEUP_SHADOW = {
  'pink-sparkle': '#ff99cc',
  fresh: null,
  mermaid: '#4fdcc8',
  star: '#ffd059',
  berry: '#b84c82',
  sunshine: '#ffb766'
};

const CAM_PRESETS = {
  salon: { pos: [0.35, 1.85, 4.35], target: [0.22, 1.32, 0] },
  hair:  { pos: [0.45, 2.05, 4.1],  target: [0.28, 1.55, 0] },
  face:  { pos: [-0.28, 1.72, 2.45], target: [-0.28, 1.52, 0.05] },
  nails: { pos: [-0.28, 1.34, 2.15], target: [-0.28, 0.78, 0.88] },
  score: { pos: [0.0, 1.75, 3.15], target: [0.0, 1.38, 0] }
};

function mat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness !== undefined ? opts.roughness : 0.45,
    metalness: opts.metalness !== undefined ? opts.metalness : 0.05,
    emissive: opts.emissive || '#000000',
    emissiveIntensity: opts.emissiveIntensity || 0,
    transparent: !!opts.transparent,
    opacity: opts.opacity !== undefined ? opts.opacity : 1,
    side: opts.side || THREE.FrontSide
  });
}

function glossMat(color, opts = {}) {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness: opts.roughness !== undefined ? opts.roughness : 0.14,
    metalness: opts.metalness !== undefined ? opts.metalness : 0.08,
    clearcoat: opts.clearcoat !== undefined ? opts.clearcoat : 0.9,
    clearcoatRoughness: opts.clearcoatRoughness !== undefined ? opts.clearcoatRoughness : 0.08,
    emissive: opts.emissive || '#000000',
    emissiveIntensity: opts.emissiveIntensity || 0,
    transparent: !!opts.transparent,
    opacity: opts.opacity !== undefined ? opts.opacity : 1
  });
}

function setShadows(obj, cast = true, receive = true) {
  obj.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = cast;
      child.receiveShadow = receive;
    }
  });
}

function makeStarMesh(radius, depth, material) {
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
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: depth * 0.35,
    bevelSize: radius * 0.08,
    bevelSegments: 2
  });
  geo.center();
  return new THREE.Mesh(geo, material);
}

function makeHeartMesh(size, depth, material) {
  const shape = new THREE.Shape();
  const s = size;
  shape.moveTo(0, -s * 0.65);
  shape.bezierCurveTo(s * 0.9, -s * 0.1, s * 0.85, s * 0.85, 0, s * 0.35);
  shape.bezierCurveTo(-s * 0.85, s * 0.85, -s * 0.9, -s * 0.1, 0, -s * 0.65);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: depth * 0.3,
    bevelSize: size * 0.08,
    bevelSegments: 2
  });
  geo.center();
  return new THREE.Mesh(geo, material);
}

function makeCucumberTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#4c9332';
  g.beginPath();
  g.arc(64, 64, 62, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#c8ef9f';
  g.beginPath();
  g.arc(64, 64, 52, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#a5db72';
  g.beginPath();
  g.arc(64, 64, 34, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#eefad8';
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    g.save();
    g.translate(64 + Math.cos(a) * 20, 64 + Math.sin(a) * 20);
    g.rotate(a);
    g.beginPath();
    g.ellipse(0, 0, 7, 3.2, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeMarbleTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, '#fffaf7');
  grad.addColorStop(0.5, '#fef0f5');
  grad.addColorStop(1, '#fff8f3');
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);
  g.strokeStyle = 'rgba(210, 175, 195, 0.25)';
  g.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    g.beginPath();
    g.moveTo(0, i * 36 + 10);
    g.bezierCurveTo(80, i * 36 - 14, 170, i * 36 + 26, 256, i * 36 + 4);
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function makeMirrorTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 384;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 256, 384);
  grad.addColorStop(0, '#fff9fe');
  grad.addColorStop(0.35, '#fde8f6');
  grad.addColorStop(0.68, '#f5d9f4');
  grad.addColorStop(1, '#fff3fb');
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 384);

  // Soft diagonal glossy reflection streaks
  g.fillStyle = 'rgba(255, 255, 255, 0.45)';
  g.beginPath();
  g.moveTo(40, 0); g.lineTo(100, 0); g.lineTo(10, 384); g.lineTo(-50, 384);
  g.closePath();
  g.fill();

  g.fillStyle = 'rgba(255, 255, 255, 0.28)';
  g.beginPath();
  g.moveTo(125, 0); g.lineTo(155, 0); g.lineTo(65, 384); g.lineTo(35, 384);
  g.closePath();
  g.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.repeat.set(0.42, 0.38);
  tex.offset.set(0.5, 0.42);
  return tex;
}

function buildBoutiqueSalon(marbleTex) {
  const group = new THREE.Group();
  const mirrorTex = makeMirrorTexture();

  // Warm sunlit vanity counter
  const counterMat = new THREE.MeshStandardMaterial({
    map: marbleTex,
    roughness: 0.28,
    metalness: 0.04
  });
  const counter = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.28, 3.2), counterMat);
  counter.position.set(0, 0.56, 0.2);
  counter.receiveShadow = true;
  group.add(counter);

  // Brass front trim along counter
  const goldMat = mat('#e7bd6b', { roughness: 0.22, metalness: 0.72 });
  const trim = new THREE.Mesh(new THREE.BoxGeometry(7.22, 0.055, 0.06), goldMat);
  trim.position.set(0, 0.68, 1.78);
  group.add(trim);

  // Fluted pastel counter base
  const baseBody = new THREE.Mesh(
    new THREE.BoxGeometry(7.0, 0.9, 2.8),
    mat('#f6d7ea', { roughness: 0.65 })
  );
  baseBody.position.set(0, -0.02, 0.1);
  group.add(baseBody);

  // Back sunlit salon wall with wainscoting panels
  const backWall = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 8),
    mat('#ffeef7', { roughness: 0.85 })
  );
  backWall.position.set(0, 2.8, -1.55);
  backWall.receiveShadow = true;
  group.add(backWall);

  const rail = new THREE.Mesh(new THREE.BoxGeometry(14, 0.08, 0.08), mat('#f4cde3', { roughness: 0.5 }));
  rail.position.set(0, 1.5, -1.5);
  group.add(rail);

  // Arched Hollywood vanity mirror
  const mirrorGroup = new THREE.Group();
  mirrorGroup.position.set(-0.1, 2.02, -1.42);

  const archShape = new THREE.Shape();
  archShape.moveTo(-1.35, -1.15);
  archShape.lineTo(-1.35, 0.25);
  archShape.absarc(0, 0.25, 1.35, Math.PI, 0, true);
  archShape.lineTo(1.35, -1.15);
  archShape.closePath();

  const frameGeo = new THREE.ExtrudeGeometry(archShape, {
    depth: 0.09,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.04,
    bevelSegments: 3
  });
  const frame = new THREE.Mesh(frameGeo, goldMat);
  frame.position.z = -0.04;
  mirrorGroup.add(frame);

  const glassShape = new THREE.Shape();
  glassShape.moveTo(-1.2, -1.03);
  glassShape.lineTo(-1.2, 0.25);
  glassShape.absarc(0, 0.25, 1.2, Math.PI, 0, true);
  glassShape.lineTo(1.2, -1.03);
  glassShape.closePath();
  const glass = new THREE.Mesh(
    new THREE.ShapeGeometry(glassShape),
    new THREE.MeshStandardMaterial({
      map: mirrorTex,
      color: '#ffffff',
      roughness: 0.14,
      metalness: 0.04,
      emissive: '#ffe9f7',
      emissiveIntensity: 0.22
    })
  );
  glass.position.z = 0.092;
  mirrorGroup.add(glass);

  // Warm Hollywood vanity bulbs along the mirror arch
  const bulbMat = mat('#fff8df', { roughness: 0.15, emissive: '#ffe7a6', emissiveIntensity: 0.9 });
  const bulbGeo = new THREE.SphereGeometry(0.068, 12, 10);
  const bulbPositions = [
    [-1.26, -0.78], [-1.26, -0.25], [-1.26, 0.25],
    [-1.08, 0.85], [-0.62, 1.32], [0, 1.5],
    [0.62, 1.32], [1.08, 0.85],
    [1.26, 0.25], [1.26, -0.25], [1.26, -0.78]
  ];
  bulbPositions.forEach(([bx, by]) => {
    const bulb = new THREE.Mesh(bulbGeo, bulbMat);
    bulb.position.set(bx, by, 0.115);
    mirrorGroup.add(bulb);
  });
  group.add(mirrorGroup);

  // Boutique vanity props (left side: perfume bottle + potted pastel succulent + makeup brushes)
  const perfume = new THREE.Group();
  perfume.position.set(-1.92, 0.7, -0.35);
  const bottle = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.19, 1),
    glossMat('#ff9ec8', { roughness: 0.1, transparent: true, opacity: 0.82 })
  );
  bottle.scale.set(1, 1.05, 0.72);
  bottle.position.y = 0.18;
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.09, 14), goldMat);
  collar.position.y = 0.39;
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 10), glossMat('#fff4f8', { roughness: 0.12 }));
  cap.position.y = 0.49;
  perfume.add(bottle, collar, cap);
  setShadows(perfume);
  group.add(perfume);

  // Cute brush cup with pastel brushes
  const cupGroup = new THREE.Group();
  cupGroup.position.set(-1.55, 0.7, -0.68);
  const cup = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.1, 0.28, 18),
    glossMat('#ffffff', { roughness: 0.22 })
  );
  cup.position.y = 0.14;
  const cupRim = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.015, 8, 20), goldMat);
  cupRim.rotation.x = Math.PI / 2;
  cupRim.position.y = 0.28;
  cupGroup.add(cup, cupRim);
  const brushCols = ['#ff85b5', '#b88cff', '#7ad8c9'];
  for (let i = 0; i < 3; i++) {
    const b = new THREE.Group();
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.012, 0.38, 8), mat(brushCols[i], { roughness: 0.3 }));
    handle.position.y = 0.26;
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), mat('#ffe6f0', { roughness: 0.85 }));
    tip.scale.set(1, 1.35, 1);
    tip.position.y = 0.47;
    b.add(handle, tip);
    b.position.set((i - 1) * 0.04, 0, (i === 1 ? -0.02 : 0.02));
    b.rotation.z = (i - 1) * -0.18;
    b.rotation.x = (i === 1 ? -0.12 : 0.08);
    cupGroup.add(b);
  }
  setShadows(cupGroup);
  group.add(cupGroup);

  // Small potted botanical on far right back corner
  const plant = new THREE.Group();
  plant.position.set(1.92, 0.7, -0.62);
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.13, 0.26, 18), mat('#ffd4e6', { roughness: 0.4 }));
  pot.position.y = 0.13;
  plant.add(pot);
  const leafMat = mat('#79c996', { roughness: 0.5 });
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), leafMat);
    leaf.scale.set(0.55, 1.4, 0.28);
    leaf.position.set(Math.cos(a) * 0.1, 0.32 + (i % 2) * 0.08, Math.sin(a) * 0.1);
    leaf.rotation.z = -Math.cos(a) * 0.45;
    leaf.rotation.x = Math.sin(a) * 0.45;
    plant.add(leaf);
  }
  setShadows(plant);
  group.add(plant);

  // Pastel nail polish bottles near the right front edge
  const polishCols = ['#ff6fa5', '#3dcfb0', '#b06bff'];
  polishCols.forEach((col, i) => {
    const p = new THREE.Group();
    p.position.set(1.7 + i * 0.2, 0.7, 0.65 - i * 0.12);
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.11), glossMat(col, { roughness: 0.1 }));
    body.position.y = 0.07;
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.13, 10), mat('#fff5fa', { roughness: 0.25 }));
    lid.position.y = 0.2;
    p.add(body, lid);
    setShadows(p);
    group.add(p);
  });

  return group;
}

function buildHairAccessory(kind) {
  const g = new THREE.Group();
  if (!kind || kind === 'none') return g;
  const goldMat = mat('#f5c657', { roughness: 0.2, metalness: 0.78 });
  const gemPink = glossMat('#ff5ca8', { roughness: 0.08, emissive: '#ff4298', emissiveIntensity: 0.25 });
  const pearlMat = glossMat('#fffaf5', { roughness: 0.12, metalness: 0.15 });

  if (kind === 'tiara') {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.02, 10, 28, Math.PI), goldMat);
    band.position.set(0, 0.34, 0.18);
    band.rotation.x = -0.35;
    g.add(band);
    const peaks = [[-0.18, 0.43, 0.24, 0.07], [-0.09, 0.47, 0.29, 0.09], [0, 0.51, 0.31, 0.12], [0.09, 0.47, 0.29, 0.09], [0.18, 0.43, 0.24, 0.07]];
    peaks.forEach(([px, py, pz, h], idx) => {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.038, h, 5), goldMat);
      spike.position.set(px, py, pz);
      spike.rotation.x = 0.22;
      g.add(spike);
      if (idx === 2 || idx === 1 || idx === 3) {
        const gem = new THREE.Mesh(new THREE.OctahedronGeometry(idx === 2 ? 0.036 : 0.024, 0), idx === 2 ? gemPink : pearlMat);
        gem.position.set(px, py + h * 0.25, pz + 0.025);
        g.add(gem);
      }
    });
  } else if (kind === 'bow') {
    const bowMat = mat('#ff68a8', { roughness: 0.38 });
    const bow = new THREE.Group();
    bow.position.set(0.24, 0.39, 0.19);
    bow.rotation.set(-0.2, 0.35, -0.38);
    const loopL = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), bowMat);
    loopL.scale.set(1.3, 0.72, 0.45);
    loopL.position.x = -0.095;
    const loopR = loopL.clone();
    loopR.position.x = 0.095;
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), mat('#ff8bc0', { roughness: 0.32 }));
    const tailL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 0.02), bowMat);
    tailL.position.set(-0.04, -0.1, 0);
    tailL.rotation.z = 0.25;
    const tailR = tailL.clone();
    tailR.position.x = 0.04;
    tailR.rotation.z = -0.25;
    bow.add(loopL, loopR, knot, tailL, tailR);
    g.add(bow);
  } else if (kind === 'pearls') {
    for (let i = 0; i < 9; i++) {
      const a = 0.22 + (i / 8) * (Math.PI - 0.44);
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 10), pearlMat);
      p.position.set(Math.cos(a) * 0.41, Math.sin(a) * 0.37 + 0.09, 0.17);
      g.add(p);
    }
  } else if (kind === 'stars') {
    const starMat = glossMat('#ffe066', { roughness: 0.18, metalness: 0.45, emissive: '#ffbe2b', emissiveIntensity: 0.22 });
    const pts = [[-0.29, 0.32, 0.26, 0.068], [-0.21, 0.4, 0.26, 0.05], [0.27, 0.34, 0.26, 0.062]];
    pts.forEach(([x, y, z, r]) => {
      const st = makeStarMesh(r, 0.018, starMat);
      st.position.set(x, y, z);
      st.rotation.y = x * 1.1;
      g.add(st);
    });
  }
  setShadows(g, true, false);
  return g;
}

function buildHairMesh(styleId, baseColor, highlightHex, accessoryId) {
  const group = new THREE.Group();
  const hairMat = mat(baseColor || '#a86b3a', { roughness: 0.46, metalness: 0.06 });
  const hiMat = highlightHex
    ? mat(highlightHex, { roughness: 0.34, metalness: 0.16, emissive: highlightHex, emissiveIntensity: 0.08 })
    : mat(new THREE.Color(baseColor || '#a86b3a').offsetHSL(0, 0.05, 0.09), { roughness: 0.38 });

  // Soft sculpted hair cap tilted back cleanly off the forehead so eyes & brows always shine!
  const addCap = (scaleY = 1.02) => {
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.452, 28, 22, 0, Math.PI * 2, 0, Math.PI * 0.5),
      hairMat
    );
    cap.scale.set(1.02, scaleY, 1.04);
    cap.position.set(0, 0.055, -0.055);
    cap.rotation.x = -0.58;
    group.add(cap);

    const backFill = new THREE.Mesh(
      new THREE.SphereGeometry(0.435, 24, 18),
      hairMat
    );
    backFill.scale.set(0.98, 0.96, 0.86);
    backFill.position.set(0, -0.02, -0.15);
    group.add(backFill);
  };

  if (styleId === 'none') {
    return group;
  }

  if (styleId === 'plain' || !styleId) {
    addCap(1.0);
    const sweep = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 14), hairMat);
    sweep.scale.set(1.5, 0.48, 0.65);
    sweep.position.set(0.04, 0.31, 0.25);
    sweep.rotation.z = -0.12;
    group.add(sweep);
  } else if (styleId === 'bun') {
    addCap(1.04);
    // Sweeping princess bangs framing the upper forehead cleanly
    const bangL = new THREE.Mesh(new THREE.SphereGeometry(0.19, 18, 14), hiMat);
    bangL.scale.set(1.22, 0.48, 0.65);
    bangL.position.set(-0.18, 0.34, 0.24);
    bangL.rotation.z = 0.35;
    const bangR = new THREE.Mesh(new THREE.SphereGeometry(0.19, 18, 14), hairMat);
    bangR.scale.set(1.22, 0.48, 0.65);
    bangR.position.set(0.18, 0.34, 0.24);
    bangR.rotation.z = -0.35;
    group.add(bangL, bangR);

    // High princess chignon bun + braided base ring
    const bunBase = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.055, 12, 24), hiMat);
    bunBase.rotation.x = Math.PI / 2;
    bunBase.position.set(0, 0.48, -0.03);
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.245, 24, 18), hairMat);
    bun.scale.set(1.05, 0.92, 1.05);
    bun.position.set(0, 0.64, -0.04);
    const bunHighlight = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.042, 10, 22), hiMat);
    bunHighlight.rotation.x = Math.PI / 2 + 0.15;
    bunHighlight.position.set(0, 0.68, -0.03);
    group.add(bunBase, bun, bunHighlight);

    // Signature gold princess tiara built into the bun style
    group.add(buildHairAccessory('tiara'));
  } else if (styleId === 'spikes') {
    addCap(0.98);
    const spikeData = [
      [0, 0.52, 0.18, 0.11, 0.34, 0.35, 0],
      [-0.14, 0.49, 0.16, 0.1, 0.3, 0.3, 0.35],
      [0.14, 0.49, 0.16, 0.1, 0.3, 0.3, -0.35],
      [-0.26, 0.42, 0.1, 0.09, 0.26, 0.18, 0.65],
      [0.26, 0.42, 0.1, 0.09, 0.26, 0.18, -0.65],
      [0, 0.55, 0.0, 0.11, 0.36, -0.08, 0],
      [-0.15, 0.51, -0.02, 0.095, 0.31, -0.1, 0.38],
      [0.15, 0.51, -0.02, 0.095, 0.31, -0.1, -0.38],
      [0, 0.48, -0.19, 0.1, 0.3, -0.45, 0],
      [-0.18, 0.43, -0.18, 0.09, 0.26, -0.42, 0.45],
      [0.18, 0.43, -0.18, 0.09, 0.26, -0.42, -0.45]
    ];
    spikeData.forEach(([x, y, z, r, h, rx, rz], idx) => {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 8), idx % 3 === 0 ? hiMat : hairMat);
      cone.position.set(x, y, z);
      cone.rotation.set(rx, 0, rz);
      group.add(cone);
    });
    // Sporty headband
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(0.425, 0.038, 10, 32),
      mat('#3d8bff', { roughness: 0.55 })
    );
    band.rotation.x = Math.PI / 2 - 0.36;
    band.position.set(0, 0.22, 0.01);
    const stripe = new THREE.Mesh(
      new THREE.TorusGeometry(0.432, 0.014, 8, 32),
      mat('#ffffff', { roughness: 0.4 })
    );
    stripe.rotation.x = Math.PI / 2 - 0.36;
    stripe.position.set(0, 0.22, 0.01);
    group.add(band, stripe);
  } else if (styleId === 'waves') {
    addCap(1.04);
    // Lush cascading wavy locks around both sides and back
    for (let strand = 0; strand < 11; strand++) {
      const angle = (strand / 10) * Math.PI * 1.48 - Math.PI * 0.74;
      const isHi = strand % 3 === 1;
      const m = isHi ? hiMat : hairMat;
      for (let seg = 0; seg < 6; seg++) {
        const t = seg / 5;
        const sway = Math.sin(seg * 1.35 + strand * 0.7) * 0.055;
        const radius = 0.44 + t * 0.08 + sway * 0.3;
        const x = Math.sin(angle) * radius + sway * Math.cos(angle);
        const z = -Math.cos(angle) * radius * 0.92 - 0.05;
        const y = 0.22 - t * 0.76;
        const puff = new THREE.Mesh(new THREE.SphereGeometry(0.145 - t * 0.02, 14, 12), m);
        puff.scale.set(1.0, 1.25, 0.95);
        puff.position.set(x, y, z);
        group.add(puff);
      }
    }
    // Sweeping ocean fringe framing the forehead
    const fringe = new THREE.Mesh(new THREE.SphereGeometry(0.21, 18, 14), hiMat);
    fringe.scale.set(1.48, 0.48, 0.66);
    fringe.position.set(-0.08, 0.35, 0.24);
    fringe.rotation.z = 0.16;
    group.add(fringe);

    // Pearl hairpin accent
    const pearl = glossMat('#fffaf5', { roughness: 0.1 });
    for (let i = 0; i < 3; i++) {
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.032 - i * 0.004, 10, 8), pearl);
      p.position.set(0.3 + i * 0.045, 0.27 - i * 0.025, 0.31 - i * 0.04);
      group.add(p);
    }
  } else if (styleId === 'curls') {
    addCap(1.02);
    // Volumetric halo of 20 bouncy birthday curls
    const rings = [
      { count: 10, y: 0.36, r: 0.36, s: 0.155 },
      { count: 10, y: 0.12, r: 0.46, s: 0.16 },
      { count: 8,  y: -0.15, r: 0.48, s: 0.15 },
      { count: 6,  y: 0.49, r: 0.18, s: 0.15 }
    ];
    rings.forEach((ring, ri) => {
      for (let i = 0; i < ring.count; i++) {
        const a = (i / ring.count) * Math.PI * 2 + ri * 0.35;
        // Leave face open at the front
        if (ri === 1 && Math.sin(a) > 0.52) continue;
        if (ri === 2 && Math.sin(a) > 0.32) continue;
        const m = (i + ri) % 3 === 0 ? hiMat : hairMat;
        const curl = new THREE.Mesh(new THREE.SphereGeometry(ring.s, 16, 14), m);
        curl.position.set(Math.cos(a) * ring.r, ring.y, -Math.sin(a) * ring.r * 0.92 - 0.02);
        group.add(curl);
      }
    });
    // Cute birthday ribbon accent
    const star = makeStarMesh(0.08, 0.022, glossMat('#ffe066', { roughness: 0.18, metalness: 0.4 }));
    star.position.set(-0.32, 0.42, 0.25);
    star.rotation.z = 0.3;
    group.add(star);
  } else if (styleId === 'braids') {
    addCap(1.03);
    const bangL = new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 14), hairMat);
    bangL.scale.set(1.2, 0.5, 0.7);
    bangL.position.set(-0.18, 0.28, 0.28);
    bangL.rotation.z = 0.32;
    const bangR = bangL.clone();
    bangR.position.x = 0.18;
    bangR.rotation.z = -0.32;
    group.add(bangL, bangR);

    // Twin plaited braids draping over shoulders
    const bowMat = mat('#ff6fa5', { roughness: 0.35 });
    [-1, 1].forEach((side) => {
      for (let i = 0; i < 9; i++) {
        const t = i / 8;
        const bx = side * (0.42 + Math.sin(t * 1.4) * 0.05) + (i % 2 === 0 ? 0.022 : -0.022);
        const by = 0.08 - i * 0.095;
        const bz = 0.02 + t * 0.22;
        const seg = new THREE.Mesh(
          new THREE.SphereGeometry(0.088 - t * 0.015, 14, 12),
          i % 2 === 0 ? hairMat : hiMat
        );
        seg.scale.set(1.05, 0.85, 0.9);
        seg.position.set(bx, by, bz);
        group.add(seg);
      }
      // Satin hair tie bow at braid end
      const tieY = 0.08 - 8.5 * 0.095;
      const tieX = side * 0.45;
      const tieZ = 0.24;
      const loop1 = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), bowMat);
      loop1.scale.set(1.3, 0.7, 0.5);
      loop1.position.set(tieX - 0.045, tieY, tieZ + 0.03);
      const loop2 = loop1.clone();
      loop2.position.x = tieX + 0.045;
      const puff = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.13, 10), hairMat);
      puff.position.set(tieX, tieY - 0.08, tieZ);
      puff.rotation.x = Math.PI;
      group.add(loop1, loop2, puff);
    });
  } else if (styleId === 'bob') {
    addCap(1.04);
    // Smooth Parisian curved bob shell framing cheeks
    [-1, 1].forEach((side) => {
      for (let i = 0; i < 4; i++) {
        const t = i / 3;
        const z = 0.14 - t * 0.34;
        const x = side * (0.42 - t * 0.06);
        const lock = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.115, 0.34, 8, 14),
          i === 0 ? hiMat : hairMat
        );
        lock.position.set(x, -0.02, z);
        lock.rotation.z = side * 0.14;
        group.add(lock);
      }
    });
    // Back rounded bob volume
    const backBob = new THREE.Mesh(new THREE.SphereGeometry(0.47, 22, 18), hairMat);
    backBob.scale.set(1.04, 0.92, 0.85);
    backBob.position.set(0, -0.08, -0.14);
    group.add(backBob);

    // Rounded sweet bangs
    for (let i = -2; i <= 2; i++) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.125, 14, 12), i === 0 ? hiMat : hairMat);
      b.scale.set(0.95, 1.05, 0.55);
      b.position.set(i * 0.105, 0.27 - Math.abs(i) * 0.015, 0.36 - Math.abs(i) * 0.035);
      group.add(b);
    }
    // Glossy enamel clip
    const clip = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.024, 0.11, 6, 10),
      glossMat('#ffe066', { roughness: 0.15 })
    );
    clip.rotation.z = Math.PI / 2 - 0.28;
    clip.position.set(-0.32, 0.23, 0.31);
    group.add(clip);
  }

  // Optional player-selected extra accessory (skip duplicating tiara if bun already wears it)
  if (accessoryId && accessoryId !== 'none' && !(styleId === 'bun' && accessoryId === 'tiara')) {
    group.add(buildHairAccessory(accessoryId));
  }

  setShadows(group, true, true);
  return group;
}

function buildSculptedHands(skinColor, nailColor, nailArt) {
  const group = new THREE.Group();
  const skinMat = mat(skinColor, { roughness: 0.52 });
  const nailMat = glossMat(nailColor || '#f3d2c8', { roughness: 0.09, clearcoat: 1.0, clearcoatRoughness: 0.05 });
  const pearlMat = glossMat('#ffffff', { roughness: 0.1, metalness: 0.15 });
  const goldMat = glossMat('#ffe066', { roughness: 0.15, metalness: 0.65, emissive: '#ffbd2e', emissiveIntensity: 0.2 });
  const heartMat = glossMat('#ff4f94', { roughness: 0.12 });

  // Plush rose-velvet manicure pillow resting on the vanity counter
  const pillow = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.24, 0.72, 12, 24),
    mat('#f9b4d4', { roughness: 0.88 })
  );
  pillow.rotation.z = Math.PI / 2;
  pillow.scale.set(0.62, 1, 0.85);
  pillow.position.set(0, 0.06, 0.05);
  pillow.receiveShadow = true;
  pillow.castShadow = true;
  group.add(pillow);

  const pillowTrim = new THREE.Mesh(
    new THREE.TorusGeometry(0.23, 0.015, 8, 24),
    mat('#e7bd6b', { roughness: 0.25, metalness: 0.7 })
  );
  pillowTrim.position.set(-0.36, 0.06, 0.05);
  pillowTrim.rotation.y = Math.PI / 2;
  pillowTrim.scale.set(0.85, 0.62, 1);
  const pillowTrimR = pillowTrim.clone();
  pillowTrimR.position.x = 0.36;
  group.add(pillowTrim, pillowTrimR);

  // Build left and right hands resting gracefully on the velvet cushion
  [-1, 1].forEach((side) => {
    const hand = new THREE.Group();
    hand.position.set(side * 0.29, 0.19, 0.04);
    hand.rotation.y = side * -0.14;
    hand.rotation.x = 0.18;

    // Wrist & rounded palm
    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.135, 18, 14), skinMat);
    palm.scale.set(1.02, 0.5, 1.15);
    hand.add(palm);

    const wrist = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.16, 8, 12), skinMat);
    wrist.rotation.x = Math.PI / 2;
    wrist.position.set(0, -0.01, -0.16);
    hand.add(wrist);

    // 5 fingers with curved high-gloss painted nails + optional nail art
    const fingerSpecs = [
      // thumb
      { x: -side * 0.115, z: 0.06, len: 0.11, r: 0.029, yaw: -side * 0.45 },
      // index
      { x: -side * 0.075, z: 0.165, len: 0.16, r: 0.026, yaw: -side * 0.09 },
      // middle
      { x: -side * 0.018, z: 0.185, len: 0.18, r: 0.026, yaw: 0 },
      // ring
      { x: side * 0.042, z: 0.17, len: 0.165, r: 0.025, yaw: side * 0.08 },
      // pinky
      { x: side * 0.095, z: 0.135, len: 0.13, r: 0.022, yaw: side * 0.17 }
    ];

    fingerSpecs.forEach((f, fi) => {
      const fGroup = new THREE.Group();
      fGroup.position.set(f.x, 0.0, f.z);
      fGroup.rotation.y = f.yaw;

      const digit = new THREE.Mesh(new THREE.CapsuleGeometry(f.r, f.len, 8, 12), skinMat);
      digit.rotation.x = Math.PI / 2;
      digit.position.z = f.len * 0.42;
      fGroup.add(digit);

      // Glossy sculpted oval nail plate
      const nail = new THREE.Mesh(new THREE.SphereGeometry(f.r * 0.92, 14, 10), nailMat);
      nail.scale.set(0.92, 0.36, 1.55);
      nail.position.set(0, f.r * 0.78, f.len * 0.78);
      fGroup.add(nail);

      // Optional 3D Nail Art accents
      if (nailArt === 'pearls') {
        const p = new THREE.Mesh(new THREE.SphereGeometry(0.0095, 8, 6), pearlMat);
        p.position.set(0, f.r * 1.15, f.len * 0.74);
        fGroup.add(p);
      } else if (nailArt === 'glitter') {
        for (let gi = 0; gi < 3; gi++) {
          const g = new THREE.Mesh(new THREE.OctahedronGeometry(0.007, 0), gi === 1 ? pearlMat : goldMat);
          g.position.set((gi - 1) * 0.011, f.r * 1.15, f.len * (0.68 + gi * 0.08));
          fGroup.add(g);
        }
      } else if (nailArt === 'hearts' && fi > 0) {
        const h = makeHeartMesh(0.014, 0.005, heartMat);
        h.rotation.x = -Math.PI / 2;
        h.position.set(0, f.r * 1.14, f.len * 0.76);
        fGroup.add(h);
      } else if (nailArt === 'stars') {
        const st = makeStarMesh(0.013, 0.005, goldMat);
        st.rotation.x = -Math.PI / 2;
        st.position.set(0, f.r * 1.14, f.len * 0.76);
        fGroup.add(st);
      }

      hand.add(fGroup);
    });

    setShadows(hand, true, true);
    group.add(hand);
  });

  return group;
}

class SpaStudio3D {
  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'studio-canvas';
    this.canvas.setAttribute('aria-label', 'Interactive 3D Spa Salon studio');
    this.host = null;
    this.ro = null;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#fce6f4');
    this.scene.fog = new THREE.Fog('#fce6f4', 7.5, 16);

    this.clock = new THREE.Clock();
    this.elapsed = 0;
    this.paused = false;

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;

    this.camera = new THREE.PerspectiveCamera(38, 1.33, 0.1, 40);
    this.camera.position.set(...CAM_PRESETS.salon.pos);

    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.enablePan = false;
    this.controls.rotateSpeed = 0.72;
    this.controls.zoomSpeed = 0.8;
    this.controls.minDistance = 1.65;
    this.controls.maxDistance = 6.2;
    this.controls.minPolarAngle = 0.5;
    this.controls.maxPolarAngle = Math.PI * 0.54;
    this.controls.minAzimuthAngle = -Math.PI * 0.42;
    this.controls.maxAzimuthAngle = Math.PI * 0.42;
    this.controls.target.set(...CAM_PRESETS.salon.target);

    this.camGoalPos = null;
    this.camGoalTarget = null;
    this.userDragging = false;
    this.currentPreset = 'salon';

    this.controls.addEventListener('start', () => {
      this.userDragging = true;
      this.camGoalPos = null;
      this.camGoalTarget = null;
    });
    this.controls.addEventListener('end', () => {
      this.userDragging = false;
    });

    // Warm sunlit boutique lighting rig
    const hemi = new THREE.HemisphereLight('#fff8ff', '#f3c4dc', 1.08);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight('#fff4e4', 1.45);
    key.position.set(2.8, 5.2, 4.4);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 0.5;
    key.shadow.camera.far = 15;
    const sc = 3.2;
    key.shadow.camera.left = -sc;
    key.shadow.camera.right = sc;
    key.shadow.camera.top = sc;
    key.shadow.camera.bottom = -sc;
    key.shadow.bias = -0.0005;
    this.scene.add(key);

    const fill = new THREE.DirectionalLight('#ffd4ee', 0.62);
    fill.position.set(-3.5, 2.2, 2.5);
    this.scene.add(fill);

    const rim = new THREE.DirectionalLight('#ffe8be', 0.58);
    rim.position.set(0.4, 3.6, -2.5);
    this.scene.add(rim);

    // Procedural textures
    this.cucumberTex = makeCucumberTexture();
    this.marbleTex = makeMarbleTexture();

    // Salon room
    this.salonRoom = buildBoutiqueSalon(this.marbleTex);
    this.scene.add(this.salonRoom);

    // Dynamic entity containers
    this.guestRoot = new THREE.Group();
    this.guestRoot.position.set(-0.28, 0.7, 0.08);
    this.scene.add(this.guestRoot);

    this.mannequinRoot = new THREE.Group();
    this.mannequinRoot.position.set(1.06, 0.7, -0.08);
    this.scene.add(this.mannequinRoot);

    this.handsAnchor = new THREE.Group();
    this.handsAnchor.position.set(-0.28, 0.7, 0.88);
    this.scene.add(this.handsAnchor);

    // Animated particles (steam + sparkles + dust motes)
    this.steamParticles = [];
    this.sparkParticles = [];
    this.dustMotes = new THREE.Group();
    this.particleGroup = new THREE.Group();
    this.scene.add(this.dustMotes, this.particleGroup);
    this._initDustMotes();

    // State tracking
    this.stateKey = '';
    this.state = null;
    this.guestHeadGroup = null;
    this.eyelids = [];
    this.steamEnabled = false;
    this.scoreMode = false;
    this.popAnim = { guest: 0, mannequin: 0, hands: 0 };
    this.blinkTimer = 2.6;
    this.blinkAmount = 0;

    this._onResize = () => this.resize();
    window.addEventListener('resize', this._onResize);
    this.canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());

    this._loop();
  }

  _initDustMotes() {
    const moteMat = mat('#fff6d6', { roughness: 0.2, emissive: '#ffe9a8', emissiveIntensity: 0.7, transparent: true, opacity: 0.65 });
    const geo = new THREE.SphereGeometry(0.018, 6, 6);
    for (let i = 0; i < 18; i++) {
      const m = new THREE.Mesh(geo, moteMat);
      m.position.set(
        (Math.random() - 0.5) * 4.4,
        1.0 + Math.random() * 2.2,
        (Math.random() - 0.5) * 2.2
      );
      m.userData = {
        baseY: m.position.y,
        phase: Math.random() * Math.PI * 2,
        speed: 0.4 + Math.random() * 0.5
      };
      this.dustMotes.add(m);
    }
  }

  mount(hostEl) {
    if (!hostEl) return;
    if (this.host !== hostEl) {
      if (this.ro) this.ro.disconnect();
      this.host = hostEl;
      hostEl.innerHTML = '';
      hostEl.appendChild(this.canvas);
      if (typeof ResizeObserver !== 'undefined') {
        this.ro = new ResizeObserver(() => this.resize());
        this.ro.observe(hostEl);
      }
    }
    this.paused = false;
    this.resize();
  }

  pause() {
    this.paused = true;
  }

  resize() {
    if (!this.host) return;
    const rect = this.host.getBoundingClientRect();
    const w = Math.max(160, Math.round(rect.width));
    const h = Math.max(140, Math.round(rect.height));
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  setCameraPreset(name, instant = false) {
    const p = CAM_PRESETS[name] || CAM_PRESETS.salon;
    this.currentPreset = name;
    if (instant) {
      this.camera.position.set(...p.pos);
      this.controls.target.set(...p.target);
      this.camGoalPos = null;
      this.camGoalTarget = null;
      this.controls.update();
    } else {
      this.camGoalPos = new THREE.Vector3(...p.pos);
      this.camGoalTarget = new THREE.Vector3(...p.target);
    }
  }

  sparkleAt(x, y, z, colorHex = '#ffe066', count = 16) {
    const palette = [colorHex, '#ff85c0', '#ffffff', '#ffe066'];
    const geo = new THREE.OctahedronGeometry(0.036, 0);
    for (let i = 0; i < count; i++) {
      const col = palette[i % palette.length];
      const mesh = new THREE.Mesh(
        geo,
        mat(col, { roughness: 0.15, emissive: col, emissiveIntensity: 0.65, transparent: true, opacity: 1 })
      );
      mesh.position.set(x, y, z);
      const a = Math.random() * Math.PI * 2;
      const spd = 0.6 + Math.random() * 1.4;
      const vy = 0.6 + Math.random() * 1.3;
      this.particleGroup.add(mesh);
      this.sparkParticles.push({
        mesh,
        vx: Math.cos(a) * spd,
        vy,
        vz: Math.sin(a) * spd,
        age: 0,
        life: 0.65 + Math.random() * 0.45
      });
    }
  }

  triggerTransferBurst() {
    // Sparkle ribbon flying from mannequin to guest
    for (let i = 0; i < 14; i++) {
      const t = i / 13;
      const x = 1.06 * (1 - t) + (-0.28) * t;
      const y = 1.65 + Math.sin(t * Math.PI) * 0.42;
      const z = -0.05 * (1 - t) + 0.1 * t;
      this.sparkleAt(x, y, z, '#ff85c0', 2);
    }
    this.popAnim.guest = 0.001;
  }

  _clearGroup(grp) {
    while (grp.children.length) {
      grp.remove(grp.children[0]);
    }
  }

  updateLook(state, opts = {}) {
    if (!state || !state.guest) return;
    const prev = this.state || {};
    this.state = state;
    this.scoreMode = !!state.scoreMode;

    // Center guest in score mode, place side-by-side with mannequin in salon mode
    this.guestRoot.position.x = this.scoreMode ? 0 : -0.28;
    this.handsAnchor.position.x = this.scoreMode ? 0 : -0.28;
    this.mannequinRoot.visible = !this.scoreMode;

    const guestKey = JSON.stringify({
      g: state.guest.id,
      hair: state.hairId || '',
      makeup: state.makeupId || '',
      skin: state.skinId || '',
      hi: state.highlight || 'none',
      acc: state.accessory || 'none'
    });
    const manKey = JSON.stringify({
      hair: state.tryHairId || '',
      hi: state.highlight || 'none',
      acc: state.accessory || 'none'
    });
    const handKey = JSON.stringify({
      g: state.guest.id,
      nails: state.nailId || '',
      art: state.nailArt || 'solid'
    });

    if (this._guestKey !== guestKey) {
      this._guestKey = guestKey;
      this._rebuildGuest(state);
      if (opts.sparkleGuest) {
        this.popAnim.guest = 0.001;
        this.sparkleAt(this.guestRoot.position.x, 1.6, 0.25, '#ffe066', 16);
      }
    }
    if (this._manKey !== manKey) {
      this._manKey = manKey;
      this._rebuildMannequin(state);
      if (opts.sparkleMannequin) {
        this.popAnim.mannequin = 0.001;
        this.sparkleAt(this.mannequinRoot.position.x, 1.6, 0.15, '#ff94c8', 14);
      }
    }
    if (this._handKey !== handKey) {
      this._handKey = handKey;
      this._rebuildHands(state);
      if (opts.sparkleHands) {
        this.popAnim.hands = 0.001;
        this.sparkleAt(this.handsAnchor.position.x, 0.96, 0.95, '#ff85c0', 14);
      }
    }

    this.steamEnabled = !!state.skinId;
  }

  _rebuildGuest(state) {
    this._clearGroup(this.guestRoot);
    this.eyelids = [];

    const LOOKS = window.SPA_LOOKS;
    const guest = state.guest;
    const hairItem = state.hairId && LOOKS ? LOOKS.find('hair', state.hairId) : null;
    const makeupItem = state.makeupId && LOOKS ? LOOKS.find('makeup', state.makeupId) : null;
    const skinItem = state.skinId && LOOKS ? LOOKS.find('skin', state.skinId) : null;

    const skinMat = mat(guest.skin, { roughness: 0.5 });
    const robeMat = mat('#fffafd', { roughness: 0.72 });
    const sashMat = mat(guest.outfit || '#ff8ec8', { roughness: 0.42 });
    const goldMat = mat('#e7bd6b', { roughness: 0.22, metalness: 0.72 });

    // Plush velvet salon pedestal
    const ped = new THREE.Mesh(
      new THREE.CylinderGeometry(0.56, 0.62, 0.1, 32),
      mat('#f8c4df', { roughness: 0.55 })
    );
    ped.position.y = 0.05;
    ped.receiveShadow = true;
    const pedRing = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.025, 10, 36), goldMat);
    pedRing.rotation.x = Math.PI / 2;
    pedRing.position.y = 0.095;
    this.guestRoot.add(ped, pedRing);

    // Torso & plush spa robe
    const body = new THREE.Group();
    body.position.y = 0.1;

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.44, 0.54, 24), robeMat);
    torso.position.y = 0.27;
    body.add(torso);

    // Rounded shoulders
    const shL = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 14), robeMat);
    shL.scale.set(1.1, 0.85, 0.9);
    shL.position.set(-0.31, 0.44, 0);
    const shR = shL.clone();
    shR.position.x = 0.31;
    body.add(shL, shR);

    // Satin V-collar lapel + sash
    const lapelL = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.28, 6, 10), sashMat);
    lapelL.position.set(-0.11, 0.41, 0.29);
    lapelL.rotation.set(0.15, 0, -0.45);
    const lapelR = lapelL.clone();
    lapelR.position.x = 0.11;
    lapelR.rotation.z = 0.45;
    const sash = new THREE.Mesh(new THREE.CylinderGeometry(0.385, 0.41, 0.11, 24), sashMat);
    sash.position.y = 0.18;
    const brooch = new THREE.Mesh(new THREE.OctahedronGeometry(0.048, 0), glossMat('#ffe066', { roughness: 0.15, metalness: 0.5 }));
    brooch.position.set(0, 0.29, 0.36);
    body.add(lapelL, lapelR, sash, brooch);

    // Graceful neck
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.135, 0.24, 18), skinMat);
    neck.position.y = 0.61;
    body.add(neck);
    setShadows(body);
    this.guestRoot.add(body);

    // Head group (animated softly for breathing / nod)
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.0, 0.02);
    this.guestHeadGroup = headGroup;

    // Sculpted stylized head
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.425, 32, 26), skinMat);
    head.scale.set(0.98, 1.04, 0.96);
    headGroup.add(head);

    // Cute ears with tiny pearl studs
    const pearlMat = glossMat('#fffaf5', { roughness: 0.1, metalness: 0.2 });
    [-1, 1].forEach((side) => {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.082, 14, 12), skinMat);
      ear.scale.set(0.55, 1.0, 0.72);
      ear.position.set(side * 0.41, -0.02, -0.02);
      const stud = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 8), pearlMat);
      stud.position.set(side * 0.43, -0.075, 0.02);
      headGroup.add(ear, stud);
    });

    // Cute soft button nose
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10), skinMat);
    nose.scale.set(1.0, 0.82, 0.95);
    nose.position.set(0, -0.045, 0.405);
    headGroup.add(nose);

    // Expressive layered 3D eyes
    const irisColor = GUEST_EYES[guest.id] || '#4a7ec4';
    const whiteMat = mat('#ffffff', { roughness: 0.14 });
    const irisMat = glossMat(irisColor, { roughness: 0.15 });
    const pupilMat = glossMat('#1c1428', { roughness: 0.1 });
    const lashMat = mat('#2a1a28', { roughness: 0.4 });
    const browColor = guest.hairColor || '#4a3220';
    const browMat = mat(browColor, { roughness: 0.55 });

    const shadowCol = makeupItem ? MAKEUP_SHADOW[makeupItem.id] : null;
    const shadowMat = shadowCol
      ? glossMat(shadowCol, { roughness: 0.28, metalness: 0.22, transparent: true, opacity: 0.78 })
      : null;

    const eyesClosed = state.skinId === 'cucumber';

    [-1, 1].forEach((side) => {
      const ex = side * 0.155;
      const eye = new THREE.Group();
      eye.position.set(ex, 0.045, 0.355);
      eye.rotation.y = side * 0.22;

      const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.072, 16, 12), whiteMat);
      sclera.scale.set(1.0, 1.08, 0.42);
      const iris = new THREE.Mesh(new THREE.SphereGeometry(0.048, 14, 12), irisMat);
      iris.scale.set(1.0, 1.08, 0.36);
      iris.position.set(0, -0.002, 0.022);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 10), pupilMat);
      pupil.scale.set(1, 1.05, 0.35);
      pupil.position.set(0, -0.002, 0.034);
      const glint1 = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 8), whiteMat);
      glint1.position.set(0.017, 0.022, 0.046);
      const glint2 = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 8), whiteMat);
      glint2.position.set(-0.015, -0.018, 0.044);

      // Curved upper eyelashes
      const lash = new THREE.Mesh(new THREE.TorusGeometry(0.073, 0.011, 8, 16, Math.PI * 0.85), lashMat);
      lash.position.set(0, 0.008, 0.018);
      lash.rotation.z = Math.PI * 0.075;

      // Soft blinking upper eyelid
      const lid = new THREE.Mesh(
        new THREE.SphereGeometry(0.077, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
        skinMat
      );
      lid.scale.set(1.02, 1.08, 0.48);
      lid.rotation.x = eyesClosed ? 0.05 : -1.15;
      if (!eyesClosed) this.eyelids.push(lid);

      eye.add(sclera, iris, pupil, glint1, glint2, lash, lid);

      // Shimmer eyeshadow crescent
      if (shadowMat) {
        const sh = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.02, 8, 16, Math.PI * 0.78), shadowMat);
        sh.position.set(0, 0.014, 0.012);
        sh.rotation.z = Math.PI * 0.11;
        eye.add(sh);
      }

      // Eyebrow
      const brow = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.013, 8, 14, Math.PI * 0.56), browMat);
      brow.position.set(0, 0.068, 0.016);
      brow.rotation.z = Math.PI * 0.22 - side * 0.06;
      eye.add(brow);

      headGroup.add(eye);
    });

    // Sculpted glossy 3D lips
    const lipColor = makeupItem ? makeupItem.lip : '#e08d84';
    const isGlossyLip = makeupItem && makeupItem.id !== 'fresh';
    const lipMat = isGlossyLip
      ? glossMat(lipColor, { roughness: 0.12, clearcoat: 1.0 })
      : mat(lipColor, { roughness: 0.42 });

    const mouthGroup = new THREE.Group();
    mouthGroup.position.set(0, -0.155, 0.365);
    const upperLip = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.018, 10, 18, Math.PI * 0.85), lipMat);
    upperLip.rotation.z = Math.PI + Math.PI * 0.075;
    upperLip.scale.set(1.12, 0.65, 0.8);
    const lowerLip = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 10), lipMat);
    lowerLip.scale.set(1.2, 0.45, 0.55);
    lowerLip.position.set(0, -0.02, 0.008);
    mouthGroup.add(upperLip, lowerLip);
    headGroup.add(mouthGroup);

    // 3D Makeup Blush & Special Accents
    if (makeupItem && makeupItem.blush && makeupItem.blush !== 'transparent') {
      const blushMat = mat(makeupItem.blush, {
        roughness: 0.72,
        transparent: true,
        opacity: makeupItem.id === 'sunshine' ? 0.5 : 0.58
      });
      [-1, 1].forEach((side) => {
        const ch = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 10), blushMat);
        ch.scale.set(1.15, 0.72, 0.32);
        ch.position.set(side * 0.245, -0.065, 0.325);
        ch.rotation.y = side * 0.55;
        headGroup.add(ch);
      });
    }

    if (makeupItem) {
      if (makeupItem.id === 'pink-sparkle') {
        const gemMat = glossMat('#fff4fb', { roughness: 0.05, emissive: '#ff8ec8', emissiveIntensity: 0.65 });
        [[-0.28, 0.02, 0.31], [-0.25, -0.03, 0.34], [0.28, 0.02, 0.31], [0.25, -0.03, 0.34]].forEach(([x, y, z]) => {
          const g = new THREE.Mesh(new THREE.OctahedronGeometry(0.017, 0), gemMat);
          g.position.set(x, y, z);
          headGroup.add(g);
        });
      } else if (makeupItem.id === 'star') {
        const st = makeStarMesh(0.055, 0.012, glossMat('#ffe055', { roughness: 0.14, metalness: 0.35, emissive: '#ffbe2b', emissiveIntensity: 0.35 }));
        st.position.set(0.25, -0.055, 0.345);
        st.rotation.y = 0.52;
        headGroup.add(st);
      } else if (makeupItem.id === 'mermaid') {
        const scaleMat = glossMat('#7cf5e6', { roughness: 0.08, metalness: 0.35, emissive: '#3ad4c0', emissiveIntensity: 0.25 });
        [-1, 1].forEach((side) => {
          for (let i = 0; i < 3; i++) {
            const p = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 8), scaleMat);
            p.position.set(side * (0.28 + i * 0.025), 0.03 - i * 0.035, 0.305 - i * 0.02);
            headGroup.add(p);
          }
        });
      } else if (makeupItem.id === 'sunshine') {
        const glowMat = glossMat('#ffe48a', { roughness: 0.1, emissive: '#ffd055', emissiveIntensity: 0.55 });
        [-1, 1].forEach((side) => {
          const d = new THREE.Mesh(new THREE.OctahedronGeometry(0.015, 0), glowMat);
          d.position.set(side * 0.26, -0.02, 0.335);
          headGroup.add(d);
        });
      }
    }

    // 3D Skincare Spa Treatments
    if (skinItem) {
      const maskHex = skinItem.swatch || '#ffd4e6';
      const maskOpacity = skinItem.id === 'cloud' ? 0.72 : skinItem.id === 'splash' ? 0.28 : 0.48;
      const maskMat = glossMat(maskHex, {
        roughness: skinItem.id === 'honey' || skinItem.id === 'splash' ? 0.12 : 0.42,
        clearcoat: skinItem.id === 'honey' || skinItem.id === 'splash' ? 1.0 : 0.35,
        transparent: true,
        opacity: maskOpacity
      });

      // Contoured sleek cheek & forehead spa mask glow conforming cleanly to face
      [-1, 1].forEach((side) => {
        const patch = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 14), maskMat);
        patch.scale.set(1.05, 0.8, 0.2);
        patch.position.set(side * 0.22, -0.085, 0.345);
        patch.rotation.y = side * 0.52;
        headGroup.add(patch);
      });
      const browMask = new THREE.Mesh(new THREE.SphereGeometry(0.135, 16, 12), maskMat);
      browMask.scale.set(1.45, 0.42, 0.2);
      browMask.position.set(0, 0.195, 0.375);
      headGroup.add(browMask);

      if (skinItem.id === 'cucumber') {
        const cukeSide = mat('#4e9434', { roughness: 0.45 });
        const cukeFace = new THREE.MeshStandardMaterial({ map: this.cucumberTex, roughness: 0.32 });
        const cukeMats = [cukeSide, cukeFace, cukeFace];
        [-1, 1].forEach((side) => {
          const slice = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.026, 20), cukeMats);
          slice.rotation.x = Math.PI / 2;
          slice.rotation.z = side * -0.18;
          slice.position.set(side * 0.165, 0.045, 0.415);
          headGroup.add(slice);
        });
      } else if (skinItem.id === 'splash') {
        const dropMat = glossMat('#a8e2ff', { roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.85 });
        [[-0.24, -0.02, 0.36], [0.22, 0.09, 0.37], [-0.14, 0.18, 0.39], [0.26, -0.11, 0.34], [0.06, -0.22, 0.38]].forEach(([x, y, z]) => {
          const d = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), dropMat);
          d.scale.set(0.85, 1.35, 0.85);
          d.position.set(x, y, z);
          headGroup.add(d);
        });
      } else if (skinItem.id === 'cloud') {
        const foamMat = mat('#ffffff', { roughness: 0.65 });
        [[-0.23, -0.09, 0.36], [-0.17, -0.13, 0.37], [0.23, -0.09, 0.36], [0.17, -0.13, 0.37], [0, 0.19, 0.4]].forEach(([x, y, z]) => {
          const puff = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 10), foamMat);
          puff.scale.set(1.1, 0.9, 0.65);
          puff.position.set(x, y, z);
          headGroup.add(puff);
        });
      }
    }

    // 3D Hair on Guest
    const hairStyle = state.hairId || 'plain';
    const hairColor = hairItem ? hairItem.color : guest.hairColor;
    const hiHex = HIGHLIGHTS[state.highlight] || null;
    const hairMesh = buildHairMesh(hairStyle, hairColor, hiHex, state.accessory);
    headGroup.add(hairMesh);

    setShadows(headGroup, true, true);
    this.guestRoot.add(headGroup);
  }

  _rebuildMannequin(state) {
    this._clearGroup(this.mannequinRoot);
    const LOOKS = window.SPA_LOOKS;
    const hairItem = state.tryHairId && LOOKS ? LOOKS.find('hair', state.tryHairId) : null;

    const goldMat = mat('#e7bd6b', { roughness: 0.22, metalness: 0.72 });
    const standWood = mat('#d6a57c', { roughness: 0.42 });
    const porcelain = glossMat('#fff4ea', { roughness: 0.26, clearcoat: 0.55 });

    // Chic brass & wood pedestal stand
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.08, 24), standWood);
    base.position.y = 0.04;
    const baseRing = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.018, 8, 24), goldMat);
    baseRing.rotation.x = Math.PI / 2;
    baseRing.position.y = 0.08;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.052, 0.58, 16), goldMat);
    pole.position.y = 0.37;
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.12, 18), porcelain);
    collar.position.y = 0.68;

    const headWrap = new THREE.Group();
    headWrap.position.y = 0.98;
    headWrap.scale.setScalar(0.84);
    headWrap.rotation.y = -0.22;

    const mHead = new THREE.Mesh(new THREE.SphereGeometry(0.415, 28, 22), porcelain);
    mHead.scale.set(0.96, 1.04, 0.94);
    headWrap.add(mHead);

    // Subtle sculpted mannequin closed lashes & nose
    const lineMat = mat('#b4908a', { roughness: 0.4 });
    [-1, 1].forEach((side) => {
      const arc = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.009, 8, 14, Math.PI * 0.8), lineMat);
      arc.position.set(side * 0.14, 0.03, 0.37);
      arc.rotation.z = Math.PI + Math.PI * 0.1;
      arc.rotation.y = side * 0.22;
      headWrap.add(arc);
    });
    const mNose = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), porcelain);
    mNose.position.set(0, -0.05, 0.39);
    headWrap.add(mNose);

    if (hairItem) {
      const hiHex = HIGHLIGHTS[state.highlight] || null;
      const hair = buildHairMesh(hairItem.id, hairItem.color, hiHex, state.accessory);
      headWrap.add(hair);
    }

    this.mannequinRoot.add(base, baseRing, pole, collar, headWrap);
    setShadows(this.mannequinRoot, true, true);
  }

  _rebuildHands(state) {
    this._clearGroup(this.handsAnchor);
    const LOOKS = window.SPA_LOOKS;
    const nailItem = state.nailId && LOOKS ? LOOKS.find('nails', state.nailId) : null;
    const hands = buildSculptedHands(
      state.guest.skin,
      nailItem ? nailItem.color : '#f3d2c8',
      state.nailArt || 'solid'
    );
    this.handsAnchor.add(hands);
  }

  _spawnSteam() {
    const steamMat = mat('#ffffff', { roughness: 0.9, transparent: true, opacity: 0.34 });
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.065 + Math.random() * 0.045, 10, 8), steamMat);
    const gx = this.guestRoot.position.x;
    puff.position.set(
      gx + (Math.random() - 0.5) * 0.65,
      1.35 + Math.random() * 0.25,
      0.32 + (Math.random() - 0.5) * 0.25
    );
    this.particleGroup.add(puff);
    this.steamParticles.push({
      mesh: puff,
      vx: (Math.random() - 0.5) * 0.12,
      vy: 0.32 + Math.random() * 0.18,
      age: 0,
      life: 1.5 + Math.random() * 0.6
    });
  }

  _applySpringPop(targetObj, key, dt) {
    if (this.popAnim[key] <= 0) return;
    this.popAnim[key] += dt;
    const p = Math.min(1, this.popAnim[key] / 0.32);
    const s = p < 0.65 ? 0.92 + (p / 0.65) * 0.15 : 1.07 - ((p - 0.65) / 0.35) * 0.07;
    targetObj.scale.setScalar(s);
    if (p >= 1) {
      targetObj.scale.setScalar(1);
      this.popAnim[key] = 0;
    }
  }

  _loop() {
    requestAnimationFrame(() => this._loop());
    if (this.paused || !this.host) return;

    const dt = Math.min(0.05, this.clock.getDelta());
    this.elapsed += dt;
    const t = this.elapsed;

    // Gentle sunlit dust motes
    for (const m of this.dustMotes.children) {
      m.position.y = m.userData.baseY + Math.sin(t * m.userData.speed + m.userData.phase) * 0.14;
    }

    // Gentle guest idle breathing & head tilt
    if (this.guestHeadGroup) {
      this.guestHeadGroup.position.y = 1.0 + Math.sin(t * 1.9) * 0.012;
      this.guestHeadGroup.rotation.y = this.scoreMode
        ? Math.sin(t * 1.1) * 0.38
        : Math.sin(t * 0.85) * 0.09;
      this.guestHeadGroup.rotation.z = Math.sin(t * 0.65) * 0.032;
    }

    // Natural eye blinking
    if (this.eyelids.length) {
      this.blinkTimer -= dt;
      if (this.blinkTimer <= 0) {
        this.blinkAmount += dt * 11;
        const blinkWave = Math.sin(Math.min(Math.PI, this.blinkAmount));
        const rot = -1.15 + blinkWave * 1.18;
        for (const lid of this.eyelids) lid.rotation.x = rot;
        if (this.blinkAmount >= Math.PI) {
          this.blinkAmount = 0;
          this.blinkTimer = 2.6 + Math.random() * 2.4;
          for (const lid of this.eyelids) lid.rotation.x = -1.15;
        }
      }
    }

    // Spring pops on updates
    this._applySpringPop(this.guestRoot, 'guest', dt);
    this._applySpringPop(this.mannequinRoot, 'mannequin', dt);
    this._applySpringPop(this.handsAnchor, 'hands', dt);

    // Gentle spa steam particles when skincare active
    if (this.steamEnabled && Math.random() < dt * 5.5 && this.steamParticles.length < 18) {
      this._spawnSteam();
    }
    for (let i = this.steamParticles.length - 1; i >= 0; i--) {
      const p = this.steamParticles[i];
      p.age += dt;
      const frac = p.age / p.life;
      if (frac >= 1) {
        this.particleGroup.remove(p.mesh);
        p.mesh.material.dispose();
        this.steamParticles.splice(i, 1);
      } else {
        p.mesh.position.x += p.vx * dt + Math.sin(t * 2 + i) * 0.002;
        p.mesh.position.y += p.vy * dt;
        const sc = 0.7 + frac * 1.35;
        p.mesh.scale.setScalar(sc);
        p.mesh.material.opacity = (1 - frac) * 0.32;
      }
    }

    // Sparkle particles
    for (let i = this.sparkParticles.length - 1; i >= 0; i--) {
      const p = this.sparkParticles[i];
      p.age += dt;
      const frac = p.age / p.life;
      if (frac >= 1) {
        this.particleGroup.remove(p.mesh);
        p.mesh.material.dispose();
        this.sparkParticles.splice(i, 1);
      } else {
        p.vy -= 2.8 * dt;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        p.mesh.rotation.y += dt * 7;
        p.mesh.scale.setScalar(Math.max(0.01, 1 - frac));
        p.mesh.material.opacity = 1 - frac;
      }
    }

    // Smooth camera preset glide
    if (this.camGoalPos && !this.userDragging) {
      this.camera.position.lerp(this.camGoalPos, Math.min(1, dt * 6.5));
      if (this.camera.position.distanceTo(this.camGoalPos) < 0.02) this.camGoalPos = null;
    }
    if (this.camGoalTarget && !this.userDragging) {
      this.controls.target.lerp(this.camGoalTarget, Math.min(1, dt * 6.5));
      if (this.controls.target.distanceTo(this.camGoalTarget) < 0.02) this.camGoalTarget = null;
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }
}

try {
  const studio = new SpaStudio3D();
  window.SpaStudio3D = studio;
  window.dispatchEvent(new CustomEvent('spa-studio3d-ready', { detail: studio }));
} catch (err) {
  console.error('SpaStudio3D init error:', err);
  window.SpaStudio3DError = String((err && err.message) || err);
}

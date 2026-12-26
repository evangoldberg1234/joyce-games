/* Ice Cream Scoop 3D Seaside Parlor Composer (Three.js)
   Golden coastal boardwalk lighting, animated shimmering ocean horizon,
   sculpted 3D waffle cones / sundae cups / boats, glossy sculpted scoops
   with organic scoop skirts and melting drips, whipped cream swirls,
   rainbow sprinkles, chocolate/caramel/berry drizzle, waffle cookies,
   cherry on top, and unlockable sea candy toppings. */
import * as THREE from '../avatar-universe/vendor/three.module.min.js';
import { OrbitControls } from '../avatar-universe/vendor/OrbitControls.js';

const FLAVOR_STYLES = {
  vanilla:    { base: '#fff3cc', ripple: '#f8e3a8', speck: '#5a3a1e', drip: '#fff0be' },
  chocolate:  { base: '#784226', ripple: '#5c2f17', speck: '#3d1c0c', drip: '#6a381e' },
  strawberry: { base: '#ff82ab', ripple: '#ff6196', speck: '#c82d5e', drip: '#ff70a0' },
  blueberry:  { base: '#7587ff', ripple: '#596cf0', speck: '#3742a8', drip: '#677af7' },
  mint:       { base: '#84e4a8', ripple: '#66d490', speck: '#3b2416', drip: '#75dc9c' },
  ocean:      { base: '#44cde6', ripple: '#8ef0ff', speck: '#ffffff', drip: '#36bed8' }
};

const DRIZZLE_COLORS = {
  chocolate: '#4a2311',
  caramel: '#d98424',
  berry: '#d92865'
};

function stdMat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    map: opts.map || null,
    bumpMap: opts.bumpMap || null,
    bumpScale: opts.bumpScale || 0,
    roughness: opts.roughness !== undefined ? opts.roughness : 0.45,
    metalness: opts.metalness !== undefined ? opts.metalness : 0.04,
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
    map: opts.map || null,
    roughness: opts.roughness !== undefined ? opts.roughness : 0.14,
    metalness: opts.metalness !== undefined ? opts.metalness : 0.06,
    clearcoat: opts.clearcoat !== undefined ? opts.clearcoat : 0.92,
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

function makeWaffleTextures() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#e5a44d';
  g.fillRect(0, 0, 256, 256);

  // Subtle baked warmth gradient
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, 'rgba(255, 224, 155, 0.35)');
  grad.addColorStop(1, 'rgba(165, 92, 24, 0.28)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);

  // Crisp diamond waffle lattice
  const step = 24;
  g.strokeStyle = '#a8611d';
  g.lineWidth = 4;
  for (let i = -256; i < 512; i += step) {
    g.beginPath();
    g.moveTo(i, 0);
    g.lineTo(i + 256, 256);
    g.stroke();
    g.beginPath();
    g.moveTo(i + 256, 0);
    g.lineTo(i, 256);
    g.stroke();
  }
  g.strokeStyle = 'rgba(255, 232, 178, 0.45)';
  g.lineWidth = 2;
  for (let i = -256; i < 512; i += step) {
    g.beginPath();
    g.moveTo(i + 3, 0);
    g.lineTo(i + 259, 256);
    g.stroke();
  }

  const colorTex = new THREE.CanvasTexture(c);
  colorTex.colorSpace = THREE.SRGBColorSpace;
  colorTex.wrapS = THREE.RepeatWrapping;
  colorTex.wrapT = THREE.RepeatWrapping;
  colorTex.repeat.set(2.5, 2.5);

  return colorTex;
}

function makeWaferRollTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#f1be6f';
  g.fillRect(0, 0, 128, 128);
  g.strokeStyle = '#6f3616';
  g.lineWidth = 10;
  for (let i = -128; i < 256; i += 28) {
    g.beginPath();
    g.moveTo(i, 0);
    g.lineTo(i + 128, 128);
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function makeStripeTexture(colA, colB, count = 8) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const g = c.getContext('2d');
  const w = 256 / count;
  for (let i = 0; i < count; i++) {
    g.fillStyle = i % 2 === 0 ? colA : colB;
    g.fillRect(i * w, 0, w, 128);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function makeWoodTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#d9a46f';
  g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    g.fillStyle = y % 64 === 0 ? 'rgba(255,240,210,0.16)' : 'rgba(130,75,30,0.1)';
    g.fillRect(0, y, 256, 30);
    g.fillStyle = 'rgba(110,60,22,0.3)';
    g.fillRect(0, y + 30, 256, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  return tex;
}

function makeScoopTexture(flavorId) {
  const style = FLAVOR_STYLES[flavorId] || FLAVOR_STYLES.vanilla;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = style.base;
  g.fillRect(0, 0, 256, 256);

  // Soft creamy ripple bands
  g.strokeStyle = style.ripple;
  g.lineWidth = flavorId === 'ocean' ? 20 : 14;
  g.globalAlpha = flavorId === 'ocean' ? 0.55 : 0.35;
  for (let i = 0; i < 6; i++) {
    g.beginPath();
    g.moveTo(0, i * 46 + 10);
    g.bezierCurveTo(85, i * 46 - 16, 170, i * 46 + 34, 256, i * 46 + 12);
    g.stroke();
  }
  g.globalAlpha = 1;

  // Flavor-authentic flecks (vanilla beans, choco chips, berry seeds, ocean foam)
  const count = flavorId === 'mint' ? 42 : flavorId === 'vanilla' ? 60 : 34;
  g.fillStyle = style.speck;
  let seed = 1337 + flavorId.length * 91;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < count; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    if (flavorId === 'mint') {
      g.save();
      g.translate(x, y);
      g.rotate(rand() * Math.PI);
      g.fillRect(-4, -2.5, 8, 5);
      g.restore();
    } else if (flavorId === 'ocean') {
      g.globalAlpha = 0.55;
      g.beginPath();
      g.arc(x, y, 2 + rand() * 3.5, 0, Math.PI * 2);
      g.fill();
      g.globalAlpha = 1;
    } else {
      g.globalAlpha = flavorId === 'vanilla' ? 0.55 : 0.65;
      g.beginPath();
      g.arc(x, y, flavorId === 'vanilla' ? 1.5 : 2.3, 0, Math.PI * 2);
      g.fill();
      g.globalAlpha = 1;
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSkyDome() {
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 256;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#3ea8e8');
  grad.addColorStop(0.38, '#87dcf7');
  grad.addColorStop(0.62, '#ffe8be');
  grad.addColorStop(0.76, '#ffd2a8');
  grad.addColorStop(1, '#4dbce0');
  g.fillStyle = grad;
  g.fillRect(0, 0, 32, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(
    new THREE.SphereGeometry(28, 24, 18),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, depthWrite: false })
  );
}

function makeStarfishMesh(radius, material) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? radius : radius * 0.44;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.035,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.014,
    bevelSegments: 2
  });
  geo.center();
  return new THREE.Mesh(geo, material);
}

function makeHeartCookieMesh(size, tex) {
  const shape = new THREE.Shape();
  const s = size;
  shape.moveTo(0, -s * 0.72);
  shape.bezierCurveTo(s * 0.98, -s * 0.12, s * 0.92, s * 0.9, 0, s * 0.36);
  shape.bezierCurveTo(-s * 0.92, s * 0.9, -s * 0.98, -s * 0.12, 0, -s * 0.72);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.045,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.016,
    bevelSegments: 2
  });
  geo.center();
  return new THREE.Mesh(geo, stdMat('#f0b65c', { map: tex, roughness: 0.55 }));
}

function makeOrganicScoopGeo(radius) {
  const geo = new THREE.SphereGeometry(radius, 32, 24);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    // Subtle organic hand-scooped texture bumps
    const bump = 1
      + Math.sin(x * 11 + y * 7) * 0.024
      + Math.cos(z * 13 - y * 9) * 0.02
      + (y < -radius * 0.3 ? 0.035 : 0);
    pos.setXYZ(i, x * bump, y * (y < 0 ? 0.86 : 0.96) * bump, z * bump);
  }
  geo.computeVertexNormals();
  return geo;
}

class IceCreamParlor3D {
  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'parlor-canvas';
    this.canvas.setAttribute('aria-label', 'Interactive 3D Seaside Ice Cream Parlor');
    this.host = null;
    this.ro = null;

    this.scene = new THREE.Scene();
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
    this.renderer.toneMappingExposure = 1.1;

    this.camera = new THREE.PerspectiveCamera(36, 1.25, 0.1, 60);
    this.camera.position.set(0.25, 2.25, 6.2);

    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.enablePan = false;
    this.controls.rotateSpeed = 0.78;
    this.controls.zoomSpeed = 0.8;
    this.controls.minDistance = 2.4;
    this.controls.maxDistance = 8.8;
    this.controls.minPolarAngle = 0.35;
    this.controls.maxPolarAngle = Math.PI * 0.54;
    this.controls.target.set(0, 1.85, 0);

    this.userDragging = false;
    this.camGoalPos = null;
    this.camGoalTarget = null;
    this.spinBoost = 0;
    this.popAge = 0;

    this.controls.addEventListener('start', () => {
      this.userDragging = true;
      this.camGoalPos = null;
      this.camGoalTarget = null;
    });
    this.controls.addEventListener('end', () => {
      this.userDragging = false;
    });

    // Golden seaside boardwalk lighting rig
    const hemi = new THREE.HemisphereLight('#fff8e8', '#45a8d4', 1.12);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight('#fff0c9', 1.65);
    sun.position.set(4.5, 6.8, 5.2);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 20;
    const sc = 3.2;
    sun.shadow.camera.left = -sc;
    sun.shadow.camera.right = sc;
    sun.shadow.camera.top = sc;
    sun.shadow.camera.bottom = -sc;
    sun.shadow.bias = -0.0005;
    this.scene.add(sun);

    const seaBounce = new THREE.DirectionalLight('#7ee8ff', 0.58);
    seaBounce.position.set(-4.2, 2.0, -3.5);
    this.scene.add(seaBounce);

    const parlorWarm = new THREE.DirectionalLight('#ffcae0', 0.45);
    parlorWarm.position.set(-2.6, 3.2, 3.0);
    this.scene.add(parlorWarm);

    // Cached procedural textures
    this.waffleTex = makeWaffleTextures();
    this.waferTex = makeWaferRollTexture();
    this.napkinTex = makeStripeTexture('#ffffff', '#ff7aa2', 10);
    this.cupStripeTex = makeStripeTexture('#fff8fb', '#7ed8f8', 12);
    this.woodTex = makeWoodTexture();
    this.scoopTextures = {};
    Object.keys(FLAVOR_STYLES).forEach((id) => {
      this.scoopTextures[id] = makeScoopTexture(id);
    });

    this._buildSeasideEnvironment();

    // Turntable & Treat Container
    this.turntable = new THREE.Group();
    this.turntable.position.set(0, 0.08, 0);
    this.scene.add(this.turntable);

    this.treatGroup = new THREE.Group();
    this.turntable.add(this.treatGroup);

    // Floating sparkle burst particles
    this.sparkles = [];
    this.sparkGroup = new THREE.Group();
    this.scene.add(this.sparkGroup);

    this.currentKey = '';
    this.topY = 1.8;

    window.addEventListener('resize', () => this.resize());
    this.canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());

    this._loop();
  }

  _buildSeasideEnvironment() {
    // Sky gradient dome
    this.scene.add(makeSkyDome());

    // Glowing golden coastal sun orb in the background
    const sunOrb = new THREE.Mesh(
      new THREE.SphereGeometry(1.55, 20, 16),
      new THREE.MeshBasicMaterial({ color: '#fff3b8' })
    );
    sunOrb.position.set(-6.5, 5.2, -16.5);
    this.scene.add(sunOrb);

    // Shimmering animated 3D ocean surface behind the boardwalk
    const oceanGeo = new THREE.PlaneGeometry(46, 22, 36, 18);
    oceanGeo.rotateX(-Math.PI / 2);
    this.oceanBaseY = new Float32Array(oceanGeo.attributes.position.count);
    for (let i = 0; i < oceanGeo.attributes.position.count; i++) {
      this.oceanBaseY[i] = oceanGeo.attributes.position.getY(i);
    }
    this.oceanMesh = new THREE.Mesh(
      oceanGeo,
      glossMat('#19a7d6', { roughness: 0.16, metalness: 0.22, clearcoat: 1.0, emissive: '#0c5c88', emissiveIntensity: 0.22 })
    );
    this.oceanMesh.position.set(0, -1.3, -10.5);
    this.scene.add(this.oceanMesh);

    // Sparkling sun-glint shimmer flecks on the water
    this.glints = new THREE.Group();
    const glintMat = new THREE.MeshBasicMaterial({ color: '#fff7d4', transparent: true, opacity: 0.85 });
    const glintGeo = new THREE.PlaneGeometry(0.45, 0.08);
    glintGeo.rotateX(-Math.PI / 2);
    for (let i = 0; i < 24; i++) {
      const m = new THREE.Mesh(glintGeo, glintMat);
      m.position.set(
        -5.8 + (Math.random() - 0.5) * 6.5,
        -1.22,
        -4.5 - Math.random() * 11
      );
      m.scale.x = 0.6 + Math.random() * 1.4;
      m.userData = { phase: Math.random() * Math.PI * 2, speed: 2.2 + Math.random() * 2.5 };
      this.glints.add(m);
    }
    this.scene.add(this.glints);

    // Sunlit wooden seaside boardwalk counter
    const counter = new THREE.Mesh(
      new THREE.BoxGeometry(8.5, 0.3, 3.6),
      stdMat('#e5b47c', { map: this.woodTex, roughness: 0.58 })
    );
    counter.position.set(0, -0.15, 0.2);
    counter.receiveShadow = true;
    this.scene.add(counter);

    // White boardwalk railing posts behind counter
    const postMat = stdMat('#fffbf5', { roughness: 0.42 });
    const rail = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.12, 0.14), postMat);
    rail.position.set(0, 0.72, -1.55);
    this.scene.add(rail);
    for (let x = -4.2; x <= 4.2; x += 1.4) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.95, 0.14), postMat);
      post.position.set(x, 0.25, -1.55);
      this.scene.add(post);
    }

    // Pastel parlor marble turntable pedestal on the boardwalk counter
    const pedBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.92, 1.04, 0.14, 36),
      glossMat('#fffdf9', { roughness: 0.22 })
    );
    pedBase.position.y = 0.04;
    pedBase.receiveShadow = true;
    const pedTrim = new THREE.Mesh(
      new THREE.TorusGeometry(0.94, 0.032, 10, 40),
      stdMat('#f2c057', { roughness: 0.24, metalness: 0.68 })
    );
    pedTrim.rotation.x = Math.PI / 2;
    pedTrim.position.y = 0.105;
    this.scene.add(pedBase, pedTrim);

    // Cute coastal seashells resting on the boardwalk beside the stand
    const shellMat = glossMat('#ffd4e2', { roughness: 0.28 });
    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 10), shellMat);
    shell.scale.set(1.25, 0.52, 1.05);
    shell.position.set(-1.38, 0.06, 0.45);
    shell.castShadow = true;
    const starDeco = makeStarfishMesh(0.18, stdMat('#ff946b', { roughness: 0.45 }));
    starDeco.rotation.x = -Math.PI / 2;
    starDeco.rotation.z = 0.4;
    starDeco.position.set(1.36, 0.03, 0.36);
    starDeco.castShadow = true;
    this.scene.add(shell, starDeco);

    // Gentle sunlit sea-breeze dust motes
    this.motes = new THREE.Group();
    const moteMat = stdMat('#fff5c4', { roughness: 0.2, emissive: '#ffe082', emissiveIntensity: 0.7, transparent: true, opacity: 0.65 });
    const moteGeo = new THREE.SphereGeometry(0.022, 6, 6);
    for (let i = 0; i < 16; i++) {
      const m = new THREE.Mesh(moteGeo, moteMat);
      m.position.set((Math.random() - 0.5) * 4.6, 0.5 + Math.random() * 2.8, (Math.random() - 0.5) * 2.6);
      m.userData = { baseY: m.position.y, phase: Math.random() * Math.PI * 2 };
      this.motes.add(m);
    }
    this.scene.add(this.motes);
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
    const w = Math.max(140, Math.round(rect.width));
    const h = Math.max(140, Math.round(rect.height));
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  setView(viewName) {
    const midY = Math.max(1.25, this.topY * 0.51);
    if (viewName === 'closeup') {
      this.camGoalPos = new THREE.Vector3(0.45, this.topY + 0.25, 2.95);
      this.camGoalTarget = new THREE.Vector3(0, this.topY - 0.22, 0);
    } else {
      const dist = 5.45 + Math.max(0, (this.topY - 2.15) * 1.15);
      this.camGoalPos = new THREE.Vector3(0.28, midY + 0.62, dist);
      this.camGoalTarget = new THREE.Vector3(0, midY - 0.06, 0);
    }
  }

  spinFlourish() {
    this.spinBoost = 6.2;
    this.popAge = 0.001;
    this.sparkleBurst(0, this.topY, 0, 14);
  }

  sparkleBurst(x, y, z, count = 14) {
    const cols = ['#ffe14a', '#ff7aa2', '#44cde6', '#ffffff'];
    const geo = new THREE.OctahedronGeometry(0.042, 0);
    for (let i = 0; i < count; i++) {
      const c = cols[i % cols.length];
      const mesh = new THREE.Mesh(
        geo,
        stdMat(c, { roughness: 0.15, emissive: c, emissiveIntensity: 0.7, transparent: true, opacity: 1 })
      );
      mesh.position.set(x, y, z);
      const a = Math.random() * Math.PI * 2;
      const spd = 0.7 + Math.random() * 1.4;
      this.sparkGroup.add(mesh);
      this.sparkles.push({
        mesh,
        vx: Math.cos(a) * spd,
        vy: 0.8 + Math.random() * 1.3,
        vz: Math.sin(a) * spd,
        age: 0,
        life: 0.65 + Math.random() * 0.4
      });
    }
  }

  _clearTreat() {
    while (this.treatGroup.children.length) {
      this.treatGroup.remove(this.treatGroup.children[0]);
    }
  }

  updateTreat(draft, opts = {}) {
    if (!draft) return;
    const key = JSON.stringify({
      c: draft.cone || 'waffle',
      s: draft.scoops || [],
      t: draft.toppings || [],
      d: draft.drizzle || 'none',
      w: draft.wafer || 'none'
    });
    if (this.currentKey === key && !opts.force) return;
    this.currentKey = key;
    this._rebuildTreat(draft);
    if (opts.pop) {
      this.popAge = 0.001;
      this.sparkleBurst(0, this.topY, 0, 12);
    }
    if (opts.fitCamera) {
      this.setView('full');
    }
  }

  _buildBase(coneType) {
    const g = new THREE.Group();
    const goldMat = stdMat('#f0c058', { roughness: 0.22, metalness: 0.72 });

    if (coneType === 'cup') {
      // Glossy fluted parlor sundae cup
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.46, 0.22, 28), glossMat('#fff4f9', { roughness: 0.16 }));
      foot.position.y = 0.11;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.2, 24), goldMat);
      stem.position.y = 0.3;
      const bowl = new THREE.Mesh(
        new THREE.CylinderGeometry(0.72, 0.44, 0.68, 32),
        glossMat('#ffffff', { map: this.cupStripeTex, roughness: 0.18 })
      );
      bowl.position.y = 0.72;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.048, 12, 36), goldMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 1.06;
      const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.66, 0.04, 28), stdMat('#fff0f5', { roughness: 0.5 }));
      inner.position.y = 1.02;
      g.add(foot, stem, bowl, rim, inner);
      setShadows(g);
      return { group: g, scoopStartY: 1.18, rimY: 1.06, rimR: 0.68 };
    }

    if (coneType === 'boat') {
      // Nautical sailboat sundae dish with mast, billowing sail & pennant
      const hullMat = glossMat('#1c84db', { roughness: 0.18 });
      const hull = new THREE.Mesh(
        new THREE.SphereGeometry(0.86, 28, 18, 0, Math.PI * 2, Math.PI * 0.48, Math.PI * 0.52),
        hullMat
      );
      hull.scale.set(1.26, 0.75, 0.85);
      hull.position.y = 0.68;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.055, 10, 36), glossMat('#ffffff', { roughness: 0.2 }));
      rim.rotation.x = Math.PI / 2;
      rim.scale.set(1.26, 0.85, 1);
      rim.position.y = 0.7;
      const deck = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.82, 0.06, 28), stdMat('#eaf7ff', { roughness: 0.5 }));
      deck.scale.set(1.2, 1, 0.8);
      deck.position.y = 0.66;

      // Wooden mast + crisp canvas sail behind scoops
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.042, 1.55, 10), stdMat('#9c5f2c', { roughness: 0.6 }));
      mast.position.set(-0.78, 1.4, -0.18);
      mast.rotation.z = 0.08;

      const sailShape = new THREE.Shape();
      sailShape.moveTo(0, 0);
      sailShape.quadraticCurveTo(0.42, 0.45, 0.04, 1.18);
      sailShape.lineTo(0, 0);
      const sail = new THREE.Mesh(
        new THREE.ExtrudeGeometry(sailShape, { depth: 0.025, bevelEnabled: false }),
        stdMat('#fffdf6', { roughness: 0.55, side: THREE.DoubleSide })
      );
      sail.position.set(-0.75, 0.9, -0.19);
      sail.rotation.y = 0.3;

      const flag = new THREE.Mesh(
        new THREE.ConeGeometry(0.075, 0.26, 4),
        stdMat('#ff638c', { roughness: 0.4 })
      );
      flag.rotation.z = -Math.PI / 2;
      flag.position.set(-0.7, 2.15, -0.18);

      g.add(hull, rim, deck, mast, sail, flag);
      setShadows(g);
      return { group: g, scoopStartY: 0.92, rimY: 0.7, rimR: 0.7 };
    }

    // Default: Crisp Golden Waffle Cone in a brass parlor cone holder + striped paper sleeve
    const standBase = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.08, 24), goldMat);
    standBase.position.y = 0.04;
    const standRing = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.03, 10, 28), goldMat);
    standRing.rotation.x = Math.PI / 2;
    standRing.position.y = 0.76;
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.024, 0.75, 8), goldMat);
      strut.position.set(Math.cos(a) * 0.31, 0.4, Math.sin(a) * 0.31);
      strut.rotation.z = Math.cos(a) * -0.06;
      strut.rotation.x = Math.sin(a) * 0.06;
      g.add(strut);
    }

    // Inverted tapered waffle cone
    const cone = new THREE.Mesh(
      new THREE.CylinderGeometry(0.61, 0.05, 1.52, 32, 1, false),
      stdMat('#f0b054', { map: this.waffleTex, bumpMap: this.waffleTex, bumpScale: 0.025, roughness: 0.62 })
    );
    cone.position.y = 0.88;

    // Rolled crispy waffle lip collar
    const lip = new THREE.Mesh(
      new THREE.TorusGeometry(0.6, 0.058, 12, 34),
      stdMat('#e59d40', { map: this.waffleTex, roughness: 0.58 })
    );
    lip.rotation.x = Math.PI / 2;
    lip.position.y = 1.62;

    // Striped parlor paper napkin sleeve around lower cone
    const sleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.41, 0.14, 0.74, 28, 1, true),
      stdMat('#ffffff', { map: this.napkinTex, roughness: 0.72, side: THREE.DoubleSide })
    );
    sleeve.position.y = 0.68;

    g.add(standBase, standRing, cone, lip, sleeve);
    setShadows(g);
    return { group: g, scoopStartY: 1.72, rimY: 1.62, rimR: 0.6 };
  }

  _buildScoop(flavorId, radius, idx) {
    const g = new THREE.Group();
    const style = FLAVOR_STYLES[flavorId] || FLAVOR_STYLES.vanilla;
    const tex = this.scoopTextures[flavorId] || this.scoopTextures.vanilla;

    const scoopMat = glossMat('#ffffff', {
      map: tex,
      roughness: 0.28,
      clearcoat: 0.42,
      clearcoatRoughness: 0.22
    });
    const dripMat = glossMat(style.drip, {
      roughness: 0.1,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06
    });

    // Sculpted organic ice cream dome
    const dome = new THREE.Mesh(makeOrganicScoopGeo(radius), scoopMat);
    g.add(dome);

    // Ruffled sculpted scoop skirt dollops ringing the base of the scoop
    const skirtCount = 13;
    for (let i = 0; i < skirtCount; i++) {
      const a = (i / skirtCount) * Math.PI * 2 + idx * 0.4;
      const r = radius * 0.88;
      const d = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.24, 12, 10), scoopMat);
      d.scale.set(1.12, 0.68, 0.95);
      d.position.set(Math.cos(a) * r, -radius * 0.42 + Math.sin(i * 2.1) * 0.025, Math.sin(a) * r);
      g.add(d);
    }

    // Realistic glossy melting drips cascading down from the scoop edge!
    const dripCount = 7;
    for (let i = 0; i < dripCount; i++) {
      const a = (i / dripCount) * Math.PI * 2 + idx * 1.15 + 0.3;
      const dripLen = 0.16 + ((i * 37 + idx * 19) % 10) * 0.026;
      const r = radius * 0.96;
      const dx = Math.cos(a) * r;
      const dz = Math.sin(a) * r;

      const trail = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, dripLen, 6, 10), dripMat);
      trail.position.set(dx, -radius * 0.46 - dripLen * 0.42, dz);
      // Slight inward taper along cone/lower scoop
      trail.rotation.z = Math.cos(a) * -0.14;
      trail.rotation.x = Math.sin(a) * 0.14;
      g.add(trail);

      const bead = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 10), dripMat);
      bead.scale.set(0.95, 1.25, 0.95);
      bead.position.set(dx * 0.96, -radius * 0.46 - dripLen * 0.92, dz * 0.96);
      g.add(bead);
    }

    setShadows(g);
    return g;
  }

  _buildDrizzle(drizzleId, scoopR) {
    const col = DRIZZLE_COLORS[drizzleId];
    if (!col) return null;
    const g = new THREE.Group();
    const syrupMat = glossMat(col, { roughness: 0.07, clearcoat: 1.0, clearcoatRoughness: 0.04 });

    // Glossy sinusoidal syrup ribbons draped smoothly over the top scoop
    for (let strand = 0; strand < 3; strand++) {
      const pts = [];
      const offset = (strand - 1) * 0.22;
      for (let i = 0; i <= 20; i++) {
        const t = i / 20;
        const theta = -1.15 + t * 2.3;
        const wave = Math.sin(t * Math.PI * 3.5 + strand * 1.3) * 0.11;
        const x = Math.sin(theta) * (scoopR + 0.016) * 0.85 + wave;
        const z = offset + Math.cos(t * Math.PI * 2 + strand) * 0.16;
        const rSq = Math.max(0.01, (scoopR + 0.018) * (scoopR + 0.018) - x * x - z * z);
        const y = Math.sqrt(rSq) * 0.95;
        pts.push(new THREE.Vector3(x, y, z));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 32, 0.028, 8, false), syrupMat);
      g.add(tube);
    }

    // Glossy crown pool & tiny syrup drip beads at rim
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(scoopR * 0.52, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.42),
      syrupMat
    );
    cap.position.y = scoopR * 0.53;
    g.add(cap);

    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.5;
      const len = 0.14 + (i % 3) * 0.08;
      const dr = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, len, 6, 8), syrupMat);
      dr.position.set(Math.cos(a) * scoopR * 0.88, scoopR * 0.15 - len * 0.45, Math.sin(a) * scoopR * 0.88);
      g.add(dr);
    }
    setShadows(g, true, false);
    return g;
  }

  _buildWafer(waferId, scoopR) {
    if (!waferId || waferId === 'none') return null;
    const g = new THREE.Group();
    if (waferId === 'heart') {
      const heart = makeHeartCookieMesh(0.28, this.waffleTex);
      heart.position.set(scoopR * 0.58, scoopR * 0.62, -0.08);
      heart.rotation.set(-0.15, -0.35, -0.38);
      g.add(heart);
    } else {
      // Crisp rolled chocolate-striped waffle wafer stick
      const stick = new THREE.Mesh(
        new THREE.CylinderGeometry(0.082, 0.078, 0.92, 18),
        stdMat('#f2c072', { map: this.waferTex, roughness: 0.48 })
      );
      const hole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.056, 0.056, 0.93, 14),
        stdMat('#4e2511', { roughness: 0.6 })
      );
      const roll = new THREE.Group();
      roll.add(stick, hole);
      roll.position.set(scoopR * 0.55, scoopR * 0.62, -0.06);
      roll.rotation.set(0.14, 0.2, -0.44);
      g.add(roll);
    }
    setShadows(g, true, true);
    return g;
  }

  _buildWhippedCream() {
    const g = new THREE.Group();
    const whipMat = glossMat('#fffdf8', { roughness: 0.24, clearcoat: 0.35 });
    // Sculpted helical piped whipped-cream rosette spiral tapering to a soft peak
    const steps = 42;
    for (let i = 0; i < steps; i++) {
      const t = i / (steps - 1);
      const angle = t * Math.PI * 5.2;
      const spiralR = (1 - t) * 0.26;
      const puffR = 0.055 + (1 - t) * 0.085;
      const y = t * 0.42;
      const puff = new THREE.Mesh(new THREE.SphereGeometry(puffR, 12, 10), whipMat);
      puff.scale.set(1.15, 0.78, 1.15);
      puff.position.set(Math.cos(angle) * spiralR, y, Math.sin(angle) * spiralR);
      g.add(puff);
    }
    // Cute curled cream peak tip
    const peak = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.16, 12), whipMat);
    peak.position.set(0.02, 0.47, 0);
    peak.rotation.z = -0.25;
    g.add(peak);
    setShadows(g, true, true);
    return g;
  }

  _buildCherry() {
    const g = new THREE.Group();
    const cherryMat = glossMat('#d9163c', { roughness: 0.06, clearcoat: 1.0, clearcoatRoughness: 0.03 });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.165, 22, 18), cherryMat);
    body.scale.set(1.06, 0.94, 1.02);
    g.add(body);

    // Gracefully curved bright green cherry stem
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.12, 0),
      new THREE.Vector3(0.03, 0.3, 0.02),
      new THREE.Vector3(0.15, 0.44, 0.04),
      new THREE.Vector3(0.24, 0.48, 0.03)
    ]);
    const stem = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 16, 0.016, 8, false),
      stdMat('#3fa34d', { roughness: 0.4 })
    );
    g.add(stem);
    setShadows(g, true, true);
    return g;
  }

  _buildSprinkles(scoopR) {
    const g = new THREE.Group();
    const cols = ['#ff4d79', '#ffe14a', '#35c6f0', '#70e898', '#c07bff', '#ffffff', '#ff914d'];
    const geo = new THREE.CapsuleGeometry(0.018, 0.075, 4, 6);
    const mats = cols.map((c) => glossMat(c, { roughness: 0.18, clearcoat: 0.85 }));

    let seed = 4201;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < 64; i++) {
      const phi = rand() * Math.PI * 0.44 + 0.08;
      const theta = rand() * Math.PI * 2;
      const r = scoopR + 0.01;
      const x = Math.sin(phi) * Math.cos(theta) * r;
      const y = Math.cos(phi) * r * 0.94;
      const z = Math.sin(phi) * Math.sin(theta) * r;

      const sp = new THREE.Mesh(geo, mats[i % mats.length]);
      sp.position.set(x, y, z);
      sp.lookAt(x * 2, y * 2, z * 2);
      sp.rotateX(Math.PI / 2);
      sp.rotateZ(rand() * Math.PI);
      g.add(sp);
    }
    return g;
  }

  _buildGummyFish() {
    const g = new THREE.Group();
    const fishMat = glossMat('#ff6b3d', { roughness: 0.1, clearcoat: 1.0, transparent: true, opacity: 0.92 });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), fishMat);
    body.scale.set(1.55, 0.82, 0.52);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.14, 4), fishMat);
    tail.rotation.z = -Math.PI / 2;
    tail.scale.set(1, 1, 0.4);
    tail.position.x = -0.18;
    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.09, 4), fishMat);
    fin.position.set(0.01, 0.09, 0);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), stdMat('#1b1933', { roughness: 0.2 }));
    eye.position.set(0.1, 0.025, 0.048);
    const eye2 = eye.clone();
    eye2.position.z = -0.048;
    g.add(body, tail, fin, eye, eye2);
    setShadows(g, true, false);
    return g;
  }

  _buildSeaCandy() {
    const g = new THREE.Group();
    const candyMat = glossMat('#2dd48f', { roughness: 0.14, clearcoat: 0.9 });
    for (let s = 0; s < 3; s++) {
      const pts = [];
      for (let i = 0; i <= 12; i++) {
        const t = i / 12;
        pts.push(new THREE.Vector3(Math.sin(t * Math.PI * 2.5 + s) * 0.055, t * 0.48, Math.cos(t * Math.PI * 2 + s) * 0.04));
      }
      const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, 0.028, 8, false), candyMat);
      tube.position.set((s - 1) * 0.1, 0, (s === 1 ? 0.05 : -0.04));
      tube.rotation.z = (s - 1) * -0.22;
      g.add(tube);
    }
    setShadows(g, true, false);
    return g;
  }

  _buildGoldShell() {
    const g = new THREE.Group();
    const goldMat = glossMat('#ffd452', { roughness: 0.18, metalness: 0.78, emissive: '#b87a10', emissiveIntensity: 0.15 });
    for (let i = -3; i <= 3; i++) {
      const a = i * 0.21;
      const rib = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.22, 6, 10), goldMat);
      rib.position.set(Math.sin(a) * 0.12, Math.cos(a) * 0.12, 0);
      rib.rotation.z = -a;
      g.add(rib);
    }
    const hinge = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.07, 0.07), goldMat);
    hinge.position.y = -0.02;
    g.add(hinge);
    setShadows(g, true, false);
    return g;
  }

  _rebuildTreat(draft) {
    this._clearTreat();
    const baseInfo = this._buildBase(draft.cone || 'waffle');
    this.treatGroup.add(baseInfo.group);

    const scoops = Array.isArray(draft.scoops) ? draft.scoops : [];
    const toppings = Array.isArray(draft.toppings) ? draft.toppings : [];

    let curY = baseInfo.scoopStartY;
    let topScoopY = curY;
    let topScoopR = 0.56;

    scoops.forEach((flavorId, idx) => {
      const r = 0.58 - idx * 0.045;
      const scoop = this._buildScoop(flavorId, r, idx);
      // Slight playful natural offset so tall stacks feel handcrafted
      const ox = idx === 0 ? 0 : (idx % 2 === 1 ? 0.035 : -0.03);
      const oz = idx === 0 ? 0 : (idx % 2 === 1 ? -0.025 : 0.03);
      scoop.position.set(ox, curY, oz);
      this.treatGroup.add(scoop);
      topScoopY = curY;
      topScoopR = r;
      curY += r * 1.32;
    });

    this.topY = scoops.length ? topScoopY + topScoopR : baseInfo.rimY + 0.35;

    if (scoops.length) {
      const topAnchor = new THREE.Group();
      topAnchor.position.set(0, topScoopY, 0);

      // Glossy Drizzle
      if (draft.drizzle && draft.drizzle !== 'none') {
        const drz = this._buildDrizzle(draft.drizzle, topScoopR);
        if (drz) topAnchor.add(drz);
      }

      // Rainbow Sprinkles
      if (toppings.indexOf('sprinkles') !== -1) {
        topAnchor.add(this._buildSprinkles(topScoopR));
      }

      // Waffle Cookie / Wafer Roll
      if (draft.wafer && draft.wafer !== 'none') {
        const wfr = this._buildWafer(draft.wafer, topScoopR);
        if (wfr) topAnchor.add(wfr);
      }

      // Whipped Cream Swirl
      const hasWhip = toppings.indexOf('whip') !== -1;
      if (hasWhip) {
        const whip = this._buildWhippedCream();
        whip.position.y = topScoopR * 0.72;
        topAnchor.add(whip);
        this.topY += 0.42;
      }

      // Cherry on Top!
      if (toppings.indexOf('cherry') !== -1) {
        const cherry = this._buildCherry();
        cherry.position.set(0, hasWhip ? topScoopR * 0.72 + 0.56 : topScoopR * 0.98, 0);
        topAnchor.add(cherry);
        this.topY += 0.25;
      }

      // Unlockable Sea Candy Toppings
      if (toppings.indexOf('fish') !== -1) {
        const fish = this._buildGummyFish();
        fish.position.set(-topScoopR * 0.72, topScoopR * 0.35, topScoopR * 0.52);
        fish.rotation.set(0.2, 0.55, 0.35);
        topAnchor.add(fish);
      }

      if (toppings.indexOf('star') !== -1) {
        const star = makeStarfishMesh(0.2, glossMat('#ff9457', { roughness: 0.24, clearcoat: 0.6 }));
        star.position.set(topScoopR * 0.72, topScoopR * 0.28, topScoopR * 0.52);
        star.rotation.set(-0.25, 0.65, -0.2);
        setShadows(star, true, false);
        topAnchor.add(star);
      }

      if (toppings.indexOf('seaweed') !== -1) {
        const sw = this._buildSeaCandy();
        sw.position.set(-topScoopR * 0.58, topScoopR * 0.48, -topScoopR * 0.32);
        sw.rotation.z = 0.3;
        topAnchor.add(sw);
      }

      if (toppings.indexOf('pearl') !== -1) {
        const pearlMat = glossMat('#fffaf5', { roughness: 0.06, metalness: 0.28, clearcoat: 1.0 });
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          const p = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 10), pearlMat);
          p.position.set(Math.cos(a) * topScoopR * 0.68, topScoopR * 0.66, Math.sin(a) * topScoopR * 0.68);
          topAnchor.add(p);
        }
      }

      if (toppings.indexOf('gold') !== -1) {
        const shell = this._buildGoldShell();
        shell.position.set(-0.12, hasWhip ? topScoopR * 0.72 + 0.38 : topScoopR * 0.88, -0.22);
        shell.rotation.set(-0.28, 0.15, 0.18);
        topAnchor.add(shell);
      }

      this.treatGroup.add(topAnchor);
    }
  }

  _loop() {
    requestAnimationFrame(() => this._loop());
    if (this.paused || !this.host) return;

    const dt = Math.min(0.05, this.clock.getDelta());
    this.elapsed += dt;
    const t = this.elapsed;

    // Smooth turntable rotation in golden coastal light
    if (!this.userDragging) {
      const spinSpeed = 0.42 + this.spinBoost;
      this.turntable.rotation.y += dt * spinSpeed;
      if (this.spinBoost > 0) this.spinBoost = Math.max(0, this.spinBoost - dt * 5.8);
    }

    // Spring bounce when scoops/toppings change
    if (this.popAge > 0) {
      this.popAge += dt;
      const p = Math.min(1, this.popAge / 0.34);
      const s = p < 0.65 ? 0.9 + (p / 0.65) * 0.16 : 1.06 - ((p - 0.65) / 0.35) * 0.06;
      this.treatGroup.scale.set(s, s, s);
      if (p >= 1) {
        this.treatGroup.scale.set(1, 1, 1);
        this.popAge = 0;
      }
    }

    // Gentle undulating 3D ocean shimmer waves
    const pos = this.oceanMesh.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      pos.setY(i, this.oceanBaseY[i] + Math.sin(x * 0.42 + t * 1.9) * 0.11 + Math.cos(z * 0.55 + t * 1.4) * 0.08);
    }
    pos.needsUpdate = true;
    this.oceanMesh.geometry.computeVertexNormals();

    // Twinkling ocean sun glints
    for (const gl of this.glints.children) {
      gl.material.opacity = 0.35 + Math.sin(t * gl.userData.speed + gl.userData.phase) * 0.45;
    }

    // Floating sunlit sea-breeze motes
    for (const m of this.motes.children) {
      m.position.y = m.userData.baseY + Math.sin(t * 0.9 + m.userData.phase) * 0.16;
    }

    // Sparkle burst update
    for (let i = this.sparkles.length - 1; i >= 0; i--) {
      const s = this.sparkles[i];
      s.age += dt;
      const f = s.age / s.life;
      if (f >= 1) {
        this.sparkGroup.remove(s.mesh);
        s.mesh.material.dispose();
        this.sparkles.splice(i, 1);
      } else {
        s.vy -= 3.2 * dt;
        s.mesh.position.x += s.vx * dt;
        s.mesh.position.y += s.vy * dt;
        s.mesh.position.z += s.vz * dt;
        s.mesh.rotation.y += dt * 7;
        s.mesh.scale.setScalar(Math.max(0.01, 1 - f));
        s.mesh.material.opacity = 1 - f;
      }
    }

    // Smooth camera preset glide
    if (this.camGoalPos && !this.userDragging) {
      this.camera.position.lerp(this.camGoalPos, Math.min(1, dt * 6));
      if (this.camera.position.distanceTo(this.camGoalPos) < 0.02) this.camGoalPos = null;
    }
    if (this.camGoalTarget && !this.userDragging) {
      this.controls.target.lerp(this.camGoalTarget, Math.min(1, dt * 6));
      if (this.controls.target.distanceTo(this.camGoalTarget) < 0.02) this.camGoalTarget = null;
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }
}

try {
  const parlor = new IceCreamParlor3D();
  window.IceCreamParlor3D = parlor;
  window.dispatchEvent(new CustomEvent('scoop-parlor3d-ready', { detail: parlor }));
} catch (err) {
  console.error('IceCreamParlor3D init error:', err);
  window.IceCreamParlor3DError = String((err && err.message) || err);
}

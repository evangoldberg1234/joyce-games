/* Procedural textures, stylized industrial materials, sky & clouds for Bernie's 3D Damstrong Loader. */
import * as THREE from '../../../avatar-universe/vendor/three.module.min.js';

const texCache = new Map();

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

export function stdMat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(color),
    roughness: opts.roughness !== undefined ? opts.roughness : 0.52,
    metalness: opts.metalness !== undefined ? opts.metalness : 0.12,
    emissive: opts.emissive ? new THREE.Color(opts.emissive) : new THREE.Color(0x000000),
    emissiveIntensity: opts.emissiveIntensity || 0,
    transparent: !!opts.transparent,
    opacity: opts.opacity !== undefined ? opts.opacity : 1,
    side: opts.side !== undefined ? opts.side : THREE.FrontSide,
    map: opts.map || null,
    bumpMap: opts.bumpMap || null,
    bumpScale: opts.bumpScale !== undefined ? opts.bumpScale : 0.04,
    depthWrite: opts.depthWrite !== undefined ? opts.depthWrite : true
  });
}

/* Signature blue-and-red DAMSTRONG stripe decal on yellow paint (matches Evan's loader). */
export function damstrongDecalTexture(bgHex = '#f2b718') {
  const key = 'damstrong:' + bgHex;
  if (texCache.has(key)) return texCache.get(key);
  const c = makeCanvas(512, 128);
  const g = c.getContext('2d');
  g.fillStyle = bgHex;
  g.fillRect(0, 0, 512, 128);

  // Red under-stripe accent
  g.fillStyle = '#d92828';
  g.beginPath();
  g.moveTo(22, 86);
  g.lineTo(486, 86);
  g.lineTo(474, 102);
  g.lineTo(14, 102);
  g.closePath();
  g.fill();

  // Royal blue racing/industrial badge stripe
  g.fillStyle = '#1b5bd8';
  g.beginPath();
  g.moveTo(30, 32);
  g.lineTo(492, 32);
  g.lineTo(478, 88);
  g.lineTo(18, 88);
  g.closePath();
  g.fill();

  // Crisp DAMSTRONG wordmark
  g.fillStyle = '#f5f8ff';
  g.font = '900 44px "Trebuchet MS", Arial, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('DAMSTRONG', 256, 62);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  texCache.set(key, tex);
  return tex;
}

/* Bold workshop banner & yard sign texture. */
export function signTexture(topText, subText, bg = '#ffe052', fg = '#1b2b4a') {
  const key = 'sign:' + topText + ':' + subText + ':' + bg;
  if (texCache.has(key)) return texCache.get(key);
  const c = makeCanvas(512, 160);
  const g = c.getContext('2d');
  g.fillStyle = bg;
  g.fillRect(0, 0, 512, 160);

  // Hazard border top and bottom
  g.fillStyle = '#20242a';
  g.fillRect(0, 0, 512, 16);
  g.fillRect(0, 144, 512, 16);
  g.fillStyle = '#f4b818';
  for (let x = -20; x < 540; x += 36) {
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x + 18, 0);
    g.lineTo(x + 8, 16);
    g.lineTo(x - 10, 16);
    g.closePath();
    g.fill();
    g.beginPath();
    g.moveTo(x, 144);
    g.lineTo(x + 18, 144);
    g.lineTo(x + 8, 160);
    g.lineTo(x - 10, 160);
    g.closePath();
    g.fill();
  }

  g.fillStyle = fg;
  g.font = '900 44px "Trebuchet MS", Arial, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(topText, 256, subText ? 68 : 82, 464);
  if (subText) {
    g.fillStyle = '#1b5bd8';
    g.font = '800 28px "Trebuchet MS", Arial, sans-serif';
    g.fillText(subText, 256, 116, 464);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  texCache.set(key, tex);
  return tex;
}

/* Heavy chevron off-road rubber tire tread texture. */
export function tireTreadTexture() {
  const key = 'tire-tread';
  if (texCache.has(key)) return texCache.get(key);
  const c = makeCanvas(256, 256);
  const g = c.getContext('2d');
  g.fillStyle = '#1b1d20';
  g.fillRect(0, 0, 256, 256);

  // Raised rubber chevron lugs
  g.fillStyle = '#30343a';
  const rows = 8;
  const rowH = 256 / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    // Left chevron lug
    g.beginPath();
    g.moveTo(8, y + 6);
    g.lineTo(122, y + rowH * 0.55);
    g.lineTo(122, y + rowH * 0.92);
    g.lineTo(8, y + rowH * 0.44);
    g.closePath();
    g.fill();
    // Right chevron lug (offset by half pitch)
    const y2 = (y + rowH * 0.5) % 256;
    g.beginPath();
    g.moveTo(248, y2 + 6);
    g.lineTo(134, y2 + rowH * 0.55);
    g.lineTo(134, y2 + rowH * 0.92);
    g.lineTo(248, y2 + rowH * 0.44);
    g.closePath();
    g.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  texCache.set(key, tex);
  return tex;
}

/* Diagonal yellow-and-black construction hazard stripes. */
export function hazardStripeTexture() {
  const key = 'hazard';
  if (texCache.has(key)) return texCache.get(key);
  const c = makeCanvas(256, 64);
  const g = c.getContext('2d');
  g.fillStyle = '#f5bc1a';
  g.fillRect(0, 0, 256, 64);
  g.fillStyle = '#1e2228';
  for (let x = -64; x < 320; x += 48) {
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x + 24, 0);
    g.lineTo(x + 4, 64);
    g.lineTo(x - 20, 64);
    g.closePath();
    g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  texCache.set(key, tex);
  return tex;
}

/* Workshop bay concrete floor with clean tiles & subtle oil/chalk warmth. */
export function garageFloorTexture() {
  const key = 'garage-floor';
  if (texCache.has(key)) return texCache.get(key);
  const c = makeCanvas(512, 512);
  const g = c.getContext('2d');
  g.fillStyle = '#c8c3b8';
  g.fillRect(0, 0, 512, 512);

  let s = 77;
  const rnd = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  for (let i = 0; i < 420; i++) {
    g.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.12)' : 'rgba(80,75,65,0.09)';
    g.beginPath();
    g.arc(rnd() * 512, rnd() * 512, 2 + rnd() * 8, 0, Math.PI * 2);
    g.fill();
  }

  // Expansion joint grid
  g.strokeStyle = 'rgba(92, 86, 76, 0.28)';
  g.lineWidth = 3;
  for (let p = 0; p <= 512; p += 128) {
    g.beginPath();
    g.moveTo(p, 0);
    g.lineTo(p, 512);
    g.stroke();
    g.beginPath();
    g.moveTo(0, p);
    g.lineTo(512, p);
    g.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 5);
  tex.colorSpace = THREE.SRGBColorSpace;
  texCache.set(key, tex);
  return tex;
}

/* Warm sunlit construction yard dirt & fine gravel texture. */
export function yardDirtTexture() {
  const key = 'yard-dirt';
  if (texCache.has(key)) return texCache.get(key);
  const c = makeCanvas(512, 512);
  const g = c.getContext('2d');
  g.fillStyle = '#d3a261';
  g.fillRect(0, 0, 512, 512);

  let s = 2026;
  const rnd = () => {
    s = (s * 48271) % 2147483647;
    return (s - 1) / 2147483646;
  };

  // Warm patchy sand & earth swirls
  const tones = ['#e0b575', '#c38e4d', '#b47c3e', '#e7c389', '#a56f36'];
  for (let i = 0; i < 240; i++) {
    g.fillStyle = tones[Math.floor(rnd() * tones.length)];
    g.globalAlpha = 0.25 + rnd() * 0.22;
    const x = rnd() * 512;
    const y = rnd() * 512;
    g.beginPath();
    g.ellipse(x, y, 10 + rnd() * 34, 6 + rnd() * 20, rnd() * Math.PI, 0, Math.PI * 2);
    g.fill();
  }

  // Tiny pebbles & grit
  for (let i = 0; i < 500; i++) {
    g.fillStyle = i % 3 === 0 ? '#7d5630' : i % 3 === 1 ? '#f2d9ad' : '#9b8d7a';
    g.globalAlpha = 0.55;
    g.beginPath();
    g.arc(rnd() * 512, rnd() * 512, 1.2 + rnd() * 2.8, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(7, 7);
  tex.colorSpace = THREE.SRGBColorSpace;
  texCache.set(key, tex);
  return tex;
}

/* Engine hood mesh grille texture. */
export function grilleTexture() {
  const key = 'grille';
  if (texCache.has(key)) return texCache.get(key);
  const c = makeCanvas(128, 128);
  const g = c.getContext('2d');
  g.fillStyle = '#1b1e22';
  g.fillRect(0, 0, 128, 128);
  g.strokeStyle = '#383e46';
  g.lineWidth = 3;
  for (let y = 8; y < 128; y += 12) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(128, y);
    g.stroke();
  }
  for (let x = 8; x < 128; x += 16) {
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, 128);
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  texCache.set(key, tex);
  return tex;
}

/* Bright sunny sky dome texture. */
export function skyDomeTexture(topHex = '#3b9cff', midHex = '#9cd8ff', botHex = '#fff5dc') {
  const key = `sky:${topHex}:${midHex}:${botHex}`;
  if (texCache.has(key)) return texCache.get(key);
  const c = makeCanvas(512, 256);
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, topHex);
  grad.addColorStop(0.55, midHex);
  grad.addColorStop(1, botHex);
  g.fillStyle = grad;
  g.fillRect(0, 0, 512, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  texCache.set(key, tex);
  return tex;
}

export function buildSkyDome(topHex = '#3b9cff', midHex = '#9cd8ff', botHex = '#fff5dc') {
  const geo = new THREE.SphereGeometry(110, 32, 20);
  const mat = new THREE.MeshBasicMaterial({
    map: skyDomeTexture(topHex, midHex, botHex),
    side: THREE.BackSide,
    depthWrite: false,
    fog: false
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = -10;
  return mesh;
}

export function buildClouds(count = 8, radius = 44, height = 16) {
  const group = new THREE.Group();
  const mat = stdMat('#ffffff', { roughness: 0.92, metalness: 0, transparent: true, opacity: 0.95 });
  const puffs = [
    [0, 0, 0, 1.7],
    [-1.4, -0.2, 0.25, 1.2],
    [1.45, -0.15, -0.15, 1.3],
    [0.45, 0.6, 0.2, 1.05],
    [-0.55, 0.45, -0.3, 1.0]
  ];
  for (let i = 0; i < count; i++) {
    const cloud = new THREE.Group();
    const angle = (i / count) * Math.PI * 2 + (i % 2) * 0.3;
    const dist = radius + (i % 3) * 8;
    cloud.position.set(Math.cos(angle) * dist, height + (i % 3) * 2.8, Math.sin(angle) * dist);
    const s = 0.95 + (i % 4) * 0.25;
    cloud.scale.set(s * 1.25, s * 0.72, s);
    for (const [x, y, z, r] of puffs) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), mat);
      m.position.set(x, y, z);
      cloud.add(m);
    }
    cloud.userData.orbitAngle = angle;
    cloud.userData.orbitDist = dist;
    cloud.userData.orbitSpeed = 0.012 + (i % 3) * 0.006;
    cloud.userData.baseY = cloud.position.y;
    group.add(cloud);
  }
  return group;
}

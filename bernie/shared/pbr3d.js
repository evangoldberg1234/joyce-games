/* Shared procedural PBR textures, studio environment map, beveled geometry helpers,
   and smooth damping math for Bernie's 3D Excavator & 3D Turbo Engine.
   100% local procedural generation — zero external URLs or textures. */
import * as THREE from '../../avatar-universe/vendor/three.module.min.js';

const texCache = new Map();

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function seededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function damp(current, target, lambda, dt) {
  return current + (target - current) * (1 - Math.exp(-lambda * Math.max(0, dt)));
}

export function dampAngle(current, target, lambda, dt) {
  let diff = target - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * (1 - Math.exp(-lambda * Math.max(0, dt)));
}

export function pbrMat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(color),
    roughness: opts.roughness !== undefined ? opts.roughness : 0.45,
    metalness: opts.metalness !== undefined ? opts.metalness : 0.2,
    emissive: opts.emissive ? new THREE.Color(opts.emissive) : new THREE.Color(0x000000),
    emissiveIntensity: opts.emissiveIntensity || 0,
    transparent: !!opts.transparent,
    opacity: opts.opacity !== undefined ? opts.opacity : 1,
    side: opts.side !== undefined ? opts.side : THREE.FrontSide,
    map: opts.map || null,
    bumpMap: opts.bumpMap || null,
    bumpScale: opts.bumpScale !== undefined ? opts.bumpScale : 0.03,
    roughnessMap: opts.roughnessMap || null,
    metalnessMap: opts.metalnessMap || null,
    envMapIntensity: opts.envMapIntensity !== undefined ? opts.envMapIntensity : 1.0,
    depthWrite: opts.depthWrite !== undefined ? opts.depthWrite : true
  });
}

/* Procedural studio + daylight PMREM environment map for crisp metallic,
   chrome, aluminum, glass, and clear-coat reflections. */
export function buildProceduralEnvMap(renderer, variant = 'outdoor') {
  if (!renderer || typeof THREE.PMREMGenerator !== 'function') return null;
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  const isShop = variant === 'shop';

  const skyGeo = new THREE.SphereGeometry(40, 24, 16);
  const c = makeCanvas(256, 128);
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 128);
  if (isShop) {
    grad.addColorStop(0.0, '#d8e8f8');
    grad.addColorStop(0.38, '#b5c8dc');
    grad.addColorStop(0.52, '#d8cfbe');
    grad.addColorStop(1.0, '#5a534a');
  } else {
    grad.addColorStop(0.0, '#3e90eb');
    grad.addColorStop(0.38, '#9dd5ff');
    grad.addColorStop(0.50, '#fff2d2');
    grad.addColorStop(0.56, '#c29258');
    grad.addColorStop(1.0, '#6e5232');
  }
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 128);
  const bgTex = new THREE.CanvasTexture(c);
  bgTex.colorSpace = THREE.SRGBColorSpace;
  envScene.add(new THREE.Mesh(skyGeo, new THREE.MeshBasicMaterial({ map: bgTex, side: THREE.BackSide })));

  // Bright overhead softboxes so chrome rods & aluminum housings catch clean specular ribbons
  const lightMat = new THREE.MeshBasicMaterial({ color: '#fffdf4' });
  const coolMat = new THREE.MeshBasicMaterial({ color: '#cfe7ff' });
  const warmMat = new THREE.MeshBasicMaterial({ color: '#ffebd0' });

  const overhead = new THREE.Mesh(new THREE.PlaneGeometry(18, 12), lightMat);
  overhead.position.set(0, 16, 0);
  overhead.rotation.x = Math.PI / 2;
  envScene.add(overhead);

  const keyBox = new THREE.Mesh(new THREE.PlaneGeometry(12, 8), warmMat);
  keyBox.position.set(14, 10, 12);
  keyBox.lookAt(0, 0, 0);
  envScene.add(keyBox);

  const rimBox = new THREE.Mesh(new THREE.PlaneGeometry(14, 6), coolMat);
  rimBox.position.set(-15, 7, -10);
  rimBox.lookAt(0, 0, 0);
  envScene.add(rimBox);

  const rt = pmrem.fromScene(envScene, 0.035);
  bgTex.dispose();
  skyGeo.dispose();
  pmrem.dispose();
  return rt.texture;
}

/* Rounded rectangle shape for ExtrudeGeometry (beveled industrial parts). */
export function roundedRectShape(w, h, r) {
  const hw = w / 2;
  const hh = h / 2;
  const rad = Math.min(r, hw * 0.9, hh * 0.9);
  const s = new THREE.Shape();
  s.moveTo(-hw + rad, -hh);
  s.lineTo(hw - rad, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + rad);
  s.lineTo(hw, hh - rad);
  s.quadraticCurveTo(hw, hh, hw - rad, hh);
  s.lineTo(-hw + rad, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - rad);
  s.lineTo(-hw, -hh + rad);
  s.quadraticCurveTo(-hw, -hh, -hw + rad, -hh);
  return s;
}

export function createBeveledBox(w, h, d, r = 0.06, bevel = 0.03, segs = 3) {
  const innerD = Math.max(0.01, d - bevel * 2);
  const shape = roundedRectShape(Math.max(0.02, w - bevel * 2), Math.max(0.02, h - bevel * 2), r);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerD,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: segs,
    curveSegments: 6
  });
  geo.center();
  return geo;
}

/* Subtle painted industrial steel maps (orange-peel roughness + faint panel seam shading). */
export function paintedSteelMaps(baseHex = '#f2b518', keyName = 'yellow') {
  const key = 'paint:' + keyName + ':' + baseHex;
  if (texCache.has(key)) return texCache.get(key);
  const rand = seededRand(keyName.length * 919 + 42);

  const mc = makeCanvas(256, 256);
  const mg = mc.getContext('2d');
  mg.fillStyle = baseHex;
  mg.fillRect(0, 0, 256, 256);

  // Subtle grime & highlight variation
  for (let i = 0; i < 650; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const rad = 2 + rand() * 14;
    mg.fillStyle = rand() > 0.45 ? 'rgba(255,255,255,0.03)' : 'rgba(20,14,4,0.035)';
    mg.beginPath();
    mg.arc(x, y, rad, 0, Math.PI * 2);
    mg.fill();
  }
  // Faint panel seam border
  mg.strokeStyle = 'rgba(20,14,4,0.12)';
  mg.lineWidth = 2;
  mg.strokeRect(4, 4, 248, 248);

  const rc = makeCanvas(256, 256);
  const rg = rc.getContext('2d');
  rg.fillStyle = '#5a5a5a';
  rg.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1200; i++) {
    const v = 70 + Math.floor(rand() * 48);
    rg.fillStyle = `rgb(${v},${v},${v})`;
    rg.fillRect(rand() * 256, rand() * 256, 2 + rand() * 4, 2 + rand() * 4);
  }

  const map = new THREE.CanvasTexture(mc);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const roughnessMap = new THREE.CanvasTexture(rc);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;

  const out = { map, roughnessMap };
  texCache.set(key, out);
  return out;
}

/* Sand-cast iron / aluminum bump & roughness maps for engine blocks, turbine housings, counterweights. */
export function castMetalMaps(baseHex = '#424850', keyName = 'iron') {
  const key = 'cast:' + keyName + ':' + baseHex;
  if (texCache.has(key)) return texCache.get(key);
  const rand = seededRand(keyName.length * 1337 + 7);

  const mc = makeCanvas(256, 256);
  const mg = mc.getContext('2d');
  mg.fillStyle = baseHex;
  mg.fillRect(0, 0, 256, 256);

  const bc = makeCanvas(256, 256);
  const bg = bc.getContext('2d');
  bg.fillStyle = '#808080';
  bg.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 4200; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const s = 1 + rand() * 2.4;
    const bright = rand() > 0.5;
    mg.fillStyle = bright ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.06)';
    mg.fillRect(x, y, s, s);
    const bv = bright ? 150 + Math.floor(rand() * 65) : 60 + Math.floor(rand() * 55);
    bg.fillStyle = `rgb(${bv},${bv},${bv})`;
    bg.fillRect(x, y, s, s);
  }

  const map = new THREE.CanvasTexture(mc);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(bc);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;

  const out = { map, bumpMap };
  texCache.set(key, out);
  return out;
}

/* Brushed machined metal texture for cylinder heads, valve covers, and aluminum housings. */
export function brushedMetalMaps(baseHex = '#c6ccd4', keyName = 'alum') {
  const key = 'brushed:' + keyName + ':' + baseHex;
  if (texCache.has(key)) return texCache.get(key);
  const rand = seededRand(keyName.length * 409 + 19);

  const mc = makeCanvas(256, 256);
  const mg = mc.getContext('2d');
  mg.fillStyle = baseHex;
  mg.fillRect(0, 0, 256, 256);

  const bc = makeCanvas(256, 256);
  const bg = bc.getContext('2d');
  bg.fillStyle = '#808080';
  bg.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y++) {
    const shade = (rand() - 0.5) * 0.14;
    mg.fillStyle = shade > 0 ? `rgba(255,255,255,${shade})` : `rgba(0,0,0,${-shade})`;
    mg.fillRect(0, y, 256, 1);
    const bv = 128 + Math.floor((rand() - 0.5) * 70);
    bg.fillStyle = `rgb(${bv},${bv},${bv})`;
    bg.fillRect(0, y, 256, 1);
  }

  const map = new THREE.CanvasTexture(mc);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(bc);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;

  const out = { map, bumpMap };
  texCache.set(key, out);
  return out;
}

/* Excavator side house badge & louvered engine vents decal. */
export function excavatorSideTexture() {
  const key = 'excavator-side-decal';
  if (texCache.has(key)) return texCache.get(key);
  const c = makeCanvas(512, 256);
  const g = c.getContext('2d');
  g.fillStyle = '#f2b518';
  g.fillRect(0, 0, 512, 256);

  // Subtle dark lower trim band
  g.fillStyle = '#252930';
  g.fillRect(0, 206, 512, 50);
  g.fillStyle = '#d93228';
  g.fillRect(0, 194, 512, 12);

  // Charcoal angled graphic stripe
  g.fillStyle = '#262c34';
  g.beginPath();
  g.moveTo(22, 42);
  g.lineTo(312, 42);
  g.lineTo(286, 102);
  g.lineTo(12, 102);
  g.closePath();
  g.fill();

  g.fillStyle = '#f8fafc';
  g.font = '900 40px "Trebuchet MS", Arial, sans-serif';
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  g.fillText('DIGGER 320', 34, 73);

  // Panel door seams
  g.strokeStyle = 'rgba(30,22,8,0.45)';
  g.lineWidth = 4;
  g.strokeRect(18, 120, 180, 62);
  g.strokeRect(210, 120, 110, 62);

  // Recessed engine cooling louvers on rear panel
  for (let i = 0; i < 8; i++) {
    const y = 44 + i * 18;
    g.fillStyle = '#1b1f24';
    g.fillRect(346, y, 134, 9);
    g.fillStyle = '#47515c';
    g.fillRect(346, y + 9, 134, 3);
  }

  // Door latch
  g.fillStyle = '#1b1f24';
  g.fillRect(172, 144, 14, 18);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  texCache.set(key, tex);
  return tex;
}

/* Heavy excavator counterweight texture with hazard stripes and reflectors. */
export function counterweightTexture() {
  const key = 'excavator-cw';
  if (texCache.has(key)) return texCache.get(key);
  const c = makeCanvas(512, 256);
  const g = c.getContext('2d');
  g.fillStyle = '#252a32';
  g.fillRect(0, 0, 512, 256);

  // Top yellow accent band
  g.fillStyle = '#f2b518';
  g.fillRect(0, 0, 512, 68);
  g.fillStyle = '#1b1f24';
  g.fillRect(0, 68, 512, 10);

  // Diagonal warning chevron band at bottom
  const by = 186;
  const bh = 46;
  g.save();
  g.beginPath();
  g.rect(18, by, 476, bh);
  g.clip();
  g.fillStyle = '#f5bc1a';
  g.fillRect(18, by, 476, bh);
  g.fillStyle = '#1d2126';
  for (let x = -40; x < 560; x += 52) {
    g.beginPath();
    g.moveTo(x, by);
    g.lineTo(x + 26, by);
    g.lineTo(x + 4, by + bh);
    g.lineTo(x - 22, by + bh);
    g.closePath();
    g.fill();
  }
  g.restore();

  // Subtle bold label on dark counterweight center
  g.fillStyle = '#f2b518';
  g.font = '900 54px "Trebuchet MS", Arial, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('BERNIE 320', 256, 130);

  // Red safety reflectors on left/right
  g.fillStyle = '#ef2323';
  g.fillRect(28, 104, 44, 48);
  g.fillRect(440, 104, 44, 48);
  g.strokeStyle = '#ff9a9a';
  g.lineWidth = 3;
  g.strokeRect(32, 108, 36, 40);
  g.strokeRect(444, 108, 36, 40);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  texCache.set(key, tex);
  return tex;
}

/* Pleated conical cotton-gauze air filter texture. */
export function pleatedFilterTexture() {
  const key = 'pleated-filter';
  if (texCache.has(key)) return texCache.get(key);
  const c = makeCanvas(512, 256);
  const g = c.getContext('2d');
  g.fillStyle = '#b93818';
  g.fillRect(0, 0, 512, 256);
  const pleats = 32;
  const w = 512 / pleats;
  for (let i = 0; i < pleats; i++) {
    const x = i * w;
    const grad = g.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0.0, '#691808');
    grad.addColorStop(0.45, '#f97316');
    grad.addColorStop(0.55, '#ffb374');
    grad.addColorStop(1.0, '#5a1406');
    g.fillStyle = grad;
    g.fillRect(x, 0, w + 0.5, 256);
  }
  // Fine outer wire mesh crosshatch
  g.strokeStyle = 'rgba(220,226,235,0.22)';
  g.lineWidth = 1.5;
  for (let i = -256; i < 768; i += 24) {
    g.beginPath();
    g.moveTo(i, 0);
    g.lineTo(i + 256, 256);
    g.stroke();
    g.beginPath();
    g.moveTo(i + 256, 0);
    g.lineTo(i, 256);
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  texCache.set(key, tex);
  return tex;
}

/* Ribbed serpentine belt rubber texture (scrolled via offset for live spinning motion). */
export function ribbedBeltTexture() {
  const key = 'ribbed-belt';
  if (texCache.has(key)) return texCache.get(key);
  const c = makeCanvas(256, 64);
  const g = c.getContext('2d');
  g.fillStyle = '#181b1f';
  g.fillRect(0, 0, 256, 64);
  for (let x = 0; x < 256; x += 16) {
    g.fillStyle = '#2d333b';
    g.fillRect(x, 0, 7, 64);
    g.fillStyle = '#121518';
    g.fillRect(x + 7, 0, 9, 64);
  }
  // Subtle white belt part-number ticks
  g.fillStyle = 'rgba(235,240,248,0.45)';
  g.fillRect(24, 24, 28, 8);
  g.fillRect(140, 24, 34, 8);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  texCache.set(key, tex);
  return tex;
}

/* Red crinkle-coat valve cover texture with crisp machined aluminum ribs. */
export function valveCoverTexture() {
  const key = 'valve-cover-red';
  if (texCache.has(key)) return texCache.get(key);
  const rand = seededRand(8801);
  const c = makeCanvas(512, 256);
  const g = c.getContext('2d');
  g.fillStyle = '#b91c1c';
  g.fillRect(0, 0, 512, 256);

  // Crinkle powder-coat grain
  for (let i = 0; i < 6000; i++) {
    const v = rand() > 0.5 ? 'rgba(255,140,120,0.08)' : 'rgba(40,0,0,0.14)';
    g.fillStyle = v;
    g.fillRect(rand() * 512, rand() * 256, 2, 2);
  }

  // Machined aluminum longitudinal highlight ribs
  g.fillStyle = '#e5e7eb';
  g.fillRect(28, 34, 456, 12);
  g.fillRect(28, 210, 456, 12);

  g.fillStyle = '#f8fafc';
  g.font = '900 42px "Trebuchet MS", Arial, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('TURBO 16V DOHC', 256, 128);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  texCache.set(key, tex);
  return tex;
}

/* Procedural textures, stylized materials, and sky/cloud helpers for JOYCE'S WORLD. */
import * as THREE from '../vendor/three.module.min.js';

const texCache = new Map();

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

export function woodTexture(base = '#e9c698', grain = '#d7ad79') {
  const key = 'wood:' + base + ':' + grain;
  if (texCache.has(key)) return texCache.get(key);
  const c = makeCanvas(256, 256);
  const g = c.getContext('2d');
  g.fillStyle = base;
  g.fillRect(0, 0, 256, 256);
  const rows = 8;
  const rh = 256 / rows;
  for (let r = 0; r < rows; r++) {
    g.fillStyle = r % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(120,70,20,0.06)';
    g.fillRect(0, r * rh, 256, rh);
    g.strokeStyle = grain;
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(0, r * rh);
    g.lineTo(256, r * rh);
    g.stroke();
    // plank seams
    const offset = (r % 2) * 128 + 64;
    g.beginPath();
    g.moveTo(offset, r * rh);
    g.lineTo(offset, (r + 1) * rh);
    g.stroke();
    // soft grain lines
    g.strokeStyle = 'rgba(120,72,30,0.12)';
    g.lineWidth = 1;
    for (let k = 0; k < 3; k++) {
      const y = r * rh + 6 + k * 8;
      g.beginPath();
      g.moveTo(0, y);
      g.bezierCurveTo(80, y + 2, 170, y - 2, 256, y);
      g.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2.5, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  texCache.set(key, tex);
  return tex;
}

export function wallpaperTexture(hex = '#ffe0f0') {
  const key = 'wall:' + hex;
  if (texCache.has(key)) return texCache.get(key);
  const c = makeCanvas(256, 256);
  const g = c.getContext('2d');
  g.fillStyle = hex;
  g.fillRect(0, 0, 256, 256);
  // Subtle cozy vertical stripes + tiny soft stars/dots
  g.fillStyle = 'rgba(255,255,255,0.16)';
  for (let x = 0; x < 256; x += 32) {
    g.fillRect(x, 0, 14, 256);
  }
  g.fillStyle = 'rgba(255,255,255,0.28)';
  for (let y = 16; y < 256; y += 48) {
    for (let x = 22; x < 256; x += 48) {
      g.beginPath();
      g.arc(x + ((y / 48) % 2) * 16, y, 3.2, 0, Math.PI * 2);
      g.fill();
    }
  }
  // Subtle wainscoting line near bottom
  g.fillStyle = 'rgba(255,255,255,0.24)';
  g.fillRect(0, 196, 256, 60);
  g.fillStyle = 'rgba(0,0,0,0.06)';
  g.fillRect(0, 194, 256, 3);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  texCache.set(key, tex);
  return tex;
}

export function rugTexture(main = '#ff7ab8', accent = '#ffe14a') {
  const key = 'rug:' + main + ':' + accent;
  if (texCache.has(key)) return texCache.get(key);
  const c = makeCanvas(256, 256);
  const g = c.getContext('2d');
  g.fillStyle = main;
  g.fillRect(0, 0, 256, 256);
  g.strokeStyle = 'rgba(255,255,255,0.45)';
  g.lineWidth = 10;
  g.beginPath();
  g.arc(128, 128, 102, 0, Math.PI * 2);
  g.stroke();
  g.strokeStyle = accent;
  g.lineWidth = 12;
  g.beginPath();
  g.arc(128, 128, 72, 0, Math.PI * 2);
  g.stroke();
  // Star center
  g.fillStyle = '#fffdf8';
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? 40 : 18;
    const px = 128 + Math.cos(a) * r;
    const py = 128 + Math.sin(a) * r;
    if (i === 0) g.moveTo(px, py);
    else g.lineTo(px, py);
  }
  g.closePath();
  g.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  texCache.set(key, tex);
  return tex;
}

export function paintingTexture(variant = 0) {
  const key = 'art:' + variant;
  if (texCache.has(key)) return texCache.get(key);
  const c = makeCanvas(192, 144);
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 144);
  grad.addColorStop(0, '#9be3ff');
  grad.addColorStop(0.65, '#ffd7f2');
  grad.addColorStop(1, '#fff3b8');
  g.fillStyle = grad;
  g.fillRect(0, 0, 192, 144);
  // Rainbow
  const colors = ['#ff5d8f', '#ffb703', '#ffe14a', '#4cd97b', '#49d6ff', '#9b5de5'];
  for (let i = 0; i < colors.length; i++) {
    g.strokeStyle = colors[i];
    g.lineWidth = 6;
    g.beginPath();
    g.arc(96, 118, 72 - i * 6, Math.PI, 0);
    g.stroke();
  }
  // Hills
  g.fillStyle = '#6fe298';
  g.beginPath();
  g.arc(46, 152, 66, 0, Math.PI * 2);
  g.arc(146, 156, 72, 0, Math.PI * 2);
  g.fill();
  // Sun
  g.fillStyle = '#ffe14a';
  g.beginPath();
  g.arc(154, 34, 16, 0, Math.PI * 2);
  g.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  texCache.set(key, tex);
  return tex;
}

export function biomeGroundTexture(biome) {
  const key = 'ground:' + biome;
  if (texCache.has(key)) return texCache.get(key);
  const c = makeCanvas(256, 256);
  const g = c.getContext('2d');
  const palettes = {
    candy: { bg: '#ff96c8', spots: ['#fff1a8', '#b8f4ff', '#ffd6f2', '#ff5d8f'] },
    ocean: { bg: '#f6df9e', spots: ['#fff3c8', '#e6c678', '#b8f4ff'] },
    crystal: { bg: '#8a6cff', spots: ['#c8fff4', '#d8b4ff', '#ff99e6'] },
    forest: { bg: '#57c268', spots: ['#7de086', '#3ca050', '#ffe784'] },
    desert: { bg: '#f4c057', spots: ['#ffd87a', '#de9b36', '#fff2be'] },
    cloud: { bg: '#f7fbff', spots: ['#ffffff', '#dceeff', '#ffe8f7'] },
    galaxy: { bg: '#3e2589', spots: ['#ff8ad4', '#6ee7ff', '#ffe14a', '#6442c4'] }
  };
  const pal = palettes[biome] || palettes.forest;
  g.fillStyle = pal.bg;
  g.fillRect(0, 0, 256, 256);
  // Soft painterly patches
  let seed = 42;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 65; i++) {
    g.fillStyle = pal.spots[Math.floor(rnd() * pal.spots.length)];
    g.globalAlpha = biome === 'candy' ? 0.55 : 0.28;
    const x = rnd() * 256;
    const y = rnd() * 256;
    const r = 4 + rnd() * (biome === 'candy' ? 9 : 18);
    g.beginPath();
    if (biome === 'candy' && i % 2 === 0) {
      g.save();
      g.translate(x, y);
      g.rotate(rnd() * Math.PI);
      g.fillRect(-r, -2.5, r * 2, 5);
      g.restore();
    } else {
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    }
  }
  g.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  texCache.set(key, tex);
  return tex;
}

export function skyDomeTexture(topHex, midHex, botHex, stars = false) {
  const key = `sky:${topHex}:${midHex}:${botHex}:${stars ? 1 : 0}`;
  if (texCache.has(key)) return texCache.get(key);
  const c = makeCanvas(512, 256);
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, topHex);
  grad.addColorStop(0.55, midHex);
  grad.addColorStop(1, botHex);
  g.fillStyle = grad;
  g.fillRect(0, 0, 512, 256);
  if (stars) {
    let s = 1337;
    const rnd = () => {
      s = (s * 48271) % 2147483647;
      return (s - 1) / 2147483646;
    };
    for (let i = 0; i < 240; i++) {
      const x = rnd() * 512;
      const y = rnd() * 190;
      const r = 0.7 + rnd() * 1.9;
      g.fillStyle = i % 7 === 0 ? '#ffe794' : i % 11 === 0 ? '#ffb0eb' : '#ffffff';
      g.globalAlpha = 0.45 + rnd() * 0.55;
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  texCache.set(key, tex);
  return tex;
}

export function stdMat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(color),
    roughness: opts.roughness !== undefined ? opts.roughness : 0.58,
    metalness: opts.metalness !== undefined ? opts.metalness : 0.05,
    emissive: opts.emissive ? new THREE.Color(opts.emissive) : new THREE.Color(0x000000),
    emissiveIntensity: opts.emissiveIntensity || 0,
    transparent: !!opts.transparent,
    opacity: opts.opacity !== undefined ? opts.opacity : 1,
    side: opts.side !== undefined ? opts.side : THREE.FrontSide,
    map: opts.map || null
  });
}

export function buildSkyDome(palette, withStars = false) {
  const geo = new THREE.SphereGeometry(85, 32, 20);
  const tex = skyDomeTexture(palette.top, palette.mid, palette.bot, withStars);
  const mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, depthWrite: false, fog: false });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = -10;
  return mesh;
}

export function buildClouds(count = 7, color = '#ffffff', radius = 26, height = 11) {
  const group = new THREE.Group();
  const mat = stdMat(color, { roughness: 0.9, metalness: 0, transparent: true, opacity: 0.92 });
  const puffs = [
    [0, 0, 0, 1.35],
    [-1.1, -0.15, 0.2, 0.95],
    [1.15, -0.1, -0.1, 1.05],
    [0.35, 0.45, 0.15, 0.85],
    [-0.45, 0.35, -0.25, 0.8]
  ];
  for (let i = 0; i < count; i++) {
    const cloud = new THREE.Group();
    const angle = (i / count) * Math.PI * 2 + (i % 2) * 0.35;
    const dist = radius + (i % 3) * 5;
    cloud.position.set(Math.cos(angle) * dist, height + (i % 3) * 2.2, Math.sin(angle) * dist);
    const scale = 0.85 + (i % 4) * 0.25;
    cloud.scale.set(scale * 1.15, scale * 0.72, scale);
    for (const [x, y, z, r] of puffs) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), mat);
      m.position.set(x, y, z);
      cloud.add(m);
    }
    cloud.userData.orbitAngle = angle;
    cloud.userData.orbitDist = dist;
    cloud.userData.orbitSpeed = 0.015 + (i % 3) * 0.008;
    cloud.userData.baseY = cloud.position.y;
    group.add(cloud);
  }
  return group;
}

export function buildStarfield(count = 160, spread = 58) {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const palette = [
    new THREE.Color('#ffffff'),
    new THREE.Color('#ffe894'),
    new THREE.Color('#b8f4ff'),
    new THREE.Color('#ffb3e6')
  ];
  let s = 9001;
  const rnd = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  for (let i = 0; i < count; i++) {
    const theta = rnd() * Math.PI * 2;
    const phi = Math.acos(2 * rnd() - 1);
    const r = spread * (0.55 + rnd() * 0.45);
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = Math.abs(r * Math.cos(phi)) * 0.75 + 2;
    positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    const col = palette[i % palette.length];
    colors[i * 3] = col.r;
    colors[i * 3 + 1] = col.g;
    colors[i * 3 + 2] = col.b;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const mat = new THREE.PointsMaterial({
    size: 0.65,
    vertexColors: true,
    transparent: true,
    opacity: 0.9,
    fog: false
  });
  return new THREE.Points(geo, mat);
}

export const BIOME_SKIES = {
  candy: { top: '#ff96d2', mid: '#ffd8f0', bot: '#fff4cb', fog: '#ffdff3', sun: '#fff3d6', hemiSky: '#ffe3f6', hemiGround: '#ff98c4' },
  ocean: { top: '#3aa8ff', mid: '#9be0ff', bot: '#dffaff', fog: '#b8ebff', sun: '#fff6d8', hemiSky: '#c4f0ff', hemiGround: '#40a0e0' },
  crystal: { top: '#5a39c8', mid: '#b99cff', bot: '#e8d8ff', fog: '#d3c2ff', sun: '#f2e8ff', hemiSky: '#e4d8ff', hemiGround: '#7d56e0' },
  forest: { top: '#55b8ff', mid: '#b2e8ff', bot: '#e9ffe8', fog: '#ccf2e6', sun: '#fff4cf', hemiSky: '#d4f5ff', hemiGround: '#66b56d' },
  desert: { top: '#ff9b5e', mid: '#ffd89e', bot: '#fff3cc', fog: '#ffe4b8', sun: '#fff0c2', hemiSky: '#ffe9c4', hemiGround: '#e2a346' },
  cloud: { top: '#78beff', mid: '#cde9ff', bot: '#ffffff', fog: '#e6f4ff', sun: '#ffffff', hemiSky: '#e8f5ff', hemiGround: '#b8d7f5' },
  galaxy: { top: '#0c0826', mid: '#211559', bot: '#4a268c', fog: '#1d134c', sun: '#d8c8ff', hemiSky: '#9a80ff', hemiGround: '#2f1a68' },
  studio: { top: '#7aa7ff', mid: '#c9dfff', bot: '#fff1fa', fog: '#dfeaff', sun: '#fff6e4', hemiSky: '#e6f0ff', hemiGround: '#cfa8ff' },
  house: { top: '#76c4ff', mid: '#c8ecff', bot: '#fff5df', fog: '#d8f1ff', sun: '#fff5d8', hemiSky: '#e2f4ff', hemiGround: '#98d688' }
};

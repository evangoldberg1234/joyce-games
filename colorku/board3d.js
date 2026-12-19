/* Three.js 3D Wooden ColorKu Board & Glossy Ceramic/Glass Marbles.
   Uses vendored Three.js r162 from ../avatar-universe/vendor/three.module.min.js
   so it works reliably on GitHub Pages with zero external CDN dependencies. */

import * as THREE from "../avatar-universe/vendor/three.module.min.js";

export const MARBLE_PALETTE = [
  { id: 1, name: "Red",    base: "#d4112b", hi: "#ff6b7f", deep: "#6e0312", pattern: "solid" },
  { id: 2, name: "Orange", base: "#f06200", hi: "#ffb86b", deep: "#8f3000", pattern: "band" },
  { id: 3, name: "Yellow", base: "#eab000", hi: "#ffe869", deep: "#8f6400", pattern: "dots3" },
  { id: 4, name: "Green",  base: "#179c35", hi: "#74e888", deep: "#085217", pattern: "ring" },
  { id: 5, name: "Blue",   base: "#0e7be0", hi: "#78c8ff", deep: "#063b82", pattern: "wave" },
  { id: 6, name: "Navy",   base: "#1f3085", hi: "#7a90e8", deep: "#0a1242", pattern: "stripes" },
  { id: 7, name: "Purple", base: "#8423cc", hi: "#cf8cff", deep: "#3f0a69", pattern: "star" },
  { id: 8, name: "Pink",   base: "#e3398c", hi: "#ff9ed0", deep: "#821048", pattern: "dots2" },
  { id: 9, name: "Aqua",   base: "#089e92", hi: "#72f0e4", deep: "#044f52", pattern: "plus" }
];

function makeCanvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

/* Warm procedural studio environment map so glass/ceramic marbles gleam realistically */
function createStudioEnvMap(renderer) {
  const c = makeCanvas(512, 256);
  const g = c.getContext("2d");

  // Warm rich studio dome so marbles stay jewel-saturated with crisp specular highlights
  const bg = g.createLinearGradient(0, 0, 0, 256);
  bg.addColorStop(0.0, "#7a8599");
  bg.addColorStop(0.32, "#4a4d5c");
  bg.addColorStop(0.55, "#594330");
  bg.addColorStop(0.82, "#3a2514");
  bg.addColorStop(1.0, "#1c1008");
  g.fillStyle = bg;
  g.fillRect(0, 0, 512, 256);

  // Crisp studio skylight window panels (razor-sharp glossy specular highlights on marbles)
  g.fillStyle = "rgba(255, 255, 255, 1.0)";
  g.beginPath();
  g.roundRect(86, 18, 84, 38, 12);
  g.fill();

  g.fillStyle = "rgba(255, 248, 224, 0.92)";
  g.beginPath();
  g.roundRect(318, 24, 96, 32, 12);
  g.fill();

  // Warm rim highlight strip
  g.fillStyle = "rgba(255, 226, 180, 0.55)";
  g.beginPath();
  g.ellipse(256, 94, 70, 12, 0, 0, Math.PI * 2);
  g.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;

  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envRT = pmrem.fromEquirectangular(tex);
  tex.dispose();
  pmrem.dispose();
  return envRT;
}

/* Rich procedural wood-grain CanvasTexture */
function createWoodTexture(baseHex, grainHex, highlightHex, seed = 1) {
  const c = makeCanvas(512, 512);
  const g = c.getContext("2d");

  g.fillStyle = baseHex;
  g.fillRect(0, 0, 512, 512);

  // Subtle broad tonal wood variation
  const grad = g.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, "rgba(255, 248, 232, 0.14)");
  grad.addColorStop(0.5, "rgba(110, 58, 18, 0.05)");
  grad.addColorStop(1, "rgba(255, 245, 224, 0.10)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 512, 512);

  // Fine wavy cathedral wood fibers
  for (let i = 0; i < 160; i++) {
    const y = (i / 160) * 512;
    const amp = 2.5 + ((i * 19 + seed * 7) % 7);
    const freq = 0.008 + ((i * 13 + seed * 3) % 5) * 0.0018;
    const phase = (i * 0.73 + seed * 2.1);

    g.strokeStyle = i % 3 === 0 ? highlightHex : grainHex;
    g.globalAlpha = i % 4 === 0 ? 0.2 : 0.11;
    g.lineWidth = i % 5 === 0 ? 2.2 : 1.1;
    g.beginPath();
    for (let x = 0; x <= 512; x += 16) {
      const yy = y + Math.sin(x * freq + phase) * amp + Math.cos(x * freq * 0.45 - phase) * (amp * 0.45);
      if (x === 0) g.moveTo(x, yy);
      else g.lineTo(x, yy);
    }
    g.stroke();
  }

  // Subtle satin pores
  g.globalAlpha = 0.07;
  g.fillStyle = grainHex;
  for (let k = 0; k < 280; k++) {
    const px = ((k * 137 + seed * 53) % 512);
    const py = ((k * 293 + seed * 97) % 512);
    g.fillRect(px, py, 6 + (k % 12), 1.2);
  }
  g.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/* Concave shaded dimple texture so each wooden cup looks genuinely carved in */
function createDimpleTexture(isShade, isGiven) {
  const c = makeCanvas(128, 128);
  const g = c.getContext("2d");

  // Outer carved chamfer shadow
  const rg = g.createRadialGradient(64, 68, 6, 64, 64, 62);
  if (isGiven) {
    rg.addColorStop(0.0, "#704724");
    rg.addColorStop(0.45, "#87562d");
    rg.addColorStop(0.76, "#5d391b");
    rg.addColorStop(0.90, "#dfb567");
    rg.addColorStop(1.0, "rgba(180, 130, 56, 0)");
  } else if (isShade) {
    rg.addColorStop(0.0, "#7b4e29");
    rg.addColorStop(0.50, "#976338");
    rg.addColorStop(0.82, "#633c1e");
    rg.addColorStop(0.94, "rgba(255, 224, 178, 0.35)");
    rg.addColorStop(1.0, "rgba(120, 72, 34, 0)");
  } else {
    rg.addColorStop(0.0, "#8f5e35");
    rg.addColorStop(0.50, "#b07a49");
    rg.addColorStop(0.82, "#734824");
    rg.addColorStop(0.94, "rgba(255, 236, 198, 0.42)");
    rg.addColorStop(1.0, "rgba(140, 88, 44, 0)");
  }
  g.fillStyle = rg;
  g.beginPath();
  g.arc(64, 64, 62, 0, Math.PI * 2);
  g.fill();

  // Inner top-left directional shadow inside carved cup
  const inner = g.createRadialGradient(54, 52, 8, 64, 64, 50);
  inner.addColorStop(0, "rgba(28, 12, 2, 0.34)");
  inner.addColorStop(0.7, "rgba(28, 12, 2, 0.08)");
  inner.addColorStop(1, "rgba(255, 235, 200, 0.14)");
  g.fillStyle = inner;
  g.beginPath();
  g.arc(64, 64, 50, 0, Math.PI * 2);
  g.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* Soft circular contact shadow beneath each marble */
function createContactShadowTexture() {
  const c = makeCanvas(128, 128);
  const g = c.getContext("2d");
  const rg = g.createRadialGradient(64, 64, 8, 64, 64, 58);
  rg.addColorStop(0, "rgba(24, 10, 2, 0.56)");
  rg.addColorStop(0.55, "rgba(32, 14, 3, 0.28)");
  rg.addColorStop(1, "rgba(32, 14, 3, 0)");
  g.fillStyle = rg;
  g.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  return tex;
}

/* Procedural glossy ceramic/glass texture per marble with colorblind-friendly patterns
   and optional crisp top-facing numeral */
function createMarbleTexture(ball, showNumber) {
  const c = makeCanvas(512, 256);
  const g = c.getContext("2d");

  // Rich glass-ceramic vertical sheen gradient
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, ball.hi);
  grad.addColorStop(0.28, ball.base);
  grad.addColorStop(0.76, ball.base);
  grad.addColorStop(1.0, ball.deep);
  g.fillStyle = grad;
  g.fillRect(0, 0, 512, 256);

  // Subtle internal swirled glass luminescence
  g.save();
  g.globalAlpha = 0.18;
  g.fillStyle = "#ffffff";
  for (let i = 0; i < 4; i++) {
    g.beginPath();
    g.ellipse(80 + i * 120, 128 + (i % 2 ? 18 : -18), 72, 24, 0.3, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();

  // Distinct colorblind-friendly glaze patterns around the equator & upper dome
  g.save();
  g.fillStyle = "rgba(255, 255, 255, 0.86)";
  g.strokeStyle = "rgba(255, 255, 255, 0.88)";

  if (ball.pattern === "band") {
    g.fillRect(0, 114, 512, 26);
    g.fillStyle = "rgba(255, 255, 255, 0.35)";
    g.fillRect(0, 108, 512, 4);
    g.fillRect(0, 142, 512, 4);
  } else if (ball.pattern === "dots3") {
    for (let i = 0; i < 6; i++) {
      g.beginPath();
      g.arc(42 + i * 85, 118 + (i % 2) * 26, 14, 0, Math.PI * 2);
      g.fill();
    }
  } else if (ball.pattern === "ring") {
    g.lineWidth = 10;
    for (let i = 0; i < 4; i++) {
      g.beginPath();
      g.arc(64 + i * 128, 124, 26, 0, Math.PI * 2);
      g.stroke();
    }
  } else if (ball.pattern === "wave") {
    g.lineWidth = 16;
    g.beginPath();
    for (let x = 0; x <= 512; x += 8) {
      const y = 128 + Math.sin((x / 512) * Math.PI * 6) * 26;
      if (x === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();
  } else if (ball.pattern === "stripes") {
    g.lineWidth = 18;
    for (let x = -256; x < 768; x += 64) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x + 256, 256);
      g.stroke();
    }
  } else if (ball.pattern === "star") {
    for (let i = 0; i < 4; i++) {
      const cx = 64 + i * 128;
      const cy = 122;
      g.beginPath();
      for (let p = 0; p < 10; p++) {
        const rad = p % 2 === 0 ? 24 : 10;
        const a = (p / 10) * Math.PI * 2 - Math.PI / 2;
        const px = cx + Math.cos(a) * rad;
        const py = cy + Math.sin(a) * rad;
        if (p === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      g.closePath();
      g.fill();
    }
  } else if (ball.pattern === "dots2") {
    for (let i = 0; i < 4; i++) {
      const cx = 64 + i * 128;
      g.beginPath();
      g.arc(cx - 20, 126, 13, 0, Math.PI * 2);
      g.arc(cx + 20, 126, 13, 0, Math.PI * 2);
      g.fill();
    }
  } else if (ball.pattern === "plus") {
    for (let i = 0; i < 4; i++) {
      const cx = 64 + i * 128;
      g.fillRect(cx - 7, 98, 14, 52);
      g.fillRect(cx - 26, 117, 52, 14);
    }
  }
  g.restore();

  // Optional crisp numeral badge facing the player when Numbers mode is active
  if (showNumber) {
    // Placed along the camera-facing front-upper hemisphere (around u=0.25, v=0.36)
    const cx = 128;
    const cy = 92;
    g.save();
    g.fillStyle = "rgba(255, 255, 255, 0.92)";
    g.beginPath();
    g.arc(cx, cy, 34, 0, Math.PI * 2);
    g.fill();
    g.lineWidth = 4;
    g.strokeStyle = ball.deep;
    g.stroke();
    g.fillStyle = "#1a1a2e";
    g.font = "900 44px 'Trebuchet MS', 'Chalkboard SE', sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(String(ball.id), cx, cy + 2);
    g.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/* Crisp floating top-facing numeral decal disc for super-legible Numbers toggle */
function createNumberCapTexture(ball) {
  const c = makeCanvas(128, 128);
  const g = c.getContext("2d");

  g.fillStyle = "rgba(255, 255, 255, 0.93)";
  g.beginPath();
  g.arc(64, 64, 48, 0, Math.PI * 2);
  g.fill();

  g.lineWidth = 7;
  g.strokeStyle = ball.deep;
  g.stroke();

  g.fillStyle = "#142038";
  g.font = "900 66px 'Trebuchet MS', 'Chalkboard SE', sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(String(ball.id), 64, 68);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class ColorKuBoard3D {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.onCellTap = callbacks.onCellTap || (() => {});
    this.reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    this.size = 9;
    this.boxRows = 3;
    this.boxCols = 3;
    this.givens = [];
    this.cells = [];
    this.notes = [];
    this.bad = {};
    this.selected = null;
    this.hovered = null;
    this.hintIndex = null;
    this.hintTimer = 0;
    this.showNumbers = false;
    this.topDown = false;
    this.celebrating = false;
    this.celebrateTime = 0;

    // Renderer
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
    this.renderer.toneMappingExposure = 1.02;

    // Scene & Studio Environment
    this.scene = new THREE.Scene();
    this.envRT = createStudioEnvMap(this.renderer);
    this.scene.environment = this.envRT.texture;

    // Camera
    this.camera = new THREE.PerspectiveCamera(34, 1, 0.5, 100);
    this.cameraCurrentPos = new THREE.Vector3(0, 15.5, 6.2);
    this.cameraGoalPos = new THREE.Vector3(0, 15.5, 6.2);
    this.cameraLookAt = new THREE.Vector3(0, 0, 0.12);
    this.camera.position.copy(this.cameraCurrentPos);
    this.camera.lookAt(this.cameraLookAt);

    // Warm sunlit craft-table lighting rig
    const hemi = new THREE.HemisphereLight("#fff8ea", "#9e6e42", 0.78);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight("#fff5de", 1.38);
    sun.position.set(7, 16, 8);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 36;
    const sc = 8.5;
    sun.shadow.camera.left = -sc;
    sun.shadow.camera.right = sc;
    sun.shadow.camera.top = sc;
    sun.shadow.camera.bottom = -sc;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.02;
    this.scene.add(sun);

    const fill = new THREE.DirectionalLight("#d6eaff", 0.45);
    fill.position.set(-8, 9, -6);
    this.scene.add(fill);

    // Shared procedural textures & materials
    this.woodLightTex = createWoodTexture("#e3ba86", "#9c6634", "#f7ddb5", 1);
    this.woodShadeTex = createWoodTexture("#c98f53", "#7d491f", "#e3b67c", 2);
    this.woodWalnutTex = createWoodTexture("#693d1d", "#331908", "#945e32", 3);
    this.dimpleLightTex = createDimpleTexture(false, false);
    this.dimpleShadeTex = createDimpleTexture(true, false);
    this.dimpleGivenTex = createDimpleTexture(false, true);
    this.contactShadowTex = createContactShadowTexture();

    this.marbleGeo = new THREE.SphereGeometry(1, 32, 24);
    this.noteBeadGeo = new THREE.SphereGeometry(1, 14, 12);
    this.capGeo = new THREE.CircleGeometry(0.46, 24);
    this.sparkleGeo = new THREE.OctahedronGeometry(0.11, 0);

    this.marbleMaterials = new Map();
    this.noteMaterials = new Map();
    this.numberCapMaterials = new Map();
    this._initMarbleMaterials();

    // Board root & dynamic containers
    this.boardRoot = new THREE.Group();
    this.scene.add(this.boardRoot);

    this.marblesGroup = new THREE.Group();
    this.notesGroup = new THREE.Group();
    this.fxGroup = new THREE.Group();
    this.boardRoot.add(this.marblesGroup, this.notesGroup, this.fxGroup);

    // Cell data arrays
    this.cellCenters = [];
    this.cellHighlights = [];
    this.marbleSlots = [];
    this.noteGroups = [];
    this.particles = [];
    this.boardOuterRadius = 5.4;
    this.cellPitch = 1;
    this.surfaceY = 0.28;

    // Selection & hover 3D rings
    this.selectRing = null;
    this.hoverRing = null;
    this.hintRing = null;

    // Raycasting
    this.raycaster = new THREE.Raycaster();
    this.pointerNdc = new THREE.Vector2();
    this.hitPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -this.surfaceY);
    this.pointerDownXY = null;

    this.clock = new THREE.Clock();
    this.elapsed = 0;
    this._destroyed = false;

    this._bindEvents();
    this.resize();
    this._raf = requestAnimationFrame(() => this._loop());
  }

  _initMarbleMaterials() {
    for (const ball of MARBLE_PALETTE) {
      const tex = createMarbleTexture(ball, false);
      const mat = new THREE.MeshPhysicalMaterial({
        map: tex,
        color: 0xffffff,
        roughness: 0.12,
        metalness: 0.04,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        reflectivity: 0.95,
        envMapIntensity: 0.88
      });
      this.marbleMaterials.set(ball.id, mat);

      const noteMat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(ball.base),
        roughness: 0.18,
        metalness: 0.04,
        clearcoat: 0.9,
        clearcoatRoughness: 0.08,
        envMapIntensity: 1.15
      });
      this.noteMaterials.set(ball.id, noteMat);

      const capTex = createNumberCapTexture(ball);
      const capMat = new THREE.MeshBasicMaterial({
        map: capTex,
        transparent: true,
        depthWrite: false
      });
      this.numberCapMaterials.set(ball.id, capMat);
    }
  }

  _bindEvents() {
    this._onPointerDown = (e) => {
      if (e.button && e.button !== 0) return;
      this.pointerDownXY = { x: e.clientX, y: e.clientY };
    };

    this._onPointerUp = (e) => {
      if (!this.pointerDownXY) return;
      const dx = e.clientX - this.pointerDownXY.x;
      const dy = e.clientY - this.pointerDownXY.y;
      this.pointerDownXY = null;
      if (Math.hypot(dx, dy) > 22) return;
      const idx = this._pickCellAt(e.clientX, e.clientY);
      if (idx !== null) {
        this.onCellTap(idx);
      }
    };

    this._onPointerMove = (e) => {
      if (e.pointerType === "touch") return;
      const idx = this._pickCellAt(e.clientX, e.clientY);
      this.hovered = idx;
      this.canvas.style.cursor = idx !== null ? "pointer" : "default";
    };

    this._onPointerLeave = () => {
      this.hovered = null;
      this.canvas.style.cursor = "default";
    };

    this.canvas.addEventListener("pointerdown", this._onPointerDown);
    this.canvas.addEventListener("pointerup", this._onPointerUp);
    this.canvas.addEventListener("pointermove", this._onPointerMove);
    this.canvas.addEventListener("pointerleave", this._onPointerLeave);

    if (typeof ResizeObserver !== "undefined" && this.canvas.parentElement) {
      this._ro = new ResizeObserver(() => this.resize());
      this._ro.observe(this.canvas.parentElement);
    }
    this._onWinResize = () => this.resize();
    window.addEventListener("resize", this._onWinResize);
  }

  _pickCellAt(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    this.pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);

    const hit = new THREE.Vector3();
    if (!this.raycaster.ray.intersectPlane(this.hitPlane, hit)) return null;

    const half = (this.size * this.cellPitch) * 0.5;
    // Slight forgiving margin around outer cells
    const margin = this.cellPitch * 0.14;
    if (hit.x < -half - margin || hit.x > half + margin || hit.z < -half - margin || hit.z > half + margin) {
      return null;
    }

    const col = Math.max(0, Math.min(this.size - 1, Math.floor((hit.x + half) / this.cellPitch)));
    const row = Math.max(0, Math.min(this.size - 1, Math.floor((hit.z + half) / this.cellPitch)));
    return row * this.size + col;
  }

  setTopDown(enabled) {
    this.topDown = !!enabled;
    this._updateCameraGoal(false);
  }

  setShowNumbers(enabled) {
    this.showNumbers = !!enabled;
    for (const slot of this.marbleSlots) {
      if (slot && slot.capMesh) {
        slot.capMesh.visible = this.showNumbers;
      }
    }
  }

  resize() {
    const parent = this.canvas.parentElement;
    const w = Math.max(120, Math.floor((parent ? parent.clientWidth : window.innerWidth)));
    const h = Math.max(120, Math.floor((parent ? parent.clientHeight : window.innerHeight)));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this._updateCameraGoal(true);
  }

  _updateCameraGoal(immediate = false) {
    const aspect = Math.max(0.45, this.camera.aspect || 1);
    const vFovRad = THREE.MathUtils.degToRad(this.camera.fov);
    const hFovRad = 2 * Math.atan(Math.tan(vFovRad / 2) * aspect);

    // Ensure the full wooden frame fits comfortably inside both width & height
    const tiltRad = this.topDown ? THREE.MathUtils.degToRad(5) : THREE.MathUtils.degToRad(21);
    const boardRadius = this.boardOuterRadius * 1.07;

    // Effective projected extent vertically is slightly foreshortened, horizontally full
    const distV = (boardRadius * (this.topDown ? 1.02 : 1.05)) / Math.tan(vFovRad / 2);
    const distH = (boardRadius * 1.05) / Math.tan(hFovRad / 2);
    const dist = Math.max(distV, distH);

    const y = Math.cos(tiltRad) * dist;
    const z = Math.sin(tiltRad) * dist;
    this.cameraGoalPos.set(0, y, z);
    this.cameraLookAt.set(0, 0, this.topDown ? 0 : 0.14);

    if (immediate) {
      this.cameraCurrentPos.copy(this.cameraGoalPos);
      this.camera.position.copy(this.cameraCurrentPos);
      this.camera.lookAt(this.cameraLookAt);
    }
  }

  buildBoard(size, boxRows, boxCols, givens) {
    this.size = size;
    this.boxRows = boxRows;
    this.boxCols = boxCols;
    this.givens = givens.slice();
    this.celebrating = false;
    this.celebrateTime = 0;
    this.hintIndex = null;

    // Clear previous static board meshes (keep dynamic groups)
    for (let i = this.boardRoot.children.length - 1; i >= 0; i--) {
      const child = this.boardRoot.children[i];
      if (child === this.marblesGroup || child === this.notesGroup || child === this.fxGroup) continue;
      this.boardRoot.remove(child);
    }
    this._clearGroup(this.marblesGroup);
    this._clearGroup(this.notesGroup);

    const playSpan = 9.0;
    this.cellPitch = playSpan / size;
    const frameBorder = 0.56;
    const totalW = playSpan + frameBorder * 2;
    this.boardOuterRadius = totalW * 0.5;
    const boardH = 0.56;
    this.surfaceY = boardH * 0.5;
    this.hitPlane.constant = -this.surfaceY;

    // Subtle soft ground shadow receiver under the wooden board
    const shadowCatcher = new THREE.Mesh(
      new THREE.PlaneGeometry(totalW * 1.8, totalW * 1.8),
      new THREE.ShadowMaterial({ opacity: 0.24 })
    );
    shadowCatcher.rotation.x = -Math.PI / 2;
    shadowCatcher.position.y = -boardH * 0.5 - 0.02;
    shadowCatcher.receiveShadow = true;
    this.boardRoot.add(shadowCatcher);

    // Heirloom walnut outer beveled frame
    const walnutMat = new THREE.MeshStandardMaterial({
      map: this.woodWalnutTex,
      roughness: 0.42,
      metalness: 0.05
    });
    const baseBox = new THREE.Mesh(
      new THREE.BoxGeometry(totalW, boardH, totalW),
      walnutMat
    );
    baseBox.receiveShadow = true;
    baseBox.castShadow = true;
    this.boardRoot.add(baseBox);

    // Raised beveled wooden molding strips along all 4 outer edges
    const railH = 0.14;
    const railW = frameBorder * 0.86;
    const railMat = new THREE.MeshStandardMaterial({
      map: this.woodWalnutTex,
      color: "#c89668",
      roughness: 0.36,
      metalness: 0.06
    });
    const railTop = new THREE.Mesh(new THREE.BoxGeometry(totalW, railH, railW), railMat);
    railTop.position.set(0, this.surfaceY + railH * 0.4, -totalW * 0.5 + railW * 0.5);
    railTop.castShadow = true;
    railTop.receiveShadow = true;

    const railBottom = railTop.clone();
    railBottom.position.z = totalW * 0.5 - railW * 0.5;

    const railLeft = new THREE.Mesh(new THREE.BoxGeometry(railW, railH, totalW - railW * 2), railMat);
    railLeft.position.set(-totalW * 0.5 + railW * 0.5, this.surfaceY + railH * 0.4, 0);
    railLeft.castShadow = true;
    railLeft.receiveShadow = true;

    const railRight = railLeft.clone();
    railRight.position.x = totalW * 0.5 - railW * 0.5;

    this.boardRoot.add(railTop, railBottom, railLeft, railRight);

    // Subtle brass corner inlay pins on the heirloom frame
    const brassMat = new THREE.MeshStandardMaterial({
      color: "#e6bf63",
      roughness: 0.28,
      metalness: 0.78
    });
    const pinGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.04, 16);
    const pinOff = totalW * 0.5 - railW * 0.5;
    [[-pinOff, -pinOff], [pinOff, -pinOff], [-pinOff, pinOff], [pinOff, pinOff]].forEach(([px, pz]) => {
      const pin = new THREE.Mesh(pinGeo, brassMat);
      pin.position.set(px, this.surfaceY + railH * 0.85, pz);
      this.boardRoot.add(pin);
    });

    // Playing field wood tiles (box-alternating honey-maple & warm caramel-cherry)
    const lightWoodMat = new THREE.MeshStandardMaterial({
      map: this.woodLightTex,
      roughness: 0.48,
      metalness: 0.03
    });
    const shadeWoodMat = new THREE.MeshStandardMaterial({
      map: this.woodShadeTex,
      roughness: 0.50,
      metalness: 0.03
    });

    const boxCountR = size / boxRows;
    const boxCountC = size / boxCols;
    const boxW = boxCols * this.cellPitch;
    const boxH = boxRows * this.cellPitch;

    for (let br = 0; br < boxCountR; br++) {
      for (let bc = 0; bc < boxCountC; bc++) {
        const isShade = (br + bc) % 2 === 1;
        const tile = new THREE.Mesh(
          new THREE.BoxGeometry(boxW - 0.03, 0.05, boxH - 0.03),
          isShade ? shadeWoodMat : lightWoodMat
        );
        tile.position.set(
          -playSpan * 0.5 + (bc + 0.5) * boxW,
          this.surfaceY - 0.005,
          -playSpan * 0.5 + (br + 0.5) * boxH
        );
        tile.receiveShadow = true;
        this.boardRoot.add(tile);
      }
    }

    // Subtle carved grid grooves between individual cells
    const grooveMat = new THREE.MeshStandardMaterial({
      color: "#754721",
      roughness: 0.72,
      metalness: 0.02
    });
    for (let i = 1; i < size; i++) {
      const pos = -playSpan * 0.5 + i * this.cellPitch;
      if (i % boxCols !== 0) {
        const vLine = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.025, playSpan), grooveMat);
        vLine.position.set(pos, this.surfaceY + 0.015, 0);
        this.boardRoot.add(vLine);
      }
      if (i % boxRows !== 0) {
        const hLine = new THREE.Mesh(new THREE.BoxGeometry(playSpan, 0.025, 0.022), grooveMat);
        hLine.position.set(0, this.surfaceY + 0.015, pos);
        this.boardRoot.add(hLine);
      }
    }

    // Bold inlaid dark walnut + thin brass strips separating Sudoku boxes
    const dividerWalnutMat = new THREE.MeshStandardMaterial({
      color: "#47260f",
      roughness: 0.38,
      metalness: 0.05
    });
    const divThickness = size === 9 ? 0.085 : 0.11;
    for (let bc = 1; bc < boxCountC; bc++) {
      const x = -playSpan * 0.5 + bc * boxW;
      const bar = new THREE.Mesh(new THREE.BoxGeometry(divThickness, 0.055, playSpan + 0.06), dividerWalnutMat);
      bar.position.set(x, this.surfaceY + 0.028, 0);
      bar.castShadow = true;
      bar.receiveShadow = true;
      this.boardRoot.add(bar);

      const inlay = new THREE.Mesh(new THREE.BoxGeometry(divThickness * 0.24, 0.06, playSpan + 0.02), brassMat);
      inlay.position.set(x, this.surfaceY + 0.032, 0);
      this.boardRoot.add(inlay);
    }
    for (let br = 1; br < boxCountR; br++) {
      const z = -playSpan * 0.5 + br * boxH;
      const bar = new THREE.Mesh(new THREE.BoxGeometry(playSpan + 0.06, 0.055, divThickness), dividerWalnutMat);
      bar.position.set(0, this.surfaceY + 0.028, z);
      bar.castShadow = true;
      bar.receiveShadow = true;
      this.boardRoot.add(bar);

      const inlay = new THREE.Mesh(new THREE.BoxGeometry(playSpan + 0.02, 0.06, divThickness * 0.24), brassMat);
      inlay.position.set(0, this.surfaceY + 0.032, z);
      this.boardRoot.add(inlay);
    }

    // Build recessed wooden dimples + interactive cell overlays
    this.cellCenters = [];
    this.cellHighlights = [];
    this.marbleSlots = new Array(size * size).fill(null);
    this.noteGroups = new Array(size * size).fill(null);

    const dimpleR = this.cellPitch * 0.405;
    const dimpleGeo = new THREE.CircleGeometry(dimpleR, 28);
    const rimGeo = new THREE.RingGeometry(dimpleR * 0.86, dimpleR * 1.02, 28);
    const hlGeo = new THREE.PlaneGeometry(this.cellPitch * 0.92, this.cellPitch * 0.92);

    const dimpleLightMat = new THREE.MeshStandardMaterial({
      map: this.dimpleLightTex,
      transparent: true,
      roughness: 0.65,
      metalness: 0.02
    });
    const dimpleShadeMat = new THREE.MeshStandardMaterial({
      map: this.dimpleShadeTex,
      transparent: true,
      roughness: 0.65,
      metalness: 0.02
    });
    const dimpleGivenMat = new THREE.MeshStandardMaterial({
      map: this.dimpleGivenTex,
      transparent: true,
      roughness: 0.45,
      metalness: 0.12
    });
    const givenRimMat = new THREE.MeshStandardMaterial({
      color: "#e8c26b",
      roughness: 0.3,
      metalness: 0.68
    });

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const idx = r * size + c;
        const cx = -playSpan * 0.5 + (c + 0.5) * this.cellPitch;
        const cz = -playSpan * 0.5 + (r + 0.5) * this.cellPitch;
        this.cellCenters.push({ x: cx, z: cz, r, c });

        const isShade = (Math.floor(r / boxRows) + Math.floor(c / boxCols)) % 2 === 1;
        const isGiven = !!givens[idx];

        // Carved wooden dimple cup
        const dimple = new THREE.Mesh(
          dimpleGeo,
          isGiven ? dimpleGivenMat : (isShade ? dimpleShadeMat : dimpleLightMat)
        );
        dimple.rotation.x = -Math.PI / 2;
        dimple.position.set(cx, this.surfaceY + 0.023, cz);
        dimple.receiveShadow = true;
        this.boardRoot.add(dimple);

        if (isGiven) {
          const rim = new THREE.Mesh(rimGeo, givenRimMat);
          rim.rotation.x = -Math.PI / 2;
          rim.position.set(cx, this.surfaceY + 0.027, cz);
          this.boardRoot.add(rim);
        }

        // Subtle interactive highlight overlay (peer/selected/conflict/same-color)
        const hlMat = new THREE.MeshBasicMaterial({
          color: "#ffe166",
          transparent: true,
          opacity: 0,
          depthWrite: false
        });
        const hl = new THREE.Mesh(hlGeo, hlMat);
        hl.rotation.x = -Math.PI / 2;
        hl.position.set(cx, this.surfaceY + 0.021, cz);
        this.boardRoot.add(hl);
        this.cellHighlights.push(hl);
      }
    }

    // Glowing golden selection ring
    const ringOuter = this.cellPitch * 0.48;
    const ringInner = this.cellPitch * 0.39;
    this.selectRing = new THREE.Mesh(
      new THREE.RingGeometry(ringInner, ringOuter, 36),
      new THREE.MeshBasicMaterial({
        color: "#ffd83d",
        transparent: true,
        opacity: 0.96,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    this.selectRing.rotation.x = -Math.PI / 2;
    this.selectRing.position.y = this.surfaceY + 0.036;
    this.selectRing.visible = false;
    this.boardRoot.add(this.selectRing);

    // Subtle ivory hover ring for pointer hover
    this.hoverRing = new THREE.Mesh(
      new THREE.RingGeometry(ringInner * 0.98, ringOuter * 0.97, 32),
      new THREE.MeshBasicMaterial({
        color: "#fff8db",
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    this.hoverRing.rotation.x = -Math.PI / 2;
    this.hoverRing.position.y = this.surfaceY + 0.033;
    this.hoverRing.visible = false;
    this.boardRoot.add(this.hoverRing);

    // Sparkling emerald-gold hint ring
    this.hintRing = new THREE.Mesh(
      new THREE.RingGeometry(ringInner * 0.95, ringOuter * 1.06, 36),
      new THREE.MeshBasicMaterial({
        color: "#4bf5a3",
        transparent: true,
        opacity: 0.95,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    this.hintRing.rotation.x = -Math.PI / 2;
    this.hintRing.position.y = this.surfaceY + 0.04;
    this.hintRing.visible = false;
    this.boardRoot.add(this.hintRing);

    this._updateCameraGoal(false);
  }

  _clearGroup(group) {
    while (group.children.length) {
      group.remove(group.children[0]);
    }
  }

  syncState({ cells, givens, notes, bad, selected, animateNew = true, dealCascade = false }) {
    this.cells = cells.slice();
    this.givens = givens.slice();
    this.notes = notes || [];
    this.bad = bad || {};
    this.selected = selected;

    const marbleR = this.cellPitch * 0.365;
    const restY = this.surfaceY + marbleR * 0.84;

    for (let i = 0; i < this.size * this.size; i++) {
      const val = this.cells[i] | 0;
      const existing = this.marbleSlots[i];

      if (val > 0) {
        if (!existing || existing.ballId !== val) {
          // Remove old marble if color changed
          if (existing) {
            this.marblesGroup.remove(existing.group);
          }
          const slot = this._createMarbleSlot(i, val, marbleR, restY, animateNew, dealCascade);
          this.marbleSlots[i] = slot;
          this.marblesGroup.add(slot.group);

          if (animateNew && !dealCascade) {
            const center = this.cellCenters[i];
            const ballMeta = MARBLE_PALETTE[val - 1];
            this._spawnSparkles(center.x, restY + marbleR * 0.4, center.z, ballMeta ? ballMeta.base : "#ffd84d", 9);
          }
        }
      } else if (existing) {
        this.marblesGroup.remove(existing.group);
        this.marbleSlots[i] = null;
      }

      // Sync pencil-mark 3D mini-beads for empty cells
      this._syncCellNotes(i, val === 0 ? (this.notes[i] || []) : []);
    }

    this._refreshHighlights();
  }

  _createMarbleSlot(index, ballId, radius, restY, animateDrop, dealCascade) {
    const center = this.cellCenters[index];
    const group = new THREE.Group();
    group.position.set(center.x, 0, center.z);

    // Contact shadow disc in the wooden dimple
    const shadowMesh = new THREE.Mesh(
      new THREE.CircleGeometry(radius * 1.04, 24),
      new THREE.MeshBasicMaterial({
        map: this.contactShadowTex,
        transparent: true,
        opacity: 0.9,
        depthWrite: false
      })
    );
    shadowMesh.rotation.x = -Math.PI / 2;
    shadowMesh.position.y = this.surfaceY + 0.029;
    group.add(shadowMesh);

    // Glossy 3D sphere marble
    const mesh = new THREE.Mesh(this.marbleGeo, this.marbleMaterials.get(ballId));
    mesh.scale.setScalar(radius);
    mesh.castShadow = true;
    mesh.receiveShadow = false;
    // Slight tilt so pattern & catchlight read handsomely from camera angle
    mesh.rotation.set(-0.32, (index * 0.47) % (Math.PI * 2), 0.12);
    group.add(mesh);

    // Crisp optional numeral cap floating flush on the top dome of the marble
    const capMesh = new THREE.Mesh(this.capGeo, this.numberCapMaterials.get(ballId));
    capMesh.scale.setScalar(radius * 0.95);
    capMesh.rotation.x = -Math.PI / 2 + 0.24;
    capMesh.position.set(0, restY + radius * 1.01, radius * 0.16);
    capMesh.visible = this.showNumbers;
    group.add(capMesh);

    const dropEnabled = animateDrop && !this.reducedMotion;
    const delay = dealCascade ? ((center.r + center.c) * 0.011) : 0;
    const startY = dropEnabled ? (dealCascade ? restY + 0.72 : restY + 1.45) : restY;

    mesh.position.y = startY;
    capMesh.position.y = startY + radius * 1.01;

    return {
      index,
      ballId,
      group,
      mesh,
      capMesh,
      shadowMesh,
      radius,
      restY,
      y: startY,
      vy: 0,
      delay,
      bouncing: dropEnabled,
      settled: !dropEnabled,
      baseRotY: mesh.rotation.y
    };
  }

  _syncCellNotes(index, noteList) {
    const prev = this.noteGroups[index];
    const key = noteList.length ? noteList.slice().sort((a, b) => a - b).join(",") : "";
    if (prev && prev.userData.key === key) return;

    if (prev) {
      this.notesGroup.remove(prev);
      this.noteGroups[index] = null;
    }
    if (!noteList.length) return;

    const center = this.cellCenters[index];
    const holder = new THREE.Group();
    holder.userData.key = key;
    holder.position.set(center.x, this.surfaceY + 0.055, center.z);

    const cols = this.size <= 4 ? 2 : 3;
    const rows = this.size <= 4 ? 2 : (this.size === 6 ? 2 : 3);
    const spread = this.cellPitch * 0.22;
    const beadR = this.cellPitch * (this.size === 9 ? 0.095 : 0.105);

    for (const ballId of noteList) {
      const slotIdx = ballId - 1;
      const nc = slotIdx % cols;
      const nr = Math.floor(slotIdx / cols);
      const bx = (nc - (cols - 1) * 0.5) * spread;
      const bz = (nr - (rows - 1) * 0.5) * spread;

      const bead = new THREE.Mesh(this.noteBeadGeo, this.noteMaterials.get(ballId));
      bead.scale.setScalar(beadR);
      bead.position.set(bx, beadR * 0.65, bz);
      bead.castShadow = true;
      holder.add(bead);
    }

    this.notesGroup.add(holder);
    this.noteGroups[index] = holder;
  }

  _refreshHighlights() {
    const sel = this.selected;
    const selVal = sel != null ? (this.cells[sel] | 0) : 0;
    const selR = sel != null ? Math.floor(sel / this.size) : -1;
    const selC = sel != null ? sel % this.size : -1;
    const selBR = sel != null ? Math.floor(selR / this.boxRows) : -1;
    const selBC = sel != null ? Math.floor(selC / this.boxCols) : -1;

    for (let i = 0; i < this.cellHighlights.length; i++) {
      const hl = this.cellHighlights[i];
      const mat = hl.material;
      const r = Math.floor(i / this.size);
      const c = i % this.size;
      const isBad = !!this.bad[i];
      const isSel = sel === i;
      const isSameVal = selVal > 0 && (this.cells[i] | 0) === selVal && !isSel;
      const isPeer =
        sel != null &&
        !isSel &&
        (r === selR ||
          c === selC ||
          (Math.floor(r / this.boxRows) === selBR && Math.floor(c / this.boxCols) === selBC));

      if (isBad) {
        mat.color.set("#ff3b6b");
        mat.opacity = isSel ? 0.54 : 0.44;
      } else if (isSel) {
        mat.color.set("#ffe052");
        mat.opacity = 0.46;
      } else if (isSameVal) {
        mat.color.set("#ffd859");
        mat.opacity = 0.28;
      } else if (isPeer) {
        mat.color.set("#fff7d6");
        mat.opacity = 0.16;
      } else {
        mat.opacity = 0;
      }
    }

    if (this.selectRing) {
      if (sel != null && this.cellCenters[sel]) {
        const pt = this.cellCenters[sel];
        this.selectRing.position.x = pt.x;
        this.selectRing.position.z = pt.z;
        this.selectRing.visible = true;
      } else {
        this.selectRing.visible = false;
      }
    }
  }

  flashHint(index) {
    this.hintIndex = index;
    this.hintTimer = 1.6;
    if (this.hintRing && this.cellCenters[index]) {
      const pt = this.cellCenters[index];
      this.hintRing.position.x = pt.x;
      this.hintRing.position.z = pt.z;
      this.hintRing.visible = true;
      this._spawnSparkles(pt.x, this.surfaceY + 0.5, pt.z, "#4bf5a3", 14);
    }
  }

  triggerWinCelebration() {
    this.celebrating = true;
    this.celebrateTime = 0;
    if (this.reducedMotion) return;
    for (let i = 0; i < 42; i++) {
      const rx = (Math.random() - 0.5) * 8.2;
      const rz = (Math.random() - 0.5) * 8.2;
      const ball = MARBLE_PALETTE[i % MARBLE_PALETTE.length];
      this._spawnSparkles(rx, this.surfaceY + 0.4, rz, ball.base, 1);
    }
  }

  _spawnSparkles(x, y, z, colorHex, count = 8) {
    if (this.reducedMotion) return;
    const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 1 });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(this.sparkleGeo, mat.clone());
      m.position.set(x, y, z);
      const a = Math.random() * Math.PI * 2;
      const spd = 1.0 + Math.random() * 2.4;
      this.fxGroup.add(m);
      this.particles.push({
        mesh: m,
        vx: Math.cos(a) * spd,
        vy: 2.2 + Math.random() * 3.0,
        vz: Math.sin(a) * spd,
        life: 0,
        maxLife: 0.55 + Math.random() * 0.45
      });
    }
  }

  _loop() {
    if (this._destroyed) return;
    this._raf = requestAnimationFrame(() => this._loop());

    const dt = Math.min(0.05, this.clock.getDelta());
    this.elapsed += dt;

    // Smooth camera lerp when toggling view angle or resizing
    this.cameraCurrentPos.lerp(this.cameraGoalPos, Math.min(1, dt * 7));
    this.camera.position.copy(this.cameraCurrentPos);
    this.camera.lookAt(this.cameraLookAt);

    // Selection ring gentle pulse
    if (this.selectRing && this.selectRing.visible) {
      const pulse = 1 + Math.sin(this.elapsed * 5.2) * 0.045;
      this.selectRing.scale.set(pulse, pulse, 1);
    }

    // Hover ring
    if (this.hoverRing) {
      if (this.hovered !== null && this.hovered !== this.selected && this.cellCenters[this.hovered]) {
        const pt = this.cellCenters[this.hovered];
        this.hoverRing.position.x = pt.x;
        this.hoverRing.position.z = pt.z;
        this.hoverRing.visible = true;
      } else {
        this.hoverRing.visible = false;
      }
    }

    // Hint ring countdown
    if (this.hintTimer > 0) {
      this.hintTimer -= dt;
      if (this.hintRing) {
        const p = 1 + Math.sin(this.elapsed * 10) * 0.09;
        this.hintRing.scale.set(p, p, 1);
        if (this.hintTimer <= 0) {
          this.hintRing.visible = false;
          this.hintIndex = null;
        }
      }
    }

    // Marble drop-in bounce, conflict tremor, & celebratory wave shimmer
    if (this.celebrating) {
      this.celebrateTime += dt;
    }

    for (let i = 0; i < this.marbleSlots.length; i++) {
      const slot = this.marbleSlots[i];
      if (!slot) continue;

      if (slot.bouncing) {
        if (slot.delay > 0) {
          slot.delay -= dt;
          slot.mesh.visible = false;
          slot.capMesh.visible = false;
          slot.shadowMesh.visible = false;
          continue;
        }
        slot.mesh.visible = true;
        slot.capMesh.visible = this.showNumbers;
        slot.shadowMesh.visible = true;

        slot.vy -= 38.0 * dt;
        slot.y += slot.vy * dt;
        if (slot.y <= slot.restY) {
          slot.y = slot.restY;
          if (Math.abs(slot.vy) > 1.35) {
            slot.vy = -slot.vy * 0.34;
          } else {
            slot.vy = 0;
            slot.bouncing = false;
            slot.settled = true;
          }
        }
        slot.mesh.position.y = slot.y;
        slot.capMesh.position.y = slot.y + slot.radius * 1.01;
        const hRatio = Math.max(0.35, 1 - (slot.y - slot.restY) * 0.35);
        slot.shadowMesh.scale.setScalar(hRatio);
      } else if (this.celebrating && !this.reducedMotion) {
        const center = this.cellCenters[i];
        const wave = Math.sin(this.celebrateTime * 5.2 - (center.r + center.c) * 0.52);
        const hop = Math.max(0, wave) * 0.42;
        slot.mesh.position.y = slot.restY + hop;
        slot.capMesh.position.y = slot.restY + hop + slot.radius * 1.01;
        slot.mesh.rotation.y = slot.baseRotY + this.celebrateTime * 2.1;
        slot.shadowMesh.scale.setScalar(Math.max(0.55, 1 - hop * 0.6));
      } else if (this.bad[i] && !this.reducedMotion) {
        const jiggle = Math.sin(this.elapsed * 22 + i) * 0.032;
        slot.mesh.position.x = jiggle;
        slot.capMesh.position.x = jiggle;
        slot.mesh.position.y = slot.restY;
        slot.capMesh.position.y = slot.restY + slot.radius * 1.01;
      } else {
        slot.mesh.position.x = 0;
        slot.capMesh.position.x = 0;
        slot.mesh.position.y = slot.restY;
        slot.capMesh.position.y = slot.restY + slot.radius * 1.01;
        slot.shadowMesh.scale.setScalar(1);
      }
    }

    // Update 3D sparkle particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.fxGroup.remove(p.mesh);
        p.mesh.material.dispose();
        this.particles.splice(i, 1);
        continue;
      }
      p.vy -= 8.5 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += dt * 7;
      p.mesh.rotation.y += dt * 5;
      const t = 1 - p.life / p.maxLife;
      p.mesh.scale.setScalar(Math.max(0.01, t));
      p.mesh.material.opacity = t;
    }

    this.renderer.render(this.scene, this.camera);
  }

  destroy() {
    this._destroyed = true;
    cancelAnimationFrame(this._raf);
    if (this._ro) this._ro.disconnect();
    window.removeEventListener("resize", this._onWinResize);
    this.canvas.removeEventListener("pointerdown", this._onPointerDown);
    this.canvas.removeEventListener("pointerup", this._onPointerUp);
    this.canvas.removeEventListener("pointermove", this._onPointerMove);
    this.canvas.removeEventListener("pointerleave", this._onPointerLeave);
    this.renderer.dispose();
  }
}

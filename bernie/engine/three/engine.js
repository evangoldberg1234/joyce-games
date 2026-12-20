/* Three.js workshop engine for Bernie's build-an-engine level. Zero audio autoplay. */
import * as THREE from '../../../avatar-universe/vendor/three.module.min.js';
import { OrbitControls } from '../../../avatar-universe/vendor/OrbitControls.js';
import { buildSkyDome, buildClouds } from '../../loader/three/materials.js';
import { ParticleSystem } from '../../loader/three/particles3d.js';
import { createWorkshopBay } from '../../loader/three/world3d.js';
import { createEngine3D, PART_IDS } from './engine3d.js';

class BernieEngineEngine {
  constructor(canvas) {
    this.canvas = canvas;
    this.scene = new THREE.Scene();
    this.clock = new THREE.Clock();
    this.elapsed = 0;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.shadowMap.enabled = true;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.camera = new THREE.PerspectiveCamera(45, window.innerWidth / Math.max(1, window.innerHeight), 0.1, 220);
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.enablePan = false;
    this.scene.background = new THREE.Color('#9cd8ff');
    this.scene.add(new THREE.HemisphereLight('#e8f6ff', '#b98f58', 0.96));
    const sun = new THREE.DirectionalLight('#fff6de', 1.5);
    sun.position.set(16, 26, 18);
    sun.castShadow = true;
    this.scene.add(sun);
    this.scene.add(buildSkyDome('#389bff', '#9ddbff', '#fff3d6'));
    this.clouds = buildClouds(8, 46, 17);
    this.scene.add(this.clouds);
    this.worldGroup = new THREE.Group();
    this.scene.add(this.worldGroup);
    this.particles = new ParticleSystem(this.scene);
    this.mode = 'idle';
    this.machine = null;
    this.buildCelebrating = false;
    this.buildOrbitAngle = 1.1;
    this.userDraggingOrbit = false;
    this.running = false;
    this.rpm = 0;
    this.controls.addEventListener('start', () => { this.userDraggingOrbit = true; });
    this.controls.addEventListener('end', () => { this.userDraggingOrbit = false; });
    window.addEventListener('resize', () => this.resize());
    this.resize();
    this._raf = requestAnimationFrame(() => this._loop());
  }

  resize() {
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  _clearWorld() {
    while (this.worldGroup.children.length) this.worldGroup.remove(this.worldGroup.children[0]);
    this.particles.clear();
  }

  enterBuildMode(opts = {}) {
    this.mode = 'build';
    this.buildCelebrating = false;
    this.controls.enabled = true;
    this._clearWorld();
    this.worldGroup.add(createWorkshopBay().group);
    this.machine = createEngine3D();
    this.machine.root.position.set(0, 0.1, 0);
    this.machine.setPlacedParts(opts.placed || [], { targetId: opts.targetId || '', showGhosts: true });
    this.worldGroup.add(this.machine.root);
  }

  setBuildQuizActive() {}

  updateBuild({ placed = [], targetId = '', justPlacedId = '' } = {}) {
    if (this.mode !== 'build' || !this.machine) return;
    this.machine.setPlacedParts(placed, { targetId, justPlacedId, showGhosts: !this.buildCelebrating });
    if (justPlacedId) {
      const focus = this.machine.getPartFocusWorld(justPlacedId);
      this.particles.sparkle(focus.x, focus.y, focus.z, 22);
      this.machine.triggerBounce();
    }
  }

  celebrateBuild() {
    if (!this.machine) return;
    this.buildCelebrating = true;
    this.machine.setPlacedParts(PART_IDS, { showGhosts: false });
    this.machine.triggerBounce();
    this.particles.confetti(0, 2.8, 0.2, 60);
  }

  enterPlayMode() {
    this.mode = 'play';
    this.controls.enabled = false;
    this._clearWorld();
    this.worldGroup.add(createWorkshopBay().group);
    this.machine = createEngine3D();
    this.machine.setPlacedParts(PART_IDS, { showGhosts: false });
    this.worldGroup.add(this.machine.root);
    this.running = false;
    this.rpm = 0;
    this.machine.setRunning(false, 0);
  }

  setRev(on) {
    this.running = !!on;
    this.rpm = on ? Math.min(1.6, this.rpm + 0.35) : Math.max(0, this.rpm - 0.2);
    if (this.rpm < 0.15) this.running = false;
    if (this.machine) this.machine.setRunning(this.running || this.rpm > 0.15, Math.max(0.4, this.rpm));
  }

  triggerHorn() {
    if (!this.machine) return;
    this.machine.triggerBounce();
    this.particles.hornRings(0, 2.2, 0);
  }

  _loop() {
    this._raf = requestAnimationFrame(() => this._loop());
    const dt = Math.min(0.08, this.clock.getDelta());
    this.elapsed += dt;
    if (!this.running && this.rpm > 0) {
      this.rpm = Math.max(0, this.rpm - dt * 0.8);
      if (this.machine) this.machine.setRunning(this.rpm > 0.12, Math.max(0.3, this.rpm));
    }
    if (this.machine) this.machine.update(dt, this.elapsed);
    if ((this.mode === 'build' || this.mode === 'play') && this.machine) {
      if (this.buildCelebrating) this.buildOrbitAngle += dt * 0.6;
      else if (!this.userDraggingOrbit) this.buildOrbitAngle += dt * 0.16;
      if (!this.userDraggingOrbit) {
        const dist = this.camera.aspect < 0.85 ? 8.2 : 6.2;
        this.camera.position.lerp(new THREE.Vector3(
          Math.sin(this.buildOrbitAngle) * dist,
          2.8,
          Math.cos(this.buildOrbitAngle) * dist
        ), Math.min(1, dt * 3.6));
        this.controls.target.lerp(new THREE.Vector3(0, 1.1, 0), Math.min(1, dt * 4));
      }
      this.controls.update();
    }
    this.particles.update(dt);
    this.renderer.render(this.scene, this.camera);
  }
}

function boot() {
  const canvas = document.getElementById('bernie-3d-canvas');
  if (!canvas) return;
  try {
    const engine = new BernieEngineEngine(canvas);
    window.Bernie3D = engine;
    window.dispatchEvent(new CustomEvent('bernie-3d-ready', { detail: engine }));
  } catch (err) {
    console.error('Bernie engine 3D init error:', err);
    window.Bernie3DError = String((err && err.message) || err);
  }
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();

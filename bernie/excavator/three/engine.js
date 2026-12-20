/* Three.js workshop + yard engine for Bernie's excavator. Zero audio autoplay. */
import * as THREE from '../../../avatar-universe/vendor/three.module.min.js';
import { OrbitControls } from '../../../avatar-universe/vendor/OrbitControls.js';
import { buildSkyDome, buildClouds } from '../../loader/three/materials.js';
import { ParticleSystem } from '../../loader/three/particles3d.js';
import { createWorkshopBay, createConstructionYard } from '../../loader/three/world3d.js';
import { createExcavator3D, PART_IDS } from './excavator3d.js';

class BernieExcavatorEngine {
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
    this.camera.position.set(5.4, 3.8, 6.4);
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
    this.buildQuizActive = false;
    this.buildCelebrating = false;
    this.buildOrbitAngle = 1.2;
    this.userDraggingOrbit = false;
    this.pose = { swing: 0, boom: 0.35, stick: 0.4, bucket: 0.1 };
    this.carrying = false;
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
    this.buildQuizActive = !!opts.quizActive;
    this.controls.enabled = true;
    this._clearWorld();
    this.worldGroup.add(createWorkshopBay().group);
    this.machine = createExcavator3D();
    this.machine.root.position.set(0, 0.05, 0);
    this.machine.setPlacedParts(opts.placed || [], { targetId: opts.targetId || '', showGhosts: true });
    this.worldGroup.add(this.machine.root);
  }

  setBuildQuizActive(active) {
    this.buildQuizActive = !!active;
  }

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
    this.particles.confetti(0, 3.0, 0.2, 60);
  }

  enterPlayMode() {
    this.mode = 'play';
    this.controls.enabled = false;
    this._clearWorld();
    this.worldGroup.add(createConstructionYard().group);
    this.machine = createExcavator3D();
    this.machine.setPlacedParts(PART_IDS, { showGhosts: false });
    this.machine.root.position.set(0, 0.05, 2.2);
    this.worldGroup.add(this.machine.root);
    this.pose = { swing: 0, boom: 0.25, stick: 0.35, bucket: 0.15 };
    this.carrying = false;
    this.machine.setPose(this.pose);
    this.machine.setBucketLoad(0);
  }

  nudge(part, delta) {
    if (this.mode !== 'play' || !this.machine) return;
    this.pose[part] = (this.pose[part] || 0) + delta;
    this.machine.setPose(this.pose);
  }

  scoop() {
    if (this.mode !== 'play' || !this.machine) return;
    this.pose.boom = 0.08;
    this.pose.stick = 0.85;
    this.pose.bucket = 0.7;
    this.machine.setPose(this.pose);
    this.carrying = true;
    this.machine.setBucketLoad(1);
    this.particles.dirtSplash(0.4, 0.4, 3.4, 16);
    this.machine.triggerBounce();
  }

  dump() {
    if (this.mode !== 'play' || !this.machine) return;
    this.pose.bucket = -0.2;
    this.machine.setPose(this.pose);
    this.carrying = false;
    this.machine.setBucketLoad(0);
    this.particles.dirtSplash(0.4, 0.8, 3.2, 14);
  }

  triggerHorn() {
    if (!this.machine) return;
    this.machine.triggerBounce();
    const p = this.machine.root.position;
    this.particles.hornRings(p.x, p.y + 2.4, p.z);
  }

  _loop() {
    this._raf = requestAnimationFrame(() => this._loop());
    const dt = Math.min(0.08, this.clock.getDelta());
    this.elapsed += dt;
    if (this.clouds) {
      for (const c of this.clouds.children) {
        c.userData.orbitAngle += dt * c.userData.orbitSpeed;
        c.position.x = Math.cos(c.userData.orbitAngle) * c.userData.orbitDist;
        c.position.z = Math.sin(c.userData.orbitAngle) * c.userData.orbitDist;
      }
    }
    if (this.machine) this.machine.update(dt, this.elapsed);
    if (this.mode === 'build' && this.machine) {
      if (this.buildCelebrating) this.buildOrbitAngle += dt * 0.6;
      else if (!this.userDraggingOrbit) this.buildOrbitAngle += dt * 0.16;
      if (!this.userDraggingOrbit) {
        const dist = this.camera.aspect < 0.85 ? 9.4 : 7.2;
        this.camera.position.lerp(new THREE.Vector3(
          Math.sin(this.buildOrbitAngle) * dist,
          3.4,
          Math.cos(this.buildOrbitAngle) * dist
        ), Math.min(1, dt * 3.6));
        this.controls.target.lerp(new THREE.Vector3(0, 1.2, 0), Math.min(1, dt * 4));
      }
      this.controls.update();
    } else if (this.mode === 'play' && this.machine) {
      this.camera.position.lerp(new THREE.Vector3(6.2, 4.4, 8.4), Math.min(1, dt * 3));
      this.camera.lookAt(0, 1.2, 1.4);
    }
    this.particles.update(dt);
    this.renderer.render(this.scene, this.camera);
  }
}

function boot() {
  const canvas = document.getElementById('bernie-3d-canvas');
  if (!canvas) return;
  try {
    const engine = new BernieExcavatorEngine(canvas);
    window.Bernie3D = engine;
    window.dispatchEvent(new CustomEvent('bernie-3d-ready', { detail: engine }));
  } catch (err) {
    console.error('Bernie excavator 3D init error:', err);
    window.Bernie3DError = String((err && err.message) || err);
  }
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();

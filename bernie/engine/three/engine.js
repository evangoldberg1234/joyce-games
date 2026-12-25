/* Realistic PBR Three.js workshop engine for Bernie's build-an-engine level.
   ACESFilmic tone mapping, procedural PMREM studio reflections, smooth 60fps rev physics.
   Zero audio autoplay. */
import * as THREE from '../../../avatar-universe/vendor/three.module.min.js';
import { OrbitControls } from '../../../avatar-universe/vendor/OrbitControls.js';
import { buildSkyDome, buildClouds } from '../../loader/three/materials.js';
import { ParticleSystem } from '../../loader/three/particles3d.js';
import { createWorkshopBay } from '../../loader/three/world3d.js';
import { buildProceduralEnvMap, damp } from '../../shared/pbr3d.js';
import { createEngine3D, PART_IDS } from './engine3d.js';

class BernieEngineEngine {
  constructor(canvas) {
    this.canvas = canvas;
    this.scene = new THREE.Scene();
    this.clock = new THREE.Clock();
    this.elapsed = 0;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;

    this.scene.environment = buildProceduralEnvMap(this.renderer, 'shop');

    this.camera = new THREE.PerspectiveCamera(42, window.innerWidth / Math.max(1, window.innerHeight), 0.1, 220);
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.075;
    this.controls.enablePan = false;
    this.controls.minDistance = 3.6;
    this.controls.maxDistance = 14;
    this.controls.minPolarAngle = 0.28;
    this.controls.maxPolarAngle = Math.PI * 0.48;

    this.scene.background = new THREE.Color('#9cd8ff');
    this.scene.fog = new THREE.FogExp2('#c9e9ff', 0.0055);
    this.scene.add(new THREE.HemisphereLight('#eef7ff', '#9c8360', 0.94));

    const sun = new THREE.DirectionalLight('#fff6e2', 1.72);
    sun.position.set(12, 18, 14);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 55;
    const sc = 12;
    sun.shadow.camera.left = -sc;
    sun.shadow.camera.right = sc;
    sun.shadow.camera.top = sc;
    sun.shadow.camera.bottom = -sc;
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.02;
    this.scene.add(sun);

    const rim = new THREE.DirectionalLight('#c6e2ff', 0.65);
    rim.position.set(-10, 8, -12);
    this.scene.add(rim);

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
    this.buildOrbitAngle = 0.68;
    this.userDraggingOrbit = false;
    this.revHeld = false;
    this.running = false;
    this.rpm = 0;
    this.displayRpm = 860;
    this.boostPsi = 0;
    this.throttle = 0;
    this.limiterPhase = 0;
    this.limiterCut = false;
    this.peakBoostSinceThrottle = 0;
    this.pendingBlowOff = 0;
    this.blipBoostTimer = 0;
    this.telemetryListener = null;
    this.exhaustTimer = 0;
    this._tmpVec = new THREE.Vector3();

    this.controls.addEventListener('start', () => { this.userDraggingOrbit = true; });
    this.controls.addEventListener('end', () => {
      this.userDraggingOrbit = false;
      const dx = this.camera.position.x - this.controls.target.x;
      const dz = this.camera.position.z - this.controls.target.z;
      this.buildOrbitAngle = Math.atan2(dx, dz);
    });

    window.addEventListener('resize', () => this.resize());
    if (window.visualViewport) window.visualViewport.addEventListener('resize', () => this.resize());
    this.resize();
    this._raf = requestAnimationFrame(() => this._loop());
  }

  resize() {
    const vv = window.visualViewport;
    const w = Math.max(1, Math.round((vv && vv.width) || window.innerWidth));
    const h = Math.max(1, Math.round((vv && vv.height) || window.innerHeight));
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  _clearWorld() {
    while (this.worldGroup.children.length) this.worldGroup.remove(this.worldGroup.children[0]);
    this.particles.clear();
  }

  _framing() {
    const portrait = this.camera.aspect < 0.85;
    if (this.mode === 'play') {
      return portrait
        ? { target: new THREE.Vector3(0, 1.35, 0), dist: 8.6, camY: 2.75 }
        : { target: new THREE.Vector3(0, 1.48, 0), dist: 6.1, camY: 2.55 };
    }
    if (portrait) {
      return { target: new THREE.Vector3(0, this.buildQuizActive ? 0.9 : 1.35, 0), dist: this.buildQuizActive ? 9.8 : 8.4, camY: 2.9 };
    }
    return {
      target: new THREE.Vector3(this.buildQuizActive && !this.buildCelebrating ? 0.72 : 0, 1.48, 0),
      dist: this.buildQuizActive && !this.buildCelebrating ? 6.9 : 6.1,
      camY: 2.65
    };
  }

  _snapCamera(immediate) {
    const f = this._framing();
    const pos = new THREE.Vector3(
      f.target.x + Math.sin(this.buildOrbitAngle) * f.dist,
      f.camY,
      f.target.z + Math.cos(this.buildOrbitAngle) * f.dist
    );
    if (immediate) {
      this.camera.position.copy(pos);
      this.controls.target.copy(f.target);
      this.controls.update();
    }
  }

  enterBuildMode(opts = {}) {
    this.mode = 'build';
    this.buildCelebrating = false;
    this.buildQuizActive = !!opts.quizActive;
    this.controls.enabled = true;
    this.running = false;
    this.rpm = 0;
    this._clearWorld();
    this.worldGroup.add(createWorkshopBay().group);
    this.machine = createEngine3D();
    this.machine.root.position.set(0, 0.08, 0);
    this.machine.setPlacedParts(opts.placed || [], { targetId: opts.targetId || '', showGhosts: true });
    this.machine.setRunning(false, 0);
    this.worldGroup.add(this.machine.root);
    this.buildOrbitAngle = 0.62;
    this._snapCamera(true);
  }

  setBuildQuizActive(active) {
    this.buildQuizActive = !!active;
  }

  updateBuild({ placed = [], targetId = '', justPlacedId = '' } = {}) {
    if (this.mode !== 'build' || !this.machine) return;
    this.machine.setPlacedParts(placed, { targetId, justPlacedId, showGhosts: !this.buildCelebrating });
    if (justPlacedId) {
      const focus = this.machine.getPartFocusWorld(justPlacedId, this._tmpVec);
      this.particles.sparkle(focus.x, focus.y, focus.z, 26);
      this.machine.triggerBounce();
    }
  }

  celebrateBuild() {
    if (!this.machine) return;
    this.buildCelebrating = true;
    this.machine.setPlacedParts(PART_IDS, { showGhosts: false });
    this.machine.setRunning(true, 0.65);
    this.machine.triggerBounce();
    this.particles.confetti(0, 2.9, 0.2, 72);
    this.particles.sparkle(0, 2.0, 0.2, 28);
  }

  enterPlayMode() {
    this.mode = 'play';
    this.buildCelebrating = false;
    this.controls.enabled = true;
    this._clearWorld();
    this.worldGroup.add(createWorkshopBay().group);
    this.machine = createEngine3D();
    this.machine.root.position.set(0, 0.08, 0);
    this.machine.setPlacedParts(PART_IDS, { showGhosts: false });
    this.worldGroup.add(this.machine.root);
    this.running = true;
    this.revHeld = false;
    this.displayRpm = 860;
    this.boostPsi = 0;
    this.throttle = 0;
    this.limiterCut = false;
    this.limiterPhase = 0;
    this.peakBoostSinceThrottle = 0;
    this.pendingBlowOff = 0;
    this.blipBoostTimer = 0;
    this.rpm = 0.34; // smooth gentle idle motion!
    this.machine.setRunning(true, this.rpm);
    this.buildOrbitAngle = 0.72;
    this._snapCamera(true);
  }

  setTelemetryListener(fn) {
    this.telemetryListener = typeof fn === 'function' ? fn : null;
  }

  getTelemetry() {
    const redline = this.displayRpm >= 6500;
    return {
      rpm: Math.round(this.displayRpm),
      normalizedRpm: this.rpm,
      boostPsi: Number(this.boostPsi.toFixed(1)),
      throttle: Number(this.throttle.toFixed(2)),
      redline,
      limiterCut: this.limiterCut,
      blowOffIntensity: this.pendingBlowOff
    };
  }

  setRev(on) {
    const next = !!on;
    if (this.revHeld && !next && this.boostPsi >= 3.2) {
      this.pendingBlowOff = Math.max(this.pendingBlowOff, Math.min(1, this.boostPsi / 14));
    }
    this.revHeld = next;
    this.running = true;
    if (next) {
      this.blipBoostTimer = 0;
    }
  }

  blipRev() {
    this.running = true;
    this.blipBoostTimer = 0.32;
    this.displayRpm = Math.min(7350, Math.max(this.displayRpm + 2400, 4800));
    this.boostPsi = Math.max(this.boostPsi, 9.5);
    if (this.machine) {
      this.rpm = 0.25 + ((this.displayRpm - 800) / 7000) * 1.65;
      this.machine.setRunning(true, this.rpm);
      this.machine.triggerBounce();
    }
  }

  triggerHorn() {
    if (!this.machine) return;
    this.machine.triggerBounce();
    this.particles.hornRings(0, 2.4, 0);
  }

  _loop() {
    this._raf = requestAnimationFrame(() => this._loop());
    const dt = Math.min(0.05, this.clock.getDelta());
    this.elapsed += dt;

    if (this.clouds) {
      for (const c of this.clouds.children) {
        c.userData.orbitAngle += dt * c.userData.orbitSpeed;
        c.position.x = Math.cos(c.userData.orbitAngle) * c.userData.orbitDist;
        c.position.z = Math.sin(c.userData.orbitAngle) * c.userData.orbitDist;
      }
    }

    if (this.mode === 'play' && this.machine) {
      const wasBlipping = this.blipBoostTimer > 0;
      if (this.blipBoostTimer > 0) this.blipBoostTimer = Math.max(0, this.blipBoostTimer - dt);
      if (wasBlipping && this.blipBoostTimer === 0 && !this.revHeld && this.boostPsi >= 3.2) {
        this.pendingBlowOff = Math.max(this.pendingBlowOff, Math.min(1, this.boostPsi / 14));
      }

      const activeThrottle = this.revHeld || this.blipBoostTimer > 0;
      this.throttle = damp(this.throttle, activeThrottle ? 1 : 0, activeThrottle ? 12 : 10, dt);

      const idleRpm = 860 + Math.sin(this.elapsed * 7.3) * 18 + Math.sin(this.elapsed * 19.1) * 9;
      if (activeThrottle) {
        /* Faster spool through mid-range once turbo builds boost */
        const spoolAccel = 3.2 + (this.boostPsi / 18) * 2.2;
        const targetRpm = 7700;
        this.displayRpm = damp(this.displayRpm, targetRpm, spoolAccel, dt);

        if (this.displayRpm >= 7380) {
          /* Authentic redline rev-limiter fuel-cut bounce */
          this.limiterPhase += dt * 15.5;
          const wave = Math.sin(this.limiterPhase * Math.PI * 2);
          this.limiterCut = wave > 0.25;
          this.displayRpm = this.limiterCut
            ? Math.max(7180, this.displayRpm - dt * 1950)
            : Math.min(7650, this.displayRpm + dt * 1200);
        } else {
          this.limiterCut = false;
          this.limiterPhase = 0;
        }

        const boostTarget = Math.max(0, Math.min(17.8, ((this.displayRpm - 1900) / 4800) * 17.8));
        this.boostPsi = damp(this.boostPsi, boostTarget, 4.4, dt);
        this.peakBoostSinceThrottle = Math.max(this.peakBoostSinceThrottle, this.boostPsi);
      } else {
        this.limiterCut = false;
        this.limiterPhase = 0;
        this.displayRpm = damp(this.displayRpm, idleRpm, 2.35, dt);
        this.boostPsi = damp(this.boostPsi, 0, 6.2, dt);
        this.peakBoostSinceThrottle = 0;
      }

      this.rpm = 0.25 + ((Math.max(800, this.displayRpm) - 800) / 7000) * 1.65;
      this.machine.setRunning(true, this.rpm);

      if (this.telemetryListener) {
        this.telemetryListener(this.getTelemetry());
      }
      this.pendingBlowOff = 0;

      this.exhaustTimer -= dt * (0.65 + this.rpm * 1.4);
      if (this.exhaustTimer <= 0) {
        this.exhaustTimer = 0.6;
        const tip = this.machine.getExhaustTipWorld(this._tmpVec);
        this.particles.exhaustPuff(tip.x, tip.y, tip.z);
      }
    }

    if (this.machine) this.machine.update(dt, this.elapsed);

    if ((this.mode === 'build' || this.mode === 'play') && this.machine) {
      if (this.buildCelebrating) this.buildOrbitAngle += dt * 0.5;
      else if (!this.userDraggingOrbit) this.buildOrbitAngle += dt * (this.mode === 'play' ? 0.16 : 0.12);
      if (!this.userDraggingOrbit) {
        const f = this._framing();
        const desired = new THREE.Vector3(
          f.target.x + Math.sin(this.buildOrbitAngle) * f.dist,
          f.camY,
          f.target.z + Math.cos(this.buildOrbitAngle) * f.dist
        );
        this.camera.position.x = damp(this.camera.position.x, desired.x, 4.2, dt);
        this.camera.position.y = damp(this.camera.position.y, desired.y, 4.2, dt);
        this.camera.position.z = damp(this.camera.position.z, desired.z, 4.2, dt);
        this.controls.target.x = damp(this.controls.target.x, f.target.x, 4.6, dt);
        this.controls.target.y = damp(this.controls.target.y, f.target.y, 4.6, dt);
        this.controls.target.z = damp(this.controls.target.z, f.target.z, 4.6, dt);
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

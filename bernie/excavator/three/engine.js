/* Realistic PBR Three.js workshop + dig-site engine for Bernie's excavator.
   ACESFilmic tone mapping, procedural PMREM environment reflections, smooth 60fps damped hydraulics.
   Zero audio autoplay. */
import * as THREE from '../../../avatar-universe/vendor/three.module.min.js';
import { OrbitControls } from '../../../avatar-universe/vendor/OrbitControls.js';
import { buildSkyDome, buildClouds } from '../../loader/three/materials.js';
import { ParticleSystem } from '../../loader/three/particles3d.js';
import { createWorkshopBay, createConstructionYard } from '../../loader/three/world3d.js';
import { buildProceduralEnvMap, damp, pbrMat } from '../../shared/pbr3d.js';
import { createExcavator3D, PART_IDS } from './excavator3d.js';

function createDigPile(x, z) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const dirtMat = pbrMat('#9e6b36', { roughness: 0.94, metalness: 0.02 });
  const darkDirt = pbrMat('#7c5126', { roughness: 0.96, metalness: 0.02 });
  const mound = new THREE.Mesh(new THREE.ConeGeometry(1.7, 1.05, 18), dirtMat);
  mound.position.y = 0.5;
  mound.scale.set(1.18, 0.9, 1.05);
  mound.castShadow = true;
  mound.receiveShadow = true;
  g.add(mound);

  const sub = new THREE.Mesh(new THREE.SphereGeometry(0.95, 14, 10), darkDirt);
  sub.scale.set(1.2, 0.52, 0.95);
  sub.position.set(0.65, 0.3, -0.35);
  sub.castShadow = true;
  sub.receiveShadow = true;
  g.add(sub);

  const rockMat = pbrMat('#7c766d', { roughness: 0.88, metalness: 0.06 });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rad = 0.4 + (i % 3) * 0.34;
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18 + (i % 2) * 0.06, 0), rockMat);
    rock.position.set(Math.cos(a) * rad, 0.22 + (i % 2) * 0.16, Math.sin(a) * rad);
    rock.rotation.set(i * 1.3, i * 0.8, i * 0.5);
    rock.castShadow = true;
    rock.receiveShadow = true;
    g.add(rock);
  }
  return g;
}

class BernieExcavatorEngine {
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
    this.renderer.toneMappingExposure = 1.08;

    this.scene.environment = buildProceduralEnvMap(this.renderer, 'outdoor');

    this.camera = new THREE.PerspectiveCamera(42, window.innerWidth / Math.max(1, window.innerHeight), 0.1, 220);
    this.camera.position.set(6.4, 3.8, 7.2);

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.075;
    this.controls.enablePan = false;
    this.controls.minDistance = 4.5;
    this.controls.maxDistance = 16;
    this.controls.minPolarAngle = 0.25;
    this.controls.maxPolarAngle = Math.PI * 0.47;

    this.scene.background = new THREE.Color('#9cd8ff');
    this.scene.fog = new THREE.FogExp2('#c9e9ff', 0.006);

    this.scene.add(new THREE.HemisphereLight('#eaf6ff', '#b98f58', 0.92));

    const sun = new THREE.DirectionalLight('#fff5dc', 1.75);
    sun.position.set(14, 22, 16);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 65;
    const sc = 16;
    sun.shadow.camera.left = -sc;
    sun.shadow.camera.right = sc;
    sun.shadow.camera.top = sc;
    sun.shadow.camera.bottom = -sc;
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.02;
    this.scene.add(sun);

    const rim = new THREE.DirectionalLight('#cde6ff', 0.55);
    rim.position.set(-14, 10, -12);
    this.scene.add(rim);

    this.scene.add(buildSkyDome('#3592f5', '#9cd8ff', '#fff3d6'));
    this.clouds = buildClouds(8, 46, 17);
    this.scene.add(this.clouds);

    this.worldGroup = new THREE.Group();
    this.scene.add(this.worldGroup);
    this.particles = new ParticleSystem(this.scene);

    this.mode = 'idle';
    this.machine = null;
    this.buildQuizActive = false;
    this.buildCelebrating = false;
    this.buildOrbitAngle = 1.15;
    this.playOrbitAngle = 1.28;
    this.userDraggingOrbit = false;
    this.pose = { swing: 0, boom: 0.42, stick: 0.44, bucket: 0.18 };
    this.heldControls = { swing: 0, boom: 0, stick: 0, bucket: 0 };
    this.carrying = false;
    this.exhaustTimer = 0;
    this.actionAnim = null;
    this.callbacks = {};
    this._tmpVec = new THREE.Vector3();

    this.controls.addEventListener('start', () => { this.userDraggingOrbit = true; });
    this.controls.addEventListener('end', () => {
      this.userDraggingOrbit = false;
      const dx = this.camera.position.x - this.controls.target.x;
      const dz = this.camera.position.z - this.controls.target.z;
      const ang = Math.atan2(dx, dz);
      if (this.mode === 'play') this.playOrbitAngle = ang;
      else this.buildOrbitAngle = ang;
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

  _isPortrait() {
    return this.camera.aspect < 0.85;
  }

  enterBuildMode(opts = {}) {
    this.mode = 'build';
    this.buildCelebrating = false;
    this.buildQuizActive = !!opts.quizActive;
    this.actionAnim = null;
    this.controls.enabled = true;
    this._clearWorld();
    this.worldGroup.add(createWorkshopBay().group);
    this.machine = createExcavator3D();
    this.machine.root.position.set(0, 0.06, -0.3);
    this.machine.setPose({ swing: 0, boom: 0.44, stick: 0.45, bucket: 0.22 }, true);
    this.machine.setIdleVibration(0);
    this.machine.setPlacedParts(opts.placed || [], { targetId: opts.targetId || '', showGhosts: true });
    this.worldGroup.add(this.machine.root);
    this.buildOrbitAngle = 1.32;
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
    this.machine.setIdleVibration(0.45);
    this.machine.triggerBounce();
    this.particles.confetti(0, 3.2, 0.2, 72);
    this.particles.sparkle(0, 2.2, 0.2, 28);
  }

  setCallbacks(callbacks) {
    this.callbacks = callbacks || {};
  }

  enterPlayMode(opts = {}) {
    this.mode = 'play';
    this.buildCelebrating = false;
    this.actionAnim = null;
    if (opts && (opts.onScoop || opts.onDump)) this.callbacks = opts;
    this.controls.enabled = true;
    this.heldControls = { swing: 0, boom: 0, stick: 0, bucket: 0 };
    this._clearWorld();
    const yard = createConstructionYard();
    this.worldGroup.add(yard.group);
    // Position a rich dig pile directly within reach of the excavator bucket!
    this.worldGroup.add(createDigPile(0.35, 6.2));
    this.machine = createExcavator3D();
    this.machine.setPlacedParts(PART_IDS, { showGhosts: false });
    this.machine.root.position.set(0, 0.02, 0.8);
    this.machine.setIdleVibration(0.35);
    this.worldGroup.add(this.machine.root);
    this.pose = { swing: 0.08, boom: 0.48, stick: 0.36, bucket: 0.04 };
    this.carrying = false;
    this.machine.setPose(this.pose, true);
    this.machine.setBucketLoad(0);
    this.playOrbitAngle = 1.18;
    this._snapCamera(true);
  }

  setControl(part, dir) {
    if (this.mode !== 'play') return;
    this.heldControls[part] = Math.max(-1, Math.min(1, Number(dir) || 0));
  }

  nudge(part, delta) {
    if (this.mode !== 'play' || !this.machine) return;
    this.actionAnim = null;
    if (part === 'swing') this.pose.swing = Math.max(-1.4, Math.min(1.4, this.pose.swing + delta));
    else if (part === 'boom') this.pose.boom = Math.max(0, Math.min(1, this.pose.boom + delta));
    else if (part === 'stick') this.pose.stick = Math.max(0, Math.min(1, this.pose.stick + delta));
    else if (part === 'bucket') this.pose.bucket = Math.max(-0.35, Math.min(1.1, this.pose.bucket + delta));
    this.machine.setPose(this.pose);
  }

  scoop() {
    if (this.mode !== 'play' || !this.machine) return;
    this.actionAnim = { kind: 'scoop', age: 0, dur: 1.35, grabbed: false };
  }

  dump() {
    if (this.mode !== 'play' || !this.machine) return;
    this.actionAnim = { kind: 'dump', age: 0, dur: 1.25, dropped: false };
  }

  triggerHorn() {
    if (!this.machine) return;
    this.machine.triggerBounce();
    const p = this.machine.root.position;
    this.particles.hornRings(p.x, p.y + 3.1, p.z);
  }

  _framing() {
    const portrait = this._isPortrait();
    if (this.mode === 'play') {
      return portrait
        ? { target: new THREE.Vector3(0.2, 1.35, 2.2), dist: 13.6, camY: 4.7 }
        : { target: new THREE.Vector3(0.15, 1.55, 1.8), dist: 10.4, camY: 4.25 };
    }
    if (portrait) {
      return { target: new THREE.Vector3(0, this.buildQuizActive ? 0.9 : 1.35, 0.8), dist: this.buildQuizActive ? 12.2 : 10.2, camY: 3.9 };
    }
    return {
      target: new THREE.Vector3(this.buildQuizActive && !this.buildCelebrating ? 1.1 : 0, 1.5, 0.6),
      dist: this.buildQuizActive && !this.buildCelebrating ? 9.6 : 8.6,
      camY: 3.7
    };
  }

  _snapCamera(immediate) {
    const f = this._framing();
    const ang = this.mode === 'play' ? this.playOrbitAngle : this.buildOrbitAngle;
    const pos = new THREE.Vector3(
      f.target.x + Math.sin(ang) * f.dist,
      f.camY,
      f.target.z + Math.cos(ang) * f.dist
    );
    if (immediate) {
      this.camera.position.copy(pos);
      this.controls.target.copy(f.target);
      this.controls.update();
    }
  }

  _updateActionAnim(dt) {
    const a = this.actionAnim;
    if (!a || !this.machine) return;
    a.age += dt;
    const t = Math.min(1, a.age / a.dur);

    if (a.kind === 'scoop') {
      if (t < 0.35) {
        this.pose.swing = damp(this.pose.swing, 0.06, 6, dt);
        this.pose.boom = damp(this.pose.boom, 0.08, 7, dt);
        this.pose.stick = damp(this.pose.stick, 0.14, 7, dt);
        this.pose.bucket = damp(this.pose.bucket, 0.05, 8, dt);
      } else if (t < 0.68) {
        this.pose.boom = damp(this.pose.boom, 0.14, 6, dt);
        this.pose.stick = damp(this.pose.stick, 0.68, 7, dt);
        this.pose.bucket = damp(this.pose.bucket, 0.85, 9, dt);
        if (!a.grabbed && t > 0.45) {
          a.grabbed = true;
          this.carrying = true;
          this.machine.setBucketLoad(1);
          const tip = this.machine.getBucketTipWorld(this._tmpVec);
          this.particles.dirtSplash(tip.x, Math.max(0.25, tip.y), tip.z, 22);
          if (this.callbacks.onScoop) this.callbacks.onScoop();
        }
      } else {
        this.pose.boom = damp(this.pose.boom, 0.68, 6, dt);
        this.pose.stick = damp(this.pose.stick, 0.56, 6, dt);
        this.pose.bucket = damp(this.pose.bucket, 0.72, 7, dt);
      }
      this.machine.setPose(this.pose);
      if (t >= 1) {
        this.actionAnim = null;
        this.machine.triggerBounce();
      }
      return;
    }

    if (a.kind === 'dump') {
      if (t < 0.4) {
        this.pose.swing = damp(this.pose.swing, 0.78, 6, dt);
        this.pose.boom = damp(this.pose.boom, 0.74, 7, dt);
        this.pose.stick = damp(this.pose.stick, 0.3, 6, dt);
      } else if (t < 0.82) {
        this.pose.bucket = damp(this.pose.bucket, -0.26, 9, dt);
        if (!a.dropped && t > 0.48) {
          a.dropped = true;
          this.carrying = false;
          this.machine.setBucketLoad(0);
          const tip = this.machine.getBucketTipWorld(this._tmpVec);
          this.particles.dirtSplash(tip.x, tip.y, tip.z, 22);
          this.particles.sparkle(tip.x, tip.y + 0.3, tip.z, 12);
          if (this.callbacks.onDump) this.callbacks.onDump();
        }
      } else {
        this.pose.swing = damp(this.pose.swing, 0.08, 5, dt);
        this.pose.bucket = damp(this.pose.bucket, 0.24, 6, dt);
      }
      this.machine.setPose(this.pose);
      if (t >= 1) this.actionAnim = null;
    }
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
        c.position.y = c.userData.baseY + Math.sin(this.elapsed * 0.55 + c.userData.orbitAngle) * 0.35;
      }
    }

    if (this.mode === 'play' && this.machine) {
      // Smooth continuous hold-to-move hydraulics
      if (this.heldControls.swing || this.heldControls.boom || this.heldControls.stick || this.heldControls.bucket) {
        this.actionAnim = null;
        this.pose.swing = Math.max(-1.4, Math.min(1.4, this.pose.swing + this.heldControls.swing * dt * 1.15));
        this.pose.boom = Math.max(0, Math.min(1, this.pose.boom + this.heldControls.boom * dt * 0.72));
        this.pose.stick = Math.max(0, Math.min(1, this.pose.stick + this.heldControls.stick * dt * 0.78));
        this.pose.bucket = Math.max(-0.35, Math.min(1.1, this.pose.bucket + this.heldControls.bucket * dt * 1.05));
        this.machine.setPose(this.pose);
      } else if (this.actionAnim) {
        this._updateActionAnim(dt);
      }

      this.exhaustTimer -= dt;
      if (this.exhaustTimer <= 0) {
        this.exhaustTimer = 0.75;
        const tip = this.machine.getExhaustTipWorld(this._tmpVec);
        this.particles.exhaustPuff(tip.x, tip.y, tip.z);
      }
    }

    if (this.machine) this.machine.update(dt, this.elapsed);

    if ((this.mode === 'build' || this.mode === 'play') && this.machine) {
      if (this.mode === 'build') {
        if (this.buildCelebrating) this.buildOrbitAngle += dt * 0.52;
        else if (!this.userDraggingOrbit) this.buildOrbitAngle += dt * 0.14;
      }
      if (!this.userDraggingOrbit) {
        const f = this._framing();
        const ang = this.mode === 'play' ? this.playOrbitAngle : this.buildOrbitAngle;
        const desired = new THREE.Vector3(
          f.target.x + Math.sin(ang) * f.dist,
          f.camY,
          f.target.z + Math.cos(ang) * f.dist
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

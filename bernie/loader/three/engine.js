/* Full-screen Three.js 3D Engine for Bernie's Damstrong Wheel Loader.
   Supports both the Workshop Build Phase and the Sunny Construction Yard Drive & Scoop Phase.
   Zero external URLs, zero audio autoplay. */
import * as THREE from '../../../avatar-universe/vendor/three.module.min.js';
import { OrbitControls } from '../../../avatar-universe/vendor/OrbitControls.js';
import { buildSkyDome, buildClouds } from './materials.js';
import { ParticleSystem } from './particles3d.js';
import { createLoader3D, PART_IDS } from './loader3d.js';
import { createWorkshopBay, createConstructionYard, YARD_RADIUS } from './world3d.js';

function normalizeAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

class BernieLoaderEngine {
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

    this.camera = new THREE.PerspectiveCamera(45, window.innerWidth / Math.max(1, window.innerHeight), 0.1, 220);
    this.camera.position.set(5.4, 3.8, 6.4);

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.enablePan = false;
    this.controls.minDistance = 4.2;
    this.controls.maxDistance = 16.0;
    this.controls.minPolarAngle = 0.25;
    this.controls.maxPolarAngle = Math.PI * 0.46;

    // Sunny outdoor/workshop lighting rig
    this.scene.background = new THREE.Color('#9cd8ff');
    this.scene.fog = new THREE.FogExp2('#c9e9ff', 0.0065);

    this.hemiLight = new THREE.HemisphereLight('#e8f6ff', '#b98f58', 0.96);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight('#fff6de', 1.55);
    this.sunLight.position.set(16, 26, 18);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 75;
    const sc = 24;
    this.sunLight.shadow.camera.left = -sc;
    this.sunLight.shadow.camera.right = sc;
    this.sunLight.shadow.camera.top = sc;
    this.sunLight.shadow.camera.bottom = -sc;
    this.sunLight.shadow.bias = -0.0005;
    this.scene.add(this.sunLight);

    this.fillLight = new THREE.DirectionalLight('#cfe9ff', 0.42);
    this.fillLight.position.set(-14, 9, -12);
    this.scene.add(this.fillLight);

    // Sky dome + floating fluffy clouds + bright sun disc
    this.skyDome = buildSkyDome('#389bff', '#9ddbff', '#fff3d6');
    this.scene.add(this.skyDome);
    this.clouds = buildClouds(8, 46, 17);
    this.scene.add(this.clouds);

    const sunDisc = new THREE.Mesh(
      new THREE.SphereGeometry(3.2, 16, 12),
      new THREE.MeshBasicMaterial({ color: '#fff4ba', fog: false })
    );
    sunDisc.position.set(42, 38, -48);
    this.scene.add(sunDisc);

    // Dynamic world containers
    this.worldGroup = new THREE.Group();
    this.scene.add(this.worldGroup);
    this.particles = new ParticleSystem(this.scene);

    // Mode & scene state
    this.mode = 'idle'; // build | drive
    this.loader = null;
    this.workshop = null;
    this.yard = null;
    this.userDraggingOrbit = false;
    this.buildOrbitAngle = 0.68;
    this.buildCelebrating = false;
    this.buildQuizActive = false;

    // Drive physics & scooping state
    this.drivePos = new THREE.Vector3(0, 0, 5.2);
    this.driveYaw = Math.PI;
    this.driveSpeed = 0;
    this.steerAngle = 0;
    this.boomLevel = 0.14;
    this.bucketTilt = -0.06;
    this.carrying = false;
    this.filled = 0;
    this.totalScoops = 3;
    this.headlightsOn = false;
    this.exhaustTimer = 0;
    this.scoopCooldown = 0;

    // Action animations (scooping / dumping / autopilot)
    this.actionAnim = null; // { kind: 'scoop'|'dump', age, mound, dropped }
    this.autopilot = null;  // { kind: 'to-mound'|'to-truck', target, mound }

    // Inputs
    this.stick = { x: 0, y: 0 };
    this.boomInput = 0; // -1 down, 0 neutral, +1 up
    this.keys = { up: false, down: false, left: false, right: false, boomUp: false, boomDown: false };

    // Callbacks into UI
    this.callbacks = {};
    this.lastProximityKey = '';
    this._tmpVecA = new THREE.Vector3();
    this._tmpVecB = new THREE.Vector3();

    this._bindEvents();
    this.resize();
    this._raf = requestAnimationFrame(() => this._loop());
  }

  _bindEvents() {
    window.addEventListener('resize', () => this.resize());
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', () => this.resize());
    }

    this.controls.addEventListener('start', () => {
      this.userDraggingOrbit = true;
    });
    this.controls.addEventListener('end', () => {
      this.userDraggingOrbit = false;
      // Sync orbit angle from current camera position so gentle drift resumes smoothly
      const dx = this.camera.position.x - this.controls.target.x;
      const dz = this.camera.position.z - this.controls.target.z;
      this.buildOrbitAngle = Math.atan2(dx, dz);
    });

    window.addEventListener('keydown', (e) => {
      if (this.mode !== 'drive') return;
      const tag = e.target && e.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const k = e.key;
      if (k === 'ArrowUp' || k === 'w' || k === 'W') { e.preventDefault(); this.keys.up = true; this.cancelAutopilot(); }
      else if (k === 'ArrowDown' || k === 's' || k === 'S') { e.preventDefault(); this.keys.down = true; this.cancelAutopilot(); }
      else if (k === 'ArrowLeft' || k === 'a' || k === 'A') { e.preventDefault(); this.keys.left = true; this.cancelAutopilot(); }
      else if (k === 'ArrowRight' || k === 'd' || k === 'D') { e.preventDefault(); this.keys.right = true; this.cancelAutopilot(); }
      else if (k === 'q' || k === 'Q' || k === 'r' || k === 'R') { e.preventDefault(); this.keys.boomUp = true; }
      else if (k === 'e' || k === 'E' || k === 'f' || k === 'F') { e.preventDefault(); this.keys.boomDown = true; }
      else if (k === ' ' || e.code === 'Space') { e.preventDefault(); this.triggerAction(); }
      else if (k === 'l' || k === 'L') { e.preventDefault(); this.toggleHeadlights(); }
      else if (k === 'h' || k === 'H') { e.preventDefault(); if (this.callbacks.onHornKey) this.callbacks.onHornKey(); else this.triggerHorn(); }
    });

    window.addEventListener('keyup', (e) => {
      const k = e.key;
      if (k === 'ArrowUp' || k === 'w' || k === 'W') this.keys.up = false;
      else if (k === 'ArrowDown' || k === 's' || k === 'S') this.keys.down = false;
      else if (k === 'ArrowLeft' || k === 'a' || k === 'A') this.keys.left = false;
      else if (k === 'ArrowRight' || k === 'd' || k === 'D') this.keys.right = false;
      else if (k === 'q' || k === 'Q' || k === 'r' || k === 'R') this.keys.boomUp = false;
      else if (k === 'e' || k === 'E' || k === 'F' || k === 'f') this.keys.boomDown = false;
    });

    this.canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
    });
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
    while (this.worldGroup.children.length) {
      this.worldGroup.remove(this.worldGroup.children[0]);
    }
    this.particles.clear();
  }

  _isPortrait() {
    return this.camera.aspect < 0.85;
  }

  /* =========================================================================
     PHASE 1: 3D WORKSHOP BUILD MODE
     ========================================================================= */
  enterBuildMode(opts = {}) {
    this.mode = 'build';
    this.buildCelebrating = false;
    this.buildQuizActive = !!opts.quizActive;
    this.autopilot = null;
    this.actionAnim = null;
    this.controls.enabled = true;
    this.yard = null;
    this._clearWorld();

    this.workshop = createWorkshopBay();
    this.worldGroup.add(this.workshop.group);

    this.loader = createLoader3D();
    this.loader.root.position.set(0, 0.08, 0.2);
    this.loader.root.rotation.y = 0.42;
    this.loader.setHeadlights(false);
    this.loader.setBoomAndBucket(0.14, -0.08);
    this.loader.setBucketLoad(0);
    this.loader.setPlacedParts(opts.placed || [], {
      targetId: opts.targetId || '',
      showGhosts: true
    });
    this.worldGroup.add(this.loader.root);

    // Classic heroic 3/4 side view so rear wheel, front wheel, engine, cab, arms & bucket are all clearly visible
    this.buildOrbitAngle = 1.48;
    this._snapBuildCamera(true);
  }

  setBuildQuizActive(active) {
    this.buildQuizActive = !!active;
    if (this.mode === 'build') {
      this._snapBuildCamera(false);
    }
  }

  _buildCameraFraming() {
    const portrait = this._isPortrait();
    if (portrait) {
      // On narrow portrait (Fold 8 cover 360x780), place loader cleanly in upper half above quiz card
      const targetY = this.buildQuizActive ? 0.52 : 1.05;
      const dist = this.buildQuizActive ? 11.4 : 9.8;
      const camY = this.buildQuizActive ? 3.5 : 3.45;
      return { target: new THREE.Vector3(0, targetY, 0.2), dist, camY };
    }
    // On iPad landscape (1024x768), nudge target slightly right when quiz panel is on right
    const targetX = this.buildQuizActive && !this.buildCelebrating ? 1.15 : 0;
    const dist = this.buildQuizActive && !this.buildCelebrating ? 8.8 : 8.2;
    return { target: new THREE.Vector3(targetX, 1.38, 0.25), dist, camY: 3.35 };
  }

  _snapBuildCamera(immediate) {
    const f = this._buildCameraFraming();
    const desiredPos = new THREE.Vector3(
      f.target.x + Math.sin(this.buildOrbitAngle) * f.dist,
      f.camY,
      f.target.z + Math.cos(this.buildOrbitAngle) * f.dist
    );
    if (immediate) {
      this.camera.position.copy(desiredPos);
      this.controls.target.copy(f.target);
      this.controls.update();
    }
  }

  updateBuild({ placed = [], targetId = '', justPlacedId = '' } = {}) {
    if (this.mode !== 'build' || !this.loader) return;
    this.loader.setPlacedParts(placed, {
      targetId,
      justPlacedId,
      showGhosts: !this.buildCelebrating
    });
    if (justPlacedId) {
      const focus = this.loader.getPartFocusWorld(justPlacedId, this._tmpVecA);
      this.particles.sparkle(focus.x, focus.y, focus.z, 26);
      this.loader.triggerBounce();
      // Gently turn orbit slightly to show off the newly attached part
      if (justPlacedId === 'rear-wheel' || justPlacedId === 'engine') {
        this.buildOrbitAngle = 2.05;
      } else if (justPlacedId === 'front-wheel' || justPlacedId === 'arms' || justPlacedId === 'bucket') {
        this.buildOrbitAngle = 0.68;
      } else if (justPlacedId === 'cab') {
        this.buildOrbitAngle = 1.25;
      }
    }
  }

  celebrateBuild() {
    if (this.mode !== 'build' || !this.loader) return;
    this.buildCelebrating = true;
    this.loader.setPlacedParts(PART_IDS, { showGhosts: false });
    this.loader.setHeadlights(true);
    this.loader.triggerBounce();
    this.particles.confetti(0, 3.2, 0.3, 68);
    this.particles.sparkle(0, 2.2, 0.3, 30);
  }

  /* =========================================================================
     PHASE 2: 3D SUNNY CONSTRUCTION YARD DRIVE & SCOOP MODE
     ========================================================================= */
  enterDriveMode(opts = {}) {
    this.mode = 'drive';
    this.buildCelebrating = false;
    this.callbacks = opts || {};
    this.controls.enabled = false;
    this.workshop = null;
    this.autopilot = null;
    this.actionAnim = null;
    this.lastProximityKey = '';
    this._clearWorld();

    this.yard = createConstructionYard();
    this.worldGroup.add(this.yard.group);

    this.loader = createLoader3D();
    this.loader.setPlacedParts(PART_IDS, { showGhosts: false });
    this.drivePos.set(0, 0, 5.4);
    this.driveYaw = Math.PI; // Faces -Z straight toward mounds (left) & dump truck (right)
    this.driveSpeed = 0;
    this.steerAngle = 0;
    this.boomLevel = 0.14;
    this.bucketTilt = -0.06;
    this.carrying = false;
    this.filled = 0;
    this.totalScoops = opts.totalScoops || 3;
    this.headlightsOn = false;
    this.scoopCooldown = 0;

    this.loader.root.position.copy(this.drivePos);
    this.loader.root.rotation.y = this.driveYaw;
    this.loader.setArticulation(0);
    this.loader.setBoomAndBucket(this.boomLevel, this.bucketTilt);
    this.loader.setBucketLoad(0);
    this.loader.setHeadlights(false);
    this.worldGroup.add(this.loader.root);

    // Position follow camera immediately so first frame looks awesome
    this._updateDriveCamera(1.0);
    this._emitProximity();
  }

  setDriveInput(x, y) {
    this.stick.x = Math.max(-1, Math.min(1, Number(x) || 0));
    this.stick.y = Math.max(-1, Math.min(1, Number(y) || 0));
    if (Math.hypot(this.stick.x, this.stick.y) > 0.12) {
      this.cancelAutopilot();
    }
  }

  setBoomControl(dir) {
    this.boomInput = Math.max(-1, Math.min(1, Number(dir) || 0));
  }

  nudgeBoom(delta) {
    if (this.mode !== 'drive') return;
    this.boomLevel = Math.max(0, Math.min(1, this.boomLevel + delta));
    if (!this.actionAnim) {
      this.bucketTilt = this.carrying ? -0.34 : -0.06;
    }
  }

  cancelAutopilot() {
    if (this.autopilot) {
      this.autopilot = null;
      if (this.callbacks.onBusyChange) this.callbacks.onBusyChange(false);
    }
  }

  toggleHeadlights() {
    if (!this.loader) return false;
    this.headlightsOn = !this.headlightsOn;
    this.loader.setHeadlights(this.headlightsOn);
    return this.headlightsOn;
  }

  triggerHorn() {
    if (!this.loader) return;
    this.loader.triggerBounce();
    const p = this.loader.root.position;
    this.particles.hornRings(p.x, p.y + 3.45, p.z);
  }

  resetYardForMorePlay() {
    if (this.mode !== 'drive' || !this.yard) return;
    this.filled = 0;
    this.carrying = false;
    this.actionAnim = null;
    this.autopilot = null;
    this.yard.dumpTruck.setFill(0);
    for (const m of this.yard.mounds) m.refill();
    this.loader.setBucketLoad(0);
    this.boomLevel = 0.14;
    this.bucketTilt = -0.06;
    this._emitProximity();
  }

  _nearestAvailableMound(fromVec) {
    if (!this.yard) return null;
    let best = null;
    let bestD = Infinity;
    for (const m of this.yard.mounds) {
      if (m.remaining <= 0) continue;
      const d = Math.hypot(fromVec.x - m.x, fromVec.z - m.z);
      if (d < bestD) {
        bestD = d;
        best = m;
      }
    }
    if (!best) {
      // Auto-replenish mounds if all depleted during endless play
      for (const m of this.yard.mounds) m.refill();
      best = this.yard.mounds[0];
    }
    return best;
  }

  _checkProximity() {
    if (this.mode !== 'drive' || !this.yard || !this.loader) {
      return { nearMound: null, nearTruck: false };
    }
    const lip = this.loader.getBucketLipWorld(this._tmpVecA);
    let nearMound = null;
    let bestMoundDist = Infinity;
    for (const m of this.yard.mounds) {
      if (m.remaining <= 0) continue;
      const d = Math.hypot(lip.x - m.x, lip.z - m.z);
      if (d < m.radius + 2.5 && d < bestMoundDist) {
        bestMoundDist = d;
        nearMound = m;
      }
    }
    const bed = this.yard.dumpTruck.bedTargetMarker.getWorldPosition(this._tmpVecB);
    const lipToBed = Math.hypot(lip.x - bed.x, lip.z - bed.z);
    const posToZone = Math.hypot(this.drivePos.x - this.yard.dumpZone.x, this.drivePos.z - this.yard.dumpZone.z);
    const nearTruck = lipToBed < 5.5 || posToZone < 4.6;
    return { nearMound, nearTruck };
  }

  _emitProximity() {
    if (!this.callbacks.onProximity) return;
    const prox = this._checkProximity();
    const key = `${prox.nearMound ? 1 : 0}:${prox.nearTruck ? 1 : 0}:${this.carrying ? 1 : 0}:${this.filled}:${this.autopilot || this.actionAnim ? 1 : 0}`;
    if (key === this.lastProximityKey) return;
    this.lastProximityKey = key;
    this.callbacks.onProximity({
      nearMound: !!prox.nearMound,
      nearTruck: !!prox.nearTruck,
      carrying: this.carrying,
      filled: this.filled,
      totalScoops: this.totalScoops,
      busy: !!(this.autopilot || this.actionAnim)
    });
  }

  /* Primary Scoop / Dump action button:
     - Works immediately if already near a mound (scoop) or dump truck (dump).
     - Otherwise smoothly auto-drives the articulated loader there to help toddlers! */
  triggerAction() {
    if (this.mode !== 'drive' || !this.yard || !this.loader) return false;
    if (this.actionAnim) return false;

    const prox = this._checkProximity();

    if (!this.carrying) {
      if (prox.nearMound) {
        this._startScoopAnim(prox.nearMound);
        return true;
      }
      const mound = this._nearestAvailableMound(this.drivePos);
      if (!mound) return false;
      // Stop slightly short of mound center so bucket lip lands right in the dirt
      const dx = this.drivePos.x - mound.x;
      const dz = this.drivePos.z - mound.z;
      const dist = Math.hypot(dx, dz) || 1;
      const standOff = mound.radius + 2.1;
      const tx = mound.x + (dx / dist) * standOff;
      const tz = mound.z + (dz / dist) * standOff;
      this.autopilot = {
        kind: 'to-mound',
        target: new THREE.Vector3(tx, 0, tz),
        face: new THREE.Vector3(mound.x, 0, mound.z),
        mound
      };
      if (this.callbacks.onBusyChange) this.callbacks.onBusyChange(true);
      this._emitProximity();
      return true;
    }

    // Carrying dirt -> dump into dump truck!
    if (prox.nearTruck) {
      this._startDumpAnim();
      return true;
    }
    const bed = this.yard.dumpTruck.bedTargetMarker.getWorldPosition(this._tmpVecB);
    this.autopilot = {
      kind: 'to-truck',
      target: this.yard.dumpZone.clone(),
      face: new THREE.Vector3(bed.x, 0, bed.z),
      mound: null
    };
    if (this.callbacks.onBusyChange) this.callbacks.onBusyChange(true);
    this._emitProximity();
    return true;
  }

  _startScoopAnim(mound) {
    this.autopilot = null;
    this.driveSpeed = 0;
    this.actionAnim = { kind: 'scoop', age: 0, dur: 0.95, mound, grabbed: false };
    if (this.callbacks.onBusyChange) this.callbacks.onBusyChange(true);
    this._emitProximity();
  }

  _startDumpAnim() {
    this.autopilot = null;
    this.driveSpeed = 0;
    this.actionAnim = { kind: 'dump', age: 0, dur: 1.55, dropped: false };
    if (this.callbacks.onBusyChange) this.callbacks.onBusyChange(true);
    this._emitProximity();
  }

  _updateActionAnim(dt) {
    const a = this.actionAnim;
    if (!a) return;
    a.age += dt;
    const t = Math.min(1, a.age / a.dur);

    if (a.kind === 'scoop') {
      // Phase 1 (0..0.38): lower bucket into dirt mound
      if (t < 0.38) {
        const p = t / 0.38;
        this.boomLevel = this.boomLevel + (0.04 - this.boomLevel) * Math.min(1, dt * 12);
        this.bucketTilt = this.bucketTilt + (0.12 - this.bucketTilt) * Math.min(1, dt * 12);
        if (p > 0.6 && !a.grabbed) {
          a.grabbed = true;
          this.carrying = true;
          if (a.mound) a.mound.takeScoop();
          const lip = this.loader.getBucketLipWorld(this._tmpVecA);
          this.particles.dirtSplash(lip.x, lip.y + 0.25, lip.z, 20);
          this.loader.setBucketLoad(1);
          if (this.callbacks.onScoop) this.callbacks.onScoop();
        }
      } else {
        // Phase 2 (0.38..1): curl bucket back & lift cleanly to carry height
        this.boomLevel = this.boomLevel + (0.34 - this.boomLevel) * Math.min(1, dt * 8);
        this.bucketTilt = this.bucketTilt + (-0.42 - this.bucketTilt) * Math.min(1, dt * 10);
      }

      if (t >= 1) {
        this.actionAnim = null;
        this.scoopCooldown = 0.8;
        if (this.callbacks.onBusyChange) this.callbacks.onBusyChange(false);
        this._emitProximity();
      }
      return;
    }

    if (a.kind === 'dump') {
      const bed = this.yard.dumpTruck.bedTargetMarker.getWorldPosition(this._tmpVecB);
      // Gently turn loader nose to face the dump truck bed while lifting
      const targetYaw = Math.atan2(bed.x - this.drivePos.x, bed.z - this.drivePos.z);
      const diff = normalizeAngle(targetYaw - this.driveYaw);
      this.driveYaw += diff * Math.min(1, dt * 6);

      if (t < 0.36) {
        // Lift boom high above truck side wall
        this.boomLevel = this.boomLevel + (0.94 - this.boomLevel) * Math.min(1, dt * 9);
        this.bucketTilt = this.bucketTilt + (-0.28 - this.bucketTilt) * Math.min(1, dt * 9);
      } else if (t < 0.78) {
        // Tip bucket forward & cascade 3D boulders into dump truck bed!
        this.boomLevel = this.boomLevel + (0.9 - this.boomLevel) * Math.min(1, dt * 8);
        this.bucketTilt = this.bucketTilt + (0.92 - this.bucketTilt) * Math.min(1, dt * 11);
        if (!a.dropped && t > 0.44) {
          a.dropped = true;
          this.carrying = false;
          this.loader.setBucketLoad(0);
          const lip = this.loader.getBucketLipWorld(this._tmpVecA);
          this.particles.dumpArc(lip, bed, 16);
          this.particles.dirtSplash(bed.x, bed.y + 0.3, bed.z, 12);
          this.filled += 1;
          const visualFill = Math.min(3, ((this.filled - 1) % 3) + 1);
          this.yard.dumpTruck.setFill(visualFill);
          if (this.filled >= this.totalScoops) {
            this.yard.dumpTruck.triggerCelebrate();
            this.loader.triggerBounce();
            this.particles.confetti(bed.x, bed.y + 2.4, bed.z, 76);
            this.particles.confetti(this.drivePos.x, this.drivePos.y + 3.4, this.drivePos.z, 48);
          } else {
            this.particles.sparkle(bed.x, bed.y + 1.0, bed.z, 20);
          }
          if (this.callbacks.onDump) {
            this.callbacks.onDump(this.filled, this.totalScoops);
          }
        }
      } else {
        // Lower boom gracefully back to driving height
        this.boomLevel = this.boomLevel + (0.16 - this.boomLevel) * Math.min(1, dt * 8);
        this.bucketTilt = this.bucketTilt + (-0.06 - this.bucketTilt) * Math.min(1, dt * 8);
      }

      if (t >= 1) {
        this.actionAnim = null;
        this.scoopCooldown = 0.6;
        if (this.callbacks.onBusyChange) this.callbacks.onBusyChange(false);
        this._emitProximity();
      }
    }
  }

  _updateDrivePhysics(dt) {
    if (this.scoopCooldown > 0) this.scoopCooldown = Math.max(0, this.scoopCooldown - dt);

    // Combine manual joystick + keyboard
    let steerIn = this.stick.x;
    let throttleIn = -this.stick.y; // stick up (-y) = forward (+1)
    if (this.keys.left) steerIn -= 1;
    if (this.keys.right) steerIn += 1;
    if (this.keys.up) throttleIn += 1;
    if (this.keys.down) throttleIn -= 1;
    steerIn = Math.max(-1, Math.min(1, steerIn));
    throttleIn = Math.max(-1, Math.min(1, throttleIn));

    let boomDir = this.boomInput;
    if (this.keys.boomUp) boomDir += 1;
    if (this.keys.boomDown) boomDir -= 1;
    boomDir = Math.max(-1, Math.min(1, boomDir));

    // Autopilot steering if active and not animating
    if (this.autopilot && !this.actionAnim) {
      const dx = this.autopilot.target.x - this.drivePos.x;
      const dz = this.autopilot.target.z - this.drivePos.z;
      const dist = Math.hypot(dx, dz);
      const arrivedMound = this.autopilot.kind === 'to-mound' && this.autopilot.mound &&
        Math.hypot(this.drivePos.x - this.autopilot.mound.x, this.drivePos.z - this.autopilot.mound.z) < this.autopilot.mound.radius + 2.75;
      if (dist < 1.85 || arrivedMound) {
        // Arrived — rotate gently toward face point then trigger scoop or dump!
        const fdx = this.autopilot.face.x - this.drivePos.x;
        const fdz = this.autopilot.face.z - this.drivePos.z;
        const faceYaw = Math.atan2(fdx, fdz);
        const yawErr = normalizeAngle(faceYaw - this.driveYaw);
        if (Math.abs(yawErr) < 0.42) {
          const kind = this.autopilot.kind;
          const mound = this.autopilot.mound;
          this.autopilot = null;
          if (kind === 'to-mound') this._startScoopAnim(mound);
          else this._startDumpAnim();
          return;
        }
        steerIn = Math.max(-1, Math.min(1, -yawErr * 2.5));
        throttleIn = 0.0;
      } else {
        const wantYaw = Math.atan2(dx, dz);
        const yawErr = normalizeAngle(wantYaw - this.driveYaw);
        steerIn = Math.max(-1, Math.min(1, -yawErr * 2.0));
        throttleIn = Math.abs(yawErr) > 1.1 ? 0.15 : Math.min(1, 0.55 + dist * 0.12);
      }
    }

    if (this.actionAnim) {
      this._updateActionAnim(dt);
    } else {
      // Smooth articulated wheel loader acceleration & steering
      const maxSpeed = 8.8;
      const targetSpeed = throttleIn * maxSpeed;
      const accelRate = Math.abs(targetSpeed) > Math.abs(this.driveSpeed) ? 5.5 : 8.0;
      this.driveSpeed += (targetSpeed - this.driveSpeed) * Math.min(1, dt * accelRate);

      const targetSteer = -steerIn * 0.44;
      this.steerAngle += (targetSteer - this.steerAngle) * Math.min(1, dt * 10);

      // Steering turns realistically when rolling AND gently pivots in place for toddlers
      if (Math.abs(this.driveSpeed) > 0.25) {
        const turnSign = this.driveSpeed >= 0 ? 1 : -1;
        this.driveYaw += this.steerAngle * Math.min(1.15, Math.abs(this.driveSpeed) / 3.2) * turnSign * dt * 3.1;
      } else if (Math.abs(steerIn) > 0.1) {
        this.driveYaw += -steerIn * dt * 1.55;
      }
      this.driveYaw = normalizeAngle(this.driveYaw);

      const step = this.driveSpeed * dt;
      this.drivePos.x += Math.sin(this.driveYaw) * step;
      this.drivePos.z += Math.cos(this.driveYaw) * step;
      this.loader.spinWheels(step);

      // Keep loader smoothly inside the sunny yard circle
      const rFromCenter = Math.hypot(this.drivePos.x, this.drivePos.z);
      const maxR = YARD_RADIUS - 2.6;
      if (rFromCenter > maxR) {
        this.drivePos.x = (this.drivePos.x / rFromCenter) * maxR;
        this.drivePos.z = (this.drivePos.z / rFromCenter) * maxR;
      }

      // Soft collision with dump truck body so loader pulls neatly beside it without clipping through
      const truckPos = this.yard.dumpTruck.root.position;
      const tdx = this.drivePos.x - truckPos.x;
      const tdz = this.drivePos.z - truckPos.z;
      const tDist = Math.hypot(tdx, tdz);
      const minTruckDist = 3.65;
      if (tDist < minTruckDist && tDist > 0.001) {
        this.drivePos.x = truckPos.x + (tdx / tDist) * minTruckDist;
        this.drivePos.z = truckPos.z + (tdz / tDist) * minTruckDist;
      }

      // Soft push-out from dirt mounds + automatic drive-in scooping when bucket is low & empty!
      const lip = this.loader.getBucketLipWorld(this._tmpVecA);
      for (const m of this.yard.mounds) {
        const mdx = this.drivePos.x - m.x;
        const mdz = this.drivePos.z - m.z;
        const mDist = Math.hypot(mdx, mdz);
        const minMound = m.radius + 1.5;
        if (mDist < minMound && mDist > 0.001) {
          this.drivePos.x = m.x + (mdx / mDist) * minMound;
          this.drivePos.z = m.z + (mdz / mDist) * minMound;
        }
        // Auto-scoop if Bernie drives his empty lowered bucket right into a dirt mound!
        if (!this.carrying && this.scoopCooldown <= 0 && m.remaining > 0 && this.boomLevel < 0.35) {
          const lipDist = Math.hypot(lip.x - m.x, lip.z - m.z);
          if (lipDist < m.radius + 0.85 && this.driveSpeed > 0.4) {
            this._startScoopAnim(m);
            break;
          }
        }
      }

      // Playful safety cone wobbles when bumped!
      for (const c of this.yard.cones) {
        const cdx = c.x - this.drivePos.x;
        const cdz = c.z - this.drivePos.z;
        const cDist = Math.hypot(cdx, cdz);
        if (cDist < 2.2) {
          c.bump(cdx, cdz);
        }
      }

      // Manual hydraulic boom up/down
      if (boomDir !== 0) {
        this.boomLevel = Math.max(0, Math.min(1, this.boomLevel + boomDir * dt * 0.95));
        this.bucketTilt = this.carrying ? -0.34 : -0.06;
      }

      // Gentle diesel exhaust smoke puffs while driving
      this.exhaustTimer -= dt * (1 + Math.abs(this.driveSpeed) * 0.45);
      if (this.exhaustTimer <= 0) {
        this.exhaustTimer = 0.55;
        const tip = this.loader.getExhaustTipWorld(this._tmpVecA);
        this.particles.exhaustPuff(tip.x, tip.y, tip.z);
      }
    }

    this.loader.root.position.copy(this.drivePos);
    this.loader.root.rotation.y = this.driveYaw;
    this.loader.setArticulation(this.steerAngle);
    this.loader.setBoomAndBucket(this.boomLevel, this.bucketTilt);
    this._emitProximity();
  }

  _updateDriveCamera(lerpFactor) {
    const portrait = this._isPortrait();
    const backDist = portrait ? 13.8 : 10.6;
    const height = portrait ? 7.6 : 5.9;
    const lookAhead = 2.6;

    // Smooth semi-chase camera that keeps loader centered and yard landmarks clearly visible
    const fx = Math.sin(this.driveYaw);
    const fz = Math.cos(this.driveYaw);
    const desiredPos = new THREE.Vector3(
      this.drivePos.x - fx * backDist,
      height,
      this.drivePos.z - fz * backDist
    );
    const desiredTarget = new THREE.Vector3(
      this.drivePos.x + fx * lookAhead,
      portrait ? 0.5 : 1.15,
      this.drivePos.z + fz * lookAhead
    );

    if (lerpFactor >= 1) {
      this.camera.position.copy(desiredPos);
      this.controls.target.copy(desiredTarget);
    } else {
      this.camera.position.lerp(desiredPos, lerpFactor);
      this.controls.target.lerp(desiredTarget, lerpFactor * 1.2);
    }
    this.camera.lookAt(this.controls.target);
  }

  getState() {
    return {
      mode: this.mode,
      placedCount: this.loader ? this.loader.state.placedSet.size : 0,
      carrying: this.carrying,
      filled: this.filled,
      totalScoops: this.totalScoops,
      headlightsOn: this.headlightsOn,
      boomLevel: Number(this.boomLevel.toFixed(2)),
      pos: { x: Number(this.drivePos.x.toFixed(2)), z: Number(this.drivePos.z.toFixed(2)) },
      yaw: Number(this.driveYaw.toFixed(2))
    };
  }

  _loop() {
    this._raf = requestAnimationFrame(() => this._loop());
    const dt = Math.min(0.08, this.clock.getDelta());
    this.elapsed += dt;
    const t = this.elapsed;

    // Drift clouds gently across sunny sky
    if (this.clouds) {
      for (const c of this.clouds.children) {
        c.userData.orbitAngle += dt * c.userData.orbitSpeed;
        c.position.x = Math.cos(c.userData.orbitAngle) * c.userData.orbitDist;
        c.position.z = Math.sin(c.userData.orbitAngle) * c.userData.orbitDist;
        c.position.y = c.userData.baseY + Math.sin(t * 0.6 + c.userData.orbitAngle) * 0.4;
      }
    }

    if (this.mode === 'build' && this.loader) {
      this.loader.update(dt, t);
      if (this.buildCelebrating) {
        // Joyful celebration wave of lift arms & bucket
        this.loader.setBoomAndBucket(0.45 + Math.sin(t * 5.2) * 0.35, -0.2 + Math.sin(t * 5.2) * 0.25);
        this.buildOrbitAngle += dt * 0.65;
      } else if (!this.userDraggingOrbit) {
        this.buildOrbitAngle += dt * 0.16;
      }

      if (!this.userDraggingOrbit) {
        const f = this._buildCameraFraming();
        const desiredPos = new THREE.Vector3(
          f.target.x + Math.sin(this.buildOrbitAngle) * f.dist,
          f.camY,
          f.target.z + Math.cos(this.buildOrbitAngle) * f.dist
        );
        this.camera.position.lerp(desiredPos, Math.min(1, dt * 3.8));
        this.controls.target.lerp(f.target, Math.min(1, dt * 4.5));
      }
      this.controls.update();
    } else if (this.mode === 'drive' && this.loader && this.yard) {
      this._updateDrivePhysics(dt);
      this.loader.update(dt, t);
      this.yard.update(dt, t, this.carrying);
      this._updateDriveCamera(Math.min(1, dt * 4.8));
    }

    this.particles.update(dt);
    this.renderer.render(this.scene, this.camera);
  }
}

function boot() {
  const canvas = document.getElementById('bernie-3d-canvas');
  if (!canvas) return;
  try {
    const engine = new BernieLoaderEngine(canvas);
    window.Bernie3D = engine;
    window.dispatchEvent(new CustomEvent('bernie-3d-ready', { detail: engine }));
  } catch (err) {
    console.error('Bernie 3D init error:', err);
    window.Bernie3DError = String((err && err.message) || err);
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}

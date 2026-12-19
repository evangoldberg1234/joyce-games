/* 3D particle bursts: part-snap sparkles, dirt splashes, tumbling rocks, horn rings, exhaust puffs & confetti. */
import * as THREE from '../../../avatar-universe/vendor/three.module.min.js';

const SPARKLE_COLORS = ['#ffe14a', '#ff9f1c', '#4cc9f0', '#ff5d8f', '#6ee798', '#ffffff'];
const CONFETTI_COLORS = ['#ffe14a', '#ff5a5a', '#3ecf8e', '#4aa3ff', '#ff9f1c', '#ffffff'];
const DIRT_COLORS = ['#a46e36', '#8d5b2b', '#c69354', '#7a756c', '#5d5952'];

export class ParticleSystem {
  constructor(parent) {
    this.group = new THREE.Group();
    this.items = [];
    this.rings = [];
    this.starGeo = new THREE.OctahedronGeometry(0.14, 0);
    this.dirtGeo = new THREE.DodecahedronGeometry(0.14, 0);
    this.puffGeo = new THREE.SphereGeometry(0.15, 8, 6);
    this.confettiGeo = new THREE.BoxGeometry(0.22, 0.03, 0.14);
    this.ringGeo = new THREE.TorusGeometry(0.45, 0.055, 8, 28);
    parent.add(this.group);
  }

  sparkle(x, y, z, count = 20) {
    for (let i = 0; i < count; i++) {
      const color = SPARKLE_COLORS[i % SPARKLE_COLORS.length];
      const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1 });
      const mesh = new THREE.Mesh(this.starGeo, mat);
      const a = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      const spd = 2.0 + Math.random() * 3.0;
      mesh.position.set(x, y, z);
      this.group.add(mesh);
      this.items.push({
        mesh,
        mat,
        vx: Math.cos(a) * spd,
        vy: 2.2 + Math.random() * 3.2,
        vz: Math.sin(a) * spd,
        grav: -6.2,
        spin: (Math.random() - 0.5) * 10,
        age: 0,
        life: 0.65 + Math.random() * 0.35,
        grow: false
      });
    }
  }

  dirtSplash(x, y, z, count = 16) {
    for (let i = 0; i < count; i++) {
      const color = DIRT_COLORS[i % DIRT_COLORS.length];
      const mat = new THREE.MeshStandardMaterial({
        color,
        roughness: 0.9,
        transparent: true,
        opacity: 1
      });
      const mesh = new THREE.Mesh(this.dirtGeo, mat);
      const a = Math.random() * Math.PI * 2;
      const spd = 1.2 + Math.random() * 2.4;
      const sc = 0.6 + Math.random() * 1.1;
      mesh.scale.setScalar(sc);
      mesh.position.set(x + (Math.random() - 0.5) * 0.5, y + Math.random() * 0.25, z + (Math.random() - 0.5) * 0.5);
      this.group.add(mesh);
      this.items.push({
        mesh,
        mat,
        vx: Math.cos(a) * spd,
        vy: 2.4 + Math.random() * 2.6,
        vz: Math.sin(a) * spd,
        grav: -10.5,
        spin: (Math.random() - 0.5) * 11,
        age: 0,
        life: 0.55 + Math.random() * 0.35,
        grow: false
      });
    }
  }

  /* Tumbling 3D boulders falling from the bucket lip into a target dump truck bed point. */
  dumpArc(fromPos, toPos, count = 14) {
    for (let i = 0; i < count; i++) {
      const color = DIRT_COLORS[i % DIRT_COLORS.length];
      const mat = new THREE.MeshStandardMaterial({
        color,
        roughness: 0.85,
        transparent: true,
        opacity: 1
      });
      const mesh = new THREE.Mesh(this.dirtGeo, mat);
      const sc = 0.85 + Math.random() * 0.95;
      mesh.scale.set(sc * 1.15, sc * 0.85, sc);
      const spreadX = (Math.random() - 0.5) * 0.95;
      const spreadZ = (Math.random() - 0.5) * 0.95;
      const start = new THREE.Vector3(
        fromPos.x + spreadX * 0.65,
        fromPos.y + Math.random() * 0.2,
        fromPos.z + spreadZ * 0.65
      );
      const end = new THREE.Vector3(
        toPos.x + spreadX,
        toPos.y + Math.random() * 0.25,
        toPos.z + spreadZ
      );
      const life = 0.55 + Math.random() * 0.25;
      const grav = -13.5;
      const vx = (end.x - start.x) / life;
      const vz = (end.z - start.z) / life;
      const vy = (end.y - start.y - 0.5 * grav * life * life) / life;
      mesh.position.copy(start);
      this.group.add(mesh);
      this.items.push({
        mesh,
        mat,
        vx,
        vy,
        vz,
        grav,
        spin: (Math.random() - 0.5) * 12,
        age: -i * 0.025,
        life,
        grow: false,
        stayOpaque: true
      });
    }
  }

  exhaustPuff(x, y, z) {
    const mat = new THREE.MeshBasicMaterial({ color: '#d8dce2', transparent: true, opacity: 0.45 });
    const mesh = new THREE.Mesh(this.puffGeo, mat);
    mesh.position.set(x, y, z);
    mesh.scale.setScalar(0.55);
    this.group.add(mesh);
    this.items.push({
      mesh,
      mat,
      vx: (Math.random() - 0.5) * 0.45,
      vy: 1.35 + Math.random() * 0.45,
      vz: (Math.random() - 0.5) * 0.45,
      grav: 0.2,
      spin: 1.5,
      age: 0,
      life: 0.85,
      grow: true
    });
  }

  hornRings(x, y, z) {
    for (let i = 0; i < 3; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? '#ffe14a' : '#ffffff',
        transparent: true,
        opacity: 0.9
      });
      const mesh = new THREE.Mesh(this.ringGeo, mat);
      mesh.position.set(x, y, z);
      mesh.rotation.x = Math.PI / 2;
      mesh.scale.setScalar(0.4);
      this.group.add(mesh);
      this.rings.push({
        mesh,
        mat,
        age: -i * 0.11,
        life: 0.65
      });
    }
  }

  confetti(x, y, z, count = 64) {
    for (let i = 0; i < count; i++) {
      const color = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
      const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1, side: THREE.DoubleSide });
      const mesh = new THREE.Mesh(this.confettiGeo, mat);
      const a = Math.random() * Math.PI * 2;
      const spd = 1.8 + Math.random() * 4.8;
      mesh.position.set(x + (Math.random() - 0.5) * 1.8, y + Math.random() * 1.2, z + (Math.random() - 0.5) * 1.8);
      mesh.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
      this.group.add(mesh);
      this.items.push({
        mesh,
        mat,
        vx: Math.cos(a) * spd,
        vy: 4.8 + Math.random() * 4.5,
        vz: Math.sin(a) * spd,
        grav: -4.2,
        spin: (Math.random() - 0.5) * 12,
        age: 0,
        life: 1.9 + Math.random() * 0.9,
        grow: false
      });
    }
  }

  update(dt) {
    for (let i = this.items.length - 1; i >= 0; i--) {
      const p = this.items[i];
      p.age += dt;
      if (p.age < 0) {
        p.mesh.visible = false;
        continue;
      }
      p.mesh.visible = true;
      if (p.age >= p.life) {
        this.group.remove(p.mesh);
        p.mat.dispose();
        this.items.splice(i, 1);
        continue;
      }
      p.vy += p.grav * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += p.spin * dt;
      p.mesh.rotation.y += p.spin * dt;
      const t = 1 - p.age / p.life;
      if (p.grow) {
        p.mat.opacity = t * 0.45;
        p.mesh.scale.setScalar(0.55 + (1 - t) * 1.35);
      } else if (p.stayOpaque) {
        p.mat.opacity = Math.min(1, t * 4);
      } else {
        p.mat.opacity = t;
        p.mesh.scale.setScalar(0.35 + t * 0.75);
      }
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.age += dt;
      if (r.age < 0) {
        r.mesh.visible = false;
        continue;
      }
      r.mesh.visible = true;
      if (r.age >= r.life) {
        this.group.remove(r.mesh);
        r.mat.dispose();
        this.rings.splice(i, 1);
        continue;
      }
      const p = r.age / r.life;
      r.mesh.scale.setScalar(0.45 + p * 3.8);
      r.mesh.position.y += dt * 0.9;
      r.mat.opacity = (1 - p) * 0.85;
    }
  }

  clear() {
    for (const p of this.items) {
      this.group.remove(p.mesh);
      p.mat.dispose();
    }
    for (const r of this.rings) {
      this.group.remove(r.mesh);
      r.mat.dispose();
    }
    this.items.length = 0;
    this.rings.length = 0;
  }
}

import * as THREE from 'three';
import { sound } from './christmasAudio.js';

export class FireworksManager {
  constructor(scene) {
    this.scene = scene;
    this.particles = [];
    this.rockets = [];
    this.maxParticles = 2400;

    // Festive Christmas & New Year color palettes
    this.colorPalettes = [
      { primary: new THREE.Color(0xffd76a), secondary: new THREE.Color(0xffffff), light: 0xffd27a },
      { primary: new THREE.Color(0xff385c), secondary: new THREE.Color(0xffd166), light: 0xff4b6e },
      { primary: new THREE.Color(0x38d9a9), secondary: new THREE.Color(0xc3fae8), light: 0x38d9a9 },
      { primary: new THREE.Color(0x74c0fc), secondary: new THREE.Color(0xffffff), light: 0x74c0fc },
      { primary: new THREE.Color(0xe599f7), secondary: new THREE.Color(0xffe066), light: 0xda77f2 }
    ];

    this.lights = [];
    for (let i = 0; i < 4; i++) {
      const light = new THREE.PointLight(0xffffff, 0, 70, 1.3);
      this.scene.add(light);
      this.lights.push({ light, active: false, life: 0, maxLife: 0.7 });
    }

    this.createParticleBuffer();
  }

  createParticleBuffer() {
    this.geometry = new THREE.BufferGeometry();
    this.positions = new Float32Array(this.maxParticles * 3);
    this.colors = new Float32Array(this.maxParticles * 3);

    this.geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    this.geometry.setAttribute('color', new THREE.BufferAttribute(this.colors, 3));

    const canvas = document.createElement('canvas');
    canvas.width = 96;
    canvas.height = 96;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.28, 'rgba(255,240,195,0.9)');
    grad.addColorStop(0.65, 'rgba(255,180,80,0.3)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 96, 96);

    const tex = new THREE.CanvasTexture(canvas);
    this.material = new THREE.PointsMaterial({
      size: 0.72,
      map: tex,
      transparent: true,
      vertexColors: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false
    });

    this.pointCloud = new THREE.Points(this.geometry, this.material);
    this.scene.add(this.pointCloud);
  }

  launch(targetX, targetY, targetZ) {
    const startX = targetX + (Math.random() - 0.5) * 4;
    const startZ = targetZ + (Math.random() - 0.5) * 4;
    const palette = this.colorPalettes[Math.floor(Math.random() * this.colorPalettes.length)];
    this.rockets.push({
      x: startX, y: 1.5, z: startZ,
      targetY,
      vx: (targetX - startX) * 0.9,
      vy: 18 + Math.random() * 6,
      vz: (targetZ - startZ) * 0.9,
      age: 0,
      life: 0.8 + Math.random() * 0.35,
      palette
    });
  }

  explode(x, y, z, palette) {
    sound.playExplosion(x);

    const slot = this.lights.find((l) => !l.active) || this.lights[0];
    slot.active = true;
    slot.life = 0;
    slot.maxLife = 0.65;
    slot.light.position.set(x, y, z);
    slot.light.color.setHex(palette.light);
    slot.light.intensity = 28;

    const count = 125;
    for (let i = 0; i < count; i++) {
      if (this.particles.length >= this.maxParticles) break;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 2 - 1);
      const speed = 3.2 + Math.random() * 7.2;
      this.particles.push({
        x, y, z,
        vx: Math.sin(phi) * Math.cos(theta) * speed,
        vy: Math.cos(phi) * speed,
        vz: Math.sin(phi) * Math.sin(theta) * speed,
        color: Math.random() > 0.3 ? palette.primary : palette.secondary,
        life: 0,
        maxLife: 1.4 + Math.random() * 0.9,
        drag: 0.955,
        gravity: -2.4
      });
    }
  }

  update(delta) {
    for (const l of this.lights) {
      if (!l.active) continue;
      l.life += delta;
      const t = l.life / l.maxLife;
      if (t >= 1) {
        l.active = false;
        l.light.intensity = 0;
      } else {
        l.light.intensity = 28 * (1 - t) * (1 - t);
      }
    }

    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i];
      r.age += delta;
      r.x += r.vx * delta;
      r.y += r.vy * delta;
      r.z += r.vz * delta;

      if (this.particles.length < this.maxParticles) {
        this.particles.push({
          x: r.x, y: r.y - 0.15, z: r.z,
          vx: (Math.random() - 0.5) * 0.4, vy: -1.0, vz: (Math.random() - 0.5) * 0.4,
          color: new THREE.Color(0xffe599),
          life: 0, maxLife: 0.32, drag: 0.9, gravity: -0.6
        });
      }

      if (r.age >= r.life || r.y >= r.targetY) {
        this.explode(r.x, r.y, r.z, r.palette);
        this.rockets.splice(i, 1);
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += delta;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vx *= p.drag;
      p.vy = (p.vy + p.gravity * delta) * p.drag;
      p.vz *= p.drag;
      p.x += p.vx * delta;
      p.y += p.vy * delta;
      p.z += p.vz * delta;

      const fade = 1 - p.life / p.maxLife;
      const tw = 0.65 + 0.35 * Math.sin(p.life * 32);
      this.positions[i * 3] = p.x;
      this.positions[i * 3 + 1] = p.y;
      this.positions[i * 3 + 2] = p.z;
      this.colors[i * 3] = p.color.r * fade * tw;
      this.colors[i * 3 + 1] = p.color.g * fade * tw;
      this.colors[i * 3 + 2] = p.color.b * fade * tw;
    }

    for (let i = this.particles.length; i < this.maxParticles; i++) {
      this.positions[i * 3] = 0;
      this.positions[i * 3 + 1] = -9999;
      this.positions[i * 3 + 2] = 0;
    }

    this.geometry.attributes.position.needsUpdate = true;
    this.geometry.attributes.color.needsUpdate = true;
  }
}

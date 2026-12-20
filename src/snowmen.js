import * as THREE from 'three';
import { getSnowGroundHeight } from './snowWorld.js';
import gsap from 'gsap';

export class SnowmenGroup {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.snowmen = [];
    this.hitMeshes = [];
    this.puffs = [];
    this.time = 0;

    this.buildAll();
    this.scene.add(this.group);
  }

  buildAll() {
    const placements = [
      { x: -3.2, z: 18.8, rot: 0.45, scale: 1.05, hat: 'tophat', scarf: 0xc9182b, hasLantern: true },
      { x: 4.5,  z: 16.2, rot: -0.6, scale: 0.92, hat: 'beanie', hatColor: 0x1e6b4a, scarf: 0xffc43d, hasLantern: false },
      { x: -4.2, z: 11.8, rot: 0.72, scale: 0.98, hat: 'beanie', hatColor: 0xc9182b, scarf: 0x2b6cb0, hasLantern: false },
      { x: 4.2,  z: 8.8,  rot: -0.85, scale: 1.1, hat: 'tophat', scarf: 0x1e6b4a, hasLantern: true },
      { x: -6.2, z: 2.2,  rot: 1.1,  scale: 0.88, hat: 'beanie', hatColor: 0x2b6cb0, scarf: 0xc9182b, hasLantern: false },
      { x: 6.4,  z: 1.2,  rot: -1.15, scale: 0.95, hat: 'tophat', scarf: 0xffd166, hasLantern: false }
    ];

    placements.forEach((cfg, idx) => {
      const sm = this.createSnowman(cfg, idx);
      const y = getSnowGroundHeight(cfg.x, cfg.z);
      sm.group.position.set(cfg.x, y - 0.04, cfg.z);
      sm.group.rotation.y = cfg.rot;
      sm.group.scale.setScalar(cfg.scale);
      sm.baseY = y - 0.04;
      this.group.add(sm.group);
      this.snowmen.push(sm);
      this.hitMeshes.push(sm.hitMesh);
    });
  }

  createSnowman(cfg, idx) {
    const g = new THREE.Group();
    const snowMat = new THREE.MeshStandardMaterial({ color: 0xf4f8ff, roughness: 0.68, metalness: 0.05 });
    const coalMat = new THREE.MeshStandardMaterial({ color: 0x171a20, roughness: 0.85 });
    const carrotMat = new THREE.MeshStandardMaterial({ color: 0xff7020, roughness: 0.55 });
    const scarfMat = new THREE.MeshStandardMaterial({ color: cfg.scarf, roughness: 0.82 });
    const twigMat = new THREE.MeshStandardMaterial({ color: 0x4b3222, roughness: 0.95 });

    // Bottom, Middle, Head snowballs
    const bot = new THREE.Mesh(new THREE.SphereGeometry(0.62, 18, 16), snowMat);
    bot.position.y = 0.52;
    bot.scale.set(1.06, 0.92, 1.06);
    bot.castShadow = true;
    bot.receiveShadow = true;
    g.add(bot);

    const mid = new THREE.Mesh(new THREE.SphereGeometry(0.45, 18, 16), snowMat);
    mid.position.y = 1.32;
    mid.castShadow = true;
    mid.receiveShadow = true;
    g.add(mid);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 18, 16), snowMat);
    head.position.y = 1.94;
    head.castShadow = true;
    g.add(head);

    // Eyes
    const eyeGeo = new THREE.SphereGeometry(0.036, 8, 8);
    [-0.1, 0.1].forEach((ex) => {
      const eye = new THREE.Mesh(eyeGeo, coalMat);
      eye.position.set(ex, 2.0, 0.28);
      g.add(eye);
    });

    // Cheerful pebble smile
    for (let i = -2; i <= 2; i++) {
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), coalMat);
      p.position.set(i * 0.055, 1.84 + Math.abs(i) * 0.012, 0.29);
      g.add(p);
    }

    // Carrot nose
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.3, 10), carrotMat);
    nose.rotation.x = Math.PI / 2;
    nose.position.set(0, 1.94, 0.41);
    g.add(nose);

    // Buttons on torso
    [1.48, 1.32, 1.16].forEach((by) => {
      const btn = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), coalMat);
      btn.position.set(0, by, 0.42);
      g.add(btn);
    });

    // Cozy knitted scarf around neck + fluttering tail
    const scarfRing = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.072, 10, 20), scarfMat);
    scarfRing.rotation.x = Math.PI / 2;
    scarfRing.position.y = 1.66;
    g.add(scarfRing);

    const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.48, 0.05), scarfMat);
    scarfTail.position.set(0.18, 1.44, 0.28);
    scarfTail.rotation.z = -0.22;
    scarfTail.rotation.x = -0.15;
    g.add(scarfTail);

    // Hat (classic top hat or cozy beanie)
    if (cfg.hat === 'tophat') {
      const hatMat = new THREE.MeshStandardMaterial({ color: 0x1a1c22, roughness: 0.65 });
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.05, 18), hatMat);
      brim.position.y = 2.21;
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.42, 16), hatMat);
      crown.position.y = 2.43;
      const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(0.232, 0.236, 0.09, 16), scarfMat);
      ribbon.position.y = 2.28;
      g.add(brim, crown, ribbon);
    } else {
      const beanieMat = new THREE.MeshStandardMaterial({ color: cfg.hatColor || 0xc9182b, roughness: 0.85 });
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.31, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), beanieMat);
      cap.position.y = 2.02;
      const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.068, 8, 20), snowMat);
      cuff.rotation.x = Math.PI / 2;
      cuff.position.y = 2.13;
      const pom = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), snowMat);
      pom.position.set(0, 2.38, -0.02);
      g.add(cap, cuff, pom);
    }

    // Twig arms
    [-1, 1].forEach((side) => {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.032, 0.72, 6), twigMat);
      arm.position.set(side * 0.6, 1.48, 0);
      arm.rotation.z = side * -0.85;
      g.add(arm);
    });

    // Optional handheld warm lantern!
    let lanternLight = null;
    let lanternGlowMat = null;
    if (cfg.hasLantern) {
      const lGroup = new THREE.Group();
      lGroup.position.set(0.86, 1.32, 0.14);
      const capMat = new THREE.MeshStandardMaterial({ color: 0x242830, metalness: 0.7, roughness: 0.35 });
      const top = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.12, 6), capMat);
      top.position.y = 0.16;
      const botCap = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 6), capMat);
      botCap.position.y = -0.14;
      lanternGlowMat = new THREE.MeshStandardMaterial({
        color: 0xffd175,
        emissive: 0xffb347,
        emissiveIntensity: 0
      });
      const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.24, 6), lanternGlowMat);
      lGroup.add(top, botCap, glass);

      lanternLight = new THREE.PointLight(0xffba66, 0, 7, 1.6);
      lGroup.add(lanternLight);
      g.add(lGroup);
    }

    // Interactive invisible hit sphere
    const hitMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.95, 10, 10),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitMesh.position.y = 1.25;
    hitMesh.userData = { type: 'snowman', index: idx };
    g.add(hitMesh);

    return { group: g, scarfTail, lanternLight, lanternGlowMat, hitMesh, baseY: 0, idx, lightAmt: 0, hopping: false };
  }

  hop(index) {
    const sm = this.snowmen[index];
    if (!sm || sm.hopping) return;
    sm.hopping = true;
    this.spawnSnowPuff(sm.group.position.x, sm.baseY + 0.5, sm.group.position.z);

    gsap.timeline({ onComplete: () => { sm.hopping = false; } })
      .to(sm.group.position, { y: sm.baseY + 0.65, duration: 0.25, ease: 'power2.out' })
      .to(sm.group.position, { y: sm.baseY, duration: 0.35, ease: 'bounce.out' });
    gsap.fromTo(sm.group.rotation, { z: 0 }, { z: 0.16, duration: 0.14, yoyo: true, repeat: 3, ease: 'sine.inOut' });
  }

  spawnSnowPuff(x, y, z) {
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 });
    for (let i = 0; i < 14; i++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.08 + Math.random() * 0.06, 6, 6), mat.clone());
      m.position.set(x, y, z);
      this.scene.add(m);
      this.puffs.push({
        mesh: m,
        vx: (Math.random() - 0.5) * 2.6,
        vy: 1.5 + Math.random() * 2.2,
        vz: (Math.random() - 0.5) * 2.6,
        life: 0,
        maxLife: 0.7 + Math.random() * 0.3
      });
    }
  }

  setLightLevel(amt) {
    this.snowmen.forEach((sm) => {
      sm.lightAmt = amt;
      if (sm.lanternLight) sm.lanternLight.intensity = amt * 6.0;
      if (sm.lanternGlowMat) sm.lanternGlowMat.emissiveIntensity = amt * 2.6;
    });
  }

  update(delta) {
    this.time += delta;
    this.snowmen.forEach((sm) => {
      sm.scarfTail.rotation.x = -0.15 + Math.sin(this.time * 2.8 + sm.idx) * 0.12;
      if (!sm.hopping) {
        sm.group.rotation.z = Math.sin(this.time * 1.1 + sm.idx * 1.9) * 0.028;
      }
    });

    for (let i = this.puffs.length - 1; i >= 0; i--) {
      const p = this.puffs[i];
      p.life += delta;
      if (p.life >= p.maxLife) {
        this.scene.remove(p.mesh);
        p.mesh.geometry.dispose();
        p.mesh.material.dispose();
        this.puffs.splice(i, 1);
        continue;
      }
      p.vy -= 5.2 * delta;
      p.mesh.position.x += p.vx * delta;
      p.mesh.position.y += p.vy * delta;
      p.mesh.position.z += p.vz * delta;
      const t = 1 - p.life / p.maxLife;
      p.mesh.material.opacity = t;
      p.mesh.scale.setScalar(t);
    }
  }
}


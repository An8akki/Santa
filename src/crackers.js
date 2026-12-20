import * as THREE from 'three';
import { sound } from './audio.js';
import { triggerHaptic } from './utils.js';

export class CrackersManager {
  constructor(scene, fireworksManager) {
    this.scene = scene;
    this.fireworks = fireworksManager;
    this.group = new THREE.Group();

    this.rocket = null;
    this.anaar = null;
    this.chakri = null;

    // Interactive clickable meshes list for raycasting
    this.interactiveObjects = [];

    // Particle systems for burning fuses, thrust, and fountains
    this.activeFuses = [];
    this.anaarActive = false;
    this.anaarTimer = 0;
    this.chakriActive = false;
    this.chakriTimer = 0;
    this.chakriAngle = 0;

    this.createParticleSystem();
    this.createRocket();
    this.createAnaar();
    this.createChakri();

    this.scene.add(this.group);
  }

  createParticleSystem() {
    this.maxSparks = 2000;
    this.sparkGeo = new THREE.BufferGeometry();
    this.sparkPositions = new Float32Array(this.maxSparks * 3);
    this.sparkColors = new Float32Array(this.maxSparks * 3);
    this.sparkSizes = new Float32Array(this.maxSparks);

    this.sparkGeo.setAttribute('position', new THREE.BufferAttribute(this.sparkPositions, 3));
    this.sparkGeo.setAttribute('color', new THREE.BufferAttribute(this.sparkColors, 3));
    this.sparkGeo.setAttribute('size', new THREE.BufferAttribute(this.sparkSizes, 1));

    // Custom circular spark texture
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.3, '#ffe082');
    grad.addColorStop(0.7, '#ff9100');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);

    const texture = new THREE.CanvasTexture(canvas);

    this.sparkMat = new THREE.PointsMaterial({
      size: 0.35,
      map: texture,
      transparent: true,
      vertexColors: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    this.sparkParticles = new THREE.Points(this.sparkGeo, this.sparkMat);
    this.sparkList = [];
    this.scene.add(this.sparkParticles);
  }

  // 1. Traditional Indian Sky Rocket on a Bottle/Stand
  createRocket() {
    this.rocketGroup = new THREE.Group();
    this.rocketGroup.position.set(-1.8, 0, 0.9);

    // Decorative glass bottle stand
    const bottleGeo = new THREE.CylinderGeometry(0.08, 0.12, 0.55, 16);
    const bottleMat = new THREE.MeshStandardMaterial({
      color: 0x1b4332,
      roughness: 0.2,
      metalness: 0.3,
      transparent: true,
      opacity: 0.85
    });
    const bottle = new THREE.Mesh(bottleGeo, bottleMat);
    bottle.position.y = 0.275;
    bottle.castShadow = true;
    this.rocketGroup.add(bottle);

    // Bamboo guide stick
    this.flyingRocket = new THREE.Group();
    const stickGeo = new THREE.CylinderGeometry(0.015, 0.015, 1.2, 8);
    const stickMat = new THREE.MeshStandardMaterial({ color: 0xcca472, roughness: 0.8 });
    const stick = new THREE.Mesh(stickGeo, stickMat);
    stick.position.set(0, 0.7, 0);
    stick.castShadow = true;
    this.flyingRocket.add(stick);

    // Rocket Body (colorful festive wrapping)
    const bodyGeo = new THREE.CylinderGeometry(0.07, 0.07, 0.45, 16);
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0xd90429, // Vivid scarlet red
      roughness: 0.4,
      metalness: 0.2
    });
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.position.set(0, 1.0, 0);
    body.castShadow = true;
    this.flyingRocket.add(body);

    // Golden decorative bands on rocket
    const bandGeo = new THREE.CylinderGeometry(0.072, 0.072, 0.06, 16);
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xffd700, metalness: 0.8, roughness: 0.3 });
    const band1 = new THREE.Mesh(bandGeo, goldMat);
    band1.position.set(0, 1.15, 0);
    this.flyingRocket.add(band1);
    const band2 = new THREE.Mesh(bandGeo, goldMat);
    band2.position.set(0, 0.85, 0);
    this.flyingRocket.add(band2);

    // Nosecone
    const coneGeo = new THREE.ConeGeometry(0.07, 0.18, 16);
    const coneMat = new THREE.MeshStandardMaterial({ color: 0xffd700, roughness: 0.3, metalness: 0.7 });
    const cone = new THREE.Mesh(coneGeo, coneMat);
    cone.position.set(0, 1.31, 0);
    this.flyingRocket.add(cone);

    // Green Fuse (Batti) hanging down from rocket nozzle
    const fuseCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.78, 0),
      new THREE.Vector3(0.05, 0.72, 0.04),
      new THREE.Vector3(0.08, 0.65, 0.08)
    ]);
    const fuseGeo = new THREE.TubeGeometry(fuseCurve, 8, 0.012, 6, false);
    const fuseMat = new THREE.MeshStandardMaterial({ color: 0x2d6a4f, roughness: 0.9 });
    this.rocketFuseMesh = new THREE.Mesh(fuseGeo, fuseMat);
    this.flyingRocket.add(this.rocketFuseMesh);

    // Fuse Tip Light & Indicator
    this.rocketFuseLight = new THREE.PointLight(0xff7700, 0, 3, 2);
    this.rocketFuseLight.position.set(0.08, 0.65, 0.08);
    this.flyingRocket.add(this.rocketFuseLight);

    // Click Target (Invisible larger hit sphere for easy mobile tap)
    const hitGeo = new THREE.SphereGeometry(0.45, 12, 12);
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    this.rocketHitMesh = new THREE.Mesh(hitGeo, hitMat);
    this.rocketHitMesh.position.set(0, 1.0, 0);
    this.rocketHitMesh.userData = { type: 'rocket', parent: this };
    this.flyingRocket.add(this.rocketHitMesh);
    this.interactiveObjects.push(this.rocketHitMesh);

    // Floating pulsing tap beacon ring above rocket
    this.rocketBeacon = this.createBeacon(0.08, 0.65, 0.08, 'Light Rocket 🚀');
    this.flyingRocket.add(this.rocketBeacon);

    this.rocketGroup.add(this.flyingRocket);
    this.group.add(this.rocketGroup);

    this.rocketState = 'READY'; // READY, BURNING_FUSE, LAUNCHING, DETONATED
    this.rocketVelocity = new THREE.Vector3(0, 0, 0);
  }

  // 2. Traditional Indian Golden Anaar (Flowerpot Fountain)
  createAnaar() {
    this.anaarGroup = new THREE.Group();
    this.anaarGroup.position.set(-1.1, 0, -1.2);

    // Conical Terracotta / Metallic Body
    const coneGeo = new THREE.ConeGeometry(0.32, 0.65, 24);
    const coneMat = new THREE.MeshStandardMaterial({
      color: 0x931b1e, // Deep festive maroon
      roughness: 0.45,
      metalness: 0.3
    });
    const anaarCone = new THREE.Mesh(coneGeo, coneMat);
    anaarCone.position.y = 0.325;
    anaarCone.castShadow = true;
    this.anaarGroup.add(anaarCone);

    // Silver / Gold foil top cap
    const topCapGeo = new THREE.CylinderGeometry(0.06, 0.12, 0.12, 16);
    const foilMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.9, roughness: 0.2 });
    const topCap = new THREE.Mesh(topCapGeo, foilMat);
    topCap.position.y = 0.66;
    this.anaarGroup.add(topCap);

    // Fuse sticking out of top
    const fuseGeo = new THREE.CylinderGeometry(0.01, 0.01, 0.12, 8);
    const fuseMat = new THREE.MeshStandardMaterial({ color: 0x2d6a4f, roughness: 0.9 });
    const fuse = new THREE.Mesh(fuseGeo, fuseMat);
    fuse.position.set(0, 0.74, 0);
    this.anaarGroup.add(fuse);

    // Anaar Dynamic Light (illuminates courtyard during fountain)
    this.anaarLight = new THREE.PointLight(0xffa500, 0, 16, 1.2);
    this.anaarLight.position.set(0, 0.75, 0);
    this.anaarGroup.add(this.anaarLight);

    // Hit box for clicking
    const hitGeo = new THREE.SphereGeometry(0.4, 12, 12);
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    this.anaarHitMesh = new THREE.Mesh(hitGeo, hitMat);
    this.anaarHitMesh.position.set(0, 0.45, 0);
    this.anaarHitMesh.userData = { type: 'anaar', parent: this };
    this.anaarGroup.add(this.anaarHitMesh);
    this.interactiveObjects.push(this.anaarHitMesh);

    // Beacon ring
    this.anaarBeacon = this.createBeacon(0, 0.8, 0, 'Light Anaar 🌋');
    this.anaarGroup.add(this.anaarBeacon);

    this.group.add(this.anaarGroup);
    this.anaarState = 'READY';
  }

  // 3. Traditional Indian Zamin Chakri (Ground Spinner)
  createChakri() {
    this.chakriGroup = new THREE.Group();
    this.chakriGroup.position.set(1.4, 0.02, -1.0);

    // Circular spiraling disc
    const discGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.04, 32);
    const discMat = new THREE.MeshStandardMaterial({
      color: 0x0077b6, // Peacock blue
      roughness: 0.4,
      metalness: 0.4
    });
    this.chakriDisc = new THREE.Mesh(discGeo, discMat);
    this.chakriDisc.castShadow = true;
    this.chakriGroup.add(this.chakriDisc);

    // Center pivot knob
    const knobGeo = new THREE.SphereGeometry(0.06, 16, 16);
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xffd700, metalness: 0.8, roughness: 0.2 });
    const knob = new THREE.Mesh(knobGeo, goldMat);
    knob.position.y = 0.03;
    this.chakriGroup.add(knob);

    // Spiral nozzle indicator
    const nozzleGeo = new THREE.BoxGeometry(0.08, 0.03, 0.16);
    const nozzle = new THREE.Mesh(nozzleGeo, goldMat);
    nozzle.position.set(0.2, 0.02, 0);
    this.chakriDisc.add(nozzle);

    // Chakri Light
    this.chakriLight = new THREE.PointLight(0xffaa00, 0, 10, 1.4);
    this.chakriLight.position.set(0, 0.15, 0);
    this.chakriGroup.add(this.chakriLight);

    // Hit box
    const hitGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.3, 16);
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    this.chakriHitMesh = new THREE.Mesh(hitGeo, hitMat);
    this.chakriHitMesh.userData = { type: 'chakri', parent: this };
    this.chakriGroup.add(this.chakriHitMesh);
    this.interactiveObjects.push(this.chakriHitMesh);

    // Beacon
    this.chakriBeacon = this.createBeacon(0, 0.3, 0, 'Spin Chakri 🌀');
    this.chakriGroup.add(this.chakriBeacon);

    this.group.add(this.chakriGroup);
    this.chakriState = 'READY';
  }

  // Create glowing 3D beacon indicator above object
  createBeacon(x, y, z, label) {
    const group = new THREE.Group();
    group.position.set(x, y + 0.15, z);

    // Pulsing golden ring
    const ringGeo = new THREE.RingGeometry(0.12, 0.16, 24);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xffd700,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    group.add(ring);

    // Floating spark dot
    const dotGeo = new THREE.SphereGeometry(0.04, 12, 12);
    const dotMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const dot = new THREE.Mesh(dotGeo, dotMat);
    dot.position.y = 0.08;
    group.add(dot);

    group.userData = { ring, dot, time: Math.random() * 5 };
    return group;
  }

  // IGNITE ROCKET FUSE
  lightRocket(onLiftoff, onDetonate) {
    if (this.rocketState !== 'READY') return;
    this.rocketState = 'BURNING_FUSE';
    this.rocketBeacon.visible = false;
    triggerHaptic([20, 40, 20]);

    // Sizzling sound & fuse animation
    sound.duck(-6, 2.0);
    this.fuseBurnTime = 0;
    this.fuseBurnDuration = 1.6; // 1.6s authentic fuse burn

    // Sizzling sparks on fuse
    const fuseWorldPos = new THREE.Vector3();
    this.rocketFuseLight.getWorldPosition(fuseWorldPos);
    this.rocketFuseLight.intensity = 3.5;

    this.activeFuses.push({
      target: this.rocketFuseLight,
      pos: fuseWorldPos,
      timer: 0,
      duration: 1.6,
      onComplete: () => {
        this.launchRocket(onLiftoff, onDetonate);
      }
    });
  }

  launchRocket(onLiftoff, onDetonate) {
    this.rocketState = 'LAUNCHING';
    this.rocketFuseLight.intensity = 0;
    triggerHaptic(50);

    // Thruster roar sound
    sound.play('lantern-release', { volume: 1.0, rate: 1.3 });
    sound.play('burst', { volume: 0.7, rate: 1.8 });

    this.rocketVelocity.set(
      (Math.random() - 0.5) * 1.5,
      18.0, // High vertical thrust
      (Math.random() - 0.5) * 1.5
    );

    if (onLiftoff) onLiftoff();

    this.onRocketDetonate = onDetonate;
  }

  // IGNITE ANAAR (FLOWERPOT)
  lightAnaar() {
    if (this.anaarState !== 'READY') return;
    this.anaarState = 'BURNING';
    this.anaarBeacon.visible = false;
    triggerHaptic([20, 50, 20]);

    sound.duck(-6, 3.0);
    const pos = new THREE.Vector3();
    this.anaarLight.getWorldPosition(pos);

    this.activeFuses.push({
      target: this.anaarLight,
      pos: pos,
      timer: 0,
      duration: 1.2,
      onComplete: () => {
        this.anaarActive = true;
        this.anaarTimer = 0;
        this.anaarDuration = 5.5; // 5.5s volcanic fountain!
        sound.play('rangoli-sweep', { volume: 1.0, rate: 1.2 });
        sound.play('flame-catch', { volume: 0.9 });
      }
    });
  }

  // IGNITE CHAKRI (GROUND SPINNER)
  lightChakri() {
    if (this.chakriState !== 'READY') return;
    this.chakriState = 'BURNING';
    this.chakriBeacon.visible = false;
    triggerHaptic([15, 30, 15]);

    const pos = new THREE.Vector3();
    this.chakriLight.getWorldPosition(pos);

    this.activeFuses.push({
      target: this.chakriLight,
      pos: pos,
      timer: 0,
      duration: 1.0,
      onComplete: () => {
        this.chakriActive = true;
        this.chakriTimer = 0;
        this.chakriDuration = 6.0;
        sound.play('match-strike', { volume: 0.8 });
        sound.play('lantern-riser', { volume: 0.8, rate: 1.4 });
      }
    });
  }

  addSpark(x, y, z, vx, vy, vz, color, life, size = 0.35) {
    if (this.sparkList.length >= this.maxSparks) return;
    this.sparkList.push({
      x, y, z,
      vx, vy, vz,
      color,
      life: 0,
      maxLife: life,
      size
    });
  }

  update(delta) {
    const time = performance.now() * 0.001;

    // 1. Update Beacons (hover & pulse)
    [this.rocketBeacon, this.anaarBeacon, this.chakriBeacon].forEach(b => {
      if (b && b.visible) {
        b.userData.time += delta;
        b.position.y = 0.2 + Math.sin(b.userData.time * 3) * 0.04;
        const scale = 1.0 + Math.sin(b.userData.time * 5) * 0.15;
        b.userData.ring.scale.set(scale, scale, 1);
        b.userData.ring.material.opacity = 0.6 + Math.sin(b.userData.time * 4) * 0.3;
      }
    });

    // 2. Update Burning Fuses
    for (let i = this.activeFuses.length - 1; i >= 0; i--) {
      const f = this.activeFuses[i];
      f.timer += delta;
      
      // Emit sizzling sparks from fuse position
      for (let s = 0; s < 3; s++) {
        const spread = 0.6;
        this.addSpark(
          f.pos.x + (Math.random() - 0.5) * 0.05,
          f.pos.y + (Math.random() - 0.5) * 0.05,
          f.pos.z + (Math.random() - 0.5) * 0.05,
          (Math.random() - 0.5) * spread,
          0.8 + Math.random() * 0.8,
          (Math.random() - 0.5) * spread,
          new THREE.Color(0xffe082),
          0.25 + Math.random() * 0.15,
          0.25
        );
      }

      if (f.timer >= f.duration) {
        f.onComplete();
        this.activeFuses.splice(i, 1);
      }
    }

    // 3. Update Rocket Flight
    if (this.rocketState === 'LAUNCHING') {
      const pos = this.flyingRocket.position;
      pos.x += this.rocketVelocity.x * delta;
      pos.y += this.rocketVelocity.y * delta;
      pos.z += this.rocketVelocity.z * delta;

      // Rocket thrust flame & smoke particles
      const worldPos = new THREE.Vector3();
      this.flyingRocket.getWorldPosition(worldPos);

      for (let s = 0; s < 5; s++) {
        this.addSpark(
          worldPos.x + (Math.random() - 0.5) * 0.1,
          worldPos.y - 0.2,
          worldPos.z + (Math.random() - 0.5) * 0.1,
          (Math.random() - 0.5) * 0.6,
          -4.5 + Math.random() * 1.0,
          (Math.random() - 0.5) * 0.6,
          new THREE.Color(0xffaa00),
          0.3 + Math.random() * 0.2,
          0.4
        );
      }

      // Detonate at apex height (14-16m)
      if (pos.y >= 14.0) {
        this.rocketState = 'DETONATED';
        this.flyingRocket.visible = false;
        
        // Trigger massive sky firework explosion!
        if (this.fireworks) {
          const pal = this.fireworks.colorPalettes[0];
          this.fireworks.explode(worldPos.x, worldPos.y, worldPos.z, pal, 'super_peony');
        }

        if (this.onRocketDetonate) this.onRocketDetonate();

        // Reset rocket after 6s so user can re-light!
        setTimeout(() => {
          this.flyingRocket.position.set(0, 0, 0);
          this.flyingRocket.visible = true;
          this.rocketBeacon.visible = true;
          this.rocketState = 'READY';
        }, 6000);
      }
    }

    // 4. Update Anaar (Flowerpot Fountain)
    if (this.anaarActive) {
      this.anaarTimer += delta;
      const progress = this.anaarTimer / this.anaarDuration;

      // Height increases then tapers off
      const intensity = Math.sin(progress * Math.PI);
      this.anaarLight.intensity = intensity * 12.0;

      const anaarWorldPos = new THREE.Vector3();
      this.anaarLight.getWorldPosition(anaarWorldPos);

      // Emit volcanic fountain sparks
      const sparkCount = Math.floor(18 * intensity);
      for (let s = 0; s < sparkCount; s++) {
        const spread = 0.55 * intensity;
        const col = Math.random() > 0.35 ? new THREE.Color(0xffd700) : new THREE.Color(0xffffff);
        this.addSpark(
          anaarWorldPos.x + (Math.random() - 0.5) * 0.08,
          anaarWorldPos.y,
          anaarWorldPos.z + (Math.random() - 0.5) * 0.08,
          (Math.random() - 0.5) * spread * 6,
          (4.0 + Math.random() * 4.2) * (0.6 + intensity * 0.7), // Shoots 3-5 meters high!
          (Math.random() - 0.5) * spread * 6,
          col,
          0.7 + Math.random() * 0.5,
          0.38
        );
      }

      if (this.anaarTimer >= this.anaarDuration) {
        this.anaarActive = false;
        this.anaarLight.intensity = 0;
        this.anaarState = 'DONE';
        setTimeout(() => {
          this.anaarState = 'READY';
          this.anaarBeacon.visible = true;
        }, 5000);
      }
    }

    // 5. Update Chakri (Ground Spinner)
    if (this.chakriActive) {
      this.chakriTimer += delta;
      const progress = this.chakriTimer / this.chakriDuration;
      const spinSpeed = (1 - progress * 0.3) * 32.0; // Fast rotation

      this.chakriAngle += spinSpeed * delta;
      this.chakriDisc.rotation.y = this.chakriAngle;
      this.chakriLight.intensity = (1 - progress) * 8.0;

      const chakriPos = new THREE.Vector3();
      this.chakriGroup.getWorldPosition(chakriPos);

      // Spray tangential fire sparks
      for (let s = 0; s < 8; s++) {
        const offsetAngle = this.chakriAngle + (s / 8) * Math.PI * 2;
        const radius = 0.28;
        const px = chakriPos.x + Math.cos(offsetAngle) * radius;
        const pz = chakriPos.z + Math.sin(offsetAngle) * radius;

        // Tangential velocity vector
        const tangentX = -Math.sin(offsetAngle) * 4.5;
        const tangentZ = Math.cos(offsetAngle) * 4.5;

        this.addSpark(
          px, 0.05, pz,
          tangentX + (Math.random() - 0.5) * 0.5,
          0.4 + Math.random() * 0.6,
          tangentZ + (Math.random() - 0.5) * 0.5,
          Math.random() > 0.4 ? new THREE.Color(0xff8c00) : new THREE.Color(0xffd700),
          0.35 + Math.random() * 0.25,
          0.32
        );
      }

      if (this.chakriTimer >= this.chakriDuration) {
        this.chakriActive = false;
        this.chakriLight.intensity = 0;
        this.chakriState = 'DONE';
        setTimeout(() => {
          this.chakriState = 'READY';
          this.chakriBeacon.visible = true;
        }, 5000);
      }
    }

    // 6. Update Spark Buffer
    const pos = this.sparkPositions;
    const col = this.sparkColors;
    const size = this.sparkSizes;

    for (let i = this.sparkList.length - 1; i >= 0; i--) {
      const sp = this.sparkList[i];
      sp.life += delta;

      if (sp.life >= sp.maxLife) {
        this.sparkList.splice(i, 1);
        continue;
      }

      sp.x += sp.vx * delta;
      sp.y += sp.vy * delta;
      sp.z += sp.vz * delta;

      sp.vy -= 7.5 * delta; // Gravity
      sp.vx *= 0.96;
      sp.vz *= 0.96;

      // Floor bounce
      if (sp.y < 0.02) {
        sp.y = 0.02;
        sp.vy = -sp.vy * 0.35;
        sp.vx *= 0.6;
        sp.vz *= 0.6;
      }

      const alpha = 1.0 - (sp.life / sp.maxLife);
      pos[i * 3] = sp.x;
      pos[i * 3 + 1] = sp.y;
      pos[i * 3 + 2] = sp.z;

      col[i * 3] = sp.color.r * alpha;
      col[i * 3 + 1] = sp.color.g * alpha;
      col[i * 3 + 2] = sp.color.b * alpha;

      size[i] = sp.size * alpha;
    }

    // Clear unused
    for (let i = this.sparkList.length; i < this.maxSparks; i++) {
      pos[i * 3] = 0;
      pos[i * 3 + 1] = -9999;
      pos[i * 3 + 2] = 0;
      size[i] = 0;
    }

    this.sparkGeo.attributes.position.needsUpdate = true;
    this.sparkGeo.attributes.color.needsUpdate = true;
    this.sparkGeo.attributes.size.needsUpdate = true;
  }
}


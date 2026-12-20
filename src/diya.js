import * as THREE from 'three';

export class Diya {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.isLit = false;
    this.flameGroup = new THREE.Group();
    this.light = null;
    this.emberSystem = null;
    this.time = 0;

    this.createModel();
    this.createFlame();
    this.createEmbers();
    this.createInteractiveHitbox();
    this.createBeacon();

    this.scene.add(this.group);
  }

  createModel() {
    // Clay Diya base (lathed saucer shape)
    const points = [];
    points.push(new THREE.Vector2(0, 0));
    points.push(new THREE.Vector2(0.4, 0.05));
    points.push(new THREE.Vector2(0.8, 0.2));
    points.push(new THREE.Vector2(1.1, 0.45));
    points.push(new THREE.Vector2(1.2, 0.65));
    points.push(new THREE.Vector2(1.15, 0.7));
    points.push(new THREE.Vector2(0.95, 0.6));
    points.push(new THREE.Vector2(0.5, 0.35));
    points.push(new THREE.Vector2(0, 0.3));

    const latheGeo = new THREE.LatheGeometry(points, 32);
    const clayMat = new THREE.MeshStandardMaterial({
      color: 0x8a3e21, // Warm terracotta
      roughness: 0.75,
      metalness: 0.1
    });
    this.clayMesh = new THREE.Mesh(latheGeo, clayMat);
    this.clayMesh.castShadow = true;
    this.clayMesh.receiveShadow = true;
    this.group.add(this.clayMesh);

    // Decorative golden rim
    const ringGeo = new THREE.TorusGeometry(1.18, 0.04, 16, 32);
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      metalness: 0.8,
      roughness: 0.3
    });
    const ringMesh = new THREE.Mesh(ringGeo, goldMat);
    ringMesh.rotation.x = Math.PI / 2;
    ringMesh.position.y = 0.67;
    this.group.add(ringMesh);

    // Golden Ghee / Mustard Oil surface
    const oilGeo = new THREE.CircleGeometry(0.85, 32);
    const oilMat = new THREE.MeshStandardMaterial({
      color: 0xdca832,
      roughness: 0.1,
      metalness: 0.5,
      transparent: true,
      opacity: 0.9
    });
    const oilMesh = new THREE.Mesh(oilGeo, oilMat);
    oilMesh.rotation.x = -Math.PI / 2;
    oilMesh.position.y = 0.45;
    this.group.add(oilMesh);

    // Cotton Wick
    const wickGeo = new THREE.CylinderGeometry(0.04, 0.05, 0.35, 12);
    const wickMat = new THREE.MeshStandardMaterial({
      color: 0x221c16,
      roughness: 0.9
    });
    const wickMesh = new THREE.Mesh(wickGeo, wickMat);
    wickMesh.position.set(0, 0.55, 0);
    wickMesh.rotation.z = 0.1;
    this.group.add(wickMesh);

    // Position entire diya on courtyard floor
    this.group.position.set(0, 0, 0);
  }

  createFlame() {
    this.flameGroup.position.set(0, 0.7, 0);
    this.flameGroup.scale.set(0.001, 0.001, 0.001); // starts unlit

    // Inner core (bright lemon yellow / white)
    const innerGeo = new THREE.ConeGeometry(0.12, 0.45, 16);
    innerGeo.translate(0, 0.22, 0);
    const innerMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending
    });
    this.innerFlame = new THREE.Mesh(innerGeo, innerMat);
    this.flameGroup.add(this.innerFlame);

    // Outer flame teardrop (radiant gold / orange)
    const outerGeo = new THREE.ConeGeometry(0.24, 0.65, 16);
    outerGeo.translate(0, 0.3, 0);
    const outerMat = new THREE.MeshBasicMaterial({
      color: 0xffaa22,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending
    });
    this.outerFlame = new THREE.Mesh(outerGeo, outerMat);
    this.flameGroup.add(this.outerFlame);

    // Flame Corona / Aura Glow
    const haloGeo = new THREE.SphereGeometry(0.55, 16, 16);
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0xff6600,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending
    });
    this.haloFlame = new THREE.Mesh(haloGeo, haloMat);
    this.haloFlame.position.y = 0.3;
    this.flameGroup.add(this.haloFlame);

    // Dynamic Flickering Point Light
    this.light = new THREE.PointLight(0xff9933, 0, 16, 1.2);
    this.light.position.set(0, 0.85, 0);
    this.light.castShadow = true;
    this.light.shadow.bias = -0.002;
    this.flameGroup.add(this.light);

    this.group.add(this.flameGroup);
  }

  createEmbers() {
    const emberCount = 60;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(emberCount * 3);
    const velocities = new Float32Array(emberCount * 3);
    const scales = new Float32Array(emberCount);

    for (let i = 0; i < emberCount; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 0.2;
      pos[i * 3 + 1] = 0.7 + Math.random() * 0.2;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 0.2;

      velocities[i * 3] = (Math.random() - 0.5) * 0.15;
      velocities[i * 3 + 1] = 0.3 + Math.random() * 0.4;
      velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.15;

      scales[i] = Math.random();
    }

    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.emberVelocities = velocities;
    this.emberScales = scales;

    const mat = new THREE.PointsMaterial({
      color: 0xffaa33,
      size: 0.05,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending
    });

    this.emberSystem = new THREE.Points(geo, mat);
    this.group.add(this.emberSystem);
  }

  // Interactive 3D Hitbox for Direct Tap / Click on the Diya Lamp
  createInteractiveHitbox() {
    const hitGeo = new THREE.SphereGeometry(1.2, 16, 16);
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    this.hitMesh = new THREE.Mesh(hitGeo, hitMat);
    this.hitMesh.position.set(0, 0.6, 0);
    this.hitMesh.userData = { type: 'diya', parent: this };
    this.group.add(this.hitMesh);
  }

  // Glowing 3D Beacon Indicator floating over the Diya's wick
  createBeacon() {
    this.beaconGroup = new THREE.Group();
    this.beaconGroup.position.set(0, 0.85, 0);

    // Pulsing glowing ring
    const ringGeo = new THREE.RingGeometry(0.2, 0.26, 32);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xffd700,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85
    });
    this.beaconRing = new THREE.Mesh(ringGeo, ringMat);
    this.beaconRing.rotation.x = -Math.PI / 2;
    this.beaconGroup.add(this.beaconRing);

    // Glowing flame spark icon inside ring
    const dotGeo = new THREE.SphereGeometry(0.08, 16, 16);
    const dotMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.95
    });
    this.beaconDot = new THREE.Mesh(dotGeo, dotMat);
    this.beaconDot.position.y = 0.05;
    this.beaconGroup.add(this.beaconDot);

    // Soft warm point glow
    this.beaconLight = new THREE.PointLight(0xffa500, 1.2, 3, 2);
    this.beaconGroup.add(this.beaconLight);

    this.group.add(this.beaconGroup);
  }

  lightUp() {
    this.isLit = true;
    if (this.beaconGroup) {
      this.beaconGroup.visible = false;
    }
  }

  update(delta) {
    this.time += delta;

    // Animate unlit beacon
    if (!this.isLit && this.beaconGroup) {
      this.beaconGroup.position.y = 0.85 + Math.sin(this.time * 3.5) * 0.05;
      const s = 1.0 + Math.sin(this.time * 5.0) * 0.18;
      this.beaconRing.scale.set(s, s, 1);
      this.beaconRing.material.opacity = 0.6 + Math.sin(this.time * 4.0) * 0.35;
      this.beaconLight.intensity = 0.8 + Math.sin(this.time * 6.0) * 0.5;
    }

    if (this.isLit) {
      // Smooth scale up flame when lit
      if (this.flameGroup.scale.x < 1.0) {
        const nextScale = Math.min(1.0, this.flameGroup.scale.x + delta * 2.2);
        this.flameGroup.scale.set(nextScale, nextScale, nextScale);
        this.light.intensity = nextScale * (5.5 + Math.sin(this.time * 12) * 0.8);
        this.emberSystem.material.opacity = nextScale * 0.85;
      } else {
        // Organic flame flicker
        const flicker1 = Math.sin(this.time * 14) * 0.08;
        const flicker2 = Math.cos(this.time * 23) * 0.06;
        const flicker3 = Math.sin(this.time * 31) * 0.04;
        const totalFlicker = flicker1 + flicker2 + flicker3;

        this.flameGroup.scale.set(1 + totalFlicker * 0.5, 1 + totalFlicker, 1 + totalFlicker * 0.5);
        this.flameGroup.rotation.z = Math.sin(this.time * 6) * 0.06;
        this.flameGroup.rotation.x = Math.cos(this.time * 7) * 0.05;

        this.light.intensity = 5.2 + (flicker1 + flicker2) * 4.5;
        this.light.color.setHSL(0.08 + flicker3 * 0.02, 0.95, 0.6);
      }

      // Update Rising Embers
      const positions = this.emberSystem.geometry.attributes.position.array;
      for (let i = 0; i < positions.length / 3; i++) {
        positions[i * 3 + 1] += this.emberVelocities[i * 3 + 1] * delta;
        positions[i * 3] += Math.sin(this.time * 4 + i) * 0.1 * delta;
        positions[i * 3 + 2] += Math.cos(this.time * 4 + i) * 0.1 * delta;

        if (positions[i * 3 + 1] > 2.2) {
          positions[i * 3] = (Math.random() - 0.5) * 0.2;
          positions[i * 3 + 1] = 0.75;
          positions[i * 3 + 2] = (Math.random() - 0.5) * 0.2;
        }
      }
      this.emberSystem.geometry.attributes.position.needsUpdate = true;
    }
  }
}

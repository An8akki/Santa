import * as THREE from 'three';

export class SkyLantern {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.isReleased = false;
    this.time = 0;
    this.verticalVelocity = 0;
    this.swayAngle = 0;

    this.createModel();
    this.createInteractiveHitbox();
    this.createBeacon();

    this.scene.add(this.group);
  }

  createModel() {
    // Octagonal / Rounded Lantern Body
    const bodyGeo = new THREE.CylinderGeometry(0.45, 0.35, 1.1, 8, 1, false);
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0xffaa44,
      emissive: 0xff7711,
      emissiveIntensity: 0.85,
      roughness: 0.4,
      metalness: 0.1,
      transparent: true,
      opacity: 0.92
    });
    const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
    bodyMesh.castShadow = true;
    this.group.add(bodyMesh);

    // Top paper rim & ring
    const topCapGeo = new THREE.TorusGeometry(0.45, 0.04, 8, 16);
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      metalness: 0.8,
      roughness: 0.3
    });
    const topCap = new THREE.Mesh(topCapGeo, goldMat);
    topCap.rotation.x = Math.PI / 2;
    topCap.position.y = 0.55;
    this.group.add(topCap);

    // Bottom paper rim
    const bottomCapGeo = new THREE.TorusGeometry(0.35, 0.04, 8, 16);
    const bottomCap = new THREE.Mesh(bottomCapGeo, goldMat);
    bottomCap.rotation.x = Math.PI / 2;
    bottomCap.position.y = -0.55;
    this.group.add(bottomCap);

    // Dangling Golden Tassels
    const tasselCount = 8;
    for (let i = 0; i < tasselCount; i++) {
      const angle = (i / tasselCount) * Math.PI * 2;
      const x = Math.cos(angle) * 0.35;
      const z = Math.sin(angle) * 0.35;

      const tasselGeo = new THREE.CylinderGeometry(0.015, 0.03, 0.45, 4);
      const tasselMat = new THREE.MeshStandardMaterial({
        color: 0xe67e22,
        roughness: 0.6
      });
      const tassel = new THREE.Mesh(tasselGeo, tasselMat);
      tassel.position.set(x, -0.75, z);
      this.group.add(tassel);
    }

    // Inner Glowing Core (Simulating candle/oil flame inside lantern)
    const coreGeo = new THREE.SphereGeometry(0.18, 12, 12);
    const coreMat = new THREE.MeshBasicMaterial({
      color: 0xffffee,
      transparent: true,
      opacity: 0.95
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    coreMesh.position.y = -0.15;
    this.group.add(coreMesh);

    // Warm Lantern Light
    this.light = new THREE.PointLight(0xffa500, 3.2, 14, 1.4);
    this.light.position.y = -0.1;
    this.group.add(this.light);

    // Initial resting position next to the courtyard
    this.group.position.set(1.6, 1.1, 0.8);
    this.group.rotation.y = 0.3;
  }

  createInteractiveHitbox() {
    const hitGeo = new THREE.SphereGeometry(0.85, 12, 12);
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    this.hitMesh = new THREE.Mesh(hitGeo, hitMat);
    this.hitMesh.userData = { type: 'lantern', parent: this };
    this.group.add(this.hitMesh);
  }

  createBeacon() {
    this.beaconGroup = new THREE.Group();
    this.beaconGroup.position.set(0, 0.9, 0);

    const ringGeo = new THREE.RingGeometry(0.2, 0.25, 24);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xffd700,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85
    });
    this.beaconRing = new THREE.Mesh(ringGeo, ringMat);
    this.beaconRing.rotation.x = -Math.PI / 2;
    this.beaconGroup.add(this.beaconRing);

    this.group.add(this.beaconGroup);
  }

  release() {
    this.isReleased = true;
    this.verticalVelocity = 0.25;
    if (this.beaconGroup) {
      this.beaconGroup.visible = false;
    }
  }

  update(delta) {
    this.time += delta;

    if (!this.isReleased) {
      // Gentle idle hovering / breathing
      this.group.position.y = 1.1 + Math.sin(this.time * 2.2) * 0.05;
      this.group.rotation.z = Math.sin(this.time * 1.5) * 0.03;
      this.light.intensity = 2.8 + Math.sin(this.time * 8) * 0.4;

      if (this.beaconGroup) {
        this.beaconGroup.position.y = 0.9 + Math.sin(this.time * 3) * 0.04;
        const s = 1.0 + Math.sin(this.time * 4) * 0.15;
        this.beaconRing.scale.set(s, s, 1);
      }
    } else {
      // Accelerate gently upwards into the sky
      this.verticalVelocity = Math.min(2.5, this.verticalVelocity + delta * 0.4);
      this.group.position.y += this.verticalVelocity * delta;

      // Gentle lateral drifting in the night breeze
      this.group.position.x += Math.sin(this.time * 0.8) * 0.4 * delta;
      this.group.position.z += Math.cos(this.time * 0.6) * 0.3 * delta;

      // Realistic sway
      this.group.rotation.z = Math.sin(this.time * 2) * 0.08;
      this.group.rotation.x = Math.cos(this.time * 1.8) * 0.07;
      this.group.rotation.y += delta * 0.2;

      this.light.intensity = 3.2 + Math.sin(this.time * 10) * 0.5;
    }
  }
}

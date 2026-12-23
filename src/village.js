import * as THREE from 'three';
import { getSnowGroundHeight } from './snowWorld.js';

function createWarmHaloTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,244,200,0.95)');
  g.addColorStop(0.25, 'rgba(255,196,95,0.48)');
  g.addColorStop(0.6, 'rgba(255,150,50,0.12)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(canvas);
}

function createMoravianStar(colorHex = 0xffe49c, scale = 1.0) {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.0,
    roughness: 0.25,
    metalness: 0.3
  });

  // 3 intersecting octahedrons/spikes form a rich 3D glowing star
  const spikeGeo = new THREE.ConeGeometry(0.11 * scale, 0.42 * scale, 4);
  const dirs = [
    [0, 1, 0], [0, -1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]
  ];
  dirs.forEach(([x, y, z]) => {
    const m = new THREE.Mesh(spikeGeo, mat);
    m.position.set(x * 0.19 * scale, y * 0.19 * scale, z * 0.19 * scale);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(x, y, z));
    group.add(m);
  });

  // Smaller diagonal tips
  const smallGeo = new THREE.ConeGeometry(0.07 * scale, 0.28 * scale, 4);
  for (let sx of [-1, 1]) {
    for (let sy of [-1, 1]) {
      for (let sz of [-1, 1]) {
        const v = new THREE.Vector3(sx, sy, sz).normalize();
        const m = new THREE.Mesh(smallGeo, mat);
        m.position.copy(v).multiplyScalar(0.13 * scale);
        m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v);
        group.add(m);
      }
    }
  }

  return { group, mat };
}

function createChristmasWreath(scale = 1.0) {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.32 * scale, 0.095 * scale, 8, 18),
    new THREE.MeshStandardMaterial({ color: 0x164a2e, roughness: 0.85 })
  );
  g.add(ring);

  const bowMat = new THREE.MeshStandardMaterial({ color: 0xc9182b, roughness: 0.45, metalness: 0.15 });
  const bowLeft = new THREE.Mesh(new THREE.SphereGeometry(0.09 * scale, 8, 8), bowMat);
  bowLeft.scale.set(1.3, 0.85, 0.6);
  bowLeft.position.set(-0.08 * scale, 0.3 * scale, 0.08 * scale);
  const bowRight = bowLeft.clone();
  bowRight.position.x = 0.08 * scale;
  g.add(bowLeft, bowRight);

  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf7c948, metalness: 0.7, roughness: 0.3 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const berry = new THREE.Mesh(new THREE.SphereGeometry(0.045 * scale, 6, 6), i % 2 === 0 ? bowMat : goldMat);
    berry.position.set(Math.cos(a) * 0.32 * scale, Math.sin(a) * 0.32 * scale, 0.09 * scale);
    g.add(berry);
  }
  return g;
}

export class ChristmasVillage {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.houses = [];
    this.lampposts = [];
    this.smokePuffs = [];
    this.twinkleBulbs = [];
    this.hangingStars = [];
    this.haloTex = createWarmHaloTexture();
    this.time = 0;

    this.buildHouses();
    this.buildLampposts();
    this.buildFencesAndMiniTrees();
    this.scene.add(this.group);
  }

  buildHouses() {
    // 7 cozy Alpine Christmas cottages placed gracefully along the snowy path & plaza arc
    // Ordered closest-to-camera-back for pleasing sequential light-up!
    const layout = [
      { x: -7.8, z: 16.5, rot: 0.68, w: 4.8, d: 3.9, h: 3.1, wall: 0xf0e1cc, roof: 0x5c2c24, starColor: 0xffdf80 },
      { x: 8.1, z: 15.0, rot: -0.72, w: 4.5, d: 3.8, h: 3.0, wall: 0x8f342d, roof: 0x26323e, starColor: 0xffc76e },
      { x: -10.8, z: 7.4, rot: 0.95, w: 5.2, d: 4.1, h: 3.3, wall: 0x2b4e43, roof: 0x452c22, starColor: 0xfff0b3 },
      { x: 10.6, z: 6.2, rot: -0.96, w: 5.0, d: 4.0, h: 3.2, wall: 0xe6d2b8, roof: 0x692622, starColor: 0xff9b85 },
      { x: -12.6, z: -4.2, rot: 1.95, w: 5.4, d: 4.2, h: 3.5, wall: 0x6e3a2c, roof: 0x24303a, starColor: 0xffdc7a },
      { x: 12.8, z: -4.8, rot: -1.92, w: 5.2, d: 4.0, h: 3.4, wall: 0xd9cbb8, roof: 0x2c4238, starColor: 0x9ce3ff },
      { x: 0.2, z: -15.5, rot: 0.02, w: 6.2, d: 4.4, h: 3.8, wall: 0x7b2d26, roof: 0x222c38, starColor: 0xffe699 }
    ];

    layout.forEach((cfg, idx) => {
      const house = this.createCottage(cfg, idx);
      const y = getSnowGroundHeight(cfg.x, cfg.z);
      house.group.position.set(cfg.x, y - 0.1, cfg.z);
      house.group.rotation.y = cfg.rot;
      this.group.add(house.group);
      this.houses.push(house);
    });
  }

  createCottage(cfg, idx) {
    const { w, d, h, wall, roof, starColor } = cfg;
    const g = new THREE.Group();

    const windowMats = [];
    const bulbMats = [];
    const starRefs = [];

    // Stone foundation
    const baseMat = new THREE.MeshStandardMaterial({ color: 0x4b515c, roughness: 0.92 });
    const foundation = new THREE.Mesh(new THREE.BoxGeometry(w + 0.35, 0.55, d + 0.35), baseMat);
    foundation.position.y = 0.275;
    foundation.receiveShadow = true;
    foundation.castShadow = true;
    g.add(foundation);

    // Main walls
    const wallMat = new THREE.MeshStandardMaterial({ color: wall, roughness: 0.85, metalness: 0.02 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
    body.position.y = 0.55 + h / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    // Timber corner beams
    const beamMat = new THREE.MeshStandardMaterial({ color: 0x3b261b, roughness: 0.9 });
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const beam = new THREE.Mesh(new THREE.BoxGeometry(0.22, h + 0.1, 0.22), beamMat);
        beam.position.set(sx * (w / 2), 0.55 + h / 2, sz * (d / 2));
        g.add(beam);
      }
    }

    // Steep snow-blanketed gabled roof (prism extruded from triangle)
    const roofH = 2.55;
    const overhang = 0.55;
    const shape = new THREE.Shape();
    shape.moveTo(-(w / 2 + overhang), 0);
    shape.lineTo(0, roofH);
    shape.lineTo(w / 2 + overhang, 0);
    shape.closePath();

    const roofGeo = new THREE.ExtrudeGeometry(shape, { depth: d + overhang * 2, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08 });
    roofGeo.translate(0, 0, -(d + overhang * 2) / 2);
    const roofMesh = new THREE.Mesh(roofGeo, new THREE.MeshStandardMaterial({ color: roof, roughness: 0.82 }));
    roofMesh.position.y = 0.55 + h - 0.12;
    roofMesh.castShadow = true;
    g.add(roofMesh);

    // Thick white snow blanket hugging the roof slopes
    const slopeLen = Math.hypot(w / 2 + overhang + 0.1, roofH);
    const slopeAngle = Math.atan2(roofH, w / 2 + overhang + 0.1);
    const snowMat = new THREE.MeshStandardMaterial({ color: 0xedf4fc, roughness: 0.65, metalness: 0.05 });

    for (const side of [-1, 1]) {
      const snowSlab = new THREE.Mesh(new THREE.BoxGeometry(slopeLen + 0.18, 0.26, d + overhang * 2 + 0.22), snowMat);
      snowSlab.position.set(
        side * (w / 4 + overhang * 0.45),
        0.55 + h + roofH * 0.48 + 0.05,
        0
      );
      snowSlab.rotation.z = -side * slopeAngle;
      snowSlab.castShadow = true;
      snowSlab.receiveShadow = true;
      g.add(snowSlab);
    }

    // Glistening icicles hanging along front eave
    const icicleMat = new THREE.MeshStandardMaterial({
      color: 0xdff2ff,
      roughness: 0.15,
      metalness: 0.2,
      transparent: true,
      opacity: 0.78
    });
    for (let ix = -w / 2 - 0.35; ix <= w / 2 + 0.35; ix += 0.55) {
      const ilen = 0.22 + Math.random() * 0.32;
      const icicle = new THREE.Mesh(new THREE.ConeGeometry(0.04, ilen, 5), icicleMat);
      icicle.rotation.x = Math.PI;
      icicle.position.set(ix, 0.55 + h - 0.1 - ilen / 2, d / 2 + overhang);
      g.add(icicle);
    }

    // Stone Chimney + soft drifting smoke puffs
    const chim = new THREE.Mesh(new THREE.BoxGeometry(0.78, 2.3, 0.78), baseMat);
    chim.position.set(w * 0.28, 0.55 + h + roofH * 0.62, -d * 0.15);
    chim.castShadow = true;
    g.add(chim);

    const chimSnow = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.16, 0.9), snowMat);
    chimSnow.position.set(chim.position.x, chim.position.y + 1.18, chim.position.z);
    g.add(chimSnow);

    for (let s = 0; s < 5; s++) {
      const puff = new THREE.Mesh(
        new THREE.SphereGeometry(0.24 + s * 0.08, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xcfdceb, transparent: true, opacity: 0.0, depthWrite: false })
      );
      puff.position.set(chim.position.x, chim.position.y + 1.5 + s * 0.65, chim.position.z);
      g.add(puff);
      this.smokePuffs.push({
        mesh: puff,
        baseX: chim.position.x,
        baseY: chim.position.y + 1.4,
        baseZ: chim.position.z,
        phase: idx * 1.3 + s * 0.2,
        houseIdx: idx
      });
    }

    // Arched front door + Wreath + small glowing porch
    const door = new THREE.Mesh(
      new THREE.BoxGeometry(1.05, 1.85, 0.16),
      new THREE.MeshStandardMaterial({ color: 0x4b2416, roughness: 0.75 })
    );
    door.position.set(0, 0.55 + 0.92, d / 2 + 0.04);
    g.add(door);

    const wreath = createChristmasWreath(0.82);
    wreath.position.set(0, 0.55 + 1.32, d / 2 + 0.16);
    g.add(wreath);

    // Cozy windows (front, sides, attic) that start dark and switch on warmly!
    const addWindow = (x, y, z, rotY = 0, ww = 0.88, wh = 1.02) => {
      const wg = new THREE.Group();
      const paneMat = new THREE.MeshStandardMaterial({
        color: 0x161b24,
        emissive: new THREE.Color(0xffb85c),
        emissiveIntensity: 0.0,
        roughness: 0.2
      });
      windowMats.push(paneMat);

      const pane = new THREE.Mesh(new THREE.PlaneGeometry(ww, wh), paneMat);
      wg.add(pane);

      // Frame & cross mullions
      const frame = new THREE.Mesh(new THREE.BoxGeometry(ww + 0.18, wh + 0.18, 0.09), beamMat);
      frame.position.z = -0.05;
      wg.add(frame);

      const crossH = new THREE.Mesh(new THREE.BoxGeometry(ww, 0.06, 0.05), beamMat);
      const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.06, wh, 0.05), beamMat);
      crossH.position.z = 0.02;
      crossV.position.z = 0.02;
      wg.add(crossH, crossV);

      // Snow-topped windowsill
      const sill = new THREE.Mesh(new THREE.BoxGeometry(ww + 0.28, 0.12, 0.24), snowMat);
      sill.position.set(0, -wh / 2 - 0.06, 0.05);
      wg.add(sill);

      wg.position.set(x, y, z);
      wg.rotation.y = rotY;
      g.add(wg);
    };

    // Front ground windows
    addWindow(-w * 0.31, 0.55 + 1.45, d / 2 + 0.05, 0, 0.92, 1.05);
    addWindow(w * 0.31, 0.55 + 1.45, d / 2 + 0.05, 0, 0.92, 1.05);
    // Front attic gable window
    addWindow(0, 0.55 + h + 0.88, d / 2 + overhang - 0.42, 0, 0.72, 0.82);
    // Side windows
    addWindow(w / 2 + 0.05, 0.55 + 1.45, 0, Math.PI / 2, 0.95, 1.0);
    addWindow(-w / 2 - 0.05, 0.55 + 1.45, 0, -Math.PI / 2, 0.95, 1.0);
    // Back windows
    addWindow(-w * 0.26, 0.55 + 1.45, -d / 2 - 0.05, Math.PI, 0.85, 0.95);
    addWindow(w * 0.26, 0.55 + 1.45, -d / 2 - 0.05, Math.PI, 0.85, 0.95);

    // Colorful sagging fairy light strings along front gable & eaves
    const bulbPalette = [0xff4b5c, 0xffd166, 0x2ec4b6, 0x4ea8de, 0xff9f1c, 0x52b788];
    const bulbGeo = new THREE.SphereGeometry(0.085, 8, 8);

    const addLightString = (p1, p2, count, sag = 0.22) => {
      for (let i = 0; i <= count; i++) {
        const t = i / count;
        const pos = new THREE.Vector3().lerpVectors(p1, p2, t);
        pos.y -= Math.sin(t * Math.PI) * sag;
        const c = bulbPalette[(i + idx) % bulbPalette.length];
        const bMat = new THREE.MeshStandardMaterial({
          color: 0x222222,
          emissive: new THREE.Color(c),
          emissiveIntensity: 0.0,
          roughness: 0.2
        });
        const bulb = new THREE.Mesh(bulbGeo, bMat);
        bulb.position.copy(pos);
        g.add(bulb);
        bulbMats.push(bMat);
        this.twinkleBulbs.push({ mat: bMat, phase: Math.random() * Math.PI * 2, baseColor: c, houseIdx: idx });
      }
    };

    const eaveY = 0.55 + h - 0.06;
    const peakY = 0.55 + h + roofH - 0.02;
    const frontZ = d / 2 + overhang + 0.06;

    // Front gable triangle lights
    addLightString(new THREE.Vector3(-(w / 2 + overhang), eaveY, frontZ), new THREE.Vector3(0, peakY, frontZ), 9, 0.08);
    addLightString(new THREE.Vector3(0, peakY, frontZ), new THREE.Vector3(w / 2 + overhang, eaveY, frontZ), 9, 0.08);
    // Horizontal lower eave garland
    addLightString(new THREE.Vector3(-(w / 2 + overhang), eaveY - 0.12, frontZ), new THREE.Vector3(w / 2 + overhang, eaveY - 0.12, frontZ), 14, 0.28);
    // Side eaves
    addLightString(new THREE.Vector3(w / 2 + overhang, eaveY - 0.08, -d / 2 - overhang), new THREE.Vector3(w / 2 + overhang, eaveY - 0.08, frontZ), 10, 0.22);
    addLightString(new THREE.Vector3(-(w / 2 + overhang), eaveY - 0.08, -d / 2 - overhang), new THREE.Vector3(-(w / 2 + overhang), eaveY - 0.08, frontZ), 10, 0.22);

    // Glowing hanging 3D Moravian Christmas star under the peak!
    const mainStar = createMoravianStar(starColor, 1.3);
    mainStar.group.position.set(0, peakY - 1.1, frontZ + 0.28);
    g.add(mainStar.group);
    starRefs.push(mainStar);
    this.hangingStars.push({ group: mainStar.group, phase: idx * 1.1 });

    // Smaller porch star flanking doorway
    const sideStar = createMoravianStar(0xffe599, 0.72);
    sideStar.group.position.set(-w * 0.28, eaveY - 0.7, frontZ - 0.15);
    g.add(sideStar.group);
    starRefs.push(sideStar);
    this.hangingStars.push({ group: sideStar.group, phase: idx * 1.7 + 0.6 });

    // Warm cottage spill light (illuminates the snowy yard around the home when turned on!)
    const light = new THREE.PointLight(0xffb75e, 0, 18, 1.45);
    light.position.set(0, 2.3, d / 2 + 1.8);
    g.add(light);

    return {
      group: g,
      windowMats,
      bulbMats,
      starRefs,
      light,
      litAmount: 0, // animated 0 -> 1
      bulbProgress: 0 // animated 0 -> 1 (sequential ripple along string!)
    };
  }

  buildLampposts() {
    // Classic Victorian snowy lampposts along both sides of the winding path & around plaza
    const spots = [
      { x: -2.4, z: 22.5 }, { x: 4.1, z: 20.8 },
      { x: -2.7, z: 15.8 }, { x: 3.6, z: 13.6 },
      { x: -3.2, z: 9.2 },  { x: 2.8, z: 8.6 },
      { x: -6.8, z: 3.2 },  { x: 6.8, z: 3.2 },
      { x: -6.5, z: -4.2 }, { x: 6.5, z: -4.2 }
    ];

    const ironMat = new THREE.MeshStandardMaterial({ color: 0x1b222a, metalness: 0.72, roughness: 0.35 });
    const snowMat = new THREE.MeshStandardMaterial({ color: 0xedf4fc, roughness: 0.7 });

    spots.forEach(({ x, z }, i) => {
      const g = new THREE.Group();
      const y = getSnowGroundHeight(x, z);

      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.65, 8), ironMat);
      base.position.y = 0.325;
      g.add(base);

      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 3.1, 8), ironMat);
      pole.position.y = 2.15;
      pole.castShadow = true;
      g.add(pole);

      const glassMat = new THREE.MeshStandardMaterial({
        color: 0x333840,
        emissive: new THREE.Color(0xffc970),
        emissiveIntensity: 0.0,
        roughness: 0.15
      });
      const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.16, 0.48, 6), glassMat);
      lantern.position.y = 3.85;
      g.add(lantern);

      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.25, 6), ironMat);
      cap.position.y = 4.2;
      g.add(cap);

      const capSnow = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.15, 6), snowMat);
      capSnow.position.y = 4.28;
      g.add(capSnow);

      // Tiny festive wreath bow on pole
      const miniWreath = createChristmasWreath(0.42);
      miniWreath.position.set(0, 3.05, 0.11);
      g.add(miniWreath);

      const haloMat = new THREE.SpriteMaterial({
        map: this.haloTex,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const halo = new THREE.Sprite(haloMat);
      halo.scale.set(3.2, 3.2, 1);
      halo.position.y = 3.85;
      g.add(halo);

      const light = new THREE.PointLight(0xffc166, 0, 12, 1.5);
      light.position.y = 3.85;
      g.add(light);

      g.position.set(x, y - 0.05, z);
      this.group.add(g);
      this.lampposts.push({ glassMat, haloMat, light, litAmount: 0, idx: i });
    });
  }

  buildFencesAndMiniTrees() {
    // Low festive pine trees decorated with tiny glowing lights around plaza edges
    const pineMat = new THREE.MeshStandardMaterial({ color: 0x164234, roughness: 0.85 });
    const snowMat = new THREE.MeshStandardMaterial({ color: 0xedf4fc, roughness: 0.7 });
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3b261b, roughness: 0.95 });

    const miniSpots = [
      [-5.4, 18.2], [5.8, 17.5], [-5.2, 11.4], [5.2, 10.6],
      [-7.9, -0.5], [8.2, -0.8], [-4.5, -10.2], [4.6, -10.4]
    ];

    this.miniTrees = [];
    miniSpots.forEach(([x, z], i) => {
      const t = new THREE.Group();
      const y = getSnowGroundHeight(x, z);

      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.7, 6), trunkMat);
      trunk.position.y = 0.35;
      t.add(trunk);

      const tiers = [
        { y: 1.0, r: 0.95, h: 1.35 },
        { y: 1.8, r: 0.72, h: 1.15 },
        { y: 2.5, r: 0.48, h: 0.9 }
      ];
      tiers.forEach((tier) => {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(tier.r, tier.h, 8), pineMat);
        cone.position.y = tier.y;
        cone.castShadow = true;
        t.add(cone);

        const cap = new THREE.Mesh(new THREE.ConeGeometry(tier.r * 0.72, tier.h * 0.36, 8), snowMat);
        cap.position.y = tier.y + tier.h * 0.32;
        t.add(cap);
      });

      // Small glowing ornaments on mini pine
      const bulbColors = [0xffd166, 0xff4b5c, 0x4ea8de];
      for (let b = 0; b < 8; b++) {
        const a = (b / 8) * Math.PI * 2;
        const hRatio = b / 8;
        const rr = 0.82 * (1 - hRatio * 0.62);
        const by = 0.85 + hRatio * 1.7;
        const mat = new THREE.MeshStandardMaterial({
          color: bulbColors[b % bulbColors.length],
          emissive: bulbColors[b % bulbColors.length],
          emissiveIntensity: 0
        });
        const orb = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), mat);
        orb.position.set(Math.cos(a) * rr, by, Math.sin(a) * rr);
        t.add(orb);
        this.twinkleBulbs.push({ mat, phase: Math.random() * Math.PI * 2, baseColor: bulbColors[b % bulbColors.length], houseIdx: i % this.houses.length });
      }

      t.position.set(x, y - 0.05, z);
      this.group.add(t);
      this.miniTrees.push({ mesh: t, phase: i * 1.15 });
    });
  }

  update(delta) {
    this.time += delta;

    // Gentle sway on hanging Moravian stars
    this.hangingStars.forEach((s) => {
      s.group.rotation.z = Math.sin(this.time * 1.2 + s.phase) * 0.09;
      s.group.rotation.y += delta * 0.25;
    });

    // Gentle lively breeze sway on decorated mini pines
    if (this.miniTrees) {
      this.miniTrees.forEach((mt) => {
        mt.mesh.rotation.z = Math.sin(this.time * 1.35 + mt.phase) * 0.036;
        mt.mesh.rotation.x = Math.cos(this.time * 0.95 + mt.phase) * 0.02;
      });
    }

    // Update each house's windows (with cozy fireplace flicker), stars, and spill lights
    this.houses.forEach((h, hIdx) => {
      const amt = h.litAmount;
      h.windowMats.forEach((m, wIdx) => {
        const hearth = 1 + 0.09 * Math.sin(this.time * 4.2 + hIdx * 1.7 + wIdx * 2.3) + 0.05 * Math.cos(this.time * 7.1 + wIdx);
        m.emissiveIntensity = amt * 2.25 * hearth;
        m.color.setHex(amt > 0.1 ? 0xfff0cc : 0x121620);
      });
      h.starRefs.forEach((sr) => {
        sr.mat.emissiveIntensity = amt * (2.7 + Math.sin(this.time * 2.8 + hIdx) * 0.48);
      });
      h.light.intensity = amt * (12.8 + Math.sin(this.time * 3.1 + hIdx) * 0.9);
    });

    // Update twinkling fairy bulbs with lively chasing wave
    this.twinkleBulbs.forEach((tb, idx) => {
      const house = this.houses[tb.houseIdx];
      const prog = house ? house.bulbProgress : 0;
      const chase = Math.pow(0.5 + 0.5 * Math.sin(this.time * 4.6 - idx * 0.45 + tb.phase), 1.4);
      tb.mat.emissiveIntensity = prog * (1.2 + chase * 2.4);
    });

    // Update lampposts
    this.lampposts.forEach((lp) => {
      const fl = 0.94 + 0.06 * Math.sin(this.time * 5.2 + lp.idx * 2.1);
      lp.glassMat.emissiveIntensity = lp.litAmount * 2.8 * fl;
      lp.haloMat.opacity = lp.litAmount * 0.65 * fl;
      lp.light.intensity = lp.litAmount * 9.5 * fl;
    });

    // Gentle rising chimney smoke puffs
    this.smokePuffs.forEach((p) => {
      const h = this.houses[p.houseIdx];
      const visible = h ? h.litAmount : 0;
      const t = (this.time * 0.24 + p.phase) % 1;
      p.mesh.position.y = p.baseY + t * 3.6;
      p.mesh.position.x = p.baseX + Math.sin(t * Math.PI * 2 + p.phase) * 0.45 + t * 0.8;
      p.mesh.position.z = p.baseZ + Math.cos(t * 3 + p.phase) * 0.2;
      p.mesh.scale.setScalar(0.6 + t * 1.45);
      p.mesh.material.opacity = visible * Math.sin(t * Math.PI) * 0.28;
    });
  }
}


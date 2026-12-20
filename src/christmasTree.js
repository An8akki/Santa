import * as THREE from 'three';
import gsap from 'gsap';

function createStarBurstSpriteTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.translate(128, 128);

  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 110);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.22, 'rgba(255,232,140,0.9)');
  g.addColorStop(0.55, 'rgba(255,190,70,0.28)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, 110, 0, Math.PI * 2);
  ctx.fill();

  const spike = (rot, len, w, a) => {
    ctx.save();
    ctx.rotate(rot);
    const sg = ctx.createLinearGradient(0, -len, 0, len);
    sg.addColorStop(0, 'rgba(255,255,255,0)');
    sg.addColorStop(0.5, `rgba(255,244,190,${a})`);
    sg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.moveTo(0, -len);
    ctx.quadraticCurveTo(w, 0, 0, len);
    ctx.quadraticCurveTo(-w, 0, 0, -len);
    ctx.fill();
    ctx.restore();
  };
  spike(0, 124, 6, 0.95);
  spike(Math.PI / 2, 124, 6, 0.95);
  spike(Math.PI / 4, 80, 4, 0.65);
  spike(-Math.PI / 4, 80, 4, 0.65);
  return new THREE.CanvasTexture(canvas);
}

function createCandyCaneTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 64, 64);
  ctx.strokeStyle = '#d11d2f';
  ctx.lineWidth = 14;
  for (let i = -64; i < 128; i += 28) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 64, 64);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 5);
  return tex;
}

export class ChristmasTree {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.fairyLights = [];
    this.giftMeshes = [];
    this.giftHitMeshes = [];
    this.bollardMats = [];
    this.time = 0;

    this.lightProgress = 0.0; // 0 -> 1 climbs bottom-to-top!
    this.starIgnite = 0.0;    // 0 -> 1 top star ignition!

    this.createPlazaBase();
    this.createCandyCanes();
    this.createTreeFoliage();
    this.createGarlands();
    this.createOrnaments();
    this.createFairyLights();
    this.createStarTopper();
    this.createGifts();

    this.scene.add(this.group);
  }

  createPlazaBase() {
    // Low circular stone & snow plaza rim framing the tree
    const baseRing = new THREE.Mesh(
      new THREE.CylinderGeometry(5.8, 6.2, 0.22, 32),
      new THREE.MeshStandardMaterial({ color: 0xdce7f3, roughness: 0.72, metalness: 0.05 })
    );
    baseRing.position.y = 0.11;
    baseRing.receiveShadow = true;
    this.group.add(baseRing);

    const innerPad = new THREE.Mesh(
      new THREE.CylinderGeometry(5.2, 5.2, 0.24, 32),
      new THREE.MeshStandardMaterial({ color: 0x4d5665, roughness: 0.85 })
    );
    innerPad.position.y = 0.12;
    innerPad.receiveShadow = true;
    this.group.add(innerPad);

    // Tree skirt snow mound under gifts
    const mound = new THREE.Mesh(
      new THREE.CylinderGeometry(2.6, 4.3, 0.36, 28),
      new THREE.MeshStandardMaterial({ color: 0xf0f6ff, roughness: 0.65 })
    );
    mound.position.y = 0.24;
    mound.receiveShadow = true;
    this.group.add(mound);

    // Warm golden edge bollards around the circular plaza
    const count = 12;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const r = 5.65;
      const bGroup = new THREE.Group();
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.1, 0.55, 8),
        new THREE.MeshStandardMaterial({ color: 0x1e242d, metalness: 0.7, roughness: 0.35 })
      );
      post.position.y = 0.42;
      const capMat = new THREE.MeshStandardMaterial({
        color: 0x3a3228,
        emissive: 0xffc66e,
        emissiveIntensity: 0
      });
      this.bollardMats.push(capMat);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), capMat);
      cap.position.y = 0.74;
      bGroup.add(post, cap);
      bGroup.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
      this.group.add(bGroup);
    }

    // Main warm tree floodlights that illuminate the gifts & lower boughs when tree lights up
    this.treeWarmLight = new THREE.PointLight(0xffcb78, 0, 26, 1.3);
    this.treeWarmLight.position.set(0, 4.2, 1.5);
    this.treeWarmLight.castShadow = true;
    this.group.add(this.treeWarmLight);

    this.giftFillLight = new THREE.PointLight(0xffdfa8, 0, 16, 1.4);
    this.giftFillLight.position.set(0, 2.2, 4.2);
    this.group.add(this.giftFillLight);

    this.giftBackLight = new THREE.PointLight(0xaad4ff, 0, 16, 1.4);
    this.giftBackLight.position.set(-2.5, 2.6, -4.0);
    this.group.add(this.giftBackLight);
  }

  createCandyCanes() {
    const tex = createCandyCaneTexture();
    const caneMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.32, metalness: 0.1 });
    const count = 8;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + Math.PI / count;
      const r = 4.9;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0, 1.15, 0),
        new THREE.Vector3(0.08, 1.42, 0),
        new THREE.Vector3(0.28, 1.44, 0),
        new THREE.Vector3(0.38, 1.24, 0)
      ]);
      const cane = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.065, 8, false), caneMat);
      cane.position.set(Math.cos(a) * r, 0.18, Math.sin(a) * r);
      cane.rotation.y = -a + Math.PI / 2;
      cane.castShadow = true;
      this.group.add(cane);
    }
  }

  createTreeFoliage() {
    // Rich dark trunk
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.4, 0.58, 2.0, 10),
      new THREE.MeshStandardMaterial({ color: 0x3b2416, roughness: 0.95 })
    );
    trunk.position.y = 1.0;
    trunk.castShadow = true;
    this.group.add(trunk);

    const snowMat = new THREE.MeshStandardMaterial({ color: 0xeef5ff, roughness: 0.65, metalness: 0.04 });
    const tiers = 10;
    this.tierData = [];

    for (let i = 0; i < tiers; i++) {
      const t = i / (tiers - 1);
      const y = 1.85 + i * 0.72;
      const r = THREE.MathUtils.lerp(3.45, 0.68, Math.pow(t, 0.92));
      const h = THREE.MathUtils.lerp(1.9, 1.15, t);
      const greenShade = new THREE.Color().setHSL(0.38 + (i % 2) * 0.015, 0.58, 0.14 + t * 0.05);
      const boughMat = new THREE.MeshStandardMaterial({ color: greenShade, roughness: 0.82, metalness: 0.04 });

      // Sculpted slightly scalloped radial branches
      const geo = new THREE.ConeGeometry(r, h, 16, 2);
      const pos = geo.attributes.position;
      for (let v = 0; v < pos.count; v++) {
        const vx = pos.getX(v);
        const vy = pos.getY(v);
        const vz = pos.getZ(v);
        if (vy < 0) {
          const ang = Math.atan2(vz, vx);
          const scallop = 0.88 + 0.18 * Math.abs(Math.sin(ang * 4 + i * 0.9));
          pos.setX(v, vx * scallop);
          pos.setZ(v, vz * scallop);
          pos.setY(v, vy - 0.12 * (scallop - 0.88));
        }
      }
      geo.computeVertexNormals();

      const cone = new THREE.Mesh(geo, boughMat);
      cone.position.y = y;
      cone.rotation.y = i * 0.45;
      cone.castShadow = true;
      cone.receiveShadow = true;
      this.group.add(cone);

      // Soft snow-dusted fringe on each bough tier
      const snowCap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.68, h * 0.34, 14), snowMat);
      snowCap.position.y = y + h * 0.32;
      snowCap.rotation.y = i * 0.45 + 0.2;
      this.group.add(snowCap);

      this.tierData.push({ y, r, h, t });
    }
  }

  createGarlands() {
    // Shimmering gold spiral tinsel ribbon winding bottom to top
    const points = [];
    const turns = 5.5;
    const steps = 160;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const angle = t * turns * Math.PI * 2;
      const y = 1.45 + t * 7.25;
      const radius = THREE.MathUtils.lerp(3.22, 0.42, Math.pow(t, 0.92)) + Math.sin(angle * 7) * 0.06;
      const sag = -Math.abs(Math.sin(angle * 3.5)) * 0.1;
      points.push(new THREE.Vector3(Math.cos(angle) * radius, y + sag, Math.sin(angle) * radius));
    }

    const curve = new THREE.CatmullRomCurve3(points);
    this.garlandMat = new THREE.MeshStandardMaterial({
      color: 0xe6b446,
      emissive: 0xd49b2a,
      emissiveIntensity: 0.0,
      metalness: 0.92,
      roughness: 0.2
    });
    const garland = new THREE.Mesh(new THREE.TubeGeometry(curve, 180, 0.055, 6, false), this.garlandMat);
    this.group.add(garland);
  }

  createOrnaments() {
    const palette = [0xd62839, 0xf7c948, 0x2a9d8f, 0x277da1, 0xe8edf2, 0xea7317];
    const geo = new THREE.SphereGeometry(0.155, 14, 14);
    this.ornamentMats = palette.map(
      (c) => new THREE.MeshStandardMaterial({ color: c, metalness: 0.88, roughness: 0.16, emissive: c, emissiveIntensity: 0.0 })
    );

    const count = 72;
    for (let i = 0; i < count; i++) {
      const t = 0.04 + (i / count) * 0.88;
      const angle = i * 2.39996; // golden angle for lush even distribution
      const y = 1.45 + t * 7.15;
      const r = THREE.MathUtils.lerp(3.26, 0.56, Math.pow(t, 0.92)) * (0.94 + Math.random() * 0.09);
      const orb = new THREE.Mesh(geo, this.ornamentMats[i % this.ornamentMats.length]);
      orb.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
      orb.scale.setScalar(0.75 + Math.random() * 0.45);
      this.group.add(orb);
    }
  }

  createFairyLights() {
    // 260 twinkling bulbs arranged in a lush double spiral from base to star!
    const colors = [0xffdf7a, 0xff4d6d, 0x4cc9f0, 0x52b788, 0xff9f1c, 0xfff3d1];
    const bulbGeo = new THREE.SphereGeometry(0.088, 8, 8);
    const total = 260;

    for (let i = 0; i < total; i++) {
      const t = i / (total - 1);
      const arm = i % 2 === 0 ? 0 : Math.PI;
      const angle = t * Math.PI * 2 * 7.2 + arm;
      const y = 1.25 + t * 7.65;
      const r = THREE.MathUtils.lerp(3.45, 0.34, Math.pow(t, 0.92)) + (Math.random() - 0.5) * 0.14;

      const c = colors[i % colors.length];
      const mat = new THREE.MeshStandardMaterial({
        color: 0x262626,
        emissive: new THREE.Color(c),
        emissiveIntensity: 0.0,
        roughness: 0.15
      });

      const bulb = new THREE.Mesh(bulbGeo, mat);
      bulb.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
      this.group.add(bulb);

      this.fairyLights.push({
        mat,
        t,
        color: c,
        phase: Math.random() * Math.PI * 2,
        speed: 2.6 + Math.random() * 3.0
      });
    }
  }

  createStarTopper() {
    this.starGroup = new THREE.Group();
    this.starGroup.position.set(0, 9.6, 0);

    // Sculpted 3D 5-point Bethlehem Star (extruded star shape)
    const shape = new THREE.Shape();
    const outerR = 0.72;
    const innerR = 0.28;
    const points = 5;
    for (let i = 0; i < points * 2; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = (i / (points * 2)) * Math.PI * 2 + Math.PI / 2;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    shape.closePath();

    const starGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.18, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05 });
    starGeo.translate(0, 0, -0.09);

    this.topStarMat = new THREE.MeshStandardMaterial({
      color: 0xffe48c,
      emissive: 0xffd15c,
      emissiveIntensity: 0.0,
      metalness: 0.85,
      roughness: 0.15
    });
    const starMesh = new THREE.Mesh(starGeo, this.topStarMat);
    this.starGroup.add(starMesh);

    // Cross-star inner diamond
    const crossGeo = new THREE.OctahedronGeometry(0.32, 0);
    const cross = new THREE.Mesh(crossGeo, this.topStarMat);
    this.starGroup.add(cross);

    // Layered volumetric ray sprite
    this.topStarHaloMat = new THREE.SpriteMaterial({
      map: createStarBurstSpriteTexture(),
      color: 0xffeaa0,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    this.topStarHalo = new THREE.Sprite(this.topStarHaloMat);
    this.topStarHalo.scale.set(4.8, 4.8, 1);
    this.starGroup.add(this.topStarHalo);

    this.topStarLight = new THREE.PointLight(0xffe08a, 0, 32, 1.3);
    this.starGroup.add(this.topStarLight);

    this.group.add(this.starGroup);
  }

  createGifts() {
    // 26 richly wrapped gift boxes surrounding the base of the tree!
    const boxColors = [0xc9182b, 0x1b6b45, 0x265c9e, 0xd8a232, 0x7b2cbf, 0xe8e1d5, 0xe05780, 0x118ab2];
    const ribbonColors = [0xffd166, 0xfff8e7, 0xc9182b, 0x52b788, 0xf77f00];
    const giftBlessings = [
      'Courage for every new step ✨',
      'Joy that lingers all year long 🎄',
      'Peace in your heart & home 🕊️',
      'Bold dreams coming true in 2027 🌟',
      'Endless laughter & warm memories ❤️',
      'Strength to shine even brighter 💫',
      'Good health & sweet surprises 🎁',
      'Kindness returned tenfold to you ❄️'
    ];

    const count = 26;
    for (let i = 0; i < count; i++) {
      const ring = i < 14 ? 0 : 1;
      const idxInRing = ring === 0 ? i : i - 14;
      const totalInRing = ring === 0 ? 14 : 12;
      const angle = (idxInRing / totalInRing) * Math.PI * 2 + ring * 0.25 + (Math.random() - 0.5) * 0.14;
      const dist = ring === 0 ? 2.15 + Math.random() * 0.6 : 3.35 + Math.random() * 0.7;

      const w = 0.52 + Math.random() * 0.58;
      const h = 0.38 + Math.random() * 0.68;
      const d = 0.52 + Math.random() * 0.55;

      const boxCol = boxColors[i % boxColors.length];
      const ribCol = ribbonColors[(i * 2 + 1) % ribbonColors.length];

      const gg = new THREE.Group();
      const boxMat = new THREE.MeshStandardMaterial({ color: boxCol, roughness: 0.42, metalness: 0.22 });
      const ribMat = new THREE.MeshStandardMaterial({ color: ribCol, roughness: 0.28, metalness: 0.68 });

      const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), boxMat);
      body.position.y = h / 2;
      body.castShadow = true;
      body.receiveShadow = true;
      gg.add(body);

      // Lid slightly wider
      const lid = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, 0.11, d + 0.06), boxMat);
      lid.position.y = h - 0.02;
      lid.castShadow = true;
      gg.add(lid);

      // Cross ribbons
      const r1 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, h + 0.06, 0.09), ribMat);
      r1.position.y = h / 2;
      const r2 = new THREE.Mesh(new THREE.BoxGeometry(0.09, h + 0.06, d + 0.08), ribMat);
      r2.position.y = h / 2;
      gg.add(r1, r2);

      // Sculpted bow loops on top
      for (let b = 0; b < 4; b++) {
        const ba = (b / 4) * Math.PI * 2;
        const loop = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.032, 6, 12), ribMat);
        loop.position.set(Math.cos(ba) * 0.09, h + 0.09, Math.sin(ba) * 0.09);
        loop.rotation.y = -ba;
        loop.rotation.z = 0.6;
        gg.add(loop);
      }

      const gx = Math.cos(angle) * dist;
      const gz = Math.sin(angle) * dist;
      const gy = 0.26;
      gg.position.set(gx, gy, gz);
      gg.rotation.y = angle + (Math.random() - 0.5) * 0.6;

      // Make body clickable for cheerful blessing popup!
      body.userData = {
        type: 'gift',
        index: i,
        blessing: giftBlessings[i % giftBlessings.length]
      };
      this.giftHitMeshes.push(body);

      this.group.add(gg);
      this.giftMeshes.push({ group: gg, baseY: gy, bouncing: false });
    }
  }

  bounceGift(index) {
    const g = this.giftMeshes[index];
    if (!g || g.bouncing) return;
    g.bouncing = true;
    gsap.timeline({ onComplete: () => { g.bouncing = false; } })
      .to(g.group.position, { y: g.baseY + 0.55, duration: 0.22, ease: 'power2.out' })
      .to(g.group.position, { y: g.baseY, duration: 0.38, ease: 'bounce.out' });
    gsap.fromTo(g.group.rotation, { z: 0 }, { z: 0.14, duration: 0.12, yoyo: true, repeat: 3 });
  }

  update(delta) {
    this.time += delta;

    const p = this.lightProgress;
    // Update fairy lights in a silky bottom-to-top spiral wave
    this.fairyLights.forEach((fl) => {
      const lit = THREE.MathUtils.clamp((p - fl.t) * 9.0, 0, 1);
      const twinkle = 0.72 + 0.38 * Math.sin(this.time * fl.speed + fl.phase);
      fl.mat.emissiveIntensity = lit * twinkle * 3.1;
    });

    // Garland & ornaments gently come alive with the tree
    this.garlandMat.emissiveIntensity = p * 0.85;
    this.ornamentMats.forEach((m, idx) => {
      m.emissiveIntensity = p * (0.28 + 0.14 * Math.sin(this.time * 2.2 + idx));
    });

    // Bollards around plaza ring
    this.bollardMats.forEach((m) => {
      m.emissiveIntensity = THREE.MathUtils.clamp(p * 2.6, 0, 2.6);
    });

    // Tree warm floodlights illuminating the gifts & snow around the base
    this.treeWarmLight.intensity = p * 22.0 + this.starIgnite * 8.0;
    this.giftFillLight.intensity = p * 12.0;
    this.giftBackLight.intensity = p * 7.5;

    // Top Bethlehem Star
    const si = this.starIgnite;
    const pulse = 0.9 + 0.15 * Math.sin(this.time * 2.8);
    this.starGroup.rotation.y = Math.sin(this.time * 0.6) * 0.25;
    this.topStarMat.emissiveIntensity = si * 4.2 * pulse;
    this.topStarHaloMat.opacity = si * 0.95;
    this.topStarHalo.scale.set(5.4 * pulse * (0.4 + 0.6 * si), 5.4 * pulse * (0.4 + 0.6 * si), 1);
    this.topStarLight.intensity = si * 24.0 * pulse;
  }
}


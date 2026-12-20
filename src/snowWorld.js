import * as THREE from 'three';

function createSoftGlowTexture(stops) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  stops.forEach(([pos, color]) => g.addColorStop(pos, color));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(canvas);
}

function createStarRayTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 512, 512);
  ctx.translate(256, 256);

  // Soft golden-white core bloom
  const core = ctx.createRadialGradient(0, 0, 0, 0, 0, 160);
  core.addColorStop(0, 'rgba(255,255,255,1)');
  core.addColorStop(0.14, 'rgba(255,244,200,0.9)');
  core.addColorStop(0.35, 'rgba(255,214,130,0.38)');
  core.addColorStop(0.7, 'rgba(180,210,255,0.08)');
  core.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(0, 0, 160, 0, Math.PI * 2);
  ctx.fill();

  // Sharp 4-point cross spikes + softer diagonal spikes
  const drawSpike = (angle, length, width, alpha) => {
    ctx.save();
    ctx.rotate(angle);
    const grad = ctx.createLinearGradient(0, -length, 0, length);
    grad.addColorStop(0, 'rgba(255,255,255,0)');
    grad.addColorStop(0.45, `rgba(255,245,210,${alpha})`);
    grad.addColorStop(0.5, `rgba(255,255,255,${Math.min(1, alpha * 1.3)})`);
    grad.addColorStop(0.55, `rgba(255,245,210,${alpha})`);
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, -length);
    ctx.quadraticCurveTo(width, 0, 0, length);
    ctx.quadraticCurveTo(-width, 0, 0, -length);
    ctx.fill();
    ctx.restore();
  };

  drawSpike(0, 250, 9, 0.9);
  drawSpike(Math.PI / 2, 250, 9, 0.9);
  drawSpike(Math.PI / 4, 155, 5, 0.55);
  drawSpike(-Math.PI / 4, 155, 5, 0.55);

  return new THREE.CanvasTexture(canvas);
}

function createSnowflakeTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 64, 64);

  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 28);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.35, 'rgba(240,248,255,0.88)');
  g.addColorStop(0.75, 'rgba(210,232,255,0.22)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);

  // Subtle crystalline 6-arm hint
  ctx.save();
  ctx.translate(32, 32);
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 6; i++) {
    ctx.rotate(Math.PI / 3);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -18);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(-4, -14);
    ctx.moveTo(0, -10);
    ctx.lineTo(4, -14);
    ctx.stroke();
  }
  ctx.restore();

  return new THREE.CanvasTexture(canvas);
}

function createSnowSparkleTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#dfe9f5';
  ctx.fillRect(0, 0, 512, 512);

  // Soft snow drift shading
  for (let i = 0; i < 180; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 18 + Math.random() * 55;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const bright = Math.random() > 0.45;
    g.addColorStop(0, bright ? 'rgba(255,255,255,0.28)' : 'rgba(180,200,228,0.18)');
    g.addColorStop(1, 'rgba(220,234,248,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine icy glitter specks
  for (let i = 0; i < 900; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    ctx.fillStyle = `rgba(255,255,255,${0.4 + Math.random() * 0.6})`;
    ctx.fillRect(x, y, 1.5, 1.5);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 14);
  return tex;
}

export function getSnowGroundHeight(x, z) {
  const distFromCenter = Math.hypot(x, z);
  // Keep central tree plaza flat (radius ~8m)
  const plazaMask = THREE.MathUtils.smoothstep(distFromCenter, 7.5, 14);
  // Keep winding approach path fairly flat
  const pathCenterX = Math.sin(z * 0.14) * 1.6;
  const distFromPath = Math.abs(x - pathCenterX);
  const pathMask = (z > 0 && z < 32) ? THREE.MathUtils.smoothstep(distFromPath, 2.5, 6.2) : 1.0;

  const mask = plazaMask * pathMask;
  const hills =
    Math.sin(x * 0.08) * Math.cos(z * 0.07) * 1.15 +
    Math.sin(x * 0.18 + 1.2) * Math.sin(z * 0.15) * 0.35 +
    Math.pow(Math.max(0, distFromCenter - 26) * 0.08, 1.6) * 1.4;

  return hills * mask;
}

export class SnowWorld {
  constructor(scene) {
    this.scene = scene;
    this.time = 0;
    this.snowIntensity = 1.0;
    this.starStrength = 0.0; // animated from 0 -> 1+
    this.worldLightFactor = 0.0; // 0 = pitch black, 1 = full luminous Christmas night

    this.createSkyDome();
    this.createAurora();
    this.createStarfield();
    this.createMoon();
    this.createFirstStar();
    this.createLightWave();
    this.createSnowTerrain();
    this.createWindingPath();
    this.createDistantMountains();
    this.createBorderForest();
    this.createSnowfall();
    this.createSnowGlintParticles();
  }

  createSkyDome() {
    const geo = new THREE.SphereGeometry(140, 48, 32);
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uReveal: { value: 0.0 },
        uTime: { value: 0.0 }
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uReveal;
        varying vec3 vWorldPos;
        void main() {
          float h = clamp(normalize(vWorldPos).y, 0.0, 1.0);
          // Pitch black starting sky
          vec3 darkBot = vec3(0.002, 0.004, 0.01);
          vec3 darkTop = vec3(0.001, 0.001, 0.004);
          vec3 darkSky = mix(darkBot, darkTop, pow(h, 0.7));

          // Luminous winter midnight-indigo with warm village bounce on horizon
          vec3 litBot = vec3(0.11, 0.14, 0.25);
          vec3 litMid = vec3(0.035, 0.07, 0.18);
          vec3 litTop = vec3(0.012, 0.025, 0.08);
          vec3 litSky = mix(litBot, litMid, smoothstep(0.0, 0.3, h));
          litSky = mix(litSky, litTop, smoothstep(0.28, 0.9, h));

          vec3 col = mix(darkSky, litSky, uReveal);
          gl_FragColor = vec4(col, 1.0);
        }
      `
    });
    this.skyDome = new THREE.Mesh(geo, this.skyMat);
    this.scene.add(this.skyDome);
  }

  createAurora() {
    // Graceful northern-lights ribbon curving behind the village
    const geo = new THREE.PlaneGeometry(170, 32, 96, 16);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const curve = Math.sin(x * 0.045) * 14 + Math.cos(x * 0.02) * 8;
      pos.setZ(i, curve);
      pos.setY(i, y + Math.sin(x * 0.05) * 3.5);
    }
    geo.computeVertexNormals();

    this.auroraMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0.0 },
        uOpacity: { value: 0.0 }
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uOpacity;
        varying vec2 vUv;
        void main() {
          float wave1 = sin(vUv.x * 16.0 + uTime * 0.28) * 0.5 + 0.5;
          float wave2 = sin(vUv.x * 31.0 - uTime * 0.19) * 0.5 + 0.5;
          float curtain = pow(wave1 * 0.6 + wave2 * 0.4, 2.0);
          float vert = smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.35, vUv.y);
          float horiz = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x);
          float alpha = curtain * vert * horiz * uOpacity * 0.45;
          vec3 emerald = vec3(0.18, 0.95, 0.68);
          vec3 cyan = vec3(0.18, 0.62, 1.0);
          vec3 violet = vec3(0.62, 0.28, 0.95);
          vec3 col = mix(emerald, cyan, smoothstep(0.15, 0.65, vUv.y));
          col = mix(col, violet, smoothstep(0.65, 1.0, vUv.y));
          gl_FragColor = vec4(col, alpha);
        }
      `
    });
    this.aurora = new THREE.Mesh(geo, this.auroraMat);
    this.aurora.position.set(0, 38, -72);
    this.aurora.rotation.x = 0.22;
    this.scene.add(this.aurora);
  }

  createStarfield() {
    const count = 2200;
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const baseColors = new Float32Array(count * 3);
    const phases = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const u = Math.random();
      const v = Math.random();
      const theta = u * Math.PI * 2;
      const phi = Math.acos(v);
      const r = 95 + Math.random() * 25;

      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = Math.abs(r * Math.cos(phi)) + 4.0;
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

      const tint = Math.random();
      const c = tint > 0.72 ? new THREE.Color(0xffe9b5) : tint > 0.35 ? new THREE.Color(0xffffff) : new THREE.Color(0xc8deff);
      const bright = 0.55 + Math.random() * 0.45;
      baseColors[i * 3] = c.r * bright;
      baseColors[i * 3 + 1] = c.g * bright;
      baseColors[i * 3 + 2] = c.b * bright;
      colors[i * 3] = 0;
      colors[i * 3 + 1] = 0;
      colors[i * 3 + 2] = 0;
      phases[i] = Math.random() * Math.PI * 2;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    this.starBaseColors = baseColors;
    this.starPhases = phases;

    const tex = createSoftGlowTexture([
      [0, 'rgba(255,255,255,1)'],
      [0.35, 'rgba(255,255,255,0.65)'],
      [1, 'rgba(255,255,255,0)']
    ]);

    this.starMat = new THREE.PointsMaterial({
      size: 0.95,
      map: tex,
      transparent: true,
      opacity: 0.0,
      vertexColors: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false
    });

    this.stars = new THREE.Points(geo, this.starMat);
    this.scene.add(this.stars);
  }

  createMoon() {
    this.moonGroup = new THREE.Group();
    this.moonGroup.position.set(16, 26, -68);

    const moonGeo = new THREE.SphereGeometry(5.6, 32, 32);
    this.moonMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(0xfff8e2),
      transparent: true,
      opacity: 0.0,
      fog: false
    });
    const moonDisc = new THREE.Mesh(moonGeo, this.moonMat);
    this.moonGroup.add(moonDisc);

    const haloTex = createSoftGlowTexture([
      [0, 'rgba(255,250,224,0.85)'],
      [0.25, 'rgba(215,232,255,0.42)'],
      [0.6, 'rgba(140,185,255,0.12)'],
      [1, 'rgba(0,0,0,0)']
    ]);
    this.moonHaloMat = new THREE.SpriteMaterial({
      map: haloTex,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false
    });
    const halo = new THREE.Sprite(this.moonHaloMat);
    halo.scale.set(34, 34, 1);
    this.moonGroup.add(halo);

    this.scene.add(this.moonGroup);
  }

  createFirstStar() {
    // The lone faint distant star that awakens in the pitch-black opening!
    this.firstStarGroup = new THREE.Group();
    this.firstStarGroup.position.set(0, 17.5, -42);

    const rayTex = createStarRayTexture();
    this.firstStarSpriteMat = new THREE.SpriteMaterial({
      map: rayTex,
      color: 0xfff3c4,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false
    });
    this.firstStarSprite = new THREE.Sprite(this.firstStarSpriteMat);
    this.firstStarSprite.scale.set(4.5, 4.5, 1);
    this.firstStarGroup.add(this.firstStarSprite);

    const coreGeo = new THREE.SphereGeometry(0.32, 16, 16);
    this.firstStarCoreMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.0,
      fog: false
    });
    this.firstStarCore = new THREE.Mesh(coreGeo, this.firstStarCoreMat);
    this.firstStarGroup.add(this.firstStarCore);

    // Clickable invisible hitbox so user can tap the star to begin!
    const hitGeo = new THREE.SphereGeometry(4.5, 12, 12);
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    this.starHitMesh = new THREE.Mesh(hitGeo, hitMat);
    this.starHitMesh.userData = { type: 'first_star' };
    this.firstStarGroup.add(this.starHitMesh);

    this.starPointLight = new THREE.PointLight(0xffe4a0, 0, 55, 1.4);
    this.firstStarGroup.add(this.starPointLight);

    this.scene.add(this.firstStarGroup);
  }

  createLightWave() {
    // Expanding golden ring that radiates outward from the center when the star ignites the village!
    const geo = new THREE.RingGeometry(0.5, 1.9, 64);
    this.waveMat = new THREE.MeshBasicMaterial({
      color: 0xffde88,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    this.waveRing = new THREE.Mesh(geo, this.waveMat);
    this.waveRing.rotation.x = -Math.PI / 2;
    this.waveRing.position.set(0, 0.35, 0);
    this.scene.add(this.waveRing);

    // Falling golden beam accurately aligned from the First Star down to the village tree crown
    const startPt = new THREE.Vector3(0, 17.5, -42);
    const endPt = new THREE.Vector3(0, 2.0, 0);
    const beamDir = new THREE.Vector3().subVectors(endPt, startPt);
    const beamLen = beamDir.length();
    const beamGeo = new THREE.CylinderGeometry(0.1, 1.85, beamLen, 16, 1, true);
    this.beamMat = new THREE.MeshBasicMaterial({
      color: 0xffe29a,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false
    });
    this.starBeam = new THREE.Mesh(beamGeo, this.beamMat);
    this.starBeam.position.copy(startPt).addScaledVector(beamDir, 0.5);
    this.starBeam.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), beamDir.clone().normalize());
    this.scene.add(this.starBeam);
  }

  createSnowTerrain() {
    const geo = new THREE.PlaneGeometry(180, 180, 96, 96);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      pos.setY(i, getSnowGroundHeight(x, z));
    }
    geo.computeVertexNormals();

    const snowTex = createSnowSparkleTexture();
    const mat = new THREE.MeshStandardMaterial({
      color: 0xdfe9f5,
      map: snowTex,
      roughness: 0.72,
      metalness: 0.08
    });

    this.terrain = new THREE.Mesh(geo, mat);
    this.terrain.receiveShadow = true;
    this.scene.add(this.terrain);
  }

  createWindingPath() {
    // Softly glowing stone path dusted in snow leading from camera start (z=26) to central tree plaza
    const stoneGeo = new THREE.CylinderGeometry(0.55, 0.65, 0.08, 7);
    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0x6f7c8e,
      roughness: 0.85,
      metalness: 0.1
    });

    for (let z = 8.2; z <= 26.5; z += 1.35) {
      const cx = Math.sin(z * 0.14) * 1.6;
      for (let side = -1; side <= 1; side += 2) {
        const stone = new THREE.Mesh(stoneGeo, stoneMat);
        const sx = cx + side * (0.55 + Math.random() * 0.35);
        const sz = z + (Math.random() - 0.5) * 0.35;
        const sy = getSnowGroundHeight(sx, sz) + 0.025;
        stone.position.set(sx, sy, sz);
        stone.scale.set(0.85 + Math.random() * 0.55, 1, 0.7 + Math.random() * 0.45);
        stone.rotation.y = Math.random() * Math.PI;
        stone.receiveShadow = true;
        this.scene.add(stone);
      }
    }
  }

  createDistantMountains() {
    // Snow-capped Alpine mountain silhouettes encircling the horizon
    const group = new THREE.Group();
    const mountainMat = new THREE.MeshStandardMaterial({
      color: 0x1c283e,
      roughness: 0.92,
      metalness: 0.05
    });
    const capMat = new THREE.MeshStandardMaterial({
      color: 0xc8daf0,
      roughness: 0.75,
      metalness: 0.05
    });

    const count = 24;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.12;
      const dist = 62 + Math.random() * 20;
      const h = 16 + Math.random() * 24;
      const r = 13 + Math.random() * 10;

      const mGroup = new THREE.Group();
      const mMesh = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), mountainMat);
      mMesh.position.y = h * 0.45;
      mGroup.add(mMesh);

      const capH = h * 0.4;
      const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.41, capH, 7), capMat);
      cap.position.y = h * 0.7;
      mGroup.add(cap);

      mGroup.position.set(Math.cos(angle) * dist, -1.0, Math.sin(angle) * dist);
      mGroup.rotation.y = Math.random() * Math.PI;
      group.add(mGroup);
    }
    this.scene.add(group);
  }

  createBorderForest() {
    // Clusters of snow-dusted pine trees framing the village & skyline
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3b2a1e, roughness: 0.95 });
    const pineMat = new THREE.MeshStandardMaterial({ color: 0x123229, roughness: 0.85 });
    const snowMat = new THREE.MeshStandardMaterial({ color: 0xe6effa, roughness: 0.7 });

    const treePositions = [];
    for (let i = 0; i < 68; i++) {
      const angle = (i / 68) * Math.PI * 2 + (Math.random() - 0.5) * 0.08;
      const r = 21 + Math.random() * 24;
      const x = Math.cos(angle) * r;
      const z = Math.sin(angle) * r;
      // Keep approach corridor clear
      if (z > 6 && Math.abs(x - Math.sin(z * 0.14) * 1.6) < 6.8) continue;
      treePositions.push({ x, z, scale: 0.72 + Math.random() * 0.85 });
    }

    const group = new THREE.Group();
    treePositions.forEach(({ x, z, scale }) => {
      const t = new THREE.Group();
      const y = getSnowGroundHeight(x, z);

      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.25, 1.3, 6), trunkMat);
      trunk.position.y = 0.65;
      t.add(trunk);

      const tiers = [
        { y: 1.8, r: 1.8, h: 2.3 },
        { y: 3.1, r: 1.4, h: 2.1 },
        { y: 4.3, r: 0.95, h: 1.8 }
      ];
      tiers.forEach((tier) => {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(tier.r, tier.h, 7), pineMat);
        cone.position.y = tier.y;
        cone.castShadow = true;
        t.add(cone);

        const snowCap = new THREE.Mesh(new THREE.ConeGeometry(tier.r * 0.74, tier.h * 0.42, 7), snowMat);
        snowCap.position.y = tier.y + tier.h * 0.31;
        t.add(snowCap);
      });

      t.position.set(x, y - 0.08, z);
      t.scale.setScalar(scale);
      t.rotation.y = Math.random() * Math.PI * 2;
      group.add(t);
    });
    this.scene.add(group);
  }

  createSnowfall() {
    const tex = createSnowflakeTexture();

    // Two parallax layers: crisp drifting foreground + soft background veil
    this.snowLayers = [];
    const configs = [
      { count: 1400, size: 0.34, spread: 58, height: 32, speedMin: 1.0, speedMax: 2.1, drift: 0.9, opacity: 0.92 },
      { count: 1200, size: 0.19, spread: 80, height: 40, speedMin: 0.55, speedMax: 1.25, drift: 0.45, opacity: 0.62 }
    ];

    configs.forEach((cfg) => {
      const geo = new THREE.BufferGeometry();
      const positions = new Float32Array(cfg.count * 3);
      const speeds = new Float32Array(cfg.count);
      const phases = new Float32Array(cfg.count);

      for (let i = 0; i < cfg.count; i++) {
        positions[i * 3] = (Math.random() - 0.5) * cfg.spread;
        positions[i * 3 + 1] = Math.random() * cfg.height;
        positions[i * 3 + 2] = (Math.random() - 0.5) * cfg.spread + 4;
        speeds[i] = cfg.speedMin + Math.random() * (cfg.speedMax - cfg.speedMin);
        phases[i] = Math.random() * Math.PI * 2;
      }

      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const mat = new THREE.PointsMaterial({
        size: cfg.size,
        map: tex,
        transparent: true,
        opacity: 0.0, // starts hidden in pure pitch black, awakens softly with light!
        depthWrite: false,
        color: 0xffffff
      });

      const points = new THREE.Points(geo, mat);
      this.scene.add(points);
      this.snowLayers.push({ points, geo, mat, speeds, phases, cfg });
    });
  }

  createSnowGlintParticles() {
    // Tiny icy diamond sparkles twinkling on the snow blanket
    const count = 420;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const phases = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const x = (Math.random() - 0.5) * 44;
      const z = (Math.random() - 0.5) * 44 + 6;
      const y = getSnowGroundHeight(x, z) + 0.06;
      pos[i * 3] = x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = z;
      col[i * 3] = 1; col[i * 3 + 1] = 1; col[i * 3 + 2] = 1;
      phases[i] = Math.random() * Math.PI * 2;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    this.glintGeo = geo;
    this.glintPhases = phases;

    this.glintMat = new THREE.PointsMaterial({
      size: 0.22,
      map: createSoftGlowTexture([
        [0, 'rgba(255,255,255,1)'],
        [0.4, 'rgba(210,235,255,0.6)'],
        [1, 'rgba(255,255,255,0)']
      ]),
      transparent: true,
      opacity: 0.0,
      vertexColors: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    this.glints = new THREE.Points(geo, this.glintMat);
    this.scene.add(this.glints);
  }

  update(delta) {
    this.time += delta;
    this.skyMat.uniforms.uTime.value = this.time;
    this.skyMat.uniforms.uReveal.value = this.worldLightFactor;
    this.auroraMat.uniforms.uTime.value = this.time;
    this.auroraMat.uniforms.uOpacity.value = THREE.MathUtils.clamp((this.worldLightFactor - 0.22) * 1.15, 0, 1);

    // Twinkle background stars
    const sc = this.stars.geometry.attributes.color.array;
    for (let i = 0; i < this.starPhases.length; i++) {
      const twinkle = 0.65 + 0.35 * Math.sin(this.time * 1.9 + this.starPhases[i]);
      sc[i * 3] = this.starBaseColors[i * 3] * twinkle;
      sc[i * 3 + 1] = this.starBaseColors[i * 3 + 1] * twinkle;
      sc[i * 3 + 2] = this.starBaseColors[i * 3 + 2] * twinkle;
    }
    this.stars.geometry.attributes.color.needsUpdate = true;
    this.starMat.opacity = THREE.MathUtils.clamp(this.worldLightFactor * 1.1, 0, 0.96);

    // Moon fade in
    this.moonMat.opacity = THREE.MathUtils.clamp((this.worldLightFactor - 0.15) * 1.1, 0, 0.95);
    this.moonHaloMat.opacity = THREE.MathUtils.clamp((this.worldLightFactor - 0.15) * 1.0, 0, 0.78);

    // First star gentle breathing & scale
    const pulse = 0.88 + 0.18 * Math.sin(this.time * 2.6);
    const s = Math.max(0.01, this.starStrength);
    this.firstStarSprite.scale.set(5.2 * s * pulse, 5.2 * s * pulse, 1);
    this.firstStarSpriteMat.opacity = Math.min(1, s * 1.1);
    this.firstStarCoreMat.opacity = Math.min(1, s);
    this.firstStarCore.scale.setScalar(0.55 + s * 0.55 * pulse);
    this.starPointLight.intensity = s * 18.0;

    // Falling Snowflakes
    this.snowLayers.forEach((layer) => {
      const { geo, mat, speeds, phases, cfg } = layer;
      const arr = geo.attributes.position.array;
      const count = speeds.length;
      const speedMult = this.snowIntensity;
      for (let i = 0; i < count; i++) {
        arr[i * 3 + 1] -= speeds[i] * speedMult * delta;
        arr[i * 3] += Math.sin(this.time * 0.55 + phases[i]) * cfg.drift * delta;
        arr[i * 3 + 2] += Math.cos(this.time * 0.42 + phases[i]) * cfg.drift * 0.6 * delta;
        if (arr[i * 3 + 1] < 0) {
          arr[i * 3 + 1] = cfg.height;
          arr[i * 3] = (Math.random() - 0.5) * cfg.spread;
          arr[i * 3 + 2] = (Math.random() - 0.5) * cfg.spread + 4;
        }
      }
      geo.attributes.position.needsUpdate = true;
      // Snow becomes visible softly as darkness lifts
      mat.opacity = cfg.opacity * THREE.MathUtils.clamp(0.18 * this.starStrength + this.worldLightFactor * 0.95, 0, 1);
    });

    // Snow ground diamond glints
    const gc = this.glintGeo.attributes.color.array;
    for (let i = 0; i < this.glintPhases.length; i++) {
      const v = Math.pow(0.5 + 0.5 * Math.sin(this.time * 2.8 + this.glintPhases[i]), 6);
      gc[i * 3] = v * 0.95 + 0.05;
      gc[i * 3 + 1] = v * 0.98 + 0.02;
      gc[i * 3 + 2] = 1.0;
    }
    this.glintGeo.attributes.color.needsUpdate = true;
    this.glintMat.opacity = THREE.MathUtils.clamp(this.worldLightFactor * 0.85, 0, 0.85);
  }
}


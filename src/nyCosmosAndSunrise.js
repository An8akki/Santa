import * as THREE from 'three';

function createGlowTex(stops) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  stops.forEach(([p, col]) => g.addColorStop(p, col));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

function createYearTexture(text, glowColor = '#ffd56e') {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 384;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 1024, 384);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 210px Georgia, serif';
  ctx.shadowColor = glowColor;
  ctx.shadowBlur = 42;
  ctx.fillStyle = '#fff9ea';
  ctx.fillText(text, 512, 198);
  return new THREE.CanvasTexture(c);
}

export class CosmicTunnelScene {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.group.position.set(0, 0, -180);
    this.warpSpeed = 1.0;
    this.dissolve2026 = 0; // 0 = intact glowing 2026, 1 = shattered into stardust
    this.time = 0;

    this.buildStars();
    this.buildNebulaRings();
    this.buildDissolving2026();

    this.scene.add(this.group);
  }

  buildStars() {
    const count = 2600;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const pal = [new THREE.Color(0xffffff), new THREE.Color(0xffe4a3), new THREE.Color(0x90d5ff), new THREE.Color(0xe599f7), new THREE.Color(0xffb5c8)];

    this.starSpeeds = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 4.2 + Math.random() * 24;
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = Math.sin(a) * r;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 140;
      const c = pal[i % pal.length];
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
      this.starSpeeds[i] = 16 + Math.random() * 28;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    this.stars = new THREE.Points(geo, new THREE.PointsMaterial({
      size: 0.48,
      map: createGlowTex([[0, 'rgba(255,255,255,1)'], [0.35, 'rgba(255,255,255,0.6)'], [1, 'rgba(0,0,0,0)']]),
      transparent: true, vertexColors: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false
    }));
    this.group.add(this.stars);
  }

  buildNebulaRings() {
    this.rings = [];
    const colors = [0x4b6cb7, 0x9d4edd, 0xf72585, 0x4cc9f0, 0xffd166];
    for (let i = 0; i < 22; i++) {
      const z = -65 + i * 6.2;
      const mat = new THREE.MeshBasicMaterial({
        color: colors[i % colors.length],
        transparent: true,
        opacity: 0.22,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false
      });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(9.5 + (i % 3) * 3.2, 0.9, 10, 48), mat);
      ring.position.z = z;
      ring.rotation.z = i * 0.55;
      this.group.add(ring);
      this.rings.push({ ring, speed: (i % 2 === 0 ? 1 : -1) * (0.25 + (i % 4) * 0.08) });
    }

    // Soft bright golden-white exit horizon far ahead
    this.horizonMat = new THREE.SpriteMaterial({
      map: createGlowTex([[0, 'rgba(255,250,235,1)'], [0.35, 'rgba(255,220,140,0.65)'], [0.75, 'rgba(200,130,255,0.18)'], [1, 'rgba(0,0,0,0)']]),
      transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false, fog: false
    });
    this.horizon = new THREE.Sprite(this.horizonMat);
    this.horizon.position.set(0, 0, -68);
    this.horizon.scale.set(28, 28, 1);
    this.group.add(this.horizon);
  }

  buildDissolving2026() {
    this.yearMat = new THREE.MeshBasicMaterial({
      map: createYearTexture('2026', '#9cc8ff'),
      transparent: true,
      opacity: 0.96,
      depthWrite: false,
      fog: false
    });
    this.yearMesh = new THREE.Mesh(new THREE.PlaneGeometry(14, 5.2), this.yearMat);
    this.yearMesh.position.set(0, 0.4, -12);
    this.group.add(this.yearMesh);

    // Stardust burst particles when 2026 dissolves
    const count = 420;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    this.dustVel = [];
    for (let i = 0; i < count; i++) {
      const bx = (Math.random() - 0.5) * 11;
      const by = (Math.random() - 0.5) * 3.2 + 0.4;
      pos[i * 3] = bx; pos[i * 3 + 1] = by; pos[i * 3 + 2] = -12;
      this.dustVel.push({
        bx, by,
        vx: (Math.random() - 0.5) * 8,
        vy: (Math.random() - 0.5) * 5 + 1.2,
        vz: 4 + Math.random() * 14
      });
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.dissolveDustMat = new THREE.PointsMaterial({
      size: 0.34,
      map: createGlowTex([[0, 'rgba(255,255,255,1)'], [0.35, 'rgba(255,220,130,0.85)'], [1, 'rgba(0,0,0,0)']]),
      transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false
    });
    this.dissolveDust = new THREE.Points(geo, this.dissolveDustMat);
    this.group.add(this.dissolveDust);
  }

  update(delta) {
    this.time += delta;
    const arr = this.stars.geometry.attributes.position.array;
    for (let i = 0; i < this.starSpeeds.length; i++) {
      arr[i * 3 + 2] += this.starSpeeds[i] * this.warpSpeed * delta;
      if (arr[i * 3 + 2] > 70) arr[i * 3 + 2] = -70;
    }
    this.stars.geometry.attributes.position.needsUpdate = true;

    this.rings.forEach(({ ring, speed }) => {
      ring.rotation.z += speed * delta * this.warpSpeed;
    });

    const d = this.dissolve2026;
    this.yearMat.opacity = Math.max(0, 1 - d * 1.45);
    this.yearMesh.scale.setScalar(1 + d * 0.45);
    this.dissolveDustMat.opacity = d > 0.02 ? Math.sin(Math.min(1, d) * Math.PI) * 0.98 : 0;

    const dArr = this.dissolveDust.geometry.attributes.position.array;
    for (let i = 0; i < this.dustVel.length; i++) {
      const v = this.dustVel[i];
      dArr[i * 3] = v.bx + v.vx * d * 2.2;
      dArr[i * 3 + 1] = v.by + v.vy * d * 2.2;
      dArr[i * 3 + 2] = -12 + v.vz * d * 1.8;
    }
    this.dissolveDust.geometry.attributes.position.needsUpdate = true;
  }
}

export class FirstSunriseScene {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.group.position.set(0, 0, -400);
    this.sunriseProgress = 0; // 0 = dawn indigo, 1 = golden radiant sunrise
    this.yearReveal = 0;      // 0 -> 1 glowing 2027 typography
    this.time = 0;

    this.buildSky();
    this.buildSunAndRays();
    this.buildRidgeLandscape();
    this.buildStars();
    this.build2027Title();

    this.scene.add(this.group);
  }

  buildSky() {
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: { uDawn: { value: 0 } },
      vertexShader: `
        varying vec3 vDir;
        void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
      `,
      fragmentShader: `
        uniform float uDawn;
        varying vec3 vDir;
        void main() {
          float h = clamp(vDir.y, 0.0, 1.0);
          vec3 nightB = vec3(0.14, 0.12, 0.3);
          vec3 nightT = vec3(0.03, 0.04, 0.14);
          vec3 nightSky = mix(nightB, nightT, smoothstep(0.0, 0.75, h));

          vec3 dayB = vec3(1.0, 0.78, 0.42);
          vec3 dayM = vec3(1.0, 0.58, 0.56);
          vec3 dayT = vec3(0.24, 0.38, 0.72);
          vec3 daySky = mix(dayB, dayM, smoothstep(0.0, 0.32, h));
          daySky = mix(daySky, dayT, smoothstep(0.28, 0.9, h));

          gl_FragColor = vec4(mix(nightSky, daySky, uDawn), 1.0);
        }
      `
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(95, 48, 32), this.skyMat);
    this.group.add(this.sky);
  }

  buildSunAndRays() {
    this.sunGroup = new THREE.Group();
    this.sunGroup.position.set(0, 1.5, -56);

    const disc = new THREE.Mesh(
      new THREE.SphereGeometry(6.8, 32, 32),
      new THREE.MeshBasicMaterial({ color: 0xfff3c4, fog: false })
    );
    this.sunGroup.add(disc);

    const halo = new THREE.Sprite(new THREE.SpriteMaterial({
      map: createGlowTex([[0, 'rgba(255,248,215,1)'], [0.28, 'rgba(255,205,110,0.68)'], [0.65, 'rgba(255,140,110,0.22)'], [1, 'rgba(0,0,0,0)']]),
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false
    }));
    halo.scale.set(48, 48, 1);
    this.sunGroup.add(halo);

    // Subtle sweeping crepuscular light rays
    this.rays = [];
    const rayGeo = new THREE.PlaneGeometry(3.2, 56);
    for (let i = 0; i < 9; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffe49c,
        transparent: true,
        opacity: 0.0,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false
      });
      const m = new THREE.Mesh(rayGeo, mat);
      const ang = ((i / 8) - 0.5) * 1.45;
      m.rotation.z = ang;
      m.position.set(Math.sin(ang) * 14, Math.cos(ang) * 14, 0.5);
      this.sunGroup.add(m);
      this.rays.push({ mat, baseOp: 0.09 + (i % 3) * 0.04, phase: i * 0.8 });
    }

    this.sunLight = new THREE.DirectionalLight(0xffd27a, 0);
    this.sunLight.position.set(0, 12, -30);
    this.group.add(this.sunLight);
    this.group.add(this.sunGroup);
  }

  buildRidgeLandscape() {
    // Golden mist valley floor
    const valley = new THREE.Mesh(
      new THREE.PlaneGeometry(160, 110),
      new THREE.MeshStandardMaterial({ color: 0x26283e, roughness: 0.88 })
    );
    valley.rotation.x = -Math.PI / 2;
    valley.position.set(0, -1, -20);
    this.group.add(valley);

    // 3 continuous sculpted jagged sunrise mountain ridges with warm backlit golden crests!
    const buildRidge = (z, colorHex, peakScale, seed, crestColor) => {
      const segs = 120;
      const g = new THREE.PlaneGeometry(170, 24, segs, 6);
      const pos = g.attributes.position;
      const cols = [];
      const base = new THREE.Color(colorHex);
      const crest = new THREE.Color(crestColor);
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        const normY = (y + 12) / 24;
        const hNoise =
          Math.abs(Math.sin(x * 0.052 + seed)) * 10.5 +
          Math.abs(Math.cos(x * 0.11 - seed * 0.8)) * 5.8 +
          Math.abs(Math.sin(x * 0.25 + seed * 1.4)) * 2.5;
        const valley = 0.62 + 0.58 * Math.min(1, Math.abs(x) / 34);
        pos.setY(i, normY * hNoise * peakScale * valley - 1.5);
        const c = base.clone().lerp(crest, Math.pow(normY, 2.2) * 0.68);
        cols.push(c.r, c.g, c.b);
      }
      g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
      g.computeVertexNormals();
      const mesh = new THREE.Mesh(
        g,
        new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, flatShading: true })
      );
      mesh.position.set(0, 0, z);
      this.group.add(mesh);
    };

    buildRidge(-52, 0x3b2c52, 1.25, 0.3, 0xffa878);
    buildRidge(-36, 0x261f3d, 0.95, 2.1, 0xd8849a);
    buildRidge(-20, 0x181529, 0.65, 4.0, 0x806090);
  }

  buildStars() {
    const count = 800;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const u = Math.random(); const v = Math.random();
      const th = u * Math.PI * 2; const ph = Math.acos(v);
      const r = 80 + Math.random() * 12;
      pos[i * 3] = r * Math.sin(ph) * Math.cos(th);
      pos[i * 3 + 1] = Math.abs(r * Math.cos(ph)) + 6;
      pos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 0.65, transparent: true, opacity: 0.85, fog: false });
    this.group.add(new THREE.Points(geo, this.starMat));
  }

  build2027Title() {
    this.titleMat = new THREE.MeshBasicMaterial({
      map: createYearTexture('2027', '#ffcb52'),
      transparent: true,
      opacity: 0,
      depthWrite: false,
      fog: false
    });
    this.titleMesh = new THREE.Mesh(new THREE.PlaneGeometry(18, 6.8), this.titleMat);
    this.titleMesh.position.set(0, 12.2, -26);
    this.group.add(this.titleMesh);
  }

  update(delta) {
    this.time += delta;
    const sp = this.sunriseProgress;
    this.skyMat.uniforms.uDawn.value = sp;
    this.sunGroup.position.y = THREE.MathUtils.lerp(1.2, 13.8, sp);
    this.sunLight.intensity = sp * 2.4;
    this.starMat.opacity = THREE.MathUtils.clamp(0.85 - sp * 1.1, 0, 0.85);

    this.rays.forEach((r) => {
      r.mat.opacity = sp * r.baseOp * (0.78 + 0.22 * Math.sin(this.time * 1.1 + r.phase));
    });

    const yr = this.yearReveal;
    this.titleMat.opacity = yr;
    this.titleMesh.position.y = THREE.MathUtils.lerp(9.8, 12.2, yr) + Math.sin(this.time * 0.9) * 0.16;
  }
}

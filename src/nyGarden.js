import * as THREE from 'three';
import gsap from 'gsap';

function createSoftTex(stops) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  stops.forEach(([p, col]) => g.addColorStop(p, col));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

function createMeadowTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#3d8f4e';
  ctx.fillRect(0, 0, 256, 256);
  // Rich sunlit meadow grass blades & tiny clover/wildflower specks
  for (let i = 0; i < 1400; i++) {
    const pick = i % 5;
    ctx.fillStyle = pick === 0 ? '#4ea858' : pick === 1 ? '#2f7a40' : pick === 2 ? '#61bd61' : pick === 3 ? '#3b8d4c' : '#85cc66';
    const x = Math.random() * 256; const y = Math.random() * 256;
    ctx.fillRect(x, y, 2, 4 + Math.random() * 4);
  }
  const dots = ['#ffe680', '#ffb3cf', '#ffffff', '#c8b6ff'];
  for (let i = 0; i < 65; i++) {
    ctx.fillStyle = dots[i % dots.length];
    ctx.beginPath(); ctx.arc(Math.random() * 256, Math.random() * 256, 1.8, 0, Math.PI * 2); ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  return tex;
}

function createStoneTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#6f737a';
  ctx.fillRect(0, 0, 256, 128);
  const tones = ['#949aa3', '#a6acb3', '#7f8690', '#8d877f', '#b2afa8'];
  for (let row = 0; row < 4; row++) {
    const y = row * 32;
    const off = (row % 2) * 28;
    for (let x = -32; x < 288; x += 56) {
      ctx.fillStyle = tones[(row * 5 + Math.floor(x / 56) + 10) % tones.length];
      ctx.fillRect(x + off + 3, y + 3, 50, 26);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  return tex;
}

function createBarkTexture() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#6c4932';
  ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 65; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#4d3221' : '#855d42';
    ctx.fillRect(Math.random() * 128, 0, 2 + Math.random() * 4, 128);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export class EnchantedGardenScene {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.group.position.set(0, 0, -620);

    this.bloomProgress = 0;
    this.lanternProgress = 0;
    this.time = 0;

    this.flowers = [];
    this.lanterns = [];
    this.trees = [];
    this.butterflies = [];
    this.birds = [];
    this.bunnies = [];
    this.deerList = [];
    this.ripples = [];
    this.splashes = [];
    this.coinsInWell = [];
    this.wishLeaves = []; // kept for compatibility

    this.glowTex = createSoftTex([[0, 'rgba(255,248,200,1)'], [0.35, 'rgba(255,210,115,0.45)'], [1, 'rgba(0,0,0,0)']]);
    this.barkMat = new THREE.MeshStandardMaterial({ map: createBarkTexture(), roughness: 0.88 });

    this.buildBrightMorningSky();
    this.buildSunlitMeadow();
    this.buildStreamAndBridge();
    this.buildWishingWell();
    this.buildColorfulTrees();
    this.buildOverflowingFlowers();
    this.buildLanterns();
    this.buildAnimals();
    this.buildBirds();
    this.buildButterflies();
    this.buildGoldenMotes();
    this.buildLights();

    this.scene.add(this.group);
  }

  buildBrightMorningSky() {
    // Crisp, bright, sunlit pastel cerulean-gold-lavender sky so every tree & flower pops!
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `
        varying vec3 vDir;
        void main() {
          float h = clamp(vDir.y, 0.0, 1.0);
          vec3 horizon = vec3(1.0, 0.86, 0.68);
          vec3 peach = vec3(0.98, 0.78, 0.82);
          vec3 skyMid = vec3(0.42, 0.72, 0.96);
          vec3 zenith = vec3(0.2, 0.46, 0.84);
          vec3 c = mix(horizon, peach, smoothstep(0.0, 0.16, h));
          c = mix(c, skyMid, smoothstep(0.14, 0.48, h));
          c = mix(c, zenith, smoothstep(0.46, 0.95, h));
          gl_FragColor = vec4(c, 1.0);
        }
      `
    });
    this.group.add(new THREE.Mesh(new THREE.SphereGeometry(98, 48, 32), mat));

    // Soft sunlit white fluffy clouds drifting gently overhead
    this.clouds = [];
    const cloudMat = new THREE.MeshBasicMaterial({ color: 0xfff8f2, transparent: true, opacity: 0.78, fog: false });
    for (let i = 0; i < 8; i++) {
      const cg = new THREE.Group();
      for (let p = 0; p < 4; p++) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(2.6 + Math.random() * 1.4, 12, 10), cloudMat);
        puff.position.set((p - 1.5) * 2.4, Math.random() * 0.8, (Math.random() - 0.5) * 1.4);
        puff.scale.set(1.3, 0.55, 0.9);
        cg.add(puff);
      }
      cg.position.set((i - 3.5) * 16, 20 + (i % 3) * 4.2, -32 - (i % 2) * 16);
      this.group.add(cg);
      this.clouds.push({ g: cg, sp: 0.3 + Math.random() * 0.25 });
    }
  }

  buildSunlitMeadow() {
    const geo = new THREE.PlaneGeometry(140, 140, 64, 64);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const d = Math.hypot(x, z);
      const hills = Math.sin(x * 0.08) * Math.cos(z * 0.08) * 1.1 * THREE.MathUtils.smoothstep(d, 7.2, 16);
      pos.setY(i, hills);
    }
    geo.computeVertexNormals();

    const ground = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({ map: createMeadowTexture(), roughness: 0.88, metalness: 0.02 })
    );
    ground.receiveShadow = true;
    this.group.add(ground);

    // Cream cobblestone circular courtyard around the Wishing Well
    const patio = new THREE.Mesh(
      new THREE.CylinderGeometry(4.4, 4.7, 0.14, 32),
      new THREE.MeshStandardMaterial({ color: 0xe6dac5, roughness: 0.8 })
    );
    patio.position.y = 0.07;
    patio.receiveShadow = true;
    this.group.add(patio);

    // Winding warm flagstone walkway straight to the Wishing Well
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0xeee4d2, roughness: 0.78 });
    for (let z = 4.9; z <= 24; z += 1.35) {
      const cx = Math.sin(z * 0.2) * 1.3;
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.84, 0.1, 8), stoneMat);
      st.position.set(cx, 0.05, z);
      st.scale.set(1.22, 1, 0.72);
      st.receiveShadow = true;
      this.group.add(st);
    }
  }

  buildStreamAndBridge() {
    this.streamMat = new THREE.ShaderMaterial({
      transparent: true,
      uniforms: { uTime: { value: 0 } },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          float flow = sin(vUv.y * 30.0 - uTime * 2.8 + sin(vUv.x * 7.0) * 1.4) * 0.5 + 0.5;
          vec3 col = mix(vec3(0.14, 0.62, 0.82), vec3(0.68, 0.94, 1.0), flow * 0.75);
          col += vec3(1.0, 0.96, 0.85) * pow(flow, 4.0) * 0.45;
          float edge = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x);
          gl_FragColor = vec4(col, 0.92 * edge);
        }
      `
    });
    const stream = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 40, 12, 36), this.streamMat);
    stream.rotation.x = -Math.PI / 2;
    stream.position.set(8.6, 0.08, 2);
    stream.rotation.z = -0.18;
    this.group.add(stream);
  }

  buildWishingWell() {
    this.wellGroup = new THREE.Group();
    this.wellGroup.position.set(0, 0.12, 0);

    const stoneMat = new THREE.MeshStandardMaterial({ map: createStoneTexture(), roughness: 0.82 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xbcb6aa, roughness: 0.75 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x8f3a31, roughness: 0.72 });
    const woodMat = this.barkMat;

    // Outer brick/cobblestone cylinder wall
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(1.85, 1.98, 1.45, 28, 1, true), stoneMat);
    wall.position.y = 0.725;
    wall.castShadow = true;
    wall.receiveShadow = true;
    this.wellGroup.add(wall);

    // Inner deep well shaft wall (extends below ground so coin visibly sinks deep!)
    const inner = new THREE.Mesh(
      new THREE.CylinderGeometry(1.56, 1.56, 2.25, 28, 1, true),
      new THREE.MeshStandardMaterial({ color: 0x1e3848, roughness: 0.9, side: THREE.BackSide })
    );
    inner.position.y = 0.34;
    this.wellGroup.add(inner);

    // Sunlit cobblestone & colorful river-pebble bottom floor (visible through clear water!)
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(1.55, 28),
      new THREE.MeshStandardMaterial({ color: 0x15526b, roughness: 0.85, emissive: 0x0a2e3f, emissiveIntensity: 0.55 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.58;
    this.wellGroup.add(floor);

    const pebblePal = [0x4ea8de, 0xf7d07a, 0x90e0ef, 0xd8d2c5, 0x62b6cb];
    for (let i = 0; i < 28; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = Math.random() * 1.25;
      const peb = new THREE.Mesh(
        new THREE.SphereGeometry(0.08 + Math.random() * 0.1, 8, 6),
        new THREE.MeshStandardMaterial({ color: pebblePal[i % pebblePal.length], roughness: 0.45 })
      );
      peb.scale.set(1.2, 0.45, 1.0);
      peb.position.set(Math.cos(a) * r, -0.54, Math.sin(a) * r);
      this.wellGroup.add(peb);
    }

    // Soft underwater caustic light illuminating sunken coins & pebbles
    this.underLight = new THREE.PointLight(0x66e0ff, 6, 6, 1.2);
    this.underLight.position.set(0, 0.35, 0);
    this.wellGroup.add(this.underLight);

    // Rounded thick stone coping rim
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.71, 0.22, 12, 32), rimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 1.45;
    rim.castShadow = true;
    this.wellGroup.add(rim);

    // Clear translucent shimmering turquoise water surface so you SEE the coin sink underneath!
    this.wellWaterMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uTime: { value: 0 } },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          float r = length(vUv);
          float wave = sin(r * 18.0 - uTime * 2.6) * 0.5 + 0.5;
          vec3 deep = vec3(0.08, 0.5, 0.72);
          vec3 bright = vec3(0.42, 0.9, 0.98);
          vec3 c = mix(deep, bright, 0.35 + wave * 0.45);
          c += vec3(1.0, 0.96, 0.8) * pow(wave, 5.0) * 0.42 * (1.0 - r * 0.45);
          gl_FragColor = vec4(c, 0.56);
        }
      `
    });
    const water = new THREE.Mesh(new THREE.CircleGeometry(1.55, 32), this.wellWaterMat);
    water.rotation.x = -Math.PI / 2;
    water.position.y = 1.18;
    this.wellGroup.add(water);
    this.bubbles = [];

    // Twin carved wooden roof posts
    [-1.68, 1.68].forEach((px) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 2.75, 10), woodMat);
      post.position.set(px, 2.65, 0);
      post.castShadow = true;
      this.wellGroup.add(post);
    });

    // Crossbeam & wooden winch crank
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 3.65, 10), woodMat);
    beam.rotation.z = Math.PI / 2;
    beam.position.set(0, 3.25, 0);
    this.wellGroup.add(beam);

    // Swaying hanging wooden bucket on rope
    this.bucketGroup = new THREE.Group();
    this.bucketGroup.position.set(0, 3.22, 0);
    const rope = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, 1.18, 6),
      new THREE.MeshStandardMaterial({ color: 0xc2a36b, roughness: 0.9 })
    );
    rope.position.y = -0.59;
    const bucket = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.19, 0.38, 12),
      new THREE.MeshStandardMaterial({ color: 0x8d5b34, roughness: 0.78 })
    );
    bucket.position.y = -1.25;
    const hoop = new THREE.Mesh(
      new THREE.TorusGeometry(0.22, 0.02, 6, 16),
      new THREE.MeshStandardMaterial({ color: 0x3b3f47, metalness: 0.75, roughness: 0.3 })
    );
    hoop.rotation.x = Math.PI / 2;
    hoop.position.y = -1.16;
    this.bucketGroup.add(rope, bucket, hoop);
    this.wellGroup.add(this.bucketGroup);

    // Curved shingled A-frame canopy roof
    for (const side of [-1, 1]) {
      const slope = new THREE.Mesh(new THREE.BoxGeometry(4.25, 0.18, 1.85), roofMat);
      slope.position.set(0, 4.35, side * 0.66);
      slope.rotation.x = side * 0.62;
      slope.castShadow = true;
      this.wellGroup.add(slope);
    }
    const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 4.4, 10), woodMat);
    ridge.rotation.z = Math.PI / 2;
    ridge.position.y = 4.92;
    this.wellGroup.add(ridge);

    // Climbing pink rose vines blooming right on the wishing well posts & roof!
    const roseMat = new THREE.MeshStandardMaterial({ color: 0xff6b9d, roughness: 0.55 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x2d8a4e, roughness: 0.75 });
    for (let i = 0; i < 24; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const t = (i / 24);
      const x = side * THREE.MathUtils.lerp(1.68, 0.2, Math.max(0, t - 0.45) * 1.8) + (Math.random() - 0.5) * 0.35;
      const y = THREE.MathUtils.lerp(1.65, 4.85, t);
      const z = (Math.random() - 0.5) * 0.55 + (t > 0.6 ? 0.55 : 0);
      const blossom = new THREE.Mesh(new THREE.SphereGeometry(0.12 + Math.random() * 0.06, 8, 8), i % 3 === 0 ? leafMat : roseMat);
      blossom.position.set(x, y, z);
      this.wellGroup.add(blossom);
    }

    // Warm golden hanging lantern at corner of roof beam
    const wLamp = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.11, 0.3, 6),
      new THREE.MeshStandardMaterial({ color: 0xffe49c, emissive: 0xffbe55, emissiveIntensity: 2.2 })
    );
    wLamp.position.set(1.38, 3.65, 0.85);
    this.wellGroup.add(wLamp);

    const wLight = new THREE.PointLight(0xffd27a, 10, 14, 1.4);
    wLight.position.set(0, 2.8, 0.5);
    this.wellGroup.add(wLight);

    this.group.add(this.wellGroup);
  }

  buildColorfulTrees() {
    // Crystal-clear sunlit colorful trees: cherry blossom, golden ginkgo, emerald maple, jacaranda lavender & coral peach!
    const palettes = [
      { name: 'cherry', cols: [0xff7aa2, 0xffa6c1, 0xffd1e0] },
      { name: 'spring', cols: [0x2ea043, 0x52c45a, 0x8be068] },
      { name: 'gold',   cols: [0xe8a317, 0xf7c948, 0xffe680] },
      { name: 'violet', cols: [0x8b5cf6, 0xb185f7, 0xd8b4fe] },
      { name: 'coral',  cols: [0xf26c4f, 0xff9b71, 0xffcab0] }
    ];

    const placements = [];
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2 + (Math.random() - 0.5) * 0.1;
      const dist = 10.5 + (i % 3) * 5.2 + Math.random() * 2.2;
      const x = Math.cos(a) * dist;
      const z = Math.sin(a) * dist;
      // Keep approach path & front well sightline crystal clear!
      if (z > 3.5 && Math.abs(x - Math.sin(z * 0.2) * 1.3) < 4.5) continue;
      if (z > 0 && Math.abs(x) < 4.8 && z < 9.5) continue;
      placements.push({ x, z, pal: palettes[i % palettes.length], scale: 0.92 + Math.random() * 0.55 });
    }

    placements.forEach(({ x, z, pal, scale }, idx) => {
      const t = new THREE.Group();
      const trunkH = 3.2 + Math.random() * 1.4;
      const trunkCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3((Math.random() - 0.5) * 0.3, trunkH * 0.5, (Math.random() - 0.5) * 0.3),
        new THREE.Vector3(0, trunkH, 0)
      ]);
      const trunk = new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 10, 0.24, 8, false), this.barkMat);
      trunk.castShadow = true;
      t.add(trunk);

      // 4 clear spreading branches carrying crisp bright multi-lobe blossom/foliage puffs
      for (let b = 0; b < 4; b++) {
        const ba = (b / 4) * Math.PI * 2 + idx * 0.4;
        const reach = 1.4 + Math.random() * 0.7;
        const endY = trunkH + 1.0 + Math.random() * 0.85;
        const bc = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, trunkH * 0.72, 0),
          new THREE.Vector3(Math.cos(ba) * reach * 0.5, trunkH + 0.2, Math.sin(ba) * reach * 0.5),
          new THREE.Vector3(Math.cos(ba) * reach, endY, Math.sin(ba) * reach)
        ]);
        t.add(new THREE.Mesh(new THREE.TubeGeometry(bc, 8, 0.1, 6, false), this.barkMat));

        const col = pal.cols[b % pal.cols.length];
        const mat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.65, metalness: 0.02 });
        for (let c = 0; c < 3; c++) {
          const puff = new THREE.Mesh(new THREE.SphereGeometry(0.95 + Math.random() * 0.45, 14, 12), mat);
          puff.position.set(
            Math.cos(ba) * reach + (Math.random() - 0.5) * 0.9,
            endY + (Math.random() - 0.2) * 0.65,
            Math.sin(ba) * reach + (Math.random() - 0.5) * 0.9
          );
          puff.scale.set(1.18, 0.88, 1.12);
          puff.castShadow = true;
          t.add(puff);
        }
      }

      // Bright sunlit crown cap
      const crownMat = new THREE.MeshStandardMaterial({ color: pal.cols[2], roughness: 0.62 });
      const crown = new THREE.Mesh(new THREE.SphereGeometry(1.45, 14, 12), crownMat);
      crown.position.y = trunkH + 1.65;
      crown.scale.set(1.25, 0.82, 1.2);
      crown.castShadow = true;
      t.add(crown);

      t.position.set(x, 0, z);
      t.scale.setScalar(scale);
      this.group.add(t);
      this.trees.push({ mesh: t, phase: idx * 0.7 });
    });
  }

  buildOverflowingFlowers() {
    // 110 vibrant tulips, daisies, marigolds & lavender blooming around path, pond & well!
    const colors = [0xff4d88, 0xffd166, 0xff7b54, 0x9b5de5, 0x4cc9f0, 0xffffff, 0xffa6c1, 0xffe066];
    const petalGeo = new THREE.SphereGeometry(0.18, 8, 8);
    petalGeo.scale(0.85, 0.28, 1.45);
    const stemMat = new THREE.MeshStandardMaterial({ color: 0x2f8f46, roughness: 0.78 });

    for (let i = 0; i < 110; i++) {
      const ring = i < 30 ? 4.8 + Math.random() * 2.5 : 6.0 + Math.random() * 14.0;
      const a = Math.random() * Math.PI * 2;
      const x = Math.cos(a) * ring;
      const z = Math.sin(a) * ring;
      if (z > 4.2 && Math.abs(x - Math.sin(z * 0.2) * 1.3) < 1.85) continue;
      if (Math.hypot(x - 8.6, z - 2) < 2.1) continue;

      const fg = new THREE.Group();
      const stemH = 0.48 + Math.random() * 0.45;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.036, stemH, 5), stemMat);
      stem.position.y = stemH / 2;
      fg.add(stem);

      const col = colors[i % colors.length];
      const head = new THREE.Group();
      head.position.y = stemH;
      const pMat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.48 });
      const petals = i % 2 === 0 ? 5 : 6;
      for (let p = 0; p < petals; p++) {
        const pa = (p / petals) * Math.PI * 2;
        const pm = new THREE.Mesh(petalGeo, pMat);
        pm.position.set(Math.cos(pa) * 0.16, 0, Math.sin(pa) * 0.16);
        pm.rotation.y = -pa + Math.PI / 2;
        head.add(pm);
      }
      head.add(new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffe066 })));
      fg.add(head);

      fg.position.set(x, 0, z);
      fg.scale.setScalar(0.01);
      this.group.add(fg);
      this.flowers.push({ group: fg, head, delay: i / 110, targetScale: 0.8 + Math.random() * 0.85, phase: Math.random() * Math.PI * 2 });
    }
  }

  buildLanterns() {
    const spots = [];
    for (let z = 6; z <= 18; z += 4) {
      const cx = Math.sin(z * 0.2) * 1.3;
      spots.push([cx - 2.35, z], [cx + 2.35, z]);
    }
    const postMat = new THREE.MeshStandardMaterial({ color: 0x3b3026, metalness: 0.5, roughness: 0.45 });
    spots.forEach(([x, z], i) => {
      const g = new THREE.Group();
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.75, 8), postMat);
      post.position.y = 0.875;
      const bulbMat = new THREE.MeshStandardMaterial({ color: 0xfff0cc, emissive: 0xffc65e, emissiveIntensity: 0 });
      const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.36, 6), bulbMat);
      bulb.position.y = 1.88;
      const haloMat = new THREE.SpriteMaterial({ map: this.glowTex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
      const halo = new THREE.Sprite(haloMat);
      halo.position.y = 1.88; halo.scale.set(2.4, 2.4, 1);
      g.add(post, bulb, halo);
      g.position.set(x, 0, z);
      this.group.add(g);
      this.lanterns.push({ bulbMat, haloMat, idx: i });
    });
  }

  buildAnimals() {
    // 5 adorable hopping bunnies (white, cream, caramel)
    const bunnyColors = [0xfcfbf7, 0xf2dfc4, 0xc89f78, 0xffffff, 0xe8d0b8];
    bunnyColors.forEach((col, i) => {
      const b = new THREE.Group();
      const mat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.86 });
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), mat);
      body.scale.set(1.0, 0.88, 1.25); body.position.y = 0.26;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), mat);
      head.position.set(0, 0.44, 0.26);
      const tail = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }));
      tail.position.set(0, 0.28, -0.34);
      [-0.08, 0.08].forEach((ex) => {
        const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.22, 4, 6), mat);
        ear.position.set(ex, 0.68, 0.22);
        ear.rotation.x = -0.22;
        b.add(ear);
      });
      b.add(body, head, tail);
      b.castShadow = true;
      this.group.add(b);
      this.bunnies.push({
        group: b,
        radius: 5.2 + i * 1.4,
        speed: 0.28 + (i % 3) * 0.09,
        phase: i * 1.4
      });
    });

    // 2 graceful strolling spotted woodland fawns near the colorful meadow edge
    const fawnMat = new THREE.MeshStandardMaterial({ color: 0xb67b4b, roughness: 0.78 });
    const spotMat = new THREE.MeshStandardMaterial({ color: 0xf7e6cf, roughness: 0.85 });
    for (let i = 0; i < 2; i++) {
      const d = new THREE.Group();
      const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.82, 8, 12), fawnMat);
      torso.rotation.x = Math.PI / 2; torso.position.y = 1.05;
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 0.68, 8), fawnMat);
      neck.position.set(0, 1.42, 0.56); neck.rotation.x = 0.42;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 10), fawnMat);
      head.scale.set(0.85, 0.9, 1.3); head.position.set(0, 1.72, 0.8);
      [-0.1, 0.1].forEach((ez) => {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.22, 6), fawnMat);
        ear.position.set(ez, 1.9, 0.7); ear.rotation.z = ez * 3;
        d.add(ear);
      });
      [[-0.16, 0.36], [0.16, 0.36], [-0.16, -0.36], [0.16, -0.36]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.036, 0.95, 6), fawnMat);
        leg.position.set(lx, 0.48, lz); d.add(leg);
      });
      for (let s = 0; s < 5; s++) {
        const sp = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 6), spotMat);
        sp.position.set((s % 2 === 0 ? 0.22 : -0.22), 1.18 + (s % 2) * 0.06, -0.25 + s * 0.14);
        d.add(sp);
      }
      d.add(torso, neck, head);
      this.group.add(d);
      this.deerList.push({ group: d, centerX: i === 0 ? -7.2 : 12.2, centerZ: i === 0 ? -2.5 : -6.2, rx: 3.4, rz: 2.8, phase: i * 3.1 });
    }
  }

  buildBirds() {
    // 12 colorful birds (bluebirds, golden finches, robins) soaring & flapping in the sky!
    const birdColors = [0x3b82f6, 0xfacc15, 0xf97316, 0xec4899, 0x10b981];
    for (let i = 0; i < 12; i++) {
      const bg = new THREE.Group();
      const col = birdColors[i % birdColors.length];
      const bMat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.45, side: THREE.DoubleSide });
      const body = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.42, 6), bMat);
      body.rotation.x = Math.PI / 2;
      const wGeo = new THREE.PlaneGeometry(0.46, 0.18);
      const lWing = new THREE.Group();
      const lw = new THREE.Mesh(wGeo, bMat); lw.position.x = -0.22; lWing.add(lw);
      const rWing = new THREE.Group();
      const rw = new THREE.Mesh(wGeo, bMat); rw.position.x = 0.22; rWing.add(rw);
      bg.add(body, lWing, rWing);
      this.group.add(bg);
      this.birds.push({
        group: bg, lWing, rWing,
        radius: 9 + (i % 4) * 4.5,
        height: 8.5 + (i % 5) * 2.2,
        speed: 0.42 + (i % 3) * 0.12,
        phase: i * 0.55
      });
    }
  }

  buildButterflies() {
    const pal = [0xff7aa2, 0xffd166, 0x4cc9f0, 0xc8b6ff, 0xff9f1c];
    for (let i = 0; i < 18; i++) {
      const bg = new THREE.Group();
      const wMat = new THREE.MeshBasicMaterial({ color: pal[i % pal.length], side: THREE.DoubleSide, transparent: true, opacity: 0.92 });
      const wingGeo = new THREE.PlaneGeometry(0.28, 0.2);
      const left = new THREE.Mesh(wingGeo, wMat); left.position.x = -0.14;
      const right = new THREE.Mesh(wingGeo, wMat); right.position.x = 0.14;
      bg.add(left, right);
      this.group.add(bg);
      this.butterflies.push({
        group: bg, left, right,
        radius: 3.2 + Math.random() * 9.5,
        height: 1.4 + Math.random() * 3.2,
        speed: 0.42 + Math.random() * 0.35,
        phase: Math.random() * Math.PI * 2
      });
    }
  }

  buildGoldenMotes() {
    const count = 130;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    this.moteData = [];
    for (let i = 0; i < count; i++) {
      const x = (Math.random() - 0.5) * 32;
      const y = 0.8 + Math.random() * 9.5;
      const z = (Math.random() - 0.5) * 32 + 2;
      pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
      this.moteData.push({ bx: x, by: y, bz: z, phase: Math.random() * Math.PI * 2, speed: 0.6 + Math.random() * 0.7 });
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.motes = new THREE.Points(geo, new THREE.PointsMaterial({
      size: 0.3, map: this.glowTex, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false
    }));
    this.group.add(this.motes);
  }

  buildLights() {
    // Bright crisp sunlit morning lighting so every colorful tree, flower & animal shines clearly!
    this.hemi = new THREE.HemisphereLight(0xcbe8ff, 0x4b8a4e, 1.05);
    this.group.add(this.hemi);

    this.sunDir = new THREE.DirectionalLight(0xfff1cc, 1.45);
    this.sunDir.position.set(16, 28, 18);
    this.sunDir.castShadow = true;
    this.sunDir.shadow.mapSize.width = 1024;
    this.sunDir.shadow.mapSize.height = 1024;
    this.group.add(this.sunDir);
  }

  // Full cinematic coin toss -> water splash -> slow fluttering sink to pebble bottom!
  tossCoin(wishText, onSettled = null) {
    const coinMat = new THREE.MeshStandardMaterial({
      color: 0xffd54f,
      emissive: 0xffb300,
      emissiveIntensity: 2.2,
      metalness: 0.95,
      roughness: 0.12
    });
    const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.055, 28), coinMat);
    coin.rotation.x = Math.PI / 2;
    coin.position.set(0, 3.1, 8.8);
    this.wellGroup.add(coin);

    // Shimmering aura sprite tracking the coin while flying & sinking
    const coinGlowMat = new THREE.SpriteMaterial({
      map: this.glowTex, color: 0xffe07d, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false
    });
    const coinGlow = new THREE.Sprite(coinGlowMat);
    coinGlow.scale.set(1.25, 1.25, 1);
    coin.add(coinGlow);

    const targetX = (Math.random() - 0.5) * 0.68;
    const targetZ = (Math.random() - 0.5) * 0.68;
    let bubbleInterval = null;

    const tl = gsap.timeline();
    // Phase 1: High golden parabolic toss arc into the well
    tl.to(coin.position, { x: targetX * 0.4, z: 4.1, y: 5.45, duration: 0.58, ease: 'power1.out' })
      .to(coin.position, {
        x: targetX, z: targetZ, y: 1.18, duration: 0.52, ease: 'power2.in',
        onComplete: () => {
          // Splash! Trigger concentric water ripples + sparkling droplets
          this.spawnWellSplash(targetX, targetZ);
          // Start tiny rising bubbles trailing the sinking coin!
          bubbleInterval = setInterval(() => {
            this.spawnBubble(coin.position.x, coin.position.y, coin.position.z);
          }, 110);
        }
      })
      // Phase 2: Slow, dreamy underwater fluttering sink straight down to the pebble floor (y = -0.49)!
      .to(coin.position, {
        x: targetX + (Math.random() - 0.5) * 0.25,
        y: 0.35,
        z: targetZ + (Math.random() - 0.5) * 0.2,
        duration: 1.15,
        ease: 'sine.inOut'
      })
      .to(coin.position, {
        x: targetX - (Math.random() - 0.5) * 0.2,
        y: -0.49,
        z: targetZ + (Math.random() - 0.5) * 0.2,
        duration: 1.35,
        ease: 'power1.out',
        onComplete: () => {
          if (bubbleInterval) clearInterval(bubbleInterval);
          // Gentle golden glow pulse as coin lands among the pebbles!
          gsap.to(coinMat, { emissiveIntensity: 1.45, duration: 0.8 });
          gsap.to(coinGlow.scale, { x: 2.0, y: 2.0, duration: 0.55, yoyo: true, repeat: 1 });
          if (onSettled) setTimeout(onSettled, 650);
        }
      });

    // Fast flip in air, then gentle wobbling leaf-like flutter while sinking underwater
    gsap.timeline()
      .to(coin.rotation, { x: Math.PI * 8, z: Math.PI * 3, duration: 1.1, ease: 'none' })
      .to(coin.rotation, { x: Math.PI * 8 + 0.55, z: Math.PI * 3 - 0.45, duration: 0.9, ease: 'sine.inOut' })
      .to(coin.rotation, { x: Math.PI * 8 - 0.35, z: Math.PI * 3 + 0.35, duration: 0.9, ease: 'sine.inOut' })
      .to(coin.rotation, { x: Math.PI * 8, z: Math.PI * 3, duration: 0.7, ease: 'power2.out' });

    this.coinsInWell.push({ mesh: coin, wishText });
  }

  spawnBubble(x, y, z) {
    if (!this.bubbles) this.bubbles = [];
    const bMat = new THREE.MeshBasicMaterial({ color: 0xe6fcff, transparent: true, opacity: 0.8 });
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.032 + Math.random() * 0.025, 6, 6), bMat);
    b.position.set(x + (Math.random() - 0.5) * 0.16, y, z + (Math.random() - 0.5) * 0.16);
    this.wellGroup.add(b);
    this.bubbles.push({ mesh: b, mat: bMat, speed: 0.75 + Math.random() * 0.45, wobble: Math.random() * Math.PI * 2 });
  }

  spawnWellSplash(x, z) {
    // 2 expanding concentric glowing water ripple rings
    for (let i = 0; i < 2; i++) {
      const rMat = new THREE.MeshBasicMaterial({ color: i === 0 ? 0xe6fcff : 0xffe49c, transparent: true, opacity: 0.95, side: THREE.DoubleSide });
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.08, 0.16, 28), rMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(x, 1.22, z);
      this.wellGroup.add(ring);
      this.ripples.push({ mesh: ring, mat: rMat, age: -i * 0.16, maxAge: 1.1 });
    }
    // Sparkling water droplets & golden stars popping upward
    for (let i = 0; i < 22; i++) {
      const isGold = i % 3 === 0;
      const drop = new THREE.Mesh(
        new THREE.SphereGeometry(0.065 + Math.random() * 0.04, 6, 6),
        new THREE.MeshBasicMaterial({ color: isGold ? 0xffe066 : 0xb2f2ff, transparent: true, opacity: 0.95 })
      );
      drop.position.set(x, 1.22, z);
      this.wellGroup.add(drop);
      const ang = Math.random() * Math.PI * 2;
      const spd = 0.6 + Math.random() * 1.4;
      this.splashes.push({
        mesh: drop,
        vx: Math.cos(ang) * spd, vy: 2.2 + Math.random() * 2.2, vz: Math.sin(ang) * spd,
        life: 0, maxLife: 0.85 + Math.random() * 0.35
      });
    }
  }

  // Keep alias just in case
  plantWish(wishText) { this.tossCoin(wishText); }

  update(delta) {
    this.time += delta;
    this.streamMat.uniforms.uTime.value = this.time;
    this.wellWaterMat.uniforms.uTime.value = this.time;

    // Gentle sway on bucket, clouds & colorful trees
    this.bucketGroup.rotation.z = Math.sin(this.time * 1.4) * 0.055;
    this.clouds.forEach((c) => {
      c.g.position.x += c.sp * delta;
      if (c.g.position.x > 64) c.g.position.x = -64;
    });
    this.trees.forEach((t) => {
      t.mesh.rotation.z = Math.sin(this.time * 0.85 + t.phase) * 0.022;
    });

    // Dynamic flower blooming
    const bp = this.bloomProgress;
    this.flowers.forEach((f) => {
      const local = THREE.MathUtils.clamp((bp - f.delay * 0.7) * 3.2, 0, 1);
      f.group.scale.setScalar(Math.max(0.01, local * f.targetScale));
      f.head.rotation.z = Math.sin(this.time * 2.0 + f.phase) * 0.09;
    });

    // Lantern glow
    const lp = this.lanternProgress;
    this.lanterns.forEach((l, i) => {
      const on = THREE.MathUtils.clamp((lp - i / this.lanterns.length * 0.7) * 3.2, 0, 1);
      l.bulbMat.emissiveIntensity = on * 2.2;
      l.haloMat.opacity = on * 0.52;
    });

    // Hopping bunnies
    this.bunnies.forEach((b) => {
      const a = this.time * b.speed + b.phase;
      const x = Math.cos(a) * b.radius;
      const z = Math.sin(a) * b.radius;
      const nx = Math.cos(a + 0.06) * b.radius;
      const nz = Math.sin(a + 0.06) * b.radius;
      const hop = Math.max(0, Math.sin(this.time * 5.2 + b.phase * 2)) * 0.42;
      b.group.position.set(x, hop, z);
      b.group.lookAt(nx, hop, nz);
    });

    // Strolling fawns
    this.deerList.forEach((d) => {
      const a = this.time * 0.14 + d.phase;
      const x = d.centerX + Math.cos(a) * d.rx;
      const z = d.centerZ + Math.sin(a) * d.rz;
      const nx = d.centerX + Math.cos(a + 0.04) * d.rx;
      const nz = d.centerZ + Math.sin(a + 0.04) * d.rz;
      d.group.position.set(x, 0, z);
      d.group.lookAt(nx, 0, nz);
    });

    // Soaring flapping birds
    this.birds.forEach((bd) => {
      const a = this.time * bd.speed + bd.phase;
      const x = Math.cos(a) * bd.radius;
      const z = Math.sin(a) * bd.radius - 4;
      const y = bd.height + Math.sin(a * 2.0) * 1.1;
      const nx = Math.cos(a + 0.05) * bd.radius;
      const nz = Math.sin(a + 0.05) * bd.radius - 4;
      bd.group.position.set(x, y, z);
      bd.group.lookAt(nx, y, nz);
      const flap = Math.sin(this.time * 9.5 + bd.phase * 3) * 0.65;
      bd.lWing.rotation.z = flap;
      bd.rWing.rotation.z = -flap;
    });

    // Fluttering butterflies
    this.butterflies.forEach((b) => {
      const a = this.time * b.speed + b.phase;
      b.group.position.set(Math.cos(a) * b.radius, b.height + Math.sin(a * 2.4) * 0.6, Math.sin(a) * b.radius);
      b.group.rotation.y = -a;
      const flap = Math.sin(this.time * 16 + b.phase) * 0.95;
      b.left.rotation.y = flap;
      b.right.rotation.y = -flap;
    });

    // Golden motes
    const ma = this.motes.geometry.attributes.position.array;
    for (let i = 0; i < this.moteData.length; i++) {
      const m = this.moteData[i];
      ma[i * 3] = m.bx + Math.sin(this.time * m.speed + m.phase) * 0.8;
      ma[i * 3 + 1] = m.by + Math.cos(this.time * m.speed * 0.8 + m.phase) * 0.55;
      ma[i * 3 + 2] = m.bz + Math.sin(this.time * m.speed * 0.6 + m.phase) * 0.8;
    }
    this.motes.geometry.attributes.position.needsUpdate = true;

    // Expanding well water splash ripples
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const r = this.ripples[i];
      r.age += delta;
      if (r.age < 0) continue;
      if (r.age >= r.maxAge) {
        this.wellGroup.remove(r.mesh);
        r.mesh.geometry.dispose(); r.mat.dispose();
        this.ripples.splice(i, 1); continue;
      }
      const t = r.age / r.maxAge;
      r.mesh.scale.setScalar(1 + t * 7.5);
      r.mat.opacity = 1 - t;
    }

    // Droplet splash particles
    for (let i = this.splashes.length - 1; i >= 0; i--) {
      const s = this.splashes[i];
      s.life += delta;
      if (s.life >= s.maxLife) {
        this.wellGroup.remove(s.mesh);
        s.mesh.geometry.dispose(); s.mesh.material.dispose();
        this.splashes.splice(i, 1); continue;
      }
      s.vy -= 6.8 * delta;
      s.mesh.position.x += s.vx * delta;
      s.mesh.position.y += s.vy * delta;
      s.mesh.position.z += s.vz * delta;
      s.mesh.material.opacity = 1 - s.life / s.maxLife;
    }

    // Rising underwater air bubbles trailing sinking coin
    if (this.bubbles) {
      for (let i = this.bubbles.length - 1; i >= 0; i--) {
        const b = this.bubbles[i];
        b.mesh.position.y += b.speed * delta;
        b.mesh.position.x += Math.sin(this.time * 6 + b.wobble) * delta * 0.14;
        if (b.mesh.position.y >= 1.19) {
          this.wellGroup.remove(b.mesh);
          b.mesh.geometry.dispose(); b.mat.dispose();
          this.bubbles.splice(i, 1);
        }
      }
    }
  }
}

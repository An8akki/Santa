import * as THREE from 'three';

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

function createWoodTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#3c2415';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 160; i++) {
    const y = Math.random() * 512;
    ctx.strokeStyle = `rgba(${30 + Math.random() * 38}, ${14 + Math.random() * 18}, ${6 + Math.random() * 12}, 0.35)`;
    ctx.lineWidth = 1 + Math.random() * 3.5;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(170, y + (Math.random() - 0.5) * 14, 340, y + (Math.random() - 0.5) * 14, 512, y);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

function createLetterTexture(heading = 'Dear 2026,') {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 320;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f5ead3';
  ctx.fillRect(0, 0, 256, 320);

  // Subtle paper vignette
  const vg = ctx.createRadialGradient(128, 160, 40, 128, 160, 200);
  vg.addColorStop(0, 'rgba(255,250,235,0)');
  vg.addColorStop(1, 'rgba(148,108,65,0.28)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, 256, 320);

  ctx.fillStyle = '#5c3c24';
  ctx.font = 'italic 22px Georgia, serif';
  ctx.fillText(heading, 24, 48);

  // Handwritten-style ink lines
  ctx.strokeStyle = 'rgba(72,48,30,0.62)';
  ctx.lineWidth = 1.8;
  for (let y = 78; y < 275; y += 22) {
    ctx.beginPath();
    let x = 24;
    ctx.moveTo(x, y);
    const endX = 165 + Math.random() * 68;
    while (x < endX) {
      x += 12 + Math.random() * 14;
      ctx.quadraticCurveTo(x - 6, y + (Math.random() - 0.5) * 9, x, y + (Math.random() - 0.5) * 3);
    }
    ctx.stroke();
  }
  // Red wax seal
  ctx.fillStyle = '#a4262c';
  ctx.beginPath(); ctx.arc(204, 272, 18, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#751418'; ctx.lineWidth = 2; ctx.stroke();
  return new THREE.CanvasTexture(c);
}

function createPolaroidTexture(variant = 0) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 300;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#faf7f0';
  ctx.fillRect(0, 0, 256, 300);

  const palettes = [
    ['#ff9966', '#ff5e62', '#2b1e4a'],
    ['#36d1dc', '#5b86e5', '#1d2671'],
    ['#fbd786', '#f7797d', '#5c258d'],
    ['#0f2027', '#2c5364', '#f6d365']
  ];
  const pal = palettes[variant % palettes.length];
  const sg = ctx.createLinearGradient(0, 20, 0, 232);
  sg.addColorStop(0, pal[0]); sg.addColorStop(0.55, pal[1]); sg.addColorStop(1, pal[2]);
  ctx.fillStyle = sg;
  ctx.fillRect(18, 20, 220, 212);

  // Horizon silhouette
  ctx.fillStyle = 'rgba(20,16,32,0.75)';
  ctx.beginPath(); ctx.moveTo(18, 232); ctx.lineTo(18, 178); ctx.lineTo(82, 146); ctx.lineTo(148, 184); ctx.lineTo(212, 138); ctx.lineTo(238, 172); ctx.lineTo(238, 232); ctx.closePath(); ctx.fill();
  // Little golden sun/moon
  ctx.fillStyle = '#fff5cc';
  ctx.beginPath(); ctx.arc(128, 118, 22, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = '#4a3d33';
  ctx.font = 'italic 18px Georgia, serif';
  ctx.textAlign = 'center';
  const labels = ['golden days · 2026', 'quiet laughs', 'lessons carried', 'remember this'];
  ctx.fillText(labels[variant % labels.length], 128, 268);
  return new THREE.CanvasTexture(c);
}

function createCalendarTexture(label = 'DEC 2026') {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f8f2e4';
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = '#b43e4c';
  ctx.fillRect(0, 0, 256, 62);
  ctx.fillStyle = '#fff8ee';
  ctx.font = 'bold 28px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, 128, 42);
  ctx.fillStyle = '#4b3b2f';
  ctx.font = '18px Georgia, serif';
  for (let r = 0; r < 5; r++) {
    for (let col = 0; col < 7; col++) {
      const n = r * 7 + col + 1;
      if (n <= 31) ctx.fillText(String(n), 28 + col * 33, 98 + r * 30);
    }
  }
  return new THREE.CanvasTexture(c);
}

export class MemoriesDeskScene {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.group.position.set(0, 0, 120);
    this.floatingItems = [];
    this.floatAmount = 0; // 0 = resting on table, 1 = gently floating
    this.revealAmount = 0; // 0 = pitch black, 1 = warm lit candle desk
    this.time = 0;

    this.buildDesk();
    this.buildCandle();
    this.buildKeepsakes();
    this.buildDustMotes();

    this.scene.add(this.group);
  }

  buildDesk() {
    const tex = createWoodTexture();
    const woodMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.72, metalness: 0.08 });
    const top = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.36, 5.8), woodMat);
    top.position.y = -0.18;
    top.receiveShadow = true;
    this.group.add(top);

    // Subtle dark cozy backdrop walls so desk feels like an intimate memory room
    const wall = new THREE.Mesh(
      new THREE.PlaneGeometry(34, 22),
      new THREE.MeshStandardMaterial({ color: 0x101322, roughness: 0.95 })
    );
    wall.position.set(0, 7, -4.8);
    this.group.add(wall);
  }

  buildCandle() {
    const cg = new THREE.Group();
    cg.position.set(-2.35, 0, -1.05);

    const brassMat = new THREE.MeshStandardMaterial({ color: 0xc99c49, metalness: 0.88, roughness: 0.24 });

    // Antique brass chamberstick saucer with curved lip & finger ring handle
    const saucerPts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.56, 0),
      new THREE.Vector2(0.68, 0.08),
      new THREE.Vector2(0.66, 0.14),
      new THREE.Vector2(0.5, 0.07),
      new THREE.Vector2(0.32, 0.07),
      new THREE.Vector2(0.32, 0.22),
      new THREE.Vector2(0.28, 0.22),
      new THREE.Vector2(0.28, 0.08),
      new THREE.Vector2(0, 0.08)
    ];
    cg.add(new THREE.Mesh(new THREE.LatheGeometry(saucerPts, 28), brassMat));

    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.028, 8, 18), brassMat);
    handle.position.set(-0.76, 0.12, 0);
    handle.rotation.z = 0.25;
    cg.add(handle);

    // Melted organic beeswax pillar with sculpted top pool & dripping wax tears
    const waxMat = new THREE.MeshStandardMaterial({
      color: 0xf7ecd7,
      roughness: 0.52,
      emissive: 0xaa5818,
      emissiveIntensity: 0.24
    });
    const waxGeo = new THREE.CylinderGeometry(0.25, 0.28, 1.38, 22, 6);
    const wPos = waxGeo.attributes.position;
    for (let i = 0; i < wPos.count; i++) {
      const y = wPos.getY(i);
      const x = wPos.getX(i); const z = wPos.getZ(i);
      const ang = Math.atan2(z, x);
      if (y > 0.58) {
        wPos.setY(i, y + Math.sin(ang * 3.0) * 0.05 + Math.cos(ang * 5.0) * 0.028);
      }
    }
    waxGeo.computeVertexNormals();
    const wax = new THREE.Mesh(waxGeo, waxMat);
    wax.position.y = 0.84;
    wax.castShadow = true;
    cg.add(wax);

    // Wax drips cascading down the pillar side
    for (let d = 0; d < 7; d++) {
      const a = (d / 7) * Math.PI * 2 + 0.4;
      const dl = 0.22 + (d % 3) * 0.24;
      const drip = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, dl, 4, 8), waxMat);
      drip.position.set(Math.cos(a) * 0.258, 1.48 - dl / 2, Math.sin(a) * 0.258);
      cg.add(drip);
    }

    // Glowing translucent melted amber wax pool at top
    this.waxPoolMat = new THREE.MeshStandardMaterial({
      color: 0xffd27a,
      emissive: 0xff922b,
      emissiveIntensity: 0.0,
      roughness: 0.12
    });
    const waxPool = new THREE.Mesh(new THREE.CircleGeometry(0.2, 20), this.waxPoolMat);
    waxPool.rotation.x = -Math.PI / 2;
    waxPool.position.y = 1.54;
    cg.add(waxPool);

    // Curved dark cotton wick
    const wickCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 1.52, 0),
      new THREE.Vector3(0.015, 1.62, 0.01),
      new THREE.Vector3(0.04, 1.68, 0.01)
    ]);
    cg.add(new THREE.Mesh(new THREE.TubeGeometry(wickCurve, 8, 0.012, 6, false), new THREE.MeshStandardMaterial({ color: 0x1a1512, roughness: 0.9 })));

    // 3-layer realistic teardrop flame (outer amber -> bright ivory core -> blue base)
    this.flame = new THREE.Group();
    this.flame.position.set(0.025, 1.66, 0.01);

    const dropGeo = new THREE.SphereGeometry(0.095, 14, 14);
    dropGeo.scale(0.85, 2.25, 0.85);
    dropGeo.translate(0, 0.14, 0);

    this.flameMat = new THREE.MeshBasicMaterial({ color: 0xffa630, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending });
    this.flameOuter = new THREE.Mesh(dropGeo, this.flameMat);
    this.flame.add(this.flameOuter);

    this.flameInnerMat = new THREE.MeshBasicMaterial({ color: 0xfff8dc, transparent: true, opacity: 0.0 });
    const inner = new THREE.Mesh(dropGeo, this.flameInnerMat);
    inner.scale.set(0.54, 0.62, 0.54);
    inner.position.y = 0.02;
    this.flame.add(inner);

    this.flameBlueMat = new THREE.MeshBasicMaterial({ color: 0x4ca6ff, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending });
    const blue = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), this.flameBlueMat);
    blue.position.y = 0.02;
    this.flame.add(blue);

    cg.add(this.flame);

    this.candleHaloMat = new THREE.SpriteMaterial({
      map: createSoftTex([[0, 'rgba(255,235,165,0.95)'], [0.3, 'rgba(255,160,65,0.38)'], [0.7, 'rgba(255,120,40,0.08)'], [1, 'rgba(0,0,0,0)']]),
      transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false
    });
    const halo = new THREE.Sprite(this.candleHaloMat);
    halo.position.y = 1.82;
    halo.scale.set(2.9, 2.9, 1);
    cg.add(halo);

    this.candleLight = new THREE.PointLight(0xffb45c, 0, 20, 1.4);
    this.candleLight.position.y = 2.25;
    this.candleLight.castShadow = true;
    cg.add(this.candleLight);

    this.deskFillLight = new THREE.PointLight(0x8899dd, 0, 16, 1.4);
    this.deskFillLight.position.set(2.8, 3.6, 2.2);
    this.group.add(this.deskFillLight);

    this.group.add(cg);
  }

  buildKeepsakes() {
    const items = [
      { type: 'letter', tex: createLetterTexture('Dear 2026,'), x: -0.25, z: 0.55, rot: -0.18, w: 1.45, h: 1.85 },
      { type: 'letter', tex: createLetterTexture('Thank you...'), x: 1.65, z: -0.25, rot: 0.28, w: 1.35, h: 1.7 },
      { type: 'letter', tex: createLetterTexture('Memories'), x: -1.45, z: 0.95, rot: 0.42, w: 1.2, h: 1.5 },
      { type: 'photo', tex: createPolaroidTexture(0), x: 0.85, z: 1.05, rot: -0.32, w: 1.15, h: 1.35 },
      { type: 'photo', tex: createPolaroidTexture(1), x: -0.95, z: -0.65, rot: 0.2, w: 1.15, h: 1.35 },
      { type: 'photo', tex: createPolaroidTexture(2), x: 2.35, z: 1.1, rot: -0.5, w: 1.05, h: 1.24 },
      { type: 'photo', tex: createPolaroidTexture(3), x: 0.35, z: -1.05, rot: 0.09, w: 1.08, h: 1.26 },
      { type: 'cal', tex: createCalendarTexture('DEC 2026'), x: -2.95, z: 0.85, rot: 0.14, w: 1.3, h: 1.3 },
      { type: 'cal', tex: createCalendarTexture('2026'), x: 2.85, z: -1.1, rot: -0.22, w: 1.18, h: 1.18 }
    ];

    items.forEach((it, idx) => {
      const geo = new THREE.BoxGeometry(it.w, 0.025, it.h);
      const mat = new THREE.MeshStandardMaterial({ map: it.tex, roughness: 0.65, metalness: 0.04 });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(it.x, 0.03 + idx * 0.008, it.z);
      mesh.rotation.y = it.rot;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.group.add(mesh);

      this.floatingItems.push({
        mesh,
        baseX: it.x,
        baseY: 0.03 + idx * 0.008,
        baseZ: it.z,
        baseRotY: it.rot,
        targetHeight: 1.1 + (idx % 4) * 0.72 + Math.random() * 0.65,
        phase: idx * 0.85
      });
    });

    // OPEN LEATHER-BOUND 2026 MEMORY BOOK (curved cream pages + crimson satin ribbon!)
    const book = new THREE.Group();
    book.position.set(-0.55, 0.02, -0.35);
    book.rotation.y = 0.14;

    const leatherMat = new THREE.MeshStandardMaterial({ color: 0x4b1d1c, roughness: 0.65, metalness: 0.08 });
    const cover = new THREE.Mesh(new THREE.BoxGeometry(3.22, 0.08, 2.18), leatherMat);
    cover.position.y = 0.04;
    cover.castShadow = true;
    cover.receiveShadow = true;
    book.add(cover);

    const makePageTex = (isLeft) => {
      const c = document.createElement('canvas'); c.width = 256; c.height = 320;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#f6ebd4'; ctx.fillRect(0, 0, 256, 320);
      const vg = ctx.createLinearGradient(isLeft ? 190 : 0, 0, isLeft ? 256 : 66, 0);
      vg.addColorStop(0, isLeft ? 'rgba(90,55,25,0)' : 'rgba(90,55,25,0.28)');
      vg.addColorStop(1, isLeft ? 'rgba(90,55,25,0.28)' : 'rgba(90,55,25,0)');
      ctx.fillStyle = vg; ctx.fillRect(0, 0, 256, 320);
      ctx.fillStyle = '#52341e';
      ctx.font = 'italic 24px Georgia, serif';
      ctx.fillText(isLeft ? 'Chapter 2026' : 'To Remember', 26, 48);
      ctx.strokeStyle = 'rgba(72,46,28,0.52)';
      ctx.lineWidth = 1.6;
      for (let y = 78; y < 276; y += 20) {
        ctx.beginPath(); ctx.moveTo(24, y);
        let x = 24; const end = 175 + Math.random() * 55;
        while (x < end) { x += 14; ctx.quadraticCurveTo(x - 7, y + (Math.random() - 0.5) * 6, x, y); }
        ctx.stroke();
      }
      if (!isLeft) {
        ctx.fillStyle = '#c99335'; ctx.font = '28px Georgia, serif';
        ctx.fillText('✦', 192, 272);
      }
      return new THREE.CanvasTexture(c);
    };

    // Sculpted arched left & right open book pages
    const makeCurvedPage = (isLeft) => {
      const pg = new THREE.PlaneGeometry(1.48, 1.98, 16, 4);
      pg.rotateX(-Math.PI / 2);
      const pos = pg.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const px = pos.getX(i);
        const norm = isLeft ? (0.74 - px) / 1.48 : (px + 0.74) / 1.48;
        pos.setY(i, 0.14 + Math.sin(norm * Math.PI) * 0.11);
      }
      pg.computeVertexNormals();
      const mesh = new THREE.Mesh(pg, new THREE.MeshStandardMaterial({ map: makePageTex(isLeft), roughness: 0.76 }));
      mesh.position.x = isLeft ? -0.76 : 0.76;
      mesh.receiveShadow = true;
      return mesh;
    };
    book.add(makeCurvedPage(true), makeCurvedPage(false));

    // Page block thickness underneath
    const block = new THREE.Mesh(
      new THREE.BoxGeometry(2.98, 0.12, 1.98),
      new THREE.MeshStandardMaterial({ color: 0xe6d6b4, roughness: 0.85 })
    );
    block.position.y = 0.11;
    book.add(block);

    // Draped crimson silk bookmark ribbon trailing across the desk
    const ribCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.2, -0.8),
      new THREE.Vector3(0.02, 0.22, 0.25),
      new THREE.Vector3(0.14, 0.17, 1.05),
      new THREE.Vector3(0.28, 0.02, 1.48)
    ]);
    book.add(new THREE.Mesh(
      new THREE.TubeGeometry(ribCurve, 18, 0.032, 6, false),
      new THREE.MeshStandardMaterial({ color: 0x9b1826, roughness: 0.45, metalness: 0.15 })
    ));
    this.group.add(book);

    // Faceted glass inkwell with brass rim & graceful curved ivory feather quill!
    const inkGroup = new THREE.Group();
    inkGroup.position.set(2.05, 0, 0.2);
    const inkBottle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.15, 0.26, 0.36, 8),
      new THREE.MeshStandardMaterial({ color: 0x1a263e, roughness: 0.12, metalness: 0.7 })
    );
    inkBottle.position.y = 0.18;
    const inkNeck = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.11, 0.12, 12),
      new THREE.MeshStandardMaterial({ color: 0xc99c49, metalness: 0.88, roughness: 0.24 })
    );
    inkNeck.position.y = 0.4;
    inkGroup.add(inkBottle, inkNeck);

    // Curved quill shaft + soft ivory feather vane
    const quillCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.34, 0),
      new THREE.Vector3(0.18, 0.85, -0.1),
      new THREE.Vector3(0.55, 1.45, -0.18),
      new THREE.Vector3(0.88, 1.88, -0.12)
    ]);
    inkGroup.add(new THREE.Mesh(
      new THREE.TubeGeometry(quillCurve, 16, 0.014, 6, false),
      new THREE.MeshStandardMaterial({ color: 0xf7efe0, roughness: 0.5 })
    ));
    const vaneGeo = new THREE.PlaneGeometry(0.28, 1.15, 2, 10);
    const vPos = vaneGeo.attributes.position;
    for (let i = 0; i < vPos.count; i++) {
      const t = (vPos.getY(i) + 0.575) / 1.15;
      const taper = Math.sin(t * Math.PI);
      vPos.setX(i, vPos.getX(i) * taper);
    }
    vaneGeo.computeVertexNormals();
    const vane = new THREE.Mesh(vaneGeo, new THREE.MeshStandardMaterial({ color: 0xfff8ec, side: THREE.DoubleSide, roughness: 0.65 }));
    vane.position.set(0.56, 1.38, -0.14);
    vane.rotation.z = -0.52;
    vane.rotation.y = 0.35;
    inkGroup.add(vane);
    this.group.add(inkGroup);
  }

  buildDustMotes() {
    const count = 140;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    this.dustPhase = [];
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 11;
      pos[i * 3 + 1] = 0.2 + Math.random() * 5.2;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 6;
      this.dustPhase.push(Math.random() * Math.PI * 2);
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.dustMat = new THREE.PointsMaterial({
      size: 0.14,
      map: createSoftTex([[0, 'rgba(255,232,175,1)'], [1, 'rgba(0,0,0,0)']]),
      transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false
    });
    this.dust = new THREE.Points(geo, this.dustMat);
    this.group.add(this.dust);
  }

  update(delta) {
    this.time += delta;
    const r = this.revealAmount;
    const flicker = 0.92 + 0.08 * Math.sin(this.time * 9.2) + 0.05 * Math.cos(this.time * 15.1);

    this.flameMat.opacity = r * 0.92;
    if (this.flameInnerMat) this.flameInnerMat.opacity = r;
    if (this.flameBlueMat) this.flameBlueMat.opacity = r * 0.68;
    if (this.waxPoolMat) this.waxPoolMat.emissiveIntensity = r * 1.45;
    this.flame.scale.set(0.95 + 0.08 * flicker, 0.85 + 0.25 * flicker, 0.95 + 0.08 * flicker);
    this.flame.rotation.z = Math.sin(this.time * 5.2) * 0.06;
    this.candleHaloMat.opacity = r * 0.78 * flicker;
    this.candleLight.intensity = r * 18.0 * flicker;
    this.deskFillLight.intensity = r * 4.5;
    this.dustMat.opacity = r * 0.85;

    // Letters & Polaroids float magically upward into the air!
    const fa = this.floatAmount;
    this.floatingItems.forEach((it) => {
      it.mesh.position.y = THREE.MathUtils.lerp(it.baseY, it.targetHeight + Math.sin(this.time * 1.15 + it.phase) * 0.24, fa);
      it.mesh.position.x = it.baseX + Math.sin(this.time * 0.65 + it.phase) * 0.28 * fa;
      it.mesh.rotation.x = THREE.MathUtils.lerp(0, Math.sin(this.time * 0.8 + it.phase) * 0.34 - 0.18, fa);
      it.mesh.rotation.z = THREE.MathUtils.lerp(0, Math.cos(this.time * 0.7 + it.phase) * 0.26, fa);
      it.mesh.rotation.y = it.baseRotY + Math.sin(this.time * 0.45 + it.phase) * 0.35 * fa;
    });

    const arr = this.dust.geometry.attributes.position.array;
    for (let i = 0; i < this.dustPhase.length; i++) {
      arr[i * 3 + 1] += delta * 0.18;
      if (arr[i * 3 + 1] > 5.4) arr[i * 3 + 1] = 0.2;
      arr[i * 3] += Math.sin(this.time * 0.5 + this.dustPhase[i]) * delta * 0.08;
    }
    this.dust.geometry.attributes.position.needsUpdate = true;
  }
}

export class SunsetAndPortalScene {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.sunsetProgress = 0; // 0 = golden-orange sunset, 0.5 = pink/violet, 1 = deep night
    this.portalStrength = 0; // 0 = hidden, 1 = magnificent glowing portal!
    this.absorbProgress = 0; // 0 -> 1 letters swirl into portal becoming stars
    this.time = 0;

    this.buildSky();
    this.buildSun();
    this.buildMountains();
    this.buildLake();
    this.buildFloatingLetters();
    this.buildPortal();
    this.buildStars();

    this.scene.add(this.group);
  }

  buildSky() {
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uProgress: { value: 0.0 }
      },
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uProgress;
        varying vec3 vDir;
        void main() {
          float h = clamp(vDir.y, 0.0, 1.0);
          // Stage A: golden orange sunset
          vec3 aBot = vec3(1.0, 0.55, 0.24);
          vec3 aMid = vec3(0.95, 0.42, 0.54);
          vec3 aTop = vec3(0.24, 0.17, 0.45);
          vec3 colA = mix(aBot, aMid, smoothstep(0.0, 0.34, h));
          colA = mix(colA, aTop, smoothstep(0.28, 0.88, h));

          // Stage B: pastel pink & violet dusk
          vec3 bBot = vec3(0.75, 0.38, 0.56);
          vec3 bMid = vec3(0.32, 0.18, 0.48);
          vec3 bTop = vec3(0.07, 0.07, 0.22);
          vec3 colB = mix(bBot, bMid, smoothstep(0.0, 0.38, h));
          colB = mix(colB, bTop, smoothstep(0.32, 0.9, h));

          // Stage C: deep midnight blue
          vec3 cBot = vec3(0.09, 0.12, 0.28);
          vec3 cMid = vec3(0.03, 0.05, 0.16);
          vec3 cTop = vec3(0.01, 0.015, 0.06);
          vec3 colC = mix(cBot, cMid, smoothstep(0.0, 0.35, h));
          colC = mix(colC, cTop, smoothstep(0.3, 0.9, h));

          vec3 col = uProgress < 0.5
            ? mix(colA, colB, uProgress * 2.0)
            : mix(colB, colC, (uProgress - 0.5) * 2.0);
          gl_FragColor = vec4(col, 1.0);
        }
      `
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(95, 48, 32), this.skyMat);
    this.group.add(this.sky);
  }

  buildSun() {
    this.sunMat = new THREE.MeshBasicMaterial({ color: 0xffe29a, transparent: true, opacity: 1, fog: false });
    this.sun = new THREE.Mesh(new THREE.SphereGeometry(6.2, 32, 32), this.sunMat);
    this.sun.position.set(0, 12.5, -62);
    this.group.add(this.sun);

    this.sunHaloMat = new THREE.SpriteMaterial({
      map: createSoftTex([[0, 'rgba(255,236,170,0.95)'], [0.3, 'rgba(255,140,85,0.52)'], [0.65, 'rgba(255,105,150,0.16)'], [1, 'rgba(0,0,0,0)']]),
      transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false, fog: false
    });
    this.sunHalo = new THREE.Sprite(this.sunHaloMat);
    this.sunHalo.scale.set(42, 42, 1);
    this.sun.add(this.sunHalo);
  }

  buildMountains() {
    // Continuous jagged mountain range framing the sunset horizon (two parallax ridge layers)
    const buildRidge = (zBase, colorHex, heightMult, seed) => {
      const segs = 120;
      const g = new THREE.PlaneGeometry(165, 22, segs, 6);
      const pos = g.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        const normY = (y + 11) / 22;
        const ridge =
          Math.abs(Math.sin(x * 0.055 + seed)) * 9.5 +
          Math.abs(Math.cos(x * 0.12 - seed * 0.7)) * 5.2 +
          Math.abs(Math.sin(x * 0.24 + seed * 1.3)) * 2.4;
        // Gentle dip in center so the golden sun & portal glow dramatically between the peaks!
        const valleyDip = 0.65 + 0.55 * Math.min(1, Math.abs(x) / 38);
        pos.setY(i, normY * ridge * heightMult * valleyDip - 0.8);
      }
      g.computeVertexNormals();
      const mesh = new THREE.Mesh(
        g,
        new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.92, metalness: 0.04, flatShading: true })
      );
      mesh.position.set(0, 0, zBase);
      this.group.add(mesh);
    };
    buildRidge(-66, 0x2d1e42, 1.15, 0.4);
    buildRidge(-52, 0x19132c, 0.85, 2.2);
  }

  buildLake() {
    // Cinematic rippling sunset sea with layered waves, Fresnel sky reflection & sparkling sun-path!
    this.lakeMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uProgress: { value: 0 },
        uPortal: { value: 0 }
      },
      vertexShader: `
        uniform float uTime;
        varying vec3 vWorld;
        varying float vWave;
        void main() {
          vec3 p = position;
          float w1 = sin(p.x * 0.28 + uTime * 1.35 + p.y * 0.16) * 0.11;
          float w2 = cos(p.y * 0.42 - uTime * 1.05 + p.x * 0.19) * 0.08;
          float w3 = sin((p.x + p.y) * 0.62 + uTime * 1.85) * 0.045;
          p.z += w1 + w2 + w3;
          vWave = (w1 + w2 + w3) * 3.8 + 0.5;
          vec4 wp = modelMatrix * vec4(p, 1.0);
          vWorld = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uProgress;
        uniform float uPortal;
        varying vec3 vWorld;
        varying float vWave;
        void main() {
          vec3 viewDir = normalize(cameraPosition - vWorld);
          float fresnel = pow(1.0 - max(0.0, viewDir.y), 2.8);
          float fine1 = sin(vWorld.x * 2.2 + uTime * 1.9 + sin(vWorld.z * 0.9) * 1.5);
          float fine2 = cos(vWorld.z * 3.4 - uTime * 1.45 + vWorld.x * 0.8);
          float sparkle = clamp((fine1 * fine2) * 0.5 + 0.5, 0.0, 1.0);

          vec3 sunsetDeep = vec3(0.14, 0.09, 0.25);
          vec3 sunsetSky = vec3(0.98, 0.54, 0.34);
          vec3 duskDeep = vec3(0.015, 0.035, 0.12);
          vec3 duskSky = vec3(0.15, 0.25, 0.48);

          vec3 base = mix(sunsetDeep, duskDeep, uProgress);
          vec3 skyRefl = mix(sunsetSky, duskSky, uProgress);
          vec3 col = mix(base, skyRefl, fresnel * 0.72 + vWave * 0.14);

          // Crisp shimmering golden sun-path glints dancing across the ocean waves
          float sunPath = exp(-pow(vWorld.x * 0.095, 2.0)) * (1.0 - uProgress * 0.96);
          float glint = pow(sparkle, 4.5) * 1.4 + 0.28 * sparkle;
          col += vec3(1.0, 0.72, 0.34) * sunPath * glint;

          // Golden-sapphire portal reflection rippling across the sea
          float pRefl = exp(-pow(vWorld.x * 0.13, 2.0)) * exp(-pow((vWorld.z + 10.0) * 0.06, 2.0)) * uPortal;
          col += mix(vec3(1.0, 0.8, 0.3), vec3(0.26, 0.68, 1.0), sparkle) * pRefl * (0.45 + 0.65 * sparkle);

          // Soft horizon atmospheric haze blending water into sky/mountains
          float haze = smoothstep(-28.0, -76.0, vWorld.z);
          col = mix(col, skyRefl * 0.85, haze * 0.65);

          gl_FragColor = vec4(col, 1.0);
        }
      `
    });
    const lake = new THREE.Mesh(new THREE.PlaneGeometry(170, 128, 96, 96), this.lakeMat);
    lake.rotation.x = -Math.PI / 2;
    lake.position.set(0, 0, -20);
    this.group.add(lake);
  }

  buildFloatingLetters() {
    this.breezeLetters = [];
    const letterTex = createLetterTexture('2026');
    for (let i = 0; i < 18; i++) {
      const isPhoto = i % 3 === 0;
      const mat = new THREE.MeshBasicMaterial({
        map: isPhoto ? createPolaroidTexture(i) : letterTex,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.95
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(isPhoto ? 0.9 : 0.78, isPhoto ? 1.08 : 1.0), mat);
      const startX = (Math.random() - 0.5) * 28;
      const startY = 2.5 + Math.random() * 6.5;
      const startZ = -4 + Math.random() * 20;
      mesh.position.set(startX, startY, startZ);
      this.group.add(mesh);
      this.breezeLetters.push({
        mesh, mat, startX, startY, startZ,
        speed: 0.5 + Math.random() * 0.5,
        phase: Math.random() * Math.PI * 2
      });
    }
  }

  buildPortal() {
    this.portalGroup = new THREE.Group();
    this.portalGroup.position.set(0, 6.8, -16);
    this.portalGroup.scale.setScalar(0.01);

    // Swirling galaxy vortex interior shader disc
    this.vortexMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uStrength: { value: 0 }
      },
      vertexShader: `
        varying vec2 vUv;
        void main() { vUv = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uStrength;
        varying vec2 vUv;
        void main() {
          float r = length(vUv);
          if (r > 1.0) discard;
          float ang = atan(vUv.y, vUv.x);
          float swirl = ang + r * 5.2 - uTime * 1.6;
          float arms = sin(swirl * 3.0) * 0.5 + 0.5;
          float core = exp(-r * 2.6);
          vec3 deep = vec3(0.04, 0.02, 0.14);
          vec3 nebula = mix(vec3(0.22, 0.55, 1.0), vec3(0.88, 0.42, 0.92), arms);
          vec3 gold = vec3(1.0, 0.84, 0.42);
          vec3 col = mix(deep, nebula, smoothstep(0.0, 0.95, 1.0 - r * 0.65) * (0.55 + arms * 0.45));
          col += gold * (core * 0.9 + smoothstep(0.82, 0.98, r) * 1.3);
          float alpha = smoothstep(1.0, 0.72, r) * uStrength;
          gl_FragColor = vec4(col, alpha);
        }
      `
    });
    const disc = new THREE.Mesh(new THREE.CircleGeometry(5.2, 64), this.vortexMat);
    this.portalGroup.add(disc);

    // Glowing golden & sapphire concentric energy rings
    this.ringGold = new THREE.Mesh(
      new THREE.TorusGeometry(5.25, 0.2, 16, 80),
      new THREE.MeshBasicMaterial({ color: 0xffd56e, transparent: true, opacity: 0, fog: false })
    );
    this.ringBlue = new THREE.Mesh(
      new THREE.TorusGeometry(5.72, 0.11, 14, 80),
      new THREE.MeshBasicMaterial({ color: 0x5cc3ff, transparent: true, opacity: 0, fog: false })
    );
    this.ringInner = new THREE.Mesh(
      new THREE.TorusGeometry(4.78, 0.08, 12, 72),
      new THREE.MeshBasicMaterial({ color: 0xfff3c4, transparent: true, opacity: 0, fog: false })
    );
    this.portalGroup.add(this.ringGold, this.ringBlue, this.ringInner);

    // Gathering spiral golden particle ring (thousands of particles!)
    const count = 1600;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    this.portalParticleData = [];
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const rad = 4.6 + Math.random() * 2.8;
      pos[i * 3] = Math.cos(a) * rad;
      pos[i * 3 + 1] = Math.sin(a) * rad;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 1.6;
      this.portalParticleData.push({ a, rad, speed: 0.4 + Math.random() * 1.1, zOff: (Math.random() - 0.5) * 1.4 });
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.portalParticlesMat = new THREE.PointsMaterial({
      size: 0.24,
      map: createSoftTex([[0, 'rgba(255,255,255,1)'], [0.35, 'rgba(255,214,112,0.85)'], [1, 'rgba(0,0,0,0)']]),
      transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false
    });
    this.portalParticles = new THREE.Points(geo, this.portalParticlesMat);
    this.portalGroup.add(this.portalParticles);

    // Subtle animated lightning arcs dancing around the portal ring
    this.arcs = [];
    for (let i = 0; i < 6; i++) {
      const lineGeo = new THREE.BufferGeometry();
      lineGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12 * 3), 3));
      const lineMat = new THREE.LineBasicMaterial({ color: i % 2 === 0 ? 0x99e0ff : 0xffe49c, transparent: true, opacity: 0, fog: false });
      const line = new THREE.Line(lineGeo, lineMat);
      this.portalGroup.add(line);
      this.arcs.push({ line, mat: lineMat, baseAngle: (i / 6) * Math.PI * 2 });
    }

    this.portalLight = new THREE.PointLight(0xffcf70, 0, 48, 1.3);
    this.portalGroup.add(this.portalLight);

    this.group.add(this.portalGroup);
  }

  buildStars() {
    const count = 1200;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const u = Math.random(); const v = Math.random();
      const th = u * Math.PI * 2; const ph = Math.acos(v);
      const r = 82 + Math.random() * 10;
      pos[i * 3] = r * Math.sin(ph) * Math.cos(th);
      pos[i * 3 + 1] = Math.abs(r * Math.cos(ph)) + 2;
      pos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 0.72, transparent: true, opacity: 0, fog: false });
    this.stars = new THREE.Points(geo, this.starMat);
    this.group.add(this.stars);
  }

  update(delta) {
    this.time += delta;
    const sp = this.sunsetProgress;
    this.skyMat.uniforms.uProgress.value = sp;
    this.lakeMat.uniforms.uTime.value = this.time;
    this.lakeMat.uniforms.uProgress.value = sp;
    this.lakeMat.uniforms.uPortal.value = this.portalStrength;

    // Sun slowly sinks below mountains
    this.sun.position.y = THREE.MathUtils.lerp(13.5, -5.5, sp);
    this.sunMat.opacity = THREE.MathUtils.clamp(1.2 - sp * 1.35, 0, 1);
    this.sunHaloMat.opacity = THREE.MathUtils.clamp(1.0 - sp * 1.15, 0, 1);
    this.starMat.opacity = THREE.MathUtils.clamp((sp - 0.35) * 1.5, 0, 0.95);

    // Floating letters drift on breeze; during Scene 3 they curve into the portal and turn into stars!
    const ap = this.absorbProgress;
    this.breezeLetters.forEach((bl, idx) => {
      if (ap < 0.02) {
        bl.mesh.position.x = bl.startX + Math.sin(this.time * 0.32 * bl.speed + bl.phase) * 3.8;
        bl.mesh.position.y = bl.startY + Math.cos(this.time * 0.7 + bl.phase) * 0.9;
        bl.mesh.position.z = bl.startZ + Math.sin(this.time * 0.25 + bl.phase) * 2.0;
        bl.mesh.rotation.x = Math.sin(this.time * 0.8 + bl.phase) * 0.45;
        bl.mesh.rotation.y += delta * 0.35;
        bl.mat.opacity = 0.92;
        bl.mesh.scale.setScalar(1);
      } else {
        const local = THREE.MathUtils.clamp((ap - idx * 0.022) * 1.7, 0, 1);
        const angle = local * Math.PI * 3.2 + bl.phase;
        const radius = (1 - local) * 9.5;
        bl.mesh.position.x = THREE.MathUtils.lerp(bl.startX, Math.cos(angle) * radius, local);
        bl.mesh.position.y = THREE.MathUtils.lerp(bl.startY, 6.8 + Math.sin(angle) * radius * 0.45, local);
        bl.mesh.position.z = THREE.MathUtils.lerp(bl.startZ, -16, local);
        bl.mesh.scale.setScalar(Math.max(0.05, 1 - local * 0.92));
        bl.mat.opacity = Math.max(0, 1 - Math.pow(local, 2.2));
        bl.mesh.rotation.z += delta * 2.8;
      }
    });

    // Portal energy formation & rotation
    const ps = this.portalStrength;
    this.portalGroup.visible = ps > 0.01;
    this.portalGroup.scale.setScalar(Math.max(0.01, ps));
    this.vortexMat.uniforms.uTime.value = this.time;
    this.vortexMat.uniforms.uStrength.value = ps;
    this.ringGold.material.opacity = ps * 0.95;
    this.ringBlue.material.opacity = ps * 0.82;
    this.ringInner.material.opacity = ps * 0.9;
    this.ringGold.rotation.z = this.time * 0.45;
    this.ringBlue.rotation.z = -this.time * 0.65;
    this.portalParticlesMat.opacity = ps * 0.92;
    this.portalLight.intensity = ps * 26.0;

    const pArr = this.portalParticles.geometry.attributes.position.array;
    for (let i = 0; i < this.portalParticleData.length; i++) {
      const d = this.portalParticleData[i];
      d.a += d.speed * delta * (0.6 + ps * 0.8);
      const wobble = Math.sin(this.time * 2.2 + i) * 0.25;
      pArr[i * 3] = Math.cos(d.a) * (d.rad + wobble);
      pArr[i * 3 + 1] = Math.sin(d.a) * (d.rad + wobble);
      pArr[i * 3 + 2] = d.zOff + Math.sin(this.time * 1.6 + d.a) * 0.3;
    }
    this.portalParticles.geometry.attributes.position.needsUpdate = true;

    // Subtle lightning arcs dancing along outer rim
    this.arcs.forEach((arc, i) => {
      arc.mat.opacity = ps * (Math.random() > 0.72 ? 0.95 : 0.25);
      const ap2 = arc.line.geometry.attributes.position.array;
      const startA = arc.baseAngle + this.time * (i % 2 === 0 ? 0.8 : -0.7);
      for (let k = 0; k < 12; k++) {
        const a = startA + (k / 11) * 0.75;
        const r = 5.3 + (Math.random() - 0.5) * 0.55;
        ap2[k * 3] = Math.cos(a) * r;
        ap2[k * 3 + 1] = Math.sin(a) * r;
        ap2[k * 3 + 2] = (Math.random() - 0.5) * 0.4;
      }
      arc.line.geometry.attributes.position.needsUpdate = true;
    });
  }
}

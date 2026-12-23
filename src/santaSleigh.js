import * as THREE from 'three';

function createDustTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.28, 'rgba(255,230,145,0.92)');
  g.addColorStop(0.65, 'rgba(255,190,85,0.28)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

export class SantaSleigh {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.reindeerLegs = [];
    this.reindeerBodies = [];
    this.santaArm = null;
    this.active = false;
    this.flightT = 0;
    this.flightDuration = 10.5;
    this.time = 0;
    this.onComplete = null;

    this.buildSleighAndSanta();
    this.buildReindeerTeam();
    this.buildStardustTrail();

    this.group.visible = false;
    this.group.scale.setScalar(1.42);
    this.scene.add(this.group);
  }

  buildSleighAndSanta() {
    const redMat = new THREE.MeshStandardMaterial({ color: 0xab1424, roughness: 0.3, metalness: 0.28, emissive: 0x350408, emissiveIntensity: 0.55 });
    const velvetMat = new THREE.MeshStandardMaterial({ color: 0x7c0e1c, roughness: 0.8 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xf7c948, roughness: 0.2, metalness: 0.9, emissive: 0x6b4700, emissiveIntensity: 0.45 });
    const leatherMat = new THREE.MeshStandardMaterial({ color: 0x1a1512, roughness: 0.48, metalness: 0.15 });
    const furMat = new THREE.MeshStandardMaterial({ color: 0xf8f8fc, roughness: 0.88 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xffd0b0, roughness: 0.6 });
    const cheekMat = new THREE.MeshStandardMaterial({ color: 0xf08c84, roughness: 0.65 });
    const sackMat = new THREE.MeshStandardMaterial({ color: 0x7d4c27, roughness: 0.92 });

    const sleigh = new THREE.Group();

    // Ornate curved golden runners with scrolled front curl
    for (const side of [-0.58, 0.58]) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-1.62, 0.1, side),
        new THREE.Vector3(-1.35, 0.0, side),
        new THREE.Vector3(0.45, 0.0, side),
        new THREE.Vector3(1.28, 0.12, side),
        new THREE.Vector3(1.74, 0.58, side),
        new THREE.Vector3(1.56, 0.96, side),
        new THREE.Vector3(1.32, 0.86, side)
      ]);
      sleigh.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 32, 0.055, 10, false), goldMat));

      [-0.85, -0.15, 0.55].forEach((sx) => {
        const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.046, 0.46, 8), goldMat);
        strut.position.set(sx, 0.22, side);
        strut.rotation.z = sx * 0.18;
        sleigh.add(strut);
      });
    }

    // Sweeping sculpted Alpine sleigh side panels
    const sideShape = new THREE.Shape();
    sideShape.moveTo(-1.35, 0.4);
    sideShape.lineTo(1.05, 0.4);
    sideShape.quadraticCurveTo(1.38, 0.48, 1.32, 0.92);
    sideShape.quadraticCurveTo(1.05, 0.82, 0.65, 0.82);
    sideShape.quadraticCurveTo(0.15, 0.82, -0.22, 1.02);
    sideShape.quadraticCurveTo(-0.75, 1.48, -1.28, 1.42);
    sideShape.quadraticCurveTo(-1.56, 1.32, -1.5, 0.92);
    sideShape.closePath();

    const sideGeo = new THREE.ExtrudeGeometry(sideShape, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.02, bevelSegments: 3 });
    [-0.58, 0.5].forEach((sz) => {
      const panel = new THREE.Mesh(sideGeo, redMat);
      panel.position.z = sz;
      sleigh.add(panel);

      const railCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-1.36, 1.4, sz + 0.04),
        new THREE.Vector3(-0.62, 1.35, sz + 0.04),
        new THREE.Vector3(0.05, 0.88, sz + 0.04),
        new THREE.Vector3(0.95, 0.84, sz + 0.04),
        new THREE.Vector3(1.32, 0.92, sz + 0.04)
      ]);
      sleigh.add(new THREE.Mesh(new THREE.TubeGeometry(railCurve, 24, 0.032, 8, false), goldMat));
    });

    // Carriage floor, velvet seat, high backrest
    const floor = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.14, 1.12), redMat);
    floor.position.set(-0.15, 0.44, 0);
    sleigh.add(floor);

    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.24, 1.02), velvetMat);
    seat.position.set(0.18, 0.62, 0);
    sleigh.add(seat);

    const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.05, 1.12), redMat);
    backrest.position.set(-1.3, 0.98, 0);
    backrest.rotation.z = 0.22;
    sleigh.add(backrest);

    // Front brass dashboard & hanging glowing headlamp lantern
    const dash = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.52, 1.12), redMat);
    dash.position.set(1.16, 0.68, 0);
    dash.rotation.z = -0.25;
    sleigh.add(dash);

    const lampBracket = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.28, 6), goldMat);
    lampBracket.rotation.z = Math.PI / 2;
    lampBracket.position.set(1.32, 0.82, 0);
    sleigh.add(lampBracket);

    const lampGlass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.11, 0.26, 8),
      new THREE.MeshStandardMaterial({ color: 0xfff5cc, emissive: 0xffd060, emissiveIntensity: 3.6 })
    );
    lampGlass.position.set(1.44, 0.72, 0);
    sleigh.add(lampGlass);

    const lampCap = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.14, 8), goldMat);
    lampCap.position.set(1.44, 0.88, 0);
    sleigh.add(lampCap);

    this.sleighLight = new THREE.PointLight(0xffd27a, 15, 26, 1.3);
    this.sleighLight.position.set(1.45, 0.85, 0);
    sleigh.add(this.sleighLight);

    // Stitched burlap toy sack + wrapped colorful presents poking out
    const sack = new THREE.Mesh(new THREE.SphereGeometry(0.58, 16, 14), sackMat);
    sack.position.set(-0.74, 1.06, 0);
    sack.scale.set(0.88, 1.1, 0.96);
    sleigh.add(sack);

    const sackTie = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.045, 8, 16), goldMat);
    sackTie.rotation.x = Math.PI / 2;
    sackTie.position.set(-0.74, 1.48, 0);
    sleigh.add(sackTie);

    const pokeColors = [0xd62839, 0x2a9d8f, 0xf7c948, 0x4ea8de];
    pokeColors.forEach((col, i) => {
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.28, 0.28),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.35, metalness: 0.25, emissive: col, emissiveIntensity: 0.18 })
      );
      box.position.set(-0.84 + i * 0.14, 1.62 + (i % 2) * 0.12, (i - 1.5) * 0.18);
      box.rotation.set(0.3, i * 0.8, 0.25);
      sleigh.add(box);
    });

    // Detailed Santa Claus
    const santa = new THREE.Group();
    santa.position.set(0.2, 0.72, 0);

    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.45, 16, 14), redMat);
    torso.position.y = 0.44;
    torso.scale.set(0.95, 1.14, 1.04);
    santa.add(torso);

    const belt = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.058, 8, 22), leatherMat);
    belt.rotation.x = Math.PI / 2;
    belt.position.y = 0.32;
    santa.add(belt);

    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 0.18), goldMat);
    buckle.position.set(0.44, 0.32, 0);
    santa.add(buckle);

    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.085, 10, 18), furMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.86;
    santa.add(collar);

    const coatTrim = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.56, 0.12), furMat);
    coatTrim.position.set(0.41, 0.58, 0);
    santa.add(coatTrim);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 14), skinMat);
    head.position.set(0.02, 1.06, 0);
    santa.add(head);

    [-0.085, 0.085].forEach((cz) => {
      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), cheekMat);
      cheek.position.set(0.21, 1.02, cz);
      santa.add(cheek);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), leatherMat);
      eye.position.set(0.23, 1.1, cz * 0.72);
      santa.add(eye);
    });
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), cheekMat);
    nose.position.set(0.25, 1.05, 0);
    santa.add(nose);

    const beard = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), furMat);
    beard.position.set(0.16, 0.9, 0);
    beard.scale.set(0.88, 1.18, 0.98);
    santa.add(beard);

    [-0.06, 0.06].forEach((mz) => {
      const stache = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.08, 4, 8), furMat);
      stache.rotation.x = Math.PI / 2;
      stache.rotation.z = mz > 0 ? 0.3 : -0.3;
      stache.position.set(0.24, 0.99, mz);
      santa.add(stache);
    });

    const hatBrim = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.072, 10, 18), furMat);
    hatBrim.rotation.x = Math.PI / 2;
    hatBrim.position.set(0.02, 1.22, 0);
    santa.add(hatBrim);

    const hatCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.02, 1.24, 0),
      new THREE.Vector3(-0.08, 1.52, 0.02),
      new THREE.Vector3(-0.34, 1.62, 0.05),
      new THREE.Vector3(-0.46, 1.46, 0.06)
    ]);
    const hatGeo = new THREE.TubeGeometry(hatCurve, 16, 0.14, 10, false);
    const hPos = hatGeo.attributes.position;
    for (let i = 0; i < hPos.count; i++) {
      const ringIdx = Math.floor(i / 11);
      const t = ringIdx / 16;
      const center = hatCurve.getPoint(Math.min(1, t));
      const scale = Math.max(0.18, 1 - t * 0.85);
      hPos.setXYZ(
        i,
        center.x + (hPos.getX(i) - center.x) * scale,
        center.y + (hPos.getY(i) - center.y) * scale,
        center.z + (hPos.getZ(i) - center.z) * scale
      );
    }
    hatGeo.computeVertexNormals();
    santa.add(new THREE.Mesh(hatGeo, redMat));

    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.088, 10, 10), furMat);
    pom.position.set(-0.47, 1.45, 0.06);
    santa.add(pom);

    const leftArm = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.56, 8), redMat);
    leftArm.position.set(0.32, 0.72, -0.34);
    leftArm.rotation.z = -1.1;
    santa.add(leftArm);
    const leftGlove = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 8), leatherMat);
    leftGlove.position.set(0.56, 0.64, -0.32);
    santa.add(leftGlove);

    this.santaArm = new THREE.Group();
    this.santaArm.position.set(0.1, 0.76, 0.36);
    const armMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, 0.54, 10), redMat);
    armMesh.position.set(0.06, 0.24, 0.08);
    armMesh.rotation.x = -0.35;
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.036, 8, 12), furMat);
    cuff.position.set(0.08, 0.44, 0.13);
    cuff.rotation.x = 1.25;
    const glove = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 10), leatherMat);
    glove.position.set(0.09, 0.53, 0.16);
    this.santaArm.add(armMesh, cuff, glove);
    santa.add(this.santaArm);

    sleigh.add(santa);
    this.group.add(sleigh);
  }

  buildReindeerTeam() {
    const coatMat = new THREE.MeshStandardMaterial({ color: 0x7a4a27, roughness: 0.78, emissive: 0x221004, emissiveIntensity: 0.4 });
    const chestMat = new THREE.MeshStandardMaterial({ color: 0xc89d76, roughness: 0.85 });
    const muzzleMat = new THREE.MeshStandardMaterial({ color: 0x452815, roughness: 0.7 });
    const antlerMat = new THREE.MeshStandardMaterial({ color: 0x5c422c, roughness: 0.82 });
    const harnessMat = new THREE.MeshStandardMaterial({ color: 0x9b111e, roughness: 0.45 });
    const bellMat = new THREE.MeshStandardMaterial({ color: 0xffd166, metalness: 0.9, roughness: 0.2, emissive: 0x805500, emissiveIntensity: 0.4 });
    const reinMat = new THREE.LineBasicMaterial({ color: 0xffd770 });

    const buildAntler = (side) => {
      const ag = new THREE.Group();
      const mainCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(-0.08, 0.24, side * 0.14),
        new THREE.Vector3(0.08, 0.48, side * 0.26),
        new THREE.Vector3(0.24, 0.6, side * 0.3)
      ]);
      ag.add(new THREE.Mesh(new THREE.TubeGeometry(mainCurve, 12, 0.022, 6, false), antlerMat));

      const tine1 = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.03, 0.22, side * 0.13),
        new THREE.Vector3(0.14, 0.34, side * 0.18)
      ]);
      const tine2 = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.04, 0.4, side * 0.22),
        new THREE.Vector3(-0.06, 0.56, side * 0.25)
      ]);
      ag.add(
        new THREE.Mesh(new THREE.TubeGeometry(tine1, 6, 0.014, 5, false), antlerMat),
        new THREE.Mesh(new THREE.TubeGeometry(tine2, 6, 0.014, 5, false), antlerMat)
      );
      return ag;
    };

    const pairs = [
      { x: 3.3, zSpread: 0.72, rudolph: false },
      { x: 5.5, zSpread: 0.72, rudolph: false },
      { x: 7.7, zSpread: 0.0, rudolph: true }
    ];

    pairs.forEach((p, pairIdx) => {
      const sides = p.rudolph ? [0] : [-1, 1];
      sides.forEach((side, sIdx) => {
        const deer = new THREE.Group();
        const isRudolph = p.rudolph;
        const z = side * p.zSpread;

        const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.68, 8, 14), coatMat);
        torso.rotation.z = Math.PI / 2;
        deer.add(torso);

        const chest = new THREE.Mesh(new THREE.SphereGeometry(0.23, 12, 12), chestMat);
        chest.position.set(0.32, 0.0, 0);
        chest.scale.set(1.0, 1.08, 0.92);
        deer.add(chest);

        const rump = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), coatMat);
        rump.position.set(-0.34, 0.02, 0);
        deer.add(rump);

        const collar = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.042, 8, 16), harnessMat);
        collar.position.set(0.35, 0.14, 0);
        collar.rotation.y = Math.PI / 2;
        collar.rotation.z = -0.35;
        deer.add(collar);

        for (let b = -1; b <= 1; b++) {
          const bell = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), bellMat);
          bell.position.set(0.42, 0.02 + Math.abs(b) * 0.06, b * 0.14);
          deer.add(bell);
        }

        const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.175, 0.56, 10), coatMat);
        neck.position.set(0.46, 0.3, 0);
        neck.rotation.z = -0.46;
        deer.add(neck);

        const skull = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), coatMat);
        skull.position.set(0.66, 0.52, 0);
        skull.scale.set(1.18, 0.92, 0.85);
        deer.add(skull);

        const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.105, 0.28, 10), chestMat);
        snout.rotation.z = -Math.PI / 2 - 0.14;
        snout.position.set(0.84, 0.48, 0);
        deer.add(snout);

        [-0.09, 0.09].forEach((ez) => {
          const ear = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.19, 6), coatMat);
          ear.position.set(0.58, 0.65, ez);
          ear.rotation.z = 0.72;
          ear.rotation.x = ez * 3.8;
          deer.add(ear);
        });

        [-1, 1].forEach((s) => {
          const antler = buildAntler(s);
          antler.position.set(0.6, 0.62, s * 0.055);
          deer.add(antler);
        });

        if (isRudolph) {
          const nose = new THREE.Mesh(
            new THREE.SphereGeometry(0.095, 14, 14),
            new THREE.MeshStandardMaterial({ color: 0xff2233, emissive: 0xff1122, emissiveIntensity: 5.8 })
          );
          nose.position.set(0.98, 0.47, 0);
          deer.add(nose);
          const nLight = new THREE.PointLight(0xff2233, 14, 18, 1.4);
          nLight.position.set(1.04, 0.48, 0);
          deer.add(nLight);
        } else {
          const nose = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), muzzleMat);
          nose.position.set(0.97, 0.47, 0);
          deer.add(nose);
        }

        const legOffsets = [
          { lx: 0.28, lz: -0.11, front: true },
          { lx: 0.28, lz: 0.11, front: true },
          { lx: -0.32, lz: -0.11, front: false },
          { lx: -0.32, lz: 0.11, front: false }
        ];
        legOffsets.forEach((lo) => {
          const pivot = new THREE.Group();
          pivot.position.set(lo.lx, -0.1, lo.lz);
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.026, 0.56, 8), coatMat);
          leg.position.y = -0.26;
          const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.06, 6), muzzleMat);
          hoof.position.y = -0.54;
          pivot.add(leg, hoof);
          deer.add(pivot);
          this.reindeerLegs.push({ pivot, front: lo.front, phase: pairIdx * 0.8 + sIdx * 0.4 });
        });

        const tail = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), chestMat);
        tail.position.set(-0.56, 0.12, 0);
        tail.scale.set(1.3, 0.85, 0.85);
        deer.add(tail);

        deer.position.set(p.x, 0.25, z);
        this.group.add(deer);
        this.reindeerBodies.push({ deer, baseY: 0.25, phase: pairIdx * 0.7 + sIdx * 0.35 });

        const prevX = pairIdx === 0 ? 1.18 : pairs[pairIdx - 1].x + 0.3;
        const prevZ = pairIdx === 0 ? side * 0.36 : (p.rudolph ? 0 : side * pairs[pairIdx - 1].zSpread);
        const reinGeo = new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(prevX, pairIdx === 0 ? 0.74 : 0.36, prevZ),
          new THREE.Vector3(p.x - 0.12, 0.38, z)
        ]);
        this.group.add(new THREE.Line(reinGeo, reinMat));
      });
    });
  }

  buildStardustTrail() {
    this.maxDust = 580;
    this.dustGeo = new THREE.BufferGeometry();
    this.dustPos = new Float32Array(this.maxDust * 3);
    this.dustCol = new Float32Array(this.maxDust * 3);
    this.dustGeo.setAttribute('position', new THREE.BufferAttribute(this.dustPos, 3));
    this.dustGeo.setAttribute('color', new THREE.BufferAttribute(this.dustCol, 3));

    const mat = new THREE.PointsMaterial({
      size: 0.74,
      map: createDustTexture(),
      transparent: true,
      vertexColors: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false
    });
    this.dustPoints = new THREE.Points(this.dustGeo, mat);
    this.dustParticles = [];
    this.scene.add(this.dustPoints);
  }

  startFlight(onComplete = null) {
    this.active = true;
    this.flightT = 0;
    this.onComplete = onComplete;
    this.group.visible = true;
    this.dustParticles = [];
  }

  update(delta) {
    this.time += delta;

    if (this.active) {
      this.flightT += delta / this.flightDuration;
      const t = Math.min(1, this.flightT);

      const x = THREE.MathUtils.lerp(-44, 46, t);
      const y = 16.5 + Math.sin(t * Math.PI) * 5.2 + Math.sin(this.time * 2.2) * 0.35;
      const z = THREE.MathUtils.lerp(-18, -22, t) + Math.sin(t * Math.PI) * 6.5;

      const tNext = Math.min(1, t + 0.01);
      const nx = THREE.MathUtils.lerp(-44, 46, tNext);
      const ny = 16.5 + Math.sin(tNext * Math.PI) * 5.2;
      const nz = THREE.MathUtils.lerp(-18, -22, tNext) + Math.sin(tNext * Math.PI) * 6.5;

      this.group.position.set(x, y, z);
      this.group.lookAt(nx, ny, nz);
      this.group.rotateY(-Math.PI / 2);

      if (this.santaArm) {
        this.santaArm.rotation.z = Math.sin(this.time * 7.5) * 0.42;
      }

      this.reindeerLegs.forEach((rl) => {
        const sign = rl.front ? 1 : -1;
        rl.pivot.rotation.z = Math.sin(this.time * 12 + rl.phase) * 0.68 * sign;
      });
      this.reindeerBodies.forEach((rb) => {
        rb.deer.position.y = rb.baseY + Math.sin(this.time * 12 + rb.phase) * 0.14;
      });

      for (let i = 0; i < 6; i++) {
        if (this.dustParticles.length >= this.maxDust) break;
        const warm = Math.random() > 0.25 ? new THREE.Color(0xffdf7a) : new THREE.Color(0xffffff);
        this.dustParticles.push({
          x: x + (Math.random() - 0.5) * 1.4,
          y: y + (Math.random() - 0.5) * 0.9,
          z: z + (Math.random() - 0.5) * 1.4,
          vx: (Math.random() - 0.5) * 0.5,
          vy: -0.6 - Math.random() * 1.1,
          vz: (Math.random() - 0.5) * 0.5,
          col: warm,
          life: 0,
          maxLife: 2.2 + Math.random() * 1.4
        });
      }

      if (t >= 1) {
        this.active = false;
        this.group.visible = false;
        if (this.onComplete) {
          const cb = this.onComplete;
          this.onComplete = null;
          cb();
        }
      }
    }

    for (let i = this.dustParticles.length - 1; i >= 0; i--) {
      const p = this.dustParticles[i];
      p.life += delta;
      if (p.life >= p.maxLife) {
        this.dustParticles.splice(i, 1);
        continue;
      }
      p.x += p.vx * delta;
      p.y += p.vy * delta;
      p.z += p.vz * delta;

      const fade = Math.pow(1 - p.life / p.maxLife, 1.3);
      const twinkle = 0.72 + 0.28 * Math.sin(this.time * 9 + i);
      this.dustPos[i * 3] = p.x;
      this.dustPos[i * 3 + 1] = p.y;
      this.dustPos[i * 3 + 2] = p.z;
      this.dustCol[i * 3] = p.col.r * fade * twinkle;
      this.dustCol[i * 3 + 1] = p.col.g * fade * twinkle;
      this.dustCol[i * 3 + 2] = p.col.b * fade * twinkle;
    }

    for (let i = this.dustParticles.length; i < this.maxDust; i++) {
      this.dustPos[i * 3] = 0;
      this.dustPos[i * 3 + 1] = -9999;
      this.dustPos[i * 3 + 2] = 0;
    }
    this.dustGeo.attributes.position.needsUpdate = true;
    this.dustGeo.attributes.color.needsUpdate = true;
  }
}

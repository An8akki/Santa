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
    this.flightDuration = 10.5; // slow, graceful, majestic sweep across the sky!
    this.time = 0;
    this.onComplete = null;

    this.buildSleighAndSanta();
    this.buildReindeerTeam();
    this.buildStardustTrail();

    this.group.visible = false;
    this.group.scale.setScalar(1.38);
    this.scene.add(this.group);
  }

  buildSleighAndSanta() {
    const redMat = new THREE.MeshStandardMaterial({ color: 0xc9182b, roughness: 0.35, metalness: 0.25, emissive: 0x3a050b, emissiveIntensity: 0.6 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xffcf56, roughness: 0.25, metalness: 0.85, emissive: 0x6b4700, emissiveIntensity: 0.5 });
    const furMat = new THREE.MeshStandardMaterial({ color: 0xf7f7fb, roughness: 0.85 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xffd2b3, roughness: 0.65 });
    const sackMat = new THREE.MeshStandardMaterial({ color: 0x8b4513, roughness: 0.9 });

    const sleigh = new THREE.Group();

    // Curved golden runners
    for (const side of [-0.55, 0.55]) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-1.5, 0, side),
        new THREE.Vector3(0.4, 0, side),
        new THREE.Vector3(1.25, 0.14, side),
        new THREE.Vector3(1.65, 0.58, side),
        new THREE.Vector3(1.42, 0.88, side)
      ]);
      const runner = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.06, 8, false), goldMat);
      sleigh.add(runner);

      // Struts supporting body
      [-0.7, 0.35].forEach((sx) => {
        const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.45, 6), goldMat);
        strut.position.set(sx, 0.22, side);
        sleigh.add(strut);
      });
    }

    // Main sleigh carriage body
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.5, 1.15), redMat);
    base.position.set(-0.15, 0.52, 0);
    sleigh.add(base);

    // Curved high backrest
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.95, 1.15), redMat);
    back.position.set(-1.12, 0.92, 0);
    back.rotation.z = 0.28;
    sleigh.add(back);

    // Gold trim along sleigh sides
    const trim = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.1, 1.2), goldMat);
    trim.position.set(-0.15, 0.78, 0);
    sleigh.add(trim);

    // Glowing front brass headlamp lantern!
    const lampMat = new THREE.MeshStandardMaterial({
      color: 0xfff0b0,
      emissive: 0xffd060,
      emissiveIntensity: 3.4
    });
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 12), lampMat);
    lamp.position.set(1.02, 0.78, 0);
    sleigh.add(lamp);

    this.sleighLight = new THREE.PointLight(0xffd27a, 14, 24, 1.3);
    this.sleighLight.position.set(1.0, 1.0, 0);
    sleigh.add(this.sleighLight);

    // Overflowing brown toy sack with colorful gift corners poking out
    const sack = new THREE.Mesh(new THREE.SphereGeometry(0.56, 14, 12), sackMat);
    sack.position.set(-0.68, 1.06, 0);
    sack.scale.set(0.85, 1.08, 0.95);
    sleigh.add(sack);

    const pokeColors = [0xff4d6d, 0x2ec4b6, 0xffd166];
    pokeColors.forEach((col, i) => {
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.28, 0.28),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.4, emissive: col, emissiveIntensity: 0.2 })
      );
      box.position.set(-0.78 + i * 0.16, 1.54, (i - 1) * 0.2);
      box.rotation.set(0.3, i * 0.7, 0.2);
      sleigh.add(box);
    });

    // Santa Claus!
    const santa = new THREE.Group();
    santa.position.set(0.18, 0.76, 0);

    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 12), redMat);
    torso.position.y = 0.42;
    torso.scale.set(0.95, 1.1, 1.0);
    santa.add(torso);

    // Fur coat trim collar
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.08, 8, 16), furMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.82;
    santa.add(collar);

    // Head + beard
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), skinMat);
    head.position.set(0.02, 1.02, 0);
    santa.add(head);

    const beard = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 10), furMat);
    beard.position.set(0.15, 0.9, 0);
    beard.scale.set(0.85, 1.1, 0.95);
    santa.add(beard);

    // Pointed Santa hat with pom-pom
    const hatBrim = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.065, 8, 16), furMat);
    hatBrim.rotation.x = Math.PI / 2;
    hatBrim.position.set(0.02, 1.18, 0);
    santa.add(hatBrim);

    const hatCone = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.56, 12), redMat);
    hatCone.position.set(-0.14, 1.38, 0);
    hatCone.rotation.z = 0.58;
    santa.add(hatCone);

    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), furMat);
    pom.position.set(-0.32, 1.56, 0);
    santa.add(pom);

    // Santa's waving arm!
    this.santaArm = new THREE.Group();
    this.santaArm.position.set(0.1, 0.72, 0.36);
    const armMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.52, 8), redMat);
    armMesh.position.set(0.06, 0.22, 0.06);
    armMesh.rotation.x = -0.35;
    const glove = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), furMat);
    glove.position.set(0.08, 0.48, 0.14);
    this.santaArm.add(armMesh, glove);
    santa.add(this.santaArm);

    sleigh.add(santa);
    this.group.add(sleigh);
  }

  buildReindeerTeam() {
    const deerMat = new THREE.MeshStandardMaterial({ color: 0x7c4c29, roughness: 0.78, emissive: 0x261205, emissiveIntensity: 0.45 });
    const bellyMat = new THREE.MeshStandardMaterial({ color: 0xb6865e, roughness: 0.85 });
    const antlerMat = new THREE.MeshStandardMaterial({ color: 0x452c1b, roughness: 0.9 });
    const reinMat = new THREE.MeshBasicMaterial({ color: 0xffd770 });

    // 3 graceful pairs (6 reindeer) leading forward along +X axis; front right lead is Rudolph!
    const pairs = [
      { x: 3.1, zSpread: 0.65, rudolph: false },
      { x: 5.1, zSpread: 0.65, rudolph: false },
      { x: 7.1, zSpread: 0.48, rudolph: true }
    ];

    pairs.forEach((p, pairIdx) => {
      const sides = p.rudolph ? [0] : [-1, 1];
      sides.forEach((side, sIdx) => {
        const deer = new THREE.Group();
        const isRudolph = p.rudolph;
        const z = side * p.zSpread;

        // Body
        const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.68, 6, 12), deerMat);
        body.rotation.z = Math.PI / 2;
        deer.add(body);

        // Chest fur
        const chest = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 10), bellyMat);
        chest.position.set(0.32, -0.02, 0);
        deer.add(chest);

        // Neck & head
        const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 0.5, 8), deerMat);
        neck.position.set(0.45, 0.28, 0);
        neck.rotation.z = -0.5;
        deer.add(neck);

        const head = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.22, 0.2), deerMat);
        head.position.set(0.68, 0.48, 0);
        deer.add(head);

        // Branching antlers
        [-0.08, 0.08].forEach((az) => {
          const main = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.026, 0.48, 5), antlerMat);
          main.position.set(0.58, 0.78, az * 1.4);
          main.rotation.z = 0.45;
          main.rotation.x = az * 2.2;
          deer.add(main);
          const tine = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.22, 4), antlerMat);
          tine.position.set(0.66, 0.84, az * 2.0);
          tine.rotation.z = -0.35;
          deer.add(tine);
        });

        // Glowing red nose for Rudolph!
        if (isRudolph) {
          const noseMat = new THREE.MeshStandardMaterial({
            color: 0xff2233,
            emissive: 0xff1122,
            emissiveIntensity: 5.5
          });
          const nose = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 12), noseMat);
          nose.position.set(0.88, 0.48, 0);
          deer.add(nose);

          const noseLight = new THREE.PointLight(0xff2233, 12, 16, 1.4);
          noseLight.position.set(0.95, 0.5, 0);
          deer.add(noseLight);
        }

        // 4 Animated galloping legs
        const legOffsets = [
          { lx: 0.28, lz: -0.11, front: true },
          { lx: 0.28, lz: 0.11, front: true },
          { lx: -0.28, lz: -0.11, front: false },
          { lx: -0.28, lz: 0.11, front: false }
        ];
        legOffsets.forEach((lo) => {
          const pivot = new THREE.Group();
          pivot.position.set(lo.lx, -0.12, lo.lz);
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.03, 0.52, 6), deerMat);
          leg.position.y = -0.24;
          pivot.add(leg);
          deer.add(pivot);
          this.reindeerLegs.push({ pivot, front: lo.front, phase: pairIdx * 0.8 + sIdx * 0.4 });
        });

        // Tiny glowing tail
        const tail = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), bellyMat);
        tail.position.set(-0.52, 0.1, 0);
        deer.add(tail);

        deer.position.set(p.x, 0.25, z);
        this.group.add(deer);
        this.reindeerBodies.push({ deer, baseY: 0.25, phase: pairIdx * 0.7 + sIdx * 0.35 });

        // Golden harness rein line back to previous anchor
        const prevX = pairIdx === 0 ? 1.0 : pairs[pairIdx - 1].x + 0.25;
        const prevZ = pairIdx === 0 ? side * 0.35 : (p.rudolph ? 0 : side * pairs[pairIdx - 1].zSpread);
        const reinGeo = new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(prevX, pairIdx === 0 ? 0.72 : 0.35, prevZ),
          new THREE.Vector3(p.x - 0.15, 0.38, z)
        ]);
        this.group.add(new THREE.Line(reinGeo, reinMat));
      });
    });
  }

  buildStardustTrail() {
    this.maxDust = 550;
    this.dustGeo = new THREE.BufferGeometry();
    this.dustPos = new Float32Array(this.maxDust * 3);
    this.dustCol = new Float32Array(this.maxDust * 3);
    this.dustGeo.setAttribute('position', new THREE.BufferAttribute(this.dustPos, 3));
    this.dustGeo.setAttribute('color', new THREE.BufferAttribute(this.dustCol, 3));

    const mat = new THREE.PointsMaterial({
      size: 0.72,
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

      // Majestic slow curved arc sweeping left-to-right across the moonlit sky above the tree!
      const x = THREE.MathUtils.lerp(-44, 46, t);
      const y = 16.5 + Math.sin(t * Math.PI) * 5.2 + Math.sin(this.time * 2.2) * 0.35;
      const z = THREE.MathUtils.lerp(-18, -22, t) + Math.sin(t * Math.PI) * 6.5;

      // Smooth tangent orientation
      const tNext = Math.min(1, t + 0.01);
      const nx = THREE.MathUtils.lerp(-44, 46, tNext);
      const ny = 16.5 + Math.sin(tNext * Math.PI) * 5.2;
      const nz = THREE.MathUtils.lerp(-18, -22, tNext) + Math.sin(tNext * Math.PI) * 6.5;

      this.group.position.set(x, y, z);
      this.group.lookAt(nx, ny, nz);
      this.group.rotateY(-Math.PI / 2); // align +X forward axis to flight tangent

      // Animate Santa waving happily
      if (this.santaArm) {
        this.santaArm.rotation.z = Math.sin(this.time * 7.5) * 0.42;
      }

      // Animate reindeer galloping legs & graceful bobbing
      this.reindeerLegs.forEach((rl) => {
        const sign = rl.front ? 1 : -1;
        rl.pivot.rotation.z = Math.sin(this.time * 12 + rl.phase) * 0.65 * sign;
      });
      this.reindeerBodies.forEach((rb) => {
        rb.deer.position.y = rb.baseY + Math.sin(this.time * 12 + rb.phase) * 0.14;
      });

      // Emit glittering golden stardust falling from sleigh runners!
      for (let i = 0; i < 6; i++) {
        if (this.dustParticles.length >= this.maxDust) break;
        const jitterX = (Math.random() - 0.5) * 1.4;
        const jitterY = (Math.random() - 0.5) * 0.9;
        const jitterZ = (Math.random() - 0.5) * 1.4;
        const warm = Math.random() > 0.25 ? new THREE.Color(0xffdf7a) : new THREE.Color(0xffffff);
        this.dustParticles.push({
          x: x + jitterX,
          y: y + jitterY,
          z: z + jitterZ,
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

    // Update falling stardust particles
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


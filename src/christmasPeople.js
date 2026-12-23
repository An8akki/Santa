import * as THREE from 'three';
import { getSnowGroundHeight } from './snowWorld.js';

function createSweaterTexture(base, stripe1, stripe2) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 128, 128);

  // Festive fair-isle knit horizontal bands & diamond pattern
  ctx.fillStyle = stripe1;
  ctx.fillRect(0, 22, 128, 16);
  ctx.fillRect(0, 86, 128, 14);

  ctx.fillStyle = stripe2;
  for (let x = 8; x < 128; x += 20) {
    ctx.beginPath();
    ctx.moveTo(x, 48); ctx.lineTo(x + 8, 60); ctx.lineTo(x, 72); ctx.lineTo(x - 8, 60);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = stripe1;
  for (let x = 4; x < 128; x += 12) {
    ctx.beginPath(); ctx.arc(x, 30, 3, 0, Math.PI * 2); ctx.fill();
  }
  return new THREE.CanvasTexture(c);
}

export class ChristmasFamilies {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.parents = [];
    this.kids = [];
    this.snowballs = [];
    this.time = 0;

    this.buildParents();
    this.buildPlayingKids();
    this.scene.add(this.group);
  }

  createParent({ x, z, rot, coatColor, scarfColor, hatColor, waveSide = 1 }) {
    const g = new THREE.Group();
    const y = getSnowGroundHeight(x, z);

    const coatMat = new THREE.MeshStandardMaterial({ color: coatColor, roughness: 0.78 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e2530, roughness: 0.85 });
    const bootMat = new THREE.MeshStandardMaterial({ color: 0x3b2416, roughness: 0.75 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xf4c6a8, roughness: 0.62 });
    const scarfMat = new THREE.MeshStandardMaterial({ color: scarfColor, roughness: 0.85 });
    const hatMat = new THREE.MeshStandardMaterial({ color: hatColor, roughness: 0.85 });
    const furMat = new THREE.MeshStandardMaterial({ color: 0xf4f4f8, roughness: 0.9 });

    // Boots & legs
    [-0.14, 0.14].forEach((lx) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.72, 8), pantsMat);
      leg.position.set(lx, 0.36, 0);
      leg.castShadow = true;
      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.28), bootMat);
      boot.position.set(lx, 0.07, 0.05);
      g.add(leg, boot);
    });

    // Long warm winter coat
    const coat = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.36, 0.96, 12), coatMat);
    coat.position.y = 1.04;
    coat.castShadow = true;
    g.add(coat);

    // Coat fur hem
    const hem = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.045, 8, 16), furMat);
    hem.rotation.x = Math.PI / 2;
    hem.position.y = 0.58;
    g.add(hem);

    // Knitted scarf
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.06, 8, 16), scarfMat);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = 1.52;
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.42, 0.04), scarfMat);
    tail.position.set(0.14, 1.32, 0.2);
    tail.rotation.z = -0.18;
    g.add(scarf, tail);

    // Head + knitted winter hat + hair/eyes
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 12), skinMat);
    head.position.y = 1.72;
    head.castShadow = true;
    g.add(head);

    [-0.07, 0.07].forEach((ex) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), pantsMat);
      eye.position.set(ex, 1.75, 0.18);
      g.add(eye);
    });

    const beanie = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), hatMat);
    beanie.position.y = 1.78;
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.052, 8, 16), furMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = 1.84;
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), furMat);
    pom.position.y = 2.02;
    g.add(beanie, cuff, pom);

    // Arms (one waving gently, one relaxed holding warm mug)
    const armPivot = new THREE.Group();
    armPivot.position.set(waveSide * 0.3, 1.42, 0);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.07, 0.54, 8), coatMat);
    arm.position.y = -0.24;
    const mitten = new THREE.Mesh(new THREE.SphereGeometry(0.072, 8, 8), scarfMat);
    mitten.position.y = -0.5;
    armPivot.add(arm, mitten);
    g.add(armPivot);

    const otherArm = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.07, 0.5, 8), coatMat);
    otherArm.position.set(-waveSide * 0.3, 1.18, 0.12);
    otherArm.rotation.x = -0.55;
    g.add(otherArm);
    const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.048, 0.11, 8), new THREE.MeshStandardMaterial({ color: 0xc9182b, roughness: 0.3 }));
    mug.position.set(-waveSide * 0.3, 1.1, 0.36);
    g.add(mug);

    g.position.set(x, y - 0.04, z);
    g.rotation.y = rot;
    this.group.add(g);
    this.parents.push({ group: g, armPivot, waveSide, phase: Math.random() * Math.PI * 2 });
  }

  createKid({ centerX, centerZ, rx, rz, speed, phase, sweaterBase, stripe1, stripe2, hatColor, scarfColor }) {
    const g = new THREE.Group();
    const sweaterMat = new THREE.MeshStandardMaterial({
      map: createSweaterTexture(sweaterBase, stripe1, stripe2),
      roughness: 0.82
    });
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x263248, roughness: 0.85 });
    const bootMat = new THREE.MeshStandardMaterial({ color: 0x452b1c, roughness: 0.72 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xffd2b5, roughness: 0.62 });
    const cheekMat = new THREE.MeshStandardMaterial({ color: 0xf49894, roughness: 0.7 });
    const hatMat = new THREE.MeshStandardMaterial({ color: hatColor, roughness: 0.85 });
    const scarfMat = new THREE.MeshStandardMaterial({ color: scarfColor, roughness: 0.85 });
    const pomMat = new THREE.MeshStandardMaterial({ color: 0xfafafa, roughness: 0.9 });

    // Running legs (pivots at hip!)
    const leftLeg = new THREE.Group(); leftLeg.position.set(-0.095, 0.44, 0);
    const ll = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.052, 0.42, 8), pantsMat); ll.position.y = -0.2;
    const lb = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.2), bootMat); lb.position.set(0, -0.4, 0.04);
    leftLeg.add(ll, lb);

    const rightLeg = new THREE.Group(); rightLeg.position.set(0.095, 0.44, 0);
    const rl = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.052, 0.42, 8), pantsMat); rl.position.y = -0.2;
    const rb = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.2), bootMat); rb.position.set(0, -0.4, 0.04);
    rightLeg.add(rl, rb);
    g.add(leftLeg, rightLeg);

    // Colorful knitted sweater torso!
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.23, 0.48, 12), sweaterMat);
    torso.position.y = 0.68;
    torso.castShadow = true;
    g.add(torso);

    // Cozy scarf fluttering behind while running
    const scarfRing = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.045, 8, 14), scarfMat);
    scarfRing.rotation.x = Math.PI / 2; scarfRing.position.y = 0.93;
    const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.34, 0.03), scarfMat);
    scarfTail.position.set(0.04, 0.86, -0.24); scarfTail.rotation.x = 0.9;
    g.add(scarfRing, scarfTail);

    // Cheerful child head + rosy cheeks + bobble beanie
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 12), skinMat);
    head.position.y = 1.1; head.castShadow = true;
    g.add(head);

    [-0.08, 0.08].forEach((cx) => {
      const ck = new THREE.Mesh(new THREE.SphereGeometry(0.036, 6, 6), cheekMat);
      ck.position.set(cx, 1.07, 0.14); g.add(ck);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.019, 6, 6), pantsMat);
      eye.position.set(cx * 0.72, 1.13, 0.155); g.add(eye);
    });

    const beanie = new THREE.Mesh(new THREE.SphereGeometry(0.178, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), hatMat);
    beanie.position.y = 1.14;
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.044, 8, 14), pomMat);
    cuff.rotation.x = Math.PI / 2; cuff.position.y = 1.2;
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), pomMat);
    pom.position.y = 1.37;
    g.add(beanie, cuff, pom);

    // Swinging sweater arms with warm mittens
    const leftArm = new THREE.Group(); leftArm.position.set(-0.24, 0.86, 0);
    const la = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.055, 0.36, 8), sweaterMat); la.position.y = -0.17;
    const lm = new THREE.Mesh(new THREE.SphereGeometry(0.058, 8, 8), scarfMat); lm.position.y = -0.35;
    leftArm.add(la, lm);

    const rightArm = new THREE.Group(); rightArm.position.set(0.24, 0.86, 0);
    const ra = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.055, 0.36, 8), sweaterMat); ra.position.y = -0.17;
    const rm = new THREE.Mesh(new THREE.SphereGeometry(0.058, 8, 8), scarfMat); rm.position.y = -0.35;
    rightArm.add(ra, rm);
    g.add(leftArm, rightArm);

    this.group.add(g);
    this.kids.push({
      group: g, leftLeg, rightLeg, leftArm, rightArm, scarfTail,
      centerX, centerZ, rx, rz, speed, phase
    });
  }

  buildParents() {
    // Cozy parents standing warmly outside the lit Christmas cottages watching their kids play
    this.createParent({ x: -5.4, z: 14.8, rot: 0.9, coatColor: 0x7c1f2b, scarfColor: 0xffd166, hatColor: 0x213555, waveSide: 1 });
    this.createParent({ x: -6.1, z: 13.7, rot: 1.05, coatColor: 0x264653, scarfColor: 0xe63946, hatColor: 0xd9c2a3, waveSide: -1 });

    this.createParent({ x: 5.5, z: 13.2, rot: -1.1, coatColor: 0x3b5249, scarfColor: 0xf4a261, hatColor: 0x8d2b2b, waveSide: 1 });
    this.createParent({ x: 6.1, z: 12.1, rot: -0.95, coatColor: 0x9b6b43, scarfColor: 0x2a9d8f, hatColor: 0x2b2d42, waveSide: -1 });

    this.createParent({ x: -6.8, z: 5.4, rot: 1.2, coatColor: 0x2d3a5c, scarfColor: 0xffb703, hatColor: 0x9e2a2b, waveSide: 1 });
    this.createParent({ x: 6.9, z: 4.5, rot: -1.25, coatColor: 0x6b2737, scarfColor: 0xf1faee, hatColor: 0x1d3557, waveSide: -1 });
  }

  buildPlayingKids() {
    // 6 cheerful kids wearing colorful knitted fair-isle sweaters running & playing in the snow!
    const kidConfigs = [
      { centerX: -3.2, centerZ: 14.8, rx: 1.8, rz: 1.4, speed: 1.15, phase: 0.0, sweaterBase: '#d62839', stripe1: '#fff4d6', stripe2: '#ffd166', hatColor: 0x1d5c42, scarfColor: 0xffd166 },
      { centerX: -3.2, centerZ: 14.8, rx: 1.8, rz: 1.4, speed: 1.15, phase: 2.8, sweaterBase: '#1d6f8a', stripe1: '#ffd166', stripe2: '#ffffff', hatColor: 0xd62839, scarfColor: 0xffffff },
      { centerX: 3.4,  centerZ: 12.6, rx: 1.9, rz: 1.5, speed: 1.25, phase: 1.1, sweaterBase: '#2a9d6f', stripe1: '#ffd166', stripe2: '#e63946', hatColor: 0x264653, scarfColor: 0xe63946 },
      { centerX: 3.4,  centerZ: 12.6, rx: 1.9, rz: 1.5, speed: 1.25, phase: 4.2, sweaterBase: '#e88b26', stripe1: '#fff8e7', stripe2: '#7c1f2b', hatColor: 0x1d3557, scarfColor: 0xffd166 },
      { centerX: -4.2, centerZ: 4.8,  rx: 2.2, rz: 1.8, speed: 1.05, phase: 0.6, sweaterBase: '#6a4c93', stripe1: '#ffca3a', stripe2: '#ffffff', hatColor: 0xc9182b, scarfColor: 0xffca3a },
      { centerX: 4.3,  centerZ: 3.8,  rx: 2.1, rz: 1.6, speed: 1.12, phase: 2.2, sweaterBase: '#e05780', stripe1: '#ffffff', stripe2: '#ffd166', hatColor: 0x2a9d8f, scarfColor: 0xfff3b0 }
    ];
    kidConfigs.forEach((cfg) => this.createKid(cfg));

    // Playful tossed snowball arching between the front kids!
    this.sbMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    this.group.add(this.sbMesh);
  }

  update(delta) {
    this.time += delta;

    // Parents breathe gently & wave warmly toward the children/visitor
    this.parents.forEach((p) => {
      p.armPivot.rotation.z = p.waveSide * (2.25 + Math.sin(this.time * 3.8 + p.phase) * 0.34);
      p.group.rotation.x = Math.sin(this.time * 1.1 + p.phase) * 0.025;
    });

    // Kids run joyfully in snow loops with pumping arms, legs, hops & fluttering scarves!
    this.kids.forEach((k, idx) => {
      const a = this.time * k.speed + k.phase;
      const x = k.centerX + Math.cos(a) * k.rx;
      const z = k.centerZ + Math.sin(a) * k.rz;
      const nx = k.centerX + Math.cos(a + 0.05) * k.rx;
      const nz = k.centerZ + Math.sin(a + 0.05) * k.rz;
      const groundY = getSnowGroundHeight(x, z);
      const hop = Math.abs(Math.sin(this.time * 7.2 + idx * 1.3)) * 0.14;

      k.group.position.set(x, groundY + hop, z);
      k.group.lookAt(nx, groundY + hop, nz);

      const stride = Math.sin(this.time * 8.4 + idx * 1.3) * 0.72;
      k.leftLeg.rotation.x = stride;
      k.rightLeg.rotation.x = -stride;
      k.leftArm.rotation.x = -stride * 0.85;
      k.rightArm.rotation.x = stride * 0.85;
      k.scarfTail.rotation.x = 0.85 + Math.sin(this.time * 10 + idx) * 0.28;
    });

    // Cheerful snowball arcing playfully between the front pair of kids
    if (this.kids.length >= 2 && this.sbMesh) {
      const t = (this.time * 0.65) % 1;
      const a = this.kids[0].group.position;
      const b = this.kids[1].group.position;
      this.sbMesh.position.lerpVectors(t < 0.5 ? a : b, t < 0.5 ? b : a, (t % 0.5) * 2);
      this.sbMesh.position.y += 1.0 + Math.sin((t % 0.5) * 2 * Math.PI) * 1.2;
    }
  }
}

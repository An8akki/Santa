import * as THREE from 'three';

export class Rangoli {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.isDrawn = false;
    this.progress = 0; // 0 to 1
    this.swirlParticles = null;
    this.time = 0;

    this.createTextureMesh();
    this.createSwirlParticles();
    this.scene.add(this.group);
  }

  createRangoliCanvas() {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 1024;
    const ctx = canvas.getContext('2d');
    const cx = 512, cy = 512;

    ctx.clearRect(0, 0, 1024, 1024);

    // Color palette
    const gold = '#f5b041';
    const saffron = '#e67e22';
    const vermilion = '#c0392b';
    const magenta = '#af1281';
    const teal = '#16a085';
    const white = '#fdfefe';

    // Helper to draw petal
    function drawPetal(angle, rInner, rOuter, width, color) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.moveTo(0, -rInner);
      ctx.bezierCurveTo(width, -rInner - (rOuter - rInner) * 0.5, width * 0.7, -rOuter, 0, -rOuter);
      ctx.bezierCurveTo(-width * 0.7, -rOuter, -width, -rInner - (rOuter - rInner) * 0.5, 0, -rInner);
      ctx.fillStyle = color;
      ctx.shadowColor = color;
      ctx.shadowBlur = 10;
      ctx.fill();
      ctx.strokeStyle = white;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();
    }

    // Outer concentric decorative rings
    ctx.lineWidth = 4;
    ctx.strokeStyle = gold;
    ctx.beginPath();
    ctx.arc(cx, cy, 470, 0, Math.PI * 2);
    ctx.stroke();

    ctx.lineWidth = 6;
    ctx.strokeStyle = vermilion;
    ctx.beginPath();
    ctx.arc(cx, cy, 455, 0, Math.PI * 2);
    ctx.stroke();

    // Outer ring dots
    const numOuterDots = 48;
    for (let i = 0; i < numOuterDots; i++) {
      const a = (i / numOuterDots) * Math.PI * 2;
      const x = cx + Math.cos(a) * 440;
      const y = cy + Math.sin(a) * 440;
      ctx.fillStyle = i % 2 === 0 ? white : gold;
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Outer Lotus Petals (24 petals)
    const petals1 = 24;
    for (let i = 0; i < petals1; i++) {
      const a = (i / petals1) * Math.PI * 2;
      drawPetal(a, 320, 430, 36, i % 2 === 0 ? vermilion : magenta);
    }

    // Mid Concentric Ring
    ctx.lineWidth = 5;
    ctx.strokeStyle = saffron;
    ctx.beginPath();
    ctx.arc(cx, cy, 310, 0, Math.PI * 2);
    ctx.stroke();

    // Middle Peacocks / Paisley Petals (16 petals)
    const petals2 = 16;
    for (let i = 0; i < petals2; i++) {
      const a = (i / petals2) * Math.PI * 2 + Math.PI / petals2;
      drawPetal(a, 200, 310, 32, i % 2 === 0 ? teal : saffron);
    }

    // Inner Geometric Ring
    ctx.lineWidth = 4;
    ctx.strokeStyle = white;
    ctx.beginPath();
    ctx.arc(cx, cy, 195, 0, Math.PI * 2);
    ctx.stroke();

    // Inner Lotus Petals (12 petals)
    const petals3 = 12;
    for (let i = 0; i < petals3; i++) {
      const a = (i / petals3) * Math.PI * 2;
      drawPetal(a, 110, 195, 26, gold);
    }

    // Central circular pedestal for Diya base
    ctx.beginPath();
    ctx.arc(cx, cy, 105, 0, Math.PI * 2);
    ctx.fillStyle = vermilion;
    ctx.fill();
    ctx.strokeStyle = gold;
    ctx.lineWidth = 5;
    ctx.stroke();

    // Little dots in central ring
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const x = cx + Math.cos(a) * 85;
      const y = cy + Math.sin(a) * 85;
      ctx.fillStyle = white;
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    return canvas;
  }

  createTextureMesh() {
    const canvas = this.createRangoliCanvas();
    const texture = new THREE.CanvasTexture(canvas);
    texture.anisotropy = 8;

    const geo = new THREE.PlaneGeometry(5.4, 5.4);
    this.material = new THREE.MeshStandardMaterial({
      map: texture,
      transparent: true,
      opacity: 0,
      roughness: 0.8,
      metalness: 0.1,
      depthWrite: false
    });

    this.mesh = new THREE.Mesh(geo, this.material);
    this.mesh.rotation.x = -Math.PI / 2;
    this.mesh.position.y = 0.012; // just barely above floor to avoid z-fighting
    this.mesh.scale.set(0.01, 0.01, 0.01);
    this.group.add(this.mesh);
  }

  createSwirlParticles() {
    const count = 350;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const angles = new Float32Array(count);
    const radii = new Float32Array(count);
    const speeds = new Float32Array(count);

    const palette = [
      new THREE.Color(0xf5b041),
      new THREE.Color(0xe67e22),
      new THREE.Color(0xc0392b),
      new THREE.Color(0xaf1281),
      new THREE.Color(0x16a085),
      new THREE.Color(0xffffff)
    ];

    for (let i = 0; i < count; i++) {
      const col = palette[Math.floor(Math.random() * palette.length)];
      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;

      angles[i] = Math.random() * Math.PI * 2;
      radii[i] = 0.2 + Math.random() * 2.5;
      speeds[i] = 1.5 + Math.random() * 2.5;

      pos[i * 3] = 0;
      pos[i * 3 + 1] = 0.05;
      pos[i * 3 + 2] = 0;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    this.swirlAngles = angles;
    this.swirlRadii = radii;
    this.swirlSpeeds = speeds;

    const mat = new THREE.PointsMaterial({
      size: 0.08,
      vertexColors: true,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending
    });

    this.swirlParticles = new THREE.Points(geo, mat);
    this.group.add(this.swirlParticles);
  }

  draw() {
    this.isDrawn = true;
  }

  update(delta) {
    this.time += delta;

    if (this.isDrawn && this.progress < 1) {
      this.progress = Math.min(1, this.progress + delta * 0.45);
      
      // Expand mesh scale & opacity
      const scale = THREE.MathUtils.lerp(0.01, 1.0, this.progress);
      this.mesh.scale.set(scale, scale, scale);
      this.material.opacity = Math.min(0.96, this.progress * 1.2);

      // Swirl particles active during drawing
      this.swirlParticles.material.opacity = (1 - this.progress) * 0.95;
      const pos = this.swirlParticles.geometry.attributes.position.array;

      for (let i = 0; i < pos.length / 3; i++) {
        this.swirlAngles[i] += this.swirlSpeeds[i] * delta * 2;
        const currentR = this.swirlRadii[i] * this.progress;
        pos[i * 3] = Math.cos(this.swirlAngles[i]) * currentR;
        pos[i * 3 + 1] = 0.05 + Math.sin(this.time * 5 + i) * 0.08 * (1 - this.progress);
        pos[i * 3 + 2] = Math.sin(this.swirlAngles[i]) * currentR;
      }
      this.swirlParticles.geometry.attributes.position.needsUpdate = true;
    } else if (this.isDrawn && this.progress >= 1) {
      // Gentle breathing glow on rangoli
      const pulse = Math.sin(this.time * 2) * 0.04;
      this.material.opacity = 0.92 + pulse;
      this.swirlParticles.material.opacity = 0;
    }
  }
}


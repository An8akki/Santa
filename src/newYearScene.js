import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import gsap from 'gsap';

import { MemoriesDeskScene, SunsetAndPortalScene } from './nyMemoriesAndPortal.js';
import { CosmicTunnelScene, FirstSunriseScene } from './nyCosmosAndSunrise.js';
import { EnchantedGardenScene } from './nyGarden.js';
import { nySound } from './newYearAudio.js';

export class NewYearScene {
  constructor(container, callbacks = {}) {
    this.container = container;
    this.cb = callbacks; // { onFlash(color, dur, peak) }
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.activeScene = 0;
    this.disposed = false;
    this.rafId = null;
    this.lastTime = performance.now();
    this.fwTimer = null;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x030308);
    this.scene.fog = new THREE.FogExp2(0x060612, 0.008);

    this.camera = new THREE.PerspectiveCamera(48, this.width / this.height, 0.1, 220);
    this.lookTarget = new THREE.Vector3(0, 0.5, 120);
    this.camera.position.set(0, 3.6, 126.2);
    this.camera.lookAt(this.lookTarget);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(this.width, this.height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.container.appendChild(this.renderer.domElement);

    try {
      this.composer = new EffectComposer(this.renderer);
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      this.composer.addPass(new UnrealBloomPass(new THREE.Vector2(this.width, this.height), 0.56, 0.54, 0.8));
      this.composer.addPass(new OutputPass());
    } catch (_) {
      this.composer = null;
    }

    // Distant ambient + subtle sky hemisphere
    this.scene.add(new THREE.AmbientLight(0xb8c4f0, 0.35));

    // All world zones live along Z axis for instant cinematic travel
    this.memories = new MemoriesDeskScene(this.scene);
    this.sunset = new SunsetAndPortalScene(this.scene);
    this.cosmos = new CosmicTunnelScene(this.scene);
    this.sunrise = new FirstSunriseScene(this.scene);
    this.garden = new EnchantedGardenScene(this.scene);

    // Subtle distant fireworks for final scene above the garden
    this.initGardenFireworks();

    this.onResizeBound = () => this.onResize();
    window.addEventListener('resize', this.onResizeBound);

    this.goToScene(0);
    this.animate();
  }

  initGardenFireworks() {
    this.fwMax = 1400;
    this.fwGeo = new THREE.BufferGeometry();
    this.fwPos = new Float32Array(this.fwMax * 3);
    this.fwCol = new Float32Array(this.fwMax * 3);
    this.fwGeo.setAttribute('position', new THREE.BufferAttribute(this.fwPos, 3));
    this.fwGeo.setAttribute('color', new THREE.BufferAttribute(this.fwCol, 3));

    const c = document.createElement('canvas'); c.width = 64; c.height = 64;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,225,145,0.85)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);

    this.fwPoints = new THREE.Points(this.fwGeo, new THREE.PointsMaterial({
      size: 0.78, map: new THREE.CanvasTexture(c), transparent: true, vertexColors: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false
    }));
    this.fwParticles = [];
    this.garden.group.add(this.fwPoints);
  }

  spawnGardenFirework() {
    const x = (Math.random() - 0.5) * 32;
    const y = 14 + Math.random() * 8;
    const z = -22 - Math.random() * 14;
    const pal = [new THREE.Color(0xffd76a), new THREE.Color(0xff99c8), new THREE.Color(0xa0c4ff), new THREE.Color(0xfff3d1)];
    const c1 = pal[Math.floor(Math.random() * pal.length)];
    const c2 = new THREE.Color(0xffffff);
    nySound.playFireworkPop(x);
    for (let i = 0; i < 85; i++) {
      if (this.fwParticles.length >= this.fwMax) break;
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(Math.random() * 2 - 1);
      const sp = 2.6 + Math.random() * 5.2;
      this.fwParticles.push({
        x, y, z,
        vx: Math.sin(ph) * Math.cos(th) * sp,
        vy: Math.cos(ph) * sp,
        vz: Math.sin(ph) * Math.sin(th) * sp,
        col: Math.random() > 0.35 ? c1 : c2,
        life: 0, maxLife: 1.5 + Math.random() * 0.8
      });
    }
  }

  toggleZoneVisibility(idx) {
    this.memories.group.visible = idx === 0;
    this.sunset.group.visible = idx === 1 || idx === 2;
    this.cosmos.group.visible = idx === 3;
    this.sunrise.group.visible = idx === 4;
    this.garden.group.visible = idx >= 5;
  }

  goToScene(idx) {
    this.activeScene = idx;
    gsap.killTweensOf(this.camera.position);
    gsap.killTweensOf(this.lookTarget);

    if (this.fwTimer) {
      clearInterval(this.fwTimer);
      this.fwTimer = null;
    }

    const flash = (color, dur = 0.65) => {
      if (this.cb.onFlash) this.cb.onFlash(color, dur);
    };

    switch (idx) {
      case 0: { // SCENE 1 — MEMORIES OF 2026
        this.toggleZoneVisibility(0);
        nySound.setMood('nostalgic');
        this.scene.fog.density = 0.025;
        this.scene.fog.color.setHex(0x060612);
        this.memories.revealAmount = 0;
        this.memories.floatAmount = 0;
        this.camera.position.set(0.3, 3.3, 125.6);
        this.lookTarget.set(0, 0.35, 120);
        gsap.to(this.memories, { revealAmount: 1, duration: 3.4, delay: 0.3, ease: 'power2.out' });
        gsap.to(this.memories, { floatAmount: 1, duration: 6.5, delay: 3.2, ease: 'power1.inOut' });
        gsap.to(this.camera.position, { x: -0.6, y: 3.9, z: 127.6, duration: 14, ease: 'sine.inOut' });
        gsap.to(this.lookTarget, { y: 1.25, duration: 12, delay: 2.5, ease: 'sine.inOut' });
        break;
      }
      case 1: { // SCENE 2 — THE LAST SUNSET
        flash('#140d22', 0.9);
        this.toggleZoneVisibility(1);
        nySound.setMood('nostalgic');
        this.scene.fog.density = 0.008;
        this.scene.fog.color.setHex(0x060612);
        this.sunset.sunsetProgress = 0;
        this.sunset.portalStrength = 0;
        this.sunset.absorbProgress = 0;
        this.camera.position.set(0, 4.4, 21);
        this.lookTarget.set(0, 4.8, -32);
        gsap.to(this.sunset, { sunsetProgress: 0.92, duration: 18, ease: 'sine.inOut' });
        gsap.to(this.camera.position, { z: 16, y: 4.1, duration: 16, ease: 'sine.inOut' });
        break;
      }
      case 2: { // SCENE 3 — THE MAGICAL PORTAL
        this.toggleZoneVisibility(2);
        nySound.setMood('wonder');
        nySound.playPortalCharge();
        gsap.to(this.sunset, { sunsetProgress: 1.0, duration: 2.5 });
        gsap.to(this.sunset, { portalStrength: 1.0, duration: 3.6, ease: 'power2.out' });
        gsap.to(this.sunset, { absorbProgress: 1.0, duration: 6.0, delay: 1.8, ease: 'power1.inOut' });
        gsap.to(this.camera.position, { x: 0, y: 5.0, z: 6.8, duration: 4.2, ease: 'power2.inOut' });
        gsap.to(this.lookTarget, { x: 0, y: 6.8, z: -16, duration: 3.8, ease: 'power2.inOut' });
        break;
      }
      case 3: { // SCENE 4 — THROUGH THE PORTAL (COSMIC TUNNEL)
        flash('#ffe8a6', 0.7);
        nySound.playWarpWhoosh();
        nySound.setMood('cosmic');
        this.toggleZoneVisibility(3);
        this.cosmos.warpSpeed = 0.7;
        this.cosmos.dissolve2026 = 0;
        this.camera.position.set(0, 0, -135);
        this.lookTarget.set(0, 0, -240);
        gsap.to(this.cosmos, { warpSpeed: 2.3, duration: 4.5, ease: 'power2.in' });
        gsap.to(this.camera.position, { z: -206, duration: 13.5, ease: 'power1.inOut' });
        gsap.to(this.cosmos, { dissolve2026: 1.0, duration: 4.6, delay: 3.6, ease: 'power2.inOut' });
        break;
      }
      case 4: { // SCENE 5 — THE FIRST SUNRISE OF 2027
        flash('#fff6dc', 1.15);
        nySound.playSunriseSwell();
        nySound.setMood('sunrise');
        this.toggleZoneVisibility(4);
        this.sunrise.sunriseProgress = 0;
        this.sunrise.yearReveal = 0;
        this.camera.position.set(0, 4.2, -376);
        this.lookTarget.set(0, 9.2, -456);
        gsap.to(this.sunrise, { sunriseProgress: 1.0, duration: 9.0, ease: 'power1.inOut' });
        gsap.to(this.sunrise, { yearReveal: 1.0, duration: 3.8, delay: 2.8, ease: 'power2.out' });
        gsap.to(this.camera.position, { y: 6.4, z: -384, duration: 12.0, ease: 'sine.inOut' });
        break;
      }
      case 5: { // SCENE 6 — THE GARDEN OF NEW BEGINNINGS
        flash('#fff4d8', 0.85);
        nySound.setMood('garden');
        this.toggleZoneVisibility(5);
        this.scene.fog.density = 0.0055;
        this.scene.fog.color.setHex(0xe8d9d2);
        this.garden.bloomProgress = 0;
        this.garden.lanternProgress = 0;
        this.camera.position.set(0, 11.4, -592);
        this.lookTarget.set(0, 3.0, -620);
        gsap.to(this.camera.position, { x: -1.8, y: 4.8, z: -602, duration: 11.5, ease: 'power1.inOut' });
        gsap.to(this.lookTarget, { x: 0, y: 2.6, z: -620, duration: 10, ease: 'sine.inOut' });
        gsap.to(this.garden, { bloomProgress: 1.0, duration: 7.0, delay: 0.8, ease: 'power1.out' });
        gsap.to(this.garden, { lanternProgress: 1.0, duration: 7.5, delay: 1.2, ease: 'power1.out' });
        break;
      }
      case 6: { // SCENE 7 — THE WISHING WELL
        this.toggleZoneVisibility(6);
        this.scene.fog.density = 0.0055;
        this.scene.fog.color.setHex(0xe8d9d2);
        this.garden.bloomProgress = 1;
        this.garden.lanternProgress = 1;
        nySound.setMood('garden');
        gsap.to(this.camera.position, { x: 0, y: 4.4, z: -610.2, duration: 3.0, ease: 'power2.inOut' });
        gsap.to(this.lookTarget, { x: 0, y: 2.0, z: -620, duration: 3.0, ease: 'power2.inOut' });
        break;
      }
      case 7: { // FINAL SCENE — HAPPY NEW YEAR 2027
        this.toggleZoneVisibility(7);
        this.scene.fog.density = 0.0055;
        this.scene.fog.color.setHex(0xe8d9d2);
        this.garden.bloomProgress = 1;
        this.garden.lanternProgress = 1;
        nySound.setMood('sunrise');
        gsap.to(this.camera.position, { x: 0, y: 9.2, z: -592, duration: 5.2, ease: 'power2.inOut' });
        gsap.to(this.lookTarget, { x: 0, y: 3.8, z: -622, duration: 5.2, ease: 'power2.inOut' });
        this.spawnGardenFirework();
        this.fwTimer = setInterval(() => this.spawnGardenFirework(), 2600);
        break;
      }
    }
  }

  plantWish(text, onSettled = null) {
    nySound.playCoinSplash();
    // Smoothly sweep camera right up & over the stone rim to watch the coin splash & sink deep to the pebbles!
    gsap.killTweensOf(this.camera.position);
    gsap.killTweensOf(this.lookTarget);

    gsap.timeline()
      .to(this.camera.position, { x: 0, y: 4.55, z: -613.5, duration: 0.75, ease: 'power2.out' })
      .to(this.camera.position, { x: 0, y: 3.45, z: -617.5, duration: 1.65, ease: 'power2.inOut' });
    gsap.timeline()
      .to(this.lookTarget, { x: 0, y: 1.3, z: -620, duration: 0.9, ease: 'power2.out' })
      .to(this.lookTarget, { x: 0, y: -0.25, z: -620, duration: 1.5, ease: 'power2.inOut' });

    this.garden.tossCoin(text, () => {
      // Gently pull camera back to admire the wishing well & colorful garden
      gsap.to(this.camera.position, { x: 0, y: 4.4, z: -610.2, duration: 1.4, ease: 'power2.out' });
      gsap.to(this.lookTarget, { x: 0, y: 2.0, z: -620, duration: 1.4, ease: 'power2.out' });
      if (onSettled) onSettled();
    });
  }

  onResize() {
    if (this.disposed) return;
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.camera.aspect = this.width / this.height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(this.width, this.height);
    if (this.composer) this.composer.setSize(this.width, this.height);
  }

  animate() {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(() => this.animate());
    const now = performance.now();
    const dt = Math.min((now - this.lastTime) / 1000, 0.08);
    this.lastTime = now;

    if (this.activeScene === 0) this.memories.update(dt);
    if (this.activeScene === 1 || this.activeScene === 2) this.sunset.update(dt);
    if (this.activeScene === 3) this.cosmos.update(dt);
    if (this.activeScene === 4) this.sunrise.update(dt);
    if (this.activeScene >= 5) this.garden.update(dt);

    // Update distant garden fireworks
    for (let i = this.fwParticles.length - 1; i >= 0; i--) {
      const p = this.fwParticles[i];
      p.life += dt;
      if (p.life >= p.maxLife) { this.fwParticles.splice(i, 1); continue; }
      p.vx *= 0.96; p.vy = (p.vy - 1.9 * dt) * 0.96; p.vz *= 0.96;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      const a = 1 - p.life / p.maxLife;
      this.fwPos[i * 3] = p.x; this.fwPos[i * 3 + 1] = p.y; this.fwPos[i * 3 + 2] = p.z;
      this.fwCol[i * 3] = p.col.r * a; this.fwCol[i * 3 + 1] = p.col.g * a; this.fwCol[i * 3 + 2] = p.col.b * a;
    }
    for (let i = this.fwParticles.length; i < this.fwMax; i++) {
      this.fwPos[i * 3] = 0; this.fwPos[i * 3 + 1] = -9999; this.fwPos[i * 3 + 2] = 0;
    }
    this.fwGeo.attributes.position.needsUpdate = true;
    this.fwGeo.attributes.color.needsUpdate = true;

    this.camera.lookAt(this.lookTarget);
    if (this.composer) this.composer.render();
    else this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.disposed = true;
    if (this.rafId) cancelAnimationFrame(this.rafId);
    if (this.fwTimer) clearInterval(this.fwTimer);
    window.removeEventListener('resize', this.onResizeBound);
    gsap.killTweensOf(this.camera.position);
    gsap.killTweensOf(this.lookTarget);
    if (this.renderer && this.renderer.domElement && this.renderer.domElement.parentNode) {
      this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
    }
    this.renderer.dispose();
  }
}

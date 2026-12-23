import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import gsap from 'gsap';

import { SnowWorld } from './snowWorld.js';
import { ChristmasVillage } from './village.js';
import { SnowmenGroup } from './snowmen.js';
import { ChristmasFamilies } from './christmasPeople.js';
import { ChristmasTree } from './christmasTree.js';
import { SantaSleigh } from './santaSleigh.js';
import { FireworksManager } from './fireworks.js';
import { sound } from './christmasAudio.js';

export class ChristmasScene {
  constructor(canvasContainer, callbacks = {}) {
    this.container = canvasContainer;
    this.cb = callbacks; // { onPhase, onComplete, onGift, onSnowman, onStarClick }
    this.width = window.innerWidth;
    this.height = window.innerHeight;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x010205);
    this.fog = new THREE.FogExp2(0x010205, 0.0135);
    this.scene.fog = this.fog;

    this.camera = new THREE.PerspectiveCamera(48, this.width / this.height, 0.1, 220);
    this.camera.position.set(0, 3.6, 26.5);

    this.lookTarget = new THREE.Vector3(0, 17.0, -40);
    this.camera.lookAt(this.lookTarget);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(this.width, this.height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.container.appendChild(this.renderer.domElement);

    this.initPostProcessing();
    this.initLighting();

    // Build all winter village modules
    this.world = new SnowWorld(this.scene);
    this.village = new ChristmasVillage(this.scene);
    this.snowmen = new SnowmenGroup(this.scene);
    this.families = new ChristmasFamilies(this.scene);
    this.tree = new ChristmasTree(this.scene);
    this.santa = new SantaSleigh(this.scene);
    this.fireworks = new FireworksManager(this.scene);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.05;
    this.controls.target.set(0, 4.2, 0);
    this.controls.maxPolarAngle = Math.PI / 2 - 0.04;
    this.controls.minDistance = 4.5;
    this.controls.maxDistance = 38.0;
    this.controls.enabled = false;

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.freeRoam = false;
    this.showRunning = false;
    this.masterTl = null;
    this.lastTreeChimeStep = -1;
    this.lightAnimProxy = { val: 0 };

    this.initEvents();
    this.startPitchBlackIntro();
  }

  initPostProcessing() {
    try {
      this.composer = new EffectComposer(this.renderer);
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      this.bloomPass = new UnrealBloomPass(
        new THREE.Vector2(this.width, this.height),
        0.58, // warm luminous glow without washing out crisp snow
        0.56,
        0.78
      );
      this.composer.addPass(this.bloomPass);
      this.composer.addPass(new OutputPass());
    } catch (e) {
      console.warn('Bloom fallback:', e);
      this.composer = null;
    }
  }

  initLighting() {
    // Begins in absolute pitch black night
    this.ambientLight = new THREE.AmbientLight(0x0c1428, 0.0);
    this.scene.add(this.ambientLight);

    this.hemiLight = new THREE.HemisphereLight(0x88b4e8, 0x223044, 0.0);
    this.scene.add(this.hemiLight);

    this.moonDirLight = new THREE.DirectionalLight(0xc2dcff, 0.0);
    this.moonDirLight.position.set(16, 26, -34);
    this.moonDirLight.castShadow = true;
    this.moonDirLight.shadow.mapSize.width = 1024;
    this.moonDirLight.shadow.mapSize.height = 1024;
    this.moonDirLight.shadow.camera.near = 5;
    this.moonDirLight.shadow.camera.far = 90;
    const d = 26;
    this.moonDirLight.shadow.camera.left = -d;
    this.moonDirLight.shadow.camera.right = d;
    this.moonDirLight.shadow.camera.top = d;
    this.moonDirLight.shadow.camera.bottom = -d;
    this.scene.add(this.moonDirLight);
  }

  startPitchBlackIntro() {
    // Pure dark opening with only a faint distant glimmering star emerging
    this.world.starStrength = 0.0;
    this.world.worldLightFactor = 0.0;
    gsap.to(this.world, { starStrength: 0.42, duration: 2.8, delay: 0.6, ease: 'power1.inOut' });
  }

  initEvents() {
    this._onResizeRef = () => this.onResize();
    window.addEventListener('resize', this._onResizeRef);

    let downPos = { x: 0, y: 0 };
    this.renderer.domElement.addEventListener('pointerdown', (e) => {
      downPos = { x: e.clientX, y: e.clientY };
    });

    this.renderer.domElement.addEventListener('pointerup', (e) => {
      // Ignore drags
      if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 8) return;

      this.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      this.pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
      this.raycaster.setFromCamera(this.pointer, this.camera);

      // 1. Tap the first star before show begins
      if (!this.showRunning && !this.freeRoam) {
        const starHit = this.raycaster.intersectObject(this.world.starHitMesh, false);
        if (starHit.length > 0 && this.cb.onStarClick) {
          this.cb.onStarClick();
          return;
        }
      }

      // 2. Tap wrapped gifts under tree
      const giftHits = this.raycaster.intersectObjects(this.tree.giftHitMeshes, false);
      if (giftHits.length > 0) {
        const { index, blessing } = giftHits[0].object.userData;
        this.tree.bounceGift(index);
        sound.playGiftPop();
        if (this.cb.onGift) this.cb.onGift(blessing);
        return;
      }

      // 3. Tap snowmen
      const smHits = this.raycaster.intersectObjects(this.snowmen.hitMeshes, false);
      if (smHits.length > 0) {
        const { index } = smHits[0].object.userData;
        this.snowmen.hop(index);
        sound.playSnowmanHop();
        if (this.cb.onSnowman) this.cb.onSnowman();
        return;
      }

      // 4. Tap the night sky for New Year fireworks in free roam (or finale)
      if (this.freeRoam) {
        const v = new THREE.Vector3(this.pointer.x, this.pointer.y, 0.5).unproject(this.camera);
        const dir = v.sub(this.camera.position).normalize();
        const target = this.camera.position.clone().add(dir.multiplyScalar(32));
        this.fireworks.launch(target.x, Math.max(11, target.y), Math.min(-4, target.z));
      }
    });
  }

  onResize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.camera.aspect = this.width / this.height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(this.width, this.height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    if (this.composer) this.composer.setSize(this.width, this.height);
  }

  // SLOW, CINEMATIC, UNHURRIED FULL EXPERIENCE (~36 seconds)
  startCinematicShow() {
    if (this.masterTl) this.masterTl.kill();
    this.showRunning = true;
    this.freeRoam = false;
    this.controls.enabled = false;

    const tl = gsap.timeline();
    this.masterTl = tl;

    // Reset state cleanly
    this.village.houses.forEach((h) => { h.litAmount = 0; h.bulbProgress = 0; });
    this.village.lampposts.forEach((lp) => { lp.litAmount = 0; });
    this.snowmen.setLightLevel(0);
    this.tree.lightProgress = 0;
    this.tree.starIgnite = 0;
    this.world.worldLightFactor = 0;
    this.ambientLight.intensity = 0;
    this.hemiLight.intensity = 0;
    this.moonDirLight.intensity = 0;
    this.fog.color.setHex(0x010205);
    this.scene.background.setHex(0x010205);
    this.camera.position.set(0, 3.6, 26.5);
    this.lookTarget.set(0, 17.0, -40);
    this.lastTreeChimeStep = -1;

    // ACT 1: The Lone Distant Star Awakens (0.0s -> 4.8s)
    tl.call(() => {
      this.cb.onPhase?.(0, 'A single star awakens in the silent dark…');
      sound.playStarGlimmer();
    }, [], 0.1);

    tl.to(this.world, { starStrength: 1.55, duration: 4.2, ease: 'power2.inOut' }, 0.2);
    tl.to(this.camera.position, { y: 4.2, z: 24.8, duration: 4.5, ease: 'sine.inOut' }, 0.2);

    // ACT 2: Sudden Cascade of Starlight & Homes Light Up One by One (4.8s -> 15.8s)
    tl.call(() => {
      this.cb.onPhase?.(1, 'Its light awakens every home, one by one…');
      sound.playStarGlimmer();
    }, [], 4.8);

    // Star beam descends + golden ring expands across snow
    tl.to(this.world, { starStrength: 2.3, duration: 0.6, ease: 'power2.out' }, 4.8);
    tl.to(this.world, { starStrength: 0.95, duration: 2.2, ease: 'power2.out' }, 5.5);
    tl.to(this.world.beamMat, { opacity: 0.55, duration: 0.45, ease: 'power2.out' }, 4.8);
    tl.to(this.world.beamMat, { opacity: 0.0, duration: 2.6, ease: 'power2.out' }, 5.3);
    tl.fromTo(this.world.waveRing.scale, { x: 0.4, y: 0.4 }, { x: 24, y: 24, duration: 4.2, ease: 'power2.out' }, 5.0);
    tl.fromTo(this.world.waveMat, { opacity: 0.85 }, { opacity: 0.0, duration: 4.0, ease: 'power2.out' }, 5.1);

    // Camera slowly lowers from star toward the dark village horizon
    tl.to(this.lookTarget, { x: 0, y: 3.6, z: 0, duration: 4.4, ease: 'power2.inOut' }, 5.1);

    // Darkness gradually lifts into luminous starry winter blue
    tl.to(this.world, { worldLightFactor: 0.95, duration: 8.5, ease: 'power1.inOut' }, 5.0);
    tl.to(this.ambientLight, { intensity: 0.48, duration: 8.5, ease: 'power1.inOut' }, 5.2);
    tl.to(this.hemiLight, { intensity: 0.52, duration: 8.5, ease: 'power1.inOut' }, 5.2);
    tl.to(this.moonDirLight, { intensity: 0.92, duration: 8.0, ease: 'power1.inOut' }, 5.4);
    tl.to(this.fog.color, { r: 0.045, g: 0.07, b: 0.14, duration: 8.5, ease: 'power1.inOut' }, 5.2);
    tl.to(this.scene.background, { r: 0.02, g: 0.04, b: 0.1, duration: 8.0, ease: 'power1.inOut' }, 5.2);

    // Each house switches on slowly ONE BY ONE (windows -> fairy bulbs -> hanging stars!)
    this.village.houses.forEach((h, i) => {
      const start = 5.8 + i * 1.25;
      tl.call(() => sound.playLightPop(i), [], start);
      tl.to(h, { litAmount: 1.0, duration: 1.4, ease: 'power2.out' }, start);
      tl.to(h, { bulbProgress: 1.0, duration: 1.6, ease: 'power2.out' }, start + 0.35);
    });

    // Street lampposts wake sequentially down the snow path
    this.village.lampposts.forEach((lp, i) => {
      const start = 6.2 + i * 0.72;
      tl.to(lp, { litAmount: 1.0, duration: 1.1, ease: 'power2.out' }, start);
    });

    // Snowmen lanterns glow warmly
    tl.to(this.lightAnimProxy, {
      val: 1,
      duration: 2.5,
      onUpdate: () => this.snowmen.setLightLevel(this.lightAnimProxy.val)
    }, 8.5);

    // ACT 3: Slow Peaceful Walk Through the Snow Past Cottages & Snowmen (10.5s -> 19.6s)
    tl.call(() => {
      this.cb.onPhase?.(2, 'Follow the snow-lit path past cozy homes & snowmen…');
    }, [], 12.2);

    tl.to(this.camera.position, { x: -1.1, y: 2.6, z: 18.2, duration: 4.0, ease: 'sine.inOut' }, 10.6);
    tl.to(this.lookTarget, { x: 0.6, y: 2.5, z: 6.5, duration: 4.0, ease: 'sine.inOut' }, 10.6);

    tl.to(this.camera.position, { x: 0.9, y: 2.9, z: 12.2, duration: 4.6, ease: 'sine.inOut' }, 14.6);
    tl.to(this.lookTarget, { x: 0, y: 4.1, z: 0, duration: 4.6, ease: 'sine.inOut' }, 14.6);

    // ACT 4: The Grand Christmas Tree Lights Up Slowly Bottom-to-Top (19.6s -> 26.8s)
    tl.call(() => {
      this.cb.onPhase?.(3, 'In the heart of the village, the great tree shines…');
    }, [], 19.4);

    tl.to(this.camera.position, { x: 0.4, y: 3.8, z: 11.6, duration: 5.5, ease: 'power1.inOut' }, 19.4);
    tl.to(this.lookTarget, { x: 0, y: 4.8, z: 0, duration: 5.5, ease: 'power1.inOut' }, 19.4);

    tl.to(this.tree, {
      lightProgress: 1.0,
      duration: 5.4,
      ease: 'power1.inOut',
      onUpdate: () => {
        const step = Math.floor(this.tree.lightProgress * 9);
        if (step !== this.lastTreeChimeStep && step >= 0 && step < 9) {
          this.lastTreeChimeStep = step;
          sound.playTreeChime(this.tree.lightProgress);
        }
      }
    }, 19.8);

    // Bethlehem Star Topper blazes brightly!
    tl.call(() => sound.playStarTopper(), [], 25.1);
    tl.to(this.tree, { starIgnite: 1.0, duration: 1.6, ease: 'back.out(1.6)' }, 25.1);
    tl.to(this.camera.position, { x: 0, y: 5.2, z: 16.5, duration: 2.2, ease: 'power2.inOut' }, 25.5);

    // ACT 5: Santa & Reindeer Sleigh Soar Across the Moonlit Sky (27.4s -> 38.0s)
    tl.call(() => {
      this.cb.onPhase?.(4, 'Listen… sleigh bells ring across the starry sky…');
      sound.playSleighSweep(9.5);
      this.santa.startFlight();
    }, [], 27.4);

    // Tilt camera gracefully up to frame Santa crossing the moon, aurora & lit tree!
    tl.to(this.camera.position, { x: 0, y: 4.6, z: 19.8, duration: 3.2, ease: 'power2.inOut' }, 27.2);
    tl.to(this.lookTarget, { x: 0, y: 11.4, z: -8, duration: 3.2, ease: 'power2.inOut' }, 27.2);

    // Gentle camera pan subtly tracking Santa across the sky
    tl.to(this.lookTarget, { x: -4.2, y: 12.2, z: -10, duration: 3.0, ease: 'sine.inOut' }, 28.0);
    tl.to(this.lookTarget, { x: 4.8, y: 12.6, z: -10, duration: 5.2, ease: 'sine.inOut' }, 31.0);
    tl.to(this.lookTarget, { x: 0, y: 7.4, z: 0, duration: 3.2, ease: 'power2.inOut' }, 36.4);

    // Soft celebratory New Year fireworks bloom as Santa crosses!
    [35.2, 36.1, 36.9, 37.7].forEach((at, i) => {
      tl.call(() => {
        const fx = (i % 2 === 0 ? -1 : 1) * (6 + i * 2.2);
        this.fireworks.launch(fx, 15 + (i % 3) * 2.4, -18 - (i % 2) * 5);
      }, [], at);
    });

    // ACT 6: Reveal Grand Wish Card & Quote
    tl.call(() => {
      this.showRunning = false;
      this.cb.onComplete?.();
    }, [], 38.6);
  }

  jumpToFinale() {
    if (this.masterTl) this.masterTl.kill();
    this.showRunning = false;
    this.world.starStrength = 0.95;
    this.world.worldLightFactor = 0.95;
    this.world.beamMat.opacity = 0;
    this.world.waveMat.opacity = 0;
    this.ambientLight.intensity = 0.48;
    this.hemiLight.intensity = 0.52;
    this.moonDirLight.intensity = 0.92;
    this.fog.color.setRGB(0.045, 0.07, 0.14);
    this.scene.background.setRGB(0.02, 0.04, 0.1);
    this.village.houses.forEach((h) => { h.litAmount = 1; h.bulbProgress = 1; });
    this.village.lampposts.forEach((lp) => { lp.litAmount = 1; });
    this.snowmen.setLightLevel(1);
    this.tree.lightProgress = 1;
    this.tree.starIgnite = 1;

    gsap.to(this.camera.position, { x: 0, y: 4.8, z: 18.8, duration: 1.2, ease: 'power2.out' });
    gsap.to(this.lookTarget, { x: 0, y: 6.4, z: 0, duration: 1.2, ease: 'power2.out' });
    this.fireworks.launch(-8, 16, -20);
    this.fireworks.launch(8, 18, -22);
    this.cb.onComplete?.();
  }

  callSantaAgain() {
    if (this.santa.active) return;
    sound.playSleighSweep(9.5);
    this.santa.startFlight();
  }

  launchSalvo() {
    [-12, -4, 4, 12].forEach((x, i) => {
      setTimeout(() => {
        this.fireworks.launch(x + (Math.random() - 0.5) * 3, 14 + Math.random() * 6, -18 - Math.random() * 8);
      }, i * 360);
    });
  }

  toggleHeavySnow() {
    const heavy = this.world.snowIntensity > 1.3;
    this.world.snowIntensity = heavy ? 0.9 : 2.1;
    return !heavy;
  }

  enableFreeRoam() {
    this.freeRoam = true;
    this.controls.target.copy(this.lookTarget);
    this.controls.enabled = true;
  }

  disableFreeRoam() {
    this.freeRoam = false;
    this.controls.enabled = false;
    gsap.to(this.camera.position, { x: 0, y: 4.8, z: 18.8, duration: 1.4, ease: 'power2.out' });
    gsap.to(this.lookTarget, { x: 0, y: 6.4, z: 0, duration: 1.4, ease: 'power2.out' });
  }

  update(delta) {
    this.world.update(delta);
    this.village.update(delta);
    this.snowmen.update(delta);
    this.families.update(delta);
    this.tree.update(delta);
    this.santa.update(delta);
    this.fireworks.update(delta);

    if (this.controls.enabled) {
      this.controls.update();
    } else {
      this.camera.lookAt(this.lookTarget);
    }

    if (this.composer) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  dispose() {
    if (this.masterTl) this.masterTl.kill();
    window.removeEventListener('resize', this._onResizeRef);
    if (this.renderer && this.renderer.domElement && this.renderer.domElement.parentNode) {
      this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
    }
    this.controls.dispose();
    this.renderer.dispose();
  }
}

import { ChristmasScene } from './scene.js';
import { sound } from './christmasAudio.js';
import { NewYearExperience } from './newYearUI.js';
import { nySound } from './newYearAudio.js';
import { getSenderName, triggerHaptic } from './utils.js';
import { ShareManager } from './share.js';
import confetti from 'canvas-confetti';

const CHRISTMAS_QUOTES = [
  'The magic of Christmas isn’t just in the lights across the snow — it’s the quiet proof that even after the longest, darkest night, a single spark of hope can light up the whole world. You carry that light within you. Step into the new year fearless, worthy, and ready to shine.',
  'Christmas whispers a timeless truth: no winter lasts forever, and no dream placed in your heart is too distant to reach. Believe in the quiet strength that brought you here — your brightest chapters are waiting just beyond the starlight.',
  'The real wonder of Christmas is how warmth multiplies when shared. Never doubt the difference your kindness, courage, and presence make in this world. Walk boldly into 2027 knowing you are capable of extraordinary things.',
  'Like a star rising in pitch darkness, the magic of Christmas reminds us that greatness begins with a single gentle light. Trust your journey, embrace every fresh beginning, and let your confidence glow brighter than the tree.'
];

class App {
  constructor() {
    this.mode = 'HUB'; // HUB | CHRISTMAS | NEWYEAR
    this.xmasStage = 'INTRO'; // INTRO | PLAYING | WISH | EXPLORE
    this.senderName = getSenderName() || 'Someone';
    this.quoteIdx = 0;
    this.lastTime = performance.now();
    this.autoFireworkTimer = null;
    this.xmasScene = null;
    this.xmasRafId = null;

    this.dom = {
      // Shared top bar
      homeBtn: document.getElementById('home-btn'),
      musicSwitchBtn: document.getElementById('music-switch-btn'),
      musicLabel: document.getElementById('music-label'),
      soundToggle: document.getElementById('sound-toggle'),
      soundIconMuted: document.getElementById('sound-icon-muted'),
      soundIconPlaying: document.getElementById('sound-icon-playing'),
      toast: document.getElementById('toast'),

      // Loading + Opening + 2-Box Hub
      loadingScreen: document.getElementById('loading-screen'),
      progressBar: document.getElementById('progress-bar'),
      hubScreen: document.getElementById('hub-screen'),
      hubCanvas: document.getElementById('hub-stars'),
      openStep: document.getElementById('open-step'),
      openBtn: document.getElementById('open-btn'),
      openSenderPill: document.getElementById('open-sender-pill'),
      chooseStep: document.getElementById('choose-step'),
      boxChristmas: document.getElementById('box-christmas'),
      boxNewYear: document.getElementById('box-newyear'),

      // Christmas Experience
      xmasWrap: document.getElementById('xmas-wrap'),
      canvasContainer: document.getElementById('canvas-container'),
      startScreen: document.getElementById('start-screen'),
      startSenderTitle: document.getElementById('start-sender-title'),
      startBtn: document.getElementById('start-btn'),
      storyHud: document.getElementById('story-hud'),
      storyCaption: document.getElementById('story-caption'),
      chapterDots: document.querySelectorAll('.chapter-dot'),
      skipBtn: document.getElementById('skip-btn'),
      wishScreen: document.getElementById('wish-screen'),
      wishQuote: document.getElementById('wish-quote'),
      nextQuoteBtn: document.getElementById('next-quote-btn'),
      wishSenderBadge: document.getElementById('wish-sender-badge'),
      xmasToNewYearBtn: document.getElementById('xmas-to-newyear-btn'),
      shareBtn: document.getElementById('share-btn'),
      exploreBtn: document.getElementById('explore-btn'),
      replayBtn: document.getElementById('replay-btn'),
      callSantaBtn: document.getElementById('call-santa-btn'),
      launchFireworksBtn: document.getElementById('launch-fireworks-btn'),
      toggleSnowBtn: document.getElementById('toggle-snow-btn'),
      exploreHud: document.getElementById('explore-hud'),
      exploreSantaBtn: document.getElementById('explore-santa-btn'),
      exploreFireworksBtn: document.getElementById('explore-fireworks-btn'),
      exploreSnowBtn: document.getElementById('explore-snow-btn'),
      backToWishBtn: document.getElementById('back-to-wish-btn'),

      // New Year Experience ("Beyond the Last Sunset")
      nyOverlay: document.getElementById('ny-overlay'),
      nyCanvas: document.getElementById('ny-canvas'),
      nyFlash: document.getElementById('ny-flash'),
      nyDots: document.querySelectorAll('.ny-dot'),
      nyChapterLabel: document.getElementById('ny-chapter-label'),
      nyStoryPanel: document.getElementById('ny-story-panel'),
      nyHeroYear: document.getElementById('ny-hero-year'),
      nyLines: document.getElementById('ny-lines'),
      nyNextBtn: document.getElementById('ny-next-btn'),
      nyWishPanel: document.getElementById('ny-wish-panel'),
      nyWishInput: document.getElementById('ny-wish-input'),
      nyWishChips: document.getElementById('ny-wish-chips'),
      nyPlantBtn: document.getElementById('ny-plant-btn'),
      nyWishStatus: document.getElementById('ny-wish-status'),
      nyToFinaleBtn: document.getElementById('ny-to-finale-btn'),
      nyFinalePanel: document.getElementById('ny-finale-panel'),
      nyFinaleSender: document.getElementById('ny-finale-sender'),
      nyShareBtn: document.getElementById('ny-share-btn'),
      nyToChristmasBtn: document.getElementById('ny-to-christmas-btn'),
      nyReplayBtn: document.getElementById('ny-replay-btn')
    };

    this.init();
  }

  async init() {
    this.shareManager = new ShareManager();
    this.startHubStarfield();

    // Personalize greetings
    if (this.senderName && this.senderName !== 'Someone') {
      this.dom.openSenderPill.textContent = `${this.senderName} sent you a festive gift`;
      this.dom.startSenderTitle.textContent = `${this.senderName} sent you a Christmas gift`;
      this.dom.wishSenderBadge.textContent = `Sent with warmth & belief in you by ${this.senderName}`;
      document.title = `${this.senderName} sent you a Christmas & 2027 gift`;
    } else {
      this.dom.openSenderPill.textContent = 'A special holiday gift awaits you';
      this.dom.startSenderTitle.textContent = 'Someone sent you a Christmas gift';
      this.dom.wishSenderBadge.textContent = 'Wishing you a magical season ahead';
      document.title = 'Season’s Magic · Christmas & 2027';
    }
    this.dom.wishQuote.textContent = CHRISTMAS_QUOTES[0];

    this.nyExp = new NewYearExperience(this.dom, {
      senderName: this.senderName,
      onOpenShare: () => this.shareManager.show(),
      onSwitchChristmas: () => this.launchChristmas(),
      onToast: (msg) => this.showToast(msg)
    });

    await Promise.all([sound.init(), nySound.init()]);
    this.bindEvents();
    await this.finishLoading();
  }

  // Soft twinkling starfield canvas behind the Open & Two-Box Gateway
  startHubStarfield() {
    const canvas = this.dom.hubCanvas;
    const ctx = canvas.getContext('2d');
    const stars = [];
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    for (let i = 0; i < 160; i++) {
      stars.push({
        x: Math.random(),
        y: Math.random(),
        r: 0.6 + Math.random() * 1.9,
        sp: 0.00025 + Math.random() * 0.0005,
        ph: Math.random() * Math.PI * 2,
        warm: Math.random() > 0.62
      });
    }

    const draw = (t) => {
      if (this.mode === 'HUB') {
        const w = canvas.width;
        const h = canvas.height;
        const grad = ctx.createRadialGradient(w * 0.5, h * 0.35, 0, w * 0.5, h * 0.5, Math.max(w, h) * 0.85);
        grad.addColorStop(0, '#141936');
        grad.addColorStop(0.55, '#070a18');
        grad.addColorStop(1, '#010205');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);

        stars.forEach((s) => {
          s.y -= s.sp;
          if (s.y < -0.02) { s.y = 1.02; s.x = Math.random(); }
          const a = 0.35 + 0.65 * Math.sin(t * 0.002 + s.ph);
          ctx.fillStyle = s.warm ? `rgba(255,228,165,${a})` : `rgba(220,235,255,${a})`;
          ctx.beginPath();
          ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
          ctx.fill();
        });
      }
      requestAnimationFrame(draw);
    };
    requestAnimationFrame(draw);
  }

  finishLoading() {
    let p = 0;
    return new Promise((resolve) => {
      const iv = setInterval(() => {
        p = Math.min(100, p + 22);
        this.dom.progressBar.style.width = `${p}%`;
        if (p >= 100) {
          clearInterval(iv);
          setTimeout(() => {
            this.dom.loadingScreen.classList.add('fade-out');
            setTimeout(() => {
              this.dom.loadingScreen.style.display = 'none';
              this.dom.hubScreen.classList.remove('hidden');
              requestAnimationFrame(() => this.dom.hubScreen.classList.add('visible'));
              resolve();
            }, 520);
          }, 220);
        }
      }, 45);
    });
  }

  bindEvents() {
    // STEP 1: "Open" reveals the two magical boxes (Christmas & New Year 2027)
    this.dom.openBtn.addEventListener('click', async () => {
      await Promise.all([sound.unlock(), nySound.unlock()]);
      triggerHaptic(18);
      this.dom.openStep.classList.add('fade-out');
      setTimeout(() => {
        this.dom.openStep.classList.add('hidden');
        this.dom.chooseStep.classList.remove('hidden');
        requestAnimationFrame(() => this.dom.chooseStep.classList.add('visible'));
      }, 420);
    });

    // STEP 2: Two Gift Boxes
    this.dom.boxChristmas.addEventListener('click', () => {
      triggerHaptic(22);
      this.launchChristmas();
    });
    this.dom.boxNewYear.addEventListener('click', () => {
      triggerHaptic(22);
      this.launchNewYear();
    });

    // Shared Home & Audio controls
    this.dom.homeBtn.addEventListener('click', () => this.returnToHub());

    this.dom.soundToggle.addEventListener('click', async () => {
      await Promise.all([sound.unlock(), nySound.unlock()]);
      const muted = this.mode === 'NEWYEAR' ? nySound.toggleMute() : sound.toggleMute();
      sound.setMuted(muted);
      nySound.setMuted(muted);
      this.updateSoundIcon(muted);
    });

    this.dom.musicSwitchBtn.addEventListener('click', () => {
      sound.unlock();
      const next = sound.cycleNextMusic();
      this.dom.musicLabel.textContent = next.label;
      this.showToast(`Now playing: ${next.label}`);
      triggerHaptic(12);
    });

    // Christmas controls
    this.dom.startBtn.addEventListener('click', () => this.beginChristmasShow());
    this.dom.skipBtn.addEventListener('click', () => {
      sound.unlock();
      this.xmasScene?.jumpToFinale();
    });

    this.dom.nextQuoteBtn.addEventListener('click', () => {
      this.quoteIdx = (this.quoteIdx + 1) % CHRISTMAS_QUOTES.length;
      this.dom.wishQuote.style.opacity = '0';
      setTimeout(() => {
        this.dom.wishQuote.textContent = CHRISTMAS_QUOTES[this.quoteIdx];
        this.dom.wishQuote.style.opacity = '1';
      }, 220);
    });

    this.dom.xmasToNewYearBtn.addEventListener('click', () => this.launchNewYear());
    this.dom.shareBtn.addEventListener('click', () => this.shareManager.show());

    const callSanta = () => {
      this.xmasScene?.callSantaAgain();
      this.showToast('Sleigh bells in the distance — look up!');
      triggerHaptic(16);
    };
    const launchSky = () => {
      this.xmasScene?.launchSalvo();
      triggerHaptic(16);
    };
    const toggleSnow = () => {
      if (!this.xmasScene) return;
      const heavy = this.xmasScene.toggleHeavySnow();
      this.showToast(heavy ? 'Snowfall: Cozy Blizzard' : 'Snowfall: Gentle Flurries');
    };

    this.dom.callSantaBtn.addEventListener('click', callSanta);
    this.dom.exploreSantaBtn.addEventListener('click', callSanta);
    this.dom.launchFireworksBtn.addEventListener('click', launchSky);
    this.dom.exploreFireworksBtn.addEventListener('click', launchSky);
    this.dom.toggleSnowBtn.addEventListener('click', toggleSnow);
    this.dom.exploreSnowBtn.addEventListener('click', toggleSnow);

    this.dom.exploreBtn.addEventListener('click', () => this.enterChristmasExplore());
    this.dom.backToWishBtn.addEventListener('click', () => this.exitChristmasExplore());
    this.dom.replayBtn.addEventListener('click', () => this.replayChristmas());
  }

  returnToHub() {
    this.stopChristmas();
    this.nyExp.stop();
    this.mode = 'HUB';

    this.dom.homeBtn.classList.add('hidden');
    this.dom.musicSwitchBtn.classList.add('hidden');
    this.dom.hubScreen.classList.remove('hidden');
    this.dom.openStep.classList.add('hidden');
    this.dom.chooseStep.classList.remove('hidden');
    requestAnimationFrame(() => {
      this.dom.hubScreen.classList.add('visible');
      this.dom.chooseStep.classList.add('visible');
    });
  }

  launchChristmas() {
    this.nyExp.stop();
    this.stopChristmas();
    this.mode = 'CHRISTMAS';
    this.xmasStage = 'INTRO';

    this.dom.hubScreen.classList.remove('visible');
    setTimeout(() => this.dom.hubScreen.classList.add('hidden'), 420);

    this.dom.xmasWrap.classList.remove('hidden');
    this.dom.homeBtn.classList.remove('hidden');
    this.dom.musicSwitchBtn.classList.remove('hidden');
    this.dom.startScreen.classList.remove('hidden');
    this.dom.storyHud.classList.add('hidden');
    this.dom.wishScreen.classList.add('hidden');
    this.dom.wishScreen.classList.remove('visible');
    this.dom.exploreHud.classList.add('hidden');
    this.dom.exploreHud.classList.remove('visible');
    requestAnimationFrame(() => this.dom.startScreen.classList.add('visible'));

    this.xmasScene = new ChristmasScene(this.dom.canvasContainer, {
      onStarClick: () => this.beginChristmasShow(),
      onPhase: (idx, text) => this.updateXmasChapter(idx, text),
      onComplete: () => this.showXmasWishScreen(),
      onGift: (blessing) => {
        confetti({ particleCount: 40, spread: 58, origin: { y: 0.65 }, colors: ['#ffd166', '#ff4d6d', '#52b788', '#ffffff'] });
        this.showToast(blessing);
        triggerHaptic(18);
      },
      onSnowman: () => {
        this.showToast('Warm winter smiles from the snow!');
        triggerHaptic(14);
      }
    });

    this.lastTime = performance.now();
    const loop = () => {
      if (this.mode !== 'CHRISTMAS' || !this.xmasScene) return;
      this.xmasRafId = requestAnimationFrame(loop);
      const now = performance.now();
      const dt = Math.min((now - this.lastTime) / 1000, 0.08);
      this.lastTime = now;
      this.xmasScene.update(dt);
    };
    this.xmasRafId = requestAnimationFrame(loop);
  }

  stopChristmas() {
    if (this.xmasRafId) {
      cancelAnimationFrame(this.xmasRafId);
      this.xmasRafId = null;
    }
    if (this.autoFireworkTimer) {
      clearInterval(this.autoFireworkTimer);
      this.autoFireworkTimer = null;
    }
    sound.stopMusic();
    if (this.xmasScene) {
      this.xmasScene.dispose();
      this.xmasScene = null;
    }
    this.dom.xmasWrap.classList.add('hidden');
  }

  launchNewYear() {
    this.stopChristmas();
    this.mode = 'NEWYEAR';

    this.dom.hubScreen.classList.remove('visible');
    setTimeout(() => this.dom.hubScreen.classList.add('hidden'), 420);

    this.dom.homeBtn.classList.remove('hidden');
    this.dom.musicSwitchBtn.classList.add('hidden');
    this.nyExp.start();
  }

  async beginChristmasShow() {
    if (this.xmasStage === 'PLAYING') return;
    this.xmasStage = 'PLAYING';
    await sound.unlock();
    sound.startWinterWind();
    sound.startMusic();
    triggerHaptic(18);

    this.dom.startScreen.classList.remove('visible');
    setTimeout(() => {
      this.dom.startScreen.classList.add('hidden');
      this.dom.storyHud.classList.remove('hidden');
      requestAnimationFrame(() => this.dom.storyHud.classList.add('visible'));
    }, 450);

    this.xmasScene?.startCinematicShow();
  }

  updateXmasChapter(idx, text) {
    this.dom.storyCaption.style.opacity = '0';
    setTimeout(() => {
      this.dom.storyCaption.textContent = text;
      this.dom.storyCaption.style.opacity = '1';
    }, 240);

    this.dom.chapterDots.forEach((dot, i) => {
      dot.classList.toggle('active', i === idx);
      dot.classList.toggle('done', i < idx);
    });
  }

  showXmasWishScreen() {
    if (this.xmasStage === 'WISH') return;
    this.xmasStage = 'WISH';

    this.dom.storyHud.classList.remove('visible');
    setTimeout(() => this.dom.storyHud.classList.add('hidden'), 450);

    this.dom.wishScreen.classList.remove('hidden');
    requestAnimationFrame(() => this.dom.wishScreen.classList.add('visible'));

    confetti({
      particleCount: 90,
      spread: 80,
      origin: { y: 0.58 },
      colors: ['#ffd166', '#fff5d6', '#ff4d6d', '#52b788', '#a8dadc']
    });

    if (this.autoFireworkTimer) clearInterval(this.autoFireworkTimer);
    this.autoFireworkTimer = setInterval(() => {
      if (this.mode === 'CHRISTMAS' && this.xmasStage === 'WISH' && this.xmasScene) {
        const x = (Math.random() - 0.5) * 26;
        this.xmasScene.fireworks.launch(x, 14 + Math.random() * 6, -20 - Math.random() * 6);
      }
    }, 4200);
  }

  enterChristmasExplore() {
    this.xmasStage = 'EXPLORE';
    this.dom.wishScreen.classList.remove('visible');
    setTimeout(() => {
      this.dom.wishScreen.classList.add('hidden');
      this.dom.exploreHud.classList.remove('hidden');
      requestAnimationFrame(() => this.dom.exploreHud.classList.add('visible'));
    }, 350);
    this.xmasScene?.enableFreeRoam();
  }

  exitChristmasExplore() {
    this.xmasStage = 'WISH';
    this.dom.exploreHud.classList.remove('visible');
    setTimeout(() => {
      this.dom.exploreHud.classList.add('hidden');
      this.dom.wishScreen.classList.remove('hidden');
      requestAnimationFrame(() => this.dom.wishScreen.classList.add('visible'));
    }, 350);
    this.xmasScene?.disableFreeRoam();
  }

  replayChristmas() {
    if (this.autoFireworkTimer) clearInterval(this.autoFireworkTimer);
    this.dom.wishScreen.classList.remove('visible');
    setTimeout(() => {
      this.dom.wishScreen.classList.add('hidden');
      this.xmasStage = 'PLAYING';
      this.dom.storyHud.classList.remove('hidden');
      requestAnimationFrame(() => this.dom.storyHud.classList.add('visible'));
      this.xmasScene?.startCinematicShow();
    }, 380);
  }

  updateSoundIcon(muted) {
    this.dom.soundIconMuted.classList.toggle('hidden', !muted);
    this.dom.soundIconPlaying.classList.toggle('hidden', muted);
    this.dom.soundToggle.setAttribute('aria-label', muted ? 'Turn sound on' : 'Turn sound off');
  }

  showToast(msg) {
    if (!this.dom.toast) return;
    this.dom.toast.textContent = msg;
    this.dom.toast.classList.add('show');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => this.dom.toast.classList.remove('show'), 2800);
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new App();
});

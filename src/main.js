import { ChristmasScene } from './scene.js';
import { sound } from './christmasAudio.js';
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
    this.stage = 'INTRO'; // INTRO, PLAYING, WISH, EXPLORE
    this.senderName = getSenderName() || 'Someone';
    this.quoteIdx = 0;
    this.lastTime = performance.now();
    this.autoFireworkTimer = null;

    this.dom = {
      canvasContainer: document.getElementById('canvas-container'),
      loadingScreen: document.getElementById('loading-screen'),
      progressBar: document.getElementById('progress-bar'),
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
      soundToggle: document.getElementById('sound-toggle'),
      soundIconMuted: document.getElementById('sound-icon-muted'),
      soundIconPlaying: document.getElementById('sound-icon-playing'),
      musicSwitchBtn: document.getElementById('music-switch-btn'),
      musicLabel: document.getElementById('music-label'),
      toast: document.getElementById('toast')
    };

    this.init();
  }

  async init() {
    this.shareManager = new ShareManager();

    // Update personalized sender greeting
    if (this.senderName && this.senderName !== 'Someone') {
      this.dom.startSenderTitle.textContent = `${this.senderName} sent you a Christmas gift`;
      this.dom.wishSenderBadge.textContent = `Sent with warmth & belief in you by ${this.senderName}`;
      document.title = `${this.senderName} sent you a Christmas gift`;
    } else {
      this.dom.startSenderTitle.textContent = 'Someone sent you a Christmas gift';
      this.dom.wishSenderBadge.textContent = 'Wishing you a magical season ahead';
      document.title = 'Merry Christmas & Happy New Year 2027';
    }

    this.dom.wishQuote.textContent = CHRISTMAS_QUOTES[0];

    this.scene = new ChristmasScene(this.dom.canvasContainer, {
      onStarClick: () => this.beginExperience(),
      onPhase: (idx, text) => this.updateChapter(idx, text),
      onComplete: () => this.showWishScreen(),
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

    await sound.init();
    this.bindEvents();
    this.animate();
    await this.finishLoading();
  }

  finishLoading() {
    let p = 0;
    return new Promise((resolve) => {
      const iv = setInterval(() => {
        p = Math.min(100, p + 18);
        this.dom.progressBar.style.width = `${p}%`;
        if (p >= 100) {
          clearInterval(iv);
          setTimeout(() => {
            this.dom.loadingScreen.classList.add('fade-out');
            setTimeout(() => {
              this.dom.loadingScreen.style.display = 'none';
              this.dom.startScreen.classList.remove('hidden');
              requestAnimationFrame(() => this.dom.startScreen.classList.add('visible'));
              resolve();
            }, 650);
          }, 260);
        }
      }, 55);
    });
  }

  bindEvents() {
    this.dom.startBtn.addEventListener('click', () => this.beginExperience());

    this.dom.skipBtn.addEventListener('click', () => {
      sound.unlock();
      this.scene.jumpToFinale();
    });

    this.dom.soundToggle.addEventListener('click', () => {
      sound.unlock();
      const muted = sound.toggleMute();
      this.updateSoundIcon(muted);
    });

    this.dom.musicSwitchBtn.addEventListener('click', () => {
      sound.unlock();
      const next = sound.cycleNextMusic();
      this.dom.musicLabel.textContent = next.label;
      this.showToast(`Now playing: ${next.label}`);
      triggerHaptic(12);
    });

    this.dom.nextQuoteBtn.addEventListener('click', () => {
      this.quoteIdx = (this.quoteIdx + 1) % CHRISTMAS_QUOTES.length;
      this.dom.wishQuote.style.opacity = '0';
      setTimeout(() => {
        this.dom.wishQuote.textContent = CHRISTMAS_QUOTES[this.quoteIdx];
        this.dom.wishQuote.style.opacity = '1';
      }, 220);
    });

    this.dom.shareBtn.addEventListener('click', () => this.shareManager.show());

    const callSanta = () => {
      this.scene.callSantaAgain();
      this.showToast('Sleigh bells in the distance — look up!');
      triggerHaptic(16);
    };
    const launchSky = () => {
      this.scene.launchSalvo();
      triggerHaptic(16);
    };
    const toggleSnow = () => {
      const heavy = this.scene.toggleHeavySnow();
      this.showToast(heavy ? 'Snowfall: Cozy Blizzard' : 'Snowfall: Gentle Flurries');
    };

    this.dom.callSantaBtn.addEventListener('click', callSanta);
    this.dom.exploreSantaBtn.addEventListener('click', callSanta);
    this.dom.launchFireworksBtn.addEventListener('click', launchSky);
    this.dom.exploreFireworksBtn.addEventListener('click', launchSky);
    this.dom.toggleSnowBtn.addEventListener('click', toggleSnow);
    this.dom.exploreSnowBtn.addEventListener('click', toggleSnow);

    this.dom.exploreBtn.addEventListener('click', () => this.enterExplore());
    this.dom.backToWishBtn.addEventListener('click', () => this.exitExplore());
    this.dom.replayBtn.addEventListener('click', () => this.replay());
  }

  async beginExperience() {
    if (this.stage === 'PLAYING') return;
    this.stage = 'PLAYING';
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

    this.scene.startCinematicShow();
  }

  updateChapter(idx, text) {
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

  showWishScreen() {
    if (this.stage === 'WISH') return;
    this.stage = 'WISH';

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
      if (this.stage === 'WISH') {
        const x = (Math.random() - 0.5) * 26;
        this.scene.fireworks.launch(x, 14 + Math.random() * 6, -20 - Math.random() * 6);
      }
    }, 4200);
  }

  enterExplore() {
    this.stage = 'EXPLORE';
    this.dom.wishScreen.classList.remove('visible');
    setTimeout(() => {
      this.dom.wishScreen.classList.add('hidden');
      this.dom.exploreHud.classList.remove('hidden');
      requestAnimationFrame(() => this.dom.exploreHud.classList.add('visible'));
    }, 350);
    this.scene.enableFreeRoam();
  }

  exitExplore() {
    this.stage = 'WISH';
    this.dom.exploreHud.classList.remove('visible');
    setTimeout(() => {
      this.dom.exploreHud.classList.add('hidden');
      this.dom.wishScreen.classList.remove('hidden');
      requestAnimationFrame(() => this.dom.wishScreen.classList.add('visible'));
    }, 350);
    this.scene.disableFreeRoam();
  }

  replay() {
    if (this.autoFireworkTimer) clearInterval(this.autoFireworkTimer);
    this.dom.wishScreen.classList.remove('visible');
    setTimeout(() => {
      this.dom.wishScreen.classList.add('hidden');
      this.stage = 'PLAYING';
      this.dom.storyHud.classList.remove('hidden');
      requestAnimationFrame(() => this.dom.storyHud.classList.add('visible'));
      this.scene.startCinematicShow();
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

  animate() {
    requestAnimationFrame(() => this.animate());
    const now = performance.now();
    const delta = Math.min((now - this.lastTime) / 1000, 0.08);
    this.lastTime = now;
    if (this.scene) this.scene.update(delta);
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new App();
});

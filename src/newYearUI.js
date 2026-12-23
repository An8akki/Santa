// Full narrative script & controller for "BEYOND THE LAST SUNSET — A Journey to 2027"
import { NewYearScene } from './newYearScene.js';
import { nySound } from './newYearAudio.js';
import { triggerHaptic } from './utils.js';
import confetti from 'canvas-confetti';

export const NY_SCENES = [
  {
    id: 'memories',
    label: 'Memories of 2026',
    lines: [
      'Before we step into tomorrow...',
      "Let's take a moment to remember yesterday.",
      'The little moments that made us smile.',
      'The people who made our days brighter.',
      'The challenges that taught us strength.',
      'The dreams we chased, the mistakes we made, and the lessons we carry.',
      'Not every day was perfect.',
      'But every day was a part of our story.',
      'And every memory deserves a place in our hearts.'
    ],
    cta: 'Step Into the Sunset ›'
  },
  {
    id: 'sunset',
    label: 'The Last Sunset',
    lines: [
      'As the sun sets on another year...',
      'Let us be grateful for how far we have come.',
      "We don't have to carry every disappointment into tomorrow.",
      "We don't have to have every answer.",
      'Some things are meant to be cherished.',
      'Some things are meant to be forgiven.',
      'And some things are meant to be left behind.',
      'Tonight, let us simply pause...',
      'Breathe...',
      'And welcome what comes next.'
    ],
    cta: 'Watch the Portal Awaken ›'
  },
  {
    id: 'portal',
    label: 'The Magical Portal',
    lines: [
      'Every ending holds the promise of a beginning.',
      'And somewhere beyond the moments we know...',
      'A new journey is waiting.',
      'A new chapter.',
      'A new collection of memories.',
      'A thousand possibilities yet to unfold.'
    ],
    cta: 'ENTER 2027',
    isPortalButton: true
  },
  {
    id: 'cosmos',
    label: 'Through the Portal',
    lines: [
      'And now...',
      'We move forward.',
      'Not knowing exactly what awaits us.',
      'But carrying something more powerful than certainty...',
      'Hope.',
      'May the road ahead bring unexpected happiness.',
      'May the unknown become an adventure.',
      'And may every step bring us closer to the lives we dream of.'
    ],
    cta: 'Greet the Sunrise ›'
  },
  {
    id: 'sunrise',
    label: 'The First Sunrise of 2027',
    heroYear: '2027',
    lines: [
      'AND JUST LIKE THAT...',
      'A NEW DAWN BEGINS.',
      'A FRESH PAGE.',
      'A FRESH OPPORTUNITY.',
      'A FRESH BEGINNING.',
      'WELCOME TO 2027.',
      'May this year be kinder.',
      'May it be brighter.',
      'May it bring us peace, purpose, good health, meaningful friendships and countless reasons to smile.'
    ],
    cta: 'Descend Into the Garden ›'
  },
  {
    id: 'garden',
    label: 'The Garden of New Beginnings',
    lines: [
      'A new year is not just about changing the calendar.',
      'It is about giving ourselves another chance.',
      'Another chance to dream.',
      'Another chance to grow.',
      'Another chance to love, to learn, to explore and to become better.',
      'May your days be filled with little joys.',
      'May your efforts find their rewards.',
      'May your heart find peace.',
      'May your home be filled with warmth.',
      'And may life surprise you with beautiful moments you never expected.'
    ],
    cta: 'Approach the Wishing Well ›'
  },
  {
    id: 'wish',
    label: 'The Wishing Well',
    isWishScene: true
  },
  {
    id: 'finale',
    label: 'Happy New Year 2027',
    isFinale: true
  }
];

export const EXAMPLE_WISHES = [
  'Happiness for my family.',
  'A year of growth.',
  'Courage to chase my dreams.',
  'Good health and peace.',
  'New adventures and beautiful memories.'
];

export class NewYearExperience {
  constructor(dom, { senderName, onOpenShare, onSwitchChristmas, onToast }) {
    this.dom = dom;
    this.senderName = senderName;
    this.onOpenShare = onOpenShare;
    this.onSwitchChristmas = onSwitchChristmas;
    this.onToast = onToast;

    this.scene = null;
    this.sceneIdx = 0;
    this.lineTimers = [];
    this.active = false;
    this.wishCount = 0;

    this.bindEvents();
  }

  bindEvents() {
    this.dom.nyNextBtn.addEventListener('click', () => {
      if (!this.active) return;
      nySound.unlock();
      if (this.sceneIdx < NY_SCENES.length - 1) {
        this.goTo(this.sceneIdx + 1);
      }
    });

    this.dom.nyPlantBtn.addEventListener('click', () => this.handlePlantWish());
    this.dom.nyWishInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') this.handlePlantWish();
    });

    this.dom.nyToFinaleBtn.addEventListener('click', () => this.goTo(7));
    this.dom.nyReplayBtn.addEventListener('click', () => this.goTo(0));
    this.dom.nyShareBtn.addEventListener('click', () => this.onOpenShare?.());
    this.dom.nyToChristmasBtn.addEventListener('click', () => this.onSwitchChristmas?.());

    // Render clickable inspiration wish chips
    this.dom.nyWishChips.innerHTML = '';
    EXAMPLE_WISHES.forEach((w) => {
      const btn = document.createElement('button');
      btn.className = 'ny-chip';
      btn.type = 'button';
      btn.textContent = w;
      btn.addEventListener('click', () => {
        this.dom.nyWishInput.value = w;
        this.dom.nyWishInput.focus();
      });
      this.dom.nyWishChips.appendChild(btn);
    });
  }

  async start() {
    this.active = true;
    await nySound.unlock();
    nySound.startScore();

    this.dom.nyOverlay.classList.remove('hidden');
    requestAnimationFrame(() => this.dom.nyOverlay.classList.add('visible'));

    this.scene = new NewYearScene(this.dom.nyCanvas, {
      onFlash: (color, dur) => this.flash(color, dur)
    });

    // Update personalized finale line
    if (this.senderName && this.senderName !== 'Someone') {
      this.dom.nyFinaleSender.textContent = `Sent with warmth & hope for 2027 by ${this.senderName}`;
    } else {
      this.dom.nyFinaleSender.textContent = 'Leave the past with gratitude. Enter the future with hope.';
    }

    this.goTo(0);
  }

  stop() {
    this.active = false;
    this.clearTimers();
    nySound.stopScore();
    this.dom.nyOverlay.classList.remove('visible');
    this.dom.nyOverlay.classList.add('hidden');
    if (this.scene) {
      this.scene.dispose();
      this.scene = null;
    }
  }

  clearTimers() {
    this.lineTimers.forEach((t) => clearTimeout(t));
    this.lineTimers = [];
  }

  flash(color = '#fff4d4', dur = 0.7) {
    const el = this.dom.nyFlash;
    el.style.transition = `opacity ${dur * 0.35}s ease-out`;
    el.style.backgroundColor = color;
    el.style.opacity = '0.92';
    setTimeout(() => {
      el.style.transition = `opacity ${dur * 0.85}s ease-out`;
      el.style.opacity = '0';
    }, dur * 380);
  }

  goTo(idx) {
    this.clearTimers();
    this.sceneIdx = idx;
    const data = NY_SCENES[idx];

    this.scene?.goToScene(idx);

    // Update top chapter dots
    this.dom.nyDots.forEach((d, i) => {
      d.classList.toggle('active', i === idx);
      d.classList.toggle('done', i < idx);
    });
    this.dom.nyChapterLabel.textContent = data.label;

    // Reset panels
    this.dom.nyStoryPanel.classList.add('hidden');
    this.dom.nyWishPanel.classList.add('hidden');
    this.dom.nyFinalePanel.classList.add('hidden');
    this.dom.nyHeroYear.classList.add('hidden');

    if (data.isWishScene) {
      this.dom.nyWishStatus.textContent = '';
      this.dom.nyWishPanel.style.opacity = '1';
      this.dom.nyWishPanel.style.pointerEvents = 'auto';
      this.dom.nyWishPanel.classList.remove('hidden');
      this.dom.nyToFinaleBtn.classList.toggle('hidden', this.wishCount === 0);
      return;
    }

    if (data.isFinale) {
      this.dom.nyFinalePanel.classList.remove('hidden');
      confetti({
        particleCount: 95,
        spread: 85,
        origin: { y: 0.6 },
        colors: ['#ffd166', '#fff5d6', '#ff99c8', '#a0c4ff', '#caffbf']
      });
      return;
    }

    // Standard narrative story scene
    this.dom.nyStoryPanel.classList.remove('hidden');
    if (data.heroYear) {
      this.dom.nyHeroYear.textContent = data.heroYear;
      this.dom.nyHeroYear.classList.remove('hidden');
    }

    this.dom.nyLines.innerHTML = '';
    const lineEls = data.lines.map((txt) => {
      const p = document.createElement('p');
      p.className = 'ny-line';
      p.textContent = txt;
      this.dom.nyLines.appendChild(p);
      return p;
    });

    // Hide CTA briefly, then reveal smoothly while lines unfurl progressively
    this.dom.nyNextBtn.textContent = data.cta;
    this.dom.nyNextBtn.classList.toggle('portal-cta', !!data.isPortalButton);
    this.dom.nyNextBtn.classList.remove('shown');

    const spacing = idx === 0 ? 1550 : idx === 1 ? 1450 : 1280;
    lineEls.forEach((el, i) => {
      const t = setTimeout(() => {
        el.classList.add('shown');
        // Keep latest visible line gently scrolled into view on short mobile viewports
        if (i >= 4) el.scrollIntoView({ behavior: 'smooth', block: 'end' });
      }, 450 + i * spacing);
      this.lineTimers.push(t);
    });

    const ctaDelay = Math.min(4800, 1400 + data.lines.length * 420);
    this.lineTimers.push(setTimeout(() => {
      this.dom.nyNextBtn.classList.add('shown');
    }, ctaDelay));
  }

  handlePlantWish() {
    const text = this.dom.nyWishInput.value.trim();
    if (!text) {
      this.onToast?.('Write a wish or pick an inspiration below');
      this.dom.nyWishInput.focus();
      return;
    }
    this.wishCount++;
    this.dom.nyWishInput.value = '';
    this.dom.nyWishPanel.style.transition = 'opacity 0.45s ease';
    this.dom.nyWishPanel.style.opacity = '0';
    this.dom.nyWishPanel.style.pointerEvents = 'none';
    triggerHaptic(22);

    this.scene?.plantWish(text, () => {
      // Bring card back gently once the coin has sunk & settled at the bottom!
      this.dom.nyWishStatus.textContent = 'Your golden coin rests in the well… May your wish come true in 2027.';
      this.dom.nyToFinaleBtn.classList.remove('hidden');
      this.dom.nyWishPanel.style.opacity = '1';
      this.dom.nyWishPanel.style.pointerEvents = 'auto';

      confetti({
        particleCount: 52,
        spread: 64,
        origin: { y: 0.56 },
        colors: ['#ffd54f', '#9be7ff', '#ff99c8', '#ffffff']
      });
    });
  }
}

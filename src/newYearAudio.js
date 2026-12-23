// Emotional Web Audio Score for "BEYOND THE LAST SUNSET — A Journey to 2027"
// Synthesizes a soft felt piano melody, lush atmospheric strings/pads,
// portal energy hum, cosmic warp sweep, sunrise swell, flower chimes,
// golden leaf wish chime, and gentle distant New Year fireworks.

class NewYearSoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.bus = { music: null, sfx: null, amb: null };
    this.reverb = null;
    this.muted = false;
    this.playing = false;
    this.mood = 'nostalgic'; // nostalgic | wonder | cosmic | sunrise | garden
    this.timerId = null;
    this.chordIdx = 0;
    this.subIdx = 0;
    this.nextTime = 0;
    this.buffers = new Map();

    // Emotional progressions (chords + delicate piano arpeggio tones in Hz)
    this.progressions = {
      // Dm9 - Bbmaj7 - Fmaj7 - Csus4/C (Bittersweet, nostalgic memories)
      nostalgic: [
        { bass: 146.83, pad: [220.00, 261.63, 329.63], arp: [293.66, 349.23, 440.00, 523.25, 659.25, 523.25, 440.00, 349.23] },
        { bass: 116.54, pad: [233.08, 293.66, 349.23], arp: [293.66, 349.23, 440.00, 466.16, 587.33, 440.00, 349.23, 293.66] },
        { bass: 174.61, pad: [261.63, 329.63, 440.00], arp: [349.23, 440.00, 523.25, 659.25, 698.46, 659.25, 523.25, 440.00] },
        { bass: 130.81, pad: [196.00, 261.63, 329.63], arp: [261.63, 329.63, 392.00, 523.25, 587.33, 523.25, 392.00, 329.63] }
      ],
      // Am9 - Fmaj7 - Cmaj7 - G6 (Mysterious magical portal wonder)
      wonder: [
        { bass: 110.00, pad: [220.00, 261.63, 329.63, 493.88], arp: [329.63, 440.00, 493.88, 523.25, 659.25, 523.25, 493.88, 440.00] },
        { bass: 174.61, pad: [220.00, 261.63, 329.63], arp: [349.23, 440.00, 523.25, 659.25, 783.99, 659.25, 523.25, 440.00] },
        { bass: 130.81, pad: [246.94, 329.63, 392.00], arp: [261.63, 392.00, 493.88, 523.25, 659.25, 523.25, 392.00, 329.63] },
        { bass: 196.00, pad: [246.94, 329.63, 392.00], arp: [293.66, 392.00, 493.88, 659.25, 783.99, 659.25, 493.88, 392.00] }
      ],
      // Rising cinematic cosmic chords
      cosmic: [
        { bass: 130.81, pad: [261.63, 392.00, 523.25], arp: [523.25, 659.25, 783.99, 1046.5, 783.99, 659.25, 523.25, 783.99] },
        { bass: 146.83, pad: [293.66, 440.00, 587.33], arp: [587.33, 698.46, 880.00, 1174.66, 880.00, 698.46, 587.33, 880.00] },
        { bass: 164.81, pad: [329.63, 493.88, 659.25], arp: [659.25, 783.99, 987.77, 1318.51, 987.77, 783.99, 659.25, 987.77] },
        { bass: 196.00, pad: [392.00, 493.88, 587.33], arp: [587.33, 783.99, 987.77, 1174.66, 1318.51, 1174.66, 987.77, 783.99] }
      ],
      // Fmaj7 - G6 - Cmaj7 - Am9 (Radiant golden sunrise hope)
      sunrise: [
        { bass: 174.61, pad: [261.63, 329.63, 440.00], arp: [349.23, 440.00, 523.25, 659.25, 880.00, 659.25, 523.25, 440.00] },
        { bass: 196.00, pad: [293.66, 392.00, 493.88], arp: [392.00, 493.88, 587.33, 659.25, 783.99, 659.25, 587.33, 493.88] },
        { bass: 130.81, pad: [246.94, 329.63, 392.00], arp: [329.63, 392.00, 523.25, 659.25, 783.99, 659.25, 523.25, 392.00] },
        { bass: 110.00, pad: [220.00, 261.63, 329.63, 392.00], arp: [329.63, 440.00, 523.25, 659.25, 880.00, 783.99, 659.25, 523.25] }
      ],
      // Peaceful enchanted garden lullaby
      garden: [
        { bass: 130.81, pad: [261.63, 329.63, 392.00], arp: [523.25, 659.25, 783.99, 659.25, 880.00, 783.99, 659.25, 523.25] },
        { bass: 110.00, pad: [220.00, 261.63, 329.63], arp: [440.00, 523.25, 659.25, 523.25, 783.99, 659.25, 523.25, 440.00] },
        { bass: 174.61, pad: [261.63, 349.23, 440.00], arp: [349.23, 440.00, 523.25, 659.25, 698.46, 659.25, 523.25, 440.00] },
        { bass: 196.00, pad: [293.66, 392.00, 493.88], arp: [392.00, 493.88, 587.33, 659.25, 783.99, 659.25, 587.33, 493.88] }
      ]
    };
  }

  async init() {
    if (this.ctx) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();

      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -10;
      comp.knee.value = 14;
      comp.ratio.value = 8;

      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.92;
      this.master.connect(comp).connect(this.ctx.destination);

      this.bus.music = this.ctx.createGain();
      this.bus.music.gain.value = 0.78;
      this.bus.sfx = this.ctx.createGain();
      this.bus.sfx.gain.value = 0.85;
      this.bus.amb = this.ctx.createGain();
      this.bus.amb.gain.value = 0.25;

      // Lush cathedral/fantasy reverb
      this.reverb = this.ctx.createConvolver();
      this.reverb.buffer = this.buildImpulse(3.8, 2.2);
      const revGain = this.ctx.createGain();
      revGain.gain.value = 0.5;

      this.bus.music.connect(this.master);
      this.bus.music.connect(this.reverb);
      this.bus.sfx.connect(this.master);
      this.bus.sfx.connect(this.reverb);
      this.reverb.connect(revGain).connect(this.master);
      this.bus.amb.connect(this.master);

      document.addEventListener('visibilitychange', () => {
        if (!this.ctx) return;
        if (document.hidden) this.ctx.suspend();
        else this.ctx.resume();
      });

      this.preloadBursts();
    } catch (e) {
      console.warn('NewYearSoundEngine init error:', e);
    }
  }

  buildImpulse(dur, decay) {
    const rate = this.ctx.sampleRate;
    const len = Math.floor(rate * dur);
    const buf = this.ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
      }
    }
    return buf;
  }

  async preloadBursts() {
    for (const name of ['burst', 'burst_peony']) {
      try {
        const res = await fetch(`/audio/${name}.mp3`);
        if (res.ok) this.buffers.set(name, await this.ctx.decodeAudioData(await res.arrayBuffer()));
      } catch (_) {}
    }
  }

  async unlock() {
    if (!this.ctx) await this.init();
    if (this.ctx && this.ctx.state === 'suspended') await this.ctx.resume();
  }

  setMood(mood) {
    if (this.progressions[mood]) {
      this.mood = mood;
    }
  }

  startScore() {
    if (!this.ctx || this.playing) return;
    this.playing = true;
    this.chordIdx = 0;
    this.subIdx = 0;
    this.nextTime = this.ctx.currentTime + 0.12;

    const tick = () => {
      if (!this.playing || !this.ctx) return;
      const isPostPortal = this.mood === 'cosmic' || this.mood === 'sunrise' || this.mood === 'garden';
      const list = this.progressions[this.mood] || this.progressions.nostalgic;
      const chord = list[this.chordIdx % list.length];
      // Clearly distinct tempo & style: slow tender ballad BEFORE portal, bright rhythmic orchestral AFTER portal!
      const stepSec = !isPostPortal
        ? (this.mood === 'wonder' ? 0.68 : 0.78)
        : (this.mood === 'cosmic' ? 0.34 : 0.42);

      while (this.nextTime < this.ctx.currentTime + 0.25) {
        const t = this.nextTime;
        const note = chord.arp[this.subIdx % chord.arp.length];

        if (!isPostPortal) {
          // BEFORE THE PORTAL: Intimate slow solo felt piano ballad + hushed warm cello drone (no percussion)
          if (this.subIdx % 2 === 0 || this.subIdx === 5) {
            this.playFeltPiano(note, t, 3.4, 0.21);
          }
          if (this.subIdx === 0) {
            this.playStringPad(chord.bass * 0.5, t, stepSec * 8.8, 0.085);
            this.playStringPad(chord.pad[0], t + 0.12, stepSec * 8.4, 0.042);
          }
        } else {
          // AFTER THE PORTAL: Bright uplifting plucked harp + sparkling celesta + lush soaring strings + soft rhythmic pulse!
          this.playHarpPluck(note, t, 1.35, 0.16);
          if (this.subIdx % 2 === 0) {
            this.playBellSpark(note * (this.mood === 'garden' ? 2 : 1), t, 1.9, this.mood === 'cosmic' ? 0.065 : 0.085);
          }
          // Light warm heartbeat pulse on beats 0 & 4 for unmistakable forward joyful energy
          if (this.subIdx === 0 || this.subIdx === 4) {
            this.playSoftPulse(t, this.mood === 'cosmic' ? 0.13 : 0.09);
          }
          // Airy celebratory shimmer chime on off-beats
          if (this.subIdx === 2 || this.subIdx === 6) {
            this.playBellSpark(chord.arp[(this.subIdx + 2) % chord.arp.length] * 2, t, 1.2, 0.05);
          }
          // Rich full soaring string ensemble on chord root
          if (this.subIdx === 0) {
            this.playStringPad(chord.bass, t, stepSec * 8.4, 0.11);
            chord.pad.forEach((p, idx) => {
              this.playStringPad(p, t + idx * 0.04, stepSec * 8.2, 0.072);
            });
          }
        }

        this.nextTime += stepSec;
        this.subIdx++;
        if (this.subIdx >= chord.arp.length) {
          this.subIdx = 0;
          this.chordIdx = (this.chordIdx + 1) % list.length;
        }
      }
      this.timerId = setTimeout(tick, 45);
    };
    tick();
  }

  playHarpPluck(freq, time, dur = 1.4, vol = 0.16) {
    const o = this.ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(freq, time);
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'lowpass';
    bp.frequency.setValueAtTime(3400, time);
    bp.frequency.exponentialRampToValueAtTime(620, time + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    o.connect(bp).connect(g).connect(this.bus.music);
    o.start(time); o.stop(time + dur + 0.04);
  }

  playSoftPulse(time, vol = 0.1) {
    const o = this.ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(118, time);
    o.frequency.exponentialRampToValueAtTime(48, time + 0.22);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.28);
    o.connect(g).connect(this.bus.music);
    o.start(time); o.stop(time + 0.3);
  }

  stopScore() {
    this.playing = false;
    if (this.timerId) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
  }

  playFeltPiano(freq, time, dur = 2.6, vol = 0.2) {
    // Warm fundamental + gentle mellow octave/fifth filtered like a felt upright piano
    const o1 = this.ctx.createOscillator();
    o1.type = 'triangle';
    o1.frequency.setValueAtTime(freq, time);

    const o2 = this.ctx.createOscillator();
    o2.type = 'sine';
    o2.frequency.setValueAtTime(freq * 2, time);

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1750, time);
    lp.frequency.exponentialRampToValueAtTime(420, time + dur);

    const g1 = this.ctx.createGain();
    g1.gain.setValueAtTime(0.0001, time);
    g1.gain.linearRampToValueAtTime(vol, time + 0.018);
    g1.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    const g2 = this.ctx.createGain();
    g2.gain.setValueAtTime(0.0001, time);
    g2.gain.linearRampToValueAtTime(vol * 0.22, time + 0.012);
    g2.gain.exponentialRampToValueAtTime(0.0001, time + dur * 0.55);

    o1.connect(g1).connect(lp).connect(this.bus.music);
    o2.connect(g2).connect(lp);

    o1.start(time); o1.stop(time + dur + 0.06);
    o2.start(time); o2.stop(time + dur + 0.06);
  }

  playStringPad(freq, time, dur = 4.6, vol = 0.06) {
    const o = this.ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(freq, time);

    const o2 = this.ctx.createOscillator();
    o2.type = 'triangle';
    o2.frequency.setValueAtTime(freq * 1.003, time);

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(460, time);
    lp.frequency.linearRampToValueAtTime(920, time + dur * 0.4);
    lp.frequency.linearRampToValueAtTime(380, time + dur);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(vol, time + dur * 0.28);
    g.gain.linearRampToValueAtTime(vol * 0.72, time + dur * 0.68);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    o.connect(lp);
    o2.connect(lp);
    lp.connect(g).connect(this.bus.music);

    o.start(time); o.stop(time + dur + 0.08);
    o2.start(time); o2.stop(time + dur + 0.08);
  }

  playBellSpark(freq, time, dur = 1.6, vol = 0.06) {
    const o = this.ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(freq, time);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    o.connect(g).connect(this.bus.sfx);
    o.start(time); o.stop(time + dur + 0.05);
  }

  playPortalCharge() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(82, now);
    o.frequency.exponentialRampToValueAtTime(246, now + 3.2);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.16, now + 1.8);
    g.gain.exponentialRampToValueAtTime(0.001, now + 3.8);
    o.connect(g).connect(this.bus.sfx);
    o.start(now); o.stop(now + 4.0);
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this.playBellSpark(f, now + 0.4 + i * 0.16, 2.2, 0.065);
    });
  }

  playWarpWhoosh() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const len = this.ctx.sampleRate * 3.2;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(200, now);
    bp.frequency.exponentialRampToValueAtTime(2600, now + 1.4);
    bp.frequency.exponentialRampToValueAtTime(320, now + 3.0);
    bp.Q.value = 1.4;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.24, now + 1.0);
    g.gain.exponentialRampToValueAtTime(0.001, now + 3.1);

    src.connect(bp).connect(g).connect(this.bus.sfx);
    src.start(now); src.stop(now + 3.2);
  }

  playSunriseSwell() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    [130.81, 196.00, 261.63, 329.63, 392.00, 523.25, 659.25].forEach((f, i) => {
      this.playStringPad(f, now + i * 0.08, 5.2, 0.065);
      if (i >= 3) this.playBellSpark(f * 2, now + 0.5 + i * 0.14, 2.8, 0.055);
    });
  }

  playWishChime() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98].forEach((f, i) => {
      this.playBellSpark(f, now + i * 0.09, 2.6, 0.09);
    });
  }

  playCoinSplash() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    // 1. Metallic golden coin flick ping
    this.playBellSpark(2349, now, 0.65, 0.12);
    this.playBellSpark(3136, now + 0.03, 0.55, 0.08);
    // 2. Water plop ~1.05s later when coin lands in well
    const plopT = now + 1.08;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, plopT);
    osc.frequency.exponentialRampToValueAtTime(880, plopT + 0.11);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, plopT);
    g.gain.linearRampToValueAtTime(0.22, plopT + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, plopT + 0.22);
    osc.connect(g).connect(this.bus.sfx);
    osc.start(plopT); osc.stop(plopT + 0.24);
    // 3. Magical shimmering wish chime
    [659.25, 783.99, 1046.5, 1318.51, 1567.98].forEach((f, i) => {
      this.playBellSpark(f, plopT + 0.08 + i * 0.085, 2.4, 0.095);
    });
  }

  playFireworkPop(x = 0) {
    if (!this.ctx || this.muted) return;
    const buf = this.buffers.get(Math.random() > 0.4 ? 'burst_peony' : 'burst');
    if (buf) {
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.playbackRate.value = 0.88 + Math.random() * 0.25;
      const g = this.ctx.createGain();
      g.gain.value = 0.24; // subtle distant fireworks!
      let node = src;
      if (this.ctx.createStereoPanner) {
        const p = this.ctx.createStereoPanner();
        p.pan.value = Math.max(-1, Math.min(1, x / 25));
        src.connect(p);
        node = p;
      }
      node.connect(g).connect(this.bus.sfx);
      src.start();
    }
  }

  setMuted(m) {
    this.muted = m;
    if (this.master && this.ctx) {
      const now = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.linearRampToValueAtTime(m ? 0 : 0.92, now + 0.15);
    }
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }
}

export const nySound = new NewYearSoundEngine();

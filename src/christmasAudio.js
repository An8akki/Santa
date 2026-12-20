// Christmas & New Year Web Audio API Engine
// Synthesizes warm music-box / celesta carols, sleigh bells, winter wind,
// fairy-light chimes, tree ignition arpeggios, and New Year firework bursts.

class ChristmasSoundSystem {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.bus = { music: null, sfx: null, amb: null };
    this.reverbNode = null;
    this.reverbGain = null;
    this.windNodes = null;
    this.buffers = new Map();
    this.muted = false;
    this.unlocked = false;

    this.timerId = null;
    this.musicActive = false;
    this.stepIdx = 0;
    this.nextNoteTime = 0;

    this.tracks = [
      { id: 'silent_night', label: 'Silent Night · Music Box', bpm: 86 },
      { id: 'jingle_bells', label: 'Jingle Bells · Sleigh Chimes', bpm: 124 },
      { id: 'we_wish', label: 'Wish You a Merry Christmas', bpm: 132 },
      { id: 'winter_sky', label: 'Midnight New Year Chimes', bpm: 72 }
    ];
    this.currentTrackIndex = 0;

    // Frequencies (Hz)
    const N = {
      C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.00, A3: 220.00, Bb3: 233.08, B3: 246.94,
      C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.00, A4: 440.00, Bb4: 466.16, B4: 493.88,
      C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.00, B5: 987.77,
      C6: 1046.50, D6: 1174.66, E6: 1318.51, G6: 1567.98
    };

    // Each note: [melodyFreq | 0, durBeats, bassFreq | 0, chordFreqs | null]
    this.sequences = {
      silent_night: [
        [N.G4, 1.5, N.C3, [N.E4, N.G4]], [N.A4, 0.5, 0, null], [N.G4, 1, 0, null], [N.E4, 3, N.C3, [N.C4, N.G4]],
        [N.G4, 1.5, N.C3, [N.E4, N.G4]], [N.A4, 0.5, 0, null], [N.G4, 1, 0, null], [N.E4, 3, N.C3, [N.C4, N.G4]],
        [N.D5, 2, N.G3, [N.B4, N.F4]], [N.D5, 1, 0, null], [N.B4, 3, N.G3, [N.D4, N.G4]],
        [N.C5, 2, N.C3, [N.E4, N.G4]], [N.C5, 1, 0, null], [N.G4, 3, N.C3, [N.E4, N.C4]],
        [N.A4, 2, N.F3, [N.C4, N.F4]], [N.A4, 1, 0, null], [N.C5, 1.5, N.F3, [N.A4, N.F4]], [N.B4, 0.5, 0, null], [N.A4, 1, 0, null],
        [N.G4, 1.5, N.C3, [N.E4, N.C4]], [N.A4, 0.5, 0, null], [N.G4, 1, 0, null], [N.E4, 3, N.C3, [N.C4, N.G4]],
        [N.A4, 2, N.F3, [N.C4, N.F4]], [N.A4, 1, 0, null], [N.C5, 1.5, N.F3, [N.A4, N.F4]], [N.B4, 0.5, 0, null], [N.A4, 1, 0, null],
        [N.G4, 1.5, N.C3, [N.E4, N.C4]], [N.A4, 0.5, 0, null], [N.G4, 1, 0, null], [N.E4, 3, N.C3, [N.C4, N.G4]],
        [N.D5, 2, N.G3, [N.B4, N.F4]], [N.D5, 1, 0, null], [N.F5, 1.5, N.G3, [N.B4, N.D5]], [N.D5, 0.5, 0, null], [N.B4, 1, 0, null],
        [N.C5, 3, N.C3, [N.E4, N.G4]], [N.E5, 3, N.C3, [N.G4, N.C5]],
        [N.C5, 1.5, N.C3, [N.E4, N.G4]], [N.G4, 0.5, 0, null], [N.E4, 1, 0, null],
        [N.G4, 1.5, N.G3, [N.F4, N.B4]], [N.F4, 0.5, 0, null], [N.D4, 1, 0, null], [N.C4, 5, N.C3, [N.E4, N.G4, N.C5]]
      ],
      jingle_bells: [
        [N.E5, 1, N.C3, [N.E4, N.G4]], [N.E5, 1, 0, null], [N.E5, 2, N.G3, [N.E4, N.G4]],
        [N.E5, 1, N.C3, [N.E4, N.G4]], [N.E5, 1, 0, null], [N.E5, 2, N.G3, [N.E4, N.G4]],
        [N.E5, 1, N.C3, [N.E4, N.G4]], [N.G5, 1, 0, null], [N.C5, 1.5, N.G3, null], [N.D5, 0.5, 0, null], [N.E5, 4, N.C3, [N.E4, N.G4, N.C5]],
        [N.F5, 1, N.F3, [N.A4, N.C5]], [N.F5, 1, 0, null], [N.F5, 1.5, N.F3, null], [N.F5, 0.5, 0, null],
        [N.F5, 1, N.C3, [N.E4, N.G4]], [N.E5, 1, 0, null], [N.E5, 1, N.C3, null], [N.E5, 0.5, 0, null], [N.E5, 0.5, 0, null],
        [N.E5, 1, N.G3, [N.B4, N.D5]], [N.D5, 1, 0, null], [N.D5, 1, N.G3, null], [N.E5, 1, 0, null], [N.D5, 2, N.G3, [N.B4]], [N.G5, 2, N.G3, [N.B4, N.D5]],
        [N.E5, 1, N.C3, [N.E4, N.G4]], [N.E5, 1, 0, null], [N.E5, 2, N.G3, null],
        [N.E5, 1, N.C3, [N.E4, N.G4]], [N.E5, 1, 0, null], [N.E5, 2, N.G3, null],
        [N.E5, 1, N.C3, [N.E4, N.G4]], [N.G5, 1, 0, null], [N.C5, 1.5, N.G3, null], [N.D5, 0.5, 0, null], [N.E5, 4, N.C3, [N.E4, N.G4]],
        [N.F5, 1, N.F3, [N.A4, N.C5]], [N.F5, 1, 0, null], [N.F5, 1.5, N.F3, null], [N.F5, 0.5, 0, null],
        [N.F5, 1, N.C3, [N.E4, N.G4]], [N.E5, 1, 0, null], [N.E5, 1, N.C3, null], [N.E5, 0.5, 0, null], [N.E5, 0.5, 0, null],
        [N.G5, 1, N.G3, [N.B4, N.D5]], [N.G5, 1, 0, null], [N.F5, 1, N.G3, null], [N.D5, 1, 0, null], [N.C5, 4, N.C3, [N.E4, N.G4, N.C5]]
      ],
      we_wish: [
        [N.G4, 1, N.C3, null],
        [N.C5, 1, N.C3, [N.E4, N.G4]], [N.C5, 0.5, 0, null], [N.D5, 0.5, 0, null], [N.C5, 0.5, 0, null], [N.B4, 0.5, 0, null],
        [N.A4, 1, N.F3, [N.C4, N.F4]], [N.A4, 1, 0, null], [N.A4, 1, 0, null],
        [N.D5, 1, N.G3, [N.B4, N.D4]], [N.D5, 0.5, 0, null], [N.E5, 0.5, 0, null], [N.D5, 0.5, 0, null], [N.C5, 0.5, 0, null],
        [N.B4, 1, N.G3, [N.G4, N.D4]], [N.G4, 1, 0, null], [N.G4, 1, 0, null],
        [N.E5, 1, N.A3, [N.C4, N.E4]], [N.E5, 0.5, 0, null], [N.F5, 0.5, 0, null], [N.E5, 0.5, 0, null], [N.D5, 0.5, 0, null],
        [N.C5, 1, N.F3, [N.A4, N.C4]], [N.A4, 1, 0, null], [N.G4, 0.5, 0, null], [N.G4, 0.5, 0, null],
        [N.A4, 1, N.F3, [N.C4]], [N.D5, 1, N.G3, [N.B4]], [N.B4, 1, N.G3, [N.D4]], [N.C5, 2, N.C3, [N.E4, N.G4, N.C5]],
        [N.G4, 1, N.C3, null],
        [N.C5, 1, N.C3, [N.E4, N.G4]], [N.C5, 1, 0, null], [N.C5, 1, 0, null],
        [N.B4, 2, N.G3, [N.D4, N.G4]], [N.B4, 1, 0, null],
        [N.C5, 1, N.F3, [N.A4, N.C4]], [N.B4, 1, 0, null], [N.A4, 1, 0, null],
        [N.G4, 2, N.G3, [N.B4, N.D4]], [N.D5, 1, 0, null],
        [N.E5, 1, N.C3, [N.G4, N.C5]], [N.D5, 0.5, 0, null], [N.C5, 0.5, 0, null], [N.G5, 1, N.G3, [N.B4, N.D5]], [N.G4, 0.5, 0, null], [N.G4, 0.5, 0, null],
        [N.A4, 1, N.F3, [N.C4, N.F4]], [N.D5, 1, N.G3, [N.B4]], [N.B4, 1, N.G3, [N.D4]], [N.C5, 2.5, N.C3, [N.E4, N.G4, N.C5]]
      ],
      winter_sky: [
        [N.C5, 2, N.C3, [N.G4, N.E4]], [N.G5, 2, 0, null], [N.E5, 2, 0, null], [N.B4, 2, N.G3, [N.G4, N.D4]],
        [N.A4, 2, N.A3, [N.E4, N.C4]], [N.E5, 2, 0, null], [N.C5, 2, 0, null], [N.G4, 2, N.F3, [N.C4, N.A4]],
        [N.F4, 2, N.F3, [N.A4, N.C5]], [N.C5, 2, 0, null], [N.D5, 2, N.G3, [N.G4, N.B4]], [N.G5, 2, 0, null],
        [N.E5, 4, N.C3, [N.C4, N.G4, N.C5]], [N.D5, 2, N.G3, [N.B4]], [N.C5, 2, N.C3, [N.E4, N.G4]]
      ]
    };
  }

  async init() {
    if (this.ctx) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();

      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -10;
      comp.knee.value = 12;
      comp.ratio.value = 10;
      comp.attack.value = 0.005;
      comp.release.value = 0.25;

      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.92;
      this.master.connect(comp);
      comp.connect(this.ctx.destination);

      this.bus.music = this.ctx.createGain();
      this.bus.music.gain.value = 0.72;
      this.bus.sfx = this.ctx.createGain();
      this.bus.sfx.gain.value = 0.85;
      this.bus.amb = this.ctx.createGain();
      this.bus.amb.gain.value = 0.35;

      // Synthesized winter hall convolution reverb for luminous music-box sparkle
      this.reverbNode = this.ctx.createConvolver();
      this.reverbNode.buffer = this.createImpulseResponse(3.2, 2.4);
      this.reverbGain = this.ctx.createGain();
      this.reverbGain.gain.value = 0.42;

      this.bus.music.connect(this.master);
      this.bus.music.connect(this.reverbNode);
      this.bus.sfx.connect(this.master);
      this.bus.sfx.connect(this.reverbNode);
      this.reverbNode.connect(this.reverbGain);
      this.reverbGain.connect(this.master);
      this.bus.amb.connect(this.master);

      document.addEventListener('visibilitychange', () => {
        if (!this.ctx) return;
        if (document.hidden) this.ctx.suspend();
        else this.ctx.resume();
      });

      this.unlocked = true;
      this.preloadBurstAudio();
    } catch (e) {
      console.warn('Audio init failed:', e);
    }
  }

  createImpulseResponse(duration, decay) {
    const rate = this.ctx.sampleRate;
    const len = Math.floor(rate * duration);
    const buf = this.ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
      }
    }
    return buf;
  }

  async preloadBurstAudio() {
    for (const name of ['burst', 'burst_peony']) {
      try {
        const res = await fetch(`/audio/${name}.mp3`);
        if (res.ok) {
          const ab = await res.arrayBuffer();
          this.buffers.set(name, await this.ctx.decodeAudioData(ab));
        }
      } catch (_) {}
    }
  }

  async unlock() {
    if (!this.ctx) await this.init();
    if (this.ctx && this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }
  }

  startWinterWind() {
    if (!this.ctx || this.windNodes) return;
    const rate = this.ctx.sampleRate;
    const len = rate * 4;
    const buf = this.ctx.createBuffer(1, len, rate);
    const data = buf.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = data[i];
      data[i] *= 2.8;
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 340;
    filter.Q.value = 1.6;

    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 0.08;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 160;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, this.ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.18, this.ctx.currentTime + 3.0);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.bus.amb);

    src.start();
    lfo.start();
    this.windNodes = { src, lfo, gain };
  }

  startMusic() {
    if (!this.ctx) return;
    if (this.musicActive) return;
    this.musicActive = true;
    this.stepIdx = 0;
    this.nextNoteTime = this.ctx.currentTime + 0.15;

    const scheduler = () => {
      if (!this.musicActive || !this.ctx) return;
      const track = this.tracks[this.currentTrackIndex];
      const seq = this.sequences[track.id] || this.sequences.silent_night;
      const beatSec = 60 / track.bpm;

      while (this.nextNoteTime < this.ctx.currentTime + 0.25) {
        const [mel, dur, bass, chord] = seq[this.stepIdx % seq.length];
        const t = this.nextNoteTime;
        const noteSec = dur * beatSec;

        if (mel) this.playCelesta(mel, t, noteSec * 1.4, track.id === 'jingle_bells' ? 0.17 : 0.22);
        if (bass) this.playWarmPad(bass, t, noteSec * 2.2, 0.11);
        if (chord) {
          chord.forEach((f, i) => this.playWarmPad(f, t + i * 0.03, noteSec * 1.9, 0.045));
        }
        if (track.id === 'jingle_bells' && this.stepIdx % 2 === 0) {
          this.playSingleJingle(t, 0.055, ((this.stepIdx % 4) - 1.5) * 0.25);
        }

        this.nextNoteTime += noteSec;
        this.stepIdx = (this.stepIdx + 1) % seq.length;
      }
      this.timerId = setTimeout(scheduler, 45);
    };
    scheduler();
  }

  stopMusic() {
    this.musicActive = false;
    if (this.timerId) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
  }

  cycleNextMusic() {
    this.currentTrackIndex = (this.currentTrackIndex + 1) % this.tracks.length;
    this.stepIdx = 0;
    if (this.ctx) {
      this.nextNoteTime = this.ctx.currentTime + 0.12;
      if (!this.musicActive) this.startMusic();
    }
    return this.tracks[this.currentTrackIndex];
  }

  getCurrentTrack() {
    return this.tracks[this.currentTrackIndex];
  }

  playCelesta(freq, time, dur = 1.6, vol = 0.2) {
    const osc1 = this.ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, time);

    const osc2 = this.ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, time);

    const osc3 = this.ctx.createOscillator();
    osc3.type = 'sine';
    osc3.frequency.setValueAtTime(freq * 4, time);

    const g1 = this.ctx.createGain();
    g1.gain.setValueAtTime(0.0001, time);
    g1.gain.linearRampToValueAtTime(vol, time + 0.012);
    g1.gain.exponentialRampToValueAtTime(0.0001, time + Math.min(dur, 2.8));

    const g2 = this.ctx.createGain();
    g2.gain.setValueAtTime(0.0001, time);
    g2.gain.linearRampToValueAtTime(vol * 0.28, time + 0.008);
    g2.gain.exponentialRampToValueAtTime(0.0001, time + Math.min(dur * 0.7, 1.4));

    const g3 = this.ctx.createGain();
    g3.gain.setValueAtTime(0.0001, time);
    g3.gain.linearRampToValueAtTime(vol * 0.08, time + 0.004);
    g3.gain.exponentialRampToValueAtTime(0.0001, time + 0.45);

    osc1.connect(g1).connect(this.bus.music);
    osc2.connect(g2).connect(this.bus.music);
    osc3.connect(g3).connect(this.bus.music);

    const stopAt = time + Math.min(dur, 2.9) + 0.05;
    osc1.start(time); osc1.stop(stopAt);
    osc2.start(time); osc2.stop(stopAt);
    osc3.start(time); osc3.stop(stopAt);
  }

  playWarmPad(freq, time, dur = 2.4, vol = 0.07) {
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 680;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.22);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + Math.min(dur, 3.6));

    osc.connect(filter).connect(gain).connect(this.bus.music);
    osc.start(time);
    osc.stop(time + Math.min(dur, 3.6) + 0.05);
  }

  playSingleJingle(time, vol = 0.08, pan = 0) {
    const freqs = [2489, 3135, 3951, 4978];
    let target = this.bus.sfx;
    if (pan !== 0 && this.ctx.createStereoPanner) {
      const p = this.ctx.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, pan));
      p.connect(this.bus.sfx);
      target = p;
    }
    freqs.forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f + (Math.random() - 0.5) * 40, time + i * 0.008);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, time + i * 0.008);
      g.gain.linearRampToValueAtTime(vol * 0.4, time + i * 0.008 + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, time + i * 0.008 + 0.22);
      osc.connect(g).connect(target);
      osc.start(time + i * 0.008);
      osc.stop(time + i * 0.008 + 0.24);
    });
  }

  // SFX: Distant star awakens
  playStarGlimmer() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
    notes.forEach((f, i) => {
      this.playSfxChime(f, now + i * 0.14, 2.2, 0.12 - i * 0.012);
    });
  }

  // SFX: Delicate chime as each house/string wakes up one by one
  playLightPop(index = 0) {
    if (!this.ctx || this.muted) return;
    const scale = [523.25, 587.33, 659.25, 783.99, 880.00, 1046.5, 1174.66, 1318.51];
    const f = scale[index % scale.length];
    this.playSfxChime(f, this.ctx.currentTime, 0.9, 0.09);
  }

  // SFX: Tree spiral light-up chime
  playTreeChime(progress) {
    if (!this.ctx || this.muted) return;
    const scale = [261.63, 329.63, 392.00, 523.25, 659.25, 783.99, 1046.50, 1318.51, 1567.98];
    const idx = Math.min(scale.length - 1, Math.floor(progress * scale.length));
    this.playSfxChime(scale[idx], this.ctx.currentTime, 1.3, 0.1);
  }

  // SFX: Grand Bethlehem star topper ignition
  playStarTopper() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    [261.63, 392.00, 523.25, 659.25, 783.99, 1046.50, 1567.98].forEach((f, i) => {
      this.playSfxChime(f, now + i * 0.04, 3.6, 0.14);
    });
  }

  // SFX: Santa sleigh bells sweeping across stereo field
  playSleighSweep(durationSec = 8.5) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const beat = 0.28;
    const count = Math.floor(durationSec / beat);
    for (let i = 0; i < count; i++) {
      const p = i / Math.max(1, count - 1);
      const pan = -0.95 + p * 1.9;
      // Louder in the center as Santa passes directly overhead
      const env = Math.sin(p * Math.PI);
      const vol = 0.04 + env * 0.14;
      this.playSingleJingle(now + i * beat, vol, pan);
      if (i % 2 === 0) {
        this.playSingleJingle(now + i * beat + 0.13, vol * 0.6, pan);
      }
    }
  }

  playGiftPop() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    [659.25, 783.99, 1046.50, 1318.51].forEach((f, i) => {
      this.playSfxChime(f, now + i * 0.055, 0.7, 0.12);
    });
  }

  playSnowmanHop() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(560, now + 0.14);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.14, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    osc.connect(g).connect(this.bus.sfx);
    osc.start(now); osc.stop(now + 0.26);
    this.playSfxChime(1046.5, now + 0.05, 0.6, 0.07);
  }

  playSfxChime(freq, time, dur = 1.2, vol = 0.1) {
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    osc.connect(g).connect(this.bus.sfx);
    osc.start(time);
    osc.stop(time + dur + 0.05);
  }

  playExplosion(x = 0) {
    if (!this.ctx || this.muted) return;
    const buf = this.buffers.get(Math.random() > 0.4 ? 'burst_peony' : 'burst');
    if (buf) {
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.playbackRate.value = 0.85 + Math.random() * 0.28;
      const g = this.ctx.createGain();
      g.gain.value = 0.45;
      let node = src;
      if (this.ctx.createStereoPanner) {
        const p = this.ctx.createStereoPanner();
        p.pan.value = Math.max(-1, Math.min(1, x / 22));
        src.connect(p);
        node = p;
      }
      node.connect(g).connect(this.bus.sfx);
      src.start();
    }
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(30, now + 0.35);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.32, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
    osc.connect(g).connect(this.bus.sfx);
    osc.start(now);
    osc.stop(now + 0.42);
  }

  setMuted(m) {
    this.muted = m;
    if (this.master && this.ctx) {
      const now = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.linearRampToValueAtTime(m ? 0 : 0.92, now + 0.12);
    }
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }
}

export const sound = new ChristmasSoundSystem();


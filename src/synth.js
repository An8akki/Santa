// Indian Raga & Festive Melody Synthesizer Engine
// Generates uplifting traditional festive music (Sitar, Bansuri Flute, Tanpura Drone, and Tabla)
export class IndianMusicSynthesizer {
  constructor(audioCtx, destinationNode) {
    this.ctx = audioCtx;
    this.dest = destinationNode;
    this.isPlaying = false;
    this.activeNodes = [];
    this.tempo = 96; // BPM
    this.stepIndex = 0;
    this.timerId = null;

    // Raag Bhupali / Yaman Joyful Festive Scale (C, D, E, G, A, C5, D5, E5, G5)
    this.scale = [
      261.63, // Sa (C4)
      293.66, // Re (D4)
      329.63, // Ga (E4)
      392.00, // Pa (G4)
      440.00, // Dha (A4)
      523.25, // Sa (C5)
      587.33, // Re (D5)
      659.25, // Ga (E5)
      783.99  // Pa (G5)
    ];

    // Uplifting cyclical festive sitar & flute melody pattern
    this.melodyPattern = [
      0, 2, 3, 4,  5, 4, 3, 2,  3, 5, 7, 5,  4, 3, 2, 0,
      2, 3, 5, 4,  3, 2, 0, 2,  3, 4, 5, 7,  6, 5, 4, 3,
      5, 7, 8, 7,  5, 4, 3, 5,  4, 3, 2, 0,  2, 4, 3, 2
    ];

    // Master volume for the synth
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.55;
    this.masterGain.connect(this.dest);

    // Warm Stereo Delay / Reverb simulation
    this.delayNode = this.ctx.createDelay();
    this.delayNode.delayTime.value = 0.32;
    this.delayFeedback = this.ctx.createGain();
    this.delayFeedback.gain.value = 0.35;
    this.delayFilter = this.ctx.createBiquadFilter();
    this.delayFilter.type = 'lowpass';
    this.delayFilter.frequency.value = 2400;

    this.delayNode.connect(this.delayFeedback);
    this.delayFeedback.connect(this.delayFilter);
    this.delayFilter.connect(this.delayNode);
    this.delayFilter.connect(this.masterGain);
  }

  start(style = 'festive_sitar') {
    if (this.isPlaying) this.stop();
    this.isPlaying = true;
    this.style = style;
    this.stepIndex = 0;

    // Start Continuous Tanpura Drone
    this.startTanpuraDrone();

    // Start Melody & Rhythm Clock
    const stepDuration = 60 / this.tempo / 2; // 16th notes
    let nextNoteTime = this.ctx.currentTime + 0.1;

    const schedule = () => {
      if (!this.isPlaying) return;
      while (nextNoteTime < this.ctx.currentTime + 0.3) {
        this.playStep(this.stepIndex, nextNoteTime);
        nextNoteTime += stepDuration;
        this.stepIndex = (this.stepIndex + 1) % this.melodyPattern.length;
      }
      this.timerId = setTimeout(schedule, 60);
    };
    schedule();
  }

  stop() {
    this.isPlaying = false;
    if (this.timerId) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
    // Stop all active sustained nodes
    for (const node of this.activeNodes) {
      try {
        node.stop();
        node.disconnect();
      } catch (e) {}
    }
    this.activeNodes = [];
  }

  setVolume(vol) {
    if (this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.linearRampToValueAtTime(vol, now + 0.1);
    }
  }

  // Meditative, shimmering Indian Tanpura drone (Sa - Pa - Sa)
  startTanpuraDrone() {
    const droneFreqs = [130.81, 196.00, 261.63, 130.81 * 1.5]; // C3, G3, C4
    droneFreqs.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'sawtooth' : 'triangle';
      osc.frequency.value = freq;

      // Slight detune for rich natural chorusing
      osc.detune.value = (idx - 1.5) * 5;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 650;
      filter.Q.value = 3;

      const gain = this.ctx.createGain();
      gain.gain.value = 0.08;

      // Gentle breathing LFO on filter
      const lfo = this.ctx.createOscillator();
      lfo.frequency.value = 0.2 + idx * 0.08;
      const lfoGain = this.ctx.createGain();
      lfoGain.gain.value = 180;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start();

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      osc.start();

      this.activeNodes.push(osc, lfo);
    });
  }

  playStep(step, time) {
    // 1. Pluck Sitar / Bansuri note
    if (step % 2 === 0 || Math.random() > 0.4) {
      const noteIdx = this.melodyPattern[step % this.melodyPattern.length];
      const freq = this.scale[noteIdx % this.scale.length];
      this.playSitarPluck(freq, time);
      if (step % 4 === 0) {
        this.playBansuriTone(freq * 0.5, time, 0.4);
      }
    }

    // 2. Indian Tabla Rhythm (Dha Dhin Dhin Dha)
    if (step % 4 === 0) {
      this.playTablaBayan(time); // Deep resonant bass stroke
    }
    if (step % 2 === 0) {
      this.playTablaDayan(time, step % 8 === 0 ? 392 : 293.66); // High tonal bell-like stroke
    }
    if (step % 8 === 6) {
      this.playManjiraChime(time); // Brass temple ghungroo / chime
    }
  }

  // Sitar string pluck simulation with bright attack, jawari buzz & warm resonance
  playSitarPluck(freq, time) {
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);

    // Subtle Indian 'Meend' (micro-pitch bend)
    osc.frequency.exponentialRampToValueAtTime(freq * 1.015, time + 0.08);
    osc.frequency.exponentialRampToValueAtTime(freq, time + 0.25);

    // Resonant jawari body filter
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(freq * 2.8, time);
    filter.frequency.exponentialRampToValueAtTime(freq * 1.1, time + 0.5);
    filter.Q.value = 4.5;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(0.22, time + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.85);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    gain.connect(this.delayNode);

    osc.start(time);
    osc.stop(time + 0.9);
  }

  // Bansuri bamboo flute warm, airy melodic tone
  playBansuriTone(freq, time, duration = 0.5) {
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);

    // Soft vibrato
    const vibrato = this.ctx.createOscillator();
    vibrato.frequency.value = 5.5;
    const vGain = this.ctx.createGain();
    vGain.gain.value = 3.5;
    vibrato.connect(vGain);
    vGain.connect(osc.frequency);
    vibrato.start(time);
    vibrato.stop(time + duration);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1600;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(0.14, time + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, time + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(time);
    osc.stop(time + duration);
  }

  // Tabla Bayan (Bass drum pitch-drop "Ghe")
  playTablaBayan(time) {
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(115, time);
    osc.frequency.exponentialRampToValueAtTime(62, time + 0.22);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.4, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.28);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(time);
    osc.stop(time + 0.3);
  }

  // Tabla Dayan (High tonal ring "Tin/Na")
  playTablaDayan(time, baseFreq = 293.66) {
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq, time);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = baseFreq * 2;
    filter.Q.value = 6;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.18, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.25);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(time);
    osc.stop(time + 0.26);
  }

  // Manjira Brass Temple Chime
  playManjiraChime(time) {
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(2800, time);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.08, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.6);

    osc.connect(gain);
    gain.connect(this.masterGain);
    gain.connect(this.delayNode);

    osc.start(time);
    osc.stop(time + 0.65);
  }
}


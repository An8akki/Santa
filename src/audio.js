import { IndianMusicSynthesizer } from './synth.js';

// Web Audio API Sound System
class SoundSystem {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.bus = {
      music: null,
      sfx: null,
      amb: null
    };
    this.buffers = new Map();
    this.activeLoops = new Map();
    this.currentMusic = null;
    this.synth = null;
    this.muted = false;
    this.unlocked = false;

    // Available music modes
    this.musicTracks = [
      { id: 'sitar_festive', label: '🪕 Festive Sitar & Flute', mode: 'synth' },
      { id: 'dhol_celebration', label: '🥁 Joyful Dhol Celebration', mode: 'synth_fast' },
      { id: 'temple_peace', label: '🔔 Sacred Bells & Flute', mode: 'synth_peace' },
      { id: 'original_ambient', label: '🎧 Ambient Soundscape', mode: 'audio' }
    ];
    this.currentTrackIndex = 0; // Starts with Festive Sitar by default!

    this.trackList = [
      "ambience", "bed", "begin-bell", "match-strike", "flame-catch",
      "ignite-1", "ignite-2", "ignite-3", "rangoli-sweep", "lantern-riser",
      "lantern-release", "burst", "burst_peony", "tap",
      "m-intro", "m-spread", "m-rangoli", "m-fireworks", "m-wish"
    ];

    this.defaultVolumes = {
      ambience: 0.18,
      bed: 0.2,
      "begin-bell": 0.5,
      "match-strike": 0.85,
      "flame-catch": 0.75,
      "ignite-1": 0.5,
      "ignite-2": 0.5,
      "ignite-3": 0.5,
      "rangoli-sweep": 0.65,
      "lantern-riser": 0.55,
      "lantern-release": 0.7,
      burst: 0.8,
      burst_peony: 0.85,
      tap: 0.4,
      "m-intro": 0.5,
      "m-spread": 0.5,
      "m-rangoli": 0.5,
      "m-fireworks": 0.6,
      "m-wish": 0.55
    };
  }

  async init() {
    if (this.ctx) return;
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioContextClass();

      // Master Compressor to prevent clipping during massive firework salvos
      const compressor = this.ctx.createDynamicsCompressor();
      compressor.threshold.value = -8;
      compressor.knee.value = 6;
      compressor.ratio.value = 14;
      compressor.attack.value = 0.002;
      compressor.release.value = 0.2;

      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 1;
      this.master.connect(compressor);
      compressor.connect(this.ctx.destination);

      this.bus.music = this.ctx.createGain();
      this.bus.sfx = this.ctx.createGain();
      this.bus.amb = this.ctx.createGain();

      this.bus.music.connect(this.master);
      this.bus.sfx.connect(this.master);
      this.bus.amb.connect(this.master);

      // Initialize Synthesizer
      this.synth = new IndianMusicSynthesizer(this.ctx, this.bus.music);

      document.addEventListener("visibilitychange", () => {
        if (!this.ctx) return;
        if (document.hidden) {
          this.ctx.suspend();
        } else {
          this.ctx.resume();
        }
      });

      this.unlocked = true;
      this.preloadAudio();
    } catch (e) {
      console.warn("Web Audio initialization error:", e);
    }
  }

  async unlock() {
    if (!this.ctx) {
      await this.init();
    }
    if (this.ctx && this.ctx.state === "suspended") {
      await this.ctx.resume();
    }
  }

  async preloadAudio() {
    const promises = this.trackList.map(async (name) => {
      try {
        const res = await fetch(`/audio/${name}.mp3`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const arrayBuffer = await res.arrayBuffer();
        const audioBuffer = await this.ctx.decodeAudioData(arrayBuffer);
        this.buffers.set(name, audioBuffer);
      } catch (err) {}
    });
    await Promise.allSettled(promises);
  }

  play(name, options = {}) {
    if (!this.ctx || this.muted) return null;
    const buffer = this.buffers.get(name);
    if (!buffer) return null;

    const {
      volume = 1.0,
      delay = 0,
      rate = 1.0,
      pan = 0,
      bus = "sfx"
    } = options;

    const baseVol = this.defaultVolumes[name] ?? 0.5;
    const finalVol = baseVol * volume;

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.playbackRate.value = rate;

    const gain = this.ctx.createGain();
    gain.gain.value = finalVol;

    let node = src;
    if (pan !== 0 && this.ctx.createStereoPanner) {
      const panner = this.ctx.createStereoPanner();
      panner.pan.value = Math.max(-1, Math.min(1, pan));
      node.connect(panner);
      node = panner;
    }

    const busNode = this.bus[bus] || this.bus.sfx;
    node.connect(gain);
    gain.connect(busNode);

    const startTime = this.ctx.currentTime + delay;
    src.start(startTime);

    return { src, gain };
  }

  // Enhanced Sub-bass Explosion & Crackle Sound
  playExplosion(x = 0) {
    if (!this.ctx || this.muted) return;

    // 1. Play audio buffer
    const sfxName = Math.random() > 0.4 ? 'burst_peony' : 'burst';
    this.play(sfxName, {
      volume: 0.9 + Math.random() * 0.2,
      rate: 0.85 + Math.random() * 0.3,
      pan: Math.max(-1, Math.min(1, x / 18))
    });

    // 2. Synthesize deep sub-bass shockwave thump
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(120, now);
      osc.frequency.exponentialRampToValueAtTime(32, now + 0.35);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.55, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);

      osc.connect(gain);
      gain.connect(this.bus.sfx);
      osc.start(now);
      osc.stop(now + 0.42);
    } catch (e) {}
  }

  // Cycle to next music track when user clicks "Try something else"
  cycleNextMusic() {
    this.currentTrackIndex = (this.currentTrackIndex + 1) % this.musicTracks.length;
    const track = this.musicTracks[this.currentTrackIndex];
    this.applyCurrentMusic();
    return track;
  }

  getCurrentMusicTrack() {
    return this.musicTracks[this.currentTrackIndex];
  }

  applyCurrentMusic() {
    const track = this.musicTracks[this.currentTrackIndex];
    if (track.mode === 'synth' || track.mode === 'synth_fast' || track.mode === 'synth_peace') {
      // Stop file audio music if playing
      this.stopFileMusic();
      if (this.synth) {
        if (track.mode === 'synth_fast') this.synth.tempo = 116;
        else if (track.mode === 'synth_peace') this.synth.tempo = 78;
        else this.synth.tempo = 96;
        this.synth.start(track.id);
      }
    } else {
      // Play file audio track
      if (this.synth) this.synth.stop();
      this.playFileMusic('m-spread', 1.5);
    }
  }

  playMusic(name, fadeDuration = 1.2) {
    if (!this.ctx) return;
    const track = this.musicTracks[this.currentTrackIndex];

    if (track.mode.startsWith('synth')) {
      if (this.synth && !this.synth.isPlaying) {
        this.synth.start(track.id);
      }
    } else {
      this.playFileMusic(name, fadeDuration);
    }
  }

  playFileMusic(name, fadeDuration = 1.2) {
    if (!this.ctx) return;
    const buffer = this.buffers.get(name);
    if (!buffer) return;

    const now = this.ctx.currentTime;
    const baseVol = this.defaultVolumes[name] ?? 0.5;

    if (this.currentMusic) {
      const oldGain = this.currentMusic.gain;
      oldGain.gain.cancelScheduledValues(now);
      oldGain.gain.setValueAtTime(oldGain.gain.value, now);
      oldGain.gain.linearRampToValueAtTime(0, now + fadeDuration);
      const oldSrc = this.currentMusic.src;
      setTimeout(() => {
        try { oldSrc.stop(); } catch (e) {}
      }, fadeDuration * 1000 + 100);
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(baseVol, now + fadeDuration);

    src.connect(gain);
    gain.connect(this.bus.music);
    src.start(now);

    this.currentMusic = { name, src, gain };
  }

  stopFileMusic() {
    if (this.currentMusic) {
      try {
        this.currentMusic.src.stop();
      } catch (e) {}
      this.currentMusic = null;
    }
  }

  startAmbience(fadeDuration = 2.5) {
    if (!this.ctx || this.activeLoops.has('ambience')) return;
    const buffer = this.buffers.get('ambience');
    if (!buffer) return;

    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const gain = this.ctx.createGain();
    const targetVol = this.defaultVolumes.ambience || 0.18;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(targetVol, now + fadeDuration);

    src.connect(gain);
    gain.connect(this.bus.amb);
    src.start(now);

    this.activeLoops.set('ambience', { src, gain });
  }

  duck(amountDb = -6, durationSec = 1.0) {
    if (!this.ctx || !this.bus.music) return;
    const now = this.ctx.currentTime;
    const factor = Math.pow(10, amountDb / 20);
    const g = this.bus.music.gain;
    g.cancelScheduledValues(now);
    g.setValueAtTime(1, now);
    g.linearRampToValueAtTime(factor, now + 0.05);
    g.linearRampToValueAtTime(1, now + durationSec);
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master && this.ctx) {
      const now = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.linearRampToValueAtTime(muted ? 0 : 1, now + 0.1);
    }
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }
}

export const sound = new SoundSystem();

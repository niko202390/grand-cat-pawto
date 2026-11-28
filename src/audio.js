// Procedural Web Audio API synthesizer for Ancient Egyptian soundscapes & cartoon SFX.
// Zero external audio assets required — works offline & on GitHub Pages cleanly.

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.masterGain = null;
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.34;
    this.masterGain.connect(this.ctx.destination);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.masterGain) {
      this.masterGain.gain.value = this.muted ? 0 : 0.34;
    }
    return this.muted;
  }

  _tone(freq, dur, type = 'triangle', vol = 0.25, delay = 0, slideTo = null) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  _noise(dur, vol = 0.2, delay = 0, filterFreq = 1200) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime + delay;
    const bufferSize = Math.floor(this.ctx.sampleRate * dur);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now);
  }

  // 10-second Egyptian Phrygian Dominant fanfare for the opening intro
  playIntroFanfare() {
    this.init();
    if (!this.ctx || this.muted) return;
    // D Phrygian Dominant: D Eb F# G A Bb C D
    const notes = [
      [293.66, 0.0, 0.7],
      [311.13, 0.7, 0.45],
      [369.99, 1.15, 0.75],
      [392.00, 1.9, 0.55],
      [440.00, 2.5, 1.0],
      [466.16, 3.6, 0.45],
      [440.00, 4.1, 0.55],
      [369.99, 4.7, 0.7],
      [311.13, 5.45, 0.5],
      [293.66, 6.0, 1.0],
      [440.00, 7.2, 0.45],
      [554.37, 7.65, 0.5],
      [587.33, 8.2, 1.4],
    ];
    for (const [f, t, d] of notes) {
      this._tone(f, d, 'sawtooth', 0.11, t);
      this._tone(f * 0.5, d + 0.1, 'triangle', 0.14, t);
    }
    // Darbuka-like low drum pulses
    for (let i = 0; i < 18; i++) {
      const t = i * 0.52;
      this._tone(i % 2 === 0 ? 115 : 165, 0.16, 'sine', 0.18, t, 48);
      if (i % 4 === 2) this._noise(0.07, 0.08, t, 2800);
    }
  }

  playSwipe(combo = 0) {
    this.init();
    this._noise(0.11, 0.24, 0, 1800 + combo * 450);
    this._tone(340 + combo * 90, 0.09, 'triangle', 0.16, 0, 140);
  }

  playSunHiss() {
    this.init();
    this._noise(0.36, 0.34, 0, 3400);
    this._tone(680, 0.38, 'sawtooth', 0.2, 0, 180);
    this._tone(440, 0.42, 'sine', 0.22, 0.03, 880);
  }

  playMeow() {
    this.init();
    this._tone(540, 0.14, 'triangle', 0.24, 0, 760);
    this._tone(760, 0.24, 'triangle', 0.22, 0.12, 430);
  }

  playHorn() {
    this.init();
    // Sacred sistrum + comic royal meow-horn
    this._tone(587.33, 0.16, 'sawtooth', 0.18, 0, 622);
    this._tone(740, 0.22, 'triangle', 0.22, 0.14, 520);
    this._noise(0.18, 0.12, 0, 5200);
  }

  playJump() {
    this.init();
    this._tone(230, 0.16, 'sine', 0.2, 0, 510);
  }

  playHit() {
    this.init();
    this._tone(160, 0.11, 'square', 0.22, 0, 65);
    this._noise(0.08, 0.2, 0, 950);
  }

  playBanish() {
    this.init();
    this._tone(320, 0.12, 'square', 0.18, 0, 620);
    this._tone(620, 0.18, 'triangle', 0.2, 0.08, 940);
    this._noise(0.14, 0.18, 0.04, 2400);
  }

  playPotSmash() {
    this.init();
    this._noise(0.16, 0.26, 0, 2600);
    this._tone(480, 0.08, 'triangle', 0.16, 0, 180);
  }

  playCoin() {
    this.init();
    this._tone(880, 0.09, 'sine', 0.2, 0);
    this._tone(1318.5, 0.16, 'sine', 0.2, 0.07);
  }

  playDamage() {
    this.init();
    this._tone(190, 0.18, 'sawtooth', 0.25, 0, 70);
  }

  playMissionPassed() {
    this.init();
    const chord = [293.66, 369.99, 440, 587.33, 739.99];
    chord.forEach((f, idx) => {
      this._tone(f, 0.65, 'triangle', 0.2, idx * 0.09);
      this._tone(f * 0.5, 0.7, 'sine', 0.14, idx * 0.09);
    });
  }

  playStunt() {
    this.init();
    this._tone(440, 0.14, 'triangle', 0.22, 0, 660);
    this._tone(660, 0.25, 'triangle', 0.22, 0.12, 880);
  }
}

export const sound = new SoundEngine();

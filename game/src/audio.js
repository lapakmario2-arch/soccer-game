// Sunset Strikers: every sound is synthesized with WebAudio, so the game ships
// no audio files and stays fully offline. Created lazily on the first user gesture.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
    } catch {
      this.ctx = null;
    }
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.5;
  }

  tone(freq, dur, type = 'sine', vol = 0.4, slideTo = null, delay = 0) {
    if (!this.ctx || this.muted) return;
    try {
      const t0 = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
      gain.gain.setValueAtTime(0, t0);
      gain.gain.linearRampToValueAtTime(vol, t0 + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    } catch { /* sound is never fatal */ }
  }

  noise(dur, vol = 0.3, filterFreq = 1200, delay = 0) {
    if (!this.ctx || this.muted) return;
    try {
      const t0 = this.ctx.currentTime + delay;
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = filterFreq;
      const gain = this.ctx.createGain();
      gain.gain.value = vol;
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      src.start(t0);
    } catch { /* sound is never fatal */ }
  }

  kick(power = 1) {
    this.tone(150, 0.09, 'sine', 0.5 * power, 55);
    this.noise(0.06, 0.25 * power, 900);
  }

  bounce() {
    this.tone(220, 0.05, 'sine', 0.15, 140);
  }

  click() {
    this.tone(660, 0.06, 'square', 0.12, 520);
  }

  whistle(blasts = 1) {
    for (let i = 0; i < blasts; i++) {
      this.tone(2350, 0.28, 'square', 0.16, 2250, i * 0.34);
      this.tone(2450, 0.28, 'square', 0.08, 2350, i * 0.34);
    }
  }

  goalCheer() {
    this.noise(1.4, 0.5, 1000);
    this.noise(1.1, 0.3, 2400, 0.1);
    this.tone(523, 0.16, 'triangle', 0.25, null, 0.05);
    this.tone(659, 0.16, 'triangle', 0.25, null, 0.2);
    this.tone(784, 0.3, 'triangle', 0.3, null, 0.35);
  }
}

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  setEnabled(flag) {
    this.enabled = Boolean(flag);
  }

  _ensureContext() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playTone(freq, duration = 0.08, type = "triangle", gainValue = 0.08) {
    const ctx = this._ensureContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);

    gain.gain.setValueAtTime(gainValue, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  }

  playGearClick() {
    this.playTone(240, 0.04, "square", 0.04);
  }

  playBrake() {
    this.playTone(140, 0.12, "sawtooth", 0.06);
  }

  playRedlineTick() {
    this.playTone(620, 0.06, "sawtooth", 0.07);
  }

  playWin() {
    this.playTone(440, 0.12, "triangle", 0.09);
    setTimeout(() => this.playTone(554, 0.12, "triangle", 0.09), 100);
    setTimeout(() => this.playTone(659, 0.24, "triangle", 0.1), 200);
  }

  playLose() {
    this.playTone(220, 0.16, "sawtooth", 0.09);
    setTimeout(() => this.playTone(165, 0.28, "sawtooth", 0.09), 140);
  }
}

export const soundEngine = new SoundEngine();

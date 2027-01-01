// Zero-dependency procedural Web Audio SFX engine (inspired by Monster-gacha)

const MUTE_KEY = "cubicle_battles_mute_v1";

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    try {
      if (typeof localStorage !== "undefined") {
        this.muted = localStorage.getItem(MUTE_KEY) === "1";
      }
    } catch {
      // ignore
    }
  }

  _ensure() {
    if (this.muted || typeof window === "undefined") return null;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!this.ctx) this.ctx = new AC();
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    try {
      if (typeof localStorage !== "undefined") {
        localStorage.setItem(MUTE_KEY, this.muted ? "1" : "0");
      }
    } catch {
      // ignore
    }
    if (!this.muted) this.tap();
    return this.muted;
  }

  _tone(freq, dur, type = "triangle", vol = 0.12, endFreq = null, delay = 0) {
    const ctx = this._ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  tap() {
    this._tone(520, 0.06, "triangle", 0.08, 360);
  }

  coin() {
    this._tone(980, 0.08, "sine", 0.11, 1320, 0);
    this._tone(1320, 0.14, "sine", 0.1, 1760, 0.06);
  }

  snap() {
    this._tone(240, 0.07, "square", 0.09, 110);
    this._tone(480, 0.05, "triangle", 0.07, 620, 0.02);
  }

  refresh() {
    this._tone(340, 0.07, "sine", 0.08, 560, 0);
    this._tone(460, 0.09, "sine", 0.08, 720, 0.05);
  }

  fire() {
    this._tone(520, 0.1, "sawtooth", 0.06, 220);
  }

  hit() {
    this._tone(150, 0.11, "sawtooth", 0.11, 55);
  }

  shield() {
    this._tone(420, 0.12, "sine", 0.08, 660);
  }

  fuse() {
    this._tone(523, 0.12, "triangle", 0.12, null, 0);
    this._tone(659, 0.12, "triangle", 0.12, null, 0.09);
    this._tone(784, 0.15, "triangle", 0.12, null, 0.18);
    this._tone(1046, 0.25, "sine", 0.13, null, 0.27);
  }

  win() {
    this._tone(523, 0.12, "triangle", 0.12, null, 0);
    this._tone(659, 0.12, "triangle", 0.12, null, 0.1);
    this._tone(784, 0.14, "triangle", 0.12, null, 0.2);
    this._tone(1046, 0.3, "triangle", 0.14, null, 0.3);
  }

  lose() {
    this._tone(340, 0.16, "sawtooth", 0.09, 260, 0);
    this._tone(240, 0.28, "sawtooth", 0.1, 130, 0.14);
  }
}

export const SFX = new SoundEngine();

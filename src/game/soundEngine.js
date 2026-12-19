/**
 * Zero-dependency 8-bit style Web Audio synthesizer.
 * The AudioContext is created lazily on the first user gesture (`unlock()`), so browsers
 * never block autoplay and unsupported environments silently no-op.
 */

const MASTER_VOLUME = 0.55;
const THROTTLE_MS = Object.freeze({
  jump: 45,
  duck: 55,
  land: 55,
});

const nowMs = () =>
  typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.noiseBuffer = null;
    this.muted = false;
    this.unlocked = false;
    this.lastPlayedAt = Object.create(null);
  }

  get supported() {
    return (
      typeof window !== 'undefined' &&
      Boolean(window.AudioContext || window.webkitAudioContext)
    );
  }

  /** Must be called from a click/tap/keydown handler. Safe to call repeatedly. */
  unlock() {
    if (!this.supported) return false;
    try {
      if (!this.ctx) {
        const AudioCtor = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AudioCtor();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : MASTER_VOLUME;
        this.master.connect(this.ctx.destination);
        this.noiseBuffer = this._createNoiseBuffer();
      }
      this.unlocked = true;
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return true;
    } catch {
      this.ctx = null;
      this.master = null;
      return false;
    }
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.master && this.ctx) {
      const target = this.muted ? 0 : MASTER_VOLUME;
      try {
        this.master.gain.cancelScheduledValues(this.ctx.currentTime);
        this.master.gain.setTargetAtTime(target, this.ctx.currentTime, 0.012);
      } catch {
        this.master.gain.value = target;
      }
    }
    return this.muted;
  }

  toggleMuted() {
    return this.setMuted(!this.muted);
  }

  suspend() {
    if (this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => {});
    }
  }

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  _createNoiseBuffer() {
    const length = Math.floor(this.ctx.sampleRate * 0.3);
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  _tone({ type = 'sine', from, to = from, start = 0, duration = 0.12, gain = 0.18 }) {
    if (!this.ctx || !this.master) return;
    const t0 = this.ctx.currentTime + start;
    const end = t0 + duration;

    const osc = this.ctx.createOscillator();
    const envelope = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(1, from), t0);
    if (to !== from) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), end);
    }

    envelope.gain.setValueAtTime(0.0001, t0);
    envelope.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t0 + 0.008);
    envelope.gain.exponentialRampToValueAtTime(0.0001, end);

    osc.connect(envelope);
    envelope.connect(this.master);
    osc.start(t0);
    osc.stop(end + 0.03);
    osc.onended = () => {
      try {
        osc.disconnect();
        envelope.disconnect();
      } catch {
        // already disconnected
      }
    };
  }

  _noise({ start = 0, duration = 0.18, gain = 0.2, freqFrom = 3000, freqTo = 500 }) {
    if (!this.ctx || !this.master || !this.noiseBuffer) return;
    const t0 = this.ctx.currentTime + start;
    const end = t0 + duration;

    const source = this.ctx.createBufferSource();
    source.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(freqFrom, t0);
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, freqTo), end);

    const envelope = this.ctx.createGain();
    envelope.gain.setValueAtTime(Math.max(0.0002, gain), t0);
    envelope.gain.exponentialRampToValueAtTime(0.0001, end);

    source.connect(filter);
    filter.connect(envelope);
    envelope.connect(this.master);
    source.start(t0);
    source.stop(end + 0.02);
    source.onended = () => {
      try {
        source.disconnect();
        filter.disconnect();
        envelope.disconnect();
      } catch {
        // already disconnected
      }
    };
  }

  play(name) {
    if (!this.ctx || !this.master || this.muted || this.ctx.state !== 'running') return;

    const throttle = THROTTLE_MS[name];
    if (throttle) {
      const now = nowMs();
      if (now - (this.lastPlayedAt[name] ?? -Infinity) < throttle) return;
      this.lastPlayedAt[name] = now;
    }

    try {
      switch (name) {
        case 'jump':
          this._tone({ type: 'triangle', from: 300, to: 640, duration: 0.14, gain: 0.24 });
          this._tone({ type: 'square', from: 150, to: 320, duration: 0.08, gain: 0.05 });
          break;

        case 'duck':
          this._tone({ type: 'square', from: 210, to: 125, duration: 0.06, gain: 0.13 });
          break;

        case 'land':
          this._tone({ type: 'sine', from: 130, to: 70, duration: 0.07, gain: 0.14 });
          break;

        case 'pickup':
          // Bright three-note chime: A5 - D6 - G6.
          this._tone({ type: 'triangle', from: 880, to: 880, start: 0, duration: 0.11, gain: 0.18 });
          this._tone({ type: 'triangle', from: 1174.7, to: 1174.7, start: 0.075, duration: 0.11, gain: 0.18 });
          this._tone({ type: 'triangle', from: 1568, to: 1568, start: 0.15, duration: 0.2, gain: 0.2 });
          break;

        case 'smash':
          this._noise({ duration: 0.2, gain: 0.28, freqFrom: 3400, freqTo: 480 });
          this._tone({ type: 'sawtooth', from: 540, to: 88, duration: 0.18, gain: 0.18 });
          this._tone({ type: 'square', from: 270, to: 60, start: 0.04, duration: 0.16, gain: 0.08 });
          break;

        case 'hit':
          // Classic game-over buzz: two detuned oscillators falling into a low growl.
          this._tone({ type: 'square', from: 170, to: 48, duration: 0.36, gain: 0.2 });
          this._tone({ type: 'sawtooth', from: 86, to: 38, duration: 0.4, gain: 0.14 });
          this._tone({ type: 'square', from: 240, to: 70, start: 0.12, duration: 0.22, gain: 0.08 });
          break;

        case 'overtime':
          // Four-note fanfare: C5 - E5 - G5 - C6.
          this._tone({ type: 'triangle', from: 523.25, to: 523.25, start: 0, duration: 0.13, gain: 0.17 });
          this._tone({ type: 'triangle', from: 659.25, to: 659.25, start: 0.1, duration: 0.13, gain: 0.17 });
          this._tone({ type: 'triangle', from: 783.99, to: 783.99, start: 0.2, duration: 0.13, gain: 0.17 });
          this._tone({ type: 'triangle', from: 1046.5, to: 1046.5, start: 0.3, duration: 0.34, gain: 0.2 });
          this._tone({ type: 'square', from: 523.25, to: 523.25, start: 0.3, duration: 0.34, gain: 0.04 });
          break;

        case 'uiStart':
          this._tone({ type: 'triangle', from: 392, to: 659.25, duration: 0.14, gain: 0.16 });
          break;

        case 'uiClick':
          this._tone({ type: 'square', from: 440, to: 440, duration: 0.035, gain: 0.06 });
          break;

        default:
          break;
      }
    } catch {
      // Audio is a progressive enhancement; never let a synth error break gameplay.
    }
  }
}

export const soundEngine = new SoundEngine();
export default soundEngine;

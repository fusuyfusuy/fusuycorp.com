// Zero-Dependency Procedural WebAudio Terminal Sound Synthesizer
// Synthesizes tactile mechanical switch clicks, retro terminal bell, and CRT sweeps

class TerminalSoundEngine {
  private ctx: AudioContext | null = null;
  private isEnabled: boolean = true;

  constructor() {
    if (typeof localStorage !== 'undefined') {
      const saved = localStorage.getItem('yusuf_terminal_sound');
      this.isEnabled = saved !== null ? saved === 'true' : true;
    }
  }

  private getAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtxClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtxClass) {
        this.ctx = new AudioCtxClass();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  get enabled(): boolean {
    return this.isEnabled;
  }

  setEnabled(val: boolean): boolean {
    this.isEnabled = val;
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('yusuf_terminal_sound', String(val));
    }
    return this.isEnabled;
  }

  toggle(): boolean {
    return this.setEnabled(!this.isEnabled);
  }

  // Tactile Mechanical Switch Click (Cherry MX Blue / Model M Style)
  playKeyClick(isSpecial = false) {
    if (!this.isEnabled) return;
    try {
      const actx = this.getAudioContext();
      if (!actx) return;

      const now = actx.currentTime;

      // 1. High-frequency click transient (noise burst)
      const bufferSize = actx.sampleRate * 0.008; // 8ms burst
      const buffer = actx.createBuffer(1, bufferSize, actx.sampleRate);
      const output = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.25));
      }

      const noise = actx.createBufferSource();
      noise.buffer = buffer;

      const filter = actx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(isSpecial ? 800 : 1800 + Math.random() * 400, now);
      filter.Q.setValueAtTime(3.0, now);

      const gain = actx.createGain();
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.008);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(actx.destination);

      noise.start(now);
      noise.stop(now + 0.008);

      // 2. Low mechanical bottom-out thud
      const osc = actx.createOscillator();
      const oscGain = actx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(isSpecial ? 120 : 220 + Math.random() * 40, now);
      osc.frequency.exponentialRampToValueAtTime(60, now + 0.015);

      oscGain.gain.setValueAtTime(0.05, now);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.015);

      osc.connect(oscGain);
      oscGain.connect(actx.destination);

      osc.start(now);
      osc.stop(now + 0.015);
    } catch {
      // Ignore audio synthesis restrictions
    }
  }

  // Retro VT100 / Terminal Bell (\a)
  playTerminalBell(isError = false) {
    if (!this.isEnabled) return;
    try {
      const actx = this.getAudioContext();
      if (!actx) return;

      const now = actx.currentTime;
      const osc = actx.createOscillator();
      const gain = actx.createGain();

      osc.type = isError ? 'sawtooth' : 'sine';
      const freq = isError ? 440 : 880;
      osc.frequency.setValueAtTime(freq, now);
      if (isError) {
        osc.frequency.setValueAtTime(330, now + 0.08);
      }

      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + (isError ? 0.22 : 0.15));

      osc.connect(gain);
      gain.connect(actx.destination);

      osc.start(now);
      osc.stop(now + (isError ? 0.22 : 0.15));
    } catch {
      // Ignore audio errors
    }
  }

  // Quake Terminal Slide Whoosh
  playSlideSound(isOpen: boolean) {
    if (!this.isEnabled) return;
    try {
      const actx = this.getAudioContext();
      if (!actx) return;

      const now = actx.currentTime;
      const osc = actx.createOscillator();
      const gain = actx.createGain();

      osc.type = 'sine';
      if (isOpen) {
        osc.frequency.setValueAtTime(140, now);
        osc.frequency.exponentialRampToValueAtTime(320, now + 0.18);
      } else {
        osc.frequency.setValueAtTime(320, now);
        osc.frequency.exponentialRampToValueAtTime(120, now + 0.18);
      }

      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

      osc.connect(gain);
      gain.connect(actx.destination);

      osc.start(now);
      osc.stop(now + 0.18);
    } catch {
      // Ignore audio errors
    }
  }
}

export const terminalSound = new TerminalSoundEngine();

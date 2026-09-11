// Zero-Dependency Procedural WebAudio Terminal Sound & Ambient Synthesizer
// Synthesizes tactile mechanical switch clicks, CRT sweeps, ambient sci-fi drones, and audio effects

import { warnOnce } from "./diagnostics.ts";

export type SwitchProfile =
  | "default"
  | "ibm-model-m"
  | "cherry-blue"
  | "sci-fi-relay"
  | "cyberdeck";
export type AmbientSoundType = "off" | "drone" | "rain" | "engine";

class TerminalSoundEngine {
  private ctx: AudioContext | null = null;
  private isEnabled: boolean = true;
  private currentSwitchProfile: SwitchProfile = "default";

  // Ambient Soundscape state
  private activeAmbientType: AmbientSoundType = "off";
  private ambientVolume: number = 0.25;
  private ambientGainNode: GainNode | null = null;
  private ambientNodes: (
    | AudioNode
    | { stop: () => void; disconnect: () => void }
  )[] = [];

  constructor() {
    if (typeof localStorage !== "undefined") {
      const saved = localStorage.getItem("yusuf_terminal_sound");
      this.isEnabled = saved === null ? true : saved === "true";

      const savedProfile = localStorage.getItem(
        "yusuf_terminal_switch_profile",
      ) as SwitchProfile;
      if (
        savedProfile &&
        [
          "default",
          "ibm-model-m",
          "cherry-blue",
          "sci-fi-relay",
          "cyberdeck",
        ].includes(savedProfile)
      ) {
        this.currentSwitchProfile = savedProfile;
      }

      const savedAmbient = localStorage.getItem(
        "yusuf_terminal_ambient_type",
      ) as AmbientSoundType;
      if (
        savedAmbient &&
        ["off", "drone", "rain", "engine"].includes(savedAmbient)
      ) {
        this.activeAmbientType = savedAmbient;
      }

      const savedVol = localStorage.getItem("yusuf_terminal_ambient_vol");
      if (savedVol !== null) {
        const v = parseFloat(savedVol);
        if (!isNaN(v) && v >= 0 && v <= 1) this.ambientVolume = v;
      }
    }
  }

  public getAudioContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      // SAFETY: `webkitAudioContext` is the legacy Safari vendor prefix for the same
      // constructor; it is undefined on modern targets, hence the optional member.
      const AudioCtxClass =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtxClass) {
        this.ctx = new AudioCtxClass();
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  get enabled(): boolean {
    return this.isEnabled;
  }

  setEnabled(val: boolean): boolean {
    this.isEnabled = val;
    if (typeof localStorage !== "undefined") {
      localStorage.setItem("yusuf_terminal_sound", String(val));
    }
    if (!val) {
      this.stopAmbient();
    } else if (this.activeAmbientType !== "off") {
      this.startAmbient(this.activeAmbientType);
    }
    return this.isEnabled;
  }

  toggle(): boolean {
    return this.setEnabled(!this.isEnabled);
  }

  get switchProfile(): SwitchProfile {
    return this.currentSwitchProfile;
  }

  setSwitchProfile(profile: SwitchProfile): SwitchProfile {
    if (
      [
        "default",
        "ibm-model-m",
        "cherry-blue",
        "sci-fi-relay",
        "cyberdeck",
      ].includes(profile)
    ) {
      this.currentSwitchProfile = profile;
      if (typeof localStorage !== "undefined") {
        localStorage.setItem("yusuf_terminal_switch_profile", profile);
      }
    }
    return this.currentSwitchProfile;
  }

  // --- AMBIENT SOUNDSCAPE SYNTHESIZER ---

  get ambientType(): AmbientSoundType {
    return this.activeAmbientType;
  }

  get volume(): number {
    return Math.round(this.ambientVolume * 100);
  }

  setAmbientVolume(percent: number): number {
    const clamped = Math.max(0, Math.min(100, percent)) / 100;
    this.ambientVolume = clamped;
    if (typeof localStorage !== "undefined") {
      localStorage.setItem("yusuf_terminal_ambient_vol", String(clamped));
    }
    if (this.ambientGainNode && this.ctx) {
      this.ambientGainNode.gain.setValueAtTime(
        this.ambientVolume,
        this.ctx.currentTime,
      );
    }
    return Math.round(this.ambientVolume * 100);
  }

  setAmbient(type: AmbientSoundType): AmbientSoundType {
    this.activeAmbientType = type;
    if (typeof localStorage !== "undefined") {
      localStorage.setItem("yusuf_terminal_ambient_type", type);
    }
    if (type === "off" || !this.isEnabled) {
      this.stopAmbient();
    } else {
      this.startAmbient(type);
    }
    return this.activeAmbientType;
  }

  private stopAmbient() {
    for (const node of this.ambientNodes) {
      try {
        if ("stop" in node && typeof node.stop === "function") node.stop();
        if ("disconnect" in node && typeof node.disconnect === "function")
          node.disconnect();
      } catch (err) {
        warnOnce("sound:ambient-stop", err);
      }
    }
    this.ambientNodes = [];
    if (this.ambientGainNode) {
      try {
        this.ambientGainNode.disconnect();
      } catch (err) {
        warnOnce("sound:ambient-gain-stop", err);
      }
      this.ambientGainNode = null;
    }
  }

  private startAmbient(type: AmbientSoundType) {
    this.stopAmbient();
    if (!this.isEnabled || type === "off") return;

    try {
      const actx = this.getAudioContext();
      if (!actx) return;

      const masterGain = actx.createGain();
      masterGain.gain.setValueAtTime(0, actx.currentTime);
      masterGain.gain.linearRampToValueAtTime(
        this.ambientVolume,
        actx.currentTime + 1.5,
      );
      masterGain.connect(actx.destination);
      this.ambientGainNode = masterGain;

      if (type === "drone") {
        // Deep Sprawl / Blade Runner Sub-Bass Generative Drone
        const osc1 = actx.createOscillator();
        const osc2 = actx.createOscillator();
        const filter = actx.createBiquadFilter();
        const lfo = actx.createOscillator();
        const lfoGain = actx.createGain();

        osc1.type = "sawtooth";
        osc1.frequency.setValueAtTime(55, actx.currentTime); // A1 note

        osc2.type = "sine";
        osc2.frequency.setValueAtTime(55.35, actx.currentTime); // Detuned sub-beat

        filter.type = "lowpass";
        filter.frequency.setValueAtTime(140, actx.currentTime);
        filter.Q.setValueAtTime(4.0, actx.currentTime);

        // LFO cutoff modulation
        lfo.frequency.setValueAtTime(0.08, actx.currentTime);
        lfoGain.gain.setValueAtTime(60, actx.currentTime);
        lfo.connect(lfoGain);
        lfoGain.connect(filter.frequency);

        osc1.connect(filter);
        osc2.connect(filter);
        filter.connect(masterGain);

        osc1.start();
        osc2.start();
        lfo.start();

        this.ambientNodes.push(osc1, osc2, filter, lfo, lfoGain, masterGain);
      } else if (type === "rain") {
        // Cyberpunk Rain & Brownian Tape Hiss Generator
        const bufferSize = 2 * actx.sampleRate;
        const noiseBuffer = actx.createBuffer(1, bufferSize, actx.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        let lastOut = 0.0;
        for (let i = 0; i < bufferSize; i++) {
          const white = Math.random() * 2 - 1;
          output[i] = (lastOut + 0.02 * white) / 1.02;
          lastOut = output[i];
          output[i] *= 3.5; // Gain compensation
        }

        const whiteNoise = actx.createBufferSource();
        whiteNoise.buffer = noiseBuffer;
        whiteNoise.loop = true;

        const filter = actx.createBiquadFilter();
        filter.type = "bandpass";
        filter.frequency.setValueAtTime(950, actx.currentTime);
        filter.Q.setValueAtTime(0.8, actx.currentTime);

        whiteNoise.connect(filter);
        filter.connect(masterGain);
        whiteNoise.start();

        this.ambientNodes.push(whiteNoise, filter, masterGain);
      } else if (type === "engine") {
        // Starship Warp Engine / Reactor Hum
        const osc1 = actx.createOscillator();
        const osc2 = actx.createOscillator();
        const tremolo = actx.createOscillator();
        const tremoloGain = actx.createGain();
        const filter = actx.createBiquadFilter();

        osc1.type = "triangle";
        osc1.frequency.setValueAtTime(44, actx.currentTime);

        osc2.type = "sawtooth";
        osc2.frequency.setValueAtTime(88, actx.currentTime);

        filter.type = "lowpass";
        filter.frequency.setValueAtTime(120, actx.currentTime);
        filter.Q.setValueAtTime(2.0, actx.currentTime);

        tremolo.frequency.setValueAtTime(3.5, actx.currentTime);
        tremoloGain.gain.setValueAtTime(0.3, actx.currentTime);
        tremolo.connect(tremoloGain.gain);

        osc1.connect(filter);
        osc2.connect(filter);
        filter.connect(tremoloGain);
        tremoloGain.connect(masterGain);

        osc1.start();
        osc2.start();
        tremolo.start();

        this.ambientNodes.push(
          osc1,
          osc2,
          tremolo,
          tremoloGain,
          filter,
          masterGain,
        );
      }
    } catch (err) {
      warnOnce("sound:ambient-start", err);
    }
  }

  // --- KEYSTROKE SOUND SYNTHESIS BY PROFILE ---

  playKeyClick(isSpecial = false) {
    if (!this.isEnabled) return;
    try {
      const actx = this.getAudioContext();
      if (!actx) return;

      const now = actx.currentTime;
      const profile = this.currentSwitchProfile;

      if (profile === "ibm-model-m") {
        // Heavy Buckling Spring + Metal Housing Resonance
        const bufferSize = Math.floor(actx.sampleRate * 0.012);
        const buffer = actx.createBuffer(1, bufferSize, actx.sampleRate);
        const out = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          out[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.2));
        }

        const noise = actx.createBufferSource();
        noise.buffer = buffer;

        const filter = actx.createBiquadFilter();
        filter.type = "bandpass";
        filter.frequency.setValueAtTime(
          isSpecial ? 1200 : 2600 + Math.random() * 300,
          now,
        );
        filter.Q.setValueAtTime(4.5, now);

        const gain = actx.createGain();
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.012);

        // Spring ping ring
        const spring = actx.createOscillator();
        const springGain = actx.createGain();
        spring.type = "sine";
        spring.frequency.setValueAtTime(
          isSpecial ? 520 : 740 + Math.random() * 80,
          now,
        );
        springGain.gain.setValueAtTime(0.04, now);
        springGain.gain.exponentialRampToValueAtTime(0.001, now + 0.025);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(actx.destination);

        spring.connect(springGain);
        springGain.connect(actx.destination);

        noise.start(now);
        noise.stop(now + 0.012);
        spring.start(now);
        spring.stop(now + 0.025);
      } else if (profile === "sci-fi-relay") {
        // High-tech Electromagnetic Reed Relay Chirp
        const osc = actx.createOscillator();
        const gain = actx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(
          isSpecial ? 680 : 1100 + Math.random() * 120,
          now,
        );
        osc.frequency.exponentialRampToValueAtTime(
          isSpecial ? 340 : 550,
          now + 0.01,
        );

        gain.gain.setValueAtTime(0.07, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.01);

        osc.connect(gain);
        gain.connect(actx.destination);
        osc.start(now);
        osc.stop(now + 0.01);
      } else if (profile === "cyberdeck") {
        // Low-profile Hydraulic Thud & Sub-bass Click
        const osc = actx.createOscillator();
        const gain = actx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(isSpecial ? 180 : 280, now);
        osc.frequency.exponentialRampToValueAtTime(45, now + 0.02);

        gain.gain.setValueAtTime(0.09, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.02);

        osc.connect(gain);
        gain.connect(actx.destination);
        osc.start(now);
        osc.stop(now + 0.02);
      } else {
        // Default & Cherry MX Blue Crisp Click
        const bufferSize = Math.floor(actx.sampleRate * 0.008);
        const buffer = actx.createBuffer(1, bufferSize, actx.sampleRate);
        const output = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          output[i] =
            (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.25));
        }

        const noise = actx.createBufferSource();
        noise.buffer = buffer;

        const filter = actx.createBiquadFilter();
        filter.type = "bandpass";
        filter.frequency.setValueAtTime(
          isSpecial ? 800 : 1800 + Math.random() * 400,
          now,
        );
        filter.Q.setValueAtTime(3.0, now);

        const gain = actx.createGain();
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.008);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(actx.destination);

        noise.start(now);
        noise.stop(now + 0.008);

        const osc = actx.createOscillator();
        const oscGain = actx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(
          isSpecial ? 120 : 220 + Math.random() * 40,
          now,
        );
        osc.frequency.exponentialRampToValueAtTime(60, now + 0.015);

        oscGain.gain.setValueAtTime(0.05, now);
        oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.015);

        osc.connect(oscGain);
        oscGain.connect(actx.destination);

        osc.start(now);
        osc.stop(now + 0.015);
      }
    } catch (err) {
      // Expected when synthesis is blocked before a user gesture.
      warnOnce("sound:key-click", err);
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

      osc.type = isError ? "sawtooth" : "sine";
      const freq = isError ? 440 : 880;
      osc.frequency.setValueAtTime(freq, now);
      if (isError) {
        osc.frequency.setValueAtTime(330, now + 0.08);
      }

      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(
        0.001,
        now + (isError ? 0.22 : 0.15),
      );

      osc.connect(gain);
      gain.connect(actx.destination);

      osc.start(now);
      osc.stop(now + (isError ? 0.22 : 0.15));
    } catch (err) {
      warnOnce("sound:terminal-bell", err);
    }
  }

  // Quake Terminal Slide & Degauss Boot Sound
  playSlideSound(isOpen: boolean) {
    if (!this.isEnabled) return;
    try {
      const actx = this.getAudioContext();
      if (!actx) return;

      const now = actx.currentTime;

      if (isOpen) {
        // Sub-bass Degauss Thump
        const degauss = actx.createOscillator();
        const degaussGain = actx.createGain();
        degauss.type = "sine";
        degauss.frequency.setValueAtTime(110, now);
        degauss.frequency.exponentialRampToValueAtTime(28, now + 0.25);

        degaussGain.gain.setValueAtTime(0.15, now);
        degaussGain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

        degauss.connect(degaussGain);
        degaussGain.connect(actx.destination);
        degauss.start(now);
        degauss.stop(now + 0.25);

        // High-voltage Flyback Transformer Whine Sweep
        const whine = actx.createOscillator();
        const whineGain = actx.createGain();
        whine.type = "sawtooth";
        whine.frequency.setValueAtTime(3800, now);
        whine.frequency.exponentialRampToValueAtTime(11500, now + 0.18);

        whineGain.gain.setValueAtTime(0.02, now);
        whineGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);

        whine.connect(whineGain);
        whineGain.connect(actx.destination);
        whine.start(now);
        whine.stop(now + 0.18);
      } else {
        // Quick Power-down Swoosh
        const osc = actx.createOscillator();
        const gain = actx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(420, now);
        osc.frequency.exponentialRampToValueAtTime(80, now + 0.15);

        gain.gain.setValueAtTime(0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

        osc.connect(gain);
        gain.connect(actx.destination);
        osc.start(now);
        osc.stop(now + 0.15);
      }
    } catch (err) {
      warnOnce("sound:slide", err);
    }
  }

  // Analog Glitch Burst
  playGlitch() {
    if (!this.isEnabled) return;
    try {
      const actx = this.getAudioContext();
      if (!actx) return;

      const now = actx.currentTime;
      const bufferSize = Math.floor(actx.sampleRate * 0.08);
      const buffer = actx.createBuffer(1, bufferSize, actx.sampleRate);
      const out = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        out[i] = (Math.random() * 2 - 1) * (i % 200 < 50 ? 1 : -0.5);
      }

      const src = actx.createBufferSource();
      src.buffer = buffer;

      const filter = actx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(1400, now);
      filter.Q.setValueAtTime(2.0, now);

      const gain = actx.createGain();
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(actx.destination);

      src.start(now);
      src.stop(now + 0.08);
    } catch (err) {
      warnOnce("sound:glitch", err);
    }
  }
}

export const terminalSound = new TerminalSoundEngine();

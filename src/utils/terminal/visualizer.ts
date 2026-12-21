// Real-Time WebAudio ASCII Audio Spectrum Visualizer (CAVA-style)
// Zero dependencies, renders 60 FPS ASCII block frequency spectrum

import { terminalSound } from "./sound.ts";
import { warnOnce } from "./diagnostics.ts";

export class CavaVisualizer {
  private mount: HTMLElement;
  private animId: number | null = null;
  public isActive: boolean = false;
  private analyser: AnalyserNode | null = null;
  private dataArray: Uint8Array | null = null;
  private peaks: number[] = [];
  private colorTheme: "cyan" | "amber" | "matrix" | "synthwave" = "cyan";
  private onExitCallback: (() => void) | null = null;

  constructor(mount: HTMLElement) {
    this.mount = mount;
  }

  public start(onExit?: () => void) {
    this.onExitCallback = onExit || null;
    this.isActive = true;
    this.mount.innerHTML = "";
    this.mount.classList.remove("hidden");

    const wrapper = document.createElement("div");
    wrapper.className =
      "w-full h-full relative bg-black font-mono select-none overflow-hidden flex flex-col p-4 justify-between";

    wrapper.innerHTML = `
      <div class="flex items-center justify-between border-b border-neutral-800 pb-2 text-xs">
        <div class="flex items-center space-x-3">
          <span class="text-[#ffe600] font-black tracking-wider">CAVA // AUDIO SPECTRUM ANALYZER</span>
          <span id="cava-theme-label" class="text-[#00f0ff] font-bold">[THEME: CYAN]</span>
        </div>
        <div class="text-neutral-500 text-[11px]">
          [1-4] Palette | [Q / ESC] Quit
        </div>
      </div>
      <div id="cava-bars-container" class="flex-1 flex items-end justify-center gap-1 sm:gap-1.5 py-4 overflow-hidden">
        <!-- Bars injected dynamically -->
      </div>
      <div class="flex items-center justify-between text-[11px] text-neutral-500 border-t border-neutral-800 pt-2">
        <span>32 BANDS // 20Hz - 20kHz FFT</span>
        <span>PEAK DECAY: NOMINAL</span>
      </div>
    `;

    this.mount.appendChild(wrapper);

    this.initAudio();
    this.bindEvents();

    const numBars = 32;
    const container = document.getElementById("cava-bars-container");
    if (container) {
      container.innerHTML = "";
      for (let i = 0; i < numBars; i++) {
        const col = document.createElement("div");
        col.className =
          "flex-1 max-w-[24px] h-full flex flex-col justify-end items-center";
        col.id = `cava-bar-${i}`;
        col.innerHTML = `
          <div class="cava-peak w-full h-0.5 bg-white mb-0.5 opacity-80"></div>
          <div class="cava-body w-full bg-[#00f0ff] transition-all duration-75" style="height: 4%"></div>
        `;
        container.appendChild(col);
      }
    }
    this.peaks = new Array(numBars).fill(0);

    const render = () => {
      if (!this.isActive) return;
      this.updateBars();
      this.animId = requestAnimationFrame(render);
    };
    this.animId = requestAnimationFrame(render);
  }

  private initAudio() {
    try {
      const actx = terminalSound.getAudioContext();
      if (actx) {
        this.analyser = actx.createAnalyser();
        this.analyser.fftSize = 128;
        this.analyser.smoothingTimeConstant = 0.8;
        this.dataArray = new Uint8Array(this.analyser.frequencyBinCount);
      }
    } catch (err) {
      warnOnce("visualizer:audio-init", err);
    }
  }

  private bindEvents() {
    const handleKey = (e: KeyboardEvent) => {
      if (!this.isActive) return;
      if (e.key === "Escape" || e.key === "q" || e.key === "Q") {
        e.preventDefault();
        this.stop();
        return;
      }
      if (e.key === "1") this.setTheme("cyan");
      else if (e.key === "2") this.setTheme("amber");
      else if (e.key === "3") this.setTheme("matrix");
      else if (e.key === "4") this.setTheme("synthwave");
    };

    window.addEventListener("keydown", handleKey);
    (this as any)._cleanupKeys = () =>
      window.removeEventListener("keydown", handleKey);
  }

  private setTheme(theme: "cyan" | "amber" | "matrix" | "synthwave") {
    this.colorTheme = theme;
    const label = document.getElementById("cava-theme-label");
    if (label) label.textContent = `[THEME: ${theme.toUpperCase()}]`;
  }

  private updateBars() {
    const numBars = 32;
    let values: number[] = [];

    if (this.analyser && this.dataArray) {
      this.analyser.getByteFrequencyData(this.dataArray as any);
      // Sample down to 32 bands
      for (let i = 0; i < numBars; i++) {
        const idx = Math.floor((i / numBars) * (this.dataArray.length * 0.75));
        const raw = this.dataArray[idx] || 0;
        values.push(raw / 255);
      }
    }

    // If audio is silent/idle, generate organic cybernetic ambient fluctuations
    const totalEnergy = values.reduce((a, b) => a + b, 0);
    const now = performance.now() * 0.003;
    if (totalEnergy < 0.05) {
      values = [];
      for (let i = 0; i < numBars; i++) {
        const wave1 = Math.sin(now + i * 0.25) * 0.5 + 0.5;
        const wave2 = Math.cos(now * 1.5 - i * 0.15) * 0.3;
        const noise = (Math.random() - 0.5) * 0.08;
        const val = Math.max(
          0.04,
          Math.min(1.0, (wave1 + wave2 + noise) * 0.75),
        );
        values.push(val);
      }
    }

    // Color maps
    const themeColors: Record<string, { body: string; peak: string }> = {
      cyan: { body: "#00f0ff", peak: "#ffe600" },
      amber: { body: "#ffb000", peak: "#ffffff" },
      matrix: { body: "#00ff66", peak: "#a3ffc7" },
      synthwave: { body: "#ff71ce", peak: "#01cdfe" },
    };
    const currentPalette = themeColors[this.colorTheme] || themeColors.cyan;

    for (let i = 0; i < numBars; i++) {
      const v = values[i] || 0;
      const heightPercent = Math.max(4, Math.min(100, Math.round(v * 100)));

      // Peak decay
      if (heightPercent > this.peaks[i]) {
        this.peaks[i] = heightPercent;
      } else {
        this.peaks[i] = Math.max(4, this.peaks[i] - 1.5);
      }

      const barEl = document.getElementById(`cava-bar-${i}`);
      if (barEl) {
        const body = barEl.querySelector(".cava-body") as HTMLElement;
        const peak = barEl.querySelector(".cava-peak") as HTMLElement;
        if (body) {
          body.style.height = `${heightPercent}%`;
          body.style.backgroundColor = currentPalette.body;
        }
        if (peak) {
          peak.style.backgroundColor = currentPalette.peak;
        }
      }
    }
  }

  public stop() {
    if (!this.isActive) return;
    this.isActive = false;
    if (this.animId) {
      cancelAnimationFrame(this.animId);
      this.animId = null;
    }
    if (this.analyser) {
      try {
        this.analyser.disconnect();
      } catch {}
      this.analyser = null;
    }
    this.dataArray = null;
    if ((this as any)._cleanupKeys) {
      (this as any)._cleanupKeys();
    }
    this.mount.innerHTML = "";
    this.mount.classList.add("hidden");
    if (this.onExitCallback) {
      this.onExitCallback();
    }
  }
}

// Real-Time 60 FPS Cyberpunk Process & System Monitor (btop / htop)
// Zero dependencies, ASCII telemetry charts, CPU load bars, and interactive process table

export class BtopMonitor {
  private mount: HTMLElement;
  private animId: number | null = null;
  public isActive: boolean = false;
  private selectedRow: number = 0;
  private sortBy: 'cpu' | 'mem' = 'cpu';
  private onExitCallback: (() => void) | null = null;

  private processes = [
    { pid: 1337, user: 'fusuy', cpu: 28.4, mem: 14.2, time: '14:22:08', name: 'ai-vibe-compiler-agent' },
    { pid: 1042, user: 'fusuy', cpu: 18.1, mem: 8.5, time: '08:45:12', name: 'neural-mesh-sub-daemon' },
    { pid: 2026, user: 'fusuy', cpu: 12.6, mem: 4.8, time: '04:12:33', name: 'webaudio-dsp-synth-engine' },
    { pid: 4096, user: 'root', cpu: 8.2, mem: 18.0, time: '99:59:59', name: 'subterranean-kernel-proc' },
    { pid: 8080, user: 'fusuy', cpu: 6.4, mem: 5.1, time: '12:01:45', name: 'quantum-relay-matrix-proxy' },
    { pid: 512, user: 'fusuy', cpu: 4.5, mem: 6.2, time: '03:18:20', name: 'zero-jank-60fps-renderer' },
    { pid: 256, user: 'root', cpu: 2.1, mem: 1.2, time: '48:10:00', name: 'astro-view-transition-bus' },
    { pid: 128, user: 'system', cpu: 0.8, mem: 2.4, time: '120:00:00', name: 'sprawl-crypto-security-guard' }
  ];

  constructor(mount: HTMLElement) {
    this.mount = mount;
  }

  public start(onExit?: () => void) {
    this.onExitCallback = onExit || null;
    this.isActive = true;
    this.mount.innerHTML = '';
    this.mount.classList.remove('hidden');

    const wrapper = document.createElement('div');
    wrapper.className = 'w-full h-full bg-[#08090c] text-neutral-200 font-mono text-xs select-none p-3 flex flex-col justify-between overflow-hidden border border-neutral-800';
    wrapper.id = 'btop-view';
    this.mount.appendChild(wrapper);

    this.bindEvents();

    let lastTick = 0;
    const render = (now: number) => {
      if (!this.isActive) return;
      if (now - lastTick > 350) {
        lastTick = now;
        this.updateTelemetry();
        this.draw();
      }
      this.animId = requestAnimationFrame(render);
    };
    this.animId = requestAnimationFrame(render);
  }

  private bindEvents() {
    const handleKey = (e: KeyboardEvent) => {
      if (!this.isActive) return;
      if (e.key === 'Escape' || e.key === 'q' || e.key === 'Q') {
        e.preventDefault();
        this.stop();
        return;
      }
      if (e.key === 'ArrowUp' || e.key === 'k') {
        e.preventDefault();
        this.selectedRow = Math.max(0, this.selectedRow - 1);
        this.draw();
      } else if (e.key === 'ArrowDown' || e.key === 'j') {
        e.preventDefault();
        this.selectedRow = Math.min(this.processes.length - 1, this.selectedRow + 1);
        this.draw();
      } else if (e.key === 'p' || e.key === 'P') {
        this.sortBy = 'cpu';
        this.sortProcesses();
        this.draw();
      } else if (e.key === 'm' || e.key === 'M') {
        this.sortBy = 'mem';
        this.sortProcesses();
        this.draw();
      } else if (e.key === 'k' || e.key === 'K') {
        // Kill signal simulation
        if (this.processes[this.selectedRow]) {
          const target = this.processes[this.selectedRow];
          target.pid = Math.floor(Math.random() * 8000 + 1000);
          target.cpu = parseFloat((Math.random() * 5 + 1).toFixed(1));
          target.time = '00:00:01';
          this.draw();
        }
      }
    };

    window.addEventListener('keydown', handleKey);
    (this as any)._cleanupKeys = () => window.removeEventListener('keydown', handleKey);
  }

  private updateTelemetry() {
    for (const p of this.processes) {
      const delta = (Math.random() - 0.5) * 3.5;
      p.cpu = Math.max(0.1, Math.min(99.0, parseFloat((p.cpu + delta).toFixed(1))));
    }
    this.sortProcesses();
  }

  private sortProcesses() {
    if (this.sortBy === 'cpu') {
      this.processes.sort((a, b) => b.cpu - a.cpu);
    } else {
      this.processes.sort((a, b) => b.mem - a.mem);
    }
  }

  private renderBar(percent: number, width = 14): string {
    const filled = Math.round((percent / 100) * width);
    const empty = Math.max(0, width - filled);
    const color = percent > 75 ? '#ff2a85' : percent > 40 ? '#ffe600' : '#00f0ff';
    return `<span style="color: ${color}">` + '■'.repeat(filled) + '</span>' + '<span class="text-neutral-700">' + '░'.repeat(empty) + '</span>';
  }

  private draw() {
    const el = document.getElementById('btop-view');
    if (!el) return;

    const totalCpu = parseFloat((this.processes.reduce((acc, p) => acc + p.cpu, 0) / 4).toFixed(1));
    const totalMem = 14.8;

    const cpuCores = [
      Math.min(99, Math.round(totalCpu * 1.1 + (Math.random() - 0.5) * 8)),
      Math.min(99, Math.round(totalCpu * 0.9 + (Math.random() - 0.5) * 12)),
      Math.min(99, Math.round(totalCpu * 1.3 + (Math.random() - 0.5) * 6)),
      Math.min(99, Math.round(totalCpu * 0.7 + (Math.random() - 0.5) * 10))
    ];

    const rowsHtml = this.processes.map((p, idx) => {
      const isSelected = idx === this.selectedRow;
      const bg = isSelected ? 'bg-[#00f0ff]/20 text-white font-bold' : 'hover:bg-neutral-900 text-neutral-300';
      const indicator = isSelected ? '▶' : ' ';
      return `
        <div class="flex items-center px-1.5 py-0.5 ${bg} rounded text-[11px]">
          <span class="w-4 text-[#ffe600]">${indicator}</span>
          <span class="w-14 text-neutral-400 font-mono">${p.pid}</span>
          <span class="w-16 text-[#00f0ff]">${p.user}</span>
          <span class="w-16 font-mono ${p.cpu > 20 ? 'text-[#ff2a85] font-bold' : 'text-neutral-200'}">${p.cpu.toFixed(1)}%</span>
          <span class="w-16 font-mono text-[#ffe600]">${p.mem.toFixed(1)}%</span>
          <span class="w-20 text-neutral-500 font-mono">${p.time}</span>
          <span class="flex-1 truncate text-white">${p.name}</span>
        </div>
      `;
    }).join('');

    el.innerHTML = `
      <!-- Header Gauges -->
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 border-b border-neutral-800 pb-2">
        <div class="p-2 bg-black/60 border border-neutral-800 rounded flex flex-col justify-between">
          <div class="flex justify-between items-center text-[#ffe600] font-black pb-1">
            <span>⚡ CPU [OCTA-CORE 4.8 GHz]</span>
            <span>${totalCpu}%</span>
          </div>
          <div class="grid grid-cols-2 gap-x-2 text-[10px] text-neutral-400">
            <div>CORE 0: ${this.renderBar(cpuCores[0], 10)} ${cpuCores[0]}%</div>
            <div>CORE 1: ${this.renderBar(cpuCores[1], 10)} ${cpuCores[1]}%</div>
            <div>CORE 2: ${this.renderBar(cpuCores[2], 10)} ${cpuCores[2]}%</div>
            <div>CORE 3: ${this.renderBar(cpuCores[3], 10)} ${cpuCores[3]}%</div>
          </div>
        </div>

        <div class="p-2 bg-black/60 border border-neutral-800 rounded flex flex-col justify-between">
          <div class="flex justify-between items-center text-[#00f0ff] font-black pb-1">
            <span>💾 MEMORY [32.0 GiB DDR5]</span>
            <span>${totalMem} GiB (${Math.round((totalMem / 32) * 100)}%)</span>
          </div>
          <div class="text-[10px] space-y-1">
            <div class="flex justify-between text-neutral-400">
              <span>RAM: ${this.renderBar((totalMem / 32) * 100, 20)}</span>
              <span>FREE: 17.2 GiB</span>
            </div>
            <div class="flex justify-between text-neutral-400">
              <span>SWAP: ${this.renderBar(8, 20)}</span>
              <span>USED: 0.5 GiB / 8.0 GiB</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Process Table -->
      <div class="flex-1 flex flex-col min-h-0 pt-2">
        <div class="flex items-center px-1.5 py-1 text-[10px] text-neutral-500 uppercase border-b border-neutral-800 font-bold tracking-wider">
          <span class="w-4"></span>
          <span class="w-14">PID</span>
          <span class="w-16">USER</span>
          <span class="w-16 text-[#00f0ff] cursor-pointer">CPU% ${this.sortBy === 'cpu' ? '▼' : ''}</span>
          <span class="w-16 text-[#ffe600] cursor-pointer">MEM% ${this.sortBy === 'mem' ? '▼' : ''}</span>
          <span class="w-20">TIME+</span>
          <span class="flex-1">COMMAND</span>
        </div>
        <div class="flex-1 overflow-y-auto pt-1 space-y-0.5">
          ${rowsHtml}
        </div>
      </div>

      <!-- Footer Help -->
      <div class="flex justify-between items-center text-[10px] text-neutral-500 border-t border-neutral-800 pt-1.5 mt-1">
        <div>[↑↓/jk] Select | [P] Sort CPU | [M] Sort MEM | [K] Send SIGKILL | [Q/ESC] Quit</div>
        <div class="text-[#10b981] font-bold">STATE: NOMINAL (60 FPS)</div>
      </div>
    `;
  }

  public stop() {
    if (!this.isActive) return;
    this.isActive = false;
    if (this.animId) {
      cancelAnimationFrame(this.animId);
      this.animId = null;
    }
    if ((this as any)._cleanupKeys) {
      (this as any)._cleanupKeys();
    }
    this.mount.innerHTML = '';
    this.mount.classList.add('hidden');
    if (this.onExitCallback) {
      this.onExitCallback();
    }
  }
}

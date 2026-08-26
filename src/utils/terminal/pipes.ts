// Animated ASCII Pipes Screensaver for Quake Terminal
// Inspired by classic Unix pipes.sh

export class PipesGame {
  private mountEl: HTMLElement;
  private timer: number | null = null;
  private canvasEl: HTMLElement | null = null;
  private keyListener: ((e: KeyboardEvent) => void) | null = null;
  isActive: boolean = false;
  private width: number = 60;
  private height: number = 18;
  private grid: string[] = [];
  private colorGrid: string[] = [];

  private pipes: Array<{
    x: number;
    y: number;
    dir: number; // 0: up, 1: right, 2: down, 3: left
    color: string;
  }> = [];

  private colors = [
    '#00f0ff', // cyan
    '#ffe600', // yellow
    '#ff2a85', // pink
    '#10b981', // green
    '#a78bfa', // purple
    '#38bdf8'  // blue
  ];

  // Box drawing characters: [fromDir][toDir]
  // 0: up, 1: right, 2: down, 3: left
  private pipeChars: Record<string, string> = {
    '0,0': '│',
    '2,2': '│',
    '1,1': '─',
    '3,3': '─',
    '0,1': '┌',
    '3,2': '┌',
    '0,3': '┐',
    '1,2': '┐',
    '2,1': '└',
    '3,0': '└',
    '2,3': '┘',
    '1,0': '┘'
  };

  constructor(mountEl: HTMLElement) {
    this.mountEl = mountEl;
  }

  start() {
    this.stop();
    this.isActive = true;
    this.mountEl.innerHTML = '';

    const container = document.createElement('div');
    container.className = 'p-3 bg-black border-2 border-[#00f0ff] font-mono text-[11px] leading-tight my-2 shadow-[4px_4px_0px_0px_#000] relative';
    
    const header = document.createElement('div');
    header.className = 'flex justify-between items-center text-xs text-[#ffe600] font-bold border-b border-neutral-800 pb-1 mb-2';
    header.innerHTML = '<span>🌊 PIPES.SH // VIRTUAL CRT SCREENSAVER</span><span class="text-neutral-400 text-[10px]">[ Press ESC or Q to Exit ]</span>';
    container.appendChild(header);

    const pre = document.createElement('pre');
    pre.className = 'font-mono text-[11px] leading-none overflow-hidden select-none bg-neutral-950 p-2 border border-neutral-800';
    pre.style.whiteSpace = 'pre';
    pre.style.lineHeight = '12px';
    container.appendChild(pre);
    this.canvasEl = pre;

    this.mountEl.appendChild(container);

    // Initialize blank grid
    const total = this.width * this.height;
    this.grid = new Array(total).fill(' ');
    this.colorGrid = new Array(total).fill('');

    // Spawn 4 simultaneous pipes
    this.pipes = [];
    for (let i = 0; i < 4; i++) {
      this.pipes.push({
        x: Math.floor(Math.random() * this.width),
        y: Math.floor(Math.random() * this.height),
        dir: Math.floor(Math.random() * 4),
        color: this.colors[i % this.colors.length]
      });
    }

    this.render();

    if (typeof window !== 'undefined') {
      this.timer = window.setInterval(() => {
        this.step();
      }, 60);

      this.keyListener = (e: KeyboardEvent) => {
        if (!this.isActive) return;
        if (e.key === 'Escape' || e.key === 'q' || e.key === 'Q') {
          e.preventDefault();
          this.stop();
        }
      };
      window.addEventListener('keydown', this.keyListener);
    }
  }

  private step() {
    if (!this.isActive) return;

    for (const pipe of this.pipes) {
      const oldDir = pipe.dir;
      const turnProb = Math.random();

      // 25% chance to turn left or right
      if (turnProb < 0.25) {
        pipe.dir = (pipe.dir + 3) % 4; // Turn left
      } else if (turnProb < 0.5) {
        pipe.dir = (pipe.dir + 1) % 4; // Turn right
      }

      const charKey = `${oldDir},${pipe.dir}`;
      const char = this.pipeChars[charKey] || '+';

      const idx = pipe.y * this.width + pipe.x;
      this.grid[idx] = char;
      this.colorGrid[idx] = pipe.color;

      // Advance in current direction
      switch (pipe.dir) {
        case 0: pipe.y--; break; // Up
        case 1: pipe.x++; break; // Right
        case 2: pipe.y++; break; // Down
        case 3: pipe.x--; break; // Left
      }

      // Toroidal wrap around edges
      if (pipe.x < 0) pipe.x = this.width - 1;
      if (pipe.x >= this.width) pipe.x = 0;
      if (pipe.y < 0) pipe.y = this.height - 1;
      if (pipe.y >= this.height) pipe.y = 0;
    }

    this.render();
  }

  private render() {
    if (!this.canvasEl) return;

    let html = '';
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        const idx = y * this.width + x;
        const char = this.grid[idx] || ' ';
        const color = this.colorGrid[idx];
        if (color && char !== ' ') {
          html += `<span style="color: ${color}; font-weight: bold;">${char}</span>`;
        } else {
          html += ' ';
        }
      }
      html += '\n';
    }
    this.canvasEl.innerHTML = html;
  }

  stop() {
    this.isActive = false;
    if (this.timer) {
      if (typeof window !== 'undefined') clearInterval(this.timer);
      this.timer = null;
    }
    if (this.keyListener) {
      if (typeof window !== 'undefined') window.removeEventListener('keydown', this.keyListener);
      this.keyListener = null;
    }
    this.mountEl.innerHTML = '';
  }
}

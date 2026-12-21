// Interactive 60 FPS 3D Parallax ASCII Starfield & Warp Speed Flight Simulator
// Zero dependencies, canvas-accelerated ASCII vector projection

export class StarfieldSimulation {
  private mount: HTMLElement;
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private animId: number | null = null;
  public isActive: boolean = false;

  private stars: Array<{ x: number; y: number; z: number; pz: number }> = [];
  private numStars: number = 500;
  private speed: number = 6;
  private maxSpeed: number = 42;
  private warpFactor: number = 1.0;
  private yaw: number = 0;
  private pitch: number = 0;
  private targetYaw: number = 0;
  private targetPitch: number = 0;
  private isHyperdrive: boolean = false;
  private onExitCallback: (() => void) | null = null;

  constructor(mount: HTMLElement) {
    this.mount = mount;
  }

  public start(onExit?: () => void) {
    this.onExitCallback = onExit || null;
    this.isActive = true;
    this.mount.innerHTML = '';
    this.mount.classList.remove('hidden');

    const wrapper = document.createElement('div');
    wrapper.className = 'w-full h-full relative bg-black font-mono select-none overflow-hidden flex flex-col items-center justify-center';

    const canvas = document.createElement('canvas');
    canvas.className = 'w-full h-full block';
    wrapper.appendChild(canvas);

    // Overlay HUD
    const hud = document.createElement('div');
    hud.className = 'absolute inset-x-0 top-0 p-3 flex justify-between items-center text-xs font-mono text-[#00f0ff] pointer-events-none z-10';
    hud.id = 'starfield-hud';
    hud.innerHTML = `
      <div class="flex items-center space-x-3 bg-black/70 px-3 py-1 border border-[#00f0ff]/40">
        <span class="text-[#ffe600] font-black tracking-widest">WARP NAVIGATION SYSTEM</span>
        <span id="hud-warp">WARP 1.0</span>
        <span id="hud-vel" class="text-neutral-400">VEL: 0.12 c</span>
      </div>
      <div class="text-[11px] text-neutral-400 bg-black/70 px-3 py-1 border border-neutral-800 hidden sm:block">
        [↑↓←→] Steer | [+/-] Warp Speed | [SPACE] Hyperdrive | [Q / ESC] Disengage
      </div>
    `;
    wrapper.appendChild(hud);

    this.mount.appendChild(wrapper);
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');

    this.resize();
    this.initStars();
    this.bindEvents();

    const render = () => {
      if (!this.isActive) return;
      this.update();
      this.draw();
      this.animId = requestAnimationFrame(render);
    };
    this.animId = requestAnimationFrame(render);
  }

  private resize() {
    if (!this.canvas) return;
    const rect = this.canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    this.canvas.width = (rect.width || 800) * dpr;
    this.canvas.height = (rect.height || 500) * dpr;
  }

  private initStars() {
    this.stars = [];
    const w = this.canvas ? this.canvas.width : 1000;
    const h = this.canvas ? this.canvas.height : 600;
    for (let i = 0; i < this.numStars; i++) {
      this.stars.push({
        x: (Math.random() - 0.5) * w * 2,
        y: (Math.random() - 0.5) * h * 2,
        z: Math.random() * w,
        pz: Math.random() * w
      });
    }
  }

  private bindEvents() {
    const handleKey = (e: KeyboardEvent) => {
      if (!this.isActive) return;
      if (e.key === 'Escape' || e.key === 'q' || e.key === 'Q') {
        e.preventDefault();
        this.stop();
        return;
      }
      if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        this.speed = Math.min(this.maxSpeed, this.speed + 3);
        this.warpFactor = parseFloat((this.speed / 4).toFixed(1));
      } else if (e.key === '-' || e.key === '_') {
        e.preventDefault();
        this.speed = Math.max(1, this.speed - 3);
        this.warpFactor = parseFloat((this.speed / 4).toFixed(1));
      } else if (e.code === 'Space') {
        e.preventDefault();
        this.isHyperdrive = !this.isHyperdrive;
      } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        this.targetPitch = Math.max(-0.6, this.targetPitch - 0.08);
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        this.targetPitch = Math.min(0.6, this.targetPitch + 0.08);
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        this.targetYaw = Math.max(-0.6, this.targetYaw - 0.08);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        this.targetYaw = Math.min(0.6, this.targetYaw + 0.08);
      }
    };

    window.addEventListener('keydown', handleKey);
    const cleanup = () => window.removeEventListener('keydown', handleKey);
    (this as any)._cleanupKeys = cleanup;
  }

  private update() {
    if (!this.canvas) return;
    const w = this.canvas.width;
    const h = this.canvas.height;

    // Smooth inertia
    this.yaw += (this.targetYaw - this.yaw) * 0.1;
    this.pitch += (this.targetPitch - this.pitch) * 0.1;
    this.targetYaw *= 0.95;
    this.targetPitch *= 0.95;

    const curSpeed = this.isHyperdrive ? 65 : this.speed;

    for (const star of this.stars) {
      star.pz = star.z;
      star.z -= curSpeed;

      // Pitch & Yaw displacement
      star.x += this.yaw * curSpeed * 10;
      star.y += this.pitch * curSpeed * 10;

      if (star.z <= 0) {
        star.z = w;
        star.pz = w;
        star.x = (Math.random() - 0.5) * w * 2;
        star.y = (Math.random() - 0.5) * h * 2;
      }
    }

    // Update HUD
    const warpEl = document.getElementById('hud-warp');
    const velEl = document.getElementById('hud-vel');
    if (warpEl) {
      warpEl.textContent = this.isHyperdrive ? 'WARP 9.9 [HYPERDRIVE]' : `WARP ${this.warpFactor.toFixed(1)}`;
      warpEl.className = this.isHyperdrive ? 'text-[#ff2a85] font-black animate-pulse' : 'text-[#00f0ff] font-bold';
    }
    if (velEl) {
      const c = this.isHyperdrive ? '99.4 c' : `${(this.warpFactor * 0.15).toFixed(2)} c`;
      velEl.textContent = `VEL: ${c}`;
    }
  }

  private draw() {
    if (!this.ctx || !this.canvas) return;
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const cx = w / 2;
    const cy = h / 2;

    // Fade trail
    ctx.fillStyle = this.isHyperdrive ? 'rgba(0, 5, 15, 0.25)' : 'rgba(0, 0, 0, 0.35)';
    ctx.fillRect(0, 0, w, h);

    for (const star of this.stars) {
      const k = 250 / star.z;
      const px = star.x * k + cx;
      const py = star.y * k + cy;

      if (px < 0 || px >= w || py < 0 || py >= h) continue;

      const pk = 250 / star.pz;
      const prevX = star.x * pk + cx;
      const prevY = star.y * pk + cy;

      const shade = Math.min(1, Math.max(0.1, (1 - star.z / w) * 1.5));
      const size = Math.max(1, (1 - star.z / w) * (this.isHyperdrive ? 4 : 2.5));

      ctx.beginPath();
      if (this.isHyperdrive) {
        ctx.strokeStyle = `rgba(0, 240, 255, ${shade})`;
        ctx.lineWidth = size * 1.5;
        ctx.moveTo(prevX, prevY);
        ctx.lineTo(px, py);
        ctx.stroke();
      } else {
        ctx.strokeStyle = `rgba(255, 255, 255, ${shade * 0.8})`;
        ctx.lineWidth = size;
        ctx.moveTo(prevX, prevY);
        ctx.lineTo(px, py);
        ctx.stroke();
      }

      ctx.fillStyle = this.isHyperdrive ? '#ffe600' : '#ffffff';
      ctx.fillRect(px - size / 2, py - size / 2, size, size);
    }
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

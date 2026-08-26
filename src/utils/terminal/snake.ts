export class SnakeGame {
  private container: HTMLElement;
  private intervalId: number | null = null;
  private keyListener: ((e: KeyboardEvent) => void) | null = null;
  public isActive = false;

  private W = 24;
  private H = 12;
  private snake: { x: number; y: number }[] = [];
  private dir: { x: number; y: number } = { x: 1, y: 0 };
  private food: { x: number; y: number } = { x: 15, y: 6 };
  private score = 0;
  private highScore = 0;

  constructor(container: HTMLElement) {
    this.container = container;
  }

  private isGameOver = false;

  start(): void {
    this.stop();
    this.isActive = true;
    this.isGameOver = false;
    this.snake = [
      { x: 6, y: 6 },
      { x: 5, y: 6 },
      { x: 4, y: 6 }
    ];
    this.dir = { x: 1, y: 0 };
    this.food = { x: 16, y: 6 };
    this.score = 0;

    this.container.innerHTML = `
<div class="p-3 bg-neutral-950 border-2 border-green-500 text-green-400 font-mono select-none">
  <div class="flex items-center justify-between text-xs font-bold border-b border-neutral-800 pb-2 mb-2">
    <span>🐍 TERMINAL SNAKE (Use Arrow Keys / WASD)</span>
    <span>Score: <strong id="snake-score-display" class="text-[#ffe600]">0</strong> | High: <span id="snake-high-display">${this.highScore}</span></span>
  </div>
  <pre id="snake-board-matrix" class="text-[11px] leading-tight font-mono bg-black p-2 border border-neutral-800"></pre>
  <div class="text-[10px] text-neutral-400 mt-2 flex items-center justify-between">
    <span>Controls: [↑ ↓ ← →] or [W A S D]</span>
    <span>Press [Q] or [ESC] to Exit</span>
  </div>
</div>`;

    const boardEl = this.container.querySelector('#snake-board-matrix') as HTMLElement | null;
    const scoreEl = this.container.querySelector('#snake-score-display') as HTMLElement | null;

    this.render(boardEl);

    this.keyListener = (e: KeyboardEvent) => {
      if (!this.isActive) return;

      const navKeys = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'PageUp', 'PageDown', 'Home', 'End'];
      if (navKeys.includes(e.key)) {
        e.preventDefault();
      }

      if (this.isGameOver) {
        if (e.key === 'q' || e.key === 'Q' || e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          this.stop();
        }
        return;
      }

      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        if (this.dir.y === 0) { this.dir = { x: 0, y: -1 }; }
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        if (this.dir.y === 0) { this.dir = { x: 0, y: 1 }; }
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        if (this.dir.x === 0) { this.dir = { x: -1, y: 0 }; }
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        if (this.dir.x === 0) { this.dir = { x: 1, y: 0 }; }
      } else if (e.key === 'q' || e.key === 'Q' || e.key === 'Escape') {
        e.preventDefault();
        this.stop();
      }
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', this.keyListener);
      this.intervalId = window.setInterval(() => {
        this.step(boardEl, scoreEl);
      }, 130);
    }
  }

  private step(boardEl: HTMLElement | null, scoreEl: HTMLElement | null): void {
    if (!this.isActive || this.isGameOver) return;

    const head = {
      x: (this.snake[0].x + this.dir.x + this.W) % this.W,
      y: (this.snake[0].y + this.dir.y + this.H) % this.H
    };

    // Collision check
    if (this.snake.some(seg => seg.x === head.x && seg.y === head.y)) {
      this.isGameOver = true;
      if (this.intervalId !== null) {
        if (typeof window !== 'undefined') clearInterval(this.intervalId);
        this.intervalId = null;
      }
      if (this.score > this.highScore) this.highScore = this.score;
      if (boardEl) {
        boardEl.textContent += `\n💥 GAME OVER! Score: ${this.score}. Press [Q] or [Enter] to exit.`;
      }
      return;
    }

    this.snake.unshift(head);

    // Food check
    if (head.x === this.food.x && head.y === this.food.y) {
      this.score += 10;
      if (scoreEl) scoreEl.textContent = this.score.toString();
      this.food = {
        x: Math.floor(Math.random() * this.W),
        y: Math.floor(Math.random() * this.H)
      };
    } else {
      this.snake.pop();
    }

    this.render(boardEl);
  }

  private render(boardEl: HTMLElement | null): void {
    if (!boardEl) return;
    let out = '┌' + '─'.repeat(this.W) + '┐\n';

    for (let y = 0; y < this.H; y++) {
      out += '│';
      for (let x = 0; x < this.W; x++) {
        if (this.snake.length > 0 && this.snake[0].x === x && this.snake[0].y === y) {
          out += '◈'; // Head
        } else if (this.snake.some(s => s.x === x && s.y === y)) {
          out += '◆'; // Body
        } else if (this.food.x === x && this.food.y === y) {
          out += '★'; // Food
        } else {
          out += ' ';
        }
      }
      out += '│\n';
    }

    out += '└' + '─'.repeat(this.W) + '┘';
    boardEl.textContent = out;
  }

  stop(): void {
    this.isActive = false;
    this.isGameOver = false;
    if (this.intervalId !== null) {
      if (typeof window !== 'undefined') clearInterval(this.intervalId);
      this.intervalId = null;
    }
    if (this.keyListener) {
      if (typeof window !== 'undefined') window.removeEventListener('keydown', this.keyListener);
      this.keyListener = null;
    }
    this.container.innerHTML = '';
  }
}

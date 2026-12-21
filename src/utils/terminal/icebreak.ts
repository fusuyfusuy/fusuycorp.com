// Cyberpunk ICE-Breaker Memory Matrix Decryption Mini-Game
// Zero dependencies, interactive hexadecimal breach protocol

import { terminalSound } from './sound.ts';

export class IcebreakGame {
  private mount: HTMLElement;
  public isActive: boolean = false;
  private matrix: string[][] = [];
  private targetSeq: string[] = [];
  private buffer: string[] = [];
  private maxBufferSize: number = 4;
  private selectedRow: number = 0;
  private selectedCol: number = 0;
  private isRowTurn: boolean = true;
  private activeRowIndex: number = 0;
  private activeColIndex: number = 0;
  private usedCells: Set<string> = new Set();
  private timeLeft: number = 30;
  private timerId: number | null = null;
  private closeHandler: ((e: KeyboardEvent) => void) | null = null;
  private onExitCallback: (() => void) | null = null;

  private readonly HEX_POOL = ['1C', 'E9', '7A', 'BD', '55', 'FF'];

  constructor(mount: HTMLElement) {
    this.mount = mount;
  }

  public start(onExit?: () => void) {
    if (this.isActive || this.closeHandler) {
      this.stop();
    }
    this.onExitCallback = onExit || null;
    this.isActive = true;
    this.mount.innerHTML = '';
    this.mount.classList.remove('hidden');

    this.initGame();
    this.bindEvents();
    this.draw();

    this.timerId = window.setInterval(() => {
      if (!this.isActive) return;
      this.timeLeft--;
      if (this.timeLeft <= 0) {
        this.gameOver(false, 'BREACH FAILED: ICE Countermeasure Triggered');
      } else {
        this.updateHeader();
      }
    }, 1000);
  }

  private initGame() {
    this.matrix = [];
    for (let r = 0; r < 5; r++) {
      const row: string[] = [];
      for (let c = 0; c < 5; c++) {
        row.push(this.HEX_POOL[Math.floor(Math.random() * this.HEX_POOL.length)]);
      }
      this.matrix.push(row);
    }

    // Generate guaranteed solvable target sequence
    let curR = 0;
    let curC = Math.floor(Math.random() * 5);
    const seq: string[] = [this.matrix[curR][curC]];

    let rowStep = false;
    for (let i = 0; i < 2; i++) {
      if (!rowStep) {
        curR = (curR + Math.floor(Math.random() * 4 + 1)) % 5;
        seq.push(this.matrix[curR][curC]);
        rowStep = true;
      } else {
        curC = (curC + Math.floor(Math.random() * 4 + 1)) % 5;
        seq.push(this.matrix[curR][curC]);
        rowStep = false;
      }
    }
    this.targetSeq = seq;
    this.buffer = [];
    this.usedCells.clear();
    this.selectedRow = 0;
    this.selectedCol = 0;
    this.isRowTurn = true;
    this.activeRowIndex = 0;
    this.activeColIndex = 0;
    this.timeLeft = 30;
  }

  private bindEvents() {
    const handleKey = (e: KeyboardEvent) => {
      if (!this.isActive) return;
      if (e.key === 'Escape' || e.key === 'q' || e.key === 'Q') {
        e.preventDefault();
        this.stop();
        return;
      }

      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        if (!this.isRowTurn) {
          this.selectedRow = Math.max(0, this.selectedRow - 1);
          terminalSound.playKeyClick(false);
          this.draw();
        }
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        if (!this.isRowTurn) {
          this.selectedRow = Math.min(4, this.selectedRow + 1);
          terminalSound.playKeyClick(false);
          this.draw();
        }
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        if (this.isRowTurn) {
          this.selectedCol = Math.max(0, this.selectedCol - 1);
          terminalSound.playKeyClick(false);
          this.draw();
        }
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        if (this.isRowTurn) {
          this.selectedCol = Math.min(4, this.selectedCol + 1);
          terminalSound.playKeyClick(false);
          this.draw();
        }
      } else if (e.key === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        this.confirmSelection();
      }
    };

    window.addEventListener('keydown', handleKey);
    (this as any)._cleanupKeys = () => window.removeEventListener('keydown', handleKey);
  }

  private confirmSelection() {
    const r = this.selectedRow;
    const c = this.selectedCol;
    const key = `${r},${c}`;

    if (this.usedCells.has(key)) {
      terminalSound.playTerminalBell(true);
      return;
    }

    const val = this.matrix[r][c];
    this.buffer.push(val);
    this.usedCells.add(key);
    terminalSound.playKeyClick(true);

    // Check Sequence Match
    const bufStr = this.buffer.join(',');
    const targetStr = this.targetSeq.join(',');

    if (bufStr.includes(targetStr)) {
      this.gameOver(true, 'BREACH SUCCESSFUL // CYBERDECK DECRYPTED');
      return;
    }

    if (this.buffer.length >= this.maxBufferSize) {
      this.gameOver(false, 'BREACH FAILED: Buffer Overflow');
      return;
    }

    // Toggle Axis
    if (this.isRowTurn) {
      this.isRowTurn = false;
      this.activeColIndex = c;
      this.selectedCol = c;
      this.selectedRow = (r + 1) % 5;
    } else {
      this.isRowTurn = true;
      this.activeRowIndex = r;
      this.selectedRow = r;
      this.selectedCol = (c + 1) % 5;
    }

    this.draw();
  }

  private updateHeader() {
    const timerEl = document.getElementById('icebreak-timer');
    if (timerEl) {
      timerEl.textContent = `${this.timeLeft}s`;
      if (this.timeLeft <= 10) timerEl.className = 'text-[#ff2a85] font-black animate-pulse';
    }
  }

  private gameOver(victory: boolean, message: string) {
    if (this.timerId) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
    if (victory) {
      terminalSound.playSlideSound(true);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('terminal-confetti'));
      }
    } else {
      terminalSound.playTerminalBell(true);
    }

    const wrapper = this.mount.querySelector('#icebreak-wrapper');
    if (wrapper) {
      const modal = document.createElement('div');
      modal.className = `absolute inset-0 bg-black/90 flex flex-col items-center justify-center p-6 text-center space-y-4 border-2 ${victory ? 'border-[#10b981]' : 'border-[#ff2a85]'}`;
      modal.innerHTML = `
        <div class="${victory ? 'text-[#10b981]' : 'text-[#ff2a85]'} font-black text-lg tracking-widest">${message}</div>
        <div class="text-xs text-neutral-300 font-mono">
          ${victory ? '🔓 ACCESS GRANTED // TOKEN: [BREACH-0x77-CYBERDECK-UNLOCKED]' : '🔒 MEMORY ACCESS SECTOR LOCKED // DISENGAGING'}
        </div>
        <div class="text-[11px] text-neutral-500 pt-2">Press [ENTER] or [ESC] to return to terminal</div>
      `;
      wrapper.appendChild(modal);

      if (this.closeHandler) {
        window.removeEventListener('keydown', this.closeHandler);
      }
      this.closeHandler = (e: KeyboardEvent) => {
        if (e.key === 'Enter' || e.key === 'Escape' || e.key === ' ') {
          this.stop();
        }
      };
      window.addEventListener('keydown', this.closeHandler);
    }
  }

  private draw() {
    this.mount.innerHTML = '';
    const wrapper = document.createElement('div');
    wrapper.id = 'icebreak-wrapper';
    wrapper.className = 'w-full h-full bg-black text-neutral-200 font-mono text-xs select-none p-4 flex flex-col justify-between border-2 border-neutral-800 relative';

    // Header
    const headerHtml = `
      <div class="flex items-center justify-between border-b border-neutral-800 pb-2">
        <div class="flex items-center space-x-3">
          <span class="text-[#ff2a85] font-black tracking-widest">⚡ ICE BREAKER // PROTOCOL 2077</span>
          <span class="text-neutral-400">AXIS: <strong class="text-[#00f0ff]">${this.isRowTurn ? 'HORIZONTAL [ROW]' : 'VERTICAL [COL]'}</strong></span>
        </div>
        <div class="flex items-center space-x-2">
          <span class="text-neutral-400">BREACH TIME:</span>
          <span id="icebreak-timer" class="text-[#ffe600] font-black text-sm">${this.timeLeft}s</span>
        </div>
      </div>
    `;

    // Target Sequence & Buffer
    const targetPills = this.targetSeq.map(h => `<span class="px-2 py-1 bg-neutral-900 border border-[#00f0ff] text-[#00f0ff] font-bold rounded">${h}</span>`).join(' ');
    const bufferPills = Array.from({ length: this.maxBufferSize }).map((_, idx) => {
      const b = this.buffer[idx];
      return b
        ? `<span class="px-2 py-1 bg-[#10b981]/20 border border-[#10b981] text-[#10b981] font-bold rounded">${b}</span>`
        : `<span class="px-2 py-1 bg-neutral-950 border border-neutral-800 text-neutral-600 rounded">--</span>`;
    }).join(' ');

    const sequencesHtml = `
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 py-2 border-b border-neutral-800">
        <div>
          <div class="text-[11px] text-neutral-400 pb-1">TARGET SEQUENCE:</div>
          <div class="flex space-x-1.5">${targetPills}</div>
        </div>
        <div>
          <div class="text-[11px] text-neutral-400 pb-1">BUFFER (${this.buffer.length}/${this.maxBufferSize}):</div>
          <div class="flex space-x-1.5">${bufferPills}</div>
        </div>
      </div>
    `;

    // Code Matrix Grid
    let matrixRows = '';
    for (let r = 0; r < 5; r++) {
      let cells = '';
      for (let c = 0; c < 5; c++) {
        const val = this.matrix[r][c];
        const isUsed = this.usedCells.has(`${r},${c}`);
        const isCursor = r === this.selectedRow && c === this.selectedCol;
        const isInActiveAxis = this.isRowTurn ? (r === this.activeRowIndex) : (c === this.activeColIndex);

        let cellClass = 'p-2 sm:p-3 text-center border font-bold font-mono transition-all ';
        if (isUsed) {
          cellClass += 'border-neutral-900 text-neutral-700 bg-neutral-950 opacity-40';
        } else if (isCursor) {
          cellClass += 'border-[#ffe600] bg-[#ffe600] text-black shadow-[0_0_10px_#ffe600] scale-105';
        } else if (isInActiveAxis) {
          cellClass += 'border-[#00f0ff]/60 bg-[#00f0ff]/10 text-[#00f0ff] hover:border-[#00f0ff]';
        } else {
          cellClass += 'border-neutral-800 text-neutral-500 opacity-60';
        }

        cells += `<div class="${cellClass}">${isUsed ? '[]' : val}</div>`;
      }
      matrixRows += `<div class="grid grid-cols-5 gap-2">${cells}</div>`;
    }

    const gridHtml = `
      <div class="flex-1 flex flex-col justify-center max-w-sm mx-auto w-full py-3 space-y-2">
        ${matrixRows}
      </div>
    `;

    // Footer
    const footerHtml = `
      <div class="flex justify-between items-center text-[11px] text-neutral-500 border-t border-neutral-800 pt-2">
        <span>[Arrow Keys] Select Byte | [ENTER / SPACE] Commit | [Q / ESC] Abort</span>
        <span class="text-[#ffe600]">LEVEL: VIBE-SECURITY-LVL-4</span>
      </div>
    `;

    wrapper.innerHTML = headerHtml + sequencesHtml + gridHtml + footerHtml;
    this.mount.appendChild(wrapper);
  }

  public stop() {
    if (this.closeHandler) {
      window.removeEventListener('keydown', this.closeHandler);
      this.closeHandler = null;
    }
    if (!this.isActive) return;
    this.isActive = false;
    if (this.timerId) {
      clearInterval(this.timerId);
      this.timerId = null;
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

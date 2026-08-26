// Interactive Fullscreen/Window Pager (less/more) for Quake Terminal

export class LessPager {
  private mountEl: HTMLElement;
  isActive: boolean = false;
  private filename: string = '';
  private lines: string[] = [];
  private currentLine: number = 0;
  private pageSize: number = 18;
  private onExitCallback: (() => void) | null = null;
  private contentEl: HTMLElement | null = null;
  private statusEl: HTMLElement | null = null;
  private keyListener: ((e: KeyboardEvent) => void) | null = null;

  constructor(mountEl: HTMLElement) {
    this.mountEl = mountEl;
  }

  open(filename: string, content: string, onExit?: () => void) {
    this.stop();
    this.isActive = true;
    this.filename = filename;
    this.lines = content.split('\n');
    this.currentLine = 0;
    this.onExitCallback = onExit || null;

    this.mountEl.innerHTML = '';

    const container = document.createElement('div');
    container.className = 'p-3 bg-black border-2 border-[#ffe600] font-mono text-xs my-2 shadow-[4px_4px_0px_0px_#000] relative space-y-2 select-text';

    const header = document.createElement('div');
    header.className = 'flex justify-between items-center bg-[#ffe600] text-black px-2 py-0.5 font-black text-xs';
    header.innerHTML = `<span>LESS(1) // ${this.escape(this.filename)}</span><span>${this.lines.length} lines</span>`;
    container.appendChild(header);

    const pre = document.createElement('pre');
    pre.className = 'font-mono text-xs leading-relaxed overflow-hidden select-text bg-neutral-950 p-3 border border-neutral-800 min-h-[260px] text-neutral-200';
    pre.style.whiteSpace = 'pre-wrap';
    container.appendChild(pre);
    this.contentEl = pre;

    const statusBar = document.createElement('div');
    statusBar.className = 'bg-neutral-900 text-[#00f0ff] px-2 py-1 text-[11px] font-bold border border-neutral-700 flex justify-between items-center';
    container.appendChild(statusBar);
    this.statusEl = statusBar;

    this.mountEl.appendChild(container);
    this.render();

    this.keyListener = (e: KeyboardEvent) => {
      if (!this.isActive) return;
      this.handleKey(e);
    };
    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', this.keyListener);
    }
  }

  handleKey(e: KeyboardEvent): boolean {
    if (!this.isActive) return false;

    const navKeys = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'PageUp', 'PageDown', 'Home', 'End', 'j', 'k', 'b', 'd', 'u', 'g', 'G', 'q', 'Q', 'Escape'];
    if (navKeys.includes(e.key)) {
      e.preventDefault();
    }

    if (e.key === 'q' || e.key === 'Q' || e.key === 'Escape') {
      e.preventDefault();
      this.stop();
      return true;
    }

    if (e.key === ' ' || e.key === 'PageDown') {
      e.preventDefault();
      this.currentLine = Math.min(this.currentLine + this.pageSize, Math.max(0, this.lines.length - this.pageSize));
      this.render();
      return true;
    }

    if (e.key === 'b' || e.key === 'B' || e.key === 'PageUp') {
      e.preventDefault();
      this.currentLine = Math.max(0, this.currentLine - this.pageSize);
      this.render();
      return true;
    }

    if (e.key === 'd') {
      e.preventDefault();
      const halfPage = Math.floor(this.pageSize / 2);
      this.currentLine = Math.min(this.currentLine + halfPage, Math.max(0, this.lines.length - this.pageSize));
      this.render();
      return true;
    }

    if (e.key === 'u') {
      e.preventDefault();
      const halfPage = Math.floor(this.pageSize / 2);
      this.currentLine = Math.max(0, this.currentLine - halfPage);
      this.render();
      return true;
    }

    if (e.key === 'j' || e.key === 'ArrowDown') {
      e.preventDefault();
      if (this.currentLine < this.lines.length - 1) {
        this.currentLine++;
        this.render();
      }
      return true;
    }

    if (e.key === 'k' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (this.currentLine > 0) {
        this.currentLine--;
        this.render();
      }
      return true;
    }

    if (e.key === 'g' || e.key === 'Home') {
      e.preventDefault();
      this.currentLine = 0;
      this.render();
      return true;
    }

    if (e.key === 'G' || e.key === 'End') {
      e.preventDefault();
      this.currentLine = Math.max(0, this.lines.length - this.pageSize);
      this.render();
      return true;
    }

    return true;
  }

  private render() {
    if (!this.contentEl || !this.statusEl) return;

    const visibleLines = this.lines.slice(this.currentLine, this.currentLine + this.pageSize);
    this.contentEl.textContent = visibleLines.join('\n');

    const startLine = this.currentLine + 1;
    const endLine = Math.min(this.lines.length, this.currentLine + this.pageSize);
    const pct = this.lines.length > 0 ? Math.round((endLine / this.lines.length) * 100) : 100;

    this.statusEl.innerHTML = `
      <span>lines ${startLine}-${endLine}/${this.lines.length} (${pct}%)</span>
      <span class="text-neutral-400">[ Space: Next | B: Prev | J/K: Line | Q: Quit ]</span>
    `;
  }

  stop() {
    if (!this.isActive) return;
    this.isActive = false;
    if (this.keyListener && typeof window !== 'undefined') {
      window.removeEventListener('keydown', this.keyListener);
      this.keyListener = null;
    }
    this.mountEl.innerHTML = '';
    if (this.onExitCallback) {
      this.onExitCallback();
      this.onExitCallback = null;
    }
  }

  private escape(str: string): string {
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
}

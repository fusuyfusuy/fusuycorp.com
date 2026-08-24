// Modal Vim Simulator for Quake Terminal
import type { VirtualFileSystem } from './vfs.ts';

export class VimEditor {
  private mountEl: HTMLElement;
  private vfs: VirtualFileSystem;
  isActive: boolean = false;
  private filename: string = '';
  private content: string = '';
  private initialContent: string = '';
  private mode: 'NORMAL' | 'INSERT' | 'COMMAND' = 'NORMAL';
  private commandBuffer: string = '';
  private message: string = '';
  private onExitCallback: (() => void) | null = null;

  private textareaEl: HTMLTextAreaElement | null = null;
  private statusModeEl: HTMLElement | null = null;
  private statusCmdEl: HTMLElement | null = null;

  constructor(mountEl: HTMLElement, vfs: VirtualFileSystem) {
    this.mountEl = mountEl;
    this.vfs = vfs;
  }

  open(filename: string, content: string, onExit?: () => void) {
    this.stop();
    this.isActive = true;
    this.filename = filename;
    this.content = content;
    this.initialContent = content;
    this.mode = 'NORMAL';
    this.commandBuffer = '';
    this.message = `"${filename}" ${content ? content.split('\n').length + 'L, ' + content.length + 'B' : '[New File]'}`;
    this.onExitCallback = onExit || null;

    this.mountEl.innerHTML = '';

    const container = document.createElement('div');
    container.className = 'p-3 bg-black border-2 border-[#10b981] font-mono text-xs my-2 shadow-[4px_4px_0px_0px_#000] relative space-y-2';

    const header = document.createElement('div');
    header.className = 'flex justify-between items-center bg-[#10b981] text-black px-2 py-0.5 font-black text-xs';
    header.innerHTML = `<span>VIM 9.1 // ${this.escape(this.filename)}</span><span>[ Modal VI Engine ]</span>`;
    container.appendChild(header);

    const textarea = document.createElement('textarea');
    textarea.className = 'w-full h-44 bg-neutral-950 border border-neutral-800 text-neutral-200 p-2.5 font-mono text-xs focus:outline-none focus:border-[#ffe600] leading-relaxed resize-none';
    textarea.spellcheck = false;
    textarea.value = this.content;
    container.appendChild(textarea);
    this.textareaEl = textarea;

    const statusBar = document.createElement('div');
    statusBar.className = 'bg-neutral-900 border border-neutral-700 px-2 py-1 flex justify-between items-center text-[11px] font-bold';
    
    const modeSpan = document.createElement('span');
    modeSpan.className = 'px-1.5 py-0.2 bg-[#ffe600] text-black font-black uppercase';
    modeSpan.textContent = '-- NORMAL --';
    this.statusModeEl = modeSpan;

    const cmdSpan = document.createElement('span');
    cmdSpan.className = 'text-neutral-300 font-mono';
    cmdSpan.textContent = this.message;
    this.statusCmdEl = cmdSpan;

    statusBar.appendChild(modeSpan);
    statusBar.appendChild(cmdSpan);
    container.appendChild(statusBar);

    this.mountEl.appendChild(container);

    textarea.addEventListener('input', () => {
      this.content = textarea.value;
    });

    textarea.addEventListener('keydown', (e) => {
      this.handleKey(e);
    });

    setTimeout(() => textarea.focus(), 30);
  }

  handleKey(e: KeyboardEvent) {
    if (!this.isActive || !this.textareaEl) return;

    if (this.mode === 'INSERT') {
      if (e.key === 'Escape') {
        e.preventDefault();
        this.mode = 'NORMAL';
        this.message = '';
        this.updateStatus();
      }
      return;
    }

    if (this.mode === 'NORMAL') {
      if (e.key === 'i' || e.key === 'I' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        this.mode = 'INSERT';
        this.message = '-- INSERT --';
        this.updateStatus();
        return;
      }

      if (e.key === ':') {
        e.preventDefault();
        this.mode = 'COMMAND';
        this.commandBuffer = ':';
        this.updateStatus();
        return;
      }

      if (e.key === 'u') {
        e.preventDefault();
        this.content = this.initialContent;
        this.textareaEl.value = this.content;
        this.message = '1 change; BEFORE 1 change';
        this.updateStatus();
        return;
      }
    }

    if (this.mode === 'COMMAND') {
      if (e.key === 'Escape') {
        e.preventDefault();
        this.mode = 'NORMAL';
        this.commandBuffer = '';
        this.message = '';
        this.updateStatus();
        return;
      }

      if (e.key === 'Backspace') {
        e.preventDefault();
        this.commandBuffer = this.commandBuffer.slice(0, -1);
        if (this.commandBuffer.length === 0) {
          this.mode = 'NORMAL';
        }
        this.updateStatus();
        return;
      }

      if (e.key === 'Enter') {
        e.preventDefault();
        this.executeCommand(this.commandBuffer);
        return;
      }

      if (e.key.length === 1 && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        this.commandBuffer += e.key;
        this.updateStatus();
        return;
      }
    }
  }

  private executeCommand(cmd: string) {
    const raw = cmd.trim();
    if (raw === ':w' || raw.startsWith(':w ')) {
      const parts = raw.split(' ');
      const target = parts[1] || this.filename;
      this.vfs.writeFile(target, this.content);
      this.initialContent = this.content;
      this.message = `"${target}" ${this.content.split('\n').length}L, ${this.content.length}B written`;
      this.mode = 'NORMAL';
      this.commandBuffer = '';
      this.updateStatus();
      return;
    }

    if (raw === ':wq' || raw === ':x') {
      this.vfs.writeFile(this.filename, this.content);
      this.stop();
      return;
    }

    if (raw === ':q') {
      if (this.content !== this.initialContent) {
        this.message = 'E37: No write since last change (add ! to override)';
        this.mode = 'NORMAL';
        this.commandBuffer = '';
        this.updateStatus();
        return;
      }
      this.stop();
      return;
    }

    if (raw === ':q!') {
      this.stop();
      return;
    }

    this.message = `E492: Not an editor command: ${raw.slice(1)}`;
    this.mode = 'NORMAL';
    this.commandBuffer = '';
    this.updateStatus();
  }

  private updateStatus() {
    if (!this.statusModeEl || !this.statusCmdEl) return;

    if (this.mode === 'NORMAL') {
      this.statusModeEl.textContent = '-- NORMAL --';
      this.statusModeEl.className = 'px-1.5 py-0.2 bg-[#ffe600] text-black font-black uppercase';
      this.statusCmdEl.textContent = this.message || `"${this.filename}"`;
    } else if (this.mode === 'INSERT') {
      this.statusModeEl.textContent = '-- INSERT --';
      this.statusModeEl.className = 'px-1.5 py-0.2 bg-[#10b981] text-black font-black uppercase animate-pulse';
      this.statusCmdEl.textContent = '-- INSERT MODE (Press Esc to return) --';
    } else if (this.mode === 'COMMAND') {
      this.statusModeEl.textContent = ':';
      this.statusModeEl.className = 'px-1.5 py-0.2 bg-black text-[#00f0ff] font-black uppercase';
      this.statusCmdEl.textContent = this.commandBuffer;
    }
  }

  stop() {
    if (!this.isActive) return;
    this.isActive = false;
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

// Authentic Modal Vim 9.1 Simulator for Quake Terminal
import type { VirtualFileSystem } from './vfs.ts';
import { escapeHtml } from './ansi.ts';

export class VimEditor {
  private mountEl: HTMLElement;
  private vfs: VirtualFileSystem;
  isActive: boolean = false;
  private filename: string = '';
  private content: string = '';
  private initialContent: string = '';
  private undoHistory: string[] = [];
  private redoHistory: string[] = [];
  private register: string = ''; // Yank / Kill line buffer
  private mode: 'NORMAL' | 'INSERT' | 'COMMAND' = 'NORMAL';
  private commandBuffer: string = '';
  private message: string = '';
  private onExitCallback: (() => void) | null = null;
  private showLineNumbers: boolean = true;
  private pendingKey: string = '';

  private textareaEl: HTMLTextAreaElement | null = null;
  private statusModeEl: HTMLElement | null = null;
  private statusCmdEl: HTMLElement | null = null;
  private cursorPosEl: HTMLElement | null = null;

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
    this.undoHistory = [content];
    this.redoHistory = [];
    this.register = '';
    this.mode = 'NORMAL';
    this.commandBuffer = '';
    this.pendingKey = '';
    this.message = `"${filename}" ${content ? content.split('\n').length + 'L, ' + content.length + 'B' : '[New File]'}`;
    this.onExitCallback = onExit || null;

    this.mountEl.innerHTML = '';

    const container = document.createElement('div');
    container.className = 'p-3 bg-black border-2 border-[#10b981] font-mono text-xs my-2 shadow-[4px_4px_0px_0px_#000] relative space-y-2 select-text';

    // 1. Header Bar
    const header = document.createElement('div');
    header.className = 'flex justify-between items-center bg-[#10b981] text-black px-2 py-0.5 font-black text-xs';
    header.innerHTML = `<span>VIM 9.1 // ${escapeHtml(this.filename)}</span><span>[ Modal VI Engine ]</span>`;
    container.appendChild(header);

    // 2. Editor Textarea
    const textarea = document.createElement('textarea');
    textarea.className = 'w-full h-48 bg-neutral-950 border border-neutral-800 text-neutral-200 p-2.5 font-mono text-xs focus:outline-none focus:border-[#ffe600] leading-relaxed resize-none';
    textarea.spellcheck = false;
    textarea.value = this.content;
    this.textareaEl = textarea;
    container.appendChild(textarea);

    // 3. Status Bar
    const statusBar = document.createElement('div');
    statusBar.className = 'bg-neutral-900 border border-neutral-700 px-2 py-1 flex justify-between items-center text-[11px] font-bold';
    
    const leftStatus = document.createElement('div');
    leftStatus.className = 'flex items-center space-x-2';

    const modeSpan = document.createElement('span');
    modeSpan.className = 'px-1.5 py-0.2 bg-[#ffe600] text-black font-black uppercase tracking-wider';
    modeSpan.textContent = '-- NORMAL --';
    this.statusModeEl = modeSpan;

    const cmdSpan = document.createElement('span');
    cmdSpan.className = 'text-neutral-300 font-mono';
    cmdSpan.textContent = this.message;
    this.statusCmdEl = cmdSpan;

    leftStatus.appendChild(modeSpan);
    leftStatus.appendChild(cmdSpan);

    const cursorPos = document.createElement('span');
    cursorPos.className = 'text-neutral-400 font-mono text-[10px]';
    cursorPos.textContent = '1,1 All';
    this.cursorPosEl = cursorPos;

    statusBar.appendChild(leftStatus);
    statusBar.appendChild(cursorPos);
    container.appendChild(statusBar);

    this.mountEl.appendChild(container);

    textarea.addEventListener('input', () => {
      if (this.mode === 'INSERT') {
        this.content = textarea.value;
        this.updateCursorPos();
      }
    });

    textarea.addEventListener('click', () => this.updateCursorPos());
    textarea.addEventListener('keyup', () => this.updateCursorPos());

    textarea.addEventListener('keydown', (e) => {
      this.handleKey(e);
    });

    setTimeout(() => textarea.focus(), 30);
  }

  private updateStatus() {
    if (!this.statusModeEl || !this.statusCmdEl) return;

    if (this.mode === 'NORMAL') {
      this.statusModeEl.className = 'px-1.5 py-0.2 bg-[#ffe600] text-black font-black uppercase tracking-wider';
      this.statusModeEl.textContent = '-- NORMAL --';
      this.statusCmdEl.textContent = this.message;
    } else if (this.mode === 'INSERT') {
      this.statusModeEl.className = 'px-1.5 py-0.2 bg-[#10b981] text-black font-black uppercase tracking-wider';
      this.statusModeEl.textContent = '-- INSERT --';
      this.statusCmdEl.textContent = '';
    } else if (this.mode === 'COMMAND') {
      this.statusModeEl.className = 'px-1.5 py-0.2 bg-[#00f0ff] text-black font-black uppercase tracking-wider';
      this.statusModeEl.textContent = '-- COMMAND --';
      this.statusCmdEl.textContent = this.commandBuffer;
    }
    this.updateCursorPos();
  }

  private updateCursorPos() {
    if (!this.textareaEl || !this.cursorPosEl) return;
    const pos = this.textareaEl.selectionStart;
    const textBefore = this.textareaEl.value.slice(0, pos);
    const lines = textBefore.split('\n');
    const lineNum = lines.length;
    const colNum = lines[lines.length - 1].length + 1;
    const totalLines = this.textareaEl.value.split('\n').length;
    const pct = totalLines > 1 ? Math.round((lineNum / totalLines) * 100) + '%' : 'All';
    this.cursorPosEl.textContent = `${lineNum},${colNum} ${pct}`;
  }

  private recordUndo() {
    if (!this.textareaEl) return;
    this.undoHistory.push(this.textareaEl.value);
    if (this.undoHistory.length > 50) this.undoHistory.shift();
    this.redoHistory = [];
  }

  handleKey(e: KeyboardEvent) {
    if (!this.isActive || !this.textareaEl) return;

    // --- INSERT MODE ---
    if (this.mode === 'INSERT') {
      if (e.key === 'Escape') {
        e.preventDefault();
        this.mode = 'NORMAL';
        this.message = '';
        this.recordUndo();
        this.updateStatus();
        return;
      }
      return;
    }

    // --- COMMAND MODE (:) ---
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
      return;
    }

    // --- NORMAL MODE ---
    if (this.mode === 'NORMAL') {
      // 1. Command mode enter: ':'
      if (e.key === ':') {
        e.preventDefault();
        this.mode = 'COMMAND';
        this.commandBuffer = ':';
        this.updateStatus();
        return;
      }

      // 2. Insert mode variations
      if (e.key === 'i') {
        e.preventDefault();
        this.mode = 'INSERT';
        this.updateStatus();
        return;
      }

      if (e.key === 'I') {
        e.preventDefault();
        this.moveToLineStart(true);
        this.mode = 'INSERT';
        this.updateStatus();
        return;
      }

      if (e.key === 'a') {
        e.preventDefault();
        this.moveCursor(1);
        this.mode = 'INSERT';
        this.updateStatus();
        return;
      }

      if (e.key === 'A') {
        e.preventDefault();
        this.moveToLineEnd();
        this.mode = 'INSERT';
        this.updateStatus();
        return;
      }

      if (e.key === 'o') {
        e.preventDefault();
        this.openNewLineBelow();
        this.mode = 'INSERT';
        this.updateStatus();
        return;
      }

      if (e.key === 'O') {
        e.preventDefault();
        this.openNewLineAbove();
        this.mode = 'INSERT';
        this.updateStatus();
        return;
      }

      // 3. Undo / Redo
      if (e.key === 'u' && !e.ctrlKey) {
        e.preventDefault();
        this.undo();
        return;
      }

      if (e.ctrlKey && (e.key === 'r' || e.key === 'R')) {
        e.preventDefault();
        this.redo();
        return;
      }

      // 4. Character Deletion & Line Deletions
      if (e.key === 'x') {
        e.preventDefault();
        this.deleteCharUnderCursor();
        return;
      }

      // 5. Two-key motions: dd (delete line), yy (yank line), gg (top of file)
      if (e.key === 'd') {
        e.preventDefault();
        if (this.pendingKey === 'd') {
          this.deleteLine();
          this.pendingKey = '';
        } else {
          this.pendingKey = 'd';
        }
        return;
      }

      if (e.key === 'y') {
        e.preventDefault();
        if (this.pendingKey === 'y') {
          this.yankLine();
          this.pendingKey = '';
        } else {
          this.pendingKey = 'y';
        }
        return;
      }

      if (e.key === 'g') {
        e.preventDefault();
        if (this.pendingKey === 'g') {
          this.jumpToTop();
          this.pendingKey = '';
        } else {
          this.pendingKey = 'g';
        }
        return;
      }

      this.pendingKey = '';

      // 6. Paste
      if (e.key === 'p') {
        e.preventDefault();
        this.pasteRegister(false);
        return;
      }

      if (e.key === 'P') {
        e.preventDefault();
        this.pasteRegister(true);
        return;
      }

      // 7. Navigation: h, j, k, l, w, b, 0, $, G
      if (e.key === 'h' || e.key === 'ArrowLeft') {
        e.preventDefault();
        this.moveCursor(-1);
        return;
      }

      if (e.key === 'l' || e.key === 'ArrowRight') {
        e.preventDefault();
        this.moveCursor(1);
        return;
      }

      if (e.key === 'j' || e.key === 'ArrowDown') {
        e.preventDefault();
        this.moveLine(1);
        return;
      }

      if (e.key === 'k' || e.key === 'ArrowUp') {
        e.preventDefault();
        this.moveLine(-1);
        return;
      }

      if (e.key === '0') {
        e.preventDefault();
        this.moveToLineStart(false);
        return;
      }

      if (e.key === '$') {
        e.preventDefault();
        this.moveToLineEnd();
        return;
      }

      if (e.key === 'G') {
        e.preventDefault();
        this.jumpToBottom();
        return;
      }

      if (e.key === 'w') {
        e.preventDefault();
        this.moveToNextWord();
        return;
      }

      if (e.key === 'b') {
        e.preventDefault();
        this.moveToPrevWord();
        return;
      }
    }
  }

  private moveCursor(delta: number) {
    if (!this.textareaEl) return;
    const pos = Math.max(0, Math.min(this.textareaEl.value.length, this.textareaEl.selectionStart + delta));
    this.textareaEl.selectionStart = this.textareaEl.selectionEnd = pos;
    this.updateCursorPos();
  }

  private moveLine(delta: number) {
    if (!this.textareaEl) return;
    const pos = this.textareaEl.selectionStart;
    const text = this.textareaEl.value;
    const lines = text.split('\n');
    let charCount = 0;
    let currLine = 0;
    let currCol = 0;

    for (let i = 0; i < lines.length; i++) {
      const len = lines[i].length + 1;
      if (pos >= charCount && pos < charCount + len) {
        currLine = i;
        currCol = pos - charCount;
        break;
      }
      charCount += len;
    }

    const targetLine = Math.max(0, Math.min(lines.length - 1, currLine + delta));
    let targetPos = 0;
    for (let i = 0; i < targetLine; i++) targetPos += lines[i].length + 1;
    targetPos += Math.min(currCol, lines[targetLine].length);

    this.textareaEl.selectionStart = this.textareaEl.selectionEnd = targetPos;
    this.updateCursorPos();
  }

  private moveToLineStart(firstNonBlank: boolean) {
    if (!this.textareaEl) return;
    const pos = this.textareaEl.selectionStart;
    const text = this.textareaEl.value;
    const lineStart = text.slice(0, pos).lastIndexOf('\n') + 1;
    let target = lineStart;
    if (firstNonBlank) {
      while (target < text.length && (text[target] === ' ' || text[target] === '\t')) target++;
    }
    this.textareaEl.selectionStart = this.textareaEl.selectionEnd = target;
    this.updateCursorPos();
  }

  private moveToLineEnd() {
    if (!this.textareaEl) return;
    const pos = this.textareaEl.selectionStart;
    const text = this.textareaEl.value;
    const nextNewline = text.indexOf('\n', pos);
    const target = nextNewline === -1 ? text.length : nextNewline;
    this.textareaEl.selectionStart = this.textareaEl.selectionEnd = target;
    this.updateCursorPos();
  }

  private jumpToTop() {
    if (!this.textareaEl) return;
    this.textareaEl.selectionStart = this.textareaEl.selectionEnd = 0;
    this.updateCursorPos();
  }

  private jumpToBottom() {
    if (!this.textareaEl) return;
    this.textareaEl.selectionStart = this.textareaEl.selectionEnd = this.textareaEl.value.length;
    this.updateCursorPos();
  }

  private moveToNextWord() {
    if (!this.textareaEl) return;
    const text = this.textareaEl.value;
    let pos = this.textareaEl.selectionStart;
    while (pos < text.length && /\S/.test(text[pos])) pos++;
    while (pos < text.length && /\s/.test(text[pos])) pos++;
    this.textareaEl.selectionStart = this.textareaEl.selectionEnd = pos;
    this.updateCursorPos();
  }

  private moveToPrevWord() {
    if (!this.textareaEl) return;
    const text = this.textareaEl.value;
    let pos = this.textareaEl.selectionStart - 1;
    while (pos > 0 && /\s/.test(text[pos])) pos--;
    while (pos > 0 && /\S/.test(text[pos - 1])) pos--;
    this.textareaEl.selectionStart = this.textareaEl.selectionEnd = Math.max(0, pos);
    this.updateCursorPos();
  }

  private deleteCharUnderCursor() {
    if (!this.textareaEl) return;
    this.recordUndo();
    const pos = this.textareaEl.selectionStart;
    const text = this.textareaEl.value;
    if (pos >= text.length) return;
    this.textareaEl.value = text.slice(0, pos) + text.slice(pos + 1);
    this.textareaEl.selectionStart = this.textareaEl.selectionEnd = pos;
    this.content = this.textareaEl.value;
    this.updateCursorPos();
  }

  private deleteLine() {
    if (!this.textareaEl) return;
    this.recordUndo();
    const text = this.textareaEl.value;
    const pos = this.textareaEl.selectionStart;
    const lineStart = text.slice(0, pos).lastIndexOf('\n') + 1;
    const nextNewline = text.indexOf('\n', pos);
    const lineEnd = nextNewline === -1 ? text.length : nextNewline + 1;

    this.register = text.slice(lineStart, lineEnd);
    this.textareaEl.value = text.slice(0, lineStart) + text.slice(lineEnd);
    this.textareaEl.selectionStart = this.textareaEl.selectionEnd = Math.min(lineStart, this.textareaEl.value.length);
    this.content = this.textareaEl.value;
    this.message = '1 line less';
    this.updateStatus();
  }

  private yankLine() {
    if (!this.textareaEl) return;
    const text = this.textareaEl.value;
    const pos = this.textareaEl.selectionStart;
    const lineStart = text.slice(0, pos).lastIndexOf('\n') + 1;
    const nextNewline = text.indexOf('\n', pos);
    const lineEnd = nextNewline === -1 ? text.length : nextNewline + 1;

    this.register = text.slice(lineStart, lineEnd);
    this.message = '1 line yanked';
    this.updateStatus();
  }

  private pasteRegister(above: boolean) {
    if (!this.textareaEl || !this.register) return;
    this.recordUndo();
    const text = this.textareaEl.value;
    const pos = this.textareaEl.selectionStart;

    let pastePos = 0;
    if (above) {
      pastePos = text.slice(0, pos).lastIndexOf('\n') + 1;
    } else {
      const nextNewline = text.indexOf('\n', pos);
      pastePos = nextNewline === -1 ? text.length : nextNewline + 1;
    }

    const reg = this.register.endsWith('\n') ? this.register : this.register + '\n';
    this.textareaEl.value = text.slice(0, pastePos) + reg + text.slice(pastePos);
    this.textareaEl.selectionStart = this.textareaEl.selectionEnd = pastePos;
    this.content = this.textareaEl.value;
    this.message = '1 line pasted';
    this.updateStatus();
  }

  private openNewLineBelow() {
    if (!this.textareaEl) return;
    this.recordUndo();
    const text = this.textareaEl.value;
    const pos = this.textareaEl.selectionStart;
    const nextNewline = text.indexOf('\n', pos);
    const pastePos = nextNewline === -1 ? text.length : nextNewline;

    this.textareaEl.value = text.slice(0, pastePos) + '\n' + text.slice(pastePos);
    this.textareaEl.selectionStart = this.textareaEl.selectionEnd = pastePos + 1;
    this.content = this.textareaEl.value;
    this.updateCursorPos();
  }

  private openNewLineAbove() {
    if (!this.textareaEl) return;
    this.recordUndo();
    const text = this.textareaEl.value;
    const pos = this.textareaEl.selectionStart;
    const lineStart = text.slice(0, pos).lastIndexOf('\n') + 1;

    this.textareaEl.value = text.slice(0, lineStart) + '\n' + text.slice(lineStart);
    this.textareaEl.selectionStart = this.textareaEl.selectionEnd = lineStart;
    this.content = this.textareaEl.value;
    this.updateCursorPos();
  }

  private undo() {
    if (!this.textareaEl || this.undoHistory.length <= 1) {
      this.message = 'Already at oldest change';
      this.updateStatus();
      return;
    }
    const current = this.undoHistory.pop()!;
    this.redoHistory.push(current);
    const prev = this.undoHistory[this.undoHistory.length - 1];
    this.textareaEl.value = prev;
    this.content = prev;
    this.message = '1 change undone';
    this.updateStatus();
  }

  private redo() {
    if (!this.textareaEl || this.redoHistory.length === 0) {
      this.message = 'Already at newest change';
      this.updateStatus();
      return;
    }
    const next = this.redoHistory.pop()!;
    this.undoHistory.push(next);
    this.textareaEl.value = next;
    this.content = next;
    this.message = '1 change redone';
    this.updateStatus();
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

    // Ex substitution: :%s/find/replace/g or :s/find/replace/g
    const sMatch = raw.match(/^:%?s(.)(.*?)\1(.*?)\1([a-zA-Z]*)$/);
    if (sMatch && this.textareaEl) {
      const pat = sMatch[2];
      const rep = sMatch[3];
      const flags = sMatch[4];
      try {
        const regex = new RegExp(pat, flags.includes('g') ? 'g' : '');
        this.recordUndo();
        const prev = this.textareaEl.value;
        this.textareaEl.value = prev.replace(regex, rep);
        this.content = this.textareaEl.value;
        this.message = 'Substitution complete';
      } catch (e: any) {
        this.message = `E486: Pattern error: ${e?.message || 'invalid regex'}`;
      }
      this.mode = 'NORMAL';
      this.commandBuffer = '';
      this.updateStatus();
      return;
    }

    // Jump to line number: :<number>
    if (/^:\d+$/.test(raw)) {
      const lineNum = parseInt(raw.slice(1), 10) - 1;
      this.jumpToLine(lineNum);
      this.mode = 'NORMAL';
      this.commandBuffer = '';
      this.updateStatus();
      return;
    }

    this.message = `E492: Not an editor command: ${raw.slice(1)}`;
    this.mode = 'NORMAL';
    this.commandBuffer = '';
    this.updateStatus();
  }

  private jumpToLine(targetLine: number) {
    if (!this.textareaEl) return;
    const lines = this.textareaEl.value.split('\n');
    const line = Math.max(0, Math.min(lines.length - 1, targetLine));
    let pos = 0;
    for (let i = 0; i < line; i++) pos += lines[i].length + 1;
    this.textareaEl.selectionStart = this.textareaEl.selectionEnd = pos;
    this.updateCursorPos();
  }

  stop() {
    if (!this.isActive) return;
    this.isActive = false;
    this.mountEl.innerHTML = '';
    if (this.onExitCallback) {
      this.onExitCallback();
    }
  }
}

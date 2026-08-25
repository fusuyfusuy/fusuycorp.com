import type { VirtualFileSystem } from './vfs.ts';
import { escapeHtml } from './ansi.ts';

export class NanoEditor {
  private mountEl: HTMLElement;
  private vfs: VirtualFileSystem;
  isActive: boolean = false;
  private filename: string = '';
  private content: string = '';
  private initialContent: string = '';
  private isModified: boolean = false;
  private onExitCallback: (() => void) | null = null;
  private statusMessage: string = '';
  private killBuffer: string = '';
  private promptMode: 'NONE' | 'SAVE_FILENAME' | 'CONFIRM_EXIT' | 'SEARCH' = 'NONE';
  private promptInput: string = '';

  private textareaEl: HTMLTextAreaElement | null = null;
  private headerEl: HTMLElement | null = null;
  private statusEl: HTMLElement | null = null;
  private promptEl: HTMLElement | null = null;
  private cursorInfoEl: HTMLElement | null = null;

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
    this.isModified = false;
    this.promptMode = 'NONE';
    this.promptInput = '';
    this.killBuffer = '';
    this.statusMessage = content ? `[ Read ${content.split('\n').length} lines ]` : '[ New File ]';
    this.onExitCallback = onExit || null;

    this.mountEl.innerHTML = '';

    const container = document.createElement('div');
    container.className = 'p-3 bg-black border-2 border-[#00f0ff] font-mono text-xs my-2 shadow-[4px_4px_0px_0px_#000] relative space-y-2 select-text';

    // 1. Header Bar
    const header = document.createElement('div');
    header.className = 'bg-[#00f0ff] text-black px-2 py-0.5 font-black text-xs flex justify-between items-center';
    this.headerEl = header;
    this.updateHeader();
    container.appendChild(header);

    // 2. Main Editor Textarea
    const textarea = document.createElement('textarea');
    textarea.className = 'w-full h-48 bg-neutral-950 border border-neutral-800 text-neutral-200 p-2.5 font-mono text-xs focus:outline-none focus:border-[#ffe600] leading-relaxed resize-none';
    textarea.spellcheck = false;
    textarea.value = this.content;
    this.textareaEl = textarea;
    container.appendChild(textarea);

    // 3. Status & Prompt Bar
    const statusBox = document.createElement('div');
    statusBox.className = 'bg-neutral-900 border border-neutral-700 px-2 py-1 flex justify-between items-center text-[11px] font-bold';
    
    const statusText = document.createElement('span');
    statusText.className = 'text-[#ffe600] font-mono';
    statusText.textContent = this.statusMessage;
    this.statusEl = statusText;

    const cursorInfo = document.createElement('span');
    cursorInfo.className = 'text-neutral-400 font-mono text-[10px]';
    cursorInfo.textContent = 'Line 1, Col 1';
    this.cursorInfoEl = cursorInfo;

    statusBox.appendChild(statusText);
    statusBox.appendChild(cursorInfo);
    container.appendChild(statusBox);

    // 4. Interactive Prompt Bar (for ^O, ^X, ^W)
    const promptRow = document.createElement('div');
    promptRow.className = 'hidden bg-neutral-800 text-white px-2 py-1 text-xs font-mono border border-neutral-600';
    this.promptEl = promptRow;
    container.appendChild(promptRow);

    // 5. GNU Nano 2-Row Shortcut Legend
    const legend = document.createElement('div');
    legend.className = 'grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-x-2 gap-y-0.5 text-[11px] bg-neutral-950 p-2 border border-neutral-800 font-mono';
    legend.innerHTML = `
      <div><span class="text-black bg-white px-1 font-bold">^G</span> <span class="text-neutral-300">Get Help</span></div>
      <div><span class="text-black bg-white px-1 font-bold">^O</span> <span class="text-neutral-300">WriteOut</span></div>
      <div><span class="text-black bg-white px-1 font-bold">^W</span> <span class="text-neutral-300">Where Is</span></div>
      <div><span class="text-black bg-white px-1 font-bold">^K</span> <span class="text-neutral-300">Cut Text</span></div>
      <div><span class="text-black bg-white px-1 font-bold">^J</span> <span class="text-neutral-300">Justify</span></div>
      <div><span class="text-black bg-white px-1 font-bold">^C</span> <span class="text-neutral-300">Cur Pos</span></div>
      <div><span class="text-black bg-white px-1 font-bold">^X</span> <span class="text-neutral-300">Exit</span></div>
      <div><span class="text-black bg-white px-1 font-bold">^R</span> <span class="text-neutral-300">Read File</span></div>
      <div><span class="text-black bg-white px-1 font-bold">^\\</span> <span class="text-neutral-300">Replace</span></div>
      <div><span class="text-black bg-white px-1 font-bold">^U</span> <span class="text-neutral-300">Paste Text</span></div>
      <div><span class="text-black bg-white px-1 font-bold">^T</span> <span class="text-neutral-300">To Spell</span></div>
      <div><span class="text-black bg-white px-1 font-bold">^_</span> <span class="text-neutral-300">Go To Line</span></div>
    `;
    container.appendChild(legend);

    this.mountEl.appendChild(container);

    textarea.addEventListener('input', () => {
      this.content = textarea.value;
      this.isModified = this.content !== this.initialContent;
      this.updateHeader();
      this.updateCursorPos();
    });

    textarea.addEventListener('click', () => this.updateCursorPos());
    textarea.addEventListener('keyup', () => this.updateCursorPos());

    textarea.addEventListener('keydown', (e) => {
      this.handleKeyDown(e);
    });

    setTimeout(() => textarea.focus(), 30);
  }

  private updateHeader() {
    if (!this.headerEl) return;
    this.headerEl.innerHTML = `
      <span>GNU nano 8.0 // ${escapeHtml(this.filename)}</span>
      <span>${this.isModified ? '<strong class="text-red-600 bg-white px-1">[ Modified ]</strong>' : '[ Ready ]'}</span>
    `;
  }

  private updateCursorPos() {
    if (!this.textareaEl || !this.cursorInfoEl) return;
    const pos = this.textareaEl.selectionStart;
    const textBefore = this.textareaEl.value.slice(0, pos);
    const lines = textBefore.split('\n');
    const lineNum = lines.length;
    const colNum = lines[lines.length - 1].length + 1;
    const totalLines = this.textareaEl.value.split('\n').length;
    this.cursorInfoEl.textContent = `Line ${lineNum}/${totalLines}, Col ${colNum}`;
  }

  private updateStatus(msg: string) {
    this.statusMessage = msg;
    if (this.statusEl) {
      this.statusEl.textContent = msg;
    }
  }

  handleKeyDown(e: KeyboardEvent) {
    if (!this.isActive || !this.textareaEl) return;

    // Handle prompt mode interactions (e.g. Save As filename, Confirm Exit)
    if (this.promptMode !== 'NONE') {
      this.handlePromptKey(e);
      return;
    }

    // Ctrl+O: WriteOut (Save)
    if (e.ctrlKey && (e.key === 'o' || e.key === 'O')) {
      e.preventDefault();
      this.promptMode = 'SAVE_FILENAME';
      this.promptInput = this.filename;
      this.showPrompt(`File Name to Write: `, this.promptInput);
      return;
    }

    // Ctrl+X: Exit
    if (e.ctrlKey && (e.key === 'x' || e.key === 'X')) {
      e.preventDefault();
      if (this.isModified) {
        this.promptMode = 'CONFIRM_EXIT';
        this.showPrompt(`Save modified buffer? (Y=Yes, N=No, C=Cancel): `, '');
      } else {
        this.stop();
      }
      return;
    }

    // Ctrl+K: Cut current line to kill ring
    if (e.ctrlKey && (e.key === 'k' || e.key === 'K')) {
      e.preventDefault();
      this.cutLine();
      return;
    }

    // Ctrl+U: Paste line from kill ring
    if (e.ctrlKey && (e.key === 'u' || e.key === 'U')) {
      e.preventDefault();
      this.pasteLine();
      return;
    }

    // Ctrl+C: Report cursor position
    if (e.ctrlKey && (e.key === 'c' || e.key === 'C')) {
      e.preventDefault();
      this.reportPosition();
      return;
    }

    // Ctrl+W: Where Is (Search)
    if (e.ctrlKey && (e.key === 'w' || e.key === 'W')) {
      e.preventDefault();
      this.promptMode = 'SEARCH';
      this.promptInput = '';
      this.showPrompt(`Search: `, '');
      return;
    }

    // Tab key indentation support
    if (e.key === 'Tab') {
      e.preventDefault();
      const start = this.textareaEl.selectionStart;
      const end = this.textareaEl.selectionEnd;
      this.textareaEl.value = this.textareaEl.value.substring(0, start) + '  ' + this.textareaEl.value.substring(end);
      this.textareaEl.selectionStart = this.textareaEl.selectionEnd = start + 2;
      this.content = this.textareaEl.value;
      this.isModified = true;
      this.updateHeader();
    }
  }

  private handlePromptKey(e: KeyboardEvent) {
    if (!this.textareaEl) return;

    if (e.key === 'Escape' || (e.ctrlKey && e.key === 'c')) {
      e.preventDefault();
      this.hidePrompt();
      this.updateStatus('[ Cancelled ]');
      this.promptMode = 'NONE';
      this.textareaEl.focus();
      return;
    }

    if (this.promptMode === 'CONFIRM_EXIT') {
      e.preventDefault();
      const key = e.key.toUpperCase();
      if (key === 'Y') {
        this.vfs.writeFile(this.filename, this.content);
        this.stop();
      } else if (key === 'N') {
        this.stop();
      } else {
        this.hidePrompt();
        this.updateStatus('[ Cancelled ]');
        this.promptMode = 'NONE';
        this.textareaEl.focus();
      }
      return;
    }

    if (this.promptMode === 'SAVE_FILENAME') {
      if (e.key === 'Enter') {
        e.preventDefault();
        const target = this.promptInput.trim() || this.filename;
        const res = this.vfs.writeFile(target, this.content);
        if (res.success) {
          this.filename = target;
          this.initialContent = this.content;
          this.isModified = false;
          this.updateHeader();
          this.updateStatus(`[ Wrote ${this.content.split('\n').length} lines to ${target} ]`);
        } else {
          this.updateStatus(`[ Error: ${res.error} ]`);
        }
        this.hidePrompt();
        this.promptMode = 'NONE';
        this.textareaEl.focus();
        return;
      }

      if (e.key === 'Backspace') {
        e.preventDefault();
        this.promptInput = this.promptInput.slice(0, -1);
        this.showPrompt(`File Name to Write: `, this.promptInput);
        return;
      }

      if (e.key.length === 1 && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        this.promptInput += e.key;
        this.showPrompt(`File Name to Write: `, this.promptInput);
        return;
      }
    }

    if (this.promptMode === 'SEARCH') {
      if (e.key === 'Enter') {
        e.preventDefault();
        this.executeSearch(this.promptInput);
        this.hidePrompt();
        this.promptMode = 'NONE';
        this.textareaEl.focus();
        return;
      }

      if (e.key === 'Backspace') {
        e.preventDefault();
        this.promptInput = this.promptInput.slice(0, -1);
        this.showPrompt(`Search: `, this.promptInput);
        return;
      }

      if (e.key.length === 1 && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        this.promptInput += e.key;
        this.showPrompt(`Search: `, this.promptInput);
        return;
      }
    }
  }

  private showPrompt(label: string, value: string) {
    if (!this.promptEl) return;
    this.promptEl.classList.remove('hidden');
    this.promptEl.innerHTML = `<span class="text-[#ffe600] font-bold">${escapeHtml(label)}</span><span class="text-white underline font-bold">${escapeHtml(value)}</span><span class="animate-pulse">_</span>`;
  }

  private hidePrompt() {
    if (!this.promptEl) return;
    this.promptEl.classList.add('hidden');
  }

  private cutLine() {
    if (!this.textareaEl) return;
    const text = this.textareaEl.value;
    const pos = this.textareaEl.selectionStart;
    const before = text.slice(0, pos);
    const after = text.slice(pos);

    const lineStart = before.lastIndexOf('\n') + 1;
    const nextNewline = after.indexOf('\n');
    const lineEnd = nextNewline === -1 ? text.length : pos + nextNewline + 1;

    const line = text.slice(lineStart, lineEnd);
    this.killBuffer = line;
    this.textareaEl.value = text.slice(0, lineStart) + text.slice(lineEnd);
    this.textareaEl.selectionStart = this.textareaEl.selectionEnd = lineStart;
    this.content = this.textareaEl.value;
    this.isModified = true;
    this.updateHeader();
    this.updateStatus(`[ Cut 1 line ]`);
  }

  private pasteLine() {
    if (!this.textareaEl || !this.killBuffer) return;
    const pos = this.textareaEl.selectionStart;
    const text = this.textareaEl.value;
    this.textareaEl.value = text.slice(0, pos) + this.killBuffer + text.slice(pos);
    this.textareaEl.selectionStart = this.textareaEl.selectionEnd = pos + this.killBuffer.length;
    this.content = this.textareaEl.value;
    this.isModified = true;
    this.updateHeader();
    this.updateStatus(`[ Pasted line ]`);
  }

  private reportPosition() {
    if (!this.textareaEl) return;
    const pos = this.textareaEl.selectionStart;
    const text = this.textareaEl.value;
    const lines = text.slice(0, pos).split('\n');
    const totalLines = text.split('\n').length;
    const line = lines.length;
    const col = lines[lines.length - 1].length + 1;
    this.updateStatus(`line ${line}/${totalLines} (${Math.round((line / totalLines) * 100)}%), col ${col}/${lines[lines.length - 1].length + 1}, char ${pos}/${text.length}`);
  }

  private executeSearch(query: string) {
    if (!this.textareaEl || !query) return;
    const text = this.textareaEl.value;
    const currentPos = this.textareaEl.selectionEnd;
    let matchIdx = text.indexOf(query, currentPos);
    if (matchIdx === -1) {
      matchIdx = text.indexOf(query, 0);
    }

    if (matchIdx !== -1) {
      this.textareaEl.focus();
      this.textareaEl.setSelectionRange(matchIdx, matchIdx + query.length);
      this.updateStatus(`[ Found "${query}" ]`);
      this.updateCursorPos();
    } else {
      this.updateStatus(`[ "${query}" not found ]`);
    }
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

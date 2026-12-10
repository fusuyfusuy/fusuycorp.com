// Lightweight In-Terminal Multiplexer & Split Pane Engine (tmux)
// Supports split panes, bottom tmux status line, and multi-session telemetry

export class TmuxManager {
  private overlay: HTMLElement;
  private outputEl: HTMLElement;
  public isSplitActive: boolean = false;
  private splitDirection: 'horizontal' | 'vertical' = 'horizontal';
  private secondaryContainer: HTMLElement | null = null;
  private statusLine: HTMLElement | null = null;
  private observer: MutationObserver | null = null;

  constructor(overlay: HTMLElement, outputEl: HTMLElement) {
    this.overlay = overlay;
    this.outputEl = outputEl;
  }

  public split(direction: 'horizontal' | 'vertical' = 'horizontal', initialHtml?: string): boolean {
    if (this.isSplitActive) {
      this.closeSplit();
    }

    this.splitDirection = direction;
    this.isSplitActive = true;

    // Create split layout container
    const parent = this.outputEl.parentElement;
    if (!parent) return false;

    // Wrap output in split container
    const splitWrapper = document.createElement('div');
    splitWrapper.id = 'tmux-split-wrapper';
    splitWrapper.className = `w-full flex-1 flex ${direction === 'vertical' ? 'flex-row' : 'flex-col'} overflow-hidden gap-1 bg-black p-1 border border-[#00f0ff]/40 relative`;

    const pane1 = document.createElement('div');
    pane1.id = 'tmux-pane-1';
    pane1.className = 'flex-1 overflow-y-auto bg-black/80 p-2 border border-neutral-800 rounded';
    pane1.innerHTML = this.outputEl.innerHTML;

    // Setup real-time mirror from outputEl to pane1
    if (typeof MutationObserver !== 'undefined') {
      this.observer = new MutationObserver(() => {
        if (pane1 && this.isSplitActive) {
          pane1.innerHTML = this.outputEl.innerHTML;
          pane1.scrollTop = pane1.scrollHeight;
        }
      });
      this.observer.observe(this.outputEl, { childList: true, subtree: true, characterData: true });
    }

    const paneDivider = document.createElement('div');
    paneDivider.className = direction === 'vertical' 
      ? 'w-1 bg-[#00f0ff]/40 hover:bg-[#00f0ff] cursor-col-resize' 
      : 'h-1 bg-[#00f0ff]/40 hover:bg-[#00f0ff] cursor-row-resize';

    const pane2 = document.createElement('div');
    pane2.id = 'tmux-pane-2';
    pane2.className = 'flex-1 overflow-y-auto bg-[#0a0c10] p-2 border border-neutral-800 rounded font-mono text-xs text-neutral-300 relative';
    pane2.innerHTML = initialHtml || `
      <div class="flex items-center justify-between text-[11px] text-[#ffe600] border-b border-neutral-800 pb-1 mb-2 font-bold">
        <span>TMUX PANE 2 // ACTIVE SUB-SHELL</span>
        <span class="text-neutral-500">TYPE 'tmux kill-pane' TO CLOSE</span>
      </div>
      <div class="text-[#00f0ff]">[pirate-sh sub-session attached: pts/2]</div>
      <div class="text-neutral-400">Ready for telemetry, monitoring, or concurrent execution.</div>
    `;

    splitWrapper.appendChild(pane1);
    splitWrapper.appendChild(paneDivider);
    splitWrapper.appendChild(pane2);

    this.secondaryContainer = pane2;

    // Tmux Green Status Line
    const status = document.createElement('div');
    status.id = 'tmux-status-bar';
    status.className = 'w-full bg-[#10b981] text-black px-2 py-0.5 text-[11px] font-bold font-mono flex items-center justify-between select-none shrink-0';
    status.innerHTML = `
      <div class="flex items-center space-x-2">
        <span class="bg-black text-[#10b981] px-1.5 py-0.2">[pirate-press]</span>
        <span>0:zsh*</span>
        <span class="text-neutral-800">1:sub-pane-</span>
      </div>
      <div class="flex items-center space-x-3 text-[10px]">
        <span>"${direction.toUpperCase()} SPLIT"</span>
        <span>${new Date().toLocaleTimeString()}</span>
      </div>
    `;
    this.statusLine = status;

    // Replace output view with split wrapper and insert status bar above inputBar
    this.outputEl.classList.add('hidden');
    parent.insertBefore(splitWrapper, this.outputEl);
    const inputBar = document.getElementById('terminal-input-bar');
    if (inputBar && inputBar.parentElement === parent) {
      parent.insertBefore(status, inputBar);
    } else {
      parent.appendChild(status);
    }

    return true;
  }

  public closeSplit(): boolean {
    if (!this.isSplitActive) return false;
    this.isSplitActive = false;

    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }

    const wrapper = document.getElementById('tmux-split-wrapper');
    const pane1 = document.getElementById('tmux-pane-1');
    if (pane1 && this.outputEl) {
      if (pane1.innerHTML && pane1.innerHTML !== this.outputEl.innerHTML) {
        this.outputEl.innerHTML = pane1.innerHTML;
      }
    }

    if (wrapper) wrapper.remove();
    if (this.statusLine) this.statusLine.remove();

    this.outputEl.classList.remove('hidden');
    this.outputEl.scrollTop = this.outputEl.scrollHeight;
    this.secondaryContainer = null;
    this.statusLine = null;
    return true;
  }

  public writeToPane2(html: string) {
    if (this.secondaryContainer) {
      const line = document.createElement('div');
      line.innerHTML = html;
      this.secondaryContainer.appendChild(line);
      this.secondaryContainer.scrollTop = this.secondaryContainer.scrollHeight;
    }
  }
}

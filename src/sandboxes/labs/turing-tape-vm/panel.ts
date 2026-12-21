/**
 * Creative Brutalist Interactive State-Transition Table, TNF Compiler Bar,
 * and Plus Mode Busy Beaver Hunter DOM Panel for `turing-tape-vm`.
 * Renders as a collapsible bottom-right brutalist console inside `host.stageSlot`
 * (`stageSlotMode: 'overlay'`) and cleans up all listeners/DOM on dispose().
 */

import {
  HALT_STATE,
  STATE_COLORS,
  STATE_LABELS,
  UNDEF_STATE,
  formatTnfString,
  mutateTransition,
  parseTnfString,
  type BbHunterSession,
  type MoveDir,
  type TuringMachineTable,
  type TuringVmState,
} from './core.ts';

export interface TuringPanelCallbacks {
  onApplyTable: (table: TuringMachineTable, initialTape?: string) => void;
  onHunterToggle: () => void;
  onHunterReset: (numStates: number, stepLimit: number) => void;
  onLoadHunterTnf: (tnf: string) => void;
}

export interface TuringPanelViewState {
  vm: TuringVmState;
  locale: 'tr' | 'en';
  plusActive: boolean;
  hunterRunning: boolean;
  hunterSession: BbHunterSession;
  hunterRate: number;
}

export class TuringInspectorPanel {
  private root: HTMLElement;
  private cb: TuringPanelCallbacks;
  private locale: 'tr' | 'en';
  private ac = new AbortController();

  private dockEl!: HTMLDivElement;
  private bodyEl!: HTMLDivElement;
  private collapseBtn!: HTMLButtonElement;
  private titleEl!: HTMLSpanElement;
  private collapsed = false;

  private tnfInput!: HTMLInputElement;
  private tnfStatus!: HTMLSpanElement;
  private tableBody!: HTMLTableSectionElement;
  private editorBar!: HTMLDivElement;
  private hunterBox!: HTMLDivElement;
  private hunterStats!: HTMLDivElement;
  private hunterList!: HTMLDivElement;
  private hunterBtn!: HTMLButtonElement;
  private hunterStatesSel!: HTMLSelectElement;
  private hunterCapSel!: HTMLSelectElement;

  private lastTableSig = '';
  private lastActiveSlot = -1;
  private lastHunterTested = -1;
  private lastHunterRunning = false;
  private lastRecordsSig = '__init__';
  private lastPlusActive = false;
  private lastHitsFrame = 0;

  private currentTable: TuringMachineTable | null = null;
  private lastInlineEditTnf = '';
  private editingSlot: { stateIdx: number; sym: 0 | 1 } | null = null;

  constructor(container: HTMLElement, locale: 'tr' | 'en', callbacks: TuringPanelCallbacks) {
    this.root = container;
    this.locale = locale;
    this.cb = callbacks;
    this.collapsed = typeof window !== 'undefined' && window.innerWidth < 960;
    this.buildDom();
  }

  public setCollapsed(next: boolean): void {
    this.collapsed = next;
    this.applyCollapsedUi();
  }

  public isCollapsed(): boolean {
    return this.collapsed;
  }

  private applyCollapsedUi(): void {
    const tr = this.locale === 'tr';
    this.bodyEl.style.display = this.collapsed ? 'none' : 'flex';
    this.dockEl.style.width = this.collapsed ? 'auto' : 'min(410px, calc(100% - 24px))';
    this.collapseBtn.textContent = this.collapsed ? '+' : '−';
    this.collapseBtn.setAttribute('aria-expanded', String(!this.collapsed));
    this.collapseBtn.setAttribute(
      'aria-label',
      this.collapsed ? (tr ? 'TNF Tablosunu Aç' : 'Expand TNF Table') : tr ? 'TNF Tablosunu Daralt' : 'Collapse TNF Table'
    );
  }

  private buildDom(): void {
    const tr = this.locale === 'tr';
    const signal = this.ac.signal;

    this.root.innerHTML = '';

    this.dockEl = document.createElement('div');
    this.dockEl.className = 'turing-inspector-dock';
    this.dockEl.style.cssText =
      'position:absolute;right:12px;bottom:28px;z-index:15;pointer-events:auto;background:rgba(9,9,11,0.94);color:#E4E4E7;border:2px solid #000;box-shadow:4px 4px 0 #000;font-family:"JetBrains Mono",ui-monospace,monospace;font-size:11px;backdrop-filter:blur(6px);';

    // Stop pointer events from leaking onto the underlying canvas
    this.dockEl.addEventListener('pointerdown', (e) => e.stopPropagation(), { signal });
    this.dockEl.addEventListener('wheel', (e) => e.stopPropagation(), { signal, passive: true });

    // Header bar
    const header = document.createElement('div');
    header.style.cssText =
      'display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 8px;background:#18181B;border-bottom:2px solid #000;cursor:pointer;user-select:none;';

    const titleWrap = document.createElement('div');
    titleWrap.style.cssText = 'display:flex;align-items:center;gap:6px;';

    const swatch = document.createElement('span');
    swatch.style.cssText = 'display:inline-block;width:9px;height:9px;background:#F59E0B;border:1px solid #000;';

    this.titleEl = document.createElement('span');
    this.titleEl.textContent = tr ? 'δ(Q,Σ) TNF TABLOSU' : 'δ(Q,Σ) TNF MATRIX';
    this.titleEl.style.cssText = 'font-weight:800;letter-spacing:0.05em;color:#FAFAFA;font-size:10px;';

    titleWrap.append(swatch, this.titleEl);

    this.collapseBtn = document.createElement('button');
    this.collapseBtn.type = 'button';
    this.collapseBtn.style.cssText =
      'background:#F59E0B;color:#09090B;border:2px solid #000;width:20px;height:20px;line-height:14px;font-weight:900;font-size:13px;cursor:pointer;padding:0;text-align:center;';

    const toggleCollapse = () => {
      this.collapsed = !this.collapsed;
      this.applyCollapsedUi();
    };
    header.addEventListener('click', toggleCollapse, { signal });
    this.collapseBtn.addEventListener(
      'click',
      (e) => {
        e.stopPropagation();
        toggleCollapse();
      },
      { signal }
    );

    header.append(titleWrap, this.collapseBtn);
    this.dockEl.appendChild(header);

    // Collapsible body
    this.bodyEl = document.createElement('div');
    this.bodyEl.style.cssText =
      'display:flex;flex-direction:column;gap:8px;padding:8px;max-height:310px;overflow-y:auto;';

    // 1. Live TNF compiler bar
    const tnfRow = document.createElement('div');
    tnfRow.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;gap:5px;';

    const tnfLbl = document.createElement('span');
    tnfLbl.textContent = 'TNF';
    tnfLbl.style.cssText =
      'background:#F59E0B;color:#09090B;font-weight:800;padding:3px 5px;border:2px solid #000;font-size:10px;';

    this.tnfInput = document.createElement('input');
    this.tnfInput.type = 'text';
    this.tnfInput.spellcheck = false;
    this.tnfInput.autocomplete = 'off';
    this.tnfInput.setAttribute('aria-label', tr ? 'TNF Kural Dizesi' : 'TNF Rule String');
    this.tnfInput.style.cssText =
      'flex:1;min-width:150px;background:#18181B;color:#FAFAFA;border:2px solid #3F3F46;padding:3px 6px;font-family:inherit;font-size:10px;font-weight:600;outline:none;';

    const applyBtn = document.createElement('button');
    applyBtn.type = 'button';
    applyBtn.textContent = tr ? 'UYGULA' : 'APPLY';
    applyBtn.style.cssText =
      'background:#22C55E;color:#09090B;font-weight:800;padding:3px 8px;border:2px solid #000;cursor:pointer;font-size:10px;box-shadow:2px 2px 0 #000;';

    this.tnfStatus = document.createElement('span');
    this.tnfStatus.style.cssText = 'width:100%;font-size:9px;color:#A1A1AA;font-weight:600;';

    const submitTnf = () => {
      const parsed = parseTnfString(this.tnfInput.value);
      if (!parsed.ok) {
        this.tnfStatus.textContent = `ERR: ${parsed.error}`;
        this.tnfStatus.style.color = '#F87171';
        this.tnfInput.style.borderColor = '#EF4444';
        return;
      }
      this.tnfInput.style.borderColor = '#22C55E';
      this.tnfStatus.textContent = tr
        ? `GEÇERLİ · ${parsed.table.numStates}Q`
        : `VALID · ${parsed.table.numStates}Q`;
      this.tnfStatus.style.color = '#4ADE80';
      this.editingSlot = null;
      this.editorBar.style.display = 'none';
      this.cb.onApplyTable(parsed.table);
    };

    applyBtn.addEventListener('click', submitTnf, { signal });
    this.tnfInput.addEventListener(
      'keydown',
      (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          submitTnf();
        }
      },
      { signal }
    );

    tnfRow.append(tnfLbl, this.tnfInput, applyBtn, this.tnfStatus);
    this.bodyEl.appendChild(tnfRow);

    // 2. Interactive state-transition matrix
    const tableWrap = document.createElement('div');
    tableWrap.style.cssText = 'overflow-x:auto;';

    const tbl = document.createElement('table');
    tbl.style.cssText = 'width:100%;border-collapse:collapse;table-layout:fixed;';

    const thead = document.createElement('thead');
    thead.innerHTML = `<tr style="background:#18181B;color:#A1A1AA;font-size:9px;text-transform:uppercase;">
      <th style="width:46px;padding:3px 5px;border:1px solid #27272A;text-align:left;">${tr ? 'DURUM' : 'STATE'}</th>
      <th style="padding:3px 5px;border:1px solid #27272A;text-align:left;">${tr ? 'OKU 0 (YAZ/YÖN/Q)' : 'READ 0 (W/D/Q)'}</th>
      <th style="padding:3px 5px;border:1px solid #27272A;text-align:left;">${tr ? 'OKU 1 (YAZ/YÖN/Q)' : 'READ 1 (W/D/Q)'}</th>
    </tr>`;
    tbl.appendChild(thead);

    this.tableBody = document.createElement('tbody');
    this.tableBody.addEventListener(
      'click',
      (e) => {
        const target = e.target as HTMLElement | null;
        const td = target?.closest<HTMLTableCellElement>('td[data-slot]');
        if (!td || !this.currentTable) return;
        const slot = Number(td.dataset.slot);
        if (!Number.isInteger(slot) || slot < 0) return;
        const stateIdx = slot >> 1;
        const sym = (slot & 1) as 0 | 1;
        if (stateIdx >= this.currentTable.numStates) return;
        this.editingSlot = { stateIdx, sym };
        this.renderInlineEditor(this.currentTable);
      },
      { signal }
    );
    tbl.appendChild(this.tableBody);
    tableWrap.appendChild(tbl);
    this.bodyEl.appendChild(tableWrap);

    // Inline rule mutation editor bar (single delegated change + click listeners bound once)
    this.editorBar = document.createElement('div');
    this.editorBar.style.cssText =
      'display:none;flex-wrap:wrap;align-items:center;gap:5px;padding:5px 6px;background:#18181B;border:2px solid #F59E0B;';
    this.editorBar.addEventListener(
      'change',
      () => {
        if (!this.editingSlot || !this.currentTable) return;
        const { stateIdx, sym } = this.editingSlot;
        if (stateIdx >= this.currentTable.numStates) return;
        const selW = this.editorBar.querySelector<HTMLSelectElement>('select[data-role="write"]');
        const selD = this.editorBar.querySelector<HTMLSelectElement>('select[data-role="dir"]');
        const selN = this.editorBar.querySelector<HTMLSelectElement>('select[data-role="next"]');
        if (!selW || !selD || !selN) return;
        const nextTable = mutateTransition(
          this.currentTable,
          stateIdx,
          sym,
          (Number(selW.value) === 1 ? 1 : 0) as 0 | 1,
          (Number(selD.value) === 1 ? 1 : -1) as MoveDir,
          Number(selN.value)
        );
        this.currentTable = nextTable;
        this.lastInlineEditTnf = formatTnfString(nextTable);
        this.cb.onApplyTable(nextTable);
        this.renderInlineEditor(nextTable);
      },
      { signal }
    );
    this.editorBar.addEventListener(
      'click',
      (e) => {
        const target = e.target as HTMLElement | null;
        if (target?.closest('button[data-role="close"]')) {
          this.editingSlot = null;
          this.editorBar.style.display = 'none';
        }
      },
      { signal }
    );
    this.bodyEl.appendChild(this.editorBar);

    // 3. Plus Mode Live Busy Beaver Hunter panel
    this.hunterBox = document.createElement('div');
    this.hunterBox.style.cssText =
      'display:none;flex-direction:column;gap:6px;padding:7px;background:#141418;border:2px solid #F59E0B;box-shadow:3px 3px 0 #000;';

    const hunterHeader = document.createElement('div');
    hunterHeader.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;gap:5px;';

    const hunterTitle = document.createElement('span');
    hunterTitle.textContent = tr ? '⚡ PLUS: BB AVCISI' : '⚡ PLUS: BB HUNTER';
    hunterTitle.style.cssText = 'color:#F59E0B;font-weight:800;font-size:10px;margin-right:auto;';

    this.hunterStatesSel = document.createElement('select');
    this.hunterStatesSel.style.cssText =
      'background:#09090B;color:#FAFAFA;border:1px solid #52525B;padding:2px 4px;font-family:inherit;font-size:10px;';
    for (const q of [3, 4, 5]) {
      const opt = document.createElement('option');
      opt.value = String(q);
      opt.textContent = `${q}Q`;
      if (q === 4) opt.selected = true;
      this.hunterStatesSel.appendChild(opt);
    }

    this.hunterCapSel = document.createElement('select');
    this.hunterCapSel.style.cssText =
      'background:#09090B;color:#FAFAFA;border:1px solid #52525B;padding:2px 4px;font-family:inherit;font-size:10px;';
    for (const cap of [256, 1024, 4096]) {
      const opt = document.createElement('option');
      opt.value = String(cap);
      opt.textContent = `${cap}st`;
      if (cap === 1024) opt.selected = true;
      this.hunterCapSel.appendChild(opt);
    }

    this.hunterBtn = document.createElement('button');
    this.hunterBtn.type = 'button';
    this.hunterBtn.textContent = tr ? '▶ AVLA' : '▶ HUNT';
    this.hunterBtn.style.cssText =
      'background:#F59E0B;color:#09090B;font-weight:800;padding:2px 8px;border:2px solid #000;cursor:pointer;font-size:10px;';

    const hunterResetBtn = document.createElement('button');
    hunterResetBtn.type = 'button';
    hunterResetBtn.textContent = tr ? '↺' : '↺';
    hunterResetBtn.title = tr ? 'Avcıyı sıfırla' : 'Reset hunter';
    hunterResetBtn.style.cssText =
      'background:#27272A;color:#FAFAFA;font-weight:700;padding:2px 6px;border:2px solid #000;cursor:pointer;font-size:10px;';

    this.hunterBtn.addEventListener('click', () => this.cb.onHunterToggle(), { signal });
    const triggerHunterReset = () => {
      this.cb.onHunterReset(Number(this.hunterStatesSel.value), Number(this.hunterCapSel.value));
    };
    hunterResetBtn.addEventListener('click', triggerHunterReset, { signal });
    this.hunterStatesSel.addEventListener('change', triggerHunterReset, { signal });
    this.hunterCapSel.addEventListener('change', triggerHunterReset, { signal });

    hunterHeader.append(hunterTitle, this.hunterStatesSel, this.hunterCapSel, this.hunterBtn, hunterResetBtn);

    this.hunterStats = document.createElement('div');
    this.hunterStats.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;color:#D4D4D8;font-size:10px;';

    this.hunterList = document.createElement('div');
    this.hunterList.style.cssText = 'display:flex;flex-wrap:wrap;gap:4px;';
    this.hunterList.addEventListener(
      'click',
      (e) => {
        const target = e.target as HTMLElement | null;
        const btn = target?.closest<HTMLButtonElement>('button[data-tnf]');
        const tnf = btn?.dataset.tnf;
        if (tnf) {
          this.cb.onLoadHunterTnf(tnf);
        }
      },
      { signal }
    );

    this.hunterBox.append(hunterHeader, this.hunterStats, this.hunterList);
    this.bodyEl.appendChild(this.hunterBox);

    this.dockEl.appendChild(this.bodyEl);
    this.root.appendChild(this.dockEl);
    this.applyCollapsedUi();
  }

  public update(view: TuringPanelViewState): void {
    const { vm, plusActive, hunterRunning, hunterSession, hunterRate } = view;
    this.currentTable = vm.table;
    const tnf = formatTnfString(vm.table);

    if (tnf !== this.lastTableSig) {
      this.lastTableSig = tnf;
      if (document.activeElement !== this.tnfInput) {
        this.tnfInput.value = tnf;
        this.tnfInput.style.borderColor = '#3F3F46';
      }
      this.tnfStatus.textContent =
        this.locale === 'tr'
          ? `${vm.table.numStates}Q · DÜZENLEMEK İÇİN HÜCREYE TIKLA`
          : `${vm.table.numStates}Q · CLICK ANY CELL TO MUTATE`;
      this.tnfStatus.style.color = '#A1A1AA';
      this.rebuildTable(vm);
      if (this.editingSlot) {
        if (tnf === this.lastInlineEditTnf && this.editingSlot.stateIdx < vm.table.numStates) {
          this.renderInlineEditor(vm.table);
        } else {
          this.editingSlot = null;
          this.editorBar.style.display = 'none';
        }
      }
    }

    const activeSlot =
      vm.status === 'ready' || vm.status === 'running'
        ? (vm.state << 1) | vm.tape[vm.head]
        : -1;

    this.lastHitsFrame++;
    if (activeSlot !== this.lastActiveSlot || this.lastHitsFrame % 6 === 0) {
      this.lastActiveSlot = activeSlot;
      this.updateCellHighlightsAndHits(vm, activeSlot);
    }

    if (plusActive !== this.lastPlusActive) {
      this.lastPlusActive = plusActive;
      this.hunterBox.style.display = plusActive ? 'flex' : 'none';
      const tr = this.locale === 'tr';
      this.titleEl.textContent = plusActive
        ? tr
          ? '⚡ PLUS AVCI + TNF TABLOSU'
          : '⚡ PLUS HUNTER + TNF MATRIX'
        : tr
          ? 'δ(Q,Σ) TNF TABLOSU'
          : 'δ(Q,Σ) TNF MATRIX';
      if (plusActive && this.collapsed) {
        this.collapsed = false;
        this.applyCollapsedUi();
      }
    }

    if (
      plusActive &&
      (hunterSession.totalTested !== this.lastHunterTested ||
        hunterRunning !== this.lastHunterRunning)
    ) {
      this.lastHunterTested = hunterSession.totalTested;
      this.lastHunterRunning = hunterRunning;
      this.renderHunter(hunterSession, hunterRunning, hunterRate);
    }
  }

  private rebuildTable(vm: TuringVmState): void {
    const table = vm.table;
    const haltChar = table.numStates >= 8 ? 'Z' : 'H';
    this.tableBody.innerHTML = '';

    for (let s = 0; s < table.numStates; s++) {
      const tr = document.createElement('tr');
      const color = STATE_COLORS[s % STATE_COLORS.length];

      const tdState = document.createElement('td');
      tdState.style.cssText = 'padding:3px 5px;border:1px solid #27272A;font-weight:800;';
      tdState.innerHTML = `<span style="display:inline-block;width:7px;height:7px;background:${color};margin-right:4px;vertical-align:middle;"></span>${STATE_LABELS[s]}`;
      tr.appendChild(tdState);

      for (let sym = 0 as 0 | 1; sym <= 1; sym = (sym + 1) as 0 | 1) {
        const slot = (s << 1) | sym;
        const nxt = table.nextState[slot];
        const ruleStr =
          nxt === UNDEF_STATE
            ? '---'
            : `${table.writeSym[slot]}${table.moveDir[slot] === 1 ? 'R' : 'L'}${nxt === HALT_STATE ? haltChar : STATE_LABELS[nxt]}`;

        const td = document.createElement('td');
        td.dataset.slot = String(slot);
        td.style.cssText =
          'padding:3px 5px;border:1px solid #27272A;cursor:pointer;transition:background 80ms;user-select:none;';
        td.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;gap:4px;">
          <span style="font-weight:800;color:${nxt === HALT_STATE ? '#4ADE80' : nxt === UNDEF_STATE ? '#F472B6' : '#FAFAFA'};">${ruleStr}</span>
          <span data-hits="${slot}" style="font-size:9px;color:#71717A;">0</span>
        </div>`;
        tr.appendChild(td);
      }

      this.tableBody.appendChild(tr);
    }
  }

  private renderInlineEditor(table: TuringMachineTable): void {
    if (!this.editingSlot) {
      this.editorBar.style.display = 'none';
      return;
    }
    const { stateIdx, sym } = this.editingSlot;
    if (stateIdx >= table.numStates) {
      this.editingSlot = null;
      this.editorBar.style.display = 'none';
      return;
    }

    const slot = (stateIdx << 1) | sym;
    const curW = (table.writeSym[slot] ? 1 : 0) as 0 | 1;
    const curD = (table.moveDir[slot] === 1 ? 1 : -1) as MoveDir;
    const curN = table.nextState[slot];
    const tr = this.locale === 'tr';

    this.editorBar.style.display = 'flex';
    this.editorBar.innerHTML = '';

    const lbl = document.createElement('span');
    lbl.textContent = `${tr ? 'KURAL' : 'EDIT'} δ(${STATE_LABELS[stateIdx]},${sym}):`;
    lbl.style.cssText = 'color:#F59E0B;font-weight:800;font-size:10px;';

    const selW = document.createElement('select');
    selW.dataset.role = 'write';
    selW.style.cssText = 'background:#09090B;color:#FAFAFA;border:1px solid #52525B;padding:2px 4px;font-family:inherit;font-size:10px;';
    selW.innerHTML = `<option value="0"${curW === 0 ? ' selected' : ''}>W:0</option><option value="1"${curW === 1 ? ' selected' : ''}>W:1</option>`;

    const selD = document.createElement('select');
    selD.dataset.role = 'dir';
    selD.style.cssText = 'background:#09090B;color:#FAFAFA;border:1px solid #52525B;padding:2px 4px;font-family:inherit;font-size:10px;';
    selD.innerHTML = `<option value="-1"${curD === -1 ? ' selected' : ''}>←L</option><option value="1"${curD === 1 ? ' selected' : ''}>R→</option>`;

    const selN = document.createElement('select');
    selN.dataset.role = 'next';
    selN.style.cssText = 'background:#09090B;color:#FAFAFA;border:1px solid #52525B;padding:2px 4px;font-family:inherit;font-size:10px;';
    for (let i = 0; i < table.numStates; i++) {
      const opt = document.createElement('option');
      opt.value = String(i);
      opt.textContent = `→${STATE_LABELS[i]}`;
      if (curN === i) opt.selected = true;
      selN.appendChild(opt);
    }
    const optH = document.createElement('option');
    optH.value = String(HALT_STATE);
    optH.textContent = '→HALT';
    if (curN === HALT_STATE) optH.selected = true;
    selN.appendChild(optH);

    const optU = document.createElement('option');
    optU.value = String(UNDEF_STATE);
    optU.textContent = '---';
    if (curN === UNDEF_STATE) optU.selected = true;
    selN.appendChild(optU);

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.dataset.role = 'close';
    closeBtn.textContent = '✕';
    closeBtn.style.cssText =
      'margin-left:auto;background:#27272A;color:#FAFAFA;border:1px solid #52525B;padding:1px 5px;cursor:pointer;font-size:10px;';

    this.editorBar.append(lbl, selW, selD, selN, closeBtn);
  }

  private updateCellHighlightsAndHits(vm: TuringVmState, activeSlot: number): void {
    const cells = this.tableBody.querySelectorAll<HTMLTableCellElement>('td[data-slot]');
    for (let i = 0; i < cells.length; i++) {
      const td = cells[i];
      const slot = Number(td.dataset.slot);
      const isAct = slot === activeSlot;
      td.style.background = isAct ? 'rgba(245, 158, 11, 0.22)' : 'transparent';
      td.style.outline = isAct ? '1px solid #F59E0B' : 'none';
      const hitEl = td.querySelector<HTMLSpanElement>(`span[data-hits="${slot}"]`);
      if (hitEl) {
        const h = vm.transitionHits[slot];
        hitEl.textContent =
          h >= 1_000_000 ? `${(h / 1_000_000).toFixed(1)}M` : h >= 1000 ? `${(h / 1000).toFixed(1)}k` : String(h);
      }
    }
  }

  private renderHunter(session: BbHunterSession, running: boolean, rate: number): void {
    const tr = this.locale === 'tr';
    this.hunterBtn.textContent = running ? (tr ? '❚❚ DUR' : '❚❚ PAUSE') : tr ? '▶ AVLA' : '▶ HUNT';
    this.hunterBtn.style.background = running ? '#EF4444' : '#F59E0B';
    this.hunterBtn.style.color = running ? '#FFFFFF' : '#09090B';

    const bestS = session.bestSteps ? `S=${session.bestSteps.steps}` : '—';
    const bestSig = session.bestOnes ? `Σ=${session.bestOnes.ones}` : '—';
    this.hunterStats.innerHTML = `
      <span>${tr ? 'TEST' : 'TESTED'}: <b>${session.totalTested.toLocaleString('en-US')}</b></span>
      <span>${tr ? 'DURAN' : 'HALT'}: <b>${session.haltedCount.toLocaleString('en-US')}</b></span>
      <span><b>${running ? `${Math.round(rate).toLocaleString('en-US')}/s` : '0/s'}</b></span>
      <span style="color:#4ADE80;"><b>${bestS}</b></span>
      <span style="color:#38BDF8;"><b>${bestSig}</b></span>
    `;

    const recordsSig = session.recentRecords.map((r) => `${r.tnf}:${r.steps}:${r.ones}`).join('|');
    if (recordsSig !== this.lastRecordsSig) {
      this.lastRecordsSig = recordsSig;
      this.hunterList.innerHTML = '';
      for (const rec of session.recentRecords) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.dataset.tnf = rec.tnf;
        btn.textContent = `S=${rec.steps} · Σ=${rec.ones} · ${rec.tnf}`;
        btn.title = tr ? 'Ana Turing bandına yükle' : 'Load onto main Turing tape';
        btn.style.cssText =
          'background:#18181B;color:#E4E4E7;border:1px solid #3F3F46;padding:2px 5px;font-family:inherit;font-size:9px;cursor:pointer;';
        this.hunterList.appendChild(btn);
      }
    }
  }

  public dispose(): void {
    this.ac.abort();
    this.root.innerHTML = '';
  }
}

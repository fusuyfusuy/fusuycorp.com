import { VirtualFileSystem } from './vfs.ts';
import { CommandDispatcher } from './commands.ts';
import { RabbitholeGame } from './rabbithole.ts';
import { SnakeGame } from './snake.ts';
import { PipesGame } from './pipes.ts';
import { LessPager } from './less.ts';
import { VimEditor } from './vim.ts';
import { NanoEditor } from './nano.ts';
import { StarfieldSimulation } from './starfield.ts';
import { CavaVisualizer } from './visualizer.ts';
import { BtopMonitor } from './btop.ts';
import { IcebreakGame } from './icebreak.ts';
import { TmuxManager } from './tmux.ts';
import { getTerminalDifficulty, getWelcomeBannerHtml } from './difficulty.ts';
import { escapeHtml } from './ansi.ts';
import { terminalSound } from './sound.ts';
import type { CommandContext } from './types.ts';

export function mountTerminalOverlay(root: HTMLElement): () => void {
  const ac = new AbortController();
  const { signal } = ac;

  const outputEl = root.querySelector<HTMLElement>('[data-term-output]')!;
  const inputEl = root.querySelector<HTMLInputElement>('[data-term-input]')!;
  const promptEl = root.querySelector<HTMLElement>('[data-term-prompt]')!;
  const badgeEl = root.querySelector<HTMLElement>('[data-term-badge]')!;
  const bodyEl = root.querySelector<HTMLElement>('[data-term-body]')!;
  const closeBtn = root.querySelector<HTMLButtonElement>('[data-term-close]')!;
  const fullBtn = root.querySelector<HTMLButtonElement>('[data-term-full]')!;
  const modalEl = root.querySelector<HTMLElement>('[data-term-modal]')!;

  const lang = document.documentElement.lang === 'en' ? 'en' : 'tr';
  const vfs = new VirtualFileSystem(lang);
  const rabbithole = new RabbitholeGame();
  const difficulty = getTerminalDifficulty();

  let customPrompt: string | null = null;
  let isOpen = false;
  let historyIndex = -1;
  const history: string[] = [];

  const appendOutput = (html: string) => {
    const div = document.createElement('div');
    div.className = 'term-line';
    div.innerHTML = html;
    outputEl.appendChild(div);
    bodyEl.scrollTop = bodyEl.scrollHeight;
  };

  const clearOutput = () => {
    outputEl.innerHTML = '';
  };

  const snake = new SnakeGame(modalEl);
  const pipes = new PipesGame(modalEl);
  const starfield = new StarfieldSimulation(modalEl);
  const cava = new CavaVisualizer(modalEl);
  const less = new LessPager(modalEl);
  const vim = new VimEditor(modalEl, vfs);
  const nano = new NanoEditor(modalEl, vfs);
  const btop = new BtopMonitor(modalEl);
  const icebreak = new IcebreakGame(modalEl);
  const tmux = new TmuxManager(root, outputEl);

  const stopAllModals = () => {
    for (const app of [snake, pipes, starfield, cava, less, vim, nano, btop, icebreak]) {
      try {
        app.stop?.();
      } catch {
        // ignore already-stopped modal apps
      }
    }
    tmux.closeSplit();
    modalEl.hidden = true;
    modalEl.innerHTML = '';
  };

  const ctx: CommandContext = {
    vfs,
    rabbithole,
    snake,
    pipes,
    less,
    vim,
    nano,
    starfield,
    cava,
    btop,
    icebreak,
    tmux,
    difficulty,
    history,
    outputEl,
    appendOutput,
    clearOutput,
    setPromptBadge: (b) => {
      badgeEl.textContent = b;
    },
    setPromptText: (p) => {
      customPrompt = p;
      renderPrompt();
    },
    stopAllModals,
  };

  const processor = new CommandDispatcher(ctx);

  const renderPrompt = () => {
    if (customPrompt !== null) {
      promptEl.textContent = customPrompt;
      return;
    }
    const cwd = vfs.getDisplayPath();
    const user = processor.env.USER || 'agent';
    const host = processor.env.HOSTNAME || 'fusuycorp';
    promptEl.textContent = `${user}@${host}:${cwd}$`;
  };

  renderPrompt();
  appendOutput(getWelcomeBannerHtml(lang, difficulty, false));

  const setOpen = (next: boolean) => {
    isOpen = next;
    root.hidden = !next;
    root.setAttribute('aria-hidden', String(!next));
    if (next) {
      renderPrompt();
      requestAnimationFrame(() => inputEl.focus());
    } else {
      stopAllModals();
    }
  };

  const isTypingTarget = (el: EventTarget | null) => {
    if (!(el instanceof HTMLElement)) return false;
    const tag = el.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
  };

  document.addEventListener(
    'keydown',
    (e) => {
      if (e.key === '`' || e.key === '~') {
        if (!isOpen && isTypingTarget(e.target)) return;
        if (isOpen && !modalEl.hidden) return;
        e.preventDefault();
        setOpen(!isOpen);
      } else if (e.key === 'Escape' && isOpen && modalEl.hidden) {
        e.preventDefault();
        setOpen(false);
      }
    },
    { signal },
  );

  document.querySelectorAll('[data-open-terminal]').forEach((el) =>
    el.addEventListener('click', () => setOpen(true), { signal }),
  );
  closeBtn.addEventListener('click', () => setOpen(false), { signal });
  fullBtn.addEventListener('click', () => root.classList.toggle('is-fullscreen'), { signal });
  bodyEl.addEventListener(
    'click',
    () => {
      if (modalEl.hidden && window.getSelection()?.toString() === '') inputEl.focus();
    },
    { signal },
  );

  inputEl.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        const raw = inputEl.value;
        inputEl.value = '';
        if (raw.trim()) {
          history.push(raw);
          historyIndex = history.length;
        }
        appendOutput(
          `<span class="term-echo-prompt">${escapeHtml(promptEl.textContent || '$')}</span> ${escapeHtml(raw)}`,
        );
        try {
          terminalSound.playKeyClick(true);
        } catch {
          // audio optional
        }
        processor.execute(raw);
        renderPrompt();
      } else if (e.key === 'ArrowUp') {
        if (history.length === 0) return;
        e.preventDefault();
        historyIndex = Math.max(0, historyIndex - 1);
        inputEl.value = history[historyIndex] ?? '';
      } else if (e.key === 'ArrowDown') {
        if (history.length === 0) return;
        e.preventDefault();
        historyIndex = Math.min(history.length, historyIndex + 1);
        inputEl.value = history[historyIndex] ?? '';
      } else if (e.key === 'l' && e.ctrlKey) {
        e.preventDefault();
        clearOutput();
      } else if (e.key === 'c' && e.ctrlKey) {
        e.preventDefault();
        processor.processManager.abortForeground();
        inputEl.value = '';
        appendOutput('<span class="term-muted">^C</span>');
        renderPrompt();
      }
    },
    { signal },
  );

  root.querySelectorAll<HTMLButtonElement>('[data-term-cmd]').forEach((btn) =>
    btn.addEventListener(
      'click',
      () => {
        const cmd = btn.dataset.termCmd || '';
        if (!cmd) return;
        appendOutput(
          `<span class="term-echo-prompt">${escapeHtml(promptEl.textContent || '$')}</span> ${escapeHtml(cmd)}`,
        );
        processor.execute(cmd);
        renderPrompt();
        inputEl.focus();
      },
      { signal },
    ),
  );

  window.addEventListener('close-terminal', () => setOpen(false), { signal });
  window.addEventListener('toggle-terminal-fullscreen', () => root.classList.toggle('is-fullscreen'), { signal });
  window.addEventListener(
    'terminal-set-theme',
    (e: Event) => {
      const palette = (e as CustomEvent<{ theme?: string }>).detail?.theme;
      if (palette) root.dataset.palette = palette;
    },
    { signal },
  );
  window.addEventListener('terminal-identity-updated', () => renderPrompt(), { signal });
  window.addEventListener('terminal-zsh-reloaded', () => renderPrompt(), { signal });

  return () => {
    stopAllModals();
    ac.abort();
  };
}

// Page-Independent Terminal Session Persistence Store
import type { GameState } from './rabbithole.ts';

export interface TerminalSessionState {
  version: number;
  outputHtml: string;
  history: string[];
  cwd: string;
  env: Record<string, string>;
  aliases: Record<string, string>;
  lastExitCode: number;
  isOpen: boolean;
  isFullscreen: boolean;
  promptBadge: string;
  customPromptText: string | null;
  rabbitholeState: GameState;
  rabbitholeStage2Step: number;
  isGenesisGateActive: boolean;
  theme?: string;
  isCrtEnabled?: boolean;
}

export const SESSION_STORAGE_KEY = 'fusuy_terminal_session_v1';

export class TerminalSessionStore {
  private static memoryFallback: TerminalSessionState | null = null;
  static isPurged = false;

  static save(state: TerminalSessionState): void {
    if (TerminalSessionStore.isPurged) return;
    TerminalSessionStore.memoryFallback = { ...state };
    if (typeof window !== 'undefined') {
      (window as unknown as { __terminalSession__?: TerminalSessionState }).__terminalSession__ = state;
    }

    if (typeof sessionStorage === 'undefined') return;
    try {
      // Limit outputHtml storage to reasonable size (e.g. last 150KB) to prevent storage quota exhaustion
      const safeState: TerminalSessionState = {
        ...state,
        outputHtml: state.outputHtml.length > 200000 
          ? state.outputHtml.slice(-200000) 
          : state.outputHtml,
        history: state.history.slice(-100) // Keep last 100 history items
      };
      sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(safeState));
    } catch {
      // Storage quota or permission error fallback
    }
  }

  static load(): TerminalSessionState | null {
    if (typeof window !== 'undefined') {
      const live = (window as unknown as { __terminalSession__?: TerminalSessionState }).__terminalSession__;
      if (live) return live;
    }

    if (typeof sessionStorage !== 'undefined') {
      try {
        const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as TerminalSessionState;
          if (parsed && typeof parsed === 'object' && parsed.version === 1) {
            return parsed;
          }
        }
      } catch {
        // Fall through to memory
      }
    }

    return TerminalSessionStore.memoryFallback;
  }

  static clear(): void {
    TerminalSessionStore.memoryFallback = null;
    if (typeof window !== 'undefined') {
      delete (window as unknown as { __terminalSession__?: TerminalSessionState }).__terminalSession__;
    }
    if (typeof sessionStorage !== 'undefined') {
      try {
        sessionStorage.removeItem(SESSION_STORAGE_KEY);
      } catch {
        // Ignore
      }
    }
  }

  static purge(): void {
    TerminalSessionStore.isPurged = true;
    TerminalSessionStore.clear();
  }
}

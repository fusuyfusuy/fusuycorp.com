// Page-Independent Terminal Session Persistence Store
import type { GameState } from "./rabbithole.ts";
import { warnOnce } from "./diagnostics.ts";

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

export const SESSION_STORAGE_KEY = "fusuy_terminal_session_v1";

export class TerminalSessionStore {
  private static memoryFallback: TerminalSessionState | null = null;
  static isPurged = false;

  static save(state: TerminalSessionState): void {
    if (TerminalSessionStore.isPurged) {
      // One-shot write block: the save racing the synchronous reset/purge sequence
      // is dropped, then persistence re-arms so the next explicit user command
      // saves again without requiring a page reload for recovery.
      TerminalSessionStore.isPurged = false;
      return;
    }
    TerminalSessionStore.memoryFallback = { ...state };
    if (typeof window !== "undefined") {
      // SAFETY: `__terminalSession__` is a project-owned global, written and read only by this
      // store. TS's DOM lib cannot know custom globals; the shape is asserted here and trusted
      // downstream (parse-at-the-boundary, trust-in-the-core).
      (
        window as unknown as { __terminalSession__?: TerminalSessionState }
      ).__terminalSession__ = state;
    }

    if (typeof sessionStorage === "undefined") return;
    try {
      // Limit outputHtml storage to reasonable size (e.g. last 150KB) to prevent storage quota exhaustion
      const safeState: TerminalSessionState = {
        ...state,
        outputHtml:
          state.outputHtml.length > 200000
            ? state.outputHtml.slice(-200000)
            : state.outputHtml,
        history: state.history.slice(-100), // Keep last 100 history items
      };
      sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(safeState));
    } catch (err) {
      // Storage quota or permission error fallback
      warnOnce("session:save", err, SESSION_STORAGE_KEY);
    }
  }

  static load(): TerminalSessionState | null {
    if (typeof window !== "undefined") {
      // SAFETY: see TerminalSessionStore.save — same project-owned global, same shape contract.
      const live = (
        window as unknown as { __terminalSession__?: TerminalSessionState }
      ).__terminalSession__;
      if (live) return live;
    }

    if (typeof sessionStorage !== "undefined") {
      try {
        const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as TerminalSessionState;
          if (parsed && typeof parsed === "object") {
            if (parsed.version === 1) return parsed;
            // Version 1 is the only schema and there is no migration path:
            // a version mismatch is ignored (never loaded) with a warning.
            console.warn(
              `[TerminalSessionStore] Unsupported session version (${(parsed as { version?: unknown }).version}); ignoring stored session, no migration applied.`,
            );
          }
        }
      } catch (err) {
        // Fall through to memory
        warnOnce("session:load", err, SESSION_STORAGE_KEY);
      }
    }

    return TerminalSessionStore.memoryFallback;
  }

  static clear(): void {
    TerminalSessionStore.memoryFallback = null;
    if (typeof window !== "undefined") {
      // SAFETY: see TerminalSessionStore.save — same project-owned global, same shape contract.
      delete (
        window as unknown as { __terminalSession__?: TerminalSessionState }
      ).__terminalSession__;
    }
    if (typeof sessionStorage !== "undefined") {
      try {
        sessionStorage.removeItem(SESSION_STORAGE_KEY);
      } catch (err) {
        warnOnce("session:clear", err, SESSION_STORAGE_KEY);
      }
    }
  }

  static purge(): void {
    // Blocks the save(s) racing the synchronous reset/purge sequence so cleared
    // storage is not immediately resurrected before reload. The block is one-shot
    // (see save): the next explicit user command persists again without a reload.
    TerminalSessionStore.isPurged = true;
    TerminalSessionStore.clear();
  }
}

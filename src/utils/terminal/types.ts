import type { VirtualFileSystem } from './vfs.ts';
import type { RabbitholeGame } from './rabbithole.ts';
import type { SnakeGame } from './snake.ts';
import type { PipesGame } from './pipes.ts';
import type { LessPager } from './less.ts';
import type { VimEditor } from './vim.ts';
import type { NanoEditor } from './nano.ts';

export interface ManPage {
  name: string;
  synopsis: string;
  desc: string;
  examples: string[];
}

export interface CommandContext {
  vfs: VirtualFileSystem;
  rabbithole: RabbitholeGame;
  snake: SnakeGame;
  pipes?: PipesGame;
  less?: LessPager;
  vim?: VimEditor;
  nano?: NanoEditor;
  history: string[];
  outputEl: HTMLElement | Record<string, unknown>;
  appendOutput: (html: string) => void;
  clearOutput: () => void;
  setPromptBadge: (badge: string) => void;
  setPromptText?: (prompt: string | null) => void;
}

export interface ExecutionContext {
  vfs: VirtualFileSystem;
  env: Record<string, string>;
  aliases: Record<string, string>;
  stdinText: string | null;
  signal?: AbortSignal;
  lastExitCode: number;
  pid?: number;
  ctx: CommandContext;
  dispatcher?: any;
  spawnProcess?: (cmd: string, runner: (signal: AbortSignal) => Promise<void>) => number;
  executeCommand?: (raw: string) => Promise<void> | void;
}

export interface CommandResult {
  html?: string;
  rawText?: string;
  error?: string;
  exitCode?: number;
}

export interface CommandDef {
  name: string;
  aliases?: string[];
  description?: string;
  man?: ManPage;
  execute: (args: string[], ctx: ExecutionContext) => Promise<CommandResult> | CommandResult;
}

export interface VirtualJob {
  pid: number;
  cmd: string;
  status: 'running' | 'done' | 'aborted';
  controller: AbortController;
  startTime: number;
}

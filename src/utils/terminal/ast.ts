import type { ExecutionContext, CommandResult } from './types.ts';
import type { CommandRegistry } from './registry.ts';
import { escapeHtml } from './ansi.ts';
import { terminalSound } from './sound.ts';
import { getTerminalDifficulty, getCommandSuggestions } from './difficulty.ts';

export interface RedirectionNode {
  type: '>' | '>>' | '<';
  target: string;
}

export interface CommandNode {
  type: 'command';
  rawTokens: string[];
  redirections: RedirectionNode[];
}

export interface PipelineNode {
  type: 'pipeline';
  stages: CommandNode[];
}

export interface LogicalNode {
  type: 'logical';
  op: '&&' | '||' | ';';
  left: ASTNode;
  right: ASTNode;
}

export type ASTNode = CommandNode | PipelineNode | LogicalNode;

export class ShellLexer {
  static splitTokens(input: string): string[] {
    const tokens: string[] = [];
    let current = '';
    let inQuote: string | null = null;

    for (let i = 0; i < input.length; i++) {
      const char = input[i];

      let isEscaped = false;
      if (i > 0) {
        let backslashCount = 0;
        let k = i - 1;
        while (k >= 0 && input[k] === '\\') {
          backslashCount++;
          k--;
        }
        isEscaped = backslashCount % 2 !== 0;
      }

      if ((char === '"' || char === "'") && !isEscaped) {
        if (!inQuote) inQuote = char;
        else if (inQuote === char) inQuote = null;
        current += char;
      } else if (!inQuote && (char === ' ' || char === '\t')) {
        if (current) {
          tokens.push(current);
          current = '';
        }
      } else if (!inQuote && (char === '>' || char === '<')) {
        if (current) {
          tokens.push(current);
          current = '';
        }
        if (char === '>' && input[i + 1] === '>') {
          tokens.push('>>');
          i++;
        } else {
          tokens.push(char);
        }
      } else {
        current += char;
      }
    }
    if (current) tokens.push(current);
    return tokens;
  }

  static parseChains(input: string): { type: 'seq' | 'and' | 'or'; pipeline: string }[] {
    const result: { type: 'seq' | 'and' | 'or'; pipeline: string }[] = [];
    let current = '';
    let currentType: 'seq' | 'and' | 'or' = 'seq';
    let inQuote: string | null = null;

    for (let i = 0; i < input.length; i++) {
      const char = input[i];
      const prev = i > 0 ? input[i - 1] : '';

      if ((char === '"' || char === "'") && prev !== '\\') {
        if (!inQuote) inQuote = char;
        else if (inQuote === char) inQuote = null;
        current += char;
      } else if (!inQuote) {
        if (char === '&' && input[i + 1] === '&') {
          if (current.trim()) result.push({ type: currentType, pipeline: current.trim() });
          current = '';
          currentType = 'and';
          i++;
        } else if (char === '|' && input[i + 1] === '|') {
          if (current.trim()) result.push({ type: currentType, pipeline: current.trim() });
          current = '';
          currentType = 'or';
          i++;
        } else if (char === ';' || char === '\n') {
          if (current.trim()) result.push({ type: currentType, pipeline: current.trim() });
          current = '';
          currentType = 'seq';
        } else {
          current += char;
        }
      } else {
        current += char;
      }
    }

    if (current.trim()) {
      result.push({ type: currentType, pipeline: current.trim() });
    }

    return result;
  }

  static splitPipes(input: string): string[] {
    const parts: string[] = [];
    let current = '';
    let inQuote: string | null = null;

    for (let i = 0; i < input.length; i++) {
      const char = input[i];
      const prev = i > 0 ? input[i - 1] : '';

      if ((char === '"' || char === "'") && prev !== '\\') {
        if (!inQuote) inQuote = char;
        else if (inQuote === char) inQuote = null;
        current += char;
      } else if (char === '|' && !inQuote) {
        if (current.trim()) parts.push(current.trim());
        current = '';
      } else {
        current += char;
      }
    }
    if (current.trim()) parts.push(current.trim());
    return parts;
  }
}

export class ShellParser {
  static parseStage(stageStr: string, expander: (t: string) => { value: string; isQuoted: boolean }): CommandNode {
    const rawTokens = ShellLexer.splitTokens(stageStr);
    const redirections: RedirectionNode[] = [];
    const commandTokens: string[] = [];

    for (let i = 0; i < rawTokens.length; i++) {
      const t = rawTokens[i];
      if (t === '>') {
        const next = rawTokens[++i];
        if (next) redirections.push({ type: '>', target: expander(next).value });
      } else if (t === '>>') {
        const next = rawTokens[++i];
        if (next) redirections.push({ type: '>>', target: expander(next).value });
      } else if (t === '<') {
        const next = rawTokens[++i];
        if (next) redirections.push({ type: '<', target: expander(next).value });
      } else if (t.startsWith('>>') && t.length > 2) {
        redirections.push({ type: '>>', target: expander(t.slice(2)).value });
      } else if (t.startsWith('>') && t.length > 1) {
        redirections.push({ type: '>', target: expander(t.slice(1)).value });
      } else if (t.startsWith('<') && t.length > 1) {
        redirections.push({ type: '<', target: expander(t.slice(1)).value });
      } else {
        commandTokens.push(t);
      }
    }

    return {
      type: 'command',
      rawTokens: commandTokens,
      redirections
    };
  }
}

export class ShellEvaluator {
  private registry: CommandRegistry;

  constructor(registry: CommandRegistry) {
    this.registry = registry;
  }

  expandVariables(input: string, env: Record<string, string>, cwd: string, lastExitCode: number): string {
    let res = input
      .replace(/\$\?/g, String(lastExitCode))
      .replace(/\$PWD\b/g, cwd)
      .replace(/\$\{PWD\}/g, cwd)
      .replace(/\$USER\b/g, env.USER || 'fusuy')
      .replace(/\$\{USER\}/g, env.USER || 'fusuy')
      .replace(/\$HOME\b/g, env.HOME || '/home/fusuy')
      .replace(/\$\{HOME\}/g, env.HOME || '/home/fusuy')
      .replace(/\$SHELL\b/g, env.SHELL || '/bin/zsh')
      .replace(/\$\{SHELL\}/g, env.SHELL || '/bin/zsh');

    res = res.replace(/\$\{([a-zA-Z0-9_]+)(?::-([^}]+))?\}/g, (_, varName, defVal) => {
      if (varName in env) return env[varName];
      return defVal !== undefined ? defVal : '';
    });

    res = res.replace(/\$([a-zA-Z0-9_]+)/g, (match, varName) => {
      if (varName in env) return env[varName];
      return match;
    });

    return res;
  }

  expandToken(raw: string, ctx: ExecutionContext): { value: string; isQuoted: boolean } {
    if (raw.startsWith("'") && raw.endsWith("'") && raw.length >= 2) {
      return { value: raw.slice(1, -1), isQuoted: true };
    }

    if (raw.startsWith('"') && raw.endsWith('"') && raw.length >= 2) {
      const unquoted = raw.slice(1, -1);
      const sub = this.expandSubshells(unquoted, ctx);
      return { value: this.expandVariables(sub, ctx.env, ctx.vfs.cwd, ctx.lastExitCode), isQuoted: true };
    }

    const sub = this.expandSubshells(raw, ctx);
    return { value: this.expandVariables(sub, ctx.env, ctx.vfs.cwd, ctx.lastExitCode), isQuoted: false };
  }

  expandSubshells(input: string, ctx: ExecutionContext): string {
    let result = '';
    let i = 0;
    while (i < input.length) {
      if (input[i] === '$' && input[i + 1] === '(') {
        let depth = 1;
        const start = i + 2;
        let j = start;
        while (j < input.length && depth > 0) {
          if (input[j] === '(') depth++;
          else if (input[j] === ')') depth--;
          j++;
        }
        if (depth === 0) {
          const subCmd = input.slice(start, j - 1).trim();
          const expandedSubCmd = this.expandSubshells(subCmd, ctx);
          const subRes = this.evalSubshell(expandedSubCmd, ctx);
          result += (subRes.rawText || '').replace(/[\r\n]+$/, '');
          i = j;
          continue;
        }
      } else if (input[i] === '`') {
        const end = input.indexOf('`', i + 1);
        if (end !== -1) {
          const subCmd = input.slice(i + 1, end).trim();
          const expandedSubCmd = this.expandSubshells(subCmd, ctx);
          const subRes = this.evalSubshell(expandedSubCmd, ctx);
          result += (subRes.rawText || '').replace(/[\r\n]+$/, '');
          i = end + 1;
          continue;
        }
      }
      result += input[i];
      i++;
    }
    return result;
  }

  evalSubshell(cmdStr: string, ctx: ExecutionContext): { rawText?: string; exitCode?: number } {
    const stages = ShellLexer.splitPipes(cmdStr);
    let currentInput: string | null = null;

    for (let i = 0; i < stages.length; i++) {
      const stageNode = ShellParser.parseStage(stages[i], t => this.expandToken(t, ctx));
      const inRedir = stageNode.redirections.find(r => r.type === '<');
      if (inRedir) {
        const f = ctx.vfs.readFile(inRedir.target);
        if (f.success) currentInput = f.content || '';
      }

      const tokens = this.resolveTokens(stageNode.rawTokens, ctx);
      const res = this.evalSingleCommand(tokens, currentInput, ctx);
      if (res.error) return { rawText: '', exitCode: res.exitCode ?? 1 };
      currentInput = res.rawText ?? '';
    }

    return { rawText: currentInput ?? '', exitCode: 0 };
  }

  resolveTokens(rawTokens: string[], ctx: ExecutionContext): string[] {
    const stageTokens: string[] = [...rawTokens];

    if (stageTokens.length > 0) {
      const firstRaw = stageTokens[0];
      if (ctx.aliases[firstRaw]) {
        const aliasExpanded = ctx.aliases[firstRaw];
        const aliasTokens = ShellLexer.splitTokens(aliasExpanded);
        stageTokens.splice(0, 1, ...aliasTokens);
      }
    }

    const finalTokens: string[] = [];
    for (const raw of stageTokens) {
      const expanded = this.expandToken(raw, ctx);
      if (expanded.isQuoted) {
        finalTokens.push(expanded.value);
      } else {
        const globbed = ctx.vfs.expandGlob(expanded.value);
        finalTokens.push(...globbed);
      }
    }

    return finalTokens;
  }

  evalSingleCommand(tokens: string[], stdinText: string | null, ctx: ExecutionContext): CommandResult {
    if (!tokens || tokens.length === 0) return { exitCode: 0 };

    const [cmdName, ...args] = tokens;
    const cleanName = cmdName.toLowerCase();

    // Script execution delegation
    if (cleanName.startsWith('./') || cleanName.endsWith('.sh') || cleanName.endsWith('.run')) {
      const shCmd = this.registry.get('sh');
      if (shCmd) {
        const res = shCmd.execute([cmdName, ...args], { ...ctx, stdinText });
        return res instanceof Promise ? { rawText: "Async script running in background.", exitCode: 0 } : res;
      }
    }

    // Special test bracket command
    if (cleanName === '[') {
      const testCmd = this.registry.get('test');
      if (testCmd) {
        const res = testCmd.execute(args, { ...ctx, stdinText });
        return res instanceof Promise ? { rawText: "Async test running in background.", exitCode: 0 } : res;
      }
    }

    // Man command delegation with full registry manpages
    if (cleanName === 'man') {
      const query = (args[0] || '').toLowerCase();
      if (!query) {
        const pages = this.registry.getManPages();
        const keys = Object.keys(pages).sort();
        return {
          html: `
<div class="p-3 bg-neutral-900 border border-neutral-700 text-neutral-200 font-mono space-y-2">
  <div class="text-[#ffe600] font-bold">What manual page do you want?</div>
  <div class="grid grid-cols-2 sm:grid-cols-4 gap-1 text-xs text-[#00f0ff]">
    ${keys.map(m => `<span>• ${m}</span>`).join('')}
  </div>
  <div class="text-[11px] text-neutral-500 pt-1 border-t border-neutral-800">Usage: <code class="text-white">man &lt;command&gt;</code></div>
</div>`,
          exitCode: 0
        };
      }

      const manPages = this.registry.getManPages();
      const page = manPages[query];
      if (!page) return { error: `No manual entry for ${query}. Type help for command list.`, exitCode: 1 };

      return {
        html: `
<div class="p-4 bg-black border-2 border-neutral-700 text-neutral-200 font-mono space-y-3 my-1">
  <div class="flex items-center justify-between border-b border-neutral-800 pb-1.5 text-xs text-neutral-400">
    <span class="font-bold text-[#ffe600] uppercase">${escapeHtml(query)}(1)</span>
    <span>YusufOS Reference Manual</span>
    <span class="font-bold text-[#ffe600] uppercase">${escapeHtml(query)}(1)</span>
  </div>
  <div class="space-y-1 text-xs"><div class="text-[#10b981] font-bold">NAME</div><div class="pl-4 text-neutral-300">${escapeHtml(page.name)}</div></div>
  <div class="space-y-1 text-xs"><div class="text-[#10b981] font-bold">SYNOPSIS</div><div class="pl-4 text-[#00f0ff] font-bold">${escapeHtml(page.synopsis)}</div></div>
  <div class="space-y-1 text-xs"><div class="text-[#10b981] font-bold">DESCRIPTION</div><div class="pl-4 text-neutral-300 leading-relaxed">${escapeHtml(page.desc)}</div></div>
  <div class="space-y-1 text-xs"><div class="text-[#10b981] font-bold">EXAMPLES</div><div class="pl-4 space-y-0.5">${page.examples.map(ex => `<div class="text-[#ffe600]">$ ${escapeHtml(ex)}</div>`).join('')}</div></div>
</div>`,
        exitCode: 0
      };
    }

    const cmdDef = this.registry.get(cleanName);
    if (cmdDef) {
      const execRes = cmdDef.execute(args, { ...ctx, stdinText });
      if (execRes instanceof Promise) {
        return { rawText: "Async task running in background.", exitCode: 0 };
      }
      return execRes;
    }

    const diff = ctx.difficulty || getTerminalDifficulty();
    const isTr = ctx.vfs?.lang === 'tr';
    const allCmds = this.registry.getNames();

    if (diff === 'beginner') {
      const suggestions = getCommandSuggestions(cleanName, allCmds);
      if (suggestions.length > 0) {
        const buttons = suggestions
          .map(
            s =>
              `<button type="button" class="term-chip px-2 py-0.5 bg-neutral-900 border border-[#00f0ff] hover:bg-[#00f0ff] hover:text-black text-[#00f0ff] text-xs font-mono rounded cursor-pointer transition-colors" data-command="${escapeHtml(s)}${args.length ? ' ' + escapeHtml(args.join(' ')) : ''}">${escapeHtml(s)}</button>`
          )
          .join(' ');
        const html = `
<div class="p-2.5 bg-neutral-950 border border-neutral-800 text-neutral-300 font-mono text-xs space-y-1.5 my-1">
  <div class="text-[#ff2a85] font-bold">yusufsh: ${isTr ? `komut bulunamadı: "${cmdName}"` : `command not found: "${cmdName}"`}</div>
  <div class="flex items-center space-x-2 text-[11px]">
    <span class="text-[#ffe600] font-bold">💡 ${isTr ? 'Bunu mu demek istediniz?' : 'Did you mean:'}</span>
    <span class="flex flex-wrap gap-1.5">${buttons}</span>
  </div>
  <div class="text-[10px] text-neutral-500 pt-0.5">${isTr ? 'Tüm komutları görmek için ' : 'To see all available commands, type '}<code class="text-white">help</code>.</div>
</div>`;
        return {
          html,
          error: isTr ? `yusufsh: komut bulunamadı: "${cmdName}".` : `yusufsh: command not found: "${cmdName}".`,
          exitCode: 127
        };
      }

      return {
        html: `
<div class="p-2 bg-neutral-950 border border-neutral-800 text-neutral-300 font-mono text-xs space-y-1 my-1">
  <div class="text-[#ff2a85] font-bold">yusufsh: ${isTr ? `komut bulunamadı: "${cmdName}"` : `command not found: "${cmdName}"`}</div>
  <div class="text-[11px] text-neutral-400">💡 ${isTr ? 'Kullanılabilir komutların listesi için <code class="text-white">help</code> yazın veya başlangıç kartındaki butonlara tıklayın.' : 'Type <code class="text-white">help</code> to see available commands or click buttons in the welcome card.'}</div>
</div>`,
        error: isTr ? `yusufsh: komut bulunamadı: "${cmdName}".` : `yusufsh: command not found: "${cmdName}".`,
        exitCode: 127
      };
    }

    if (diff === 'intermediate') {
      const notFoundMsg = isTr
        ? `yusufsh: komut bulunamadı: "${cmdName}". Kullanım kılavuzları için "help" veya "man" yazın.`
        : `yusufsh: command not found: "${cmdName}". Type help or man for manuals.`;
      return { error: notFoundMsg, exitCode: 127 };
    }

    // Expert mode: raw minimalist Unix error
    const expertMsg = isTr
      ? `yusufsh: komut bulunamadı: "${cmdName}"`
      : `yusufsh: command not found: "${cmdName}"`;
    return { error: expertMsg, exitCode: 127 };
  }

  evalPipeline(pipelineStr: string, ctx: ExecutionContext): number {
    const stages = ShellLexer.splitPipes(pipelineStr);
    let currentStdin: string | null = null;

    for (let i = 0; i < stages.length; i++) {
      if (ctx.signal?.aborted) {
        ctx.ctx.appendOutput('<div class="text-red-400 font-mono text-xs">// Process interrupted (SIGINT).</div>');
        return 130;
      }

      const stage = stages[i];
      const isLast = i === stages.length - 1;
      const stageNode = ShellParser.parseStage(stage, t => this.expandToken(t, ctx));

      if (stageNode.rawTokens.length === 0) continue;

      const inRedir = stageNode.redirections.find(r => r.type === '<');
      if (inRedir) {
        const fileRes = ctx.vfs.readFile(inRedir.target);
        if (!fileRes.success) {
          ctx.lastExitCode = 1;
          ctx.ctx.appendOutput(`<div class="text-red-400 font-mono text-xs">${escapeHtml(fileRes.error || `cannot open ${inRedir.target}`)}</div>`);
          terminalSound.playTerminalBell(true);
          return 1;
        }
        currentStdin = fileRes.content || '';
      }

      const tokens = this.resolveTokens(stageNode.rawTokens, ctx);
      const cmdName = (tokens[0] || '').toLowerCase();
      const cmdDef = this.registry.get(cmdName);

      let result: CommandResult;
      if (cmdDef) {
        const res = cmdDef.execute(tokens.slice(1), { ...ctx, stdinText: currentStdin, registry: this.registry });
        if (res instanceof Promise) {
          result = { rawText: "Async task started in background.", exitCode: 0 };
        } else {
          result = res;
        }
      } else {
        result = this.evalSingleCommand(tokens, currentStdin, { ...ctx, registry: this.registry });
      }

      if (result.html && result.error) {
        ctx.lastExitCode = result.exitCode ?? 1;
        ctx.ctx.appendOutput(result.html);
        terminalSound.playTerminalBell(true);
        return ctx.lastExitCode;
      } else if (result.error) {
        ctx.lastExitCode = result.exitCode ?? 1;
        ctx.ctx.appendOutput(`<div class="text-red-400 font-mono text-xs">${escapeHtml(result.error)}</div>`);
        terminalSound.playTerminalBell(true);
        return ctx.lastExitCode;
      }

      ctx.lastExitCode = result.exitCode ?? 0;
      const outputText = result.rawText ?? '';

      const outRedir = stageNode.redirections.find(r => r.type === '>' || r.type === '>>');
      if (outRedir) {
        if (outRedir.type === '>>') {
          const res = ctx.vfs.appendFile(outRedir.target, outputText);
          if (!res.success) {
            ctx.lastExitCode = 1;
            ctx.ctx.appendOutput(`<div class="text-red-400 font-mono text-xs">${res.error}</div>`);
            terminalSound.playTerminalBell(true);
          } else {
            ctx.ctx.appendOutput(`<div class="text-[#00f0ff] font-mono text-xs">// File appended: ${escapeHtml(outRedir.target)}</div>`);
          }
        } else {
          const res = ctx.vfs.writeFile(outRedir.target, outputText);
          if (!res.success) {
            ctx.lastExitCode = 1;
            ctx.ctx.appendOutput(`<div class="text-red-400 font-mono text-xs">${res.error}</div>`);
            terminalSound.playTerminalBell(true);
          } else {
            ctx.ctx.appendOutput(`<div class="text-[#00f0ff] font-mono text-xs">// File written: ${escapeHtml(outRedir.target)} (${outputText.length}B)</div>`);
          }
        }
        currentStdin = outputText;
        return ctx.lastExitCode;
      }

      if (isLast) {
        if (result.html) {
          ctx.ctx.appendOutput(result.html);
        }
      } else {
        currentStdin = outputText;
      }
    }

    return ctx.lastExitCode;
  }
}

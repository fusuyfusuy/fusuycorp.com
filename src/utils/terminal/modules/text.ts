import type { CommandDef } from '../types.ts';
import { escapeHtml } from '../ansi.ts';
import { parseCliArgs } from '../parser.ts';
import { getTerminalI18n } from '../i18n.ts';

export const textCommands: CommandDef[] = [
  {
    name: 'head',
    description: 'Output the first part of files or stream',
    man: {
      name: "head - output the first part of files",
      synopsis: "head [-n count] [-c bytes] [file...]",
      desc: "Print the first 10 (or -n count) lines of each FILE or piped input to standard output.",
      examples: ["head whoami.txt", "head -n 5 manifesto.md", "cat /var/log/vibe_coding.log | head -n 2"]
    },
    execute: (args, ctx) => {
      let count = 10;
      let bytes: number | null = null;
      const fileArgs: string[] = [];

      for (let i = 0; i < args.length; i++) {
        const a = args[i];
        if (a === '-n' && args[i + 1]) {
          count = parseInt(args[++i], 10);
        } else if (a.startsWith('-n')) {
          count = parseInt(a.slice(2), 10);
        } else if (a.startsWith('-') && /^\d+$/.test(a.slice(1))) {
          count = parseInt(a.slice(1), 10);
        } else if (a === '-c' && args[i + 1]) {
          bytes = parseInt(args[++i], 10);
        } else if (!a.startsWith('-')) {
          fileArgs.push(a);
        }
      }

      let source = ctx.stdinText || '';
      if (fileArgs.length > 0) {
        const res = ctx.vfs.readFile(fileArgs[0]);
        if (!res.success) return { error: `head: ${res.error}`, exitCode: 1 };
        source = res.content || '';
      }

      let out = '';
      if (bytes !== null) {
        out = source.slice(0, bytes);
      } else {
        out = source.split('\n').slice(0, count).join('\n');
      }

      return {
        html: `<div class="text-neutral-200 font-mono text-xs whitespace-pre-wrap">${escapeHtml(out)}</div>`,
        rawText: out,
        exitCode: 0
      };
    }
  },
  {
    name: 'tail',
    description: 'Output the last part of files or stream',
    man: {
      name: "tail - output the last part of files",
      synopsis: "tail [-n count] [-c bytes] [file...]",
      desc: "Print the last 10 (or -n count) lines of each FILE or piped input to standard output.",
      examples: ["tail whoami.txt", "tail -n 3 /var/log/vibe_coding.log", "tail -n +2 notes.txt"]
    },
    execute: (args, ctx) => {
      let count = 10;
      let bytes: number | null = null;
      const fileArgs: string[] = [];

      for (let i = 0; i < args.length; i++) {
        const a = args[i];
        if (a === '-n' && args[i + 1]) {
          count = parseInt(args[++i], 10);
        } else if (a.startsWith('-n')) {
          count = parseInt(a.slice(2), 10);
        } else if (a.startsWith('-') && /^\d+$/.test(a.slice(1))) {
          count = parseInt(a.slice(1), 10);
        } else if (a === '-c' && args[i + 1]) {
          bytes = parseInt(args[++i], 10);
        } else if (!a.startsWith('-')) {
          fileArgs.push(a);
        }
      }

      let source = ctx.stdinText || '';
      if (fileArgs.length > 0) {
        const res = ctx.vfs.readFile(fileArgs[0]);
        if (!res.success) return { error: `tail: ${res.error}`, exitCode: 1 };
        source = res.content || '';
      }

      let out = '';
      if (bytes !== null) {
        out = source.slice(Math.max(0, source.length - bytes));
      } else {
        const lines = source.split('\n');
        out = lines.slice(Math.max(0, lines.length - count)).join('\n');
      }

      return {
        html: `<div class="text-neutral-200 font-mono text-xs whitespace-pre-wrap">${escapeHtml(out)}</div>`,
        rawText: out,
        exitCode: 0
      };
    }
  },
  {
    name: 'grep',
    description: 'Search for patterns in files or piped streams',
    man: {
      name: "grep - search pattern in files or piped input",
      synopsis: "grep [-i] [-v] [-n] [-c] [-w] [-E] <pattern> [file...]",
      desc: "Print lines matching PATTERN. Supports case-insensitivity (-i), invert match (-v), line numbers (-n), count (-c), and whole words (-w).",
      examples: ["grep -i vibe whoami.txt", "cat whoami.txt | grep engineer", "grep -n 'export' .zshrc"]
    },
    execute: (args, ctx) => {
      const isCaseInsensitive = args.includes('-i');
      const isInverse = args.includes('-v');
      const isNumber = args.includes('-n');
      const isCount = args.includes('-c');
      const isWord = args.includes('-w');

      const cleanArgs = args.filter(a => !a.startsWith('-'));
      const patternStr = cleanArgs[0] || '';
      const fileArgs = cleanArgs.slice(1);

      if (!patternStr) return { error: "grep: missing pattern", exitCode: 2 };

      let sourceText = ctx.stdinText || '';
      if (fileArgs.length > 0) {
        const parts: string[] = [];
        for (const f of fileArgs) {
          const res = ctx.vfs.readFile(f);
          if (!res.success) return { error: `grep: ${res.error}`, exitCode: 2 };
          parts.push(res.content || '');
        }
        sourceText = parts.join('\n');
      }

      const lines = sourceText.split('\n');
      let regex: RegExp;
      try {
        const pat = isWord ? `\\b${patternStr}\\b` : patternStr;
        regex = new RegExp(pat, isCaseInsensitive ? 'i' : '');
      } catch {
        regex = new RegExp(patternStr.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), isCaseInsensitive ? 'i' : '');
      }

      const matchedIndices: number[] = [];
      const matchedLines: string[] = [];

      lines.forEach((l, idx) => {
        const matches = regex.test(l);
        if (isInverse ? !matches : matches) {
          matchedIndices.push(idx + 1);
          matchedLines.push(l);
        }
      });

      if (isCount) {
        return {
          html: `<div class="text-neutral-200 font-mono text-xs">${matchedLines.length}</div>`,
          rawText: String(matchedLines.length),
          exitCode: matchedLines.length > 0 ? 0 : 1
        };
      }

      if (matchedLines.length === 0) {
        return { rawText: "", exitCode: 1 };
      }

      const html = matchedLines.map((l, idx) => {
        const numPrefix = isNumber ? `<span class="text-neutral-500">${matchedIndices[idx]}:</span> ` : '';
        const highlighted = escapeHtml(l).replace(regex, `<span class="bg-[#ff2a85] text-white px-0.5">$&</span>`);
        return `<div>${numPrefix}${highlighted}</div>`;
      }).join('');

      const rawFormatted = matchedLines.map((l, idx) => isNumber ? `${matchedIndices[idx]}:${l}` : l).join('\n');

      return {
        html: `<div class="text-neutral-200 font-mono text-xs space-y-0.5">${html}</div>`,
        rawText: rawFormatted,
        exitCode: 0
      };
    }
  },
  {
    name: 'wc',
    description: 'Print newline, word, and byte counts',
    man: {
      name: "wc - print newline, word, and byte counts",
      synopsis: "wc [-l] [-w] [-c] [-m] [-L] [file...]",
      desc: "Print line, word, character, and byte counts for each FILE or piped standard input.",
      examples: ["wc whoami.txt", "cat manifesto.md | wc -l", "wc -w whoami.txt"]
    },
    execute: (args, ctx) => {
      const isLines = args.includes('-l');
      const isWords = args.includes('-w');
      const isBytes = args.includes('-c');
      const isChars = args.includes('-m');
      const fileArgs = args.filter(a => !a.startsWith('-'));

      const countText = (src: string, label?: string) => {
        const lCount = src ? src.split('\n').length : 0;
        const wCount = src ? src.trim().split(/\s+/).filter(Boolean).length : 0;
        const bCount = src ? src.length : 0;
        const cCount = src ? Array.from(src).length : 0;

        const parts: string[] = [];
        if (isLines) parts.push(String(lCount));
        if (isWords) parts.push(String(wCount));
        if (isBytes) parts.push(String(bCount));
        if (isChars) parts.push(String(cCount));
        if (parts.length === 0) parts.push(String(lCount), String(wCount), String(bCount));
        if (label) parts.push(label);
        return parts.join('\t');
      };

      if (fileArgs.length === 0) {
        const resStr = countText(ctx.stdinText || '');
        return { html: `<div class="text-neutral-200 font-mono text-xs">${escapeHtml(resStr)}</div>`, rawText: resStr, exitCode: 0 };
      }

      const outLines: string[] = [];
      for (const f of fileArgs) {
        const res = ctx.vfs.readFile(f);
        if (!res.success) return { error: `wc: ${res.error}`, exitCode: 1 };
        outLines.push(countText(res.content || '', f));
      }

      const out = outLines.join('\n');
      return { html: `<div class="text-neutral-200 font-mono text-xs whitespace-pre-wrap">${escapeHtml(out)}</div>`, rawText: out, exitCode: 0 };
    }
  },
  {
    name: 'sort',
    description: 'Sort lines of text files or streams',
    man: {
      name: "sort - sort lines of text files",
      synopsis: "sort [-n] [-r] [-u] [-k col] [-t delim] [file...]",
      desc: "Write sorted concatenation of all FILE(s) to standard output. -n sorts numerically, -r reverses, -u outputs unique lines.",
      examples: ["cat /etc/passwd | sort", "sort -n numbers.txt", "sort -r -u whoami.txt"]
    },
    execute: (args, ctx) => {
      const parsed = parseCliArgs(args, {
        booleanFlags: ['-n', '-r', '-u', '-f', '-i'],
        valueFlags: ['-k', '-t']
      });

      const isNumeric = parsed.flags['-n'];
      const isReverse = parsed.flags['-r'];
      const isUnique = parsed.flags['-u'];
      const isIgnoreCase = parsed.flags['-f'] || parsed.flags['-i'];
      const colNum = parsed.values['-k'] ? parseInt(parsed.values['-k'], 10) - 1 : null;
      const delim = parsed.values['-t'] || null;

      const fileArgs = parsed.positional;
      let sourceText = ctx.stdinText || '';

      if (fileArgs.length > 0) {
        const parts: string[] = [];
        for (const f of fileArgs) {
          const res = ctx.vfs.readFile(f);
          if (!res.success) return { error: `sort: ${res.error}`, exitCode: 1 };
          parts.push(res.content || '');
        }
        sourceText = parts.join('\n');
      }

      let lines = sourceText.split('\n');

      lines.sort((a, b) => {
        let valA = a;
        let valB = b;

        if (colNum !== null && colNum >= 0) {
          const colsA = delim ? a.split(delim) : a.trim().split(/\s+/);
          const colsB = delim ? b.split(delim) : b.trim().split(/\s+/);
          valA = colsA[colNum] || '';
          valB = colsB[colNum] || '';
        }

        if (isIgnoreCase) {
          valA = valA.toLowerCase();
          valB = valB.toLowerCase();
        }

        let comp = 0;
        if (isNumeric) {
          const numA = parseFloat(valA) || 0;
          const numB = parseFloat(valB) || 0;
          comp = numA - numB;
        } else {
          comp = valA.localeCompare(valB);
        }

        return isReverse ? -comp : comp;
      });

      if (isUnique) {
        lines = Array.from(new Set(lines));
      }

      const out = lines.join('\n');
      return { html: `<div class="text-neutral-200 font-mono text-xs whitespace-pre-wrap">${escapeHtml(out)}</div>`, rawText: out, exitCode: 0 };
    }
  },
  {
    name: 'uniq',
    description: 'Report or omit repeated lines',
    man: {
      name: "uniq - report or omit repeated lines",
      synopsis: "uniq [-c] [-d] [-u] [-i] [file...]",
      desc: "Filter adjacent matching lines from INPUT, writing to standard output. -c counts occurrences, -d shows duplicates only.",
      examples: ["cat list.txt | sort | uniq -c", "uniq -u names.txt"]
    },
    execute: (args, ctx) => {
      const isCount = args.includes('-c');
      const isDupesOnly = args.includes('-d');
      const isUniqueOnly = args.includes('-u');
      const isIgnoreCase = args.includes('-i');
      const fileArgs = args.filter(a => !a.startsWith('-'));

      let sourceText = ctx.stdinText || '';
      if (fileArgs.length > 0) {
        const res = ctx.vfs.readFile(fileArgs[0]);
        if (!res.success) return { error: `uniq: ${res.error}`, exitCode: 1 };
        sourceText = res.content || '';
      }

      const lines = sourceText.split('\n');
      const groups: { line: string; count: number }[] = [];

      for (const l of lines) {
        const last = groups[groups.length - 1];
        const matches = last && (isIgnoreCase ? last.line.toLowerCase() === l.toLowerCase() : last.line === l);
        if (matches) {
          last.count++;
        } else {
          groups.push({ line: l, count: 1 });
        }
      }

      const resultLines: string[] = [];
      for (const g of groups) {
        if (isDupesOnly && g.count < 2) continue;
        if (isUniqueOnly && g.count > 1) continue;
        if (isCount) {
          resultLines.push(`${String(g.count).padStart(7, ' ')} ${g.line}`);
        } else {
          resultLines.push(g.line);
        }
      }

      const out = resultLines.join('\n');
      return { html: `<div class="text-neutral-200 font-mono text-xs whitespace-pre-wrap">${escapeHtml(out)}</div>`, rawText: out, exitCode: 0 };
    }
  },
  {
    name: 'cut',
    description: 'Remove sections from each line of files',
    man: {
      name: "cut - remove sections from each line of files",
      synopsis: "cut -d <delim> -f <fields> [-c chars] [file...]",
      desc: "Print selected parts of lines from each FILE to standard output.",
      examples: ["cut -d: -f1 /etc/passwd", "cat whoami.txt | cut -c1-10"]
    },
    execute: (args, ctx) => {
      let delim = '\t';
      let fields: number[] = [];
      let charRange: [number, number] | null = null;
      const fileArgs: string[] = [];

      for (let i = 0; i < args.length; i++) {
        const a = args[i];
        if (a === '-d' && args[i + 1]) {
          delim = args[++i];
        } else if (a.startsWith('-d')) {
          delim = a.slice(2);
        } else if (a === '-f' && args[i + 1]) {
          fields = parseFieldRange(args[++i]);
        } else if (a.startsWith('-f')) {
          fields = parseFieldRange(a.slice(2));
        } else if (a === '-c' && args[i + 1]) {
          charRange = parseCharRange(args[++i]);
        } else if (a.startsWith('-c')) {
          charRange = parseCharRange(a.slice(2));
        } else if (!a.startsWith('-')) {
          fileArgs.push(a);
        }
      }

      let sourceText = ctx.stdinText || '';
      if (fileArgs.length > 0) {
        const res = ctx.vfs.readFile(fileArgs[0]);
        if (!res.success) return { error: `cut: ${res.error}`, exitCode: 1 };
        sourceText = res.content || '';
      }

      const lines = sourceText.split('\n');
      const outLines = lines.map(l => {
        if (charRange) {
          return l.slice(charRange[0] - 1, charRange[1]);
        }
        if (fields.length > 0) {
          const parts = l.split(delim);
          return fields.map(f => parts[f - 1] || '').join(delim);
        }
        return l;
      });

      const out = outLines.join('\n');
      return { html: `<div class="text-neutral-200 font-mono text-xs whitespace-pre-wrap">${escapeHtml(out)}</div>`, rawText: out, exitCode: 0 };
    }
  },
  {
    name: 'tr',
    description: 'Translate, squeeze, or delete characters',
    man: {
      name: "tr - translate or delete characters",
      synopsis: "tr [-d] [-s] <set1> [set2]",
      desc: "Translate, squeeze, and/or delete characters from standard input, writing to standard output.",
      examples: ["echo 'hello' | tr 'a-z' 'A-Z'", "echo 'aaabbb' | tr -s 'ab'", "cat text.txt | tr -d '\\r'"]
    },
    execute: (args, ctx) => {
      const isDelete = args.includes('-d');
      const isSqueeze = args.includes('-s');
      const cleanArgs = args.filter(a => a !== '-d' && a !== '-s');
      const set1 = cleanArgs[0] || '';
      const set2 = cleanArgs[1] || '';

      const sourceText = ctx.stdinText || '';
      let out = sourceText;

      if (isDelete) {
        const charsToDelete = new Set(expandCharSet(set1));
        out = Array.from(sourceText).filter(c => !charsToDelete.has(c)).join('');
      } else if (isSqueeze) {
        const squeezeChars = new Set(expandCharSet(set1));
        let res = '';
        for (let i = 0; i < sourceText.length; i++) {
          const c = sourceText[i];
          if (squeezeChars.has(c) && i > 0 && sourceText[i - 1] === c) continue;
          res += c;
        }
        out = res;
      } else if (set1 && set2) {
        const s1 = expandCharSet(set1);
        const s2 = expandCharSet(set2);
        const map = new Map<string, string>();
        for (let i = 0; i < s1.length; i++) {
          map.set(s1[i], s2[Math.min(i, s2.length - 1)] || '');
        }
        out = Array.from(sourceText).map(c => map.get(c) || c).join('');
      }

      return { html: `<div class="text-neutral-200 font-mono text-xs whitespace-pre-wrap">${escapeHtml(out)}</div>`, rawText: out, exitCode: 0 };
    }
  },
  {
    name: 'sed',
    description: 'Stream editor for filtering and transforming text',
    man: {
      name: "sed - stream editor for filtering and transforming text",
      synopsis: "sed 's/pattern/replacement/[flags]' [file...]",
      desc: "Stream editor for performing basic text transformations on an input stream (a file or input from a pipeline).",
      examples: ["sed 's/fusuy/yusuf/g' whoami.txt", "cat .zshrc | sed 's/raw_escaped/rich_html/g'"]
    },
    execute: (args, ctx) => {
      const parsed = parseCliArgs(args, {
        valueFlags: ['-e']
      });

      const expr = parsed.values['-e'] || parsed.positional[0];
      const fileArgs = parsed.values['-e'] ? parsed.positional : parsed.positional.slice(1);

      if (!expr) return { error: "sed: missing command", exitCode: 1 };

      let sourceText = ctx.stdinText || '';
      if (fileArgs.length > 0) {
        const res = ctx.vfs.readFile(fileArgs[0]);
        if (!res.success) return { error: `sed: ${res.error}`, exitCode: 1 };
        sourceText = res.content || '';
      }

      let lines = sourceText.split('\n');

      const sMatch = expr.match(/^s(.)(.*?)\1(.*?)\1([a-zA-Z]*)$/);
      if (sMatch) {
        const pat = sMatch[2];
        const rep = sMatch[3];
        const flags = sMatch[4];
        try {
          const regex = new RegExp(pat, flags.includes('g') ? 'g' : '');
          lines = lines.map(l => l.replace(regex, rep));
        } catch (e: any) {
          return { error: `sed: invalid regular expression '${pat}': ${e?.message || 'syntax error'}`, exitCode: 1 };
        }
      } else if (expr.endsWith('d')) {
        const delPat = expr.slice(0, -1).replace(/^\/|\/$/g, '');
        if (/^\d+$/.test(delPat)) {
          const lineNum = parseInt(delPat, 10) - 1;
          lines = lines.filter((_, idx) => idx !== lineNum);
        } else {
          try {
            const regex = new RegExp(delPat);
            lines = lines.filter(l => !regex.test(l));
          } catch (e: any) {
            return { error: `sed: invalid regular expression '${delPat}': ${e?.message || 'syntax error'}`, exitCode: 1 };
          }
        }
      }

      const out = lines.join('\n');
      return { html: `<div class="text-neutral-200 font-mono text-xs whitespace-pre-wrap">${escapeHtml(out)}</div>`, rawText: out, exitCode: 0 };
    }
  },
  {
    name: 'awk',
    description: 'Pattern scanning and processing language',
    man: {
      name: "awk - pattern scanning and text processing language",
      synopsis: "awk [-F delim] '{print $1, $2}' [file...]",
      desc: "Pattern scanning and processing language. Supports column extraction, NF, NR, and custom delimiters with -F.",
      examples: ["awk '{print $1}' /etc/passwd", "cat /etc/passwd | awk -F: '{print $1, \"->\", $6}'"]
    },
    execute: (args, ctx) => {
      let customDelim: string | null = null;
      let script = '{print $0}';
      const fileArgs: string[] = [];

      for (let i = 0; i < args.length; i++) {
        const a = args[i];
        if (a === '-F' && args[i + 1]) {
          customDelim = args[++i];
        } else if (a.startsWith('-F')) {
          customDelim = a.slice(2);
        } else if (a.includes('{')) {
          script = a;
        } else if (!a.startsWith('-')) {
          fileArgs.push(a);
        }
      }

      let sourceText = ctx.stdinText || '';
      if (fileArgs.length > 0) {
        const res = ctx.vfs.readFile(fileArgs[0]);
        if (!res.success) return { error: `awk: ${res.error}`, exitCode: 1 };
        sourceText = res.content || '';
      }

      const lines = sourceText.split('\n');
      const outLines: string[] = [];

      lines.forEach((l, lineIdx) => {
        if (!l && lineIdx === lines.length - 1 && lines.length > 1) return;
        const fields = customDelim ? l.split(customDelim) : l.trim().split(/\s+/).filter(Boolean);
        const nr = lineIdx + 1;
        const nf = fields.length;

        const printMatch = script.match(/print\s+(.*)/);
        if (printMatch) {
          const exprs = printMatch[1].replace(/}/g, '').split(/[, ]+/).filter(Boolean);
          const rendered = exprs.map(ex => {
            if (ex === '$0') return l;
            if (ex === '$NF') return fields[fields.length - 1] || '';
            if (ex === 'NR') return String(nr);
            if (ex === 'NF') return String(nf);
            if (ex.startsWith('$')) {
              const idx = parseInt(ex.slice(1), 10) - 1;
              return fields[idx] !== undefined ? fields[idx] : '';
            }
            if ((ex.startsWith('"') && ex.endsWith('"')) || (ex.startsWith("'") && ex.endsWith("'"))) {
              return ex.slice(1, -1);
            }
            return ex;
          }).join(' ');
          outLines.push(rendered);
        } else {
          outLines.push(l);
        }
      });

      const out = outLines.join('\n');
      return { html: `<div class="text-neutral-200 font-mono text-xs whitespace-pre-wrap">${escapeHtml(out)}</div>`, rawText: out, exitCode: 0 };
    }
  },
  {
    name: 'tee',
    description: 'Read from standard input and write to standard output and files',
    man: {
      name: "tee - read from standard input and write to standard output and files",
      synopsis: "tee [-a] <file...>",
      desc: "Copy standard input to each FILE, and also to standard output. -a appends rather than overwriting.",
      examples: ["echo 'session log' | tee output.txt", "ls | tee -a listing.txt"]
    },
    execute: (args, ctx) => {
      const isAppend = args.includes('-a');
      const targetFiles = args.filter(a => !a.startsWith('-'));
      const sourceText = ctx.stdinText || '';

      for (const tf of targetFiles) {
        if (isAppend) ctx.vfs.appendFile(tf, sourceText);
        else ctx.vfs.writeFile(tf, sourceText);
      }

      return { html: `<div class="text-neutral-200 font-mono text-xs whitespace-pre-wrap">${escapeHtml(sourceText)}</div>`, rawText: sourceText, exitCode: 0 };
    }
  },
  {
    name: 'rot13',
    description: 'ROT13 Caesar cipher encoder/decoder',
    man: {
      name: "rot13 - ROT13 Caesar cipher encoder/decoder",
      synopsis: "rot13 [string...]  or  cat <file> | rot13",
      desc: "Rotate ASCII alphabet characters by 13 positions. Self-inverse encryption function commonly used for spoiler text and ARG puzzle stages.",
      examples: ["rot13 \"IVOR PBQVAT\"", "echo 'hello' | rot13", "rot13 URYYB"]
    },
    execute: (args, ctx) => {
      const text = args.join(' ') || (ctx.stdinText ? ctx.stdinText : '');
      if (!text) return { error: "rot13: missing input text", exitCode: 1 };
      const rotated = text.replace(/[a-zA-Z]/g, (c) => {
        const base = c <= 'Z' ? 65 : 97;
        return String.fromCharCode(((c.charCodeAt(0) - base + 13) % 26) + base);
      });
      return { html: `<div class="text-neutral-200 font-mono text-xs">${escapeHtml(rotated)}</div>`, rawText: rotated, exitCode: 0 };
    }
  },
  {
    name: 'base64',
    description: 'Base64 encoder and decoder',
    man: {
      name: "base64 - base64 encode/decode data and print to standard output",
      synopsis: "base64 [-d|--decode] [file|string]",
      desc: "Base64 encode or decode FILE, or standard input, to standard output.",
      examples: ["echo 'hello world' | base64", "base64 -d payload.b64", "echo 'Y3liZXJwdW5r' | base64 -d"]
    },
    execute: (args, ctx) => {
      const isDecode = args.includes('-d') || args.includes('--decode');
      const cleanArgs = args.filter(a => a !== '-d' && a !== '--decode');
      let text = cleanArgs.join(' ') || (ctx.stdinText ? ctx.stdinText.trim() : '');

      if (cleanArgs[0] && !cleanArgs[0].includes(' ') && !ctx.stdinText) {
        const res = ctx.vfs.readFile(cleanArgs[0]);
        if (res.success && res.content) text = res.content;
      }

      if (!text) return { error: "base64: missing input data", exitCode: 1 };

      try {
        const out = isDecode ? atob(text.trim()) : btoa(text);
        return { html: `<div class="text-neutral-200 font-mono text-xs whitespace-pre-wrap">${escapeHtml(out)}</div>`, rawText: out, exitCode: 0 };
      } catch {
        return { error: "base64: invalid input data", exitCode: 1 };
      }
    }
  }
];

function parseFieldRange(spec: string): number[] {
  const fields: number[] = [];
  const parts = spec.split(',');
  for (const p of parts) {
    if (p.includes('-')) {
      const [start, end] = p.split('-').map(Number);
      for (let i = start || 1; i <= (end || 10); i++) fields.push(i);
    } else {
      const n = parseInt(p, 10);
      if (!isNaN(n)) fields.push(n);
    }
  }
  return fields;
}

function parseCharRange(spec: string): [number, number] {
  if (spec.includes('-')) {
    const [start, end] = spec.split('-').map(Number);
    return [start || 1, end || 9999];
  }
  const n = parseInt(spec, 10) || 1;
  return [n, n];
}

function expandCharSet(setStr: string): string[] {
  const chars: string[] = [];
  let i = 0;
  while (i < setStr.length) {
    if (setStr[i + 1] === '-' && setStr[i + 2]) {
      const start = setStr.charCodeAt(i);
      const end = setStr.charCodeAt(i + 2);
      for (let c = start; c <= end; c++) chars.push(String.fromCharCode(c));
      i += 3;
    } else {
      chars.push(setStr[i]);
      i++;
    }
  }
  return chars;
}

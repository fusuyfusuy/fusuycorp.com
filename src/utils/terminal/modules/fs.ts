import type { CommandDef } from '../types.ts';
import { escapeHtml } from '../ansi.ts';
import { parseCliArgs } from '../parser.ts';
import { getTerminalI18n } from '../i18n.ts';

export const fsCommands: CommandDef[] = [
  {
    name: 'mkdir',
    description: 'Create virtual directories',
    man: {
      name: "mkdir - make directories",
      synopsis: "mkdir [-p] <directory...>",
      desc: "Create the DIRECTORY(ies), if they do not already exist.",
      examples: ["mkdir experiments", "mkdir -p ~/scratch/test"]
    },
    execute: (args, ctx) => {
      const clean = args.filter(a => !a.startsWith('-'));
      if (!clean[0]) return { error: "mkdir: missing operand", exitCode: 1 };
      for (const dir of clean) {
        const res = ctx.vfs.mkdir(dir);
        if (!res.success) return { error: `mkdir: ${res.error}`, exitCode: 1 };
      }
      return { rawText: getTerminalI18n(ctx?.vfs?.lang || 'tr').success.dirCreated(clean.join(' ')), exitCode: 0 };
    }
  },
  {
    name: 'touch',
    description: 'Create empty files or update timestamps',
    man: {
      name: "touch - change file timestamps / create empty file",
      synopsis: "touch <file...>",
      desc: "Update the access and modification times of each FILE, creating empty files if non-existent.",
      examples: ["touch notes.txt", "touch new_idea.run"]
    },
    execute: (args, ctx) => {
      const clean = args.filter(a => !a.startsWith('-'));
      if (!clean[0]) return { error: "touch: missing file operand", exitCode: 1 };
      for (const f of clean) {
        const res = ctx.vfs.touch(f);
        if (!res.success) return { error: `touch: ${res.error}`, exitCode: 1 };
      }
      return { rawText: getTerminalI18n(ctx?.vfs?.lang || 'tr').success.touched(clean.join(' ')), exitCode: 0 };
    }
  },
  {
    name: 'cp',
    description: 'Copy files and directories',
    man: {
      name: "cp - copy files and directories",
      synopsis: "cp [-r] <source> <destination>",
      desc: "Copy SOURCE to DEST, or multiple SOURCE(s) to DIRECTORY. Supports recursive directory cloning in virtual memory.",
      examples: ["cp whoami.txt whoami_backup.txt", "cp -r projects ~/projects_copy"]
    },
    execute: (args, ctx) => {
      const clean = args.filter(a => !a.startsWith('-'));
      if (clean.length < 2) return { error: "cp: missing source or destination", exitCode: 1 };
      const res = ctx.vfs.copyNode(clean[0], clean[1]);
      if (!res.success) return { error: `cp: ${res.error}`, exitCode: 1 };
      return { rawText: getTerminalI18n(ctx?.vfs?.lang || 'tr').success.copied(clean[0], clean[1]), exitCode: 0 };
    }
  },
  {
    name: 'mv',
    description: 'Move or rename files and directories',
    man: {
      name: "mv - move and rename files",
      synopsis: "mv <source> <destination>",
      desc: "Rename SOURCE to DEST, or move SOURCE(s) to DIRECTORY.",
      examples: ["mv memo.txt draft.txt", "mv old.run ~/sandboxes/"]
    },
    execute: (args, ctx) => {
      const clean = args.filter(a => !a.startsWith('-'));
      if (clean.length < 2) return { error: "mv: missing source or destination", exitCode: 1 };
      const res = ctx.vfs.moveNode(clean[0], clean[1]);
      if (!res.success) return { error: `mv: ${res.error}`, exitCode: 1 };
      return { rawText: getTerminalI18n(ctx?.vfs?.lang || 'tr').success.moved(clean[0], clean[1]), exitCode: 0 };
    }
  },
  {
    name: 'rm',
    description: 'Remove files and directories',
    man: {
      name: "rm - remove files or directories",
      synopsis: "rm [-rf] <path...>",
      desc: "Remove (unlink) the specified FILE or DIRECTORY from the virtual file system. System root is protected.",
      examples: ["rm temp.txt", "rm -rf junk_dir"]
    },
    execute: (args, ctx) => {
      if (args.includes('/') || args.includes('*') || args.some(a => a.includes('rm -rf /'))) {
        return {
          html: `<div class="text-red-500 font-bold font-mono">⚠️ [SECURITY FAULT]: System root is protected by quantum invariant.<br/>Action aborted: You cannot delete the playground. 😉</div>`,
          rawText: "Security fault: System root is protected.",
          exitCode: 1
        };
      }
      const clean = args.filter(a => !a.startsWith('-'));
      if (clean.length === 0) return { error: "rm: missing operand", exitCode: 1 };
      for (const target of clean) {
        const res = ctx.vfs.removeNode(target);
        if (!res.success) return { error: `rm: ${res.error}`, exitCode: 1 };
      }
      return { rawText: getTerminalI18n(ctx?.vfs?.lang || 'tr').success.removed(clean.join(' ')), exitCode: 0 };
    }
  },
  {
    name: 'chmod',
    description: 'Change file mode bits and permissions',
    man: {
      name: "chmod - change file mode bits",
      synopsis: "chmod <mode> <path>",
      desc: "Change file mode bits (e.g. +r, 644, 755, 000). Essential for unlocking restricted clearance files.",
      examples: ["chmod +r secret/secret1.txt", "chmod 644 whoami.txt"]
    },
    execute: (args, ctx) => {
      const clean = args.filter(a => !a.startsWith('-'));
      if (clean.length < 2) return { error: "chmod: missing mode or file", exitCode: 1 };
      const res = ctx.vfs.chmod(clean[1], clean[0]);
      if (!res.success) return { error: `chmod: ${res.error}`, exitCode: 1 };
      return { html: `<div class="text-[#00f0ff] font-mono text-xs">${escapeHtml(getTerminalI18n(ctx?.vfs?.lang || 'tr').success.modeChanged(clean[1], clean[0]))}</div>`, exitCode: 0 };
    }
  },
  {
    name: 'diff',
    description: 'Compare files line by line',
    man: {
      name: "diff - compare files line by line",
      synopsis: "diff <file1> <file2>",
      desc: "Compare FILE1 and FILE2 line by line, highlighting deletions in red and insertions in green.",
      examples: ["diff .zshrc .bashrc", "diff whoami.txt manifesto.md"]
    },
    execute: (args, ctx) => {
      const clean = args.filter(a => !a.startsWith('-'));
      if (clean.length < 2) return { error: "diff: missing file operands", exitCode: 1 };
      const f1 = ctx.vfs.readFile(clean[0]);
      const f2 = ctx.vfs.readFile(clean[1]);
      if (!f1.success) return { error: `diff: ${f1.error}`, exitCode: 1 };
      if (!f2.success) return { error: `diff: ${f2.error}`, exitCode: 1 };

      const l1 = (f1.content || '').split('\n');
      const l2 = (f2.content || '').split('\n');
      const diffLines: string[] = [];

      const max = Math.max(l1.length, l2.length);
      for (let i = 0; i < max; i++) {
        if (l1[i] !== l2[i]) {
          if (l1[i] !== undefined) diffLines.push(`<span class="text-red-400">- ${escapeHtml(l1[i])}</span>`);
          if (l2[i] !== undefined) diffLines.push(`<span class="text-green-400">+ ${escapeHtml(l2[i])}</span>`);
        }
      }
      if (diffLines.length === 0) return { rawText: getTerminalI18n(ctx?.vfs?.lang || 'tr').success.filesIdentical(), exitCode: 0 };
      return { html: `<div class="font-mono text-xs space-y-0.5 bg-black p-2 border border-neutral-800">${diffLines.join('')}</div>`, exitCode: 1 };
    }
  },
  {
    name: 'find',
    description: 'Search for files in directory hierarchy',
    man: {
      name: "find - search files in directory hierarchy",
      synopsis: "find [path] [-name pattern] [-type f|d]",
      desc: "Search for files in a directory hierarchy matching optional name pattern and type.",
      examples: ["find", "find sandboxes", "find -name *.run", "find . -type f"]
    },
    execute: (args, ctx) => {
      const parsed = parseCliArgs(args, {
        valueFlags: ['-name', '-type']
      });

      let searchRoot = parsed.positional[0] || ctx.vfs.cwd;
      let pattern = parsed.values['-name'] ? parsed.values['-name'].replace(/^["']|["']$/g, '') : (parsed.positional[1] || undefined);

      const nodes = ctx.vfs.findNodes(searchRoot, pattern);
      const outputList = nodes.map(n => n.path);
      const formatted = outputList.join('\n');
      return {
        html: `<div class="text-neutral-200 font-mono text-xs whitespace-pre-wrap">${escapeHtml(formatted)}</div>`,
        rawText: formatted,
        exitCode: 0
      };
    }
  },
  {
    name: 'tree',
    description: 'Display directory tree in graphical ASCII format',
    man: {
      name: "tree - display directory hierarchy in ASCII tree",
      synopsis: "tree [path]",
      desc: "Display a recursive graphical tree representation of directories and files.",
      examples: ["tree", "tree sandboxes", "tree /etc"]
    },
    execute: (args, ctx) => {
      const target = args[0] || ctx.vfs.cwd;
      const treeStr = ctx.vfs.tree(target);
      return { html: `<div class="text-[#00f0ff] font-mono text-xs whitespace-pre leading-none bg-black p-2 border border-neutral-800">${escapeHtml(treeStr)}</div>`, rawText: treeStr, exitCode: 0 };
    }
  }
];

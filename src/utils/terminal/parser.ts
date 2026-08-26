// Robust, Zero-Dependency Type-Safe CLI Argument & Flag Parser for YusufOS
// Prevents array offset errors, handles combined short flags, value flags, and subcommands.

export interface CliParserConfig {
  booleanFlags?: string[];   // e.g. ['-r', '-l', '--list', '-h', '-n', '-u', '-i', '-f', '-b', '-s']
  valueFlags?: string[];     // e.g. ['-name', '-k', '-t', '-c', '-e', '-p', '-v', '--user']
  subcommands?: string[];    // e.g. ['list', 'set', 'reroll', 'export', 'split', 'switch', 'volume']
  aliases?: Record<string, string>; // e.g. { '-l': '--list', '-r': '--reroll' }
}

export interface ParsedArgs {
  subcommand?: string;
  flags: Record<string, boolean>;
  values: Record<string, string>;
  positional: string[];
  raw: string[];
}

export function parseCliArgs(args: string[] = [], config: CliParserConfig = {}): ParsedArgs {
  const result: ParsedArgs = {
    flags: {},
    values: {},
    positional: [],
    raw: [...args]
  };

  const booleanFlags = new Set(config.booleanFlags || []);
  const valueFlags = new Set(config.valueFlags || []);
  const subcommands = new Set((config.subcommands || []).map(s => s.toLowerCase()));
  const aliases = config.aliases || {};

  let i = 0;

  // 1. Check if first argument is a defined subcommand
  if (args.length > 0 && !args[0].startsWith('-')) {
    const firstWord = args[0].toLowerCase();
    if (subcommands.has(firstWord)) {
      result.subcommand = firstWord;
      i = 1;
    }
  }

  for (; i < args.length; i++) {
    const arg = args[i];

    // End of options marker --
    if (arg === '--') {
      result.positional.push(...args.slice(i + 1));
      break;
    }

    // Long flag with equals: --key=value
    if (arg.startsWith('--') && arg.includes('=')) {
      const eqIdx = arg.indexOf('=');
      const key = arg.slice(0, eqIdx);
      const val = arg.slice(eqIdx + 1);
      const canonicalKey = aliases[key] || key;
      result.values[canonicalKey] = val;
      result.flags[canonicalKey] = true;
      continue;
    }

    // Value flag (e.g. -name *.txt, -k 2, -t ,, -c 4)
    if (valueFlags.has(arg) || (aliases[arg] && valueFlags.has(aliases[arg]))) {
      const canonicalKey = aliases[arg] || arg;
      const nextArg = args[i + 1];
      if (nextArg !== undefined && !nextArg.startsWith('--')) {
        result.values[canonicalKey] = nextArg;
        result.flags[canonicalKey] = true;
        i++; // Consume value
      } else {
        // Missing value, record flag as present but value empty
        result.flags[canonicalKey] = true;
        result.values[canonicalKey] = '';
      }
      continue;
    }

    // Known boolean flag or long flag
    if (booleanFlags.has(arg) || (aliases[arg] && booleanFlags.has(aliases[arg]))) {
      const canonicalKey = aliases[arg] || arg;
      result.flags[canonicalKey] = true;
      continue;
    }

    // Combined short boolean flags (e.g. -rn, -la, -rvf)
    if (arg.startsWith('-') && !arg.startsWith('--') && arg.length > 2 && !/^\-\d+$/.test(arg)) {
      let allCharsKnown = true;
      const chars = arg.slice(1).split('');
      for (const ch of chars) {
        const shortFlag = `-${ch}`;
        if (!booleanFlags.has(shortFlag) && !aliases[shortFlag]) {
          allCharsKnown = false;
        }
      }

      if (allCharsKnown) {
        for (const ch of chars) {
          const shortFlag = `-${ch}`;
          const canonical = aliases[shortFlag] || shortFlag;
          result.flags[canonical] = true;
        }
        continue;
      }
    }

    // Generic flag starting with -
    if (arg.startsWith('-')) {
      const canonical = aliases[arg] || arg;
      result.flags[canonical] = true;
      continue;
    }

    // Otherwise, positional argument
    result.positional.push(arg);
  }

  // If no explicit subcommand found but first positional is in subcommands list
  if (!result.subcommand && result.positional.length > 0) {
    const firstPos = result.positional[0].toLowerCase();
    if (subcommands.has(firstPos)) {
      result.subcommand = firstPos;
      result.positional.shift();
    }
  }

  return result;
}

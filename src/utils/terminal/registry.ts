import type { CommandDef, ManPage } from './types.ts';

export class CommandRegistry {
  private commands: Map<string, CommandDef> = new Map();
  private aliases: Map<string, string> = new Map();

  register(cmd: CommandDef): void {
    const primary = cmd.name.toLowerCase();
    this.commands.set(primary, cmd);

    if (cmd.aliases) {
      for (const alias of cmd.aliases) {
        this.commands.set(alias.toLowerCase(), cmd);
      }
    }
  }

  get(name: string): CommandDef | undefined {
    const clean = name.toLowerCase();
    return this.commands.get(clean);
  }

  getNames(): string[] {
    return Array.from(this.commands.keys()).sort();
  }

  getAll(): CommandDef[] {
    const unique = new Set(this.commands.values());
    return Array.from(unique);
  }

  getManPages(): Record<string, ManPage> {
    const pages: Record<string, ManPage> = {};
    for (const cmd of this.getAll()) {
      if (cmd.man) {
        pages[cmd.name] = cmd.man;
        if (cmd.aliases) {
          for (const a of cmd.aliases) {
            pages[a] = cmd.man;
          }
        }
      }
    }
    return pages;
  }
}

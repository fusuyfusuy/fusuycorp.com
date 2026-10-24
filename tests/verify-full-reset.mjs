import assert from 'node:assert/strict';
import { VirtualFileSystem } from '../src/utils/terminal/vfs.ts';
import { CommandDispatcher } from '../src/utils/terminal/commands.ts';
import { RabbitholeGame } from '../src/utils/terminal/rabbithole.ts';
import { SnakeGame } from '../src/utils/terminal/snake.ts';
import { TerminalSessionStore } from '../src/utils/terminal/session.ts';

console.log('🧪 [FULL-RESET AUDIT]: Verifying full-reset & full-reset --full commands...');

// Mock browser storage & window environments
const mockSessionStorage = new Map();
const mockLocalStorage = new Map();

globalThis.sessionStorage = {
  getItem: (key) => mockSessionStorage.get(key) || null,
  setItem: (key, val) => mockSessionStorage.set(key, String(val)),
  removeItem: (key) => mockSessionStorage.delete(key),
  clear: () => mockSessionStorage.clear(),
  get length() { return mockSessionStorage.size; },
  key: (i) => Array.from(mockSessionStorage.keys())[i] || null,
};

globalThis.localStorage = {
  getItem: (key) => mockLocalStorage.get(key) || null,
  setItem: (key, val) => mockLocalStorage.set(key, String(val)),
  removeItem: (key) => mockLocalStorage.delete(key),
  clear: () => mockLocalStorage.clear(),
  get length() { return mockLocalStorage.size; },
  key: (i) => Array.from(mockLocalStorage.keys())[i] || null,
};

globalThis.window = {
  __terminalSession__: undefined,
  dispatchEvent: () => true
};

const vfs = new VirtualFileSystem('en');
const rabbithole = new RabbitholeGame();
let output = '';
let activeBadge = '';
let activePrompt = null;

const dispatcher = new CommandDispatcher({
  vfs,
  rabbithole,
  snake: new SnakeGame({}),
  history: [],
  outputEl: {},
  appendOutput: (html) => { output += html; },
  clearOutput: () => { output = ''; },
  setPromptBadge: (badge) => { activeBadge = badge; },
  setPromptText: (prompt) => { activePrompt = prompt; }
});

// ==============================================================================
// 1. Test Standard `full-reset` (Terminal OS Ground Zero)
// ==============================================================================
console.log('  1. Mutating terminal environment and testing standard full-reset...');

// Mutate VFS
vfs.writeFile('/home/fusuy/custom_work.txt', 'important data');
vfs.makeDir('/home/fusuy/custom_dir');
vfs.changeDir('/home/fusuy/custom_dir');
assert.equal(vfs.cwd, '/home/fusuy/custom_dir', 'Working directory mutated');

// Mutate Env & Aliases
dispatcher.execute('export SECRET_API_KEY="AI_2026_SUPERSECRET"');
dispatcher.execute('alias mycustom="echo 123"');
assert.equal(dispatcher.getEnv().SECRET_API_KEY, 'AI_2026_SUPERSECRET', 'Env variable set');
assert.equal(dispatcher.getAliases().mycustom, 'echo 123', 'Alias set');

// Mutate Game & Badge
activeBadge = '👑';
rabbithole.state = 'stage2_interrogation';
dispatcher.isGenesisGateActive = true;

// Populate Session Store
TerminalSessionStore.save({
  version: 1,
  outputHtml: '<div>dirty output</div>',
  history: ['cd /home/fusuy/custom_dir', 'export SECRET_API_KEY'],
  cwd: vfs.cwd,
  env: dispatcher.getEnv(),
  aliases: dispatcher.getAliases(),
  lastExitCode: 0,
  isOpen: true,
  isFullscreen: false,
  promptBadge: activeBadge,
  customPromptText: '🔑 [GENESIS TOKEN GATE] ❯ ',
  rabbitholeState: rabbithole.state,
  rabbitholeStage2Step: 1,
  isGenesisGateActive: true
});

// Execute `full-reset`
dispatcher.execute('full-reset');

// Asserts after standard reset:
assert.equal(vfs.cwd, '/home/fusuy', 'CWD reset back to /home/fusuy');
assert.equal(vfs.getNode('/home/fusuy/custom_work.txt'), null, 'Custom files purged from VFS');
assert.equal(vfs.getNode('/home/fusuy/custom_dir'), null, 'Custom directories purged from VFS');
assert.equal(dispatcher.getEnv().SECRET_API_KEY, undefined, 'Custom env variables purged');
assert.equal(dispatcher.getAliases().mycustom, undefined, 'Custom aliases purged');
assert.equal(activeBadge, '', 'Prompt badge reset to empty');
assert.equal(activePrompt, null, 'Custom prompt text reset');
assert.equal(rabbithole.state, 'idle', 'Rabbithole reset to idle');
assert.equal(dispatcher.isGenesisGateActive, false, 'Genesis Gate deactivated');
assert.equal(TerminalSessionStore.load(), null, 'Session storage cleared');
assert.ok(output.includes('Terminal state reset to ground zero'), 'Reset confirmation rendered');
console.log('✓ Standard full-reset verified: Complete Terminal OS ground zero reset');

// ==============================================================================
// 2. Test `full-reset --full` (Entire Webpage Storage Purge)
// ==============================================================================
console.log('  2. Testing full-reset --full (Entire Webpage & Browser Storage Purge)...');

// Set site-wide storage items (stickers, theme, sound, custom state)
mockLocalStorage.clear();
mockSessionStorage.clear();
mockLocalStorage.set('yusuf_stickers_positions', JSON.stringify([{ id: 'st1', x: 100, y: 200 }]));
mockLocalStorage.set('yusuf_terminal_crt', 'true');
mockLocalStorage.set('umami_custom_test', '123');
mockSessionStorage.set('active_sandbox_preset', 'regime_4');

assert.equal(mockLocalStorage.size, 3, 'LocalStorage has 3 keys before full reset');
assert.equal(mockSessionStorage.size, 1, 'SessionStorage has 1 key before full reset');

// Execute `full-reset --full`
output = '';
dispatcher.execute('full-reset --full');

// Asserts after --full purge:
assert.equal(mockLocalStorage.get('yusuf_stickers_positions'), undefined, 'Stickers purged');
assert.equal(mockLocalStorage.get('yusuf_terminal_crt'), undefined, 'CRT setting purged');
assert.equal(mockLocalStorage.get('umami_custom_test'), '123', 'Unrelated domain storage preserved');
assert.equal(mockLocalStorage.size, 1, 'Only scoped keys purged');
assert.equal(mockSessionStorage.size, 0, 'SessionStorage completely purged');
assert.ok(output.includes('FACTORY PURGE: COMPLETE WEBPAGE STATE ZEROED'), 'Factory purge banner rendered');
assert.ok(output.includes('localStorage'), 'Mentioned localStorage in confirmation output');

console.log('✓ full-reset --full verified: Complete Webpage & Storage Purge');
console.log('==============================================================================');
console.log('🏆 ALL FULL-RESET INVARIANTS 100% VERIFIED & COMPLIANT (EXIT 0)');
console.log('==============================================================================');

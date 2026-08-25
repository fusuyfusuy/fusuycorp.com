import assert from 'node:assert/strict';
import { VirtualFileSystem } from '../src/utils/terminal/vfs.ts';
import { CommandDispatcher } from '../src/utils/terminal/commands.ts';
import { RabbitholeGame, verifyVictoryToken } from '../src/utils/terminal/rabbithole.ts';
import { SnakeGame } from '../src/utils/terminal/snake.ts';

console.log('🧪 [EASTER EGGS AUDIT]: Verifying All 3 Terminal Easter Egg Mystery Games...');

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
// 🎮 GAME 1: The Rabbithole Command & The 3 Interactive Questions
// ==============================================================================
console.log('1. Auditing Easter Egg 1: rabbithole command & 3-stage interactive puzzle...');

// Trigger Rabbithole
output = '';
dispatcher.execute('rabbithole');
assert.equal(rabbithole.state, 'stage1_cipher', 'Rabbithole enters stage1_cipher');
assert.ok(output.includes('THE RABBITHOLE PROTOCOL: ACTIVATED'), 'Rabbithole intro banner rendered');
assert.ok(output.includes('IVOR PBQVAT'), 'Cipher challenge presented');

// Level 1: ROT13 Cipher
output = '';
dispatcher.execute('VIBE CODING');
assert.equal(rabbithole.state, 'stage2_interrogation', 'Passphrase accepted, transitioned to stage2_interrogation');
assert.equal(rabbithole.stage2Step, 1, 'Stage 2 step 1 active');
assert.ok(output.includes('LEVEL 1 CLEARED'), 'Level 1 clear banner rendered');
assert.ok(output.includes('QUESTION 1'), 'Question 1 presented');

// Level 2 - Question 1: Directive on UI Clutter
output = '';
dispatcher.execute('B');
assert.equal(rabbithole.state, 'stage2_interrogation', 'Question 1 correct, remaining in stage 2');
assert.equal(rabbithole.stage2Step, 2, 'Stage 2 step 2 active');
assert.ok(output.includes('CORRECT: High velocity, zero-jank philosophy confirmed'), 'Q1 confirmation rendered');
assert.ok(output.includes('QUESTION 2'), 'Question 2 presented');

// Level 2 - Question 2: Stack powering Bountools
output = '';
dispatcher.execute('B');
assert.equal(rabbithole.state, 'stage3_ast_breach', 'Question 2 correct, transitioned to stage3_ast_breach');
assert.ok(output.includes('LEVEL 2 CLEARED'), 'Level 2 clear banner rendered');
assert.ok(output.includes('AST SYNTAX FAULT DETECTED'), 'AST breach prompt presented');

// Level 3: AST Patch
output = '';
dispatcher.execute('patch ZERO_JANK');
assert.equal(rabbithole.state, 'idle', 'Rabbithole completed and state returned to idle');
assert.equal(activeBadge, '👑', 'Root crown badge awarded');
assert.ok(output.includes('LEVEL 3 CLEARED: THE RABBITHOLE HAS BEEN CONQUERED'), 'Level 3 victory banner rendered');

// Verify unlocked secret files in /home/fusuy/secret/
assert.ok(vfs.getNode('/home/fusuy/secret/secret1-cypherpunk-manifesto.txt'), 'Secret 1 unlocked');
assert.ok(vfs.getNode('/home/fusuy/secret/secret2-how-to-become-a-hacker.txt'), 'Secret 2 unlocked');
assert.ok(vfs.getNode('/home/fusuy/secret/secret3-epistemic-truth-vibe-coding.txt'), 'Secret 3 unlocked');
console.log('✓ Easter Egg 1: Rabbithole 3-Question Puzzle & Secret Vault verified');

// ==============================================================================
// 🎮 GAME 2: Fixing .zshrc MOTD Rendering Bug & Rabbithole 2
// ==============================================================================
console.log('2. Auditing Easter Egg 2: .zshrc MOTD bug fix & rabbithole2.sh execution...');

const zshrcContent = vfs.readFile('/home/fusuy/.zshrc').content;
assert.ok(zshrcContent.includes('MOTD_FORMAT="raw_escaped"'), '.zshrc starts with raw_escaped bug');
assert.equal(vfs.isShellConfigPatched(), false, 'VFS reports shell config is initially unpatched');

// Fix .zshrc
vfs.writeFile('/home/fusuy/.zshrc', zshrcContent.replace('MOTD_FORMAT="raw_escaped"', 'MOTD_FORMAT="rich_html"'));
assert.equal(vfs.isShellConfigPatched(), true, 'VFS reports shell config is patched');
assert.ok(vfs.getNode('/home/fusuy/rabbithole2.sh'), 'rabbithole2.sh dynamically generated in /home/fusuy/');

// Execute rabbithole2.sh
output = '';
dispatcher.execute('sh /home/fusuy/rabbithole2.sh');
assert.ok(output.includes('SYNTHETIC PROTOCOL CONVERGENCE // ROLLING CREDITS'), 'Cinematic credits rolling sequence rendered');
assert.ok(output.includes('Alan Turing'), 'Pioneers listed in credits');
assert.ok(output.includes('Demis Hassabis'), 'DeepMind founders listed in credits');

// Extract generated Proof-of-Victory Token
const tokenMatch = output.match(/RABBITHOLE-[0-9A-F]{8}-[0-9A-F]{8}-[0-9A-F]{8}/);
assert.ok(tokenMatch, 'Proof-of-Victory Token generated in output');
const token = tokenMatch[0];

const tokenVerification = verifyVictoryToken(token);
assert.equal(tokenVerification.valid, true, 'Victory token cryptographically verified with HMAC-SHA256');
console.log('✓ Easter Egg 2: .zshrc MOTD Patch, Cinematic Tribute & Victory Token verified');

// ==============================================================================
// 🎮 GAME 3: Subterranean /proc Hierarchy & The Genesis Vault
// ==============================================================================
console.log('3. Auditing Easter Egg 3: /proc kernel hierarchy & Genesis Token Vault...');

// Verify /proc mount
assert.ok(vfs.getNode('/proc'), '/proc hierarchy mounted');
assert.ok(vfs.getNode('/proc/cpuinfo'), '/proc/cpuinfo exists');
assert.ok(vfs.getNode('/proc/meminfo'), '/proc/meminfo exists');
assert.ok(vfs.getNode('/proc/version'), '/proc/version exists');
assert.ok(vfs.getNode('/proc/1/cmdline'), '/proc/1/cmdline exists');
assert.ok(vfs.getNode('/proc/1337/cmdline'), '/proc/1337/cmdline exists');
assert.ok(vfs.getNode('/proc/sys/kernel/genesis_gate.sh'), '/proc/sys/kernel/genesis_gate.sh exists');

// Launch genesis_gate.sh
output = '';
dispatcher.execute('sh /proc/sys/kernel/genesis_gate.sh');
assert.equal(dispatcher.isGenesisGateActive, true, 'Genesis Token Gate activated');
assert.ok(activePrompt.includes('GENESIS TOKEN GATE'), 'Prompt switched to Genesis Token Gate');
assert.ok(output.includes('GENESIS CRYPTOGRAPHIC VAULT'), 'Vault header rendered');

// Test bad token rejection
output = '';
dispatcher.execute('RABBITHOLE-DEADBEEF-DEADBEEF-DEADBEEF');
assert.equal(dispatcher.isGenesisGateActive, true, 'Genesis Token Gate remains active on invalid token');
assert.ok(output.includes('HANDSHAKE ERROR'), 'Handshake error reported');

// Submit genuine token from Game 2
output = '';
dispatcher.execute(token);
assert.equal(dispatcher.isGenesisGateActive, false, 'Genesis Token Gate closed on valid token submission');
assert.equal(activePrompt, null, 'Prompt returned to standard Unix shell');
assert.ok(output.includes('GENESIS SESSION ARCHIVE DECRYPTED'), 'Genesis session archive decrypted');
assert.ok(output.includes('Download Markdown Transcript'), 'Markdown transcript download button rendered');
assert.ok(output.includes('The Genesis Vibe-Coding Session'), 'Genesis session transcript header rendered');

console.log('✓ Easter Egg 3: /proc Subsystem, Cryptographic Gate & Genesis Decryption verified');
console.log('==============================================================================');
console.log('🏆 ALL 3 EASTER EGG MYSTERY GAMES 100% VERIFIED & FULLY FUNCTIONAL (EXIT 0)');
console.log('==============================================================================');

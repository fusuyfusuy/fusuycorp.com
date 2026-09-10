import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { VirtualFileSystem } from '../src/utils/terminal/vfs.ts';
import { CommandDispatcher } from '../src/utils/terminal/commands.ts';
import {
  RabbitholeGame,
  generateVictoryToken,
  verifyVictoryToken,
  runRabbithole2
} from '../src/utils/terminal/rabbithole.ts';
import {
  getTerminalDifficulty,
  setTerminalDifficulty,
  cycleTerminalDifficulty,
  getCommandSuggestions,
  DIFFICULTY_CONFIGS
} from '../src/utils/terminal/difficulty.ts';

console.log('--- VERIFYING TERMINAL GAME LOOP REMEDIATION ---');

function makeRig(lang = 'en') {
  const vfs = new VirtualFileSystem(lang);
  const rabbithole = new RabbitholeGame();
  let output = '';
  const dispatcher = new CommandDispatcher({
    vfs,
    rabbithole,
    history: [],
    outputEl: {},
    appendOutput: (html) => { output += html; },
    clearOutput: () => { output = ''; },
    setPromptBadge: () => {},
    setPromptText: () => {}
  });
  return { vfs, rabbithole, dispatcher, get output() { return output; }, reset() { output = ''; } };
}

// ==============================================================================
// 1. Track-1 full playthrough: stages + strict answers + hint/exit paths
// ==============================================================================
console.log('1. Track-1 playthrough, strict answers, hint/exit paths...');
{
  const { rabbithole } = makeRig();
  // Hint path at stage 1
  rabbithole.start('en');
  assert.equal(rabbithole.state, 'stage1_cipher');
  const hint = rabbithole.handleInput('hint', 'en');
  assert.ok(hint.output.includes('LEVEL 1 HINT'), 'stage-1 hint renders');
  assert.equal(rabbithole.state, 'stage1_cipher', 'hint does not advance state');

  // Exit path
  const exit = rabbithole.handleInput('exit', 'en');
  assert.equal(exit.exit, true, 'exit leaves the game');
  assert.equal(rabbithole.state, 'idle');

  // Re-enter, clear stage 1
  rabbithole.start('en');
  rabbithole.handleInput('vibe coding', 'en');
  assert.equal(rabbithole.state, 'stage2_interrogation');
  assert.equal(rabbithole.stage2Step, 1);

  // Strict answers: 'banana' rejected at step 1 (starts with b but must fail)
  const bad = rabbithole.handleInput('banana', 'en');
  assert.equal(rabbithole.stage2Step, 1, "'banana' rejected at step 1");
  assert.ok(bad.output.includes('rejects'), 'rejection message rendered');

  // 'b' accepted; full BBBBBBA playthrough completes
  const answers = ['b', 'B', 'b', 'b', 'b', 'b', 'a'];
  for (let i = 0; i < 6; i++) {
    const r = rabbithole.handleInput(answers[i], 'en');
    assert.equal(rabbithole.stage2Step, i + 2, `step ${i + 1} accepted, advanced to ${i + 2}`);
    assert.ok(!r.completed, 'not completed mid-sequence');
  }
  const last = rabbithole.handleInput('a', 'en');
  assert.equal(rabbithole.state, 'stage3_ast_breach', 'all 7 answers clear into stage 3');

  // TR keyword alternative still works (fresh game, jump to step 7 via valid path is slow;
  // instead verify keyword matching directly on step 1 with a fresh instance)
  const kw = new RabbitholeGame();
  kw.start('en');
  kw.handleInput('vibe coding', 'en');
  const kwRes = kw.handleInput('zero jank philosophy', 'en');
  assert.equal(kw.stage2Step, 2, 'keyword alternative still accepted');

  // L3 clear mints token in result + renders it in the banner
  const fin = rabbithole.handleInput('patch ZERO_JANK', 'en');
  assert.equal(fin.completed, true, 'L3 clear completes');
  assert.ok(fin.token, 'result carries minted token');
  assert.ok(/^RABBITHOLE-[0-9A-F]{8}-[0-9A-F]{8}-[0-9A-F]{8}$/.test(fin.token), 'token shape valid');
  assert.ok(fin.output.includes(fin.token), 'victory banner renders the token');
  assert.ok(fin.output.includes('data-victory-token'), 'token is a selectable element');
  const check = verifyVictoryToken(fin.token);
  assert.equal(check.valid, true, 'L3-minted token verifies via verifyVictoryToken');
  void last; void kwRes;
}
console.log('✓ Track-1 playthrough, strict answers, hint/exit paths verified');

// ==============================================================================
// 2. Token mint + verify + forgery rejection
// ==============================================================================
console.log('2. Token mint, verify, forgery rejection...');
{
  const token = generateVictoryToken();
  const ok = verifyVictoryToken(token);
  assert.equal(ok.valid, true, 'freshly minted token verifies');
  assert.ok(ok.timestampSec && ok.nonce && ok.solveDateIso, 'verification exposes fields');

  const forged = token.slice(0, -1) + (token.endsWith('0') ? '1' : '0');
  const bad = verifyVictoryToken(forged);
  assert.equal(bad.valid, false, 'forged token rejected');

  const malformed = verifyVictoryToken('RABBITHOLE-NOT-A-TOKEN');
  assert.equal(malformed.valid, false, 'malformed token rejected');

  // Track-2 mint path also verifies
  const r2 = runRabbithole2();
  assert.equal(r2.completed, true);
  assert.equal(verifyVictoryToken(r2.token).valid, true, 'rabbithole2 token verifies');
}
console.log('✓ Token mint, verify, forgery rejection verified');

// ==============================================================================
// 3. sh-gate: denied unpatched / allowed patched
// ==============================================================================
console.log('3. sh rabbithole2.sh gate...');
{
  const { vfs, dispatcher } = makeRig();
  assert.equal(vfs.isShellConfigPatched(), false, 'fresh VFS starts unpatched');
  dispatcher.execute('sh rabbithole2.sh');
  assert.equal(dispatcher.lastExitCode, 1, 'unpatched sh execution denied');
  assert.ok(!vfs.getNode('/proc'), '/proc NOT mounted on denied path');

  // Simulate patch, then mount the script exactly like `zsh` reload does
  const zshrc = vfs.readFile('/home/fusuy/.zshrc').content;
  vfs.writeFile('/home/fusuy/.zshrc', zshrc.replace('MOTD_FORMAT="raw_escaped"', 'MOTD_FORMAT="rich_html"'));
  vfs.ensureRabbithole2Script();
  assert.equal(vfs.isShellConfigPatched(), true, 'shell config patched');
  assert.ok(vfs.getNode('/home/fusuy/rabbithole2.sh'), 'rabbithole2.sh mounted after patch');

  dispatcher.execute('sh rabbithole2.sh');
  assert.equal(dispatcher.lastExitCode, 0, 'patched sh execution mints');
  assert.ok(vfs.getNode('/proc'), '/proc mounted on allowed sh path');
}
console.log('✓ sh-gate denied-unpatched / allowed-patched verified');

// ==============================================================================
// 4. credits mounts /proc
// ==============================================================================
console.log('4. credits mounts /proc...');
{
  const { vfs, dispatcher } = makeRig();
  const zshrc = vfs.readFile('/home/fusuy/.zshrc').content;
  vfs.writeFile('/home/fusuy/.zshrc', zshrc.replace('MOTD_FORMAT="raw_escaped"', 'MOTD_FORMAT="rich_html"'));
  vfs.ensureRabbithole2Script();
  assert.ok(!vfs.getNode('/proc'), '/proc absent before credits');
  dispatcher.execute('credits');
  assert.equal(dispatcher.lastExitCode, 0, 'credits rolls');
  assert.ok(vfs.getNode('/proc'), 'credits mounts /proc (parity with sh path)');
  assert.ok(vfs.getNode('/proc/cpuinfo'), '/proc/cpuinfo mounted via credits');
}
console.log('✓ credits /proc mount verified');

// ==============================================================================
// 5. Godmode: aliases + strict errors
// ==============================================================================
console.log('5. Godmode aliases + strict errors...');
{
  const { dispatcher } = makeRig();
  assert.ok(DIFFICULTY_CONFIGS.godmode, 'godmode config entry exists');

  for (const alias of ['godmode', 'ironman', 'hardcore']) {
    dispatcher.execute(`difficulty ${alias}`);
    assert.equal(dispatcher.lastExitCode, 0, `difficulty ${alias} accepted`);
    assert.equal(getTerminalDifficulty(), 'godmode', `${alias} maps to godmode`);
  }

  // Cycle order: beginner -> intermediate -> expert -> godmode -> beginner
  setTerminalDifficulty('beginner');
  assert.equal(cycleTerminalDifficulty(), 'intermediate');
  assert.equal(cycleTerminalDifficulty(), 'expert');
  assert.equal(cycleTerminalDifficulty(), 'godmode');
  assert.equal(cycleTerminalDifficulty(), 'beginner');

  // Strict unknown-command errors: zero suggestions in godmode…
  setTerminalDifficulty('godmode');
  assert.deepEqual(getCommandSuggestions('hlep', ['help', 'ls', 'cat']), [], 'godmode yields no suggestions');
  assert.deepEqual(getCommandSuggestions('sl', ['help', 'ls', 'cat']), [], 'godmode ignores typo dictionary');
  // …but beginner still assists (no regression)
  setTerminalDifficulty('beginner');
  assert.ok(getCommandSuggestions('hlep', ['help', 'ls', 'cat']).includes('help'), 'beginner suggestions intact');

  // Hints obfuscated in godmode, intact otherwise
  setTerminalDifficulty('godmode');
  const g = new RabbitholeGame();
  g.start('en');
  assert.ok(g.handleInput('hint', 'en').output.includes('redacted'), 'godmode hint redacted');
  setTerminalDifficulty('beginner');
  const b = new RabbitholeGame();
  b.start('en');
  assert.ok(b.handleInput('hint', 'en').output.includes('LEVEL 1 HINT'), 'beginner hint intact');
  setTerminalDifficulty('beginner');
}
console.log('✓ Godmode aliases + strict errors verified');

// ==============================================================================
// 6. Proofer cert full-token (static assert)
// ==============================================================================
console.log('6. Proofer cert full-token static assert...');
{
  const code = fs.readFileSync(path.resolve('src/components/sandboxes/VictoryProoferCanvas.astro'), 'utf-8');
  assert.ok(!code.includes('token.slice(0, 43)'), 'cert no longer truncates the token');
  assert.ok(code.includes('currentCertData.token.padEnd(46)'), 'cert embeds the FULL token');
  assert.ok(code.includes('rabbithole2'), 'notice names the rabbithole2 track');
  assert.ok(code.includes('.zshrc'), 'notice names the .zshrc fix');
  assert.ok(code.includes('Level 3'), 'notice names interactive L3 as a token source');
}
console.log('✓ Proofer cert full-token verified');

console.log('==============================================================================');
console.log('🏆 TERMINAL GAME LOOP REMEDIATION 100% VERIFIED (EXIT 0)');
console.log('==============================================================================');

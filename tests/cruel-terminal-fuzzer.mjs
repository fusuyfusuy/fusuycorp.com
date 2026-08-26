import assert from 'node:assert/strict';
import { VirtualFileSystem } from '../src/utils/terminal/vfs.ts';
import { CommandDispatcher } from '../src/utils/terminal/commands.ts';

console.log('🧪 [CRUEL TEST 1]: Running Relentless Terminal Shell & Pipeline Fuzzer...');

const vfs = new VirtualFileSystem('en');
const outputBuffer = [];
const dispatcher = new CommandDispatcher({
  vfs,
  rabbithole: { state: 'idle' },
  snake: { isActive: false },
  history: [],
  outputEl: {},
  appendOutput: (html) => outputBuffer.push(html),
  clearOutput: () => { outputBuffer.length = 0; },
  setPromptBadge: () => {}
});

function exec(cmd) {
  outputBuffer.length = 0;
  dispatcher.execute(cmd);
  return outputBuffer.join('\n');
}

// 1. Deep Multi-Stage Pipeline Composition
console.log('  Testing 10-stage pipeline composition...');
exec('echo "zero jank invariant\nslow bloat failure\nclean ast mapping" | grep -i invariant | rot13 | rot13 | base64 | base64 -d | head -n 1 | tail -n 1 | wc -w > /home/fusuy/pipeline_10_res.txt');
const pipe10Res = vfs.readFile('/home/fusuy/pipeline_10_res.txt');
assert.ok(pipe10Res.success, '10-stage pipeline created file');
assert.ok(pipe10Res.content.trim().startsWith('3') || pipe10Res.content.includes('3'), '10-stage pipeline counted 3 words correctly');

// 2. Fuzzing Empty and Malformed Pipelines
console.log('  Testing malformed pipeline syntax...');
assert.doesNotThrow(() => exec('|||'), 'Triple pipe does not throw');
assert.doesNotThrow(() => exec('ls | | grep'), 'Empty middle pipe stage handled');
assert.doesNotThrow(() => exec('| echo test |'), 'Leading/trailing pipe handled');
assert.doesNotThrow(() => exec(''), 'Empty string handled');
assert.doesNotThrow(() => exec('      '), 'Whitespace string handled');

// 3. Fuzzing Quotes and Escaped Characters
console.log('  Testing mismatched and nested quotes in commands...');
assert.doesNotThrow(() => exec('echo "unterminated quote | grep foo'), 'Unterminated double quote does not crash');
assert.doesNotThrow(() => exec("echo 'unterminated single quote | grep bar"), 'Unterminated single quote does not crash');
exec('echo "nested \'inner single\' quotes" > /home/fusuy/quote_test.txt');
const quoteRead = vfs.readFile('/home/fusuy/quote_test.txt');
assert.ok(quoteRead.content.includes("nested 'inner single' quotes"), 'Nested quotes preserve literal contents');

// 4. Parameter Expansion Robustness
console.log('  Testing parameter expansion & non-existent variables...');
exec('export FOO="bar_value_123"');
exec('echo "FOO is $FOO and user is $USER" > /home/fusuy/env_exp_test.txt');
const envRead = vfs.readFile('/home/fusuy/env_exp_test.txt');
assert.ok(envRead.content.includes('bar_value_123'), 'Custom exported variable $FOO expanded');
assert.ok(envRead.content.includes(dispatcher.getEnv('USER')) || envRead.content.includes('fusuy'), 'System variable $USER expanded');

// Non-existent variable must not crash
assert.doesNotThrow(() => exec('echo "unknown $DOES_NOT_EXIST_XYZ_999"'), 'Unknown variable expansion does not throw');

// 5. Permission Security Gates on Redirection
console.log('  Testing permission security gates on write/append...');
vfs.writeFile('/home/fusuy/locked.txt', 'secret initial content');
vfs.chmod('/home/fusuy/locked.txt', '000'); // make read/write impossible
const deniedOut = exec('echo "hacked overwrite" > /home/fusuy/locked.txt');
assert.ok(deniedOut.includes('Permission denied') || deniedOut.includes('denied') || deniedOut.includes('error'), 'Overwriting locked file was prevented by permission gate');

// Unlock and verify original content was preserved
vfs.chmod('/home/fusuy/locked.txt', '644');
const unlockedRead = vfs.readFile('/home/fusuy/locked.txt');
assert.equal(unlockedRead.content, 'secret initial content', 'Original content remained pristine despite write attempt');

// 6. Giant Buffer Stress Test (100,000 characters)
console.log('  Testing 100,000 character buffer stress test...');
const hugePayload = 'VIBE_CODING_'.repeat(8500); // ~102,000 bytes
const t0 = performance.now();
exec(`echo "${hugePayload}" > /home/fusuy/giant_file.txt`);
const t1 = performance.now();
assert.ok((t1 - t0) < 150, `Huge file write executed in ${(t1 - t0).toFixed(2)}ms (sub-150ms budget)`);

const giantRead = vfs.readFile('/home/fusuy/giant_file.txt');
assert.equal(giantRead.content.length, hugePayload.length, 'Huge payload written and read without byte loss');

// 7. Pipe with giant payload to wc
const wcHugeOut = exec('cat /home/fusuy/giant_file.txt | wc');
assert.ok(wcHugeOut.includes(String(hugePayload.length)), 'wc verified exact character count of giant payload');

// 8. Alias Management
console.log('  Testing alias and unalias mechanics...');
exec("alias lslong='ls -la'");
exec('unalias lslong');
assert.doesNotThrow(() => exec('lslong'), 'Executing unaliased command falls back cleanly');

console.log('✅ [CRUEL TEST 1 PASSED]: Terminal Parser, Pipeline Engine & Security Gates 100% Invariant Compliant.');

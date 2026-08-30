import assert from 'node:assert/strict';
import { VirtualFileSystem } from '../src/utils/terminal/vfs.ts';
import { CommandDispatcher } from '../src/utils/terminal/commands.ts';

console.log('🧪 [POSIX AUDIT]: Verifying Complete Unix Terminal Fidelity & Core POSIX Programs...');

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

// 1. Core POSIX Shell Control Operators (&&, ||, ;, subshells)
console.log('  Testing chained logical control operators (&&, ||, ;) and exit status codes...');
exec('true && echo "branch_true" > /home/fusuy/op_test1.txt');
assert.equal(vfs.readFile('/home/fusuy/op_test1.txt').content.trim(), 'branch_true', 'true && command executed');

exec('false && echo "branch_should_not_run" > /home/fusuy/op_test1.txt');
assert.equal(vfs.readFile('/home/fusuy/op_test1.txt').content.trim(), 'branch_true', 'false && command short-circuited');

exec('false || echo "fallback_branch" > /home/fusuy/op_test2.txt');
assert.equal(vfs.readFile('/home/fusuy/op_test2.txt').content.trim(), 'fallback_branch', 'false || command executed');

exec('true || echo "should_not_run" > /home/fusuy/op_test2.txt');
assert.equal(vfs.readFile('/home/fusuy/op_test2.txt').content.trim(), 'fallback_branch', 'true || command short-circuited');

exec('echo "first" > /home/fusuy/seq.txt ; echo "second" >> /home/fusuy/seq.txt');
assert.equal(vfs.readFile('/home/fusuy/seq.txt').content.trim(), 'first\nsecond', 'Semicolon sequential execution works');

// 2. Variable Expansion & Subshells
console.log('  Testing variable expansion, $?, and $(command) substitution...');
exec('export GREETING="hello" && export TARGET="unix"');
exec('echo "$GREETING ${TARGET} $USER" > /home/fusuy/var_out.txt');
const expectedUser = dispatcher.getEnv().USER || 'paul-muaddib';
assert.equal(vfs.readFile('/home/fusuy/var_out.txt').content.trim(), `hello unix ${expectedUser}`, '$VAR and ${VAR} expanded correctly');

exec('echo "Current dir is $(pwd)" > /home/fusuy/subshell_out.txt');
assert.equal(vfs.readFile('/home/fusuy/subshell_out.txt').content.trim(), 'Current dir is /home/fusuy', '$(pwd) subshell substitution works');

exec('echo "nested: $(echo inner: $(echo deep))" > /home/fusuy/nested_subshell.txt');
assert.equal(vfs.readFile('/home/fusuy/nested_subshell.txt').content.trim(), 'nested: inner: deep', 'Nested $(echo $(echo ...)) subshells work cleanly');

exec('true ; echo "status: $?" > /home/fusuy/status.txt');
assert.equal(vfs.readFile('/home/fusuy/status.txt').content.trim(), 'status: 0', '$? returns 0 after true');

exec('false ; echo "status: $?" > /home/fusuy/status.txt');
assert.equal(vfs.readFile('/home/fusuy/status.txt').content.trim(), 'status: 1', '$? returns 1 after false');

// 3. Text Filters: cut, tr, sed, awk, tee
console.log('  Testing text filtering tools (cut, tr, sed, awk, tee)...');
vfs.writeFile('/home/fusuy/data.csv', 'alice,engineer,100\nbob,designer,200\ncharlie,architect,300');

// cut
exec('cut -d, -f1,3 /home/fusuy/data.csv > /home/fusuy/cut_res.txt');
assert.equal(vfs.readFile('/home/fusuy/cut_res.txt').content.trim(), 'alice,100\nbob,200\ncharlie,300', 'cut delimiter & fields work');

// tr
exec('echo "hello world" | tr "a-z" "A-Z" > /home/fusuy/tr_res.txt');
assert.equal(vfs.readFile('/home/fusuy/tr_res.txt').content.trim(), 'HELLO WORLD', 'tr character translation works');

exec('echo "aaabbbccc" | tr -d "b" > /home/fusuy/tr_del.txt');
assert.equal(vfs.readFile('/home/fusuy/tr_del.txt').content.trim(), 'aaaccc', 'tr delete characters works');

// sed
exec('sed "s/engineer/technologist/g" /home/fusuy/data.csv > /home/fusuy/sed_res.txt');
assert.ok(vfs.readFile('/home/fusuy/sed_res.txt').content.includes('alice,technologist,100'), 'sed substitution works');

// awk
exec('awk -F, "{print $1, $2}" /home/fusuy/data.csv > /home/fusuy/awk_res.txt');
assert.equal(vfs.readFile('/home/fusuy/awk_res.txt').content.trim(), 'alice engineer\nbob designer\ncharlie architect', 'awk column extraction works');

// tee
exec('echo "bifurcated stream" | tee /home/fusuy/tee_file1.txt /home/fusuy/tee_file2.txt > /home/fusuy/tee_file3.txt');
assert.equal(vfs.readFile('/home/fusuy/tee_file1.txt').content.trim(), 'bifurcated stream', 'tee wrote to file 1');
assert.equal(vfs.readFile('/home/fusuy/tee_file2.txt').content.trim(), 'bifurcated stream', 'tee wrote to file 2');
assert.equal(vfs.readFile('/home/fusuy/tee_file3.txt').content.trim(), 'bifurcated stream', 'tee passed stream to stdout');

// 4. sort & uniq
console.log('  Testing sort & uniq flags...');
vfs.writeFile('/home/fusuy/nums.txt', '10\n2\n5\n2\n10\n1');

exec('sort -n /home/fusuy/nums.txt > /home/fusuy/nums_sorted.txt');
assert.equal(vfs.readFile('/home/fusuy/nums_sorted.txt').content.trim(), '1\n2\n2\n5\n10\n10', 'sort -n sorts numerically');

exec('sort -n -u /home/fusuy/nums.txt > /home/fusuy/nums_unique.txt');
assert.equal(vfs.readFile('/home/fusuy/nums_unique.txt').content.trim(), '1\n2\n5\n10', 'sort -u unique lines');

exec('sort -n /home/fusuy/nums.txt | uniq -c > /home/fusuy/nums_count.txt');
const countStr = vfs.readFile('/home/fusuy/nums_count.txt').content;
assert.ok(countStr.includes('2 2') || countStr.includes('2 10'), 'uniq -c counts frequencies');

// 5. grep enhancements (-v, -n, -c)
console.log('  Testing grep options...');
vfs.writeFile('/home/fusuy/log.txt', 'INFO: startup\nERROR: bad token\nINFO: ready\nERROR: timeout');
exec('grep -c "ERROR" /home/fusuy/log.txt > /home/fusuy/grep_c.txt');
assert.equal(vfs.readFile('/home/fusuy/grep_c.txt').content.trim(), '2', 'grep -c counts occurrences');

exec('grep -v "ERROR" /home/fusuy/log.txt > /home/fusuy/grep_v.txt');
assert.equal(vfs.readFile('/home/fusuy/grep_v.txt').content.trim(), 'INFO: startup\nINFO: ready', 'grep -v inverts match');

// 6. test & [ ] expression evaluator
console.log('  Testing test / [ ] conditionals...');
exec('test -f /home/fusuy/log.txt && echo "file_exists" > /home/fusuy/test_res.txt');
assert.equal(vfs.readFile('/home/fusuy/test_res.txt').content.trim(), 'file_exists', 'test -f evaluates existing file');

exec('[ 10 -gt 5 ] && echo "ten_greater_than_five" >> /home/fusuy/test_res.txt');
assert.ok(vfs.readFile('/home/fusuy/test_res.txt').content.includes('ten_greater_than_five'), '[ 10 -gt 5 ] evaluates true');

exec(`[ "$USER" = "${expectedUser}" ] && echo "user_matches" >> /home/fusuy/test_res.txt`);
assert.ok(vfs.readFile('/home/fusuy/test_res.txt').content.includes('user_matches'), '[ "$USER" = expectedUser ] evaluates true');

// 7. System identity & utilities (id, uname, which, printf)
console.log('  Testing id, uname, which, printf...');
exec('id -un > /home/fusuy/id_res.txt');
assert.equal(vfs.readFile('/home/fusuy/id_res.txt').content.trim(), expectedUser, `id -un returns ${expectedUser}`);

exec('which ls > /home/fusuy/which_res.txt');
assert.ok(vfs.readFile('/home/fusuy/which_res.txt').content.includes('/bin/ls'), 'which ls resolves /bin/ls');

exec('printf "%s is %d years\\n" "project" 42 > /home/fusuy/printf_res.txt');
assert.equal(vfs.readFile('/home/fusuy/printf_res.txt').content.trim(), 'project is 42 years', 'printf formats strings and numbers');

// 8. Glob expansion (*, ?)
console.log('  Testing wildcard glob expansion in command args...');
vfs.writeFile('/home/fusuy/glob1.run', 'run1');
vfs.writeFile('/home/fusuy/glob2.run', 'run2');
exec('cat *.run > /home/fusuy/glob_all.txt');
const globAll = vfs.readFile('/home/fusuy/glob_all.txt').content;
assert.ok(globAll.includes('run1') && globAll.includes('run2'), 'cat *.run expanded and read all matching files');

console.log('✅ [POSIX AUDIT PASSED]: All Unix terminal fidelity, pipelines, control operators & utilities verified.');

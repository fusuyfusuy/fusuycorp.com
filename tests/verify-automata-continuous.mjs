import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

console.log('--- RUNNING CONTINUOUS AUTOMATA SHIPPED-CODE VERIFICATION (Jones + Rafler) ---');

const smoothPath = path.resolve('src/components/sandboxes/SmoothLifeCanvas.astro');
const smoothCode = fs.readFileSync(smoothPath, 'utf-8');
const physPath = path.resolve('src/components/sandboxes/PhysarumCanvas.astro');
const physCode = fs.readFileSync(physPath, 'utf-8');

// 1. Pin Rafler canonical constants from shipped source
console.log('1. Pinning shipped Rafler constants...');
function num(code, name) {
  const m = code.match(new RegExp(`const ${name} = ([\\d.]+);`));
  assert.ok(m, `Shipped constant ${name} parses`);
  return +m[1];
}
const C = {
  ra: num(smoothCode, 'ra'),
  b1: num(smoothCode, 'b1'), b2: num(smoothCode, 'b2'),
  d1: num(smoothCode, 'd1'), d2: num(smoothCode, 'd2'),
  alpha_n: num(smoothCode, 'alpha_n'), alpha_m: num(smoothCode, 'alpha_m'),
};
const rim = smoothCode.match(/const ri = ra \/ ([\d.]+);/);
assert.ok(rim, 'Shipped ri parses as ra/N');
C.ri = C.ra / +rim[1];
assert.ok(C.ra === 12 && C.ri === 4, `ra=12, ri=ra/3 (got ${C.ra}/${C.ri})`);
for (const [k, v] of [['b1', 0.257], ['b2', 0.336], ['d1', 0.365], ['d2', 0.549], ['alpha_n', 0.028], ['alpha_m', 0.147]]) {
  assert.ok(Math.abs(C[k] - v) < 1e-12, `Shipped ${k}=${v} (got ${C[k]})`);
}
console.log('✓ Rafler constants match the published rule.');

// 2. Extract shipped sigma1/sigma2/S and verify against closed-form reference
console.log('2. Verifying SHIPPED S(n,m) transition function...');
function fnBody(sig) {
  const m = smoothCode.match(new RegExp(sig + ` \\{([\\s\\S]*?)\\n    \\}`));
  assert.ok(m, `Shipped ${sig} extracts from component`);
  return m[1];
}
const shipSigma1 = new Function('x', 'a', 'alpha', fnBody('function sigma1\\(x: number, a: number, alpha: number\\)'));
const shipSigma2 = new Function('x', 'a', 'b', 'alpha', 'sigma1',
  fnBody('function sigma2\\(x: number, a: number, b: number, alpha: number\\)'));
const shipSFactory = new Function('n', 'm', 'sigma1', 'sigma2',
  `const b1=${C.b1},b2=${C.b2},d1=${C.d1},d2=${C.d2},alpha_n=${C.alpha_n},alpha_m=${C.alpha_m};` +
  fnBody('function S\\(n: number, m: number\\)'));
function shipS(n, m) {
  const s1 = (x, a, al) => shipSigma1(x, a, al);
  const s2 = (x, a, b, al) => shipSigma2(x, a, b, al, s1);
  return shipSFactory(n, m, s1, s2);
}
function refSigma1(x, a, alpha) { return 1 / (1 + Math.exp(-4 * (x - a) / alpha)); }
function refS(n, m) {
  const g = (mm) => refSigma1(mm, 0.5, C.alpha_m);
  return refSigma1(n, g(m) * (C.b1 - C.d1) + C.d1, C.alpha_n) *
    (1 - refSigma1(n, g(m) * (C.b2 - C.d2) + C.d2, C.alpha_n));
}
// Spot values + full [0,1]^2 sweep: output must stay in [0,1] and match reference
for (let i = 0; i <= 20; i++) {
  for (let j = 0; j <= 20; j++) {
    const n = i / 20, m = j / 20;
    const got = shipS(n, m);
    const want = refS(n, m);
    assert.ok(Number.isFinite(got), `S(${n},${m}) finite`);
    assert.ok(got >= 0 && got <= 1, `S(${n},${m}) in [0,1]`);
    assert.ok(Math.abs(got - want) < 1e-12, `S(${n},${m}) matches closed form`);
  }
}
console.log('✓ Shipped S(n,m) matches Rafler closed form on 441 grid points.');

// 3. Jones sensor-motor structure pins (Physarum)
console.log('3. Verifying shipped Jones sensor-motor structure...');
assert.ok(physCode.includes('sense(i, 0)') && physCode.includes('sense(i, -sensorAngle)') && physCode.includes('sense(i, sensorAngle)'),
  'Three-sensor sampling (forward/left/right) present');
assert.ok(physCode.includes('angle[i] += (Math.random() < 0.5 ? 1 : -1) * turnSpeed'),
  'Random turn on worst-forward present');
assert.ok(physCode.includes('Math.min(trailMap[') && physCode.includes(', 5.0)'),
  'Trail deposit clamp present');
assert.ok(physCode.includes('/ 9.0) * decayFactor'), '3x3 blur + decay present');
assert.ok(physCode.includes('NUM_AGENTS = 30000'), 'Agent count pinned at 30000');
assert.ok(physCode.includes('AGENT_SPEED'), 'Documented speed constant present');
console.log('✓ Jones sensor-motor kernel structure verified.');

console.log('\n✅ ALL CONTINUOUS AUTOMATA SHIPPED-CODE CHECKS PASSED (EXIT 0)');

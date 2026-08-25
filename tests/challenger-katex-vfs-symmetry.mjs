import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import katex from 'katex';
import { sandboxResources as enResources } from '../src/data/sandboxResources.ts';
import { trSandboxResources as trResources } from '../src/i18n/sandboxResources.ts';
import { VirtualFileSystem } from '../src/utils/terminal/vfs.ts';

console.log('⚡ [CHALLENGER 2 ADVERSARIAL AUDITOR]: Starting KaTeX, Symmetry & VFS Route Stress Test...\n');

let totalKatexFormulasChecked = 0;
let totalInlineMathChecked = 0;
const katexErrors = [];

// Helper to extract inline math $...$
function extractInlineMath(text) {
  if (!text || typeof text !== 'string') return [];
  const matches = [];
  const regex = /\$([^\$]+)\$/g;
  let match;
  while ((match = regex.exec(text)) !== null) {
    matches.push(match[1]);
  }
  return matches;
}

// Helper to validate KaTeX formula strictly
function validateKatex(formula, context, displayMode = false) {
  try {
    katex.renderToString(formula, {
      throwOnError: true,
      displayMode: displayMode
    });
    return true;
  } catch (err) {
    katexErrors.push({
      formula,
      context,
      displayMode,
      error: err.message
    });
    return false;
  }
}

// -------------------------------------------------------------
// 1. ADVERSARIAL KATEX FORMULA VALIDATION
// -------------------------------------------------------------
console.log('🔍 [SECTION 1]: Stress-testing KaTeX formulas in EN and TR resources...');

function validateResourceFormulas(dataset, lang) {
  for (const [id, data] of Object.entries(dataset)) {
    // 1. Display mathFormula
    if (data.mathFormula) {
      totalKatexFormulasChecked++;
      const ok = validateKatex(data.mathFormula, `${lang}:${id}:mathFormula`, true);
      assert.ok(ok, `KaTeX error in ${lang}:${id}:mathFormula -> "${data.mathFormula}"`);
    }

    // 2. Inline formulas in text fields
    const textFields = [
      { field: 'title', val: data.title },
      { field: 'tagline', val: data.tagline },
      { field: 'historicalContext', val: data.historicalContext },
      { field: 'algorithmSummary', val: data.algorithmSummary }
    ];

    data.experiments?.forEach((exp, idx) => {
      textFields.push({ field: `experiments[${idx}].label`, val: exp.label });
      textFields.push({ field: `experiments[${idx}].instruction`, val: exp.instruction });
      textFields.push({ field: `experiments[${idx}].expectedResult`, val: exp.expectedResult });
    });

    data.resources?.forEach((res, idx) => {
      textFields.push({ field: `resources[${idx}].title`, val: res.title });
      textFields.push({ field: `resources[${idx}].authorOrSource`, val: res.authorOrSource });
      textFields.push({ field: `resources[${idx}].description`, val: res.description });
    });

    for (const { field, val } of textFields) {
      const inlines = extractInlineMath(val);
      for (const math of inlines) {
        totalInlineMathChecked++;
        const ok = validateKatex(math, `${lang}:${id}:${field}`, false);
        assert.ok(ok, `KaTeX error in ${lang}:${id}:${field} inline math -> "$${math}$"`);
      }
    }
  }
}

validateResourceFormulas(enResources, 'EN');
validateResourceFormulas(trResources, 'TR');

console.log(`  ✓ Display Math formulas validated: ${totalKatexFormulasChecked}`);
console.log(`  ✓ Inline Math formulas validated: ${totalInlineMathChecked}`);
console.log(`  ✓ KaTeX parsing errors: ${katexErrors.length}`);
assert.equal(katexErrors.length, 0, 'No KaTeX syntax/parse errors allowed');

// -------------------------------------------------------------
// 2. 100% STRUCTURAL & CONTENT SYMMETRY AUDIT
// -------------------------------------------------------------
console.log('\n🔍 [SECTION 2]: Auditing EN vs TR 1:1 structural and data symmetry...');

const enKeys = Object.keys(enResources).sort();
const trKeys = Object.keys(trResources).sort();

assert.equal(enKeys.length, 32, 'EN sandbox count must be exactly 32');
assert.equal(trKeys.length, 32, 'TR sandbox count must be exactly 32');
assert.deepEqual(enKeys, trKeys, 'EN and TR must contain the exact identical set of 32 sandbox IDs');

const placeholderForbidden = [
  'TODO', 'TBD', '[placeholder]', 'lorem ipsum', 'undefined', 'null', '[object Object]'
];

for (const id of enKeys) {
  const en = enResources[id];
  const tr = trResources[id];

  assert.equal(en.id, id, `EN ${id}: ID mismatch`);
  assert.equal(tr.id, id, `TR ${id}: ID mismatch`);

  // Basic string presence & minimum length
  assert.ok(en.title && en.title.trim().length >= 3, `EN ${id}: title missing/too short`);
  assert.ok(tr.title && tr.title.trim().length >= 3, `TR ${id}: title missing/too short`);
  assert.ok(en.tagline && en.tagline.trim().length >= 10, `EN ${id}: tagline missing/too short`);
  assert.ok(tr.tagline && tr.tagline.trim().length >= 10, `TR ${id}: tagline missing/too short`);
  assert.ok(en.historicalContext && en.historicalContext.trim().length >= 30, `EN ${id}: historicalContext missing/too short`);
  assert.ok(tr.historicalContext && tr.historicalContext.trim().length >= 30, `TR ${id}: historicalContext missing/too short`);
  assert.ok(en.algorithmSummary && en.algorithmSummary.trim().length >= 30, `EN ${id}: algorithmSummary missing/too short`);
  assert.ok(tr.algorithmSummary && tr.algorithmSummary.trim().length >= 30, `TR ${id}: algorithmSummary missing/too short`);

  // mathFormula presence parity
  if (en.mathFormula || tr.mathFormula) {
    assert.ok(en.mathFormula, `EN ${id} missing mathFormula while TR has it`);
    assert.ok(tr.mathFormula, `TR ${id} missing mathFormula while EN has it`);
  }

  // Experiments parity
  assert.ok(Array.isArray(en.experiments), `EN ${id}: experiments must be an array`);
  assert.ok(Array.isArray(tr.experiments), `TR ${id}: experiments must be an array`);
  assert.equal(en.experiments.length, tr.experiments.length, `EN vs TR experiments length mismatch for ${id} (${en.experiments.length} vs ${tr.experiments.length})`);
  assert.ok(en.experiments.length >= 1, `${id} must have at least 1 experiment prompt`);

  for (let i = 0; i < en.experiments.length; i++) {
    const enExp = en.experiments[i];
    const trExp = tr.experiments[i];

    assert.equal(Boolean(enExp.isPlus), Boolean(trExp.isPlus), `${id} experiment ${i} isPlus mismatch`);
    assert.ok(enExp.label && enExp.label.trim().length > 0, `EN ${id} exp ${i} label empty`);
    assert.ok(trExp.label && trExp.label.trim().length > 0, `TR ${id} exp ${i} label empty`);
    assert.ok(enExp.instruction && enExp.instruction.trim().length > 0, `EN ${id} exp ${i} instruction empty`);
    assert.ok(trExp.instruction && trExp.instruction.trim().length > 0, `TR ${id} exp ${i} instruction empty`);
    assert.ok(enExp.expectedResult && enExp.expectedResult.trim().length > 0, `EN ${id} exp ${i} expectedResult empty`);
    assert.ok(trExp.expectedResult && trExp.expectedResult.trim().length > 0, `TR ${id} exp ${i} expectedResult empty`);
  }

  // Resources parity
  assert.ok(Array.isArray(en.resources), `EN ${id}: resources must be an array`);
  assert.ok(Array.isArray(tr.resources), `TR ${id}: resources must be an array`);
  assert.equal(en.resources.length, tr.resources.length, `EN vs TR resources length mismatch for ${id} (${en.resources.length} vs ${tr.resources.length})`);
  assert.ok(en.resources.length >= 1, `${id} must have at least 1 resource`);

  for (let j = 0; j < en.resources.length; j++) {
    const enRes = en.resources[j];
    const trRes = tr.resources[j];

    assert.equal(enRes.type, trRes.type, `${id} resource ${j} type mismatch (${enRes.type} vs ${trRes.type})`);
    assert.equal(enRes.url, trRes.url, `${id} resource ${j} URL mismatch (${enRes.url} vs ${trRes.url})`);
    assert.ok(enRes.url.startsWith('http://') || enRes.url.startsWith('https://'), `${id} resource ${j} URL invalid: ${enRes.url}`);
    assert.ok(enRes.authorOrSource && enRes.authorOrSource.trim().length > 0, `EN ${id} res ${j} authorOrSource empty`);
    assert.ok(trRes.authorOrSource && trRes.authorOrSource.trim().length > 0, `TR ${id} res ${j} authorOrSource empty`);
    assert.ok(enRes.title && enRes.title.trim().length > 0, `EN ${id} res ${j} title empty`);
    assert.ok(trRes.title && trRes.title.trim().length > 0, `TR ${id} res ${j} title empty`);
    assert.ok(enRes.description && enRes.description.trim().length > 0, `EN ${id} res ${j} description empty`);
    assert.ok(trRes.description && trRes.description.trim().length > 0, `TR ${id} res ${j} description empty`);
  }

  // Placeholder check
  const allEnStrings = [en.title, en.tagline, en.historicalContext, en.algorithmSummary, ...en.experiments.map(e => e.label + ' ' + e.instruction + ' ' + e.expectedResult), ...en.resources.map(r => r.title + ' ' + r.description)];
  const allTrStrings = [tr.title, tr.tagline, tr.historicalContext, tr.algorithmSummary, ...tr.experiments.map(e => e.label + ' ' + e.instruction + ' ' + e.expectedResult), ...tr.resources.map(r => r.title + ' ' + r.description)];

  for (const str of allEnStrings) {
    for (const bad of placeholderForbidden) {
      assert.ok(!str.includes(bad), `Forbidden placeholder "${bad}" found in EN ${id}`);
    }
  }
  for (const str of allTrStrings) {
    for (const bad of placeholderForbidden) {
      assert.ok(!str.includes(bad), `Forbidden placeholder "${bad}" found in TR ${id}`);
    }
  }
}

console.log(`  ✓ 32/32 Sandboxes have 100% key-for-key, experiment-for-experiment, resource-for-resource symmetry.`);

// -------------------------------------------------------------
// 3. VIRTUAL FILE SYSTEM ROUTE AUDIT & RESOLUTION
// -------------------------------------------------------------
console.log('\n🔍 [SECTION 3]: Auditing VFS terminal registration and page route existence...');

const vfs = new VirtualFileSystem('en');

// Check EN VFS
vfs.setLanguage('en');
const enSandboxesDir = vfs.listDir('/home/fusuy/sandboxes');
assert.ok(enSandboxesDir.success, 'EN /home/fusuy/sandboxes directory must exist in VFS');
const enSandboxFiles = enSandboxesDir.entries.map(e => e.name);

// Check TR VFS
vfs.setLanguage('tr');
const trSandboxesDir = vfs.listDir('/home/fusuy/sandboxes');
assert.ok(trSandboxesDir.success, 'TR /home/fusuy/sandboxes directory must exist in VFS');
const trSandboxFiles = trSandboxesDir.entries.map(e => e.name);

assert.equal(enSandboxFiles.length, 32, `EN VFS sandboxes directory must contain 32 items (found ${enSandboxFiles.length})`);
assert.equal(trSandboxFiles.length, 32, `TR VFS sandboxes directory must contain 32 items (found ${trSandboxFiles.length})`);

for (const id of enKeys) {
  const runFileName = `${id}.run`;
  assert.ok(enSandboxFiles.includes(runFileName), `EN VFS missing ${runFileName}`);
  assert.ok(trSandboxFiles.includes(runFileName), `TR VFS missing ${runFileName}`);

  // Test EN content & route
  vfs.setLanguage('en');
  const enRead = vfs.readFile(`/home/fusuy/sandboxes/${runFileName}`);
  assert.ok(enRead.success, `Failed to read EN VFS file ${runFileName}`);
  assert.ok(enRead.content.includes(`ROUTE: /en/sandboxes/${id}`), `EN ${runFileName} does not contain correct ROUTE`);
  assert.ok(enRead.content.includes(`LAUNCH: Type "goto /en/sandboxes/${id}"`), `EN ${runFileName} does not contain correct LAUNCH instruction`);

  // Test TR content & route
  vfs.setLanguage('tr');
  const trRead = vfs.readFile(`/home/fusuy/sandboxes/${runFileName}`);
  assert.ok(trRead.success, `Failed to read TR VFS file ${runFileName}`);
  assert.ok(trRead.content.includes(`ROTA: /sandboxes/${id}`), `TR ${runFileName} does not contain correct ROTA`);
  assert.ok(trRead.content.includes(`ÇALIŞTIR: Tarayıcıda açmak için "goto /sandboxes/${id}"`), `TR ${runFileName} does not contain correct ÇALIŞTIR instruction`);

  // Verify physical Astro page file exists
  const trPagePath = path.resolve(`src/pages/sandboxes/${id}.astro`);
  const enPagePath = path.resolve(`src/pages/en/sandboxes/${id}.astro`);

  assert.ok(fs.existsSync(trPagePath), `Physical page missing for TR sandbox: ${trPagePath}`);
  assert.ok(fs.existsSync(enPagePath), `Physical page missing for EN sandbox: ${enPagePath}`);
}

console.log(`  ✓ 32/32 Sandboxes properly registered in VFS (TR & EN).`);
console.log(`  ✓ 32/32 TR pages and 32/32 EN pages physically exist and link seamlessly.`);

console.log('\n🎉 [CHALLENGER 2 PASSED]: All KaTeX formulas, EN/TR parity invariants, and VFS terminal routes 100% verified with zero defects!\n');

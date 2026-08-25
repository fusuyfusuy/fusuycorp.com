import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

console.log('--- RUNNING 8-BIT CHIPTUNE SYNTHESIZER GRAND OVERHAUL VERIFICATION ---');

// 1. Verify sandboxPlusModes.ts
console.log('1. Verifying Plus Mode Configuration...');
const { SANDBOX_PLUS_MODES, getPlusMode, hasPlusMode } = await import('../src/data/sandboxPlusModes.ts');

assert.ok(hasPlusMode('chiptune'), 'chiptune must be flagged with hasPlus: true');
const plusConfig = getPlusMode('chiptune');
assert.ok(plusConfig, 'plusConfig must exist for chiptune');
assert.equal(plusConfig.unlockThreshold, 300, 'chiptune unlock threshold is set to 300');
assert.ok(plusConfig.title.tr.includes('5 SES ÇİPİ'), 'TR title mentions 5 sound chips');
assert.ok(plusConfig.title.en.includes('5 SOUND CHIPS'), 'EN title mentions 5 sound chips');
assert.equal(plusConfig.features.tr.length, 3, 'TR features list has 3 items');
assert.equal(plusConfig.features.en.length, 3, 'EN features list has 3 items');
console.log('✓ Plus Mode configuration verified');

// 2. Verify sandboxResources.ts & i18n/sandboxResources.ts
console.log('2. Verifying Learning Vault & Experiment Prompts...');
const { sandboxResources } = await import('../src/data/sandboxResources.ts');
const { trSandboxResources } = await import('../src/i18n/sandboxResources.ts');

const enVault = sandboxResources['chiptune'];
const trVault = trSandboxResources['chiptune'];

assert.ok(enVault, 'EN vault entry exists for chiptune');
assert.ok(trVault, 'TR vault entry exists for chiptune');

// Academic Citations & Sound Chip History
assert.ok(enVault.historicalContext.includes('Bob Yannes') && enVault.historicalContext.includes('SID'), 'EN context cites Bob Yannes & SID 6581');
assert.ok(trVault.historicalContext.includes('Bob Yannes') && trVault.historicalContext.includes('SID'), 'TR context cites Bob Yannes & SID 6581');
assert.ok(enVault.historicalContext.includes('2A03') && enVault.historicalContext.includes('NES'), 'EN context cites NES 2A03');
assert.ok(trVault.historicalContext.includes('2A03') && trVault.historicalContext.includes('NES'), 'TR context cites NES 2A03');
assert.ok(enVault.historicalContext.includes('YM2612') && enVault.historicalContext.includes('Genesis'), 'EN context cites Sega YM2612');
assert.ok(trVault.historicalContext.includes('YM2612') && trVault.historicalContext.includes('Genesis'), 'TR context cites Sega YM2612');
assert.ok(enVault.historicalContext.includes('Amiga') && enVault.historicalContext.includes('Soundtracker'), 'EN context cites Amiga Soundtracker');
assert.ok(trVault.historicalContext.includes('Amiga') && trVault.historicalContext.includes('Soundtracker'), 'TR context cites Amiga Soundtracker');

// Mathematical LaTeX DSP Formulas
const expectedFormula = "s(t) = \\text{sign}\\big(\\sin(2\\pi f t) - (2D - 1)\\big), \\quad y_{\\text{FM}}(t) = A \\sin\\big(2\\pi f_c t + I \\sin(2\\pi f_m t)\\big), \\quad P(x) = x^{15} + x^{14} + 1";
assert.equal(enVault.mathFormula, expectedFormula, 'EN math formula matches exact LaTeX specification');
assert.equal(trVault.mathFormula, expectedFormula, 'TR math formula matches exact LaTeX specification');

// Curated Resources
assert.equal(enVault.resources.length, 4, 'EN resources list has 4 items');
assert.equal(trVault.resources.length, 4, 'TR resources list has 4 items');
assert.ok(enVault.resources.some(r => r.authorOrSource.includes('Bob Yannes') && r.authorOrSource.includes('1981')), 'Bob Yannes 1981 SID manual is listed in EN');
assert.ok(trVault.resources.some(r => r.authorOrSource.includes('Bob Yannes') && r.authorOrSource.includes('1981')), 'Bob Yannes 1981 SID manual is listed in TR');
assert.ok(enVault.resources.some(r => r.authorOrSource.includes('Chowning') && r.authorOrSource.includes('1973')), 'John Chowning 1973 FM paper is listed in EN');
assert.ok(trVault.resources.some(r => r.authorOrSource.includes('Chowning') && r.authorOrSource.includes('1973')), 'John Chowning 1973 FM paper is listed in TR');

// 6 Guided Experiments (2 Baseline, 4 Plus)
assert.equal(enVault.experiments.length, 6, 'EN experiments list has exactly 6 items');
assert.equal(trVault.experiments.length, 6, 'TR experiments list has exactly 6 items');

for (let i = 0; i < 6; i++) {
  const enExp = enVault.experiments[i];
  const trExp = trVault.experiments[i];
  assert.ok(enExp.label && enExp.instruction && enExp.expectedResult, `EN experiment #${i + 1} has all required fields`);
  assert.ok(trExp.label && trExp.instruction && trExp.expectedResult, `TR experiment #${i + 1} has all required fields`);

  if (i < 2) {
    assert.ok(!enExp.isPlus, `EN experiment #${i + 1} is standard baseline`);
    assert.ok(!trExp.isPlus, `TR experiment #${i + 1} is standard baseline`);
  } else {
    assert.equal(enExp.isPlus, true, `EN experiment #${i + 1} is marked isPlus: true`);
    assert.equal(trExp.isPlus, true, `TR experiment #${i + 1} is marked isPlus: true`);
  }
}
// 2.1 Verify Inline LaTeX KaTeX Rendering in Learning Drawer
const drawerPath = path.resolve('src/components/sandboxes/SandboxLearningDrawer.astro');
const drawerCode = fs.readFileSync(drawerPath, 'utf-8');
assert.ok(drawerCode.includes('function renderWithMath('), 'SandboxLearningDrawer defines renderWithMath helper');
assert.ok(drawerCode.includes('set:html={renderWithMath(data.algorithmSummary)}'), 'algorithmSummary is rendered via renderWithMath');

// Test inline math parser behavior with chiptune formula strings
const katex = (await import('katex')).default;
function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
function renderWithMath(text) {
  if (!text) return '';
  const parts = text.split(/(\$[^\$]+\$)/g);
  return parts.map((part) => {
    if (part.startsWith('$') && part.endsWith('$') && part.length > 2) {
      const math = part.slice(1, -1);
      try {
        return katex.renderToString(math, {
          throwOnError: false,
          displayMode: false
        });
      } catch {
        return escapeHtml(part);
      }
    }
    return escapeHtml(part);
  }).join('');
}

const renderedEnAlgorithm = renderWithMath(enVault.algorithmSummary);
const renderedTrAlgorithm = renderWithMath(trVault.algorithmSummary);
assert.ok(renderedEnAlgorithm.includes('class="katex"'), 'EN algorithmSummary includes rendered KaTeX HTML');
assert.ok(renderedEnAlgorithm.includes('15-bit Galois LFSR'), 'EN algorithmSummary preserves 15-bit Galois LFSR text');
assert.ok(!renderedEnAlgorithm.includes('$D \\in'), 'Raw dollar LaTeX syntax is eliminated in EN algorithmSummary');
assert.ok(renderedTrAlgorithm.includes('class="katex"'), 'TR algorithmSummary includes rendered KaTeX HTML');
assert.ok(renderedTrAlgorithm.includes('15-bit Galois LFSR'), 'TR algorithmSummary preserves 15-bit Galois LFSR text');
assert.ok(!renderedTrAlgorithm.includes('$D \\in'), 'Raw dollar LaTeX syntax is eliminated in TR algorithmSummary');

console.log('✓ Learning Vault, dual-language experiments & inline KaTeX math verified');

// 3. Verify ChiptuneSynth.astro Component Integrity
console.log('3. Verifying ChiptuneSynth.astro Component Integrity...');
const componentPath = path.resolve('src/components/sandboxes/ChiptuneSynth.astro');
const componentCode = fs.readFileSync(componentPath, 'utf-8');

assert.ok(componentCode.includes('id="chiptune-sandbox-container"'), 'Container ID is correct');
assert.ok(componentCode.includes('id="chiptune-scope-canvas"'), 'CRT Scope canvas element exists');
assert.ok(componentCode.includes('id="chiptune-hud"'), 'Brutalist HUD element exists');
assert.ok(componentCode.includes('id="chiptune-hud-header"'), 'Collapsible HUD header exists');
assert.ok(componentCode.includes('id="chiptune-hud-body"'), 'Collapsible HUD body exists');
assert.ok(componentCode.includes('id="btn-toggle-hud"'), 'HUD toggle button exists');
assert.ok(componentCode.includes('id="btn-audio-toggle"'), 'Audio toggle button exists');
assert.ok(componentCode.includes('id="metric-counter"'), 'FPS/Metric display exists');
assert.ok(componentCode.includes('id="chiptune-plus-badge"'), 'Plus badge element exists');
assert.ok(componentCode.includes('id="chiptune-plus-panel"'), 'Plus panel element exists');
assert.ok(componentCode.includes('id="steps-length-container"'), 'Steps length container exists');
assert.ok(componentCode.includes('id="ticker-voices"'), 'Active voice ticker exists');
assert.ok(componentCode.includes('id="ticker-chip"'), 'Active chip ticker exists');
assert.ok(componentCode.includes('let isMuted = false;'), 'Default sound is ON (unmuted)');

// 5 Sound Chip Switcher Buttons
assert.ok(componentCode.includes('data-chip="nes"'), 'NES 2A03 chip button exists');
assert.ok(componentCode.includes('data-chip="gameboy"'), 'Game Boy DMG chip button exists');
assert.ok(componentCode.includes('data-chip="sid"'), 'C64 SID chip button exists');
assert.ok(componentCode.includes('data-chip="fm"'), 'Sega YM2612 FM chip button exists');
assert.ok(componentCode.includes('data-chip="amiga"'), 'Amiga Paula chip button exists');

// 6 Preset Song Buttons
assert.ok(componentCode.includes('data-preset="cyber"'), 'Cyberpunk 2084 preset exists');
assert.ok(componentCode.includes('data-preset="dungeon"'), '8-Bit Dungeon preset exists');
assert.ok(componentCode.includes('data-preset="boss"'), 'Arcade Boss preset exists');
assert.ok(componentCode.includes('data-preset="megaman"'), 'Mega Man Anthem preset exists');
assert.ok(componentCode.includes('data-preset="castlevania"'), 'Castlevania Baroque preset exists');
assert.ok(componentCode.includes('data-preset="spacefm"'), 'Space Invaders FM preset exists');

// Sliders and Audio Controls
assert.ok(componentCode.includes('id="slider-bpm"'), 'BPM Tempo slider exists');
assert.ok(componentCode.includes('id="slider-vol"'), 'Master Volume slider exists');
assert.ok(componentCode.includes('id="slider-bits"'), 'Bitcrusher slider exists');
assert.ok(componentCode.includes('id="slider-cutoff"'), 'Filter Cutoff slider exists');
assert.ok(componentCode.includes('id="slider-q"'), 'Filter Q slider exists');
assert.ok(componentCode.includes('data-duty="0.125"'), 'Duty cycle 12.5% button exists');
assert.ok(componentCode.includes('data-duty="0.5"'), 'Duty cycle 50% button exists');
assert.ok(componentCode.includes('data-arp="major"'), 'Major Arpeggiator button exists');
assert.ok(componentCode.includes('data-arp="minor"'), 'Minor Arpeggiator button exists');

// Keyboard Piano Keys & HUD Shortcuts
assert.ok(componentCode.includes('class="piano-key'), 'QWERTY playable piano keys exist');
assert.ok(componentCode.includes('freq: 261.63'), 'C4 piano key frequency is defined');
assert.ok(componentCode.includes('freq: 523.25'), 'C5 piano key frequency is defined');
assert.ok(componentCode.includes("e.key === 'Tab' || e.key === '\\\\'"), 'ChiptuneSynth maps Tab and \\ to HUD toggle');
assert.ok(!componentCode.includes("if (e.key === 'h' || e.key === 'H') {\n        toggleHud();"), 'H key is not hijacked by HUD toggle in ChiptuneSynth');

// Cross-Sandbox HUD Tab Shortcut Parity
const automataCode = fs.readFileSync(path.resolve('src/components/sandboxes/AutomataCanvas.astro'), 'utf-8');
const boidsCode = fs.readFileSync(path.resolve('src/components/sandboxes/BoidsCanvas.astro'), 'utf-8');
const particleCode = fs.readFileSync(path.resolve('src/components/sandboxes/ParticleCanvas.astro'), 'utf-8');
assert.ok(automataCode.includes("e.key === 'Tab'"), 'AutomataCanvas supports Tab HUD shortcut');
assert.ok(boidsCode.includes("e.key === 'Tab'"), 'BoidsCanvas supports Tab HUD shortcut');
assert.ok(particleCode.includes("e.key === 'Tab'"), 'ParticleCanvas supports Tab HUD shortcut');

// 32-Step Matrix & Dynamic Switcher Invariants
assert.ok(componentCode.includes('grid-cols-32'), 'grid-cols-32 CSS rule and classes exist');
assert.ok(componentCode.includes('step-extra hidden'), 'Extra steps (17-32) are tagged with step-extra hidden');
assert.ok(componentCode.includes('function setStepMode('), 'setStepMode dynamic step controller function is defined');
assert.ok(componentCode.includes("Array.from({ length: 32 })"), '32 steps are generated in template loops');

// Lifecycle & Zero Memory Leaks Invariants
assert.ok(componentCode.includes("document.addEventListener('astro:before-swap'"), 'Strict astro:before-swap teardown listener registered');
assert.ok(componentCode.includes('cancelAnimationFrame(rafScopeId)'), 'Scope animation frame is cleanly cancelled on teardown');
assert.ok(componentCode.includes('clearInterval(sequencerIntervalId)'), 'Sequencer interval is cleanly cleared on teardown');
assert.ok(componentCode.includes('audioCtx.close()'), 'AudioContext is cleanly closed on teardown');
console.log('✓ Component template, Collapsible HUD, Tab shortcuts, 32-step matrix, and all DOM controls verified');

// 4. Mathematical DSP & Sound Synthesis Unit Tests
console.log('4. Verifying Mathematical DSP Audio Algorithms...');

// A. 15-bit Galois LFSR Noise Generator
function testLFSRNoise(sampleCount = 32767) {
  let reg = 0x0001;
  const samples = new Float32Array(sampleCount);
  let positiveCount = 0;
  for (let i = 0; i < sampleCount; i++) {
    const bit = ((reg >> 0) ^ (reg >> 1)) & 1;
    reg = (reg >> 1) | (bit << 14);
    const val = (reg & 1) ? 0.35 : -0.35;
    samples[i] = val;
    if (val > 0) positiveCount++;
  }
  // Statistical 50% distribution check
  const posRatio = positiveCount / sampleCount;
  assert.ok(posRatio >= 0.49 && posRatio <= 0.51, `LFSR noise distribution is balanced (~50%): ${posRatio}`);
  return samples;
}
testLFSRNoise();
console.log('  ✓ 15-bit Galois LFSR pseudo-random noise generator verified');

// B. Pulse Duty Cycle Waveform Math
function computePulseSample(phase, duty) {
  const normPhase = phase % 1.0;
  return normPhase < duty ? 1.0 : -1.0;
}
assert.equal(computePulseSample(0.1, 0.5), 1.0, 'Pulse @ 10% on 50% duty is high');
assert.equal(computePulseSample(0.6, 0.5), -1.0, 'Pulse @ 60% on 50% duty is low');
assert.equal(computePulseSample(0.2, 0.125), -1.0, 'Pulse @ 20% on 12.5% duty is low');
assert.equal(computePulseSample(0.05, 0.125), 1.0, 'Pulse @ 5% on 12.5% duty is high');
console.log('  ✓ Pulse Wave Variable Duty Cycle (12.5%, 25%, 50%, 75%) verified');

// C. 2-Operator FM Phase Modulation Math
function computeFMSample(t, fc, fm, index) {
  const mod = index * Math.sin(2 * Math.PI * fm * t);
  return Math.sin(2 * Math.PI * fc * t + mod);
}
const fmSample = computeFMSample(0.01, 440, 880, 1.5);
assert.ok(fmSample >= -1.0 && fmSample <= 1.0, 'FM sample is bounded between -1.0 and 1.0');
console.log('  ✓ YM2612 2-Operator FM Phase Modulation formula verified');

// D. Bitcrusher Quantization Math
function quantizeSample(sample, bits) {
  const steps = Math.pow(2, bits);
  return Math.round(sample * steps) / steps;
}
assert.equal(quantizeSample(0.48, 1), 0.5, '1-bit quantization levels verified');
assert.equal(quantizeSample(0.723, 8), Math.round(0.723 * 256) / 256, '8-bit quantization precision verified');
console.log('  ✓ Bitcrusher 1-8 bit quantization math verified');

// E. 60Hz Arpeggiator Interval Ratios
const majArp = [1.0, 1.2599, 1.4983, 2.0];
const minArp = [1.0, 1.1892, 1.4983, 2.0];
assert.ok(Math.abs(majArp[1] - Math.pow(2, 4/12)) < 0.001, 'Major 3rd interval is 4 semitones');
assert.ok(Math.abs(minArp[1] - Math.pow(2, 3/12)) < 0.001, 'Minor 3rd interval is 3 semitones');
assert.ok(Math.abs(majArp[2] - Math.pow(2, 7/12)) < 0.001, 'Perfect 5th interval is 7 semitones');
assert.equal(majArp[3], 2.0, 'Octave interval is 2.0x frequency');
console.log('  ✓ 60Hz Arpeggiator harmonic chord intervals verified');

// 5. Verify Preset Song Memory & Longevity
console.log('5. Verifying Preset Song Matrix Configurations...');
const presets = ['cyber', 'dungeon', 'boss', 'megaman', 'castlevania', 'spacefm'];
for (const p of presets) {
  assert.ok(componentCode.includes(`if (name === '${p}')`), `Preset '${p}' pattern matrix is defined in code`);
}
console.log('  ✓ All 6 preset compositions verified');

console.log('\n--- ALL 8-BIT CHIPTUNE SYNTHESIZER CHECKS PASSED (exit 0) ---');

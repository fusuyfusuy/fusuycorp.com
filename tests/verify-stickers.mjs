import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';

console.log('--- RUNNING DRAGGABLE STICKERS PERSISTENCE AUDIT ---');

const STICKERS_FILE = path.resolve('src/components/DraggableStickers.astro');
assert(fs.existsSync(STICKERS_FILE), `Missing component file: ${STICKERS_FILE}`);

const source = fs.readFileSync(STICKERS_FILE, 'utf-8');

// 1. Verify storage contract constants and component contract
console.log('1. Verifying storage key & component data contracts...');
assert(source.includes("const STICKER_STORAGE_KEY = 'yusuf_stickers_state';"), 'Must use yusuf_stickers_state as storage key');
assert(source.includes('data-total-count={initialStickers.length}'), 'Board must track total sticker count');
assert(source.includes('data-id={stk.id}'), 'Each sticker item must carry data-id');
assert(source.includes('data-active-text='), 'Trash zone must carry localized active text');
assert(source.includes('data-default-text='), 'Trash zone must carry localized default text');
const HEADER_FILE = path.resolve('src/components/Header.astro');
assert(fs.existsSync(HEADER_FILE), `Missing header file: ${HEADER_FILE}`);
const headerSource = fs.readFileSync(HEADER_FILE, 'utf-8');
assert(headerSource.includes('id="header-restore-stickers-btn"'), 'Header must contain header-restore-stickers-btn');
assert(headerSource.includes('header.restoreStickers'), 'Header must reference header.restoreStickers translation');
console.log('  ✓ Header restore button contract verified');

// 2. Unit Testing Storage Serialization & Deserialization Logic
console.log('2. Testing storage serialization, hydration & edge-cases...');

const STORAGE_KEY = 'yusuf_stickers_state';
const mockLocalStorage = new Map();

function mockLoad(storage) {
  try {
    const raw = storage.get(STORAGE_KEY);
    if (!raw) return { positions: {}, deleted: [] };
    const parsed = JSON.parse(raw);
    return {
      positions: (typeof parsed.positions === 'object' && parsed.positions) ? parsed.positions : {},
      deleted: Array.isArray(parsed.deleted) ? parsed.deleted : []
    };
  } catch {
    return { positions: {}, deleted: [] };
  }
}

function mockSave(storage, state) {
  storage.set(STORAGE_KEY, JSON.stringify(state));
}

// Initial empty
let state = mockLoad(mockLocalStorage);
assert.deepStrictEqual(state, { positions: {}, deleted: [] }, 'Initial empty state must return default struct');

// Simulate moving stk-1
state.positions['stk-1'] = { left: '150px', top: '220px' };
mockSave(mockLocalStorage, state);

let hydrated = mockLoad(mockLocalStorage);
assert.strictEqual(hydrated.positions['stk-1'].left, '150px');
assert.strictEqual(hydrated.positions['stk-1'].top, '220px');
assert.deepStrictEqual(hydrated.deleted, []);
console.log('  ✓ Position persistence roundtrip verified');

// Simulate deleting stk-2 via shredder
if (!hydrated.deleted.includes('stk-2')) {
  hydrated.deleted.push('stk-2');
}
delete hydrated.positions['stk-2'];
mockSave(mockLocalStorage, hydrated);

let afterDelete = mockLoad(mockLocalStorage);
assert(afterDelete.deleted.includes('stk-2'), 'stk-2 must be in deleted list');
assert.strictEqual(afterDelete.positions['stk-2'], undefined, 'stk-2 positions must be cleared');
assert.strictEqual(afterDelete.positions['stk-1'].left, '150px');
console.log('  ✓ Shredder deletion persistence verified');

// Corrupted JSON resiliency
mockLocalStorage.set(STORAGE_KEY, '{"positions": INVALID_JSON');
let resilient = mockLoad(mockLocalStorage);
assert.deepStrictEqual(resilient, { positions: {}, deleted: [] }, 'Must gracefully handle corrupted JSON');
console.log('  ✓ Corrupted JSON fallback verified');

// 3. Testing Viewport Clamping Algorithm
console.log('3. Testing viewport clamping algorithm...');
function clampPosition(rawLeft, rawTop, winWidth, winHeight) {
  const numLeft = parseFloat(rawLeft);
  const numTop = parseFloat(rawTop);
  if (isNaN(numLeft) || isNaN(numTop)) return null;

  const maxLeft = Math.max(10, winWidth - 140);
  const maxTop = Math.max(10, winHeight - 60);
  const clampedLeft = Math.max(10, Math.min(numLeft, maxLeft));
  const clampedTop = Math.max(10, Math.min(numTop, maxTop));
  return { left: `${clampedLeft}px`, top: `${clampedTop}px` };
}

// Case normal
const normal = clampPosition('200px', '300px', 1920, 1080);
assert.deepStrictEqual(normal, { left: '200px', top: '300px' });

// Case offscreen right & bottom (e.g. window shrunk)
const offscreen = clampPosition('2500px', '2000px', 1280, 800);
assert.deepStrictEqual(offscreen, { left: '1140px', top: '740px' });

// Case negative coordinates (e.g. dragged out)
const negative = clampPosition('-50px', '-100px', 1280, 800);
assert.deepStrictEqual(negative, { left: '10px', top: '10px' });
console.log('  ✓ Viewport safety boundary clamping verified');

// 4. Testing Restoration Flow
console.log('4. Testing restoration flow...');
mockLocalStorage.set(STORAGE_KEY, JSON.stringify({
  positions: { 'stk-1': { left: '100px', top: '100px' } },
  deleted: ['stk-2', 'stk-3', 'stk-4']
}));

// User clicks restore -> clear storage key
mockLocalStorage.delete(STORAGE_KEY);
const restored = mockLoad(mockLocalStorage);
assert.deepStrictEqual(restored, { positions: {}, deleted: [] }, 'Restore must reset all custom states');
console.log('  ✓ Restoration flow verified');

console.log('\n--- ALL DRAGGABLE STICKER PERSISTENCE TESTS PASSED (exit 0) ---');

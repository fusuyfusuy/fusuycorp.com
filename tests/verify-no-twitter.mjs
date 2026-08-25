import assert from 'node:assert/strict';
import { profile } from '../src/data/profile.ts';
import { profiles } from '../src/i18n/profile.ts';
import { VFS_LOCALIZED_CONTENT } from '../src/utils/terminal/vfs.ts';

console.log('Testing Twitter / X Removal Across Datasets & VFS...');

// 1. Check data/profile.ts
assert.ok(
  !profile.socials.some(s => s.label.toLowerCase().includes('twitter') || s.url.includes('x.com')),
  'data/profile.ts must not contain Twitter / X in socials'
);

// 2. Check i18n/profile.ts TR & EN
assert.ok(
  !profiles.tr.socials.some(s => s.label.toLowerCase().includes('twitter') || s.url.includes('x.com')),
  'i18n/profile.ts (TR) must not contain Twitter / X in socials'
);
assert.ok(
  !profiles.en.socials.some(s => s.label.toLowerCase().includes('twitter') || s.url.includes('x.com')),
  'i18n/profile.ts (EN) must not contain Twitter / X in socials'
);

// 3. Check VFS whoami
assert.ok(
  !VFS_LOCALIZED_CONTENT.tr.whoami.includes('TWITTER') && !VFS_LOCALIZED_CONTENT.tr.whoami.includes('x.com'),
  'VFS TR whoami.txt must not contain TWITTER'
);
assert.ok(
  !VFS_LOCALIZED_CONTENT.en.whoami.includes('TWITTER') && !VFS_LOCALIZED_CONTENT.en.whoami.includes('x.com'),
  'VFS EN whoami.txt must not contain TWITTER'
);

console.log('✅ All Twitter / X Removal Invariants Verified!');

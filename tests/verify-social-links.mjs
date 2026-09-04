import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

console.log('--- VERIFYING TWITTER / X SOCIAL LINKS INTEGRITY ---');

// 1. Check src/data/profile.ts
const dataProfileContent = fs.readFileSync(path.resolve('src/data/profile.ts'), 'utf-8');
assert.ok(
  dataProfileContent.includes('https://x.com/fusuyfusuy'),
  'src/data/profile.ts must contain https://x.com/fusuyfusuy'
);
assert.ok(
  dataProfileContent.includes('"X (Twitter)"') || dataProfileContent.includes("'X (Twitter)'"),
  'src/data/profile.ts must label X (Twitter)'
);
console.log('✓ Verified src/data/profile.ts contains X (Twitter)');

// 2. Check src/i18n/profile.ts (TR and EN)
const i18nProfileContent = fs.readFileSync(path.resolve('src/i18n/profile.ts'), 'utf-8');
const xMatches = [...i18nProfileContent.matchAll(/https:\/\/x\.com\/fusuyfusuy/g)];
assert.ok(
  xMatches.length >= 2,
  `src/i18n/profile.ts must contain at least 2 instances of https://x.com/fusuyfusuy (TR & EN), found ${xMatches.length}`
);
console.log(`✓ Verified src/i18n/profile.ts contains ${xMatches.length} X (Twitter) instances across TR and EN`);

// 3. Check src/utils/schema.ts
const schemaContent = fs.readFileSync(path.resolve('src/utils/schema.ts'), 'utf-8');
assert.ok(
  !schemaContent.includes("!s.url.includes('twitter.com')") && !schemaContent.includes("!s.url.includes('x.com')"),
  'src/utils/schema.ts must not exclude twitter/x from sameAs'
);
console.log('✓ Verified src/utils/schema.ts permits Twitter / X in Schema.org sameAs');

// 4. Check terminal VFS whoami definitions
const vfsContent = fs.readFileSync(path.resolve('src/utils/terminal/vfs.ts'), 'utf-8');
const vfsMatches = [...vfsContent.matchAll(/https:\/\/x\.com\/fusuyfusuy/g)];
assert.ok(
  vfsMatches.length >= 2,
  `src/utils/terminal/vfs.ts must contain at least 2 instances of https://x.com/fusuyfusuy (TR & EN whoami), found ${vfsMatches.length}`
);
console.log('✓ Verified Terminal VFS (TR & EN whoami) contains X (Twitter)');

// 5. Check Whoami Astro files
const trWhoami = fs.readFileSync(path.resolve('src/pages/whoami.astro'), 'utf-8');
assert.ok(trWhoami.includes('profile.socials.map'), 'src/pages/whoami.astro must map over profile.socials');
const enWhoami = fs.readFileSync(path.resolve('src/pages/en/whoami.astro'), 'utf-8');
assert.ok(enWhoami.includes('profile.socials.map'), 'src/pages/en/whoami.astro must map over profile.socials');
console.log('✓ Verified Whoami pages (TR & EN) render interactive social channels');

// 6. If dist/ exists, check compiled HTML pages
const distDir = path.resolve('dist');
if (fs.existsSync(distDir)) {
  const checkPages = [
    'index.html',
    'en/index.html',
    'whoami/index.html',
    'en/whoami/index.html'
  ];
  for (const page of checkPages) {
    const filePath = path.join(distDir, page);
    if (fs.existsSync(filePath)) {
      const html = fs.readFileSync(filePath, 'utf-8');
      assert.ok(
        html.includes('https://x.com/fusuyfusuy'),
        `Page ${page} in dist/ must contain https://x.com/fusuyfusuy`
      );
    }
  }
  console.log('✓ Verified compiled HTML dist pages include https://x.com/fusuyfusuy');
}

console.log('🏆 ALL TWITTER / X SOCIAL LINK CHECKS PASSED (EXIT 0)');

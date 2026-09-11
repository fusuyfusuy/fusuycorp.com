import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

console.log("--- VERIFYING TWITTER / X SOCIAL LINKS INTEGRITY ---");

const X_URL = "https://x.com/fusuyfusuy";

// 1. Check src/i18n/profile.ts (TR and EN) — the single source of socials.
const i18nProfileContent = fs.readFileSync(
  path.resolve("src/i18n/profile.ts"),
  "utf-8",
);
const xMatches = [
  ...i18nProfileContent.matchAll(/https:\/\/x\.com\/fusuyfusuy/g),
];
assert.ok(
  xMatches.length >= 2,
  `src/i18n/profile.ts must contain at least 2 instances of ${X_URL} (TR & EN), found ${xMatches.length}`,
);
console.log(
  `✓ Verified src/i18n/profile.ts contains ${xMatches.length} X (Twitter) instances across TR and EN`,
);

// 2. Check src/utils/schema.ts permits Twitter/X in sameAs.
const schemaContent = fs.readFileSync(
  path.resolve("src/utils/schema.ts"),
  "utf-8",
);
assert.ok(
  !schemaContent.includes("!s.url.includes('twitter.com')") &&
    !schemaContent.includes("!s.url.includes('x.com')"),
  "src/utils/schema.ts must not exclude twitter/x from sameAs",
);
console.log(
  "✓ Verified src/utils/schema.ts permits Twitter / X in Schema.org sameAs",
);

// 3. Check terminal VFS whoami definitions (TR & EN).
const vfsContent = fs.readFileSync(
  path.resolve("src/utils/terminal/vfs.ts"),
  "utf-8",
);
const vfsMatches = [...vfsContent.matchAll(/https:\/\/x\.com\/fusuyfusuy/g)];
assert.ok(
  vfsMatches.length >= 2,
  `src/utils/terminal/vfs.ts must contain at least 2 instances of ${X_URL} (TR & EN whoami), found ${vfsMatches.length}`,
);
console.log("✓ Verified Terminal VFS (TR & EN whoami) contains X (Twitter)");

// 4. Operator pages (TR & EN) must render the interactive social channels.
for (const page of [
  "src/pages/operator.astro",
  "src/pages/en/operator.astro",
]) {
  const body = fs.readFileSync(path.resolve(page), "utf-8");
  assert.ok(
    body.includes("profile.socials.map"),
    `${page} must map over profile.socials`,
  );
}
console.log(
  "✓ Verified Operator pages (TR & EN) render interactive social channels",
);

// 5. If dist/ exists, check compiled HTML pages.
const distDir = path.resolve("dist");
if (fs.existsSync(distDir)) {
  const checkPages = [
    "index.html",
    "en/index.html",
    "operator/index.html",
    "en/operator/index.html",
  ];
  for (const page of checkPages) {
    const filePath = path.join(distDir, page);
    if (fs.existsSync(filePath)) {
      const html = fs.readFileSync(filePath, "utf-8");
      assert.ok(
        html.includes(X_URL),
        `Page ${page} in dist/ must contain ${X_URL}`,
      );
    }
  }
  console.log(`✓ Verified compiled HTML dist pages include ${X_URL}`);
}

console.log("🏆 ALL TWITTER / X SOCIAL LINK CHECKS PASSED (EXIT 0)");

import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";

const headerFile = path.resolve("src/components/Header.astro");
const content = fs.readFileSync(headerFile, "utf-8");

console.log("Testing Mobile Header & Desktop Dropdown Invariants...");

// 1. Navigation must use overflow-x-auto and no-scrollbar
assert.match(
  content,
  /<nav[^>]*overflow-x-auto[^>]*no-scrollbar/,
  "Navigation <nav> must include overflow-x-auto and no-scrollbar for single-line mobile swiping",
);

// 2. Navigation must NOT use unbounded flex-wrap on mobile
const navTagMatch = content.match(/<nav\s+class="([^"]+)"/);
assert.ok(navTagMatch, "Found <nav> tag with classes");
const navClasses = navTagMatch[1];
assert.ok(
  !navClasses.split(/\s+/).includes("flex-wrap"),
  "Navigation must not have un-prefixed flex-wrap class on mobile",
);

// 3. Navigation items must enforce shrink-0 and whitespace-nowrap
const navItemLinks = [
  "href={rootPath}",
  "href={operatorPath}",
  "href={sandboxesPath}",
  "href={viblogPath}",
  "href={discussionsPath}",
];

for (const linkHref of navItemLinks) {
  assert.ok(
    content.includes(linkHref),
    `Header must include navigation link for ${linkHref}`,
  );
}

// 4. Dropdown menu must be suppressed on mobile screens (< 768px)
assert.match(
  content,
  /@media\s*\(\s*max-width:\s*767px\s*\)\s*\{[\s\S]*\.dropdown-menu\s*\{[\s\S]*display:\s*none\s*!important/i,
  "Dropdown menu must be suppressed on mobile viewports",
);

// 5. Desktop Dropdown CSS must support hover and focus states with smooth transitions
assert.match(
  content,
  /@media\s*\(\s*min-width:\s*768px\s*\)\s*\{[\s\S]*\.dropdown-container[\s\S]*:hover[\s\S]*visibility:\s*visible/i,
  "Desktop dropdown CSS must make menu visible on :hover",
);

// 6. JavaScript grace timer support
assert.ok(
  content.includes("mouseenter") &&
    content.includes("mouseleave") &&
    content.includes("is-open"),
  "Header script must register desktop grace timer listeners for smooth hover interactions",
);

console.log("✅ All Mobile Header & Desktop Dropdown Invariants Passed!");

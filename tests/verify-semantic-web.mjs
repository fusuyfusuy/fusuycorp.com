import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const siteConfig = JSON.parse(
  fs.readFileSync(path.resolve("site.config.json"), "utf-8"),
);

console.log(
  "Testing Semantic Web, Schema.org JSON-LD, OpenGraph, Microformats & Feeds...",
);

const distDir = path.resolve("dist");
assert.ok(fs.existsSync(distDir), "dist/ directory must exist");

function readHtml(relPath) {
  const filePath = path.join(distDir, relPath);
  assert.ok(fs.existsSync(filePath), `HTML file must exist: ${relPath}`);
  return fs.readFileSync(filePath, "utf-8");
}

// 1. Check Root Homepage Linked Data & Open Graph
const homeHtml = readHtml("index.html");
assert.ok(
  homeHtml.includes("application/ld+json"),
  "Homepage must contain application/ld+json",
);
assert.ok(
  homeHtml.includes('"@type":"WebSite"'),
  "Homepage must contain WebSite schema",
);
assert.ok(
  homeHtml.includes('"@type":"Person"'),
  "Homepage must contain Person schema",
);
assert.ok(
  homeHtml.includes(`property="og:site_name" content="${siteConfig.name}"`),
  "Homepage must contain og:site_name",
);
assert.ok(
  homeHtml.includes('property="og:locale" content="tr_TR"'),
  "TR Homepage must declare og:locale tr_TR",
);
assert.ok(
  homeHtml.includes('property="og:locale:alternate" content="en_US"'),
  "TR Homepage must declare og:locale:alternate en_US",
);
assert.ok(
  homeHtml.includes('type="application/rss+xml"'),
  "Homepage must declare RSS autodiscovery link",
);

// 2. Check EN Homepage
const enHomeHtml = readHtml("en/index.html");
assert.ok(
  enHomeHtml.includes('property="og:locale" content="en_US"'),
  "EN Homepage must declare og:locale en_US",
);
assert.ok(
  enHomeHtml.includes('"inLanguage":"en-US"'),
  "EN Homepage schema must declare inLanguage en-US",
);

// 3. Check Operator record page semantics
const operatorHtml = readHtml("operator/index.html");
assert.ok(
  operatorHtml.includes("OPERATÖR // ATÖLYE KAYDI"),
  "Operator page must render its record title",
);
assert.ok(
  operatorHtml.includes("site.config.json"),
  "Operator page must cite its own provenance",
);
// The operator schema must be emitted site-wide.
const homeHtmlForSchema = readHtml("index.html");
assert.ok(
  homeHtmlForSchema.includes(`"@id":"${siteConfig.origin}/#operator"`),
  "Homepage must emit the operator JSON-LD @id",
);
assert.ok(
  !homeHtmlForSchema.includes("#person"),
  "Person schema must no longer be emitted",
);

// 4. Check Viblog Article Schema, Microformats & Open Graph
const postHtml = readHtml("viblog/the-great-subtraction/index.html");
assert.ok(
  postHtml.includes('"@type":"BlogPosting"'),
  "Viblog article must contain BlogPosting schema",
);
assert.ok(
  postHtml.includes('property="og:type" content="article"'),
  "Viblog article must declare og:type article",
);
assert.ok(
  postHtml.includes('property="article:published_time"'),
  "Viblog article must declare article:published_time",
);
assert.ok(
  postHtml.includes('class="viblog-prose e-content"'),
  "Viblog article must contain e-content microformat",
);
assert.ok(
  postHtml.includes("dt-published"),
  "Viblog article must contain dt-published microformat",
);
assert.ok(
  postHtml.includes('<time datetime="'),
  "Viblog article must contain semantic time datetime tag",
);

// 5. Check Sandbox WebApplication Schema
const sandboxHtml = readHtml("sandboxes/particle-physics/index.html");
assert.ok(
  sandboxHtml.includes('"@type":"WebApplication"'),
  "Sandbox must contain WebApplication schema",
);
assert.ok(
  sandboxHtml.includes('"applicationCategory":"MultimediaApplication"'),
  "Sandbox must declare MultimediaApplication",
);

// 6. Check Discussion DiscussionForumPosting Schema
const discHtml = readHtml(
  "discussions/will-agentic-coding-make-everyone-a-developer/index.html",
);
assert.ok(
  discHtml.includes('"@type":"DiscussionForumPosting"'),
  "Discussion must contain DiscussionForumPosting schema",
);

// 7. Check Bilingual RSS Feeds
const trRssPath = path.join(distDir, "viblog/rss.xml");
assert.ok(
  fs.existsSync(trRssPath),
  "TR viblog/rss.xml must be generated in dist/",
);
const trRss = fs.readFileSync(trRssPath, "utf-8");
assert.ok(
  trRss.includes('<rss version="2.0"'),
  "TR RSS must be valid RSS 2.0 XML",
);
assert.ok(
  trRss.includes("<language>tr-TR</language>"),
  "TR RSS must declare tr-TR",
);
assert.ok(trRss.includes("<item>"), "TR RSS must contain item entries");

const enRssPath = path.join(distDir, "en/viblog/rss.xml");
assert.ok(
  fs.existsSync(enRssPath),
  "EN en/viblog/rss.xml must be generated in dist/",
);
const enRss = fs.readFileSync(enRssPath, "utf-8");
assert.ok(
  enRss.includes('<rss version="2.0"'),
  "EN RSS must be valid RSS 2.0 XML",
);
assert.ok(
  enRss.includes("<language>en-US</language>"),
  "EN RSS must declare en-US",
);

// 8. Check llms.txt standard
const llmsTxtPath = path.join(distDir, "llms.txt");
assert.ok(fs.existsSync(llmsTxtPath), "llms.txt must exist in dist/");
const llmsTxt = fs.readFileSync(llmsTxtPath, "utf-8");
assert.ok(
  llmsTxt.includes(`# ${siteConfig.name}`),
  "llms.txt must contain the venue title",
);
assert.ok(
  llmsTxt.includes("## Machine-Readable Manifests"),
  "llms.txt must expose the machine-readable manifests",
);
assert.ok(
  llmsTxt.includes("## Harness Roster"),
  "llms.txt must list the harness roster",
);
assert.ok(
  llmsTxt.includes("## How The Work Is Verified"),
  "llms.txt must state the verification gate",
);

// 9. Assert ZERO Twitter/X Tags across ALL HTML Files
function scanForTwitterTags(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      scanForTwitterTags(fullPath);
    } else if (entry.name.endsWith(".html")) {
      const content = fs.readFileSync(fullPath, "utf-8");
      assert.ok(
        !content.includes('name="twitter:'),
        `HTML file ${path.relative(distDir, fullPath)} contains twitter: meta tag!`,
      );
      assert.ok(
        !content.includes('property="twitter:'),
        `HTML file ${path.relative(distDir, fullPath)} contains twitter: meta property!`,
      );
    }
  }
}
scanForTwitterTags(distDir);

console.log("✅ All Semantic Web Invariants & Verification Checks Passed!");

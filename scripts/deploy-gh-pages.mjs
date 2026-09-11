#!/usr/bin/env node
import { execSync } from "child_process";
import fs from "fs";
import path from "path";

function readSiteConfig() {
  const configPath = path.join(process.cwd(), "site.config.json");
  try {
    return JSON.parse(fs.readFileSync(configPath, "utf-8"));
  } catch (err) {
    // Boundary guard: fail loudly with the path, never deploy under a guessed host.
    console.error(
      `❌ Cannot read site.config.json at ${configPath}: ${err.message}`,
    );
    process.exit(1);
  }
}

const siteConfig = readSiteConfig();

const rootDir = process.cwd();
const distDir = path.join(rootDir, "dist");

/**
 * Run a command, failing loudly with the command string on non-zero exit.
 * Deliberately NOT swallowing errors: a silent deploy failure is worse than a crash.
 */
function run(cmd, opts) {
  try {
    return execSync(cmd, opts);
  } catch (err) {
    console.error(`❌ Command failed: ${cmd}\n${err.message}`);
    process.exit(1);
  }
}

console.log("🚀 Starting local build & deploy to gh-pages...\n");

// 1. Run local verification & build
console.log("1. Running verification test suite & tests...");
run("node tests/verify-build.mjs", { stdio: "inherit", cwd: rootDir });

// 2. Ensure dist exists and has CNAME & .nojekyll
console.log("\n2. Ensuring CNAME and .nojekyll in dist...");
if (!fs.existsSync(distDir)) {
  fs.mkdirSync(distDir, { recursive: true });
}

fs.writeFileSync(
  path.join(distDir, "CNAME"),
  `${siteConfig.domain}\n`,
  "utf-8",
);
fs.writeFileSync(path.join(distDir, ".nojekyll"), "", "utf-8");

// 3. Get remote URL from git
const originUrl = run("git config --get remote.origin.url", {
  encoding: "utf-8",
}).trim();
if (!originUrl) {
  console.error("❌ Could not determine git remote origin URL.");
  process.exit(1);
}

// 4. Initialize temporary git repo inside dist and push to gh-pages
console.log("\n3. Pushing pre-built static artifact to gh-pages branch...");
try {
  // Clean any existing git folder inside dist
  const distGit = path.join(distDir, ".git");
  if (fs.existsSync(distGit)) {
    fs.rmSync(distGit, { recursive: true, force: true });
  }

  run("git init", { cwd: distDir, stdio: "pipe" });
  run("git add -A", { cwd: distDir, stdio: "pipe" });
  run('git commit -m "deploy: update gh-pages static release [skip ci]"', {
    cwd: distDir,
    stdio: "pipe",
  });
  run(`git push -f ${originUrl} HEAD:gh-pages`, {
    cwd: distDir,
    stdio: "inherit",
  });

  // Clean up
  fs.rmSync(distGit, { recursive: true, force: true });
  console.log(
    "\n✨ SUCCESS! Local build pushed to gh-pages branch in seconds.",
  );
  console.log(`🔗 GitHub Pages URL: ${siteConfig.origin}`);
} catch (err) {
  console.error("\n❌ Failed to push to gh-pages:", err.message);
  process.exit(1);
}

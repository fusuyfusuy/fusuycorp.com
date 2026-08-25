#!/usr/bin/env node
import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';

const rootDir = process.cwd();
const distDir = path.join(rootDir, 'dist');

console.log('🚀 Starting local build & deploy to gh-pages...\n');

// 1. Run local verification & build
console.log('1. Running verification test suite & tests...');
execSync('node tests/verify-build.mjs', { stdio: 'inherit', cwd: rootDir });

// 2. Ensure dist exists and has CNAME & .nojekyll
console.log('\n2. Ensuring CNAME and .nojekyll in dist...');
if (!fs.existsSync(distDir)) {
  fs.mkdirSync(distDir, { recursive: true });
}

fs.writeFileSync(path.join(distDir, 'CNAME'), 'yusufakcakaya.com\n', 'utf-8');
fs.writeFileSync(path.join(distDir, '.nojekyll'), '', 'utf-8');

// 3. Get remote URL from git
const originUrl = execSync('git config --get remote.origin.url', { encoding: 'utf-8' }).trim();
if (!originUrl) {
  console.error('❌ Could not determine git remote origin URL.');
  process.exit(1);
}

// 4. Initialize temporary git repo inside dist and push to gh-pages
console.log('\n3. Pushing pre-built static artifact to gh-pages branch...');
try {
  // Clean any existing git folder inside dist
  const distGit = path.join(distDir, '.git');
  if (fs.existsSync(distGit)) {
    fs.rmSync(distGit, { recursive: true, force: true });
  }

  execSync('git init', { cwd: distDir, stdio: 'pipe' });
  execSync('git add -A', { cwd: distDir, stdio: 'pipe' });
  execSync('git commit -m "deploy: update gh-pages static release [skip ci]"', { cwd: distDir, stdio: 'pipe' });
  execSync(`git push -f ${originUrl} HEAD:gh-pages`, { cwd: distDir, stdio: 'inherit' });

  // Clean up
  fs.rmSync(distGit, { recursive: true, force: true });
  console.log('\n✨ SUCCESS! Local build pushed to gh-pages branch in seconds.');
  console.log('🔗 GitHub Pages URL: https://yusufakcakaya.com');
} catch (err) {
  console.error('\n❌ Failed to push to gh-pages:', err.message);
  process.exit(1);
}

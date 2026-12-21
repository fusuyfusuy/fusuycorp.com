#!/usr/bin/env node
// Build gate: run after `astro build`. Exits non-zero on the first failed section.
// `--final` additionally requires every baseline route (rewrite/routes.txt) to exist.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { THEME_IDS, DEFAULT_THEME } from '../src/themes/registry.ts';
import { AGENT_MASCOTS } from '../src/data/agentMascots.ts';
import { SANDBOX_COUNT } from '../src/sandboxes/constants.ts';

const ROOT = new URL('..', import.meta.url).pathname;
const DIST = join(ROOT, 'dist');
const FINAL = process.argv.includes('--final');
const site = JSON.parse(readFileSync(join(ROOT, 'site.config.json'), 'utf8'));
const failures = [];
const check = (name, problems) => {
  console.log(`${problems.length ? 'FAIL' : 'ok  '} ${name}`);
  for (const p of problems.slice(0, 20)) console.log(`       ${p}`);
  if (problems.length) failures.push(name);
};
const walk = (dir) =>
  readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? walk(join(dir, f)) : [join(dir, f)]));

if (!existsSync(DIST)) throw new Error('dist/ missing: run `astro build` first');
const pages = walk(DIST).filter((f) => f.endsWith('.html'));
const route = (f) => '/' + relative(DIST, f).replace(/index\.html$/, '').replace(/\.html$/, '');
const routes = new Set(pages.map(route));

// 1. Domain single-source: the host appears only in site.config.json (content is a frozen archive).
check(
  'domain single-source',
  walk(join(ROOT, 'src'))
    .filter((f) => !f.includes('/src/content/'))
    .filter((f) => readFileSync(f, 'utf8').includes(site.domain))
    .map((f) => relative(ROOT, f)),
);

// 2. Theme registry <-> public/themes, scoping, no remote loads.
const themeDir = join(ROOT, 'public/themes');
const onDisk = readdirSync(themeDir);
const themeProblems = [
  ...THEME_IDS.filter((id) => !existsSync(join(themeDir, id, 'theme.css'))).map((id) => `${id}: registered, no theme.css`),
  ...onDisk.filter((id) => !THEME_IDS.includes(id)).map((id) => `${id}: theme dir not registered`),
];
for (const id of THEME_IDS.filter((i) => existsSync(join(themeDir, i, 'theme.css')))) {
  const css = readFileSync(join(themeDir, id, 'theme.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  let depth = 0;
  for (const m of css.matchAll(/([^{};]*)([{};])/g)) {
    const sel = m[1].trim();
    if (m[2] === '{') {
      if (depth === 0 && !/^@(font-face|media|supports|keyframes|layer|property)\b/.test(sel) && !sel.split(',').every((s) => s.trim().startsWith(`[data-theme="${id}"]`)))
        themeProblems.push(`${id}: unscoped top-level selector "${sel.slice(0, 60)}"`);
      depth++;
    } else if (m[2] === '}') depth--;
  }
  for (const u of css.matchAll(/url\(\s*["']?(https?:)?\/\//g)) themeProblems.push(`${id}: remote url() ${u[0]}`);
  for (const f of css.matchAll(/url\(\s*["']?((?:\.\.\/[^/"']+\/)?fonts\/[^"')]+)/g))
    if (!existsSync(join(themeDir, id, f[1]))) themeProblems.push(`${id}: missing ${f[1]}`);
}
check('themes registered, scoped, local', themeProblems);

// 3. Every page carries the pre-paint picker, a page hook and a lang.
check(
  'page shell',
  pages.flatMap((f) => {
    const h = readFileSync(f, 'utf8');
    const p = [];
    if (!h.includes('function resolveTheme(')) p.push(`${route(f)}: no inline theme picker`);
    if (!/<html lang="(tr|en)"[^>]* data-page="[a-z-]+"/.test(h)) p.push(`${route(f)}: missing lang/data-page`);
    return p;
  }),
);

// 4. Inline picker behaviour, exercised on the built script (incl. hostile inputs).
{
  const html = readFileSync(join(DIST, 'index.html'), 'utf8');
  const src = html.match(/<script>(\(function\(\)\{var s=null;[\s\S]*?)<\/script>/)?.[1];
  const run = (search, getItem) => {
    const out = { theme: null, link: '' };
    const doc = { documentElement: { dataset: {} }, write: (x) => (out.link = x) };
    new Function('document', 'localStorage', 'location', 'URLSearchParams', src)(doc, { getItem }, { search }, URLSearchParams);
    out.theme = doc.documentElement.dataset.theme;
    return out;
  };
  const other = THEME_IDS.find((i) => i !== DEFAULT_THEME) ?? DEFAULT_THEME;
  const cases = [
    ['', () => null, DEFAULT_THEME],
    ['?theme=%3Cscript%3E', () => null, DEFAULT_THEME],
    ['?theme=', () => 'not-a-theme', DEFAULT_THEME],
    ['', () => { throw new Error('storage denied'); }, DEFAULT_THEME],
    [`?theme=${other}`, () => DEFAULT_THEME, other],
    ['', () => other, other],
  ];
  check(
    'inline theme picker',
    !src
      ? ['picker script not found in dist/index.html']
      : cases.flatMap(([q, g, want]) => {
          const r = run(q, g);
          return r.theme === want && r.link.includes(`/themes/${want}/theme.css`) ? [] : [`search=${q} -> ${r.theme} (want ${want})`];
        }),
  );
}

// 5. TR/EN parity: every page exists in both locales.
const strip = (r) => (r === '/en/' ? '/' : r.replace(/^\/en\//, '/'));
const tr = [...routes].filter((r) => !r.startsWith('/en/')).map((r) => (r === '/404' ? '/404/' : r));
const en = [...routes].filter((r) => r.startsWith('/en/')).map(strip);
check('TR/EN parity', [
  ...tr.filter((r) => !en.includes(r)).map((r) => `${r}: no EN twin`),
  ...en.filter((r) => !tr.includes(r)).map((r) => `${r}: no TR twin`),
]);

// 6. Published counts match their sources.
{
  const home = readFileSync(join(DIST, 'en/index.html'), 'utf8');
  const stat = (label) => home.match(new RegExp(`c-stats__label">${label}</dt>\\s*<dd class="c-stats__value">(\\d+)`))?.[1];
  const agents = Object.values(AGENT_MASCOTS);
  const expected = {
    pairings: agents.length,
    harnesses: new Set(agents.map((a) => a.harness)).size,
    essays: readdirSync(join(ROOT, 'src/content/viblog/en')).length,
    debates: readdirSync(join(ROOT, 'src/content/discussions/en')).length,
    sandboxes: SANDBOX_COUNT,
  };
  check(
    'published counts',
    Object.entries(expected).flatMap(([k, v]) => (String(v) === stat(k) ? [] : [`${k}: page says ${stat(k)}, source says ${v}`])),
  );
}

// 7. Baseline routes: reported while porting, enforced with --final.
{
  const baseline = readFileSync(join(ROOT, 'rewrite/routes.txt'), 'utf8').split('\n').filter((r) => r && !/\.(xml|json|txt)$/.test(r));
  const missing = baseline.filter((r) => !routes.has(r));
  if (FINAL) check('baseline routes', missing.map((r) => `${r}: missing`));
  else console.log(`info baseline routes: ${baseline.length - missing.length}/${baseline.length} ported`);
}

if (failures.length) {
  console.error(`\n${failures.length} section(s) failed`);
  process.exit(1);
}
console.log('\ngate: all sections pass');

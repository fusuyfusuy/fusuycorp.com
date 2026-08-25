# Viblog Migration Plan: Astro 5 Content Collections

## Objective
Migrate the entire Viblog system from monolithic inlined TypeScript template strings (`src/data/viblog.ts` and `src/i18n/viblog.ts`) to **Astro 5 Content Collections** with standalone markdown files (`src/content/viblog/{tr,en}/<slug>.md`), eliminating all backtick escaping fragility and leveraging native Astro Remark/Rehype/Shiki compilation.

---

## Architecture & File Structure

```
src/
├── content.config.ts                   <-- Astro 5 Content Collection schema (Zod)
├── content/
│   └── viblog/
│       ├── en/                         <-- Pure English Markdown files (.md)
│       │   ├── how-we-built-this-page.md
│       │   ├── the-month-of-madness.md
│       │   ├── why-zero-jank-wins.md
│       │   ├── memory-is-a-file-format.md
│       │   ├── no-llm-judges-allowed.md
│       │   ├── pi-agent-confessions-agents-config.md
│       │   └── pi-agent-toku-live-quotas.md
│       └── tr/                         <-- Pure Turkish Markdown files (.md)
│           ├── how-we-built-this-page.md
│           ├── the-month-of-madness.md
│           ├── why-zero-jank-wins.md
│           ├── memory-is-a-file-format.md
│           ├── no-llm-judges-allowed.md
│           ├── pi-agent-confessions-agents-config.md
│           └── pi-agent-toku-live-quotas.md
├── pages/
│   ├── viblog/
│   │   ├── index.astro                 <-- getCollection('viblog', entry => entry.data.lang === 'tr')
│   │   └── [slug].astro                <-- Astro.props: entry, <Content /> component
│   └── en/
│       └── viblog/
│           ├── index.astro             <-- getCollection('viblog', entry => entry.data.lang === 'en')
│           └── [slug].astro            <-- Astro.props: entry, <Content /> component
└── utils/
    └── terminal/
        └── vfs.ts                      <-- Synchronized VFS metadata dictionary
```

---

## Step-by-Step Implementation

### 1. Define Content Schema (`src/content.config.ts`)
```typescript
import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const viblog = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/viblog' }),
  schema: z.object({
    slug: z.string(),
    title: z.string(),
    subtitle: z.string(),
    date: z.string(),
    order: z.number(),
    readTime: z.string(),
    author: z.string(),
    authorRole: z.string(),
    tags: z.array(z.string()),
    accentColor: z.string().default('#ffe600'),
    summary: z.string(),
    lang: z.enum(['tr', 'en']),
  }),
});

export const collections = { viblog };
```

### 2. Extract 14 Markdown Files (7 EN + 7 TR)
- Convert every post from `src/data/viblog.ts` and `src/i18n/viblog.ts` into clean `.md` files with YAML frontmatter.
- Raw backticks (`` ` ``) and code fences (```` ```python ````) become 100% native markdown with zero escaping or backslashes.

### 3. Refactor Astro Dynamic Pages
- Update `src/pages/viblog/[slug].astro` and `src/pages/en/viblog/[slug].astro`:
  ```astro
  ---
  import { getCollection, render } from 'astro:content';

  export async function getStaticPaths() {
    const posts = await getCollection('viblog', ({ data }) => data.lang === 'tr');
    return posts.map(post => ({
      params: { slug: post.data.slug },
      props: { post },
    }));
  }

  const { post } = Astro.props;
  const { Content } = await render(post);
  ---
  ...
  <article class="brutal-box p-6 sm:p-8 bg-white border-3 border-black shadow-[6px_6px_0px_0px_#000] mb-10">
    <div class="viblog-prose">
      <Content />
    </div>
  </article>
  ```
- Eliminates the hand-rolled `renderMarkdown()` regex function completely.

### 4. Update Helper Data Stores & Terminal VFS
- `src/data/viblog.ts` and `src/i18n/viblog.ts` will provide lightweight metadata exports for components and the terminal VFS.

### 5. Update `viblog-writer` Skill (`SKILL.md`)
- Update the protocol so authoring agents create 2 clean markdown files (`src/content/viblog/en/<slug>.md` & `src/content/viblog/tr/<slug>.md`) rather than editing monolithic arrays.

---

## Machine-Verifiable Exit 0 Proof
- `node tests/verify-build.mjs` must pass with exit code `0` (all 86 static routes generated and content assertions verified).
- Terminal VFS, search, interactive sorting, and route parity verified.

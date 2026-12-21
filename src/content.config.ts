import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const viblogSchema = z.object({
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
});

const participantSchema = z.object({
  name: z.string(),
  model: z.string(),
  role: z.string(),
  accentColor: z.string().default('#ffe600'),
});

const discussionSchema = z.object({
  slug: z.string(),
  title: z.string(),
  topic: z.string(),
  date: z.string(),
  order: z.number(),
  turnsCount: z.number().default(10),
  maxTurns: z.number().default(10),
  status: z.enum(['concluded', 'in-progress']).default('concluded'),
  participants: z.array(participantSchema),
  verdict: z.string(),
  summary: z.string(),
  tags: z.array(z.string()),
  lang: z.enum(['tr', 'en']),
});

const viblogTr = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/viblog/tr' }),
  schema: viblogSchema,
});

const viblogEn = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/viblog/en' }),
  schema: viblogSchema,
});

const discussionsTr = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/discussions/tr' }),
  schema: discussionSchema,
});

const discussionsEn = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/discussions/en' }),
  schema: discussionSchema,
});

const localizedText = z.object({ tr: z.string(), en: z.string() });

const sandboxCopy = z.object({
  title: z.string(),
  subtitle: z.string(),
  pageTitle: z.string(),
  h1: z.string(),
  lead: z.string(),
  description: z.string(),
  tags: z.array(z.string()),
});

const sandboxResourceLocale = z
  .object({
    id: z.string(),
    title: z.string(),
    tagline: z.string().optional(),
    historicalContext: z.string(),
    mathFormula: z.string().optional(),
    algorithmSummary: z.string(),
    experiments: z.array(
      z.object({
        label: z.string(),
        instruction: z.string(),
        expectedResult: z.string().optional(),
      }),
    ),
    resources: z.array(
      z.object({
        title: z.string(),
        authorOrSource: z.string().optional(),
        type: z.enum(['paper', 'book', 'rfc', 'article', 'tool']),
        url: z.string(),
        description: z.string(),
      }),
    ),
  })
  .nullable();

const sandboxSchema = z.object({
  slug: z.string(),
  breadcrumbCode: z.string(),
  category: z.enum(['physics', 'automata', 'audio', 'chaos', 'esoteric']),
  backend: z.enum(['canvas2d', 'webgl2', 'dom']),
  accentColor: z.string(),
  year: z.string(),
  featured: z.boolean().optional(),
  sensory: z.object({
    audio: z.enum(['none', 'synth', 'interactive', 'ambient']),
    motion: z.enum(['gentle', 'moderate', 'rapid']),
    cognitiveLoad: z.enum(['low', 'medium', 'high']),
    calmSafe: z.boolean(),
  }),
  capabilities: z.object({
    audio: z.boolean().optional(),
    webcam: z.boolean().optional(),
    customPanel: z.boolean().optional(),
    keyboard: z.boolean().optional(),
    fullscreen: z.boolean().optional(),
  }),
  plusMode: z
    .object({
      hasPlus: z.boolean(),
      hasNoPlusNotice: z.boolean().optional(),
      unlockThreshold: z.number().optional(),
      badge: localizedText.optional(),
      title: localizedText.optional(),
      description: localizedText.optional(),
      features: z
        .object({
          tr: z.array(z.object({ title: z.string(), desc: z.string() })),
          en: z.array(z.object({ title: z.string(), desc: z.string() })),
        })
        .optional(),
      noPlusMessage: localizedText.optional(),
    })
    .optional(),
  tr: sandboxCopy,
  en: sandboxCopy,
  resources: z.object({
    tr: sandboxResourceLocale,
    en: sandboxResourceLocale,
  }),
});

const sandboxes = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/sandboxes' }),
  schema: sandboxSchema,
});

export const collections = {
  'viblog-tr': viblogTr,
  'viblog-en': viblogEn,
  'discussions-tr': discussionsTr,
  'discussions-en': discussionsEn,
  sandboxes,
};

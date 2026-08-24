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

export const collections = {
  'viblog-tr': viblogTr,
  'viblog-en': viblogEn,
  'discussions-tr': discussionsTr,
  'discussions-en': discussionsEn,
};

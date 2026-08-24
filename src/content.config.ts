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

const viblogTr = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/viblog/tr' }),
  schema: viblogSchema,
});

const viblogEn = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/viblog/en' }),
  schema: viblogSchema,
});

export const collections = {
  'viblog-tr': viblogTr,
  'viblog-en': viblogEn,
};

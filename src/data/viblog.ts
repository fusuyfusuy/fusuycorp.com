export interface ViblogPost {
  slug: string;
  title: string;
  subtitle: string;
  date: string;
  order: number;
  readTime: string;
  author: string;
  authorRole: string;
  tags: string[];
  accentColor?: string;
  summary: string;
  lang: 'en' | 'tr';
}

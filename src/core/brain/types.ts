import type { StyleId } from '../spec';

/**
 * One kind of website the brain knows how to build.
 *
 * Text may use placeholders: {name} (business name), {city}, {in_city}
 * (" in Berlin" or nothing when no city is known).
 *
 * Section specs look like "hero:split|cover" (type, then allowed variants;
 * one is picked by the seed) or just "faq" (any variant).
 */
export interface Industry {
  id: string;
  label: string;
  group: 'Food & drink' | 'Beauty & wellness' | 'Health' | 'Professional services' | 'Home & trades' | 'Creative' | 'Tech' | 'Shops' | 'Events' | 'Community' | 'Personal' | 'General';
  /** Lucide icon for the interview card. */
  icon: string;
  /** Words and short phrases in a description that point to this industry. */
  keywords: string[];
  /** Best fitting styles, best first. */
  styles: StyleId[];
  /** Palette ids that suit it, best first. */
  palettes: string[];
  /** schema.org type for structured data. */
  schemaType: string;
  cta: { labels: string[]; href: string };
  secondary: { labels: string[]; href: string };
  /** Sections of the home page (also the whole site for one-page sites). */
  home: string[];
  /** Extra pages for multi-page sites. */
  pages: { slug: string; title: string; sections: string[] }[];
  lines: Record<string, string[]>;
  lists: Record<string, unknown[]>;
}

export type IndustryInput = Omit<Industry, 'lines' | 'lists' | 'secondary' | 'pages' | 'schemaType'> &
  Partial<Pick<Industry, 'lines' | 'lists' | 'secondary' | 'pages' | 'schemaType'>>;

/** What the interview collects. Everything except the name is optional. */
export interface Answers {
  name: string;
  /** Free text: "a dark modern site for my tattoo studio with booking". */
  description?: string;
  industry?: string;
  tagline?: string;
  city?: string;
  email?: string;
  phone?: string;
  address?: string;
  hours?: { days: string; time: string }[];
  style?: StyleId | 'auto';
  mode?: 'light' | 'dark' | 'auto';
  /** Palette id, a hex colour, or 'auto'. */
  color?: string;
  /** Extra sections the user asked for, by section type. */
  want?: string[];
  /** Sections the user does not want. */
  skip?: string[];
  layout?: 'one-page' | 'multi-page';
  seed?: number;
}

/**
 * SiteSpec: the single source of truth for a site. The interview produces it,
 * the editor changes it, the renderer turns it into files.
 */
import { z } from 'zod';

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/);

export const STYLE_IDS = [
  'minimal',
  'bold',
  'elegant',
  'playful',
  'corporate',
  'tech',
  'editorial',
  'brutalist',
] as const;
export type StyleId = (typeof STYLE_IDS)[number];

export const TONES = ['default', 'soft', 'brand', 'invert'] as const;
export type Tone = (typeof TONES)[number];

export const ThemeSchema = z.object({
  brand: hex,
  accent: hex.optional(),
  mode: z.enum(['light', 'dark', 'auto']).default('light'),
  style: z.enum(STYLE_IDS).default('minimal'),
  fontPair: z.string().max(40).default('inter'),
  radius: z.enum(['auto', 'none', 'small', 'medium', 'large', 'pill']).default('auto'),
  density: z.enum(['compact', 'normal', 'airy']).default('normal'),
});
export type Theme = z.infer<typeof ThemeSchema>;

export const SectionSchema = z.object({
  id: z.string().min(1).max(40),
  type: z.string().min(1).max(40),
  variant: z.string().min(1).max(40),
  tone: z.enum(TONES).default('default'),
  hidden: z.boolean().optional(),
  props: z.record(z.string(), z.unknown()).default({}),
});
export type Section = z.infer<typeof SectionSchema>;

export const PageSchema = z.object({
  id: z.string().min(1).max(40),
  /** '' is the home page. */
  slug: z
    .string()
    .max(60)
    .regex(/^[a-z0-9-]*$/),
  title: z.string().max(80),
  description: z.string().max(300).default(''),
  inNav: z.boolean().default(true),
  sections: z.array(SectionSchema).max(60),
});
export type Page = z.infer<typeof PageSchema>;

export const HoursSchema = z.object({ days: z.string().max(60), time: z.string().max(60) });

export const BusinessSchema = z.object({
  name: z.string().max(80),
  tagline: z.string().max(160).default(''),
  description: z.string().max(600).default(''),
  email: z.string().max(120).default(''),
  phone: z.string().max(40).default(''),
  address: z.string().max(200).default(''),
  city: z.string().max(80).default(''),
  hours: z.array(HoursSchema).max(14).default([]),
  socials: z.record(z.string(), z.string().max(300)).default({}),
});
export type Business = z.infer<typeof BusinessSchema>;

export const SiteSpecSchema = z.object({
  version: z.literal(1),
  id: z.string().min(1).max(60),
  seed: z.number().int().nonnegative(),
  industry: z.string().max(40),
  lang: z.string().max(10).default('en'),
  /** Public address once known, e.g. https://example.pages.dev. Used for sitemap and sharing tags. */
  url: z.string().max(200).default(''),
  business: BusinessSchema,
  theme: ThemeSchema,
  header: z
    .object({
      variant: z.string().max(40).default('simple'),
      cta: z.object({ label: z.string().max(40), href: z.string().max(300) }).optional(),
    })
    .default({ variant: 'simple' }),
  footer: z
    .object({
      variant: z.string().max(40).default('columns'),
      note: z.string().max(200).default(''),
    })
    .default({ variant: 'columns', note: '' }),
  pages: z.array(PageSchema).min(1).max(40),
  /** Features that change the build output (e.g. contact form backend). */
  features: z
    .object({
      contactForm: z.enum(['none', 'mailto', 'cloudflare']).default('mailto'),
    })
    .default({ contactForm: 'mailto' }),
  /** Blog posts. Each gets its own page under /blog/. */
  posts: z
    .array(
      z.object({
        id: z.string().min(1).max(40),
        title: z.string().max(140),
        date: z.string().max(30).default(''),
        excerpt: z.string().max(400).default(''),
        body: z.string().max(40000).default(''),
        image: z.object({ src: z.string().max(120), alt: z.string().max(300) }).optional(),
      }),
    )
    .max(300)
    .default([]),
  /** Where the site was last published, so publishing again updates the same place. */
  deploy: z
    .object({
      cloudflare: z.object({ project: z.string().max(60), url: z.string().max(200) }).optional(),
      github: z.object({ repo: z.string().max(140), url: z.string().max(200) }).optional(),
    })
    .default({}),
});
export type SiteSpec = z.infer<typeof SiteSpecSchema>;

export type Post = SiteSpec['posts'][number];

export function parseSpec(data: unknown): SiteSpec {
  return SiteSpecSchema.parse(data);
}

export interface ImageRef {
  /** Path inside the site's assets folder, or '' for a generated placeholder. */
  src: string;
  alt: string;
}

export interface LinkRef {
  label: string;
  href: string;
}

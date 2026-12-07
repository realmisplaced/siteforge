import { empty, html, raw, type Safe } from '../html';
import type { ImageRef, LinkRef, Page, Section, SiteSpec } from '../spec';

/** Describes one editable property, so the editor can build its form automatically. */
export type Field =
  | { key: string; label: string; type: 'text' | 'textarea' | 'url' | 'image' | 'icon' | 'boolean' | 'link'; help?: string }
  | { key: string; label: string; type: 'select'; options: { value: string; label: string }[]; help?: string }
  | { key: string; label: string; type: 'list'; itemLabel: string; fields: Field[]; max?: number; help?: string };

export interface ImageOpts {
  ratio?: '1x1' | '4x3' | '3x2' | '16x9' | '3x4' | '4x5' | '21x9';
  cls?: string;
  /** Load immediately (use for the first image on the page). */
  eager?: boolean;
  /** Not replaceable by clicking in the editor preview (the image belongs to something else, e.g. a blog post). */
  fixed?: boolean;
  /** Edit path of the image property, e.g. "image" or "items.2.image". */
  path: string;
}

export interface RenderCtx {
  spec: SiteSpec;
  page: Page;
  section: Section;
  /** Position of the section on its page; 0 is the first. */
  index: number;
  /** Turns a site link ("/about", "/#contact", "https://...") into a safe href for this page. */
  href(link: unknown): string;
  icon(name: unknown, cls?: string): Safe;
  image(img: unknown, opts: ImageOpts): Safe;
  /** Attribute that makes a text element editable in the editor. Empty in the published site. */
  edit(path: string): Safe;
  /** Same as edit, for an element that represents a whole list item. */
  item(path: string): Safe;
}

export interface VariantDef {
  id: string;
  label: string;
  // Props are loosely typed because they come from user-editable JSON.
  render(props: any, ctx: RenderCtx): Safe;
}

/** What the brain hands to a section so it can write its own sample content. */
export interface SampleCtx {
  /** Picks one of the industry's lines for a key, with placeholders filled in. */
  line(key: string): string;
  /** A list from the industry's copy (services, faq, ...), placeholders filled in. */
  list<T = any>(key: string, max?: number): T[];
  business: SiteSpec['business'];
  /** Main call-to-action for this kind of site. */
  cta: LinkRef;
  secondaryCta: LinkRef;
  img(alt: string): ImageRef;
}

export interface SectionDef {
  type: string;
  label: string;
  description: string;
  category: 'intro' | 'content' | 'proof' | 'offer' | 'media' | 'action' | 'basic';
  /** Lucide icon shown in the editor's "add section" list. */
  icon: string;
  fields: Field[];
  variants: VariantDef[];
  css: string;
  sample(s: SampleCtx): Record<string, unknown>;
}

// ---------- small shared building blocks ----------

export const str = (v: unknown): string => (typeof v === 'string' ? v : v == null ? '' : String(v));
export const list = <T = any>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);
export const linkOf = (v: unknown): LinkRef | null => {
  if (!v || typeof v !== 'object') return null;
  const l = v as Partial<LinkRef>;
  if (!str(l.label).trim()) return null;
  return { label: str(l.label), href: str(l.href) || '#' };
};

const REVEAL_DELAYS = ['', ' reveal-d1', ' reveal-d2', ' reveal-d3', ' reveal-d4', ' reveal-d5'];
/** Class string for a staggered reveal. */
export const reveal = (i = 0): string => `reveal${REVEAL_DELAYS[Math.min(i, 5)]}`;

export function button(ctx: RenderCtx, link: unknown, path: string, kind: 'primary' | 'ghost' = 'primary', arrow = false): Safe {
  const l = linkOf(link);
  if (!l) return empty;
  const href = ctx.href(l.href);
  const ext = /^https:/i.test(href) ? raw(' target="_blank" rel="noopener noreferrer"') : empty;
  return html`<a class="btn btn-${kind}" href="${href}"${ext}><span${ctx.edit(`${path}.label`)}>${l.label}</span>${arrow ? ctx.icon('arrow-right') : empty}</a>`;
}

export function buttons(ctx: RenderCtx, p: any): Safe {
  const a = button(ctx, p.primary, 'primary', 'primary', true);
  const b = button(ctx, p.secondary, 'secondary', 'ghost');
  if (!a.value && !b.value) return empty;
  return html`<div class="btn-row">${a}${b}</div>`;
}

/** Eyebrow + h2 + intro, used at the top of most sections. */
export function head(ctx: RenderCtx, p: any, opts: { center?: boolean; level?: 'h1' | 'h2' } = {}): Safe {
  const eyebrow = str(p.eyebrow).trim();
  const title = str(p.title).trim();
  const text = str(p.text).trim();
  if (!eyebrow && !title && !text) return empty;
  const tag = opts.level ?? (ctx.index === 0 ? 'h1' : 'h2');
  return html`<div class="head${opts.center ? ' head--center' : ''} reveal">
${eyebrow ? html`<p class="eyebrow"${ctx.edit('eyebrow')}>${eyebrow}</p>` : empty}
${title ? raw(`<${tag} class="h2"${ctx.edit('title').value}>`) : empty}${title}${title ? raw(`</${tag}>`) : empty}
${text ? html`<p class="lead"${ctx.edit('text')}>${text}</p>` : empty}
</div>`;
}

export const HEAD_FIELDS: Field[] = [
  { key: 'eyebrow', label: 'Small label above the title', type: 'text' },
  { key: 'title', label: 'Title', type: 'text' },
  { key: 'text', label: 'Intro text', type: 'textarea' },
];

export const BUTTON_FIELDS: Field[] = [
  { key: 'primary', label: 'Main button', type: 'link' },
  { key: 'secondary', label: 'Second button', type: 'link' },
];

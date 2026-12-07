/**
 * The brain: turns interview answers into a complete SiteSpec using the
 * knowledge base. No AI involved; the same answers and seed always give the
 * same site.
 */
import { isHex, normalizeHex } from '../color';
import { slugify } from '../html';
import { Rng, hashString, newId } from '../rng';
import { getSection, type SampleCtx } from '../sections';
import { parseSpec, type Page, type Section, type SiteSpec, type StyleId, type Tone } from '../spec';
import { PALETTES, STYLES, getPalette, pairsForStyle } from '../themes';
import { GENERIC_LINES, GENERIC_LISTS } from './generic';
import { INDUSTRIES, getIndustry } from './industries';
import { understand, type Understanding } from './lexicon';
import type { Answers, Industry } from './types';

export { INDUSTRIES, getIndustry, understand };
export type { Answers, Industry, Understanding };

// ---------- text helpers ----------

function fill(text: string, b: SiteSpec['business']): string {
  return text
    .replace(/\{name\}/g, b.name)
    .replace(/\{in_city\}/g, b.city ? ` in ${b.city}` : '')
    .replace(/\{city\}/g, b.city || 'town');
}

function deepFill<T>(value: T, b: SiteSpec['business']): T {
  if (typeof value === 'string') return fill(value, b) as T;
  if (Array.isArray(value)) return value.map((v) => deepFill(v, b)) as T;
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, deepFill(v, b)])) as T;
  }
  return value;
}

/** Gives sections access to the industry's copy for writing sample content. */
export function sampleCtx(industry: Industry, business: SiteSpec['business'], seed: number, layoutHasPage: (slug: string) => boolean): SampleCtx {
  const rng = new Rng(seed);
  const line = (key: string): string => {
    const options = industry.lines[key] ?? GENERIC_LINES[key] ?? [];
    if (!options.length) return '';
    return fill(rng.fork(`line:${key}`).pick(options), business);
  };
  const cta = { label: rng.fork('cta').pick(industry.cta.labels), href: industry.cta.href };
  const secondaryCta = { label: rng.fork('cta2').pick(industry.secondary.labels), href: industry.secondary.href };
  void layoutHasPage;
  return {
    line,
    list: (key, max) => {
      const items = industry.lists[key] ?? GENERIC_LISTS[key] ?? [];
      return deepFill(structuredClone(items), business).slice(0, max ?? items.length) as never[];
    },
    business,
    cta,
    secondaryCta,
    img: (alt) => ({ src: '', alt }),
  };
}

// ---------- composition rules ----------

interface ParsedSpec {
  type: string;
  variants: string[];
}

function parseSectionSpec(spec: string): ParsedSpec {
  const [type, variants] = spec.split(':');
  return { type: type!, variants: variants ? variants.split('|') : [] };
}

function pickVariant(parsed: ParsedSpec, rng: Rng): string {
  const def = getSection(parsed.type);
  if (!def) return 'default';
  const allowed = parsed.variants.filter((v) => def.variants.some((d) => d.id === v));
  const pool = allowed.length ? allowed : def.variants.map((v) => v.id);
  return rng.pick(pool);
}

/** Visual rhythm: alternate backgrounds, give numbers and closing lines a strong band. */
export function assignTones(sections: Section[], rng: Rng): void {
  let prev: Tone = 'default';
  let strongUsed = false;
  sections.forEach((s, i) => {
    let tone: Tone;
    if (i === 0 || s.type === 'hero') tone = 'default';
    else if (s.type === 'stats') {
      tone = rng.next() < 0.5 ? 'invert' : 'brand';
      strongUsed = true;
    } else if (s.type === 'cta') tone = s.variant === 'center' ? (strongUsed && prev !== 'default' ? 'invert' : 'brand') : 'default';
    else if (s.type === 'logos') tone = prev === 'default' ? 'default' : 'soft';
    else tone = prev === 'default' ? 'soft' : 'default';
    // Never two strong bands in a row.
    if ((tone === 'brand' || tone === 'invert') && (prev === 'brand' || prev === 'invert')) tone = 'default';
    s.tone = tone;
    prev = tone;
  });
  // The last section before the footer reads best on the page background or as a strong band.
  const last = sections[sections.length - 1];
  if (last && last.tone === 'soft' && sections.length > 1 && sections[sections.length - 2]!.tone !== 'default') last.tone = 'default';
}

function buildSection(type: string, variant: string, sample: SampleCtx): Section | null {
  const def = getSection(type);
  if (!def) return null;
  return { id: newId('s'), type, variant, tone: 'default', props: def.sample(sample) };
}

function buildSections(specs: string[], sample: SampleCtx, rng: Rng): Section[] {
  const out: Section[] = [];
  for (const spec of specs) {
    const parsed = parseSectionSpec(spec);
    const section = buildSection(parsed.type, pickVariant(parsed, rng.fork(`variant:${parsed.type}:${out.length}`)), sample);
    if (section) out.push(section);
  }
  return out;
}

const NAV_LABELS: Record<string, string> = {
  about: 'About', services: 'Services', features: 'Why us', pricing: 'Pricing', menu: 'Menu', gallery: 'Gallery',
  team: 'Team', testimonials: 'Reviews', blog: 'Blog', products: 'Shop', faq: 'FAQ', contact: 'Contact', steps: 'How it works', cards: 'Work',
};

/** Navigation entries for a one-page site, taken from the sections on it. */
export function onePageNav(page: Page): { label: string; href: string }[] {
  const seen = new Set<string>();
  const items: { label: string; href: string }[] = [];
  for (const s of page.sections) {
    if (s.hidden || seen.has(s.type) || !NAV_LABELS[s.type]) continue;
    seen.add(s.type);
    items.push({ label: NAV_LABELS[s.type]!, href: `/#${s.type}` });
  }
  return items.slice(0, 6);
}

/**
 * Makes every internal link point at something that exists: "/#contact" on a
 * multi-page site becomes "/contact#contact", "/about" on a one-page site
 * becomes "/#about", and links with no possible target fall back to contact.
 */
export function fixLinks(spec: SiteSpec): void {
  const home = spec.pages.find((p) => p.slug === '') ?? spec.pages[0]!;
  const hasOn = (page: Page, type: string) => page.sections.some((s) => s.type === type && !s.hidden);
  const pageWith = (type: string) => spec.pages.find((p) => hasOn(p, type));
  const fallback = (): string => {
    const p = pageWith('contact');
    if (!p) return '/';
    return p === home ? '/#contact' : `/${p.slug}#contact`;
  };
  const resolve = (href: string): string => {
    if (!href.startsWith('/')) return href;
    const [path, anchor] = href.slice(1).split('#') as [string, string | undefined];
    const page = spec.pages.find((p) => p.slug === path);
    if (anchor) {
      if (page && hasOn(page, anchor)) return href;
      const other = pageWith(anchor);
      if (other) return other === home ? `/#${anchor}` : `/${other.slug}#${anchor}`;
      return fallback();
    }
    if (page) return href;
    if (hasOn(home, path)) return `/#${path}`;
    const other = pageWith(path);
    if (other) return `/${other.slug}`;
    return fallback();
  };
  const walk = (value: unknown): void => {
    if (Array.isArray(value)) value.forEach(walk);
    else if (value && typeof value === 'object') {
      const obj = value as Record<string, unknown>;
      if (typeof obj.href === 'string' && typeof obj.label === 'string') obj.href = resolve(obj.href);
      Object.values(obj).forEach(walk);
    }
  };
  for (const page of spec.pages) for (const s of page.sections) walk(s.props);
  if (spec.header.cta) spec.header.cta.href = resolve(spec.header.cta.href);
}

/** Example posts, so a new blog is never empty. Dated on the days before today. */
export function samplePosts(sample: SampleCtx): SiteSpec['posts'] {
  const day = 86_400_000;
  const today = Date.now();
  return sample.list<{ title: string; excerpt: string; body: string }>('posts', 3).map((p, i) => ({
    id: newId('post'),
    title: p.title,
    date: new Date(today - (i * 9 + 2) * day).toISOString().slice(0, 10),
    excerpt: p.excerpt,
    body: p.body,
  }));
}

// ---------- public API ----------

export interface Composed {
  spec: SiteSpec;
  understanding: Understanding;
}

function chooseTheme(answers: Answers, u: Understanding, industry: Industry, rng: Rng): SiteSpec['theme'] {
  const style: StyleId =
    answers.style && answers.style !== 'auto'
      ? answers.style
      : u.style ?? (rng.next() < 0.6 ? industry.styles[0]! : rng.pick(industry.styles));
  const mode = answers.mode ?? u.mode ?? STYLES[style].mode;
  const colorChoice = answers.color && answers.color !== 'auto' ? answers.color : u.color;
  let brand: string;
  let accent: string | undefined;
  if (colorChoice && isHex(colorChoice)) brand = normalizeHex(colorChoice);
  else {
    const palette = getPalette(colorChoice ?? '') ?? getPalette(rng.pick(industry.palettes.slice(0, 5))) ?? PALETTES[0]!;
    brand = palette.brand;
    accent = palette.accent;
  }
  return {
    brand,
    accent,
    mode,
    style,
    fontPair: rng.pick(pairsForStyle(style)).id,
    radius: 'auto',
    density: STYLES[style].density,
  };
}

/** Build a whole site from the interview answers. */
export function compose(answers: Answers): Composed {
  const u = understand(answers.description ?? '');
  const industry = getIndustry(answers.industry && answers.industry !== 'auto' ? answers.industry : u.industry);
  const clip = (value: string | undefined, max: number) => (value ?? '').trim().slice(0, max);
  const name = clip(answers.name, 80) || 'My Site';
  const seed = answers.seed ?? hashString(`${name}:${Date.now()}:${Math.random()}`);
  const rng = new Rng(seed);

  // Clipped to the limits of the site format, so odd input can never break the build.
  const business: SiteSpec['business'] = {
    name,
    tagline: clip(answers.tagline, 160),
    description: '',
    email: clip(answers.email, 120),
    phone: clip(answers.phone, 40),
    address: clip(answers.address, 200),
    city: clip(answers.city, 80),
    hours: (answers.hours ?? []).slice(0, 14).map((h) => ({ days: clip(h.days, 60), time: clip(h.time, 60) })),
    socials: {},
  };

  const layout = answers.layout ?? u.layout ?? 'one-page';
  const want = [...new Set([...(answers.want ?? []), ...u.want])];
  const skip = new Set([...(answers.skip ?? []), ...u.skip]);
  const sample = sampleCtx(industry, business, seed, () => false);

  // Home page: the industry's recipe, plus anything asked for, minus anything declined.
  let homeSpecs = industry.home.filter((s) => !skip.has(parseSectionSpec(s).type) || parseSectionSpec(s).type === 'hero');
  const subPages = layout === 'multi-page' ? industry.pages : [];
  const onSubPages = new Set(subPages.flatMap((p) => p.sections.map((s) => parseSectionSpec(s).type)));
  for (const type of want) {
    if (!getSection(type) || homeSpecs.some((s) => parseSectionSpec(s).type === type) || onSubPages.has(type)) continue;
    // Insert before the closing sections.
    const closing = homeSpecs.findIndex((s) => ['cta', 'contact', 'faq'].includes(parseSectionSpec(s).type));
    homeSpecs.splice(closing < 0 ? homeSpecs.length : closing, 0, type);
  }
  if (layout === 'multi-page') {
    // Details live on their own pages; the home page stays a strong summary.
    homeSpecs = homeSpecs.filter((s) => !['contact', 'faq', 'team'].includes(parseSectionSpec(s).type) || !onSubPages.has(parseSectionSpec(s).type));
    if (!homeSpecs.some((s) => parseSectionSpec(s).type === 'cta')) homeSpecs.push('cta');
  }

  const pages: Page[] = [
    { id: newId('p'), slug: '', title: 'Home', description: '', inNav: true, sections: buildSections(homeSpecs, sample, rng.fork('home')) },
  ];
  for (const p of subPages) {
    const specs = p.sections.filter((s) => !skip.has(parseSectionSpec(s).type));
    if (!specs.length) continue;
    pages.push({ id: newId('p'), slug: slugify(p.slug), title: p.title, description: '', inNav: true, sections: buildSections(specs, sample, rng.fork(`page:${p.slug}`)) });
  }
  for (const page of pages) assignTones(page.sections, rng.fork(`tones:${page.slug}`));

  // Use the tagline as the headline when the user gave one.
  const hero = pages[0]!.sections.find((s) => s.type === 'hero');
  if (hero && business.tagline) hero.props.title = business.tagline;

  const spec: SiteSpec = parseSpec({
    version: 1,
    id: `${slugify(name)}-${seed.toString(36).slice(0, 5)}`,
    seed,
    industry: industry.id,
    lang: 'en',
    url: '',
    business,
    theme: chooseTheme(answers, u, industry, rng.fork('theme')),
    header: { variant: rng.fork('header').next() < 0.75 ? 'simple' : 'centered', cta: sample.cta },
    footer: { variant: pages.length > 1 || rng.fork('footer').next() < 0.6 ? 'columns' : 'simple', note: '' },
    pages,
    features: { contactForm: business.email ? 'mailto' : 'none' },
    posts: pages.some((p) => p.sections.some((s) => s.type === 'blog')) ? samplePosts(sample) : [],
  });
  fixLinks(spec);
  return { spec, understanding: u };
}

export interface ShuffleOptions {
  layout?: boolean;
  colors?: boolean;
  fonts?: boolean;
  style?: boolean;
}

/** New look, same content. Returns a changed copy. */
export function shuffle(input: SiteSpec, seed: number, opts: ShuffleOptions = { layout: true, colors: true, fonts: true }): SiteSpec {
  const spec = structuredClone(input);
  const industry = getIndustry(spec.industry);
  const rng = new Rng(seed);
  spec.seed = seed;
  if (opts.style) {
    spec.theme.style = rng.fork('style').pick(industry.styles);
    spec.theme.mode = STYLES[spec.theme.style].mode;
    spec.theme.density = STYLES[spec.theme.style].density;
    spec.theme.radius = 'auto';
  }
  if (opts.colors) {
    const current = spec.theme.brand;
    const pool = industry.palettes.map(getPalette).filter((p): p is NonNullable<typeof p> => !!p && p.brand !== current);
    const palette = rng.fork('palette').pick(pool.length ? pool : PALETTES);
    spec.theme.brand = palette.brand;
    spec.theme.accent = palette.accent;
  }
  if (opts.fonts || opts.style) {
    const pool = pairsForStyle(spec.theme.style).filter((p) => p.id !== spec.theme.fontPair);
    if (pool.length) spec.theme.fontPair = rng.fork('font').pick(pool).id;
  }
  if (opts.layout) {
    for (const page of spec.pages) {
      const recipe = page.slug === '' ? industry.home : industry.pages.find((p) => p.slug === page.slug)?.sections ?? [];
      page.sections.forEach((s, i) => {
        const def = getSection(s.type);
        if (!def || def.variants.length < 2) return;
        const allowed = recipe.map(parseSectionSpec).find((r) => r.type === s.type)?.variants ?? [];
        const pool = (allowed.length > 1 ? allowed : def.variants.map((v) => v.id)).filter((v) => v !== s.variant && def.variants.some((d) => d.id === v));
        if (pool.length) s.variant = rng.fork(`v:${page.slug}:${i}`).pick(pool);
      });
      assignTones(page.sections, rng.fork(`tones:${page.slug}`));
    }
    spec.header.variant = rng.fork('header').next() < 0.75 ? 'simple' : 'centered';
  }
  return spec;
}

/** A new section of the given type, filled with sample content that fits this site. */
export function newSection(spec: SiteSpec, type: string): Section | null {
  const def = getSection(type);
  if (!def) return null;
  const sample = sampleCtx(getIndustry(spec.industry), spec.business, spec.seed + hashString(type + Math.random()), () => false);
  const section = buildSection(type, def.variants[0]!.id, sample);
  if (section) section.tone = 'default';
  return section;
}

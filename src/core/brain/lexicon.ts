/**
 * Understands a free-text description without AI: keyword and phrase matching
 * with light stemming and typo tolerance.
 */
import { isHex, normalizeHex } from '../color';
import type { StyleId } from '../spec';
import { INDUSTRIES } from './industries';

const STYLE_WORDS: Record<StyleId, string[]> = {
  minimal: ['minimal', 'minimalist', 'minimalistic', 'clean', 'simple', 'sleek', 'calm', 'airy', 'whitespace', 'understated', 'scandinavian', 'apple-like', 'tidy'],
  bold: ['bold', 'strong', 'loud', 'striking', 'energetic', 'impactful', 'powerful', 'vibrant', 'eye-catching', 'dynamic', 'punchy', 'big'],
  elegant: ['elegant', 'luxury', 'luxurious', 'classy', 'premium', 'sophisticated', 'refined', 'high-end', 'highend', 'chic', 'exclusive', 'fancy', 'upscale', 'stylish', 'noble', 'timeless', 'graceful'],
  playful: ['playful', 'fun', 'friendly', 'colorful', 'colourful', 'cute', 'happy', 'cheerful', 'quirky', 'kids', 'children', 'cartoon', 'bubbly', 'warm', 'welcoming', 'cozy', 'cosy'],
  corporate: ['professional', 'corporate', 'serious', 'trustworthy', 'formal', 'classic', 'business-like', 'reliable', 'solid', 'conservative', 'reputable'],
  tech: ['futuristic', 'tech', 'techy', 'cyber', 'cyberpunk', 'neon', 'glow', 'glowing', 'gamer', 'hacker', 'sci-fi', 'scifi', 'web3', 'crypto', 'ai', 'modern dark', 'matrix', 'space', 'glass', 'glassmorphism', 'gradient'],
  editorial: ['editorial', 'magazine', 'artistic', 'typographic', 'newspaper', 'literary', 'art', 'gallery-like', 'fashion', 'vogue'],
  brutalist: ['brutalist', 'brutal', 'raw', 'edgy', 'punk', 'street', 'industrial', 'retro', 'grunge', 'rough', 'underground', 'urban', 'skate'],
};

const MODE_WORDS = {
  dark: ['dark', 'black', 'night', 'dark mode', 'darkmode', 'moody', 'dark theme'],
  light: ['light', 'bright', 'white', 'light mode', 'light theme'],
};

/** Colour words -> palette id. */
const COLOR_WORDS: Record<string, string> = {
  red: 'red', crimson: 'crimson', burgundy: 'wine', wine: 'wine', maroon: 'wine', rose: 'rose', pink: 'pink', magenta: 'magenta', fuchsia: 'fuchsia',
  purple: 'purple', violet: 'violet', lavender: 'lavender', lilac: 'lavender', plum: 'plum', indigo: 'indigo',
  blue: 'royal', navy: 'navy', sky: 'sky', azure: 'sky', cyan: 'cyan', turquoise: 'teal', teal: 'teal', aqua: 'cyan', ocean: 'ocean',
  green: 'emerald', emerald: 'emerald', forest: 'forest', sage: 'sage', olive: 'olive', lime: 'lime', mint: 'mint',
  yellow: 'sun', gold: 'gold', golden: 'gold', amber: 'amber', orange: 'orange', peach: 'coral', coral: 'coral', terracotta: 'terracotta', rust: 'rust',
  brown: 'coffee', coffee: 'coffee', beige: 'sand', sand: 'sand', cream: 'sand', bronze: 'bronze', tan: 'sand',
  grey: 'slate', gray: 'slate', slate: 'slate', silver: 'steel', charcoal: 'graphite', monochrome: 'graphite',
};

/** Words -> section types the user is asking for. */
const SECTION_WORDS: Record<string, string[]> = {
  gallery: ['gallery', 'photos', 'pictures', 'images', 'photo gallery', 'lookbook', 'before and after'],
  pricing: ['pricing', 'plans', 'packages', 'membership', 'memberships', 'subscription', 'subscriptions', 'tiers', 'tickets'],
  menu: ['menu', 'price list', 'pricelist', 'prices', 'drinks list', 'food menu', 'treatments list'],
  testimonials: ['reviews', 'testimonials', 'feedback', 'ratings', 'customer stories', 'references'],
  faq: ['faq', 'faqs', 'questions', 'q&a', 'help section'],
  team: ['our team', 'the team', 'team section', 'team page', 'team members', 'staff', 'employees', 'our people', 'crew', 'speakers', 'line-up', 'lineup'],
  contact: ['contact', 'contact form', 'booking', 'bookings', 'appointment', 'appointments', 'reservation', 'reservations', 'map', 'directions', 'opening hours', 'location', 'enquiry', 'inquiry'],
  steps: ['process', 'how it works', 'steps', 'timeline', 'schedule', 'programme', 'program', 'agenda', 'roadmap'],
  stats: ['numbers', 'stats', 'statistics', 'figures', 'achievements', 'counters'],
  services: ['services', 'offers', 'what we do', 'treatments', 'classes', 'courses'],
  about: ['about', 'about us', 'about me', 'story', 'history', 'bio', 'biography', 'mission'],
  features: ['features', 'benefits', 'advantages', 'why us'],
  logos: ['clients', 'partners', 'sponsors', 'trusted by', 'as seen in', 'press'],
  cards: ['projects', 'case studies', 'listings', 'work', 'portfolio'],
  blog: ['blog', 'posts', 'articles', 'news', 'journal', 'diary', 'updates', 'stories'],
  products: ['products', 'product list', 'shop section', 'buy buttons', 'merch', 'merchandise', 'things to buy', 'payment links', 'online shop', 'webshop'],
  cta: ['call to action', 'newsletter', 'signup', 'sign up'],
};

const LAYOUT_WORDS = {
  'one-page': ['one page', 'one-page', 'onepage', 'onepager', 'one pager', 'single page', 'single-page', 'landing page', 'landingpage', 'landing'],
  'multi-page': ['multi page', 'multi-page', 'multipage', 'multiple pages', 'several pages', 'many pages', 'subpages', 'sub pages', 'separate pages'],
};

const NEGATIONS = ['no', 'not', 'without', 'dont', "don't", 'skip', 'except', 'remove'];

export interface Understanding {
  industry?: string;
  /** 0..1: how sure we are about the industry. */
  confidence: number;
  /** Other industries that also matched, best first. */
  alternatives: string[];
  style?: StyleId;
  mode?: 'light' | 'dark';
  /** Palette id or hex. */
  color?: string;
  want: string[];
  skip: string[];
  layout?: 'one-page' | 'multi-page';
  /** Words and phrases that were recognised, for showing the user what was understood. */
  matched: string[];
}

function normalize(text: string): string {
  return ` ${text
    .toLowerCase()
    .normalize('NFKD')
    .replace(new RegExp(`[${String.fromCharCode(0x300)}-${String.fromCharCode(0x36f)}]`, 'g'), '')
    .replace(/[^a-z0-9#&'+\- ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()} `;
}

function stem(word: string): string {
  if (word.length > 4 && word.endsWith('ies')) return word.slice(0, -3) + 'y';
  if (word.length > 4 && word.endsWith('es') && /(s|x|z|ch|sh)es$/.test(word)) return word.slice(0, -2);
  if (word.length > 3 && word.endsWith('s') && !word.endsWith('ss')) return word.slice(0, -1);
  return word;
}

/** True if a and b differ by at most one edit (insert, delete, replace or swap). */
function nearlyEqual(a: string, b: string): boolean {
  if (a === b) return true;
  const la = a.length;
  const lb = b.length;
  if (Math.abs(la - lb) > 1) return false;
  let i = 0;
  while (i < la && i < lb && a[i] === b[i]) i++;
  if (la === lb) {
    if (a.slice(i + 1) === b.slice(i + 1)) return true; // replace
    return a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2); // swap
  }
  return la > lb ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
}

class Text {
  readonly norm: string;
  readonly words: string[];
  readonly stems: string[];

  constructor(raw: string) {
    this.norm = normalize(raw);
    this.words = this.norm.trim().split(' ').filter(Boolean);
    this.stems = this.words.map(stem);
  }

  /** Position of the term in the word list, or -1. Phrases must match exactly; single words allow plural and one typo. */
  find(term: string): number {
    const t = normalize(term).trim();
    if (t.includes(' ') || t.includes('-')) {
      const variants = [t, t.replace(/-/g, ' '), t.replace(/[- ]/g, '')];
      for (const v of variants) {
        const at = this.norm.indexOf(` ${v} `);
        if (at >= 0) return this.norm.slice(0, at).trim().split(' ').filter(Boolean).length;
        const plural = this.norm.indexOf(` ${v}s `);
        if (plural >= 0) return this.norm.slice(0, plural).trim().split(' ').filter(Boolean).length;
      }
      return -1;
    }
    const ts = stem(t);
    for (let i = 0; i < this.words.length; i++) {
      if (this.words[i] === t || this.stems[i] === ts) return i;
    }
    if (t.length >= 8) {
      for (let i = 0; i < this.words.length; i++) {
        if (this.words[i]!.length >= 7 && nearlyEqual(this.stems[i]!, ts)) return i;
      }
    }
    return -1;
  }

  negatedAt(index: number): boolean {
    for (let i = Math.max(0, index - 2); i < index; i++) {
      if (NEGATIONS.includes(this.words[i]!)) return true;
    }
    return false;
  }
}

export function understand(description: string): Understanding {
  const text = new Text(description ?? '');
  const matched = new Set<string>();
  const result: Understanding = { confidence: 0, alternatives: [], want: [], skip: [], matched: [] };
  if (!text.words.length) return result;

  // Industry: longer phrases count more, earlier mentions count slightly more.
  const scores: { id: string; score: number }[] = [];
  for (const ind of INDUSTRIES) {
    let score = 0;
    for (const kw of ind.keywords) {
      const at = text.find(kw);
      if (at < 0 || text.negatedAt(at)) continue;
      const weight = kw.split(' ').length * 2 + (kw.length > 7 ? 1 : 0);
      score += weight + Math.max(0, 1 - at / 12);
      matched.add(kw);
    }
    // The general fallback only wins when nothing specific matched.
    if (ind.id === 'business') score *= 0.4;
    if (score > 0) scores.push({ id: ind.id, score });
  }
  scores.sort((a, b) => b.score - a.score);
  if (scores[0]) {
    result.industry = scores[0].id;
    const second = scores[1]?.score ?? 0;
    result.confidence = Math.min(1, (scores[0].score - second * 0.6) / 4);
    result.alternatives = scores.slice(1, 4).map((s) => s.id);
  }

  // Style
  let bestStyle: { id: StyleId; score: number } | undefined;
  for (const [id, words] of Object.entries(STYLE_WORDS) as [StyleId, string[]][]) {
    let score = 0;
    for (const w of words) {
      const at = text.find(w);
      if (at >= 0 && !text.negatedAt(at)) {
        score += w.includes(' ') ? 2 : 1;
        matched.add(w);
      }
    }
    if (score > 0 && (!bestStyle || score > bestStyle.score)) bestStyle = { id, score };
  }
  result.style = bestStyle?.id;

  // Mode
  for (const mode of ['dark', 'light'] as const) {
    for (const w of MODE_WORDS[mode]) {
      const at = text.find(w);
      if (at >= 0 && !text.negatedAt(at) && !result.mode) {
        result.mode = mode;
        matched.add(w);
      }
    }
  }

  // Colour: a hex code wins, otherwise the first colour word.
  const hexMatch = /#(?:[0-9a-f]{6}|[0-9a-f]{3})\b/i.exec(description ?? '');
  if (hexMatch && isHex(hexMatch[0])) result.color = normalizeHex(hexMatch[0]);
  else {
    let first = Infinity;
    for (const [word, palette] of Object.entries(COLOR_WORDS)) {
      const at = text.words.indexOf(word);
      if (at >= 0 && at < first && !text.negatedAt(at)) {
        // "black and white" style words are handled by mode, not colour.
        first = at;
        result.color = palette;
        matched.add(word);
      }
    }
  }

  // Sections wanted or explicitly not wanted
  for (const [type, words] of Object.entries(SECTION_WORDS)) {
    for (const w of words) {
      const at = text.find(w);
      if (at < 0) continue;
      matched.add(w);
      if (text.negatedAt(at)) {
        if (!result.skip.includes(type)) result.skip.push(type);
      } else if (!result.want.includes(type)) result.want.push(type);
      break;
    }
  }
  result.want = result.want.filter((t) => !result.skip.includes(t));

  // Layout
  for (const layout of ['multi-page', 'one-page'] as const) {
    if (!result.layout && LAYOUT_WORDS[layout].some((w) => text.find(w) >= 0)) result.layout = layout;
  }

  result.matched = [...matched];
  return result;
}

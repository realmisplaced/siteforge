/** Turns a small Theme description into a full, contrast-checked set of CSS variables. */
import { contrast, ensureContrast, hexToOklch, mix, normalizeHex, oklch, onColor } from '../color';
import type { StyleId, Theme } from '../spec';
import { FONTS, fontStack, fontsForTheme, getFontPair } from './fonts';

export interface StyleDef {
  id: StyleId;
  label: string;
  description: string;
  radius: number; // px, base radius
  headWeight: number;
  headTracking: string;
  headTransform: 'none' | 'uppercase';
  borderWidth: string;
  /** Preferred mode when the user did not choose. */
  mode: 'light' | 'dark';
  density: Theme['density'];
}

export const STYLES: Record<StyleId, StyleDef> = {
  minimal: { id: 'minimal', label: 'Minimal', description: 'Clean, calm, lots of white space', radius: 10, headWeight: 600, headTracking: '-0.025em', headTransform: 'none', borderWidth: '1px', mode: 'light', density: 'airy' },
  bold: { id: 'bold', label: 'Bold', description: 'Big type, strong colour, confident', radius: 16, headWeight: 800, headTracking: '-0.04em', headTransform: 'none', borderWidth: '1px', mode: 'light', density: 'normal' },
  elegant: { id: 'elegant', label: 'Elegant', description: 'Refined serif headlines, fine lines', radius: 2, headWeight: 500, headTracking: '-0.015em', headTransform: 'none', borderWidth: '1px', mode: 'light', density: 'airy' },
  playful: { id: 'playful', label: 'Playful', description: 'Round, friendly and colourful', radius: 22, headWeight: 700, headTracking: '-0.03em', headTransform: 'none', borderWidth: '2px', mode: 'light', density: 'normal' },
  corporate: { id: 'corporate', label: 'Professional', description: 'Trustworthy and structured', radius: 6, headWeight: 700, headTracking: '-0.025em', headTransform: 'none', borderWidth: '1px', mode: 'light', density: 'normal' },
  tech: { id: 'tech', label: 'Dark tech', description: 'Dark, glowing, futuristic', radius: 12, headWeight: 600, headTracking: '-0.035em', headTransform: 'none', borderWidth: '1px', mode: 'dark', density: 'normal' },
  editorial: { id: 'editorial', label: 'Editorial', description: 'Magazine look with large serif type', radius: 0, headWeight: 500, headTracking: '-0.03em', headTransform: 'none', borderWidth: '1px', mode: 'light', density: 'airy' },
  brutalist: { id: 'brutalist', label: 'Brutalist', description: 'Raw, hard edges, thick borders', radius: 0, headWeight: 800, headTracking: '-0.03em', headTransform: 'uppercase', borderWidth: '2px', mode: 'light', density: 'compact' },
};

export interface Palette {
  id: string;
  label: string;
  brand: string;
  accent: string;
  moods: string[];
}

export const PALETTES: Palette[] = [
  { id: 'indigo', label: 'Indigo', brand: '#4f46e5', accent: '#f59e0b', moods: ['modern', 'tech', 'trust'] },
  { id: 'royal', label: 'Royal blue', brand: '#2563eb', accent: '#f97316', moods: ['trust', 'corporate', 'modern'] },
  { id: 'navy', label: 'Navy', brand: '#1e3a8a', accent: '#d4a017', moods: ['trust', 'corporate', 'serious'] },
  { id: 'sky', label: 'Sky', brand: '#0284c7', accent: '#facc15', moods: ['fresh', 'friendly', 'health'] },
  { id: 'cyan', label: 'Cyan', brand: '#0891b2', accent: '#f43f5e', moods: ['fresh', 'tech', 'modern'] },
  { id: 'teal', label: 'Teal', brand: '#0d9488', accent: '#fb923c', moods: ['calm', 'health', 'fresh'] },
  { id: 'emerald', label: 'Emerald', brand: '#059669', accent: '#fbbf24', moods: ['nature', 'health', 'fresh'] },
  { id: 'forest', label: 'Forest', brand: '#166534', accent: '#ca8a04', moods: ['nature', 'serious', 'warm'] },
  { id: 'sage', label: 'Sage', brand: '#5f7f67', accent: '#c2703d', moods: ['calm', 'nature', 'elegant'] },
  { id: 'olive', label: 'Olive', brand: '#6b7a2a', accent: '#b45309', moods: ['nature', 'warm', 'food'] },
  { id: 'lime', label: 'Lime', brand: '#65a30d', accent: '#7c3aed', moods: ['energy', 'playful', 'fresh'] },
  { id: 'sun', label: 'Sunshine', brand: '#eab308', accent: '#1d4ed8', moods: ['energy', 'playful', 'friendly'] },
  { id: 'amber', label: 'Amber', brand: '#d97706', accent: '#0f766e', moods: ['warm', 'food', 'friendly'] },
  { id: 'orange', label: 'Orange', brand: '#ea580c', accent: '#0e7490', moods: ['energy', 'warm', 'bold'] },
  { id: 'terracotta', label: 'Terracotta', brand: '#c2552d', accent: '#3f6b5a', moods: ['warm', 'food', 'craft'] },
  { id: 'rust', label: 'Rust', brand: '#9a3412', accent: '#a16207', moods: ['warm', 'craft', 'serious'] },
  { id: 'red', label: 'Red', brand: '#dc2626', accent: '#1f2937', moods: ['energy', 'bold', 'food'] },
  { id: 'crimson', label: 'Crimson', brand: '#be123c', accent: '#d4a017', moods: ['bold', 'elegant', 'luxury'] },
  { id: 'wine', label: 'Wine', brand: '#7f1d3f', accent: '#c9a227', moods: ['luxury', 'elegant', 'food'] },
  { id: 'rose', label: 'Rose', brand: '#e11d48', accent: '#7c3aed', moods: ['bold', 'playful', 'beauty'] },
  { id: 'blush', label: 'Blush', brand: '#d6617f', accent: '#8a6f4d', moods: ['beauty', 'soft', 'elegant'] },
  { id: 'pink', label: 'Pink', brand: '#db2777', accent: '#0ea5e9', moods: ['playful', 'beauty', 'bold'] },
  { id: 'fuchsia', label: 'Fuchsia', brand: '#c026d3', accent: '#facc15', moods: ['playful', 'creative', 'bold'] },
  { id: 'purple', label: 'Purple', brand: '#7c3aed', accent: '#f472b6', moods: ['creative', 'modern', 'tech'] },
  { id: 'violet', label: 'Deep violet', brand: '#5b21b6', accent: '#f59e0b', moods: ['creative', 'luxury', 'modern'] },
  { id: 'plum', label: 'Plum', brand: '#6d2e63', accent: '#c58b2a', moods: ['luxury', 'elegant', 'beauty'] },
  { id: 'gold', label: 'Gold', brand: '#a47a1e', accent: '#1f2937', moods: ['luxury', 'elegant', 'serious'] },
  { id: 'bronze', label: 'Bronze', brand: '#8a5a2b', accent: '#2f5d50', moods: ['craft', 'warm', 'elegant'] },
  { id: 'coffee', label: 'Coffee', brand: '#6f4e37', accent: '#c2703d', moods: ['warm', 'food', 'craft'] },
  { id: 'sand', label: 'Sand', brand: '#a8845a', accent: '#3f5f6b', moods: ['calm', 'elegant', 'soft'] },
  { id: 'slate', label: 'Slate', brand: '#334155', accent: '#0ea5e9', moods: ['serious', 'corporate', 'minimal'] },
  { id: 'graphite', label: 'Graphite', brand: '#18181b', accent: '#e11d48', moods: ['minimal', 'luxury', 'serious'] },
  { id: 'steel', label: 'Steel', brand: '#475569', accent: '#f97316', moods: ['craft', 'corporate', 'serious'] },
  { id: 'ocean', label: 'Ocean', brand: '#0f5e7a', accent: '#f2a03d', moods: ['calm', 'trust', 'travel'] },
  { id: 'mint', label: 'Mint', brand: '#10b981', accent: '#6366f1', moods: ['fresh', 'tech', 'health'] },
  { id: 'electric', label: 'Electric', brand: '#3b82f6', accent: '#a855f7', moods: ['tech', 'energy', 'modern'] },
  { id: 'neon', label: 'Neon green', brand: '#22c55e', accent: '#06b6d4', moods: ['tech', 'energy', 'gaming'] },
  { id: 'magenta', label: 'Magenta', brand: '#d946ef', accent: '#22d3ee', moods: ['gaming', 'creative', 'energy'] },
  { id: 'coral', label: 'Coral', brand: '#f0644b', accent: '#2a7f86', moods: ['friendly', 'warm', 'travel'] },
  { id: 'lavender', label: 'Lavender', brand: '#8b7fd1', accent: '#e58fb0', moods: ['soft', 'calm', 'beauty'] },
];

export function getPalette(id: string): Palette | undefined {
  return PALETTES.find((p) => p.id === id);
}

export interface Tokens {
  bg: string;
  soft: string;
  card: string;
  text: string;
  muted: string;
  border: string;
  brand: string;
  onBrand: string;
  link: string;
  tint: string;
  accent: string;
  ink: string;
  onInk: string;
  inkMuted: string;
  inkCard: string;
  inkBorder: string;
  inkLink: string;
  brandMuted: string;
  brandCard: string;
  brandBorder: string;
  brandBtnFg: string;
}

export function buildTokens(theme: Theme, mode: 'light' | 'dark'): Tokens {
  const brandIn = normalizeHex(theme.brand);
  const { h, c } = hexToOklch(brandIn);
  // Neutrals carry a hint of the brand hue; greys stay grey.
  const nc = Math.min(c, 0.02) * 0.6;
  const light = mode === 'light';

  const bg = light ? oklch(0.992, nc * 0.4, h) : oklch(0.155, nc, h);
  const soft = light ? oklch(0.965, nc * 0.8, h) : oklch(0.195, nc, h);
  const card = light ? '#ffffff' : oklch(0.225, nc, h);
  const text = light ? oklch(0.2, nc * 1.5, h) : oklch(0.965, nc * 0.5, h);
  const muted = ensureContrast(light ? oklch(0.46, nc * 1.5, h) : oklch(0.76, nc, h), soft, 4.6);
  const border = light ? oklch(0.9, nc, h) : oklch(0.31, nc, h);
  // The brand must stay visible as a button on the page background.
  let brand = ensureContrast(brandIn, bg, 1.7);
  const onBrand = onColor(brand);
  // Mid-tone colours where neither white nor black text is readable get nudged until one is.
  brand = ensureContrast(brand, onBrand, 4.6);
  const link = ensureContrast(brand, light ? soft : card, 4.6);
  const tint = light ? oklch(0.955, Math.min(c, 0.04), h) : oklch(0.26, Math.min(c, 0.05), h);
  const accent = normalizeHex(theme.accent ?? brandIn);

  // "Invert" tone: a dark band on light sites, a lifted band on dark sites.
  const ink = light ? oklch(0.17, Math.max(nc, 0.012), h) : oklch(0.25, nc, h);
  const onInk = oklch(0.97, nc * 0.5, h);
  const inkMuted = ensureContrast(oklch(0.78, nc, h), ink, 4.6);
  const inkCard = light ? oklch(0.225, Math.max(nc, 0.012), h) : oklch(0.3, nc, h);
  const inkBorder = light ? oklch(0.32, nc, h) : oklch(0.38, nc, h);
  const inkLink = ensureContrast(brand, inkCard, 4.6);

  // "Brand" tone: brand-coloured band.
  const away = onBrand === '#ffffff' ? '#000000' : '#ffffff';
  const brandCard = mix(brand, away, 0.12);
  const brandMuted = ensureContrast(mix(onBrand, brand, 0.18), brandCard, 4.6);
  const brandBorder = mix(brand, onBrand, 0.22);
  const brandBtnFg = ensureContrast(brand, onBrand, 4.6);

  return {
    bg, soft, card, text, muted, border, brand, onBrand, link, tint, accent,
    ink, onInk, inkMuted, inkCard, inkBorder, inkLink,
    brandMuted, brandCard, brandBorder, brandBtnFg,
  };
}

function tokenCss(t: Tokens): string {
  return [
    `--c-bg:${t.bg}`, `--c-soft:${t.soft}`, `--c-card:${t.card}`, `--c-text:${t.text}`,
    `--c-muted:${t.muted}`, `--c-border:${t.border}`, `--c-brand:${t.brand}`,
    `--c-on-brand:${t.onBrand}`, `--c-link:${t.link}`, `--c-tint:${t.tint}`, `--c-accent:${t.accent}`,
    `--c-ink:${t.ink}`, `--c-on-ink:${t.onInk}`, `--c-ink-muted:${t.inkMuted}`,
    `--c-ink-card:${t.inkCard}`, `--c-ink-border:${t.inkBorder}`, `--c-ink-link:${t.inkLink}`,
    `--c-brand-muted:${t.brandMuted}`, `--c-brand-card:${t.brandCard}`,
    `--c-brand-border:${t.brandBorder}`, `--c-brand-btn-fg:${t.brandBtnFg}`,
  ].join(';');
}

const RADIUS: Record<Exclude<Theme['radius'], 'auto'>, number> = {
  none: 0,
  small: 4,
  medium: 10,
  large: 18,
  pill: 26,
};

const DENSITY: Record<Theme['density'], string> = {
  compact: 'clamp(3rem, 6vw, 4.5rem)',
  normal: 'clamp(4rem, 8vw, 6.5rem)',
  airy: 'clamp(5rem, 10vw, 8.5rem)',
};

/** CSS for fonts + all theme variables. */
export function themeCss(theme: Theme, fontUrlPrefix: string): string {
  const style = STYLES[theme.style] ?? STYLES.minimal;
  const pair = getFontPair(theme.fontPair);
  const fonts = fontsForTheme(theme.fontPair, theme.style);
  const radius = theme.radius === 'auto' ? style.radius : RADIUS[theme.radius];
  const btnRadius = theme.radius === 'pill' || style.id === 'playful' ? 999 : radius;

  const faces = fonts
    .map(
      (f) =>
        `@font-face{font-family:"${f.family}";font-style:normal;font-display:swap;font-weight:${f.weights};src:url("${fontUrlPrefix}${f.id}.woff2") format("woff2")}`,
    )
    .join('\n');

  const base = [
    `--font-head:${fontStack(pair.head)}`,
    `--font-body:${fontStack(pair.body)}`,
    `--font-mono:${FONTS['jetbrains-mono'] && fonts.some((f) => f.id === 'jetbrains-mono') ? fontStack('jetbrains-mono') : 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'}`,
    `--radius:${radius}px`,
    `--radius-lg:${Math.round(radius * 1.6)}px`,
    `--radius-sm:${Math.round(radius * 0.6)}px`,
    `--radius-btn:${btnRadius}px`,
    `--head-weight:${style.headWeight}`,
    `--head-tracking:${style.headTracking}`,
    `--head-transform:${style.headTransform}`,
    `--border-w:${style.borderWidth}`,
    `--section-y:${DENSITY[theme.density]}`,
  ].join(';');

  const lightVars = tokenCss(buildTokens(theme, 'light'));
  const darkVars = tokenCss(buildTokens(theme, 'dark'));
  let modeCss: string;
  if (theme.mode === 'dark') modeCss = `:root{color-scheme:dark;${darkVars}}`;
  else if (theme.mode === 'auto')
    modeCss = `:root{color-scheme:light dark;${lightVars}}\n@media (prefers-color-scheme:dark){:root{${darkVars}}}`;
  else modeCss = `:root{color-scheme:light;${lightVars}}`;

  return `${faces}\n:root{${base}}\n${modeCss}\n`;
}

export interface ContrastIssue {
  pair: string;
  ratio: number;
  needed: number;
}

/** Checks every text/background pair the stylesheet uses. Empty list = all good. */
export function checkThemeContrast(theme: Theme): ContrastIssue[] {
  const issues: ContrastIssue[] = [];
  const modes: ('light' | 'dark')[] = theme.mode === 'auto' ? ['light', 'dark'] : [theme.mode];
  for (const mode of modes) {
    const t = buildTokens(theme, mode);
    const pairs: [string, string, string, number][] = [
      ['text on background', t.text, t.bg, 7],
      ['text on soft background', t.text, t.soft, 7],
      ['text on card', t.text, t.card, 7],
      ['muted text on background', t.muted, t.bg, 4.5],
      ['muted text on soft background', t.muted, t.soft, 4.5],
      ['muted text on card', t.muted, t.card, 4.5],
      ['link on background', t.link, t.bg, 4.5],
      ['link on card', t.link, t.card, 4.5],
      ['button text on brand', t.onBrand, t.brand, 4.5],
      ['text on dark band', t.onInk, t.ink, 7],
      ['muted text on dark band', t.inkMuted, t.inkCard, 4.5],
      ['link on dark band', t.inkLink, t.inkCard, 4.5],
      ['muted text on brand band', t.brandMuted, t.brandCard, 4.5],
      ['button text on brand band', t.brandBtnFg, t.onBrand, 4.5],
    ];
    for (const [pair, fg, bgc, needed] of pairs) {
      const ratio = contrast(fg, bgc);
      if (ratio < needed) issues.push({ pair: `${pair} (${mode})`, ratio: Math.round(ratio * 100) / 100, needed });
    }
  }
  return issues;
}

export { FONTS, FONT_PAIRS, fontsForTheme, getFontPair, pairsForStyle } from './fonts';

/** Bundled open-licence fonts (all SIL OFL) and curated pairings. */
import type { StyleId } from '../spec';

export interface FontDef {
  id: string;
  family: string;
  /** npm package holding the woff2 file. */
  pkg: string;
  file: string;
  weights: string; // CSS font-weight range
  fallback: string;
}

const SANS = 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
const SERIF = 'ui-serif, Georgia, Cambria, "Times New Roman", serif';
const MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

function font(id: string, family: string, weights: string, fallback: string): FontDef {
  return {
    id,
    family,
    pkg: `@fontsource-variable/${id}`,
    file: `files/${id}-latin-wght-normal.woff2`,
    weights,
    fallback,
  };
}

export const FONTS: Record<string, FontDef> = {
  inter: font('inter', 'Inter Variable', '100 900', SANS),
  manrope: font('manrope', 'Manrope Variable', '200 800', SANS),
  'space-grotesk': font('space-grotesk', 'Space Grotesk Variable', '300 700', SANS),
  'dm-sans': font('dm-sans', 'DM Sans Variable', '100 1000', SANS),
  'plus-jakarta-sans': font('plus-jakarta-sans', 'Plus Jakarta Sans Variable', '200 800', SANS),
  outfit: font('outfit', 'Outfit Variable', '100 900', SANS),
  sora: font('sora', 'Sora Variable', '100 800', SANS),
  'bricolage-grotesque': font('bricolage-grotesque', 'Bricolage Grotesque Variable', '200 800', SANS),
  fraunces: font('fraunces', 'Fraunces Variable', '100 900', SERIF),
  'playfair-display': font('playfair-display', 'Playfair Display Variable', '400 900', SERIF),
  lora: font('lora', 'Lora Variable', '400 700', SERIF),
  'jetbrains-mono': font('jetbrains-mono', 'JetBrains Mono Variable', '100 800', MONO),
};

export interface FontPair {
  id: string;
  label: string;
  head: string;
  body: string;
  /** Styles this pairing suits best. */
  styles: StyleId[];
}

export const FONT_PAIRS: FontPair[] = [
  { id: 'inter', label: 'Inter', head: 'inter', body: 'inter', styles: ['minimal', 'corporate', 'tech'] },
  { id: 'manrope', label: 'Manrope', head: 'manrope', body: 'manrope', styles: ['minimal', 'corporate', 'bold'] },
  { id: 'jakarta', label: 'Plus Jakarta Sans', head: 'plus-jakarta-sans', body: 'plus-jakarta-sans', styles: ['bold', 'playful', 'corporate'] },
  { id: 'grotesk-inter', label: 'Space Grotesk + Inter', head: 'space-grotesk', body: 'inter', styles: ['tech', 'bold', 'brutalist'] },
  { id: 'sora-inter', label: 'Sora + Inter', head: 'sora', body: 'inter', styles: ['tech', 'bold', 'corporate'] },
  { id: 'outfit-dm', label: 'Outfit + DM Sans', head: 'outfit', body: 'dm-sans', styles: ['playful', 'minimal', 'bold'] },
  { id: 'bricolage-dm', label: 'Bricolage Grotesque + DM Sans', head: 'bricolage-grotesque', body: 'dm-sans', styles: ['playful', 'bold', 'brutalist', 'editorial'] },
  { id: 'fraunces-inter', label: 'Fraunces + Inter', head: 'fraunces', body: 'inter', styles: ['elegant', 'editorial', 'playful'] },
  { id: 'fraunces-dm', label: 'Fraunces + DM Sans', head: 'fraunces', body: 'dm-sans', styles: ['elegant', 'editorial'] },
  { id: 'playfair-inter', label: 'Playfair Display + Inter', head: 'playfair-display', body: 'inter', styles: ['elegant', 'editorial'] },
  { id: 'playfair-lora', label: 'Playfair Display + Lora', head: 'playfair-display', body: 'lora', styles: ['elegant', 'editorial'] },
  { id: 'lora-manrope', label: 'Lora + Manrope', head: 'lora', body: 'manrope', styles: ['elegant', 'editorial', 'corporate'] },
  { id: 'dm-sans', label: 'DM Sans', head: 'dm-sans', body: 'dm-sans', styles: ['minimal', 'playful', 'corporate'] },
  { id: 'grotesk-mono', label: 'Space Grotesk + JetBrains Mono accents', head: 'space-grotesk', body: 'space-grotesk', styles: ['tech', 'brutalist'] },
];

export function getFontPair(id: string): FontPair {
  return FONT_PAIRS.find((p) => p.id === id) ?? FONT_PAIRS[0]!;
}

export function pairsForStyle(style: StyleId): FontPair[] {
  const list = FONT_PAIRS.filter((p) => p.styles.includes(style));
  return list.length ? list : FONT_PAIRS;
}

/** Fonts a site needs: heading, body, and mono for styles that use it. */
export function fontsForTheme(pairId: string, style: StyleId): FontDef[] {
  const pair = getFontPair(pairId);
  const ids = new Set([pair.head, pair.body]);
  if (style === 'tech' || style === 'brutalist') ids.add('jetbrains-mono');
  return [...ids].map((id) => FONTS[id]!).filter(Boolean);
}

export function fontStack(id: string): string {
  const f = FONTS[id] ?? FONTS.inter!;
  return `"${f.family}", ${f.fallback}`;
}

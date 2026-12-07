/** Loads bundled fonts and icons from their npm packages, and draws placeholder images. */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { hexToOklch, oklch } from '../color';
import { Rng } from '../rng';
import type { FontDef } from '../themes/fonts';

const require = createRequire(import.meta.url);
const pkgDirs = new Map<string, string>();

function pkgDir(name: string): string {
  let dir = pkgDirs.get(name);
  if (!dir) {
    dir = dirname(require.resolve(`${name}/package.json`));
    pkgDirs.set(name, dir);
  }
  return dir;
}

const fontCache = new Map<string, Uint8Array>();

export function readFont(font: FontDef): Uint8Array {
  let data = fontCache.get(font.id);
  if (!data) {
    data = readFileSync(join(pkgDir(font.pkg), font.file));
    fontCache.set(font.id, data);
  }
  return data;
}

const iconCache = new Map<string, string | null>();

/** Inner markup (paths) of a Lucide icon, or null if there is no icon with that name. */
export function iconBody(name: string): string | null {
  if (!/^[a-z0-9-]{1,40}$/.test(name)) return null;
  if (iconCache.has(name)) return iconCache.get(name)!;
  let body: string | null = null;
  try {
    const svg = readFileSync(join(pkgDir('lucide-static'), 'icons', `${name}.svg`), 'utf8');
    const match = /<svg[^>]*>([\s\S]*)<\/svg>/.exec(svg);
    body = match ? match[1]!.replace(/\s*\n\s*/g, '').trim() : null;
  } catch {
    body = null;
  }
  iconCache.set(name, body);
  return body;
}

export function iconSvg(name: string, cls = ''): string {
  const body = iconBody(name) ?? iconBody('circle') ?? '';
  return `<svg class="icon${cls ? ` ${cls}` : ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;
}

const RATIOS: Record<string, [number, number]> = {
  '1x1': [1000, 1000],
  '4x3': [1200, 900],
  '3x2': [1200, 800],
  '16x9': [1600, 900],
  '3x4': [900, 1200],
  '4x5': [1000, 1250],
  '21x9': [2100, 900],
};

export function ratioSize(ratio: string): [number, number] {
  return RATIOS[ratio] ?? RATIOS['4x3']!;
}

/**
 * A soft abstract gradient in the site's colours, used wherever the user has
 * not added a photo yet. Deterministic for a given key.
 */
export function placeholderSvg(brand: string, accent: string, key: string, ratio: string): string {
  const [w, h] = ratioSize(ratio);
  const rng = new Rng(key);
  const b = hexToOklch(brand);
  const a = hexToOklch(accent);
  const hue = (base: number, spread: number) => (base + (rng.next() - 0.5) * spread + 360) % 360;
  const c = Math.max(0.05, Math.min(0.16, b.c));
  const from = oklch(0.7 + rng.next() * 0.12, c * 0.8, hue(b.h, 30));
  const to = oklch(0.42 + rng.next() * 0.12, c, hue(b.h, 50));
  const blobs = [
    { fill: oklch(0.82, c * 0.9, hue(b.h, 70)), o: 0.75 },
    { fill: oklch(0.6, Math.max(0.08, a.c * 0.8), hue(a.h, 30)), o: 0.55 },
    { fill: oklch(0.36, c, hue(b.h, 40)), o: 0.6 },
    { fill: oklch(0.9, c * 0.5, hue(b.h, 90)), o: 0.5 },
  ]
    .map((blob) => {
      const cx = Math.round(rng.next() * w);
      const cy = Math.round(rng.next() * h);
      const r = Math.round((0.22 + rng.next() * 0.25) * Math.max(w, h));
      return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${blob.fill}" opacity="${blob.o}"/>`;
    })
    .join('');
  const angle = rng.int(0, 3);
  const dir = [`x1="0" y1="0" x2="1" y2="1"`, `x1="1" y1="0" x2="0" y2="1"`, `x1="0" y1="0" x2="0" y2="1"`, `x1="0" y1="1" x2="1" y2="0"`][angle];
  const blur = Math.round(Math.max(w, h) * 0.09);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="g" ${dir}><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient><filter id="b" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${blur}"/></filter><clipPath id="c"><rect width="${w}" height="${h}"/></clipPath></defs><rect width="${w}" height="${h}" fill="url(#g)"/><g clip-path="url(#c)"><g filter="url(#b)">${blobs}</g></g></svg>`;
}

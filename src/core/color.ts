/** Colour maths: hex <-> OKLCH, WCAG contrast, and contrast-safe adjustments. */

export interface Oklch {
  l: number; // 0..1
  c: number; // 0..~0.4
  h: number; // degrees
}

export function isHex(value: unknown): value is string {
  return typeof value === 'string' && /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(value);
}

export function normalizeHex(value: string, fallback = '#4f46e5'): string {
  if (!isHex(value)) return fallback;
  let h = value.slice(1).toLowerCase();
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  return `#${h}`;
}

function hexToRgb(hex: string): [number, number, number] {
  const h = normalizeHex(hex).slice(1);
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as [number, number, number];
}

const toLinear = (v: number) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
const toGamma = (v: number) => (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055);

export function hexToOklch(hex: string): Oklch {
  const [r, g, b] = hexToRgb(hex).map(toLinear) as [number, number, number];
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const c = Math.sqrt(A * A + B * B);
  let h = (Math.atan2(B, A) * 180) / Math.PI;
  if (h < 0) h += 360;
  return { l: L, c, h: c < 0.0001 ? 0 : h };
}

function oklchToLinearRgb({ l: L, c, h }: Oklch): [number, number, number] {
  const hr = (h * Math.PI) / 180;
  const A = c * Math.cos(hr);
  const B = c * Math.sin(hr);
  const l = Math.pow(L + 0.3963377774 * A + 0.2158037573 * B, 3);
  const m = Math.pow(L - 0.1055613458 * A - 0.0638541728 * B, 3);
  const s = Math.pow(L - 0.0894841775 * A - 1.291485548 * B, 3);
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

const inGamut = (rgb: number[]) => rgb.every((v) => v >= -0.0005 && v <= 1.0005);

/** Convert to hex, lowering chroma until the colour fits in sRGB. */
export function oklchToHex(color: Oklch): string {
  const l = Math.min(1, Math.max(0, color.l));
  let c = Math.max(0, color.c);
  let rgb = oklchToLinearRgb({ l, c, h: color.h });
  let guard = 0;
  while (!inGamut(rgb) && guard++ < 60) {
    c *= 0.94;
    rgb = oklchToLinearRgb({ l, c, h: color.h });
  }
  return (
    '#' +
    rgb
      .map((v) => {
        const n = Math.round(Math.min(1, Math.max(0, toGamma(Math.min(1, Math.max(0, v))))) * 255);
        return n.toString(16).padStart(2, '0');
      })
      .join('')
  );
}

export function oklch(l: number, c: number, h: number): string {
  return oklchToHex({ l, c, h });
}

export function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map(toLinear) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG 2 contrast ratio, 1..21. */
export function contrast(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** Best readable text colour (near-white or near-black) on a background. */
export function onColor(bg: string, light = '#ffffff', dark = '#0b0b0f'): string {
  return contrast(bg, light) >= contrast(bg, dark) ? light : dark;
}

/**
 * Move the colour's lightness away from the background until it reaches the
 * wanted contrast ratio. Keeps hue, keeps as much chroma as fits.
 */
export function ensureContrast(color: string, bg: string, ratio = 4.5): string {
  if (contrast(color, bg) >= ratio) return normalizeHex(color);
  const base = hexToOklch(color);
  const darker = luminance(bg) > 0.4;
  let best = normalizeHex(color);
  for (let i = 1; i <= 50; i++) {
    const l = darker ? base.l - i * 0.02 : base.l + i * 0.02;
    if (l < 0 || l > 1) break;
    best = oklchToHex({ ...base, l });
    if (contrast(best, bg) >= ratio) return best;
  }
  return darker ? '#000000' : '#ffffff';
}

/** Mix two hex colours in sRGB; t = share of `b`. */
export function mix(a: string, b: string, t: number): string {
  const ra = hexToRgb(a);
  const rb = hexToRgb(b);
  return (
    '#' +
    ra
      .map((v, i) =>
        Math.round((v + (rb[i]! - v) * t) * 255)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
}

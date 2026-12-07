/**
 * Safe HTML building. Every value interpolated into an `html` template is
 * escaped unless it is already a `Safe` instance. This is the single place
 * where untrusted text becomes markup, so generated sites cannot contain
 * injected tags or attributes.
 */

export class Safe {
  constructor(public readonly value: string) {}
  toString(): string {
    return this.value;
  }
}

const ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
  '`': '&#96;',
};

export function esc(value: unknown): string {
  if (value === null || value === undefined || value === false) return '';
  return String(value).replace(/[&<>"'`]/g, (c) => ESCAPES[c]!);
}

function toHtml(value: unknown): string {
  if (value === null || value === undefined || value === false || value === true) return '';
  if (value instanceof Safe) return value.value;
  if (Array.isArray(value)) return value.map(toHtml).join('');
  return esc(value);
}

export function html(strings: TemplateStringsArray, ...values: unknown[]): Safe {
  let out = strings[0] ?? '';
  for (let i = 0; i < values.length; i++) {
    out += toHtml(values[i]) + (strings[i + 1] ?? '');
  }
  return new Safe(out);
}

/** Mark a string as trusted markup. Only use for markup built by Siteforge itself. */
export function raw(value: string): Safe {
  return new Safe(value);
}

export const empty = new Safe('');

// Built with character codes so this file contains no invisible characters.
const ch = String.fromCharCode;
const CONTROL_CHARS = new RegExp(`[${ch(0)}-${ch(0x20)}${ch(0x7f)}-${ch(0x9f)}${ch(0x200b)}-${ch(0x200f)}${ch(0x2028)}${ch(0x2029)}${ch(0xfeff)}]`, 'g');
const COMBINING_MARKS = new RegExp(`[${ch(0x300)}-${ch(0x36f)}]`, 'g');
const LINE_SEPARATORS = new RegExp(`[${ch(0x2028)}${ch(0x2029)}]`, 'g');

const ALLOWED_SCHEMES = new Set(['https:', 'mailto:', 'tel:']);

/**
 * Returns the URL if it is safe to place in href/src, otherwise '#'.
 * Allowed: relative URLs, in-page anchors, https:, mailto:, tel:.
 */
export function safeUrl(input: unknown): string {
  if (typeof input !== 'string') return '#';
  // Remove control characters and whitespace that browsers ignore inside schemes.
  const url = input.trim().replace(CONTROL_CHARS, (c) => (c === ' ' ? '%20' : ''));
  if (url === '') return '#';
  if (url.startsWith('//') || url.startsWith('\\')) return '#';
  const scheme = /^([a-zA-Z][a-zA-Z0-9+.-]*:)/.exec(url);
  if (scheme) {
    return ALLOWED_SCHEMES.has(scheme[1]!.toLowerCase()) ? url : '#';
  }
  return url;
}

/** True if the URL points to another website. */
export function isExternal(url: string): boolean {
  return /^https:/i.test(url);
}

/** Turn any text into a safe URL / id fragment. */
export function slugify(text: string): string {
  return (
    text
      .normalize('NFKD')
      .replace(COMBINING_MARKS, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'page'
  );
}

/** Plain text paragraphs (blank-line separated) to <p> elements. */
export function paragraphs(text: unknown, className = ''): Safe {
  const parts = String(text ?? '')
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
  const cls = className ? raw(` class="${esc(className)}"`) : empty;
  return html`${parts.map((p) => html`<p${cls}>${p}</p>`)}`;
}

/** Serialize data for a JSON-LD block so it can never close the script tag. */
export function jsonLd(data: unknown): Safe {
  const json = JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(LINE_SEPARATORS, (c) => '\\u' + c.charCodeAt(0).toString(16));
  return raw(`<script type="application/ld+json">${json}</script>`);
}

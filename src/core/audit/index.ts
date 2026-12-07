/**
 * Checks a rendered site before it is published. Errors block publishing;
 * warnings and tips are shown to the user in plain language.
 */
import type { OutFile } from '../render';
import type { SiteSpec } from '../spec';
import { checkThemeContrast } from '../themes';

export interface AuditIssue {
  level: 'error' | 'warning' | 'tip';
  area: 'security' | 'accessibility' | 'seo' | 'content';
  code: string;
  /** Plain-language explanation. */
  message: string;
  /** File the problem is in, when it is tied to one. */
  file?: string;
}

interface Tag {
  name: string;
  attrs: Map<string, string>;
  raw: string;
}

function parseTags(htmlText: string): Tag[] {
  const tags: Tag[] = [];
  const tagRe = /<([a-zA-Z][a-zA-Z0-9-]*)((?:\s+[^\s"'<>\/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?)*)\s*\/?>/g;
  let m: RegExpExecArray | null;
  while ((m = tagRe.exec(htmlText))) {
    const attrs = new Map<string, string>();
    const attrRe = /([^\s"'<>\/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
    let a: RegExpExecArray | null;
    while ((a = attrRe.exec(m[2] ?? ''))) attrs.set(a[1]!.toLowerCase(), decode(a[2] ?? a[3] ?? a[4] ?? ''));
    tags.push({ name: m[1]!.toLowerCase(), attrs, raw: m[0] });
  }
  return tags;
}

const isRemote = (url: string) => /^(?:[a-z][a-z0-9+.-]*:)?\/\//i.test(url.trim());
const decode = (s: string) => s.replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n))).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16))).replace(/&colon;/gi, ':').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const badScheme = (url: string) => /^\s*(?:javascript|data|vbscript|file|blob)\s*:/i.test(decode(url).replace(/[\u0000- ]/g, ''));

export function auditHtml(file: string, htmlText: string): AuditIssue[] {
  const issues: AuditIssue[] = [];
  const add = (level: AuditIssue['level'], area: AuditIssue['area'], code: string, message: string) =>
    issues.push({ level, area, code, message, file });
  const tags = parseTags(htmlText);
  let h1 = 0;
  let hasCsp = false;
  let hasDescription = false;
  let hasViewport = false;

  for (const tag of tags) {
    const { name, attrs } = tag;
    for (const attr of attrs.keys()) {
      if (/^on[a-z]+$/.test(attr)) add('error', 'security', 'inline-handler', `An element has an inline script handler (${attr}), which is not allowed.`);
    }
    if (attrs.has('style')) add('error', 'security', 'inline-style', 'An element uses an inline style, which the security policy blocks.');
    if (name === 'style') add('error', 'security', 'style-tag', 'The page contains an inline style block.');
    if (name === 'script') {
      const type = (attrs.get('type') ?? '').toLowerCase();
      const src = attrs.get('src');
      if (type === 'application/ld+json') {
        // Data block, not executed.
      } else if (!src) add('error', 'security', 'inline-script', 'The page contains an inline script.');
      else if (isRemote(src)) add('error', 'security', 'remote-script', `A script is loaded from another website (${src}).`);
    }
    if (['iframe', 'object', 'embed', 'base', 'applet'].includes(name)) add('error', 'security', 'embed', `The page contains a <${name}> element, which is not allowed.`);
    for (const key of ['href', 'src', 'action', 'formaction', 'poster', 'srcset']) {
      const value = attrs.get(key);
      if (value === undefined) continue;
      if (badScheme(value)) add('error', 'security', 'unsafe-url', `A link or file address uses an unsafe scheme (${value.slice(0, 40)}).`);
      if (key !== 'href' || name === 'link') {
        if (isRemote(value) && !(name === 'link' && attrs.get('rel') === 'canonical')) add('error', 'security', 'remote-resource', `A file is loaded from another website (${value.slice(0, 60)}).`);
      }
    }
    if (name === 'a') {
      const href = attrs.get('href') ?? '';
      if (/^http:/i.test(href)) add('error', 'security', 'insecure-link', `A link uses http instead of https (${href.slice(0, 60)}).`);
      if (attrs.get('target') === '_blank' && !/\bnoopener\b/.test(attrs.get('rel') ?? '')) add('error', 'security', 'noopener', 'A link opens a new tab without rel="noopener".');
    }
    if (name === 'img') {
      if (!attrs.has('alt')) add('error', 'accessibility', 'img-alt', 'An image has no description for screen readers.');
      if (!attrs.has('width') || !attrs.has('height')) add('warning', 'seo', 'img-size', 'An image has no width and height, which can make the page jump while loading.');
    }
    if (name === 'h1') h1++;
    if (name === 'html' && !attrs.get('lang')) add('error', 'accessibility', 'lang', 'The page does not say which language it is written in.');
    if (name === 'meta') {
      if ((attrs.get('http-equiv') ?? '').toLowerCase() === 'content-security-policy') {
        hasCsp = true;
        const csp = attrs.get('content') ?? '';
        if (/unsafe-inline|unsafe-eval/.test(csp) || !/default-src 'none'/.test(csp)) add('error', 'security', 'weak-csp', 'The security policy of the page is weaker than it should be.');
      }
      if (attrs.get('name') === 'description' && (attrs.get('content') ?? '').trim()) hasDescription = true;
      if (attrs.get('name') === 'viewport') hasViewport = true;
    }
    if ((name === 'input' || name === 'textarea' || name === 'select') && attrs.get('type') !== 'hidden') {
      const id = attrs.get('id');
      if (!attrs.has('aria-label') && !(id && htmlText.includes(`for="${id}"`))) add('error', 'accessibility', 'label', 'A form field has no label.');
    }
  }

  if (!hasCsp) add('error', 'security', 'no-csp', 'The page has no security policy.');
  if (!hasViewport) add('error', 'accessibility', 'viewport', 'The page is not set up for phones.');
  if (!/<title>[^<]+<\/title>/.test(htmlText)) add('error', 'seo', 'title', 'The page has no title.');
  const is404 = file === '404.html';
  if (!hasDescription && !is404) add('warning', 'seo', 'description', 'The page has no description for search engines.');
  if (h1 === 0) add('warning', 'seo', 'h1-missing', 'The page has no main headline.');
  if (h1 > 1) add('warning', 'seo', 'h1-many', 'The page has more than one main headline.');
  return issues;
}

/** Full check of a rendered site. */
export function auditSite(spec: SiteSpec, files: OutFile[]): AuditIssue[] {
  const issues: AuditIssue[] = [];
  let placeholders = 0;
  for (const f of files) {
    if (typeof f.data !== 'string') continue;
    if (f.path.endsWith('.html')) {
      issues.push(...auditHtml(f.path, f.data));
      if (f.path !== '404.html') placeholders += (f.data.match(/assets\/ph\//g) ?? []).length;
    }
    if (f.path.endsWith('.js') && /\beval\s*\(|new Function\s*\(|document\.write\s*\(|\.innerHTML\s*=/.test(f.data)) {
      issues.push({ level: 'error', area: 'security', code: 'unsafe-js', message: 'A script uses an unsafe function.', file: f.path });
    }
    if (f.path.endsWith('.css') && /@import|url\(\s*["']?(?:https?:)?\/\//i.test(f.data)) {
      issues.push({ level: 'error', area: 'security', code: 'remote-css', message: 'The stylesheet loads a file from another website.', file: f.path });
    }
  }
  if (!files.some((f) => f.path === '_headers')) {
    issues.push({ level: 'error', area: 'security', code: 'no-headers', message: 'The security headers file is missing.' });
  }
  for (const c of checkThemeContrast(spec.theme)) {
    issues.push({ level: 'error', area: 'accessibility', code: 'contrast', message: `Some text is hard to read: ${c.pair} has a contrast of ${c.ratio}, but needs ${c.needed}.` });
  }

  // Friendly content tips
  const b = spec.business;
  if (!b.email && !b.phone) issues.push({ level: 'warning', area: 'content', code: 'no-contact', message: 'Visitors have no way to reach you yet. Add an email address or phone number.' });
  if (placeholders > 0) issues.push({ level: 'tip', area: 'content', code: 'placeholders', message: `${placeholders} picture${placeholders === 1 ? ' is' : 's are'} still a coloured placeholder. Your own photos will make the site feel much more personal.` });
  if (spec.features.contactForm === 'cloudflare') {
    if (!b.email) issues.push({ level: 'warning', area: 'content', code: 'form-no-email', message: 'The contact form has nowhere to send messages. Add your email address under Site.' });
    issues.push({ level: 'tip', area: 'content', code: 'form-setup', message: 'Your contact form sends messages from the website. It only works on Cloudflare Pages and needs the one-time email setup described under Site, Contact form.' });
  }
  const unsold = spec.pages.flatMap((p) => p.sections).filter((s) => s.type === 'products' && !s.hidden).flatMap((s) => (Array.isArray(s.props.items) ? (s.props.items as { buyUrl?: unknown }[]) : [])).filter((it) => !/^https:/i.test(String(it?.buyUrl ?? '').trim())).length;
  if (unsold > 0) issues.push({ level: 'tip', area: 'content', code: 'no-buy-link', message: `${unsold} product${unsold === 1 ? ' has' : 's have'} no payment link yet, so no buy button is shown. Create payment links at Stripe or PayPal and paste them into the product.` });
  if (!spec.url) issues.push({ level: 'tip', area: 'seo', code: 'no-url', message: 'Once the site is online, its address is added automatically so search engines get a sitemap.' });
  return dedupe(issues);
}

function dedupe(issues: AuditIssue[]): AuditIssue[] {
  const seen = new Set<string>();
  return issues.filter((i) => {
    const key = `${i.code}|${i.file ?? ''}|${i.message}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function hasBlockingIssues(issues: AuditIssue[]): boolean {
  return issues.some((i) => i.level === 'error');
}

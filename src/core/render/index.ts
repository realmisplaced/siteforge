/** Renders a SiteSpec into the files of a static website. */
import { createHash } from 'node:crypto';
import { onePageNav } from '../brain';
import { getIndustry } from '../brain/industries';
import { Safe, empty, esc, html, jsonLd, raw, safeUrl } from '../html';
import { getSection, getVariant, type RenderCtx } from '../sections';
import { formatDate, postBody, postSlugs, sortedPosts } from '../posts';
import { str } from '../sections/types';
import type { Page, Post, Section, SiteSpec } from '../spec';
import { contactWorker } from './worker';
import { fontsForTheme, themeCss } from '../themes';
import { iconSvg, placeholderSvg, ratioSize, readFont } from './assets';
import { BASE_CSS } from './base-css';
import { SITE_JS } from './site-js';

export interface OutFile {
  path: string;
  data: string | Uint8Array;
}

export interface RenderOptions {
  /** Adds data attributes the editor uses to select and edit things. Never set for published sites. */
  editor?: boolean;
}

export interface RenderResult {
  files: OutFile[];
  /** Uploaded images the site uses, as paths inside the site's assets folder (e.g. "uploads/a.webp"). */
  uploads: string[];
}

const hash = (data: string) => createHash('sha256').update(data).digest('hex').slice(0, 10);

const UPLOAD_RE = /^uploads\/[a-zA-Z0-9][a-zA-Z0-9._-]{0,80}$/;

/** Folder of a page: '' for home, 'about/' for others. */
const pageDir = (page: Page) => (page.slug ? `${page.slug}/` : '');

/** Path from a page back to the site root: '' for home, '../' for /about/, '../../' for /blog/a-post/. */
const prefixOf = (page: Page) => (page.slug ? '../'.repeat(page.slug.split('/').length) : '');

export function buildCsp(spec: SiteSpec, forHeader: boolean): string {
  const parts = [
    `default-src 'none'`,
    `style-src 'self'`,
    `script-src 'self'`,
    `img-src 'self' data:`,
    `font-src 'self'`,
    `connect-src 'self'`,
    `manifest-src 'self'`,
    `form-action 'self'${spec.features.contactForm === 'mailto' ? ' mailto:' : ''}`,
    `base-uri 'none'`,
    `object-src 'none'`,
  ];
  // These two only work as a real header, not in a <meta> tag.
  if (forHeader) parts.push(`frame-ancestors 'none'`, `upgrade-insecure-requests`);
  return parts.join('; ');
}

function sectionAnchors(page: Page): Map<string, string> {
  const counts = new Map<string, number>();
  const ids = new Map<string, string>();
  for (const s of page.sections) {
    const n = (counts.get(s.type) ?? 0) + 1;
    counts.set(s.type, n);
    ids.set(s.id, n === 1 ? s.type : `${s.type}-${n}`);
  }
  return ids;
}

class SiteRenderer {
  readonly files = new Map<string, string | Uint8Array>();
  readonly uploads = new Set<string>();
  private usedSectionTypes = new Set<string>();
  private cssPath = '';
  private jsPath = '';
  private readonly accent: string;

  constructor(
    private readonly spec: SiteSpec,
    private readonly opts: RenderOptions,
  ) {
    this.accent = spec.theme.accent ?? spec.theme.brand;
  }

  run(): RenderResult {
    const spec = this.spec;
    // Pages first, so we know which section styles and placeholders are needed.
    const bodies = spec.pages.map((page) => ({ page, body: this.pageBody(page) }));
    // Every blog post gets its own page under /blog/.
    const slugs = postSlugs(spec);
    for (const post of spec.posts) {
      const page: Page = { id: `post-${post.id}`, slug: `blog/${slugs.get(post.id)}`, title: post.title || 'Post', description: post.excerpt, inNav: false, sections: [] };
      bodies.push({ page, body: this.postBody(page, post) });
    }

    const sectionCss = [...this.usedSectionTypes].map((t) => getSection(t)?.css ?? '').join('\n');
    const css = minifyCss(`${themeCss(spec.theme, 'fonts/')}\n${BASE_CSS}\n${sectionCss}`);
    this.cssPath = `assets/style.${hash(css)}.css`;
    this.files.set(this.cssPath, css);
    this.jsPath = `assets/site.${hash(SITE_JS)}.js`;
    this.files.set(this.jsPath, SITE_JS);
    for (const font of fontsForTheme(spec.theme.fontPair, spec.theme.style)) {
      this.files.set(`assets/fonts/${font.id}.woff2`, readFont(font));
    }
    this.files.set('assets/favicon.svg', this.favicon());

    for (const { page, body } of bodies) {
      this.files.set(`${pageDir(page)}index.html`, this.document(page, body));
    }
    this.files.set('404.html', this.notFound());
    this.files.set('robots.txt', `User-agent: *\nAllow: /\n${spec.url ? `Sitemap: ${spec.url.replace(/\/$/, '')}/sitemap.xml\n` : ''}`);
    if (spec.url) this.files.set('sitemap.xml', this.sitemap());
    if (spec.url && spec.posts.length) this.files.set('feed.xml', this.feed());
    // Cloudflare Pages runs this file as the site's server; it receives the contact form.
    if (spec.features.contactForm === 'cloudflare') this.files.set('_worker.js', contactWorker(spec));
    this.files.set('_headers', this.headersFile());
    this.files.set('.nojekyll', '');

    return {
      files: [...this.files].map(([path, data]) => ({ path, data })),
      uploads: [...this.uploads],
    };
  }

  // ----- context given to sections -----

  private ctx(page: Page, section: Section, index: number): RenderCtx {
    const prefix = prefixOf(page);
    const editor = !!this.opts.editor;
    return {
      spec: this.spec,
      page,
      section,
      index,
      href: (link) => this.href(link, prefix),
      icon: (name, cls) => raw(iconSvg(str(name) || 'circle', cls)),
      image: (img, o) => {
        const ref = (img && typeof img === 'object' ? img : {}) as { src?: unknown; alt?: unknown };
        const [w, h] = ratioSize(o.ratio ?? '4x3');
        let src: string;
        const given = str(ref.src);
        if (UPLOAD_RE.test(given)) {
          this.uploads.add(given);
          src = `${prefix}assets/${given}`;
        } else {
          const svg = placeholderSvg(this.spec.theme.brand, this.accent, `${section.id}:${o.path}`, o.ratio ?? '4x3');
          const path = `assets/ph/${hash(svg)}.svg`;
          this.files.set(path, svg);
          src = `${prefix}${path}`;
        }
        const editAttr = editor && !o.fixed ? raw(` data-sf-image="${esc(o.path)}"${given ? '' : ' data-sf-placeholder'}`) : empty;
        return html`<div class="media ar-${o.ratio ?? '4x3'}${o.cls ? ` ${o.cls}` : ''}"${editAttr}><img src="${src}" alt="${str(ref.alt)}" width="${w}" height="${h}"${o.eager ? raw(' fetchpriority="high"') : raw(' loading="lazy"')} decoding="async"></div>`;
      },
      edit: (path) => (editor ? raw(` data-sf-edit="${esc(path)}"`) : empty),
      item: (path) => (editor ? raw(` data-sf-item="${esc(path)}"`) : empty),
    };
  }

  private href(link: unknown, prefix: string): string {
    const url = safeUrl(link);
    if (!url.startsWith('/')) return url;
    if (url.startsWith('/api/')) return url;
    const [path, anchor] = url.slice(1).split('#') as [string, string | undefined];
    const target = path ? `${prefix}${path.replace(/\/$/, '')}/` : prefix;
    if (anchor) return `${target}#${anchor}`;
    return target || './';
  }

  // ----- page parts -----

  private pageBody(page: Page): Safe {
    const anchors = sectionAnchors(page);
    const visible = page.sections.filter((s) => !s.hidden || this.opts.editor);
    const parts = visible.map((section, index) => {
      const def = getSection(section.type);
      if (!def) return empty;
      this.usedSectionTypes.add(section.type);
      const variant = getVariant(def, section.variant);
      const inner = variant.render(section.props ?? {}, this.ctx(page, section, index));
      const editAttr = this.opts.editor ? raw(` data-sf-section="${esc(section.id)}"${section.hidden ? ' data-sf-hidden' : ''}`) : empty;
      return html`<section id="${anchors.get(section.id)}" class="section s-${section.type} s-${section.type}--${variant.id} tone-${section.tone}"${editAttr}>${inner}</section>\n`;
    });
    return html`${parts}`;
  }

  private postBody(page: Page, post: Post): Safe {
    this.usedSectionTypes.add('blog');
    const section: Section = { id: post.id, type: 'blog', variant: 'grid', tone: 'default', props: {} };
    const ctx = this.ctx(page, section, 0);
    const listPage = this.spec.pages.find((p) => p.sections.some((s) => s.type === 'blog' && !s.hidden));
    const back = listPage ? (listPage.slug ? `/${listPage.slug}` : '/#blog') : '/';
    return html`<article class="post"><div class="container-narrow">
<a class="post__back" href="${ctx.href(back)}">${ctx.icon('arrow-left')}All posts</a>
${post.date ? html`<p class="post__date">${formatDate(post.date, this.spec.lang)}</p>` : empty}
<h1 class="h1">${post.title}</h1>
${post.excerpt ? html`<p class="lead post__lead">${post.excerpt}</p>` : empty}
${post.image?.src ? html`<div class="post__media">${ctx.image(post.image, { ratio: '16x9', path: 'image', fixed: true, eager: true })}</div>` : empty}
<div class="post__body">${postBody(post.body)}</div>
</div></article>`;
  }

  private navItems(): { label: string; href: string; slug?: string }[] {
    const pages = this.spec.pages.filter((p) => p.inNav);
    if (this.spec.pages.length > 1) return pages.map((p) => ({ label: p.title, href: `/${p.slug}`, slug: p.slug }));
    return onePageNav(this.spec.pages[0]!);
  }

  private brandMark(prefix: string): Safe {
    const name = this.spec.business.name;
    return html`<a class="brand" href="${prefix || './'}"><span class="brand__mark" aria-hidden="true">${(name.trim()[0] ?? 'S').toUpperCase()}</span><span>${name}</span></a>`;
  }

  private header(page: Page): Safe {
    const prefix = prefixOf(page);
    const cta = this.spec.header.cta;
    const items = this.navItems();
    const variant = this.spec.header.variant === 'centered' ? 'centered' : 'simple';
    return html`<header class="site-header site-header--${variant}"><div class="container site-header__in">
${this.brandMark(prefix)}
<nav class="nav" id="site-nav" aria-label="Main">${items.map(
      (it) => html`<a href="${this.href(it.href, prefix)}"${it.slug !== undefined && it.slug === page.slug && this.spec.pages.length > 1 ? raw(' aria-current="page"') : empty}>${it.label}</a>`,
    )}</nav>
<div class="site-header__actions">${cta?.label ? html`<a class="btn btn-primary" href="${this.href(cta.href, prefix)}">${cta.label}</a>` : empty}
<button class="nav-toggle" type="button" aria-controls="site-nav" aria-expanded="false"><span class="sr-only">Menu</span>${raw(iconSvg('menu', 'icon-open'))}${raw(iconSvg('x', 'icon-close'))}</button></div>
</div></header>`;
  }

  private footer(page: Page): Safe {
    const prefix = prefixOf(page);
    const b = this.spec.business;
    const items = this.navItems();
    const year = new Date().getFullYear();
    const note = this.spec.footer.note;
    const bottom = html`<div class="site-footer__bottom"><p>© ${year} ${b.name}. All rights reserved.</p>${note ? html`<p>${note}</p>` : empty}</div>`;
    const links = items.map((it) => html`<li><a href="${this.href(it.href, prefix)}">${it.label}</a></li>`);
    if (this.spec.footer.variant === 'simple') {
      return html`<footer class="site-footer site-footer--simple tone-default"><div class="container">
<div class="site-footer__row">${this.brandMark(prefix)}<ul class="site-footer__links">${links}</ul></div>${bottom}</div></footer>`;
    }
    const socials = Object.entries(b.socials).filter(([, url]) => safeUrl(url) !== '#' && url);
    return html`<footer class="site-footer tone-soft"><div class="container">
<div class="site-footer__grid">
<div class="site-footer__about">${this.brandMark(prefix)}<p>${b.tagline || b.description || getIndustry(this.spec.industry).label}</p></div>
<div><h2>Explore</h2><ul>${links}</ul></div>
${b.email || b.phone || b.address ? html`<div><h2>Contact</h2><ul>
${b.email ? html`<li><a href="${safeUrl(`mailto:${b.email}`)}">${b.email}</a></li>` : empty}
${b.phone ? html`<li><a href="${safeUrl(`tel:${b.phone.replace(/[^+\d]/g, '')}`)}">${b.phone}</a></li>` : empty}
${b.address ? html`<li class="muted">${b.address}${b.city && !b.address.includes(b.city) ? `, ${b.city}` : ''}</li>` : empty}</ul></div>` : empty}
${b.hours.length ? html`<div><h2>Hours</h2><ul>${b.hours.map((h) => html`<li class="muted">${h.days}: ${h.time}</li>`)}</ul></div>` : empty}
${socials.length ? html`<div><h2>Follow</h2><ul>${socials.map(([name, url]) => html`<li><a href="${safeUrl(url)}" target="_blank" rel="noopener noreferrer">${name}</a></li>`)}</ul></div>` : empty}
</div>${bottom}</div></footer>`;
  }

  private meta(page: Page): { title: string; description: string } {
    const b = this.spec.business;
    const hero = page.sections.find((s) => s.type === 'hero') ?? page.sections[0];
    const heroTitle = str(hero?.props?.title);
    const heroText = str(hero?.props?.text);
    const title = page.slug ? `${page.title} | ${b.name}` : `${b.name}${b.tagline || heroTitle ? ` | ${b.tagline || heroTitle}` : ''}`;
    let description = page.description || b.description || heroText || `${b.name}${b.city ? ` in ${b.city}` : ''}`;
    if (description.length > 158) description = `${description.slice(0, 155).replace(/\s+\S*$/, '')}...`;
    return { title: title.slice(0, 70), description };
  }

  private structuredData(page: Page): Safe {
    if (page.slug) return empty;
    const b = this.spec.business;
    const industry = getIndustry(this.spec.industry);
    const data: Record<string, unknown> = {
      '@context': 'https://schema.org',
      '@type': industry.schemaType === 'Event' || industry.schemaType === 'SoftwareApplication' ? 'Organization' : industry.schemaType,
      name: b.name,
    };
    const { description } = this.meta(page);
    if (description) data.description = description;
    if (this.spec.url) data.url = this.spec.url;
    if (b.email) data.email = b.email;
    if (b.phone) data.telephone = b.phone;
    if (b.address) data.address = { '@type': 'PostalAddress', streetAddress: b.address, ...(b.city ? { addressLocality: b.city } : {}) };
    const same = Object.values(b.socials).filter((u) => safeUrl(u) !== '#');
    if (same.length) data.sameAs = same;
    return jsonLd(data);
  }

  private document(page: Page, body: Safe): string {
    const spec = this.spec;
    const prefix = prefixOf(page);
    const { title, description } = this.meta(page);
    const base = spec.url.replace(/\/$/, '');
    const canonical = base ? `${base}/${pageDir(page)}` : '';
    const fonts = fontsForTheme(spec.theme.fontPair, spec.theme.style);
    const doc = html`<!DOCTYPE html>
<html lang="${spec.lang}" class="style-${spec.theme.style}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="${buildCsp(spec, false)}">
<meta name="referrer" content="strict-origin-when-cross-origin">
<title>${title}</title>
<meta name="description" content="${description}">
${canonical ? html`<link rel="canonical" href="${canonical}">` : empty}
<meta property="og:type" content="website">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:site_name" content="${spec.business.name}">
${canonical ? html`<meta property="og:url" content="${canonical}">` : empty}
<meta name="twitter:card" content="summary">
<meta name="theme-color" content="${spec.theme.brand}">
<link rel="icon" href="${prefix}assets/favicon.svg" type="image/svg+xml">
${fonts.slice(0, 2).map((f) => html`<link rel="preload" href="${prefix}assets/fonts/${f.id}.woff2" as="font" type="font/woff2" crossorigin>`)}
<link rel="stylesheet" href="${prefix}${this.cssPath}">
<script src="${prefix}${this.jsPath}"></script>
${spec.url && spec.posts.length ? html`<link rel="alternate" type="application/rss+xml" title="${spec.business.name}" href="${prefix}feed.xml">` : empty}
${this.structuredData(page)}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
${this.header(page)}
<main id="main">
${body}</main>
${this.footer(page)}
</body>
</html>
`;
    return doc.value;
  }

  private notFound(): string {
    const spec = this.spec;
    // Served from any path, so links must be absolute.
    return html`<!DOCTYPE html>
<html lang="${spec.lang}" class="style-${spec.theme.style}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="${buildCsp(spec, false)}">
<meta name="robots" content="noindex">
<title>Page not found | ${spec.business.name}</title>
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/${this.cssPath}">
</head>
<body>
<main class="section"><div class="container-narrow head--center">
<p class="eyebrow">Error 404</p>
<h1 class="h1">Page not found</h1>
<p class="lead">Sorry, the page you are looking for does not exist or has moved.</p>
<div class="btn-row"><a class="btn btn-primary" href="/">Back to the home page</a></div>
</div></main>
</body>
</html>
`.value;
  }

  private favicon(): string {
    const t = this.spec.theme;
    const letter = esc((this.spec.business.name.trim()[0] ?? 'S').toUpperCase());
    // Text colour chosen for contrast with the brand colour.
    const light = isLight(t.brand);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="${esc(t.brand)}"/><text x="32" y="45" font-family="system-ui,-apple-system,Segoe UI,sans-serif" font-size="38" font-weight="800" text-anchor="middle" fill="${light ? '#0b0b0f' : '#ffffff'}">${letter}</text></svg>`;
  }

  private sitemap(): string {
    const base = this.spec.url.replace(/\/$/, '');
    const slugs = postSlugs(this.spec);
    const paths = [...this.spec.pages.map(pageDir), ...this.spec.posts.map((p) => `blog/${slugs.get(p.id)}/`)];
    const urls = paths.map((p) => `<url><loc>${esc(`${base}/${p}`)}</loc></url>`).join('');
    return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>\n`;
  }

  private feed(): string {
    const spec = this.spec;
    const base = spec.url.replace(/[/]$/, '');
    const slugs = postSlugs(spec);
    const items = sortedPosts(spec)
      .slice(0, 50)
      .map((p) => {
        const link = esc(`${base}/blog/${slugs.get(p.id)}/`);
        const when = /^[0-9]{4}-[0-9]{2}-[0-9]{2}/.test(p.date) ? `<pubDate>${new Date(`${p.date.slice(0, 10)}T12:00:00Z`).toUTCString()}</pubDate>` : '';
        return `<item><title>${esc(p.title)}</title><link>${link}</link><guid>${link}</guid>${when}<description>${esc(p.excerpt)}</description></item>`;
      })
      .join('');
    return `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>${esc(spec.business.name)}</title><link>${esc(base)}/</link><description>${esc(spec.business.tagline || spec.business.name)}</description>${items}</channel></rss>\n`;
  }

  private headersFile(): string {
    return `/*
  Content-Security-Policy: ${buildCsp(this.spec, true)}
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: accelerometer=(), camera=(), geolocation=(), gyroscope=(), microphone=(), payment=(), usb=(), browsing-topics=()
  Strict-Transport-Security: max-age=31536000; includeSubDomains
  Cross-Origin-Opener-Policy: same-origin
  Cross-Origin-Resource-Policy: same-origin

/assets/style.*
  Cache-Control: public, max-age=31536000, immutable

/assets/site.*
  Cache-Control: public, max-age=31536000, immutable

/assets/fonts/*
  Cache-Control: public, max-age=31536000, immutable

/assets/ph/*
  Cache-Control: public, max-age=31536000, immutable
`;
  }
}

function isLight(hex: string): boolean {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return (r * 299 + g * 587 + b * 114) / 1000 > 150;
}

/** Light, safe minification: comments and needless whitespace only. */
function minifyCss(css: string): string {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s*\n\s*/g, '\n')
    .replace(/\n+/g, '\n')
    .trim();
}

export function renderSite(spec: SiteSpec, opts: RenderOptions = {}): RenderResult {
  return new SiteRenderer(spec, opts).run();
}

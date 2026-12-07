import { describe, expect, it } from 'vitest';
import { auditHtml, auditSite, hasBlockingIssues } from '../src/core/audit';
import { INDUSTRIES, compose, shuffle, understand } from '../src/core/brain';
import { contrast, ensureContrast, hexToOklch, oklchToHex } from '../src/core/color';
import { esc, html, jsonLd, raw, safeUrl, slugify } from '../src/core/html';
import { renderSite } from '../src/core/render';
import { SECTIONS } from '../src/core/sections';
import { parseSpec, STYLE_IDS } from '../src/core/spec';
import { PALETTES, checkThemeContrast } from '../src/core/themes';

const XSS = [
  '<script>alert(1)</script>',
  '"><img src=x onerror=alert(1)>',
  "'><svg/onload=alert(1)>",
  '</title><script>alert(1)</script>',
  'javascript:alert(1)',
  '{{constructor.constructor("alert(1)")()}}',
  '</script><script>alert(1)</script>',
  '` onmouseover=alert(1) `',
];

describe('html escaping', () => {
  it('escapes interpolated values', () => {
    expect(html`<p>${'<b>&"\'`'}</p>`.value).toBe('<p>&lt;b&gt;&amp;&quot;&#39;&#96;</p>');
  });
  it('keeps trusted markup and nested templates', () => {
    expect(html`<ul>${[1, 2].map((n) => html`<li>${n}</li>`)}</ul>${raw('<hr>')}`.value).toBe('<ul><li>1</li><li>2</li></ul><hr>');
  });
  it('drops null, undefined and booleans', () => {
    expect(html`a${null}${undefined}${false}${true}b`.value).toBe('ab');
  });
  it('esc handles non-strings', () => {
    expect(esc(5)).toBe('5');
    expect(esc(null)).toBe('');
  });
  it('json-ld cannot break out of its script tag', () => {
    const out = jsonLd({ name: '</script><script>alert(1)</script>' }).value;
    expect(out.match(/<\/script>/g)).toHaveLength(1);
    expect(out).not.toContain('<script>alert');
  });
});

describe('safeUrl', () => {
  it.each(['https://example.com/a?b=1', 'mailto:a@b.co', 'tel:+123', '/about', '#contact', './x', 'page/'])('allows %s', (u) => {
    expect(safeUrl(u)).toBe(u);
  });
  it.each([
    'javascript:alert(1)',
    'JaVaScRiPt:alert(1)',
    ' javascript:alert(1)',
    'java\tscript:alert(1)',
    'java\nscript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    'vbscript:x',
    'http://insecure.example',
    '//evil.example',
    'file:///etc/passwd',
    'blob:x',
    '',
  ])('blocks %j', (u) => {
    expect(safeUrl(u)).toBe('#');
  });
  it('blocks non-strings', () => {
    expect(safeUrl(undefined)).toBe('#');
    expect(safeUrl({})).toBe('#');
  });
});

describe('slugify', () => {
  it('makes url-safe slugs', () => {
    expect(slugify('Café Ünïcode & Co!')).toBe('cafe-unicode-co');
    expect(slugify('***')).toBe('page');
  });
});

describe('colour', () => {
  it('round-trips hex through oklch', () => {
    for (const p of PALETTES) {
      const back = oklchToHex(hexToOklch(p.brand));
      expect(contrast(back, p.brand)).toBeLessThan(1.03);
    }
  });
  it('ensureContrast reaches the target', () => {
    for (const p of PALETTES) {
      expect(contrast(ensureContrast(p.brand, '#ffffff', 4.5), '#ffffff')).toBeGreaterThanOrEqual(4.5);
      expect(contrast(ensureContrast(p.brand, '#111111', 4.5), '#111111')).toBeGreaterThanOrEqual(4.5);
    }
  });
  it('every palette passes contrast checks in every style and mode', () => {
    for (const p of PALETTES) {
      for (const mode of ['light', 'dark'] as const) {
        const issues = checkThemeContrast({ brand: p.brand, accent: p.accent, mode, style: 'minimal', fontPair: 'inter', radius: 'auto', density: 'normal' });
        expect(issues, `${p.id} ${mode}`).toEqual([]);
      }
    }
  });
  it('awkward custom colours still pass', () => {
    for (const brand of ['#ffffff', '#000000', '#ffff00', '#808080', '#00ff00', '#ff00ff', '#7f7f00']) {
      for (const mode of ['light', 'dark'] as const) {
        expect(checkThemeContrast({ brand, mode, style: 'bold', fontPair: 'inter', radius: 'auto', density: 'normal' }), `${brand} ${mode}`).toEqual([]);
      }
    }
  });
});

describe('understanding descriptions', () => {
  const cases: [string, string][] = [
    ['A cosy italian restaurant in Rome', 'restaurant'],
    ['pizzeria with delivery', 'restaurant'],
    ['my barbershop', 'barber'],
    ['barber shop for fades and beard trims', 'barber'],
    ['coffee shop with brunch', 'cafe'],
    ['we bake sourdough bread and cakes', 'bakery'],
    ['cocktail bar with live music', 'bar'],
    ['hair salon and nails', 'salon'],
    ['tattoo studio', 'tattoo'],
    ['small hotel in the alps', 'hotel'],
    ['piano lessons for kids', 'education'],
    ['website for my rock band with tour dates', 'musician'],
    ['car repair garage', 'autoshop'],
    ['flower shop with delivery', 'florist'],
    ['our wedding website with rsvp', 'wedding'],
    ['house painter and decorator', 'trades'],
    ['a weekly podcast', 'podcast'],
    ['crossfit gym and personal training', 'gym'],
    ['yoga and pilates studio', 'yoga'],
    ['dentist practice', 'dentist'],
    ['law firm for family law', 'lawyer'],
    ['real estate agent selling homes', 'realestate'],
    ['plumber and heating repairs', 'trades'],
    ['electrician', 'trades'],
    ['house cleaning service', 'cleaning'],
    ['business coach and consultant', 'consultant'],
    ['wedding photographer', 'photographer'],
    ['portfolio for a graphic designer', 'portfolio'],
    ['marketing agency', 'agency'],
    ['saas landing page for my startup', 'saas'],
    ['online shop for handmade jewelry', 'shop'],
    ['tech conference in June', 'event'],
    ['animal shelter charity', 'nonprofit'],
    ['minecraft server community', 'gaming'],
    ['my personal blog', 'blog'],
    ['personal website about me', 'personal'],
  ];
  it.each(cases)('%s -> %s', (text, industry) => {
    expect(understand(text).industry).toBe(industry);
  });
  it('tolerates typos and plurals', () => {
    expect(understand('resturant with a nice garden').industry).toBe('restaurant');
    expect(understand('photograper for weddings').industry).toBe('photographer');
  });
  it('reads style, mode, colour, layout and wishes', () => {
    const u = understand('dark futuristic site for my app, purple, single page with pricing and faq but no testimonials');
    expect(u.style).toBe('tech');
    expect(u.mode).toBe('dark');
    expect(u.color).toBe('purple');
    expect(u.layout).toBe('one-page');
    expect(u.want).toEqual(expect.arrayContaining(['pricing', 'faq']));
    expect(u.skip).toContain('testimonials');
  });
  it('reads a hex colour', () => {
    expect(understand('bakery, brand colour #ff8800').color).toBe('#ff8800');
  });
  it('returns nothing for empty text', () => {
    expect(understand('').industry).toBeUndefined();
  });
});

describe('composing and rendering sites', () => {
  it('is deterministic for the same answers and seed', () => {
    const strip = (s: unknown) => JSON.stringify(s).replace(/"id":"[sp]_[a-z0-9]+"/g, '"id":"x"');
    const a = compose({ name: 'Same', description: 'gym', seed: 7 }).spec;
    const b = compose({ name: 'Same', description: 'gym', seed: 7 }).spec;
    expect(strip(a)).toBe(strip(b));
  });

  it('respects explicit answers over guesses', () => {
    const { spec } = compose({ name: 'X', description: 'elegant restaurant', industry: 'gym', style: 'brutalist', mode: 'dark', color: '#123456', seed: 1 });
    expect(spec.industry).toBe('gym');
    expect(spec.theme.style).toBe('brutalist');
    expect(spec.theme.mode).toBe('dark');
    expect(spec.theme.brand).toBe('#123456');
  });

  it('adds wanted sections and leaves out declined ones', () => {
    const { spec } = compose({ name: 'X', description: 'restaurant with pricing but no gallery', seed: 3 });
    const types = spec.pages[0]!.sections.map((s) => s.type);
    expect(types).toContain('pricing');
    expect(types).not.toContain('gallery');
    expect(types[0]).toBe('hero');
  });

  for (const industry of INDUSTRIES) {
    for (const layout of ['one-page', 'multi-page'] as const) {
      it(`${industry.id} (${layout}) builds a valid, clean site`, () => {
        const { spec } = compose({ name: `${industry.label} Test`, industry: industry.id, layout, city: 'Berlin', email: 'hi@test.example', phone: '+49 30 1234', address: 'Main St 1', seed: 42 });
        expect(() => parseSpec(spec)).not.toThrow();
        if (layout === 'multi-page' && industry.pages.length) expect(spec.pages.length).toBeGreaterThan(1);
        const { files } = renderSite(spec);
        const issues = auditSite(spec, files);
        expect(issues.filter((i) => i.level !== 'tip'), JSON.stringify(issues.filter((i) => i.level !== 'tip'))).toEqual([]);
        // Every internal link must lead to a page or section that exists.
        const paths = new Set(files.map((f) => f.path));
        for (const f of files) {
          if (!f.path.endsWith('index.html') || typeof f.data !== 'string') continue;
          const dir = f.path.replace(/index\.html$/, '');
          for (const m of f.data.matchAll(/<a [^>]*href="([^"]+)"/g)) {
            const href = m[1]!.replace(/&amp;/g, '&');
            if (/^(https:|mailto:|tel:)/.test(href)) continue;
            const [path, anchor] = href.split('#') as [string, string | undefined];
            const target = new URL(path || '.', `http://x/${dir}`).pathname.slice(1);
            const file = target === '' || target.endsWith('/') ? `${target}index.html` : target;
            expect(paths.has(file), `${f.path}: link ${href} -> ${file}`).toBe(true);
            if (anchor) {
              const html = files.find((x) => x.path === file)!.data as string;
              expect(html.includes(`id="${anchor}"`), `${f.path}: anchor ${href}`).toBe(true);
            }
          }
        }
        expect(files.some((f) => f.path === '_headers')).toBe(true);
      });
    }
  }

  it('renders every section variant in every style without audit errors', () => {
    for (const style of STYLE_IDS) {
      const { spec } = compose({ name: 'Variants', industry: 'business', style, email: 'a@b.example', seed: 5 });
      spec.pages[0]!.sections = [];
      for (const def of SECTIONS) {
        for (const variant of def.variants) {
          const base = compose({ name: 'V', industry: 'restaurant', want: [def.type], email: 'a@b.example', seed: 9 }).spec.pages[0]!.sections.find((s) => s.type === def.type);
          if (!base) throw new Error(`no sample for ${def.type}`);
          spec.pages[0]!.sections.push({ ...base, id: `${def.type}_${variant.id}`.slice(0, 38), variant: variant.id });
        }
      }
      const { files } = renderSite(spec);
      const errors = auditSite(spec, files).filter((i) => i.level === 'error');
      expect(errors, `${style}: ${JSON.stringify(errors)}`).toEqual([]);
    }
  });

  it('keeps hostile content inert everywhere', () => {
    for (const payload of XSS) {
      const { spec } = compose({ name: payload, tagline: payload, city: payload, email: payload, phone: payload, address: payload, industry: 'restaurant', layout: 'multi-page', seed: 2 });
      spec.business.description = payload;
      spec.business.socials = { [payload]: payload, bad: 'javascript:alert(1)' };
      spec.business.hours = [{ days: payload, time: payload }];
      spec.footer.note = payload;
      spec.header.cta = { label: payload.slice(0, 40), href: 'javascript:alert(1)' };
      // Put the payload into every string of every section.
      const poison = (v: unknown): unknown => {
        if (typeof v === 'string') return payload;
        if (Array.isArray(v)) return v.map(poison);
        if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, poison(x)]));
        return v;
      };
      for (const p of spec.pages) {
        p.title = payload.slice(0, 80);
        p.description = payload;
        for (const s of p.sections) s.props = poison(s.props) as Record<string, unknown>;
      }
      const { files } = renderSite(parseSpec(spec));
      for (const f of files) {
        if (typeof f.data !== 'string' || !f.path.endsWith('.html')) continue;
        const errors = auditHtml(f.path, f.data).filter((i) => i.level === 'error' && i.area === 'security');
        expect(errors, `${payload} in ${f.path}: ${JSON.stringify(errors)}`).toEqual([]);
        // No executable script tags other than the site's own file and the data block.
        const scripts = f.data.match(/<script\b[^>]*>/gi) ?? [];
        for (const tag of scripts) expect(/src="(\.\.\/)?assets\/site\.[a-f0-9]+\.js"|type="application\/ld\+json"/.test(tag), tag).toBe(true);
        expect(f.data).not.toMatch(/<svg\/onload/i);
        expect(f.data).not.toMatch(/href="javascript:/i);
      }
    }
  });

  it('the audit catches unsafe markup', () => {
    const bad = '<!DOCTYPE html><html><head><title>x</title></head><body><h1 onclick="x()">a</h1><script>alert(1)</script><a href="javascript:alert(1)">x</a><img src="https://evil.example/x.png"><iframe src="/x"></iframe><p style="color:red">x</p></body></html>';
    const codes = auditHtml('index.html', bad).map((i) => i.code);
    expect(codes).toEqual(expect.arrayContaining(['inline-handler', 'inline-script', 'unsafe-url', 'remote-resource', 'embed', 'inline-style', 'no-csp', 'img-alt', 'lang', 'viewport']));
    expect(hasBlockingIssues(auditHtml('index.html', bad))).toBe(true);
  });

  it('shuffle changes the look but keeps the content', () => {
    const { spec } = compose({ name: 'Shuffle', industry: 'restaurant', seed: 12 });
    const next = shuffle(spec, 999, { layout: true, colors: true, fonts: true });
    expect(next.pages[0]!.sections.map((s) => s.props)).toEqual(spec.pages[0]!.sections.map((s) => s.props));
    expect(next.theme.brand).not.toBe(spec.theme.brand);
    expect(() => parseSpec(next)).not.toThrow();
  });
});

describe('blog, shop and hosted contact form', () => {
  const base = () => compose({ name: 'Paper & Thread', industry: 'shop', email: 'hi@paper.example', description: 'shop with a blog', seed: 11 }).spec;

  it('understands requests for a blog and products', () => {
    const u = understand('a bakery site with a blog and products to buy');
    expect(u.want).toContain('blog');
    expect(u.want).toContain('products');
  });

  it('gives every post its own page, linked from the list, plus a feed', () => {
    const spec = base();
    spec.url = 'https://paper.example';
    expect(spec.posts.length).toBe(3);
    const { files } = renderSite(spec);
    const paths = files.map((f) => f.path);
    const postPages = paths.filter((p) => /^blog\/[a-z0-9-]+\/index\.html$/.test(p));
    expect(postPages.length).toBe(3);
    expect(paths).toContain('feed.xml');
    const home = String(files.find((f) => f.path === 'index.html')!.data);
    for (const p of postPages) expect(home).toContain(`href="${p.replace('index.html', '')}"`);
    const post = String(files.find((f) => f.path === postPages[0])!.data);
    expect(post).toContain('href="../../assets/style.');
    expect(post).toContain('<h2>');
    expect(auditSite(spec, files).filter((i) => i.level === 'error')).toEqual([]);
  });

  it('keeps hostile post text inert', () => {
    const spec = base();
    spec.posts[0]!.title = '<script>alert(1)</script>';
    spec.posts[0]!.body = '## <img src=x onerror=alert(1)>\n\n- <b>x</b>\n\n> </blockquote><script>alert(2)</script>';
    const { files } = renderSite(spec);
    for (const f of files) {
      if (typeof f.data !== 'string' || !f.path.endsWith('.html')) continue;
      expect(f.data).not.toContain('<script>alert');
      expect(f.data).not.toContain('<img src=x');
      expect(f.data).not.toContain('<b>x</b>');
    }
  });

  it('only shows buy buttons for https payment links', () => {
    const spec = base();
    const section = spec.pages[0]!.sections.find((s) => s.type === 'products')!;
    const items = section.props.items as any[];
    items[0].buyUrl = 'https://buy.stripe.com/test_123';
    items[1].buyUrl = 'javascript:alert(1)';
    items[2].buyUrl = 'http://insecure.example/pay';
    const home = String(renderSite(spec).files.find((f) => f.path === 'index.html')!.data);
    expect(home.match(/class="btn btn-primary prod__buy"/g)?.length).toBe(1);
    expect(home).toContain('href="https://buy.stripe.com/test_123" target="_blank" rel="noopener noreferrer"');
    expect(home).not.toContain('javascript:');
  });

  it('ships a server script for the hosted form that cannot be broken out of', () => {
    const spec = base();
    spec.features.contactForm = 'cloudflare';
    spec.business.name = '"; fetch("https://evil.example"); //</script>';
    const { files } = renderSite(spec);
    const worker = String(files.find((f) => f.path === '_worker.js')!.data);
    expect(worker).toContain('env.ASSETS.fetch(request)');
    expect(worker).not.toContain('</script>');
    expect(worker).toContain('const SITE = "\\"; fetch(');
    expect(auditSite(spec, files).filter((i) => i.level === 'error')).toEqual([]);
    expect(renderSite(base()).files.some((f) => f.path === '_worker.js')).toBe(false);
  });
});

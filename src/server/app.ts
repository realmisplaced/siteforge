/**
 * The local server behind the Siteforge app. It only listens on this computer,
 * checks where every request comes from, and requires a secret token for the API.
 */
import { createHash, timingSafeEqual } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, normalize, resolve } from 'node:path';
import { Hono, type Context } from 'hono';
import { ZodError } from 'zod';
import { compose, INDUSTRIES, newSection, shuffle, understand } from '../core/brain';
import { hasBlockingIssues } from '../core/audit';
import { hashString } from '../core/rng';
import { iconBody } from '../core/render/assets';
import { SECTIONS } from '../core/sections';
import { FONT_PAIRS, PALETTES, STYLES } from '../core/themes';
import { DeployError, cleanProjectName, deployCloudflare, prepareCloudflare } from '../deploy/cloudflare';
import { cleanRepoName, deployGitHub, prepareGitHub } from '../deploy/github';
import { BRIDGE_CSS, BRIDGE_JS } from './bridge';
import { buildSite, writeFiles, zipFiles } from './build';
import { ICON_CHOICES } from './icons';
import { NotFoundError, deleteSite, duplicateSite, listSites, loadSite, saveSite, uniqueId, uploadPath, writeUpload } from './store';

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml',
  '.json': 'application/json',
  '.ico': 'image/x-icon',
  '.map': 'application/json',
};

const MAX_UPLOAD = 20 * 1024 * 1024;
const MAX_JSON = 4 * 1024 * 1024;

interface Job {
  status: 'running' | 'done' | 'error';
  log: string[];
  url?: string;
  error?: string;
}

export interface AppOptions {
  token: string;
  port: number;
  /** Folder with the built UI (index.html and assets). */
  uiDir: string;
}

class UserError extends Error {
  constructor(
    message: string,
    readonly status: 400 | 404 | 413 | 409 = 400,
  ) {
    super(message);
  }
}

export function createApp(opts: AppOptions): Hono {
  const app = new Hono();
  const allowedHosts = new Set([`127.0.0.1:${opts.port}`, `localhost:${opts.port}`]);
  const allowedOrigins = new Set([`http://127.0.0.1:${opts.port}`, `http://localhost:${opts.port}`]);
  const tokenBytes = Buffer.from(opts.token);
  const previews = new Map<string, Map<string, string | Uint8Array>>();
  const jobs = new Map<string, Job>();

  const refreshPreview = (id: string) => {
    const { files } = buildSite(loadSite(id), { editor: true });
    previews.set(id, new Map(files.map((f) => [f.path, f.data])));
  };

  // ----- guards for every request -----
  app.use('*', async (c, next) => {
    // Blocks DNS rebinding: the browser must be talking to this exact local address.
    if (!allowedHosts.has(c.req.header('host') ?? '')) return c.text('Forbidden', 403);
    const origin = c.req.header('origin');
    if (origin && !allowedOrigins.has(origin)) return c.text('Forbidden', 403);
    await next();
    c.header('X-Content-Type-Options', 'nosniff');
    c.header('Referrer-Policy', 'no-referrer');
    c.header('Cross-Origin-Resource-Policy', 'same-origin');
    c.header('Cache-Control', 'no-store');
  });

  app.use('/api/*', async (c, next) => {
    const given = Buffer.from(c.req.header('x-sf-token') ?? '');
    if (given.length !== tokenBytes.length || !timingSafeEqual(given, tokenBytes)) return c.json({ error: 'Your session has expired. Please restart Siteforge.' }, 401);
    if (c.req.header('sec-fetch-site') && !['same-origin', 'none'].includes(c.req.header('sec-fetch-site')!)) return c.json({ error: 'Forbidden' }, 403);
    await next();
  });

  app.onError((err, c) => {
    if (err instanceof NotFoundError) return c.json({ error: 'This site could not be found. It may have been deleted.' }, 404);
    if (err instanceof UserError) return c.json({ error: err.message }, err.status);
    if (err instanceof ZodError) return c.json({ error: 'Some of the site data is not valid, so it was not saved.', details: err.issues.slice(0, 5).map((i) => `${i.path.join('.')}: ${i.message}`) }, 400);
    console.error(err);
    return c.json({ error: 'Something went wrong inside Siteforge. Please try again.' }, 500);
  });

  const readJson = async (c: Context): Promise<any> => {
    if (Number(c.req.header('content-length') ?? 0) > MAX_JSON) throw new UserError('That is too much data at once.', 413);
    try {
      return await c.req.json();
    } catch {
      throw new UserError('The request could not be read.');
    }
  };

  // ----- knowledge the UI needs -----
  app.get('/api/meta', (c) => {
    const icons: Record<string, string> = {};
    const names = new Set<string>([...ICON_CHOICES, ...SECTIONS.map((s) => s.icon), ...INDUSTRIES.map((i) => i.icon)]);
    for (const name of names) {
      const body = iconBody(name);
      if (body) icons[name] = body;
    }
    return c.json({
      industries: INDUSTRIES.map((i) => ({ id: i.id, label: i.label, group: i.group, icon: i.icon })),
      styles: Object.values(STYLES).map((s) => ({ id: s.id, label: s.label, description: s.description, mode: s.mode })),
      palettes: PALETTES,
      fontPairs: FONT_PAIRS.map((f) => ({ id: f.id, label: f.label, styles: f.styles })),
      sections: SECTIONS.map((s) => ({ type: s.type, label: s.label, description: s.description, category: s.category, icon: s.icon, fields: s.fields, variants: s.variants.map((v) => ({ id: v.id, label: v.label })) })),
      iconChoices: ICON_CHOICES.filter((n) => icons[n]),
      icons,
    });
  });

  app.post('/api/understand', async (c) => {
    const body = await readJson(c);
    return c.json(understand(String(body.description ?? '').slice(0, 2000)));
  });

  // ----- sites -----
  app.get('/api/sites', (c) => c.json(listSites()));

  app.post('/api/sites', async (c) => {
    const answers = await readJson(c);
    if (typeof answers?.name !== 'string' || !answers.name.trim()) throw new UserError('Please give your site a name.');
    const { spec, understanding } = compose({ ...answers, name: answers.name.slice(0, 80), description: String(answers.description ?? '').slice(0, 2000) });
    const id = uniqueId(spec.id.replace(/-[a-z0-9]{1,5}$/, ''));
    const saved = saveSite(id, spec);
    refreshPreview(id);
    return c.json({ spec: saved, understanding });
  });

  app.get('/api/sites/:id', (c) => c.json(loadSite(c.req.param('id'))));

  app.put('/api/sites/:id', async (c) => {
    const id = c.req.param('id');
    loadSite(id); // must exist
    const data = await readJson(c);
    saveSite(id, data);
    refreshPreview(id);
    return c.json({ ok: true });
  });

  app.delete('/api/sites/:id', (c) => {
    deleteSite(c.req.param('id'));
    previews.delete(c.req.param('id'));
    return c.json({ ok: true });
  });

  app.post('/api/sites/:id/duplicate', (c) => c.json(duplicateSite(c.req.param('id'))));

  app.post('/api/sites/:id/shuffle', async (c) => {
    const spec = loadSite(c.req.param('id'));
    const body = await readJson(c);
    const seed = hashString(`${spec.seed}:${Date.now()}:${Math.random()}`);
    return c.json(shuffle(spec, seed, { layout: !!body.layout, colors: !!body.colors, fonts: !!body.fonts, style: !!body.style }));
  });

  app.post('/api/sites/:id/section', async (c) => {
    const spec = loadSite(c.req.param('id'));
    const body = await readJson(c);
    const section = newSection(spec, String(body.type ?? ''));
    if (!section) throw new UserError('That kind of section does not exist.');
    return c.json(section);
  });

  app.post('/api/sites/:id/upload', async (c) => {
    const id = c.req.param('id');
    loadSite(id);
    if (Number(c.req.header('content-length') ?? 0) > MAX_UPLOAD) throw new UserError('That picture is too large. Please use one under 20 MB.', 413);
    const input = Buffer.from(await c.req.arrayBuffer());
    if (!input.length) throw new UserError('The picture was empty.');
    if (input.length > MAX_UPLOAD) throw new UserError('That picture is too large. Please use one under 20 MB.', 413);
    let output: Buffer;
    try {
      // Re-encoding strips location data and anything else hidden in the file.
      const sharp = (await import('sharp')).default;
      output = await sharp(input, { limitInputPixels: 80_000_000, animated: false })
        .rotate()
        .resize({ width: 2000, height: 2000, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 82 })
        .toBuffer();
    } catch {
      throw new UserError('That file could not be read as a picture. Please use a JPG, PNG or WebP image.');
    }
    const name = `${createHash('sha256').update(output).digest('hex').slice(0, 16)}.webp`;
    return c.json({ src: writeUpload(id, name, output) });
  });

  app.get('/api/sites/:id/audit', (c) => {
    const { issues } = buildSite(loadSite(c.req.param('id')));
    return c.json({ issues, blocked: hasBlockingIssues(issues) });
  });

  app.get('/api/sites/:id/export', (c) => {
    const spec = loadSite(c.req.param('id'));
    const { files, issues } = buildSite(spec);
    if (hasBlockingIssues(issues)) throw new UserError('The site has problems that must be fixed before it can be exported. Open the check-up to see them.', 409);
    const zip = zipFiles(files);
    return new Response(zip as unknown as BodyInit, { headers: { 'Content-Type': 'application/zip', 'Content-Disposition': `attachment; filename="${spec.id}.zip"` } });
  });

  // ----- publishing -----
  const startJob = (run: (job: Job, log: (line: string) => void) => Promise<string>): string => {
    const id = Math.random().toString(36).slice(2, 12);
    const job: Job = { status: 'running', log: [] };
    jobs.set(id, job);
    const log = (line: string) => {
      job.log.push(line.slice(0, 400));
      if (job.log.length > 200) job.log.splice(0, job.log.length - 200);
    };
    run(job, log)
      .then((url) => {
        job.status = 'done';
        job.url = url;
      })
      .catch((err) => {
        job.status = 'error';
        job.error = err instanceof DeployError || err instanceof UserError ? err.message : 'Publishing failed unexpectedly. Please try again.';
        if (!(err instanceof DeployError)) console.error(err);
      });
    return id;
  };

  const checkedBuild = (id: string, url: string, mutate: (spec: ReturnType<typeof loadSite>) => void) => {
    const spec = loadSite(id);
    spec.url = url;
    mutate(spec);
    const built = buildSite(spec);
    if (hasBlockingIssues(built.issues)) throw new UserError('The site has problems that must be fixed before publishing. Open the check-up to see them.', 409);
    return { spec, files: built.files };
  };

  app.post('/api/sites/:id/publish/cloudflare', async (c) => {
    const id = c.req.param('id');
    const spec = loadSite(id);
    const body = await readJson(c);
    const wanted = cleanProjectName(String(body.project || spec.deploy.cloudflare?.project || spec.business.name));
    return c.json({
      job: startJob(async (_job, log) => {
        const target = await prepareCloudflare(wanted, log);
        const built = checkedBuild(id, target.url, (s) => {
          s.deploy.cloudflare = target;
        });
        const dir = mkdtempSync(join(tmpdir(), 'siteforge-'));
        try {
          writeFiles(dir, built.files);
          await deployCloudflare(dir, target.project, log);
        } finally {
          rmSync(dir, { recursive: true, force: true });
        }
        saveSite(id, built.spec);
        return target.url;
      }),
    });
  });

  app.post('/api/sites/:id/publish/github', async (c) => {
    const id = c.req.param('id');
    const spec = loadSite(id);
    const body = await readJson(c);
    const token = String(body.token ?? '').trim();
    if (!/^[A-Za-z0-9_]{20,255}$/.test(token)) throw new UserError('That does not look like a GitHub access token. Please copy it again.');
    const repoName = cleanRepoName(String(body.repo || spec.deploy.github?.repo?.split('/')[1] || spec.id));
    return c.json({
      job: startJob(async (_job, log) => {
        log('Checking your GitHub access...');
        const target = await prepareGitHub(token, repoName);
        const built = checkedBuild(id, target.url, (s) => {
          s.deploy.github = { repo: `${target.login}/${target.repo}`, url: target.url };
        });
        await deployGitHub(token, target, built.files, log);
        saveSite(id, built.spec);
        return target.url;
      }),
    });
  });

  app.get('/api/jobs/:id', (c) => {
    const job = jobs.get(c.req.param('id'));
    if (!job) throw new UserError('Unknown job', 404);
    return c.json(job);
  });

  // ----- live preview (read-only, no token: an iframe cannot send one) -----
  app.get('/__sf/bridge.js', (c) => c.body(BRIDGE_JS, 200, { 'Content-Type': TYPES['.js']! }));
  app.get('/__sf/bridge.css', (c) => c.body(BRIDGE_CSS, 200, { 'Content-Type': TYPES['.css']! }));

  app.get('/preview/:id/*', (c) => {
    const id = c.req.param('id');
    if (c.req.header('sec-fetch-site') && c.req.header('sec-fetch-site') !== 'same-origin') return c.text('Forbidden', 403);
    if (!previews.has(id)) refreshPreview(id);
    const files = previews.get(id)!;
    let rel = decodeURIComponent(new URL(c.req.url).pathname.slice(`/preview/${id}/`.length));
    if (rel === '' || rel.endsWith('/')) rel += 'index.html';
    const data = files.get(rel) ?? files.get(`${rel}/index.html`);
    if (data === undefined) return c.text('Not found', 404);
    const type = TYPES[extname(rel) || '.html'] ?? 'application/octet-stream';
    if (typeof data === 'string' && rel.endsWith('.html')) {
      const page = data.replace('</head>', '<link rel="stylesheet" href="/__sf/bridge.css"><script src="/__sf/bridge.js" defer></script></head>');
      return c.body(page, 200, { 'Content-Type': type, 'Content-Security-Policy': `frame-ancestors 'self'` });
    }
    return c.body(data as never, 200, { 'Content-Type': type });
  });

  // Thumbnails of uploaded pictures for the editor.
  app.get('/uploads/:id/:name', (c) => {
    if (c.req.header('sec-fetch-site') && c.req.header('sec-fetch-site') !== 'same-origin') return c.text('Forbidden', 403);
    const file = uploadPath(c.req.param('id'), c.req.param('name'));
    if (!file) return c.text('Not found', 404);
    return c.body(readFileSync(file) as never, 200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream' });
  });

  // ----- the app itself -----
  const uiRoot = resolve(opts.uiDir);
  const appCsp = `default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self'; frame-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'`;
  app.get('*', (c) => {
    const pathname = decodeURIComponent(new URL(c.req.url).pathname);
    const file = normalize(join(uiRoot, pathname));
    if (file.startsWith(uiRoot) && pathname !== '/' && existsSync(file) && extname(file)) {
      return c.body(readFileSync(file) as never, 200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream' });
    }
    const index = join(uiRoot, 'index.html');
    if (!existsSync(index)) return c.text('The Siteforge interface has not been built yet. Run "npm run build" first.', 500);
    const page = readFileSync(index, 'utf8').replace('__SF_TOKEN__', opts.token);
    return c.body(page, 200, { 'Content-Type': TYPES['.html']!, 'Content-Security-Policy': appCsp, 'X-Frame-Options': 'DENY' });
  });

  return app;
}

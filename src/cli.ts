/** Entry point: `siteforge` starts the app, `siteforge build <site.json> [folder]` builds without the app. */
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve } from '@hono/node-server';
import { auditSite, hasBlockingIssues } from './core/audit';
import { renderSite } from './core/render';
import { parseSpec } from './core/spec';
import { createApp } from './server/app';
import { writeFiles } from './server/build';
import { SITES_DIR } from './server/store';

const here = dirname(fileURLToPath(import.meta.url));

function findUiDir(): string {
  // Built package: dist/cli.js next to dist/ui. From source: src/cli.ts, UI in dist/ui.
  // The built UI has an assets folder; the source folder (src/ui) does not.
  for (const candidate of [join(here, 'ui'), join(here, '..', 'dist', 'ui')]) {
    if (existsSync(join(candidate, 'index.html')) && existsSync(join(candidate, 'assets'))) return candidate;
  }
  return join(here, 'ui');
}

function portFree(port: number): Promise<boolean> {
  return new Promise((done) => {
    const probe = createServer();
    probe.once('error', () => done(false));
    probe.once('listening', () => probe.close(() => done(true)));
    probe.listen(port, '127.0.0.1');
  });
}

async function start(args: string[]): Promise<void> {
  const wanted = Number(args[args.indexOf('--port') + 1]) || 4321;
  let port = wanted;
  while (!(await portFree(port))) {
    if (++port > wanted + 50) throw new Error('No free port found. Close other programs and try again.');
  }
  const token = randomBytes(32).toString('base64url');
  const app = createApp({ token, port, uiDir: findUiDir() });
  serve({ fetch: app.fetch, port, hostname: '127.0.0.1' });
  const url = `http://127.0.0.1:${port}`;
  console.log(`\n  Siteforge is running at ${url}\n  Your sites are saved in ${SITES_DIR}\n  Press Ctrl+C to stop.\n`);
  if (!args.includes('--no-open')) {
    try {
      const open = (await import('open')).default;
      await open(url);
    } catch {
      console.log(`  Open ${url} in your browser to begin.`);
    }
  }
}

function build(args: string[]): void {
  const [input, output = 'out'] = args;
  if (!input) {
    console.error('Usage: siteforge build <site.json> [output-folder]');
    process.exit(1);
  }
  const spec = parseSpec(JSON.parse(readFileSync(resolve(input), 'utf8')));
  const { files, uploads } = renderSite(spec);
  const uploadsDir = join(dirname(resolve(input)), 'uploads');
  for (const rel of uploads) {
    const file = join(uploadsDir, rel.replace(/^uploads\//, ''));
    if (existsSync(file)) files.push({ path: `assets/${rel}`, data: readFileSync(file) });
  }
  const issues = auditSite(spec, files);
  for (const issue of issues) console.log(`  [${issue.level}] ${issue.message}${issue.file ? ` (${issue.file})` : ''}`);
  if (hasBlockingIssues(issues)) {
    console.error('\nThe site has errors and was not built.');
    process.exit(1);
  }
  writeFiles(resolve(output), files);
  console.log(`\nBuilt ${files.length} files into ${resolve(output)}`);
}

const [command, ...rest] = process.argv.slice(2);
if (command === 'build') build(rest);
else if (command === '--help' || command === '-h' || command === 'help') {
  console.log('Siteforge\n\n  siteforge                 Start the app in your browser\n  siteforge --port 5000     Use a different port\n  siteforge --no-open       Do not open the browser automatically\n  siteforge build <site.json> [folder]   Build a saved site into a folder');
} else {
  start(command ? [command, ...rest] : rest).catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  });
}

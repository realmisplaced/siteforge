/** Saves sites on the user's own computer: one folder per site with site.json and uploads/. */
import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync, cpSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { parseSpec, type SiteSpec } from '../core/spec';

export const SITES_DIR = resolve(process.env.SITEFORGE_HOME ?? join(homedir(), 'siteforge-sites'));

const ID_RE = /^[a-z0-9][a-z0-9-]{0,59}$/;
const UPLOAD_NAME_RE = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,80}$/;

export class NotFoundError extends Error {}

export function assertId(id: string): string {
  if (!ID_RE.test(id)) throw new NotFoundError('Unknown site');
  return id;
}

export function siteDir(id: string): string {
  return join(SITES_DIR, assertId(id));
}

export interface SiteSummary {
  id: string;
  name: string;
  industry: string;
  brand: string;
  mode: string;
  pages: number;
  updatedAt: number;
  url: string;
}

export function listSites(): SiteSummary[] {
  if (!existsSync(SITES_DIR)) return [];
  const out: SiteSummary[] = [];
  for (const entry of readdirSync(SITES_DIR, { withFileTypes: true })) {
    if (!entry.isDirectory() || !ID_RE.test(entry.name)) continue;
    const file = join(SITES_DIR, entry.name, 'site.json');
    try {
      const spec = parseSpec(JSON.parse(readFileSync(file, 'utf8')));
      out.push({
        id: entry.name,
        name: spec.business.name,
        industry: spec.industry,
        brand: spec.theme.brand,
        mode: spec.theme.mode,
        pages: spec.pages.length,
        updatedAt: statSync(file).mtimeMs,
        url: spec.url,
      });
    } catch {
      // Not a readable site; leave it alone.
    }
  }
  return out.sort((a, b) => b.updatedAt - a.updatedAt);
}

export function loadSite(id: string): SiteSpec {
  const file = join(siteDir(id), 'site.json');
  if (!existsSync(file)) throw new NotFoundError('Unknown site');
  return parseSpec(JSON.parse(readFileSync(file, 'utf8')));
}

/** Validates and writes the spec. The folder name is the id, whatever the spec says. */
export function saveSite(id: string, data: unknown): SiteSpec {
  const spec = parseSpec(data);
  spec.id = assertId(id);
  const dir = siteDir(id);
  mkdirSync(join(dir, 'uploads'), { recursive: true });
  // Write to a temporary file first so a crash can never leave a half-written site.
  const tmp = join(dir, `site.json.${randomBytes(4).toString('hex')}.tmp`);
  writeFileSync(tmp, JSON.stringify(spec, null, 2));
  renameSync(tmp, join(dir, 'site.json'));
  return spec;
}

export function uniqueId(base: string): string {
  let id = base.slice(0, 50).replace(/^-+|-+$/g, '') || 'site';
  if (!ID_RE.test(id)) id = 'site';
  let candidate = id;
  let n = 2;
  while (existsSync(join(SITES_DIR, candidate))) candidate = `${id}-${n++}`;
  return candidate;
}

export function deleteSite(id: string): void {
  const dir = siteDir(id);
  if (!existsSync(join(dir, 'site.json'))) throw new NotFoundError('Unknown site');
  rmSync(dir, { recursive: true, force: true });
}

export function duplicateSite(id: string): SiteSpec {
  const spec = loadSite(id);
  const newId = uniqueId(`${id.replace(/-\d+$/, '')}-copy`);
  cpSync(siteDir(id), siteDir(newId), { recursive: true });
  spec.business.name = `${spec.business.name} (copy)`.slice(0, 80);
  spec.url = '';
  return saveSite(newId, spec);
}

export function uploadPath(id: string, name: string): string | null {
  if (!UPLOAD_NAME_RE.test(name) || name.includes('..')) return null;
  const file = join(siteDir(id), 'uploads', name);
  return existsSync(file) ? file : null;
}

export function writeUpload(id: string, name: string, data: Uint8Array): string {
  if (!UPLOAD_NAME_RE.test(name)) throw new Error('Bad file name');
  const dir = join(siteDir(id), 'uploads');
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, name), data);
  return `uploads/${name}`;
}

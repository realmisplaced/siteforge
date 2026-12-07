/** Builds the publishable files of a saved site (rendered pages plus the user's uploads). */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { zipSync } from 'fflate';
import { auditSite, type AuditIssue } from '../core/audit';
import { renderSite, type OutFile } from '../core/render';
import type { SiteSpec } from '../core/spec';
import { uploadPath } from './store';

export interface Built {
  files: OutFile[];
  issues: AuditIssue[];
}

export function buildSite(spec: SiteSpec, opts: { editor?: boolean } = {}): Built {
  const { files, uploads } = renderSite(spec, opts);
  for (const rel of uploads) {
    const file = uploadPath(spec.id, rel.replace(/^uploads\//, ''));
    if (file) files.push({ path: `assets/${rel}`, data: readFileSync(file) });
  }
  return { files, issues: opts.editor ? [] : auditSite(spec, files) };
}

export function writeFiles(dir: string, files: OutFile[]): void {
  rmSync(dir, { recursive: true, force: true });
  for (const f of files) {
    const target = join(dir, f.path);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, f.data);
  }
}

export function zipFiles(files: OutFile[]): Uint8Array {
  const entries: Record<string, Uint8Array> = {};
  for (const f of files) entries[f.path] = typeof f.data === 'string' ? new TextEncoder().encode(f.data) : f.data;
  return zipSync(entries, { level: 6 });
}

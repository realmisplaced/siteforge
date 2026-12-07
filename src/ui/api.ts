/** Talks to the local Siteforge server. */
import type { Section, SiteSpec } from '../core/spec';
import type { Field } from '../core/sections/types';
import type { AuditIssue } from '../core/audit';
import type { Understanding, Answers } from '../core/brain';

export type { Answers, AuditIssue, Field, Section, SiteSpec, Understanding };

const token = document.querySelector<HTMLMetaElement>('meta[name="sf-token"]')?.content ?? '';

export class ApiError extends Error {}

async function request(method: string, path: string, body?: unknown, raw?: BodyInit): Promise<Response> {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers: { 'X-SF-Token': token, ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}) },
      body: raw ?? (body !== undefined ? JSON.stringify(body) : undefined),
    });
  } catch {
    throw new ApiError('Siteforge is not running any more. Start it again and reload this page.');
  }
  if (!res.ok) {
    let message = 'Something went wrong. Please try again.';
    try {
      message = (await res.json()).error ?? message;
    } catch {
      // keep default
    }
    throw new ApiError(message);
  }
  return res;
}

const json = async <T>(method: string, path: string, body?: unknown): Promise<T> => (await request(method, path, body)).json();

export interface SectionMeta {
  type: string;
  label: string;
  description: string;
  category: string;
  icon: string;
  fields: Field[];
  variants: { id: string; label: string }[];
}

export interface Meta {
  industries: { id: string; label: string; group: string; icon: string }[];
  styles: { id: string; label: string; description: string; mode: string }[];
  palettes: { id: string; label: string; brand: string; accent: string; moods: string[] }[];
  fontPairs: { id: string; label: string; styles: string[] }[];
  sections: SectionMeta[];
  iconChoices: string[];
  icons: Record<string, string>;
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

export interface Job {
  status: 'running' | 'done' | 'error';
  log: string[];
  url?: string;
  error?: string;
}

export const api = {
  meta: () => json<Meta>('GET', '/meta'),
  understand: (description: string) => json<Understanding>('POST', '/understand', { description }),
  sites: () => json<SiteSummary[]>('GET', '/sites'),
  create: (answers: Answers) => json<{ spec: SiteSpec; understanding: Understanding }>('POST', '/sites', answers),
  load: (id: string) => json<SiteSpec>('GET', `/sites/${id}`),
  save: (spec: SiteSpec) => json<{ ok: true }>('PUT', `/sites/${spec.id}`, spec),
  remove: (id: string) => json<{ ok: true }>('DELETE', `/sites/${id}`),
  duplicate: (id: string) => json<SiteSpec>('POST', `/sites/${id}/duplicate`, {}),
  shuffle: (id: string, what: { layout?: boolean; colors?: boolean; fonts?: boolean; style?: boolean }) => json<SiteSpec>('POST', `/sites/${id}/shuffle`, what),
  newSection: (id: string, type: string) => json<Section>('POST', `/sites/${id}/section`, { type }),
  upload: async (id: string, file: File) => (await request('POST', `/sites/${id}/upload`, undefined, file)).json() as Promise<{ src: string }>,
  audit: (id: string) => json<{ issues: AuditIssue[]; blocked: boolean }>('GET', `/sites/${id}/audit`),
  exportZip: async (id: string) => (await request('GET', `/sites/${id}/export`)).blob(),
  publishCloudflare: (id: string, project: string) => json<{ job: string }>('POST', `/sites/${id}/publish/cloudflare`, { project }),
  publishGitHub: (id: string, token: string, repo: string) => json<{ job: string }>('POST', `/sites/${id}/publish/github`, { token, repo }),
  job: (id: string) => json<Job>('GET', `/jobs/${id}`),
};

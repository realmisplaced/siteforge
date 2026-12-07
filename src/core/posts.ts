/** Blog helpers: stable addresses for posts and a small, safe text format for their content. */
import { html, slugify, type Safe } from './html';
import type { Post, SiteSpec } from './spec';

/** Address part of every post (unique), in the order of spec.posts. */
export function postSlugs(spec: SiteSpec): Map<string, string> {
  const used = new Set<string>();
  const out = new Map<string, string>();
  for (const post of spec.posts) {
    const base = slugify(post.title) === 'page' ? 'post' : slugify(post.title);
    let slug = base;
    let n = 2;
    while (used.has(slug)) slug = `${base}-${n++}`;
    used.add(slug);
    out.set(post.id, slug);
  }
  return out;
}

/** Newest first when dates are given as YYYY-MM-DD; otherwise the order the user chose. */
export function sortedPosts(spec: SiteSpec): Post[] {
  const dated = spec.posts.every((p) => /^[0-9]{4}-[0-9]{2}-[0-9]{2}/.test(p.date));
  return dated ? [...spec.posts].sort((a, b) => b.date.localeCompare(a.date)) : spec.posts;
}

export function formatDate(date: string, lang: string): string {
  const m = /^([0-9]{4})-([0-9]{2})-([0-9]{2})/.exec(date);
  if (!m) return date;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  try {
    return new Intl.DateTimeFormat(lang || 'en', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }).format(d);
  } catch {
    return date;
  }
}

/**
 * Turns the post text into markup. Supported: paragraphs separated by an empty
 * line, "## Heading", "### Small heading", lines starting with "- " as a list,
 * and "> " as a quote. Everything is escaped; no HTML passes through.
 */
export function postBody(text: string): Safe {
  const blocks = String(text ?? '')
    .replace(/\r/g, '')
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean);
  return html`${blocks.map((block) => {
    const lines = block.split('\n').map((l) => l.trim());
    if (block.startsWith('### ')) return html`<h3>${block.slice(4)}</h3>`;
    if (block.startsWith('## ')) return html`<h2>${block.slice(3)}</h2>`;
    if (lines.every((l) => l.startsWith('- '))) return html`<ul>${lines.map((l) => html`<li>${l.slice(2)}</li>`)}</ul>`;
    if (lines.every((l) => l.startsWith('> '))) return html`<blockquote>${lines.map((l) => l.slice(2)).join(' ')}</blockquote>`;
    return html`<p>${lines.join(' ')}</p>`;
  })}`;
}

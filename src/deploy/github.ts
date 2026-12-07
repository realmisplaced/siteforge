/**
 * Publishes files to GitHub Pages through the GitHub API.
 * The access token is used for these requests only and is never written to disk.
 */
import type { OutFile } from '../core/render';
import { DeployError, type Log } from './cloudflare';

const API = 'https://api.github.com';
const REPO_RE = /^[A-Za-z0-9._-]{1,100}$/;

export function cleanRepoName(name: string): string {
  const cleaned = name.replace(/[^A-Za-z0-9._-]+/g, '-').replace(/^[-.]+|[-.]+$/g, '').slice(0, 100);
  return REPO_RE.test(cleaned) ? cleaned : 'my-site';
}

class GitHub {
  constructor(private readonly token: string) {}

  async call(method: string, path: string, body?: unknown): Promise<{ status: number; data: any }> {
    const res = await fetch(`${API}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${this.token}`,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        'User-Agent': 'siteforge',
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    let data: any = null;
    try {
      data = await res.json();
    } catch {
      // No body.
    }
    return { status: res.status, data };
  }

  async must(method: string, path: string, body: unknown, what: string): Promise<any> {
    const { status, data } = await this.call(method, path, body);
    if (status >= 300) throw new DeployError(explain(status, data, what));
    return data;
  }
}

function explain(status: number, data: any, what: string): string {
  if (status === 401) return 'GitHub did not accept the access token. Please check that you copied all of it and that it has not expired.';
  if (status === 403 || status === 404) return `GitHub refused to ${what}. The access token probably lacks permission. It needs "Contents", "Pages" and "Administration" set to "Read and write".`;
  return `GitHub could not ${what}${data?.message ? `: ${String(data.message).slice(0, 200)}` : '.'}`;
}

export interface GitHubTarget {
  login: string;
  repo: string;
  url: string;
}

/** Checks the token and works out where the site will live. */
export async function prepareGitHub(token: string, repoName: string): Promise<GitHubTarget> {
  const gh = new GitHub(token);
  const user = await gh.must('GET', '/user', undefined, 'read your account');
  const login = String(user.login);
  const repo = cleanRepoName(repoName);
  const url = repo.toLowerCase() === `${login.toLowerCase()}.github.io` ? `https://${login.toLowerCase()}.github.io/` : `https://${login.toLowerCase()}.github.io/${repo}/`;
  return { login, repo, url };
}

export async function deployGitHub(token: string, target: GitHubTarget, files: OutFile[], log: Log): Promise<void> {
  const gh = new GitHub(token);
  const base = `/repos/${target.login}/${target.repo}`;

  const existing = await gh.call('GET', base);
  if (existing.status === 404) {
    log(`Creating the repository "${target.repo}"...`);
    await gh.must('POST', '/user/repos', { name: target.repo, description: 'Website built with Siteforge', private: false, auto_init: true, has_issues: false, has_wiki: false }, 'create the repository');
    // GitHub needs a moment before a new repository accepts files.
    await new Promise((r) => setTimeout(r, 2500));
  } else if (existing.status >= 300) {
    throw new DeployError(explain(existing.status, existing.data, 'open the repository'));
  }

  log(`Uploading ${files.length} files...`);
  const tree: { path: string; mode: '100644'; type: 'blob'; sha: string }[] = [];
  const queue = [...files];
  let done = 0;
  const worker = async () => {
    for (let f = queue.shift(); f; f = queue.shift()) {
      const content = Buffer.from(typeof f.data === 'string' ? Buffer.from(f.data, 'utf8') : f.data).toString('base64');
      const blob = await gh.must('POST', `${base}/git/blobs`, { content, encoding: 'base64' }, 'upload a file');
      tree.push({ path: f.path, mode: '100644', type: 'blob', sha: blob.sha });
      if (++done % 10 === 0) log(`Uploaded ${done} of ${files.length} files...`);
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);

  log('Saving the new version...');
  const newTree = await gh.must('POST', `${base}/git/trees`, { tree }, 'save the files');
  const commit = await gh.must('POST', `${base}/git/commits`, { message: 'Publish site with Siteforge', tree: newTree.sha, parents: [] }, 'save the new version');
  const update = await gh.call('PATCH', `${base}/git/refs/heads/gh-pages`, { sha: commit.sha, force: true });
  if (update.status >= 300) {
    await gh.must('POST', `${base}/git/refs`, { ref: 'refs/heads/gh-pages', sha: commit.sha }, 'publish the new version');
  }

  log('Switching on GitHub Pages...');
  const source = { source: { branch: 'gh-pages', path: '/' } };
  const pages = await gh.call('POST', `${base}/pages`, source);
  if (pages.status === 409) await gh.call('PUT', `${base}/pages`, source);
  else if (pages.status >= 300) throw new DeployError(explain(pages.status, pages.data, 'switch on GitHub Pages'));
  log('Done. GitHub usually needs one or two minutes before the site appears.');
}

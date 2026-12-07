/**
 * Publishes a folder to Cloudflare Pages using Cloudflare's own tool, Wrangler.
 * Wrangler handles the sign-in in the browser and keeps the credentials itself;
 * Siteforge never sees or stores them.
 */
import { spawn } from 'node:child_process';

export type Log = (line: string) => void;

const PROJECT_RE = /^[a-z0-9][a-z0-9-]{0,56}[a-z0-9]$/;

export function cleanProjectName(name: string): string {
  const cleaned = name
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 58);
  return PROJECT_RE.test(cleaned) ? cleaned : `site-${cleaned || 'new'}`.slice(0, 58).replace(/-+$/, '');
}

interface RunResult {
  code: number;
  output: string;
}

function wrangler(args: string[], log: Log, timeoutMs = 10 * 60_000): Promise<RunResult> {
  return new Promise((resolve) => {
    // Arguments are fixed strings or validated names/paths, quoted for the shell.
    const quoted = ['--yes', 'wrangler@4', ...args].map((a) => (/^[a-zA-Z0-9@._=:\/-]+$/.test(a) ? a : `"${a.replace(/"/g, '')}"`));
    const child = spawn('npx', quoted, {
      shell: true,
      windowsHide: true,
      env: { ...process.env, WRANGLER_SEND_METRICS: 'false', FORCE_COLOR: '0', NO_COLOR: '1' },
    });
    let output = '';
    const onData = (chunk: Buffer) => {
      const text = chunk.toString('utf8').replace(/\u001b\[[0-9;]*[a-zA-Z]/g, '');
      output += text;
      for (const line of text.split(/\r?\n/)) if (line.trim()) log(line.trim());
    };
    child.stdout.on('data', onData);
    child.stderr.on('data', onData);
    const timer = setTimeout(() => child.kill(), timeoutMs);
    child.on('error', (err) => {
      clearTimeout(timer);
      resolve({ code: 1, output: `${output}\n${err.message}` });
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      resolve({ code: code ?? 1, output });
    });
  });
}

export class DeployError extends Error {}

export interface CloudflareResult {
  project: string;
  url: string;
}

/** Signs in if needed and makes sure the project exists. Returns the site's public address. */
export async function prepareCloudflare(projectName: string, log: Log): Promise<CloudflareResult> {
  const project = cleanProjectName(projectName);

  log('Checking your Cloudflare sign-in...');
  const who = await wrangler(['whoami'], () => {});
  if (who.code !== 0 || /not authenticated|not logged in/i.test(who.output)) {
    log('Opening your browser so you can sign in to Cloudflare. Click "Allow" there, then come back.');
    const login = await wrangler(['login'], log);
    if (login.code !== 0) throw new DeployError('The Cloudflare sign-in did not finish. Please try again and click "Allow" in the browser window.');
  }

  log(`Setting up the project "${project}"...`);
  const create = await wrangler(['pages', 'project', 'create', project, '--production-branch', 'main'], () => {});
  let url = /https:\/\/[a-z0-9-]+\.pages\.dev/.exec(create.output)?.[0] ?? '';
  if (create.code !== 0 && !/already exists|already taken|8000002/i.test(create.output)) {
    throw new DeployError(`Cloudflare could not create the project. ${lastLine(create.output)}`);
  }
  if (!url) {
    // Existing project: read its address from the project list.
    const list = await wrangler(['pages', 'project', 'list'], () => {});
    const row = list.output.split(/\r?\n/).find((l) => new RegExp(`\\b${project}\\b`).test(l));
    url = (row && /[a-z0-9-]+\.pages\.dev/.exec(row)?.[0]) ? `https://${/[a-z0-9-]+\.pages\.dev/.exec(row!)![0]}` : `https://${project}.pages.dev`;
  }
  return { project, url };
}

export async function deployCloudflare(dir: string, project: string, log: Log): Promise<void> {
  log('Uploading your site...');
  const run = await wrangler(['pages', 'deploy', dir, '--project-name', project, '--branch', 'main', '--commit-dirty=true'], log);
  if (run.code !== 0) throw new DeployError(`The upload to Cloudflare failed. ${lastLine(run.output)}`);
}

function lastLine(output: string): string {
  const lines = output.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  return (lines.reverse().find((l) => /error|fail|✘/i.test(l)) ?? lines[0] ?? '').slice(0, 300);
}

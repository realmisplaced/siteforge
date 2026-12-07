import { useEffect, useRef, useState } from 'react';
import { api, type AuditIssue, type Job, type SiteSpec } from './api';
import { Icon, Modal, useToast } from './ui';

type Step = 'check' | 'choose' | 'cloudflare' | 'github' | 'running' | 'done';

const slug = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 50) || 'my-site';

export function Publish({ spec, onClose, onPublished, openSiteTab }: { spec: SiteSpec; onClose: () => void; onPublished: () => void; openSiteTab: () => void }) {
  const toast = useToast();
  const [step, setStep] = useState<Step>('check');
  const [issues, setIssues] = useState<AuditIssue[] | null>(null);
  const [blocked, setBlocked] = useState(false);
  const [project, setProject] = useState(spec.deploy.cloudflare?.project ?? slug(spec.business.name));
  const [repo, setRepo] = useState(spec.deploy.github?.repo.split('/')[1] ?? slug(spec.business.name));
  const [token, setToken] = useState('');
  const [job, setJob] = useState<Job | null>(null);
  const [host, setHost] = useState<'Cloudflare' | 'GitHub'>('Cloudflare');
  const [copied, setCopied] = useState(false);
  const poll = useRef<ReturnType<typeof setInterval>>(undefined);
  const logEnd = useRef<HTMLDivElement>(null);

  useEffect(() => {
    api.audit(spec.id).then(
      (r) => {
        setIssues(r.issues);
        setBlocked(r.blocked);
      },
      (e) => toast(e.message, true),
    );
    return () => clearInterval(poll.current);
  }, [spec.id]);

  useEffect(() => {
    logEnd.current?.scrollIntoView({ block: 'end' });
  }, [job?.log.length]);

  const watch = (jobId: string) => {
    setStep('running');
    setJob({ status: 'running', log: [] });
    poll.current = setInterval(async () => {
      try {
        const j = await api.job(jobId);
        setJob(j);
        if (j.status !== 'running') {
          clearInterval(poll.current);
          if (j.status === 'done') {
            setStep('done');
            onPublished();
          }
        }
      } catch {
        clearInterval(poll.current);
        setJob({ status: 'error', log: [], error: 'Lost contact with Siteforge. Is it still running?' });
      }
    }, 1000);
  };

  const start = async (which: 'cloudflare' | 'github') => {
    try {
      setHost(which === 'cloudflare' ? 'Cloudflare' : 'GitHub');
      const { job: jobId } = which === 'cloudflare' ? await api.publishCloudflare(spec.id, project) : await api.publishGitHub(spec.id, token, repo);
      setToken('');
      watch(jobId);
    } catch (e) {
      toast((e as Error).message, true);
    }
  };

  const download = async () => {
    try {
      const blob = await api.exportZip(spec.id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${spec.id}.zip`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      toast('ZIP file downloaded');
    } catch (e) {
      toast((e as Error).message, true);
    }
  };

  const title = { check: 'Check-up before publishing', choose: 'Where should your site go online?', cloudflare: 'Publish with Cloudflare Pages', github: 'Publish with GitHub Pages', running: 'Publishing...', done: 'Your site is online' }[step];

  return (
    <Modal title={title} onClose={onClose} wide={step === 'choose'}>
      {step === 'check' &&
        (issues === null ? (
          <div className="spinner" />
        ) : (
          <>
            {!blocked && (
              <div className="issue tip" style={{ background: 'color-mix(in srgb, var(--ok) 14%, transparent)' }}>
                <span style={{ color: 'var(--ok)' }}><Icon name="shield-check" /></span>
                <div>
                  <strong>Security and quality checks passed.</strong>
                  <div className="muted small">No unsafe code, strict security headers, readable colours, descriptions on every image.</div>
                </div>
              </div>
            )}
            {issues.map((i, n) => (
              <div className={`issue ${i.level}`} key={n}>
                <Icon name={i.level === 'tip' ? 'info' : 'alert'} />
                <div>
                  {i.message}
                  {i.code === 'no-contact' && (
                    <div>
                      <button className="btn sm" style={{ marginTop: 8 }} onClick={openSiteTab}>
                        Add contact details
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
            {blocked && <p className="muted" style={{ marginTop: 12 }}>The problems marked in red must be fixed before the site can go online.</p>}
            <div className="row" style={{ justifyContent: 'flex-end', marginTop: 18 }}>
              <button className="btn" onClick={onClose}>
                Keep editing
              </button>
              <button className="btn primary" disabled={blocked} onClick={() => setStep('choose')}>
                Continue <Icon name="arrow-right" />
              </button>
            </div>
          </>
        ))}

      {step === 'choose' && (
        <>
          <p className="muted" style={{ marginBottom: 16 }}>All three options are free. Not sure? Cloudflare Pages is the easiest and the fastest.</p>
          <div className="cards wide">
            <button className="pick" onClick={() => setStep('cloudflare')}>
              <Icon name="cloud" className="lg" />
              <strong>Cloudflare Pages (recommended)</strong>
              <span>Free, very fast, unlimited visitors. Includes the strongest security headers. You need a free Cloudflare account.</span>
            </button>
            <button className="pick" onClick={() => setStep('github')}>
              <Icon name="github" className="lg" />
              <strong>GitHub Pages</strong>
              <span>Free hosting from GitHub. Your site's files are also stored in a public repository. You need a free GitHub account.</span>
            </button>
            <button className="pick" onClick={download}>
              <Icon name="download" className="lg" />
              <strong>Download as ZIP</strong>
              <span>Get all the files and upload them to any web host yourself.</span>
            </button>
          </div>
          {(spec.deploy.cloudflare || spec.deploy.github) && (
            <p className="muted small" style={{ marginTop: 14 }}>
              Already online at {[spec.deploy.cloudflare?.url, spec.deploy.github?.url].filter(Boolean).join(' and ')}. Publishing again updates it.
            </p>
          )}
        </>
      )}

      {step === 'cloudflare' && (
        <>
          <p className="muted">Here is what happens:</p>
          <ol className="steps">
            <li>A browser tab opens on cloudflare.com. Sign in, or create a free account first.</li>
            <li>Click <strong>Allow</strong> so Siteforge may upload your site.</li>
            <li>Come back here. Your site goes online within a minute.</li>
          </ol>
          <p className="muted small">Your Cloudflare password never passes through Siteforge. The first time, a small Cloudflare tool is downloaded, which can take a minute.</p>
          <div className="field" style={{ marginTop: 16 }}>
            <label htmlFor="pub-project">Name in the web address</label>
            <input id="pub-project" className="input" value={project} maxLength={58} onChange={(e) => setProject(slug(e.target.value) === 'my-site' && !e.target.value ? '' : e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'))} />
            <span className="muted small">Your site will be at https://{project || 'your-name'}.pages.dev (if that name is free).</span>
          </div>
          <div className="row" style={{ justifyContent: 'space-between', marginTop: 18 }}>
            <button className="btn ghost" onClick={() => setStep('choose')}>
              <Icon name="arrow-left" /> Back
            </button>
            <button className="btn primary" disabled={project.length < 2} onClick={() => start('cloudflare')}>
              <Icon name="rocket" /> Publish now
            </button>
          </div>
        </>
      )}

      {step === 'github' && (
        <>
          <p className="muted">GitHub needs a key (an "access token") so Siteforge may upload your site:</p>
          <ol className="steps">
            <li>
              Open{' '}
              <a href="https://github.com/settings/tokens/new?scopes=repo&description=Siteforge" target="_blank" rel="noopener noreferrer">
                GitHub's token page <Icon name="external" />
              </a>{' '}
              (sign in or create a free account first).
            </li>
            <li>Leave <strong>repo</strong> ticked, choose an expiration of 7 days, and click <strong>Generate token</strong>.</li>
            <li>Copy the token that starts with <code>ghp_</code> and paste it below.</li>
          </ol>
          <p className="muted small">The token is used once for this upload and is not saved anywhere. You can delete it on GitHub right afterwards.</p>
          <div className="field" style={{ marginTop: 16 }}>
            <label htmlFor="pub-token">Access token</label>
            <input id="pub-token" className="input" type="password" autoComplete="off" value={token} onChange={(e) => setToken(e.target.value.trim())} />
          </div>
          <div className="field">
            <label htmlFor="pub-repo">Repository name</label>
            <input id="pub-repo" className="input" value={repo} maxLength={100} onChange={(e) => setRepo(e.target.value.replace(/[^A-Za-z0-9._-]/g, '-'))} />
            <span className="muted small">Your site will be at https://your-username.github.io/{repo || 'name'}/</span>
          </div>
          <div className="row" style={{ justifyContent: 'space-between', marginTop: 18 }}>
            <button className="btn ghost" onClick={() => setStep('choose')}>
              <Icon name="arrow-left" /> Back
            </button>
            <button className="btn primary" disabled={token.length < 20 || !repo} onClick={() => start('github')}>
              <Icon name="rocket" /> Publish now
            </button>
          </div>
        </>
      )}

      {step === 'running' && job && (
        <>
          {job.status === 'running' ? (
            <div className="row">
              <div className="spinner" style={{ margin: 0, width: 26, height: 26, borderWidth: 3 }} />
              <strong>{job.log[job.log.length - 1] ?? `Contacting ${host}...`}</strong>
            </div>
          ) : (
            <div className="issue error">
              <Icon name="alert" />
              <div>
                <strong>Publishing did not work.</strong>
                <div>{job.error}</div>
              </div>
            </div>
          )}
          {job.log.length > 0 && (
            <div className="log">
              {job.log.join('\n')}
              <div ref={logEnd} />
            </div>
          )}
          {job.status === 'error' && (
            <div className="row" style={{ justifyContent: 'flex-end', marginTop: 16 }}>
              <button className="btn primary" onClick={() => setStep(host === 'Cloudflare' ? 'cloudflare' : 'github')}>
                Try again
              </button>
            </div>
          )}
        </>
      )}

      {step === 'done' && job?.url && (
        <div className="success">
          <div className="big-ic"><Icon name="check" className="lg" /></div>
          <p className="muted">
            {host === 'GitHub' ? 'GitHub usually needs one or two minutes before the address works.' : 'It can take a few seconds until the address works the first time.'}
          </p>
          <div className="url-box">
            <input className="input" readOnly value={job.url} aria-label="Address of your site" onFocus={(e) => e.target.select()} />
            <button
              className="btn"
              onClick={() => navigator.clipboard.writeText(job.url!).then(() => (setCopied(true), setTimeout(() => setCopied(false), 2000)))}
            >
              <Icon name={copied ? 'check' : 'copy'} /> {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
          <div className="row" style={{ justifyContent: 'center' }}>
            <a className="btn primary" href={job.url} target="_blank" rel="noopener noreferrer">
              <Icon name="external" /> Open my site
            </a>
            <button className="btn" onClick={onClose}>
              Done
            </button>
          </div>
          <p className="muted small" style={{ marginTop: 16 }}>Changed something later? Click Publish again and the same address is updated.</p>
        </div>
      )}
    </Modal>
  );
}

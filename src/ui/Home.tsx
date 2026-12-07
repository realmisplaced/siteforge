import { useEffect, useState } from 'react';
import { api, type SiteSummary } from './api';
import { Icon, Modal, useMeta, useToast } from './ui';

function timeAgo(ms: number): string {
  const minutes = Math.round((Date.now() - ms) / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  return days === 1 ? 'yesterday' : `${days} days ago`;
}

export function Home({ go }: { go: (to: string) => void }) {
  const meta = useMeta();
  const toast = useToast();
  const [sites, setSites] = useState<SiteSummary[] | null>(null);
  const [confirm, setConfirm] = useState<SiteSummary | null>(null);

  const refresh = () => api.sites().then(setSites, (e) => toast(e.message, true));
  useEffect(() => {
    refresh();
  }, []);

  const logo = (
    <div className="logo">
      <img src="/favicon.svg" alt="" />
      Siteforge
    </div>
  );

  if (!sites) return <div className="building"><div className="spinner" /></div>;

  if (sites.length === 0) {
    return (
      <div className="home">
        <div className="home-top">{logo}</div>
        <div className="empty">
          <h1>Your website, ready in two minutes</h1>
          <p className="muted">Answer a few simple questions. Siteforge builds a modern, secure site for you, lets you change anything, and puts it online for free.</p>
          <button className="btn primary big" onClick={() => go('/new')}>
            <Icon name="sparkles" /> Create my website
          </button>
          <div className="bullets">
            <span><Icon name="check" /> No account needed</span>
            <span><Icon name="check" /> Works offline</span>
            <span><Icon name="check" /> Free hosting</span>
            <span><Icon name="check" /> Everything stays on your computer</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="home">
      <div className="home-top">
        {logo}
        <button className="btn primary" onClick={() => go('/new')}>
          <Icon name="plus" /> New website
        </button>
      </div>
      <h1>Your websites</h1>
      <div className="site-grid">
        {sites.map((s) => (
          <div className="site-card" key={s.id}>
            <button className="site-thumb" onClick={() => go(`/site/${s.id}`)} aria-label={`Open ${s.name}`}>
              <iframe src={`/preview/${s.id}/`} title="" tabIndex={-1} loading="lazy" sandbox="allow-same-origin" />
              <span className="cover" />
            </button>
            <div className="site-info">
              <div>
                <strong>{s.name}</strong>
                <div className="muted small">
                  {meta.industries.find((i) => i.id === s.industry)?.label ?? 'Website'} · edited {timeAgo(s.updatedAt)}
                </div>
                {s.url && (
                  <a className="small" href={s.url} target="_blank" rel="noopener noreferrer">
                    {s.url.replace(/^https:\/\//, '').replace(/\/$/, '')}
                  </a>
                )}
              </div>
              <div className="row">
                <button className="btn sm primary grow" onClick={() => go(`/site/${s.id}`)}>
                  Open
                </button>
                <button
                  className="btn sm icon"
                  title="Make a copy"
                  aria-label={`Make a copy of ${s.name}`}
                  onClick={() => api.duplicate(s.id).then(() => (toast('Copy created'), refresh()), (e) => toast(e.message, true))}
                >
                  <Icon name="copy" />
                </button>
                <button className="btn sm icon danger" title="Delete" aria-label={`Delete ${s.name}`} onClick={() => setConfirm(s)}>
                  <Icon name="trash" />
                </button>
              </div>
            </div>
          </div>
        ))}
        <button className="new-card" onClick={() => go('/new')}>
          <span>
            <Icon name="plus" className="lg" />
            <br />
            New website
          </span>
        </button>
      </div>
      {confirm && (
        <Modal title={`Delete "${confirm.name}"?`} onClose={() => setConfirm(null)}>
          <p className="muted">The site and its pictures are removed from this computer. This cannot be undone. A site that is already online stays online until you remove it at your host.</p>
          <div className="row" style={{ justifyContent: 'flex-end', marginTop: 20 }}>
            <button className="btn" onClick={() => setConfirm(null)}>
              Keep it
            </button>
            <button
              className="btn primary"
              style={{ background: 'var(--danger)', borderColor: 'var(--danger)', color: '#fff' }}
              onClick={() => api.remove(confirm.id).then(() => (setConfirm(null), toast('Site deleted'), refresh()), (e) => toast(e.message, true))}
            >
              Delete
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

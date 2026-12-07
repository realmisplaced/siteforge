import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api, type Section, type SiteSpec } from './api';
import { FieldEditor, setPath, useUpload, type FieldCtx } from './Fields';
import { Publish } from './Publish';
import { Icon, Menu, Modal, useMeta, useToast } from './ui';

type Tab = 'sections' | 'design' | 'site';
type Device = 'desktop' | 'tablet' | 'phone';
const WIDTHS: Record<Device, string> = { desktop: '100%', tablet: '820px', phone: '390px' };
const TONES = [
  { id: 'default', label: 'Plain' },
  { id: 'soft', label: 'Soft' },
  { id: 'brand', label: 'Colour' },
  { id: 'invert', label: 'Dark' },
] as const;

const slugify = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
const newId = (p: string) => `${p}_${Math.random().toString(36).slice(2, 10)}`;

export function Editor({ id, go }: { id: string; go: (to: string) => void }) {
  const meta = useMeta();
  const toast = useToast();
  const [spec, setSpec] = useState<SiteSpec | null>(null);
  const [pageId, setPageId] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('sections');
  const [device, setDevice] = useState<Device>('desktop');
  const [status, setStatus] = useState<'saved' | 'saving' | 'error'>('saved');
  const [adding, setAdding] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [dragOver, setDragOver] = useState<number | null>(null);
  const [, force] = useState(0);

  const iframe = useRef<HTMLIFrameElement>(null);
  const history = useRef<{ past: SiteSpec[]; future: SiteSpec[] }>({ past: [], future: [] });
  const latest = useRef<SiteSpec | null>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const saving = useRef<Promise<void>>(Promise.resolve());
  const wantReload = useRef(false);
  const dragFrom = useRef<number | null>(null);
  const imageInput = useRef<HTMLInputElement>(null);
  const imageTarget = useRef<{ section: string; path: string } | null>(null);
  const { upload } = useUpload(id);

  useEffect(() => {
    api.load(id).then(
      (s) => {
        latest.current = s;
        setSpec(s);
        setPageId(s.pages[0]!.id);
      },
      (e) => {
        toast(e.message, true);
        go('/');
      },
    );
    return () => clearTimeout(saveTimer.current);
  }, [id]);

  const page = spec?.pages.find((p) => p.id === pageId) ?? spec?.pages[0];
  const section = page?.sections.find((s) => s.id === selected) ?? null;
  const sectionMeta = section ? meta.sections.find((m) => m.type === section.type) : undefined;

  const flush = useCallback((): Promise<void> => {
    clearTimeout(saveTimer.current);
    const toSave = latest.current;
    if (!toSave) return Promise.resolve();
    const reload = wantReload.current;
    wantReload.current = false;
    setStatus('saving');
    saving.current = saving.current
      .then(() => api.save(toSave))
      .then(
        () => {
          if (latest.current === toSave) setStatus('saved');
          if (reload) iframe.current?.contentWindow?.location.reload();
        },
        (e) => {
          setStatus('error');
          toast(e.message, true);
        },
      );
    return saving.current;
  }, [toast]);

  /** Apply a change: remember it for undo, save it, and refresh the preview. */
  const commit = useCallback(
    (next: SiteSpec, opts: { reload?: boolean; record?: boolean } = {}) => {
      const prev = latest.current;
      if (prev && opts.record !== false) {
        history.current.past.push(prev);
        if (history.current.past.length > 60) history.current.past.shift();
        history.current.future = [];
      }
      latest.current = next;
      setSpec(next);
      if (opts.reload !== false) wantReload.current = true;
      setStatus('saving');
      clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(flush, 350);
    },
    [flush],
  );

  const undo = useCallback(() => {
    const prev = history.current.past.pop();
    if (!prev || !latest.current) return;
    history.current.future.push(latest.current);
    commit(prev, { record: false });
  }, [commit]);
  const redo = useCallback(() => {
    const next = history.current.future.pop();
    if (!next || !latest.current) return;
    history.current.past.push(latest.current);
    commit(next, { record: false });
  }, [commit]);

  const updatePage = (fn: (sections: Section[]) => Section[]) => {
    const cur = latest.current;
    if (!cur || !page) return;
    commit({ ...cur, pages: cur.pages.map((p) => (p.id === page.id ? { ...p, sections: fn(p.sections) } : p)) });
  };
  const updateSection = (sid: string, fn: (s: Section) => Section, reload = true) => {
    const cur = latest.current;
    if (!cur) return;
    commit({ ...cur, pages: cur.pages.map((p) => ({ ...p, sections: p.sections.map((s) => (s.id === sid ? fn(s) : s)) })) }, { reload });
  };

  const tellPreview = (sid: string | null, scroll: boolean) => iframe.current?.contentWindow?.postMessage({ sf: true, type: 'select', section: sid, scroll }, location.origin);
  const select = (sid: string | null, scroll = true) => {
    setSelected(sid);
    tellPreview(sid, scroll);
  };

  // Messages from the live preview.
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== location.origin || e.source !== iframe.current?.contentWindow || !e.data?.sf) return;
      const m = e.data;
      if (m.type === 'select') {
        setSelected(String(m.section));
        setTab('sections');
      } else if (m.type === 'edit') {
        updateSection(String(m.section), (s) => ({ ...s, props: setPath(s.props, String(m.path), String(m.value)) }), false);
      } else if (m.type === 'image') {
        setSelected(String(m.section));
        setTab('sections');
        imageTarget.current = { section: String(m.section), path: String(m.path) };
        imageInput.current?.click();
      } else if (m.type === 'ready') {
        if (selectedRef.current) tellPreview(selectedRef.current, false);
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [commit]);
  const selectedRef = useRef<string | null>(null);
  selectedRef.current = selected;

  // Keyboard: undo / redo outside of text fields.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el.closest('input, textarea, select, [contenteditable]')) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        (e.shiftKey ? redo : undo)();
        force((n) => n + 1);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
        force((n) => n + 1);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [undo, redo]);

  const fieldCtx: FieldCtx = useMemo(() => {
    const targets: { label: string; href: string }[] = [];
    if (spec) {
      const home = spec.pages[0]!;
      for (const p of spec.pages) targets.push({ label: p.slug ? `Page "${p.title}"` : 'Home page', href: `/${p.slug}` });
      const seen = new Set<string>();
      for (const s of home.sections) {
        if (seen.has(s.type) || s.type === 'hero') continue;
        seen.add(s.type);
        targets.push({ label: `"${meta.sections.find((m) => m.type === s.type)?.label ?? s.type}" section on the home page`, href: `/#${s.type}` });
      }
      for (const p of spec.pages.slice(1)) {
        if (p.sections.some((s) => s.type === 'contact')) targets.push({ label: `Contact section on "${p.title}"`, href: `/${p.slug}#contact` });
      }
    }
    return { siteId: id, targets };
  }, [spec, id, meta]);

  if (!spec || !page) return <div className="building"><div className="spinner" /></div>;

  const previewSrc = `/preview/${id}/${page.slug ? `${page.slug}/` : ''}`;

  const addSection = async (type: string) => {
    setAdding(false);
    try {
      await flush();
      const fresh = await api.newSection(id, type);
      updatePage((sections) => {
        const at = selected ? sections.findIndex((s) => s.id === selected) + 1 : sections.length;
        const copy = [...sections];
        copy.splice(at || sections.length, 0, fresh);
        return copy;
      });
      setSelected(fresh.id);
      setTimeout(() => tellPreview(fresh.id, true), 900);
    } catch (e) {
      toast((e as Error).message, true);
    }
  };

  const doShuffle = async (what: { layout?: boolean; colors?: boolean; fonts?: boolean; style?: boolean }) => {
    try {
      await flush();
      commit(await api.shuffle(id, what));
    } catch (e) {
      toast((e as Error).message, true);
    }
  };

  const moveSection = (from: number, to: number) => {
    if (from === to || to < 0 || to >= page.sections.length) return;
    updatePage((sections) => {
      const copy = [...sections];
      const [item] = copy.splice(from, 1);
      copy.splice(to, 0, item!);
      return copy;
    });
  };

  const setTheme = (patch: Partial<SiteSpec['theme']>) => commit({ ...spec, theme: { ...spec.theme, ...patch } });
  const setBusiness = (patch: Partial<SiteSpec['business']>) => commit({ ...spec, business: { ...spec.business, ...patch } });

  const sectionsPanel = section && sectionMeta ? (
    <>
      <div className="side-head">
        <button className="btn sm ghost" onClick={() => select(null, false)}>
          <Icon name="arrow-left" /> All sections
        </button>
        <h2 style={{ textAlign: 'right' }}>{sectionMeta.label}</h2>
      </div>
      {sectionMeta.variants.length > 1 && (
        <div className="field">
          <span className="label">Layout</span>
          <div className="chips" style={{ marginTop: 0 }}>
            {sectionMeta.variants.map((v) => (
              <button key={v.id} className={`chip${section.variant === v.id ? ' on' : ''}`} onClick={() => updateSection(section.id, (s) => ({ ...s, variant: v.id }))}>
                {v.label}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="field">
        <span className="label">Background</span>
        <div className="seg">
          {TONES.map((t) => (
            <button key={t.id} className={section.tone === t.id ? 'on' : ''} onClick={() => updateSection(section.id, (s) => ({ ...s, tone: t.id }))}>
              {t.label}
            </button>
          ))}
        </div>
      </div>
      <div className="divider" />
      <p className="muted small" style={{ marginBottom: 14 }}>Tip: you can also click any text or picture in the preview to change it.</p>
      {sectionMeta.fields.map((f) => (
        <FieldEditor key={`${section.id}:${f.key}`} field={f} value={section.props[f.key]} ctx={fieldCtx} onChange={(v) => updateSection(section.id, (s) => ({ ...s, props: { ...s.props, [f.key]: v } }))} />
      ))}
      <div className="divider" />
      <button
        className="btn danger"
        onClick={() => {
          updatePage((sections) => sections.filter((s) => s.id !== section.id));
          setSelected(null);
          toast('Section removed. Press Ctrl+Z to undo.');
        }}
      >
        <Icon name="trash" /> Remove this section
      </button>
    </>
  ) : (
    <>
      <p className="muted small" style={{ marginBottom: 12 }}>These are the parts of this page, from top to bottom. Click one to edit it, drag to reorder.</p>
      {page.sections.map((s, i) => {
        const m = meta.sections.find((x) => x.type === s.type);
        return (
          <div
            key={s.id}
            className={`sec-item${s.hidden ? ' hidden-sec' : ''}${dragOver === i ? ' drag-over' : ''}`}
            draggable
            onDragStart={() => (dragFrom.current = i)}
            onDragOver={(e) => (e.preventDefault(), setDragOver(i))}
            onDragLeave={() => setDragOver(null)}
            onDrop={() => {
              if (dragFrom.current !== null) moveSection(dragFrom.current, i);
              dragFrom.current = null;
              setDragOver(null);
            }}
            onClick={() => select(s.id)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && select(s.id)}
          >
            <span className="grip" title="Drag to move"><Icon name="grip" /></span>
            <Icon name={m?.icon ?? 'layers'} />
            <span className="title">
              {m?.label ?? s.type}
              <span className="sub">{typeof s.props.title === 'string' ? s.props.title : ''}</span>
            </span>
            <span className="acts">
              <button className="btn sm ghost icon" aria-label="Move up" disabled={i === 0} onClick={(e) => (e.stopPropagation(), moveSection(i, i - 1))}>
                <Icon name="chevron-up" />
              </button>
              <button className="btn sm ghost icon" aria-label="Move down" disabled={i === page.sections.length - 1} onClick={(e) => (e.stopPropagation(), moveSection(i, i + 1))}>
                <Icon name="chevron-down" />
              </button>
              <button className="btn sm ghost icon" aria-label={s.hidden ? 'Show section' : 'Hide section'} title={s.hidden ? 'Show' : 'Hide'} onClick={(e) => (e.stopPropagation(), updateSection(s.id, (x) => ({ ...x, hidden: !x.hidden })))}>
                <Icon name={s.hidden ? 'eye-off' : 'eye'} />
              </button>
            </span>
          </div>
        );
      })}
      <button className="btn primary" style={{ width: '100%', marginTop: 8 }} onClick={() => setAdding(true)}>
        <Icon name="plus" /> Add a section
      </button>
    </>
  );

  const designPanel = (
    <>
      <div className="h3">Look</div>
      <div className="cards" style={{ gridTemplateColumns: '1fr 1fr' }}>
        {meta.styles.map((s) => (
          <button key={s.id} className={`pick${spec.theme.style === s.id ? ' on' : ''}`} title={s.description} onClick={() => setTheme({ style: s.id as SiteSpec['theme']['style'], radius: 'auto', mode: s.mode as SiteSpec['theme']['mode'] })}>
            <strong>{s.label}</strong>
          </button>
        ))}
      </div>
      <div className="h3">Main colour</div>
      <div className="swatches">
        {meta.palettes.map((p) => (
          <button key={p.id} className={`swatch${spec.theme.brand === p.brand ? ' on' : ''}`} style={{ background: p.brand }} title={p.label} aria-label={p.label} onClick={() => setTheme({ brand: p.brand, accent: p.accent })} />
        ))}
      </div>
      <div className="row" style={{ marginTop: 12 }}>
        <label className="label" htmlFor="ed-brand">Exact colour</label>
        <input id="ed-brand" type="color" value={spec.theme.brand} onChange={(e) => setTheme({ brand: e.target.value, accent: undefined })} />
        <span className="muted small">{spec.theme.brand}</span>
      </div>
      <div className="h3">Background</div>
      <div className="seg">
        {(['light', 'dark', 'auto'] as const).map((m) => (
          <button key={m} className={spec.theme.mode === m ? 'on' : ''} onClick={() => setTheme({ mode: m })}>
            {m === 'auto' ? "Follow visitor's device" : m === 'light' ? 'Light' : 'Dark'}
          </button>
        ))}
      </div>
      <div className="h3">Fonts</div>
      <select className="select" aria-label="Fonts" value={spec.theme.fontPair} onChange={(e) => setTheme({ fontPair: e.target.value })}>
        {meta.fontPairs.map((f) => (
          <option key={f.id} value={f.id}>
            {f.label}
            {f.styles.includes(spec.theme.style) ? '  (recommended)' : ''}
          </option>
        ))}
      </select>
      <div className="h3">Corners</div>
      <div className="seg">
        {(['auto', 'none', 'small', 'medium', 'large', 'pill'] as const).map((r) => (
          <button key={r} className={spec.theme.radius === r ? 'on' : ''} onClick={() => setTheme({ radius: r })}>
            {r === 'auto' ? 'Auto' : r[0]!.toUpperCase() + r.slice(1)}
          </button>
        ))}
      </div>
      <div className="h3">Spacing</div>
      <div className="seg">
        {(['compact', 'normal', 'airy'] as const).map((d) => (
          <button key={d} className={spec.theme.density === d ? 'on' : ''} onClick={() => setTheme({ density: d })}>
            {d[0]!.toUpperCase() + d.slice(1)}
          </button>
        ))}
      </div>
    </>
  );

  const b = spec.business;
  const text = (label: string, key: keyof SiteSpec['business'], placeholder = '') => (
    <div className="field">
      <label htmlFor={`biz-${key}`}>{label}</label>
      <input id={`biz-${key}`} className="input" placeholder={placeholder} value={String(b[key] ?? '')} onChange={(e) => setBusiness({ [key]: e.target.value } as Partial<SiteSpec['business']>)} />
    </div>
  );
  const sitePanel = (
    <>
      <div className="h3">Basics</div>
      {text('Name', 'name')}
      {text('Slogan', 'tagline', 'One short line about you')}
      <div className="field">
        <label htmlFor="biz-desc">Short description (for Google)</label>
        <textarea id="biz-desc" className="textarea" rows={2} maxLength={300} value={b.description} onChange={(e) => setBusiness({ description: e.target.value })} />
      </div>
      <div className="h3">Contact details</div>
      {text('Email', 'email', 'hello@example.com')}
      {text('Phone', 'phone')}
      {text('Street address', 'address')}
      {text('City', 'city')}
      <FieldEditor
        field={{ key: 'hours', label: 'Opening hours', type: 'list', itemLabel: 'Line', max: 14, fields: [{ key: 'days', label: 'Days (e.g. Mon to Fri)', type: 'text' }, { key: 'time', label: 'Times (e.g. 9:00 to 18:00)', type: 'text' }] }}
        value={b.hours.map((h) => ({ ...h, title: `${h.days} ${h.time}`.trim() }))}
        ctx={fieldCtx}
        onChange={(v) => setBusiness({ hours: (v as any[]).map((h) => ({ days: String(h.days ?? ''), time: String(h.time ?? '') })) })}
      />
      <FieldEditor
        field={{ key: 'socials', label: 'Social media links', type: 'list', itemLabel: 'Link', max: 8, fields: [{ key: 'name', label: 'Name (e.g. Instagram)', type: 'text' }, { key: 'url', label: 'Address (https://...)', type: 'text' }] }}
        value={Object.entries(b.socials).map(([name, url]) => ({ name, url }))}
        ctx={fieldCtx}
        onChange={(v) => setBusiness({ socials: Object.fromEntries((v as any[]).map((s, i) => [String(s.name || `Link ${i + 1}`).slice(0, 30), String(s.url ?? '').slice(0, 300)])) })}
      />
      <div className="field">
        <label htmlFor="ed-form">Contact form</label>
        <select id="ed-form" className="select" value={spec.features.contactForm} onChange={(e) => commit({ ...spec, features: { ...spec.features, contactForm: e.target.value as SiteSpec['features']['contactForm'] } })}>
          <option value="mailto">Opens the visitor's email app (works everywhere)</option>
          <option value="cloudflare">Sends messages from the website (Cloudflare Pages only)</option>
          <option value="none">No form, just show my contact details</option>
        </select>
        {spec.features.contactForm === 'cloudflare' && (
          <p className="help">
            Works only when you publish to Cloudflare Pages. One-time setup after publishing: create a free account at resend.com, copy your API key, then in the Cloudflare dashboard open your Pages project, go to Settings, Variables and Secrets, and add a secret named RESEND_API_KEY. Messages go to the email address above.
          </p>
        )}
      </div>
      <div className="h3">Blog posts</div>
      <p className="help">Each post gets its own page. Add a "Blog posts" section to a page to list them. In the text, leave an empty line between paragraphs; start a line with ## for a heading, - for a list, or &gt; for a quote.</p>
      <FieldEditor
        field={{ key: 'posts', label: 'Posts', type: 'list', itemLabel: 'Post', max: 300, fields: [{ key: 'title', label: 'Title', type: 'text' }, { key: 'date', label: 'Date (YYYY-MM-DD)', type: 'text' }, { key: 'excerpt', label: 'Short summary', type: 'textarea' }, { key: 'body', label: 'Text', type: 'textarea' }, { key: 'image', label: 'Picture', type: 'image' }] }}
        value={spec.posts}
        ctx={fieldCtx}
        onChange={(v) =>
          commit({
            ...spec,
            posts: (v as any[]).map((p) => ({
              id: typeof p.id === 'string' && p.id ? p.id : `post-${Math.random().toString(36).slice(2, 10)}`,
              title: String(p.title ?? '').slice(0, 140),
              date: String(p.date ?? new Date().toISOString().slice(0, 10)).slice(0, 30),
              excerpt: String(p.excerpt ?? '').slice(0, 400),
              body: String(p.body ?? '').slice(0, 40000),
              ...(p.image && typeof p.image === 'object' && p.image.src ? { image: { src: String(p.image.src), alt: String(p.image.alt ?? '') } } : {}),
            })),
          })
        }
      />
      <div className="h3">Top bar and footer</div>
      <FieldEditor field={{ key: 'cta', label: 'Button in the top bar', type: 'link' }} value={spec.header.cta} ctx={fieldCtx} onChange={(v) => commit({ ...spec, header: { ...spec.header, cta: v?.label ? v : undefined } })} />
      <div className="field">
        <span className="label">Top bar layout</span>
        <div className="seg">
          {(['simple', 'centered'] as const).map((v) => (
            <button key={v} className={spec.header.variant === v ? 'on' : ''} onClick={() => commit({ ...spec, header: { ...spec.header, variant: v } })}>
              {v === 'simple' ? 'Menu on the right' : 'Menu in the middle'}
            </button>
          ))}
        </div>
      </div>
      <div className="field">
        <span className="label">Footer</span>
        <div className="seg">
          {(['columns', 'simple'] as const).map((v) => (
            <button key={v} className={spec.footer.variant === v ? 'on' : ''} onClick={() => commit({ ...spec, footer: { ...spec.footer, variant: v } })}>
              {v === 'columns' ? 'Detailed' : 'Simple'}
            </button>
          ))}
        </div>
      </div>
      <div className="field">
        <label htmlFor="ed-note">Small footer note</label>
        <input id="ed-note" className="input" maxLength={200} value={spec.footer.note} onChange={(e) => commit({ ...spec, footer: { ...spec.footer, note: e.target.value } })} />
      </div>
      <div className="h3">Pages</div>
      {spec.pages.map((p, i) => (
        <div className="row" key={p.id} style={{ marginBottom: 6 }}>
          <input
            className="input"
            aria-label={`Name of page ${i + 1}`}
            value={p.title}
            maxLength={80}
            onChange={(e) => commit({ ...spec, pages: spec.pages.map((x) => (x.id === p.id ? { ...x, title: e.target.value } : x)) })}
            onBlur={() => {
              // A freshly added page takes its web address from its name.
              const wanted = slugify(p.title);
              if (/^page-[0-9]+$/.test(p.slug) && wanted && !spec.pages.some((x) => x.slug === wanted)) {
                commit({ ...spec, pages: spec.pages.map((x) => (x.id === p.id ? { ...x, slug: wanted } : x)) });
              }
            }}
          />
          {i > 0 && (
            <button
              className="btn sm ghost icon danger"
              aria-label={`Delete page ${p.title}`}
              onClick={() => {
                commit({ ...spec, pages: spec.pages.filter((x) => x.id !== p.id) });
                setPageId(spec.pages[0]!.id);
                toast('Page removed. Press Ctrl+Z to undo.');
              }}
            >
              <Icon name="trash" />
            </button>
          )}
        </div>
      ))}
      <button
        className="btn sm"
        onClick={() => {
          let n = spec.pages.length;
          let slug = `page-${n}`;
          while (spec.pages.some((p) => p.slug === slug)) slug = `page-${++n}`;
          const fresh = { id: newId('p'), slug, title: 'New page', description: '', inNav: true, sections: [] as Section[] };
          commit({ ...spec, pages: [...spec.pages, fresh] });
          setPageId(fresh.id);
          setSelected(null);
          setTab('sections');
          setAdding(true);
        }}
      >
        <Icon name="plus" /> Add a page
      </button>
      <p className="muted small" style={{ marginTop: 10 }}>A new page gets its web address from the name you give it.</p>
    </>
  );

  return (
    <div className="editor">
      <div className="topbar">
        <button className="btn ghost icon" onClick={() => flush().then(() => go('/'))} aria-label="Back to your sites" title="Back to your sites">
          <Icon name="home" />
        </button>
        <span className="name">{spec.business.name}</span>
        <select
          className="select"
          style={{ width: 'auto', maxWidth: 180 }}
          aria-label="Page"
          value={page.id}
          onChange={(e) => {
            setPageId(e.target.value);
            setSelected(null);
          }}
        >
          {spec.pages.map((p) => (
            <option key={p.id} value={p.id}>
              {p.slug ? p.title : `${p.title} (home)`}
            </option>
          ))}
        </select>
        <span className="saved" role="status">
          {status === 'saved' ? 'All changes saved' : status === 'saving' ? 'Saving...' : 'Not saved'}
        </span>
        <span className="spacer" />
        <div className="seg" role="group" aria-label="Preview size">
          {(['desktop', 'tablet', 'phone'] as const).map((d) => (
            <button key={d} className={device === d ? 'on' : ''} onClick={() => setDevice(d)} aria-label={`${d} preview`} title={d[0]!.toUpperCase() + d.slice(1)}>
              <Icon name={d === 'desktop' ? 'monitor' : d === 'tablet' ? 'tablet' : 'smartphone'} />
            </button>
          ))}
        </div>
        <button className="btn ghost icon" onClick={() => (undo(), force((n) => n + 1))} disabled={!history.current.past.length} aria-label="Undo" title="Undo (Ctrl+Z)">
          <Icon name="undo" />
        </button>
        <button className="btn ghost icon" onClick={() => (redo(), force((n) => n + 1))} disabled={!history.current.future.length} aria-label="Redo" title="Redo (Ctrl+Shift+Z)">
          <Icon name="redo" />
        </button>
        <Menu
          button={(toggle) => (
            <button className="btn" onClick={toggle} title="Try a different look. Your texts and pictures stay.">
              <Icon name="shuffle" /> Shuffle
            </button>
          )}
        >
          {(close) => (
            <>
              <button onClick={() => (close(), doShuffle({ layout: true, colors: true, fonts: true }))}><Icon name="sparkles" /> Everything</button>
              <button onClick={() => (close(), doShuffle({ layout: true }))}><Icon name="layers" /> Layouts only</button>
              <button onClick={() => (close(), doShuffle({ colors: true }))}><Icon name="brush" /> Colours only</button>
              <button onClick={() => (close(), doShuffle({ fonts: true }))}><Icon name="settings" /> Fonts only</button>
              <button onClick={() => (close(), doShuffle({ style: true, layout: true, colors: true }))}><Icon name="shuffle" /> A whole new style</button>
            </>
          )}
        </Menu>
        <button className="btn primary" onClick={() => flush().then(() => setPublishing(true))}>
          <Icon name="rocket" /> Publish
        </button>
      </div>

      <aside className="side">
        <div className="tabs" role="tablist">
          {(
            [
              ['sections', 'Sections', 'layers'],
              ['design', 'Design', 'brush'],
              ['site', 'Site', 'settings'],
            ] as const
          ).map(([t, label, icon]) => (
            <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>
              <Icon name={icon} /> {label}
            </button>
          ))}
        </div>
        <div className="side-body">{tab === 'sections' ? sectionsPanel : tab === 'design' ? designPanel : sitePanel}</div>
      </aside>

      <main className="stage">
        <div className="frame" style={{ width: WIDTHS[device] }}>
          <iframe ref={iframe} key={page.id} src={previewSrc} title="Preview of your website" />
        </div>
      </main>

      <input
        ref={imageInput}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
        hidden
        onChange={async (e) => {
          const target = imageTarget.current;
          const src = await upload(e.target.files?.[0]);
          e.target.value = '';
          if (src && target) updateSection(target.section, (s) => ({ ...s, props: setPath(s.props, `${target.path}.src`, src) }));
        }}
      />

      {adding && (
        <Modal title="Add a section" onClose={() => setAdding(false)} wide>
          <div className="cards wide">
            {meta.sections.map((m) => (
              <button key={m.type} className="pick" onClick={() => addSection(m.type)}>
                <Icon name={m.icon} />
                <strong>{m.label}</strong>
                <span>{m.description}</span>
              </button>
            ))}
          </div>
        </Modal>
      )}
      {publishing && (
        <Publish
          spec={spec}
          onClose={() => setPublishing(false)}
          onPublished={() => api.load(id).then((s) => ((latest.current = s), setSpec(s)))}
          openSiteTab={() => {
            setPublishing(false);
            setTab('site');
          }}
        />
      )}
    </div>
  );
}

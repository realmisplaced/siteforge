import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { api, type Answers, type Understanding } from './api';
import { Icon, useMeta, useToast } from './ui';

const EXAMPLES = [
  'A cosy Italian restaurant in Lisbon with a menu and table booking',
  'Dark, modern landing page for my new app',
  'Barber shop with prices, gallery and opening hours',
  'Elegant portfolio for a wedding photographer',
  'Gaming community with a join button and FAQ',
  'Personal trainer, bold style, with pricing plans',
];

const STEPS = ['about', 'kind', 'name', 'style', 'colour', 'contact', 'layout'] as const;
type StepId = (typeof STEPS)[number];

export function Interview({ go }: { go: (to: string) => void }) {
  const meta = useMeta();
  const toast = useToast();
  const [step, setStep] = useState(0);
  const [building, setBuilding] = useState(false);
  const [a, setA] = useState<Answers>({ name: '', description: '', industry: 'auto', style: 'auto', color: 'auto', layout: 'one-page' });
  const [modeChoice, setModeChoice] = useState<'auto' | 'light' | 'dark'>('auto');
  const [u, setU] = useState<Understanding | null>(null);
  const [touched, setTouched] = useState({ industry: false, style: false, color: false, layout: false, mode: false });
  const set = (patch: Partial<Answers>) => setA((prev) => ({ ...prev, ...patch }));
  const id: StepId = STEPS[step]!;

  // Understand the description while the user types, and pre-select matching answers.
  useEffect(() => {
    const text = a.description ?? '';
    if (text.trim().length < 3) {
      setU(null);
      return;
    }
    const timer = setTimeout(() => {
      api.understand(text).then((result) => {
        setU(result);
        setA((prev) => ({
          ...prev,
          industry: touched.industry ? prev.industry : result.industry ?? 'auto',
          style: touched.style ? prev.style : result.style ?? 'auto',
          color: touched.color ? prev.color : result.color ?? 'auto',
          layout: touched.layout ? prev.layout : result.layout ?? 'one-page',
        }));
        if (!touched.mode) setModeChoice(result.mode ?? 'auto');
      }, () => {});
    }, 350);
    return () => clearTimeout(timer);
  }, [a.description]);

  const canContinue = id !== 'name' || a.name.trim().length > 0;

  const finish = async () => {
    setBuilding(true);
    try {
      const answers: Answers = { ...a, mode: modeChoice === 'auto' ? undefined : modeChoice };
      const [{ spec }] = await Promise.all([api.create(answers), new Promise((r) => setTimeout(r, 900))]);
      go(`/site/${spec.id}`);
    } catch (e) {
      setBuilding(false);
      toast((e as Error).message, true);
    }
  };

  const next = () => {
    if (!canContinue) return;
    if (step === STEPS.length - 1) finish();
    else setStep(step + 1);
  };
  const back = () => (step === 0 ? go('/') : setStep(step - 1));

  const industryLabel = (iid?: string) => meta.industries.find((i) => i.id === iid)?.label;
  const groups = useMemo(() => {
    const map = new Map<string, typeof meta.industries>();
    for (const i of meta.industries) map.set(i.group, [...(map.get(i.group) ?? []), i]);
    return [...map];
  }, [meta]);

  if (building) {
    return (
      <div className="building">
        <div className="spinner" />
        <h1>Building your website...</h1>
        <p className="muted">Choosing a layout, colours and fonts that fit {a.name || 'your site'}.</p>
      </div>
    );
  }

  let body: ReactNode;
  if (id === 'about') {
    body = (
      <Step title="What is your website for?" text="Describe it in your own words. Mention anything you want: the kind of business, the mood, colours, things it should have.">
        <AutoFocus>
          <textarea className="textarea" value={a.description} maxLength={2000} placeholder="For example: a cosy Italian restaurant in Lisbon, warm and elegant, with a menu and a gallery" onChange={(e) => set({ description: e.target.value })} />
        </AutoFocus>
        {u && u.matched.length > 0 ? (
          <div className="understood">
            <strong>Got it.</strong> Here is what I understood. You can change everything in the next steps.
            <div className="chips">
              {u.industry && <span className="chip static on">{industryLabel(u.industry)}</span>}
              {u.style && <span className="chip static">{meta.styles.find((s) => s.id === u.style)?.label} look</span>}
              {u.mode && <span className="chip static">{u.mode === 'dark' ? 'Dark' : 'Light'} background</span>}
              {u.color && <span className="chip static">{u.color.startsWith('#') ? u.color : meta.palettes.find((p) => p.id === u.color)?.label ?? u.color} colour</span>}
              {u.want.map((w) => (
                <span key={w} className="chip static">With {meta.sections.find((s) => s.type === w)?.label.toLowerCase() ?? w}</span>
              ))}
              {u.skip.map((w) => (
                <span key={w} className="chip static">No {meta.sections.find((s) => s.type === w)?.label.toLowerCase() ?? w}</span>
              ))}
              {u.layout && <span className="chip static">{u.layout === 'multi-page' ? 'Several pages' : 'One page'}</span>}
            </div>
          </div>
        ) : (
          <>
            <p className="muted small" style={{ marginTop: 14 }}>Need an idea? Click one:</p>
            <div className="chips">
              {EXAMPLES.map((ex) => (
                <button key={ex} className="chip" onClick={() => set({ description: ex })}>
                  {ex}
                </button>
              ))}
            </div>
          </>
        )}
      </Step>
    );
  } else if (id === 'kind') {
    body = (
      <Step title="What kind of site is it?" text={u?.industry && !touched.industry ? `From your description I picked "${industryLabel(u.industry)}". Change it if that is not right.` : 'Pick the closest match. It decides which sections and texts you start with.'}>
        {groups.map(([group, items]) => (
          <div key={group}>
            <div className="group-title">{group}</div>
            <div className="cards">
              {items.map((i) => (
                <button key={i.id} className={`pick${a.industry === i.id ? ' on' : ''}`} onClick={() => (setTouched((t) => ({ ...t, industry: true })), set({ industry: i.id }))}>
                  <Icon name={i.icon} />
                  <strong>{i.label}</strong>
                </button>
              ))}
            </div>
          </div>
        ))}
      </Step>
    );
  } else if (id === 'name') {
    body = (
      <Step title="What is it called?" text="The name of your business, project or yourself.">
        <div className="field">
          <label htmlFor="iv-name">Name</label>
          <AutoFocus>
            <input id="iv-name" className="input" value={a.name} maxLength={80} placeholder="e.g. Trattoria Bella" onChange={(e) => set({ name: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && next()} />
          </AutoFocus>
        </div>
        <div className="field">
          <label htmlFor="iv-tag">Slogan or headline (optional)</label>
          <input id="iv-tag" className="input" value={a.tagline ?? ''} maxLength={160} placeholder="Leave empty and I will write one for you" onChange={(e) => set({ tagline: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && next()} />
        </div>
      </Step>
    );
  } else if (id === 'style') {
    body = (
      <Step title="How should it feel?" text="Choose a look. You can switch at any time later.">
        <div className="cards wide">
          <button className={`pick${a.style === 'auto' ? ' on' : ''}`} onClick={() => (setTouched((t) => ({ ...t, style: true })), set({ style: 'auto' }))}>
            <Icon name="sparkles" />
            <strong>Surprise me</strong>
            <span>Pick what fits my kind of site</span>
          </button>
          {meta.styles.map((s) => (
            <button key={s.id} className={`pick${a.style === s.id ? ' on' : ''}`} onClick={() => (setTouched((t) => ({ ...t, style: true })), set({ style: s.id as Answers['style'] }))}>
              <strong>{s.label}</strong>
              <span>{s.description}</span>
            </button>
          ))}
        </div>
      </Step>
    );
  } else if (id === 'colour') {
    const custom = a.color?.startsWith('#') ? a.color : '';
    body = (
      <Step title="Pick your main colour" text="Siteforge builds a full, readable colour scheme around it.">
        <div className="swatches">
          <button className={`swatch auto${a.color === 'auto' ? ' on' : ''}`} title="Choose for me" aria-label="Choose for me" onClick={() => (setTouched((t) => ({ ...t, color: true })), set({ color: 'auto' }))} />
          {meta.palettes.map((p) => (
            <button key={p.id} className={`swatch${a.color === p.id ? ' on' : ''}`} style={{ background: p.brand }} title={p.label} aria-label={p.label} onClick={() => (setTouched((t) => ({ ...t, color: true })), set({ color: p.id }))} />
          ))}
        </div>
        <div className="row" style={{ marginTop: 18 }}>
          <label className="label" htmlFor="iv-color">Or your exact brand colour:</label>
          <input id="iv-color" type="color" value={custom || '#4f46e5'} onChange={(e) => (setTouched((t) => ({ ...t, color: true })), set({ color: e.target.value }))} />
          {custom && <span className="muted small">{custom}</span>}
        </div>
        <div className="group-title">Background</div>
        <div className="seg">
          {(['auto', 'light', 'dark'] as const).map((m) => (
            <button key={m} className={modeChoice === m ? 'on' : ''} onClick={() => (setTouched((t) => ({ ...t, mode: true })), setModeChoice(m))}>
              {m === 'auto' ? 'Choose for me' : m === 'light' ? 'Light' : 'Dark'}
            </button>
          ))}
        </div>
      </Step>
    );
  } else if (id === 'contact') {
    body = (
      <Step title="How can people reach you?" text="All optional. Fill in what you want on the site, or skip and add it later.">
        <div className="row wrap">
          <div className="field grow">
            <label htmlFor="iv-email">Email</label>
            <AutoFocus>
              <input id="iv-email" className="input" type="email" value={a.email ?? ''} maxLength={120} placeholder="hello@example.com" onChange={(e) => set({ email: e.target.value })} />
            </AutoFocus>
          </div>
          <div className="field grow">
            <label htmlFor="iv-phone">Phone</label>
            <input id="iv-phone" className="input" type="tel" value={a.phone ?? ''} maxLength={40} onChange={(e) => set({ phone: e.target.value })} />
          </div>
        </div>
        <div className="row wrap">
          <div className="field grow">
            <label htmlFor="iv-addr">Street address</label>
            <input id="iv-addr" className="input" value={a.address ?? ''} maxLength={200} onChange={(e) => set({ address: e.target.value })} />
          </div>
          <div className="field grow">
            <label htmlFor="iv-city">City</label>
            <input id="iv-city" className="input" value={a.city ?? ''} maxLength={80} onChange={(e) => set({ city: e.target.value })} />
          </div>
        </div>
      </Step>
    );
  } else {
    body = (
      <Step title="One page or several?" text="Both look great. You can add or remove pages later.">
        <div className="cards wide">
          <button className={`pick${a.layout === 'one-page' ? ' on' : ''}`} onClick={() => (setTouched((t) => ({ ...t, layout: true })), set({ layout: 'one-page' }))}>
            <strong>One page</strong>
            <span>Everything on a single scrolling page. Simple and fast. Best for most small sites.</span>
          </button>
          <button className={`pick${a.layout === 'multi-page' ? ' on' : ''}`} onClick={() => (setTouched((t) => ({ ...t, layout: true })), set({ layout: 'multi-page' }))}>
            <strong>Several pages</strong>
            <span>A home page plus separate pages such as About, Services and Contact.</span>
          </button>
        </div>
      </Step>
    );
  }

  const last = step === STEPS.length - 1;
  const skippable = id === 'about' || id === 'contact';
  return (
    <div className="wizard">
      <div className="wizard-bar">
        <button className="btn ghost icon" onClick={() => go('/')} aria-label="Cancel and go back to your sites" title="Cancel">
          <Icon name="x" />
        </button>
        <div className="progress" role="progressbar" aria-valuemin={1} aria-valuemax={STEPS.length} aria-valuenow={step + 1} aria-label={`Step ${step + 1} of ${STEPS.length}`}>
          <div style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} />
        </div>
        <span className="muted small">
          {step + 1} of {STEPS.length}
        </span>
      </div>
      <div className="wizard-body" key={id}>
        {body}
      </div>
      <div className="wizard-foot">
        <button className="btn ghost" onClick={back}>
          <Icon name="arrow-left" /> Back
        </button>
        <div className="row">
          {skippable && !last && (
            <button className="btn ghost" onClick={() => setStep(step + 1)}>
              Skip
            </button>
          )}
          <button className="btn primary big" onClick={next} disabled={!canContinue}>
            {last ? (
              <>
                <Icon name="sparkles" /> Build my website
              </>
            ) : (
              <>
                Continue <Icon name="arrow-right" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

function Step({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <div className="step">
      <h1>{title}</h1>
      <p className="muted">{text}</p>
      {children}
    </div>
  );
}

/** Focuses the first input inside when the step appears. */
function AutoFocus({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.querySelector<HTMLElement>('input, textarea')?.focus();
  }, []);
  return <div ref={ref}>{children}</div>;
}

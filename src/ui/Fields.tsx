/** Builds the editing form for a section automatically from its field descriptions. */
import { useId, useRef, useState } from 'react';
import { api, type Field } from './api';
import { Icon, useMeta, useToast } from './ui';

export function getPath(obj: any, path: string): any {
  return path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
}

/** Returns a copy of obj with the value at path replaced. */
export function setPath<T>(obj: T, path: string, value: unknown): T {
  const keys = path.split('.');
  const copy: any = Array.isArray(obj) ? [...(obj as any)] : { ...(obj as any) };
  let cur = copy;
  for (let i = 0; i < keys.length - 1; i++) {
    const k = keys[i]!;
    const next = cur[k];
    cur[k] = Array.isArray(next) ? [...next] : next && typeof next === 'object' ? { ...next } : /^\d+$/.test(keys[i + 1]!) ? [] : {};
    cur = cur[k];
  }
  cur[keys[keys.length - 1]!] = value;
  return copy;
}

export interface FieldCtx {
  siteId: string;
  /** Places a link can point to: pages and sections. */
  targets: { label: string; href: string }[];
}

interface Props {
  field: Field;
  value: any;
  onChange: (value: any) => void;
  ctx: FieldCtx;
}

export function FieldEditor({ field, value, onChange, ctx }: Props) {
  const id = useId();
  switch (field.type) {
    case 'text':
    case 'url':
      return (
        <div className="field">
          <label htmlFor={id}>{field.label}</label>
          <input id={id} className="input" value={value ?? ''} onChange={(e) => onChange(e.target.value)} />
        </div>
      );
    case 'textarea':
      return (
        <div className="field">
          <label htmlFor={id}>{field.label}</label>
          <textarea id={id} className="textarea" rows={3} value={value ?? ''} onChange={(e) => onChange(e.target.value)} />
        </div>
      );
    case 'boolean':
      return (
        <label className="switch">
          <span>{field.label}</span>
          <input type="checkbox" checked={value === undefined ? field.key.startsWith('show') : !!value} onChange={(e) => onChange(e.target.checked)} />
        </label>
      );
    case 'select':
      return (
        <div className="field">
          <label htmlFor={id}>{field.label}</label>
          <select id={id} className="select" value={value ?? ''} onChange={(e) => onChange(e.target.value)}>
            {field.options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
      );
    case 'link':
      return <LinkField field={field} value={value} onChange={onChange} ctx={ctx} />;
    case 'image':
      return <ImageField field={field} value={value} onChange={onChange} ctx={ctx} />;
    case 'icon':
      return <IconField field={field} value={value} onChange={onChange} />;
    case 'list':
      return <ListField field={field} value={value} onChange={onChange} ctx={ctx} />;
  }
}

function LinkField({ field, value, onChange, ctx }: Props) {
  const id = useId();
  const link = value && typeof value === 'object' ? value : { label: '', href: '' };
  const known = ctx.targets.some((t) => t.href === link.href);
  const custom = !!link.href && !known;
  return (
    <div className="field">
      <label htmlFor={id}>{field.label}</label>
      <input id={id} className="input" placeholder="Button text (empty = no button)" value={link.label ?? ''} onChange={(e) => onChange({ ...link, label: e.target.value, href: link.href || ctx.targets[0]?.href || '/' })} />
      {link.label ? (
        <>
          <select className="select" aria-label={`${field.label}: where it leads`} value={custom ? '__custom' : link.href} onChange={(e) => onChange({ ...link, href: e.target.value === '__custom' ? 'https://' : e.target.value })}>
            {ctx.targets.map((t) => (
              <option key={t.href} value={t.href}>
                Goes to: {t.label}
              </option>
            ))}
            <option value="__custom">Goes to: another website, email or phone...</option>
          </select>
          {custom && <input className="input" aria-label="Address" placeholder="https://... or mailto:you@example.com or tel:+123" value={link.href} onChange={(e) => onChange({ ...link, href: e.target.value })} />}
        </>
      ) : null}
    </div>
  );
}

export function useUpload(siteId: string) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const upload = async (file: File | undefined): Promise<string | null> => {
    if (!file) return null;
    setBusy(true);
    try {
      return (await api.upload(siteId, file)).src;
    } catch (e) {
      toast((e as Error).message, true);
      return null;
    } finally {
      setBusy(false);
    }
  };
  return { upload, busy };
}

function ImageField({ field, value, onChange, ctx }: Props) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const { upload, busy } = useUpload(ctx.siteId);
  const img = value && typeof value === 'object' ? value : { src: '', alt: '' };
  const thumb = img.src ? `/uploads/${ctx.siteId}/${String(img.src).replace(/^uploads\//, '')}` : '';
  return (
    <div className="field">
      <span className="label">{field.label}</span>
      <div className="img-field">
        <div className="img-thumb" style={thumb ? { backgroundImage: `url("${thumb}")` } : undefined}>
          {!thumb && <Icon name="image" />}
        </div>
        <div className="grow">
          <div className="row">
            <button className="btn sm" disabled={busy} onClick={() => input.current?.click()}>
              <Icon name="upload" /> {busy ? 'Uploading...' : img.src ? 'Replace' : 'Choose picture'}
            </button>
            {img.src && (
              <button className="btn sm ghost" onClick={() => onChange({ ...img, src: '' })}>
                Remove
              </button>
            )}
          </div>
          <input
            ref={input}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
            hidden
            onChange={async (e) => {
              const src = await upload(e.target.files?.[0]);
              e.target.value = '';
              if (src) onChange({ ...img, src });
            }}
          />
        </div>
      </div>
      <input id={id} className="input" placeholder="Describe the picture (for blind visitors and Google)" aria-label={`${field.label}: description`} value={img.alt ?? ''} onChange={(e) => onChange({ ...img, alt: e.target.value })} />
    </div>
  );
}

function IconField({ field, value, onChange }: Omit<Props, 'ctx'>) {
  const meta = useMeta();
  const [open, setOpen] = useState(false);
  return (
    <div className="field">
      <span className="label">{field.label}</span>
      <button className="btn sm" style={{ justifySelf: 'start' }} onClick={() => setOpen(!open)} aria-expanded={open}>
        <Icon name={value || 'circle'} /> {open ? 'Close' : 'Change icon'}
      </button>
      {open && (
        <div className="icon-grid">
          {meta.iconChoices.map((name) => (
            <button key={name} className={value === name ? 'on' : ''} title={name.replace(/-/g, ' ')} aria-label={name.replace(/-/g, ' ')} onClick={() => (onChange(name), setOpen(false))}>
              <Icon name={name} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function blankItem(fields: Field[]): any {
  if (fields.length === 1 && fields[0]!.key === '') return '';
  const item: Record<string, unknown> = {};
  for (const f of fields) {
    if (f.type === 'list') item[f.key] = [];
    else if (f.type === 'boolean') item[f.key] = false;
    else if (f.type === 'image') item[f.key] = { src: '', alt: '' };
    else if (f.type === 'link') item[f.key] = null;
    else if (f.type === 'icon') item[f.key] = 'star';
    else item[f.key] = '';
  }
  return item;
}

function itemTitle(item: any, fallback: string): string {
  if (typeof item === 'string') return item || fallback;
  for (const key of ['title', 'name', 'q', 'label', 'value', 'quote', 'caption']) {
    if (typeof item?.[key] === 'string' && item[key].trim()) return item[key];
  }
  return fallback;
}

function ListField({ field, value, onChange, ctx }: Props) {
  const [open, setOpen] = useState<number | null>(null);
  if (field.type !== 'list') return null;
  const items: any[] = Array.isArray(value) ? value : [];
  const primitive = field.fields.length === 1 && field.fields[0]!.key === '';
  const max = field.max ?? 20;
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= items.length) return;
    const copy = [...items];
    [copy[i], copy[j]] = [copy[j], copy[i]];
    onChange(copy);
    setOpen(open === i ? j : open);
  };
  const remove = (i: number) => {
    onChange(items.filter((_, k) => k !== i));
    setOpen(null);
  };
  return (
    <div className="field">
      <span className="label">{field.label}</span>
      {items.map((item, i) =>
        primitive ? (
          <div className="row" key={i} style={{ marginBottom: 6 }}>
            <input className="input" aria-label={`${field.itemLabel} ${i + 1}`} value={item ?? ''} onChange={(e) => onChange(items.map((x, k) => (k === i ? e.target.value : x)))} />
            <button className="btn sm ghost icon" aria-label={`Remove ${field.itemLabel.toLowerCase()} ${i + 1}`} onClick={() => remove(i)}>
              <Icon name="trash" />
            </button>
          </div>
        ) : (
          <div className="list-item" key={i}>
            <header onClick={() => setOpen(open === i ? null : i)}>
              <Icon name={open === i ? 'chevron-down' : 'chevron-right'} />
              <span className="title">{itemTitle(item, `${field.itemLabel} ${i + 1}`)}</span>
              <button className="btn sm ghost icon" aria-label="Move up" disabled={i === 0} onClick={(e) => (e.stopPropagation(), move(i, -1))}>
                <Icon name="chevron-up" />
              </button>
              <button className="btn sm ghost icon" aria-label="Move down" disabled={i === items.length - 1} onClick={(e) => (e.stopPropagation(), move(i, 1))}>
                <Icon name="chevron-down" />
              </button>
              <button className="btn sm ghost icon" aria-label="Remove" onClick={(e) => (e.stopPropagation(), remove(i))}>
                <Icon name="trash" />
              </button>
            </header>
            {open === i && (
              <div className="body">
                {field.fields.map((f) => (
                  <FieldEditor key={f.key} field={f} value={item?.[f.key]} ctx={ctx} onChange={(v) => onChange(items.map((x, k) => (k === i ? { ...x, [f.key]: v } : x)))} />
                ))}
              </div>
            )}
          </div>
        ),
      )}
      {items.length < max && (
        <button
          className="btn sm"
          style={{ justifySelf: 'start' }}
          onClick={() => {
            onChange([...items, blankItem(field.fields)]);
            setOpen(items.length);
          }}
        >
          <Icon name="plus" /> Add {field.itemLabel.toLowerCase()}
        </button>
      )}
    </div>
  );
}

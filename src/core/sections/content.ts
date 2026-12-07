import { empty, html, paragraphs } from '../html';
import { BUTTON_FIELDS, HEAD_FIELDS, buttons, head, list, reveal, str, type Field, type SectionDef } from './types';

const ITEM_FIELDS: Field[] = [
  { key: 'icon', label: 'Icon', type: 'icon' },
  { key: 'title', label: 'Title', type: 'text' },
  { key: 'text', label: 'Text', type: 'textarea' },
];

export const features: SectionDef = {
  type: 'features',
  label: 'Benefits',
  description: 'Reasons to choose you, each with an icon.',
  category: 'content',
  icon: 'layout-grid',
  fields: [...HEAD_FIELDS, { key: 'items', label: 'Benefits', type: 'list', itemLabel: 'Benefit', max: 9, fields: ITEM_FIELDS }],
  variants: [
    {
      id: 'cards',
      label: 'Cards',
      render: (p, ctx) => html`<div class="container">${head(ctx, p, { center: true })}
<ul class="grid cols-3">${list(p.items).map(
        (it, i) => html`<li class="card ${reveal(i % 3)}"${ctx.item(`items.${i}`)}><span class="icon-box">${ctx.icon(it.icon)}</span>
<h3 class="h3"${ctx.edit(`items.${i}.title`)}>${str(it.title)}</h3><p class="muted feat__text"${ctx.edit(`items.${i}.text`)}>${str(it.text)}</p></li>`,
      )}</ul></div>`,
    },
    {
      id: 'plain',
      label: 'Simple columns',
      render: (p, ctx) => html`<div class="container">${head(ctx, p)}
<ul class="grid cols-3 feat--plain">${list(p.items).map(
        (it, i) => html`<li class="${reveal(i % 3)}"${ctx.item(`items.${i}`)}><span class="feat__icon">${ctx.icon(it.icon)}</span>
<h3 class="h3"${ctx.edit(`items.${i}.title`)}>${str(it.title)}</h3><p class="muted feat__text"${ctx.edit(`items.${i}.text`)}>${str(it.text)}</p></li>`,
      )}</ul></div>`,
    },
    {
      id: 'side',
      label: 'Title left, list right',
      render: (p, ctx) => html`<div class="container feat--side"><div class="feat__sticky">${head(ctx, p)}</div>
<ul class="feat__rows">${list(p.items).map(
        (it, i) => html`<li class="${reveal(Math.min(i, 3))}"${ctx.item(`items.${i}`)}><span class="icon-box">${ctx.icon(it.icon)}</span>
<div><h3 class="h3"${ctx.edit(`items.${i}.title`)}>${str(it.title)}</h3><p class="muted feat__text"${ctx.edit(`items.${i}.text`)}>${str(it.text)}</p></div></li>`,
      )}</ul></div>`,
    },
    {
      id: 'bento',
      label: 'Bento grid',
      render: (p, ctx) => html`<div class="container">${head(ctx, p, { center: true })}
<ul class="feat--bento">${list(p.items).map(
        (it, i) => html`<li class="card ${reveal(i % 3)}"${ctx.item(`items.${i}`)}><span class="icon-box">${ctx.icon(it.icon)}</span>
<h3 class="h3"${ctx.edit(`items.${i}.title`)}>${str(it.title)}</h3><p class="muted feat__text"${ctx.edit(`items.${i}.text`)}>${str(it.text)}</p></li>`,
      )}</ul></div>`,
    },
  ],
  css: `
.feat__text{margin-top:.55rem}
.feat__icon{display:block;color:var(--link);margin-bottom:1rem}
.feat__icon .icon{width:1.9rem;height:1.9rem}
.feat--plain{gap:clamp(2rem,4vw,3.25rem)}
.feat--side{display:grid;grid-template-columns:minmax(0,.9fr) minmax(0,1.1fr);gap:clamp(2rem,6vw,5rem)}
.feat__sticky{position:sticky;top:7rem;align-self:start}
.feat__rows li{display:flex;gap:1.25rem;padding-block:1.6rem;border-top:var(--border-w) solid var(--border)}
.feat__rows li:last-child{border-bottom:var(--border-w) solid var(--border)}
.feat__rows .icon-box{margin:0}
.feat--bento{display:grid;grid-template-columns:repeat(6,1fr);gap:clamp(1rem,2vw,1.5rem)}
.feat--bento li{grid-column:span 2}
.feat--bento li:nth-child(4n+1),.feat--bento li:nth-child(4n+4){grid-column:span 3}
.feat--bento li:nth-child(4n+2),.feat--bento li:nth-child(4n+3){grid-column:span 3}
.feat--bento li:nth-child(1){grid-column:span 4}
.feat--bento li:nth-child(2){grid-column:span 2}
@media (max-width:56rem){.feat--side{grid-template-columns:1fr}.feat__sticky{position:static}.feat--bento li,.feat--bento li:nth-child(n){grid-column:span 6}}
`,
  sample: (s) => ({
    eyebrow: s.line('featuresEyebrow'),
    title: s.line('featuresTitle'),
    text: s.line('featuresText'),
    items: s.list('features', 6),
  }),
};

export const about: SectionDef = {
  type: 'about',
  label: 'About',
  description: 'A picture next to a text about you or your business.',
  category: 'content',
  icon: 'user-round',
  fields: [
    ...HEAD_FIELDS,
    { key: 'body', label: 'Long text', type: 'textarea' },
    { key: 'bullets', label: 'Key points', type: 'list', itemLabel: 'Point', max: 6, fields: [{ key: '', label: 'Text', type: 'text' }] },
    ...BUTTON_FIELDS,
    { key: 'image', label: 'Image', type: 'image' },
  ],
  variants: ['image-right', 'image-left', 'text-only'].map((id) => ({
    id,
    label: id === 'image-right' ? 'Image right' : id === 'image-left' ? 'Image left' : 'Text only',
    render: (p: any, ctx) => {
      const bullets = list<string>(p.bullets).filter((b) => str(b).trim());
      const text = html`<div class="about__copy">${head(ctx, p)}
<div class="prose reveal reveal-d1"${ctx.edit('body')}>${paragraphs(p.body)}</div>
${bullets.length ? html`<ul class="about__bullets reveal reveal-d2">${bullets.map((b, i) => html`<li>${ctx.icon('check')}<span${ctx.edit(`bullets.${i}`)}>${str(b)}</span></li>`)}</ul>` : empty}
<div class="reveal reveal-d2">${buttons(ctx, p)}</div></div>`;
      if (id === 'text-only') return html`<div class="container-narrow about--text">${text}</div>`;
      return html`<div class="container about about--${id}">${text}
<div class="about__media reveal reveal-d1">${ctx.image(p.image, { ratio: '4x5', path: 'image' })}</div></div>`;
    },
  })),
  css: `
.about{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:clamp(2rem,6vw,5.5rem);align-items:center}
.about--image-left .about__media{order:-1}
.about .head{margin-bottom:1.5rem}
.about__bullets{margin-top:1.6rem;display:grid;gap:.7rem}
.about__bullets li{display:flex;gap:.7rem;align-items:flex-start}
.about__bullets .icon{width:1.25rem;height:1.25rem;margin-top:.22rem;color:var(--link)}
@media (max-width:56rem){.about{grid-template-columns:1fr}.about--image-left .about__media{order:0}.about__media .media{aspect-ratio:4/3}}
`,
  sample: (s) => ({
    eyebrow: s.line('aboutEyebrow'),
    title: s.line('aboutTitle'),
    text: '',
    body: s.line('aboutText'),
    bullets: s.list<string>('aboutBullets', 3),
    primary: { label: s.line('aboutCta'), href: '/about' },
    image: s.img(`About ${s.business.name}`),
  }),
};

export const services: SectionDef = {
  type: 'services',
  label: 'Services',
  description: 'What you offer, optionally with prices and pictures.',
  category: 'offer',
  icon: 'briefcase',
  fields: [
    ...HEAD_FIELDS,
    {
      key: 'items', label: 'Services', type: 'list', itemLabel: 'Service', max: 12,
      fields: [...ITEM_FIELDS, { key: 'price', label: 'Price (optional)', type: 'text' }, { key: 'image', label: 'Image', type: 'image' }],
    },
    { key: 'primary', label: 'Button', type: 'link' },
  ],
  variants: [
    {
      id: 'cards',
      label: 'Cards with icons',
      render: (p, ctx) => html`<div class="container">${head(ctx, p)}
<ul class="grid cols-3">${list(p.items).map(
        (it, i) => html`<li class="card svc ${reveal(i % 3)}"${ctx.item(`items.${i}`)}><span class="icon-box">${ctx.icon(it.icon)}</span>
<h3 class="h3"${ctx.edit(`items.${i}.title`)}>${str(it.title)}</h3><p class="muted feat__text"${ctx.edit(`items.${i}.text`)}>${str(it.text)}</p>
${str(it.price).trim() ? html`<p class="svc__price"${ctx.edit(`items.${i}.price`)}>${str(it.price)}</p>` : empty}</li>`,
      )}</ul>${buttons(ctx, p)}</div>`,
    },
    {
      id: 'photos',
      label: 'Photo cards',
      render: (p, ctx) => html`<div class="container">${head(ctx, p)}
<ul class="grid cols-3">${list(p.items).map(
        (it, i) => html`<li class="svc--photo ${reveal(i % 3)}"${ctx.item(`items.${i}`)}>${ctx.image(it.image, { ratio: '4x3', path: `items.${i}.image` })}
<div class="svc__row"><h3 class="h3"${ctx.edit(`items.${i}.title`)}>${str(it.title)}</h3>${str(it.price).trim() ? html`<span class="svc__tag"${ctx.edit(`items.${i}.price`)}>${str(it.price)}</span>` : empty}</div>
<p class="muted feat__text"${ctx.edit(`items.${i}.text`)}>${str(it.text)}</p></li>`,
      )}</ul>${buttons(ctx, p)}</div>`,
    },
    {
      id: 'rows',
      label: 'Numbered list',
      render: (p, ctx) => html`<div class="container">${head(ctx, p)}
<ol class="svc--rows">${list(p.items).map(
        (it, i) => html`<li class="${reveal(Math.min(i, 3))}"${ctx.item(`items.${i}`)}><span class="svc__num" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>
<h3 class="h3"${ctx.edit(`items.${i}.title`)}>${str(it.title)}</h3><p class="muted"${ctx.edit(`items.${i}.text`)}>${str(it.text)}</p>
<span class="svc__tag"${ctx.edit(`items.${i}.price`)}>${str(it.price)}</span></li>`,
      )}</ol>${buttons(ctx, p)}</div>`,
    },
  ],
  css: `
.svc{display:flex;flex-direction:column}
.svc:hover{transform:translateY(-4px);box-shadow:0 24px 48px -28px rgb(0 0 0 / .35)}
.svc__price{margin-top:auto;padding-top:1.25rem;font-weight:650;color:var(--text)}
.svc__row{display:flex;justify-content:space-between;align-items:baseline;gap:1rem;margin-top:1.1rem}
.svc__tag{font-weight:650;white-space:nowrap;color:var(--link)}
.svc--rows li{display:grid;grid-template-columns:4rem minmax(0,1fr) minmax(0,1.4fr) auto;gap:1rem 2rem;align-items:baseline;padding-block:1.6rem;border-top:var(--border-w) solid var(--border)}
.svc--rows li:last-child{border-bottom:var(--border-w) solid var(--border)}
.svc__num{font-family:var(--font-mono);font-size:.9rem;color:var(--muted)}
@media (max-width:56rem){.svc--rows li{grid-template-columns:3rem 1fr}.svc--rows li p,.svc--rows li .svc__tag{grid-column:2}}
`,
  sample: (s) => ({
    eyebrow: s.line('servicesEyebrow'),
    title: s.line('servicesTitle'),
    text: s.line('servicesText'),
    items: s.list('services', 6).map((it: any) => ({ ...it, image: s.img(it.title) })),
  }),
};

export const steps: SectionDef = {
  type: 'steps',
  label: 'How it works',
  description: 'A numbered process in a few steps.',
  category: 'content',
  icon: 'list-ordered',
  fields: [...HEAD_FIELDS, { key: 'items', label: 'Steps', type: 'list', itemLabel: 'Step', max: 6, fields: [{ key: 'title', label: 'Title', type: 'text' }, { key: 'text', label: 'Text', type: 'textarea' }] }],
  variants: [
    {
      id: 'row',
      label: 'Side by side',
      render: (p, ctx) => html`<div class="container">${head(ctx, p, { center: true })}
<ol class="grid cols-3 steps--row">${list(p.items).map(
        (it, i) => html`<li class="${reveal(i % 3)}"${ctx.item(`items.${i}`)}><span class="steps__num" aria-hidden="true">${i + 1}</span>
<h3 class="h3"${ctx.edit(`items.${i}.title`)}>${str(it.title)}</h3><p class="muted feat__text"${ctx.edit(`items.${i}.text`)}>${str(it.text)}</p></li>`,
      )}</ol></div>`,
    },
    {
      id: 'timeline',
      label: 'Timeline',
      render: (p, ctx) => html`<div class="container-narrow">${head(ctx, p)}
<ol class="steps--line">${list(p.items).map(
        (it, i) => html`<li class="${reveal(Math.min(i, 3))}"${ctx.item(`items.${i}`)}><span class="steps__num" aria-hidden="true">${i + 1}</span>
<div><h3 class="h3"${ctx.edit(`items.${i}.title`)}>${str(it.title)}</h3><p class="muted feat__text"${ctx.edit(`items.${i}.text`)}>${str(it.text)}</p></div></li>`,
      )}</ol></div>`,
    },
  ],
  css: `
.steps__num{display:grid;place-items:center;width:2.75rem;height:2.75rem;border-radius:999px;background:var(--btn-bg);color:var(--btn-fg);font-family:var(--font-head);font-weight:700;margin-bottom:1.2rem;flex:none}
.style-brutalist .steps__num,.style-editorial .steps__num,.style-elegant .steps__num{border-radius:var(--radius)}
.steps--row{counter-reset:s}
.steps--line li{display:flex;gap:1.5rem;padding-bottom:2.25rem;position:relative}
.steps--line li:not(:last-child)::before{content:"";position:absolute;left:1.375rem;top:2.75rem;bottom:0;width:var(--border-w);background:var(--border)}
.steps--line .steps__num{margin:0;position:relative}
`,
  sample: (s) => ({
    eyebrow: s.line('stepsEyebrow'),
    title: s.line('stepsTitle'),
    text: '',
    items: s.list('steps', 4),
  }),
};

export const stats: SectionDef = {
  type: 'stats',
  label: 'Numbers',
  description: 'A few impressive figures.',
  category: 'proof',
  icon: 'chart-no-axes-column',
  fields: [...HEAD_FIELDS, { key: 'items', label: 'Numbers', type: 'list', itemLabel: 'Number', max: 4, fields: [{ key: 'value', label: 'Number', type: 'text' }, { key: 'label', label: 'What it means', type: 'text' }] }],
  variants: [
    {
      id: 'row',
      label: 'In a row',
      render: (p, ctx) => html`<div class="container">${head(ctx, p, { center: true })}
<dl class="stats">${list(p.items).map(
        (it, i) => html`<div class="${reveal(i)}"${ctx.item(`items.${i}`)}><dt class="muted"${ctx.edit(`items.${i}.label`)}>${str(it.label)}</dt><dd${ctx.edit(`items.${i}.value`)}>${str(it.value)}</dd></div>`,
      )}</dl></div>`,
    },
    {
      id: 'cards',
      label: 'Cards',
      render: (p, ctx) => html`<div class="container">${head(ctx, p)}
<dl class="grid cols-4 stats--cards">${list(p.items).map(
        (it, i) => html`<div class="card ${reveal(i)}"${ctx.item(`items.${i}`)}><dt class="muted"${ctx.edit(`items.${i}.label`)}>${str(it.label)}</dt><dd${ctx.edit(`items.${i}.value`)}>${str(it.value)}</dd></div>`,
      )}</dl></div>`,
    },
  ],
  css: `
.s-stats{padding-block:clamp(3rem,6vw,4.5rem)}
.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(10rem,1fr));gap:2rem;text-align:center}
.stats > div,.stats--cards > div{display:flex;flex-direction:column-reverse;gap:.35rem}
.stats dd,.stats--cards dd{font-family:var(--font-head);font-weight:var(--head-weight);font-size:clamp(2.2rem,5vw,3.6rem);letter-spacing:var(--head-tracking);line-height:1}
`,
  sample: (s) => ({ eyebrow: '', title: '', text: '', items: s.list('stats', 4) }),
};

export const richtext: SectionDef = {
  type: 'richtext',
  label: 'Text',
  description: 'A plain block of text for anything you want to say.',
  category: 'basic',
  icon: 'text',
  fields: [...HEAD_FIELDS, { key: 'body', label: 'Text (leave an empty line between paragraphs)', type: 'textarea' }],
  variants: [
    {
      id: 'narrow',
      label: 'Narrow column',
      render: (p, ctx) => html`<div class="container-narrow">${head(ctx, p)}<div class="prose rt reveal"${ctx.edit('body')}>${paragraphs(p.body)}</div></div>`,
    },
    {
      id: 'centered',
      label: 'Centered',
      render: (p, ctx) => html`<div class="container-narrow rt--center">${head(ctx, p, { center: true })}<div class="prose rt reveal"${ctx.edit('body')}>${paragraphs(p.body)}</div></div>`,
    },
  ],
  css: `.rt{font-size:1.125rem;line-height:1.75}.rt--center{text-align:center}`,
  sample: (s) => ({ eyebrow: '', title: 'A few words', text: '', body: s.line('aboutText') }),
};

export const cards: SectionDef = {
  type: 'cards',
  label: 'Card grid',
  description: 'Flexible cards with picture, title, text and link. Works for almost anything.',
  category: 'basic',
  icon: 'gallery-vertical-end',
  fields: [
    ...HEAD_FIELDS,
    {
      key: 'items', label: 'Cards', type: 'list', itemLabel: 'Card', max: 12,
      fields: [
        { key: 'image', label: 'Image', type: 'image' },
        { key: 'label', label: 'Small label', type: 'text' },
        { key: 'title', label: 'Title', type: 'text' },
        { key: 'text', label: 'Text', type: 'textarea' },
        { key: 'link', label: 'Link', type: 'link' },
      ],
    },
  ],
  variants: [
    {
      id: 'grid',
      label: 'Three columns',
      render: (p, ctx) => html`<div class="container">${head(ctx, p)}
<ul class="grid cols-3">${list(p.items).map((it, i) => {
        const href = it.link?.label ? ctx.href(it.link.href) : '';
        return html`<li class="cardx ${reveal(i % 3)}"${ctx.item(`items.${i}`)}>${ctx.image(it.image, { ratio: '3x2', path: `items.${i}.image` })}
${str(it.label).trim() ? html`<p class="cardx__label"${ctx.edit(`items.${i}.label`)}>${str(it.label)}</p>` : empty}
<h3 class="h3"${ctx.edit(`items.${i}.title`)}>${str(it.title)}</h3><p class="muted feat__text"${ctx.edit(`items.${i}.text`)}>${str(it.text)}</p>
${href ? html`<a class="link-arrow cardx__link" href="${href}"><span${ctx.edit(`items.${i}.link.label`)}>${str(it.link.label)}</span>${ctx.icon('arrow-right')}</a>` : empty}</li>`;
      })}</ul></div>`,
    },
  ],
  css: `
.cardx .media{margin-bottom:1.2rem}
.cardx .media img{transition:transform .5s cubic-bezier(.2,.7,.2,1)}
.cardx:hover .media img{transform:scale(1.04)}
.cardx__label{font-size:.8125rem;font-weight:650;letter-spacing:.08em;text-transform:uppercase;color:var(--link);margin-bottom:.5rem}
.cardx__link{margin-top:1rem}
`,
  sample: (s) => ({
    eyebrow: '',
    title: s.line('servicesTitle'),
    text: '',
    items: s.list('services', 3).map((it: any) => ({ image: s.img(it.title), label: '', title: it.title, text: it.text, link: { label: 'Learn more', href: '/#contact' } })),
  }),
};

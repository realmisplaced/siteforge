import { empty, html } from '../html';
import { BUTTON_FIELDS, HEAD_FIELDS, button, buttons, head, list, reveal, str, type SectionDef } from './types';

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('');

export const testimonials: SectionDef = {
  type: 'testimonials',
  label: 'Testimonials',
  description: 'What customers say about you.',
  category: 'proof',
  icon: 'message-square-quote',
  fields: [
    ...HEAD_FIELDS,
    {
      key: 'items', label: 'Quotes', type: 'list', itemLabel: 'Quote', max: 9,
      fields: [{ key: 'quote', label: 'Quote', type: 'textarea' }, { key: 'name', label: 'Name', type: 'text' }, { key: 'role', label: 'Role or place', type: 'text' }],
    },
  ],
  variants: [
    {
      id: 'grid',
      label: 'Cards',
      render: (p, ctx) => html`<div class="container">${head(ctx, p, { center: true })}
<ul class="grid cols-3">${list(p.items).map(
        (it, i) => html`<li class="card tst ${reveal(i % 3)}"${ctx.item(`items.${i}`)}><div class="tst__stars" role="img" aria-label="5 out of 5 stars">${[0, 1, 2, 3, 4].map(() => ctx.icon('star'))}</div>
<blockquote${ctx.edit(`items.${i}.quote`)}>${str(it.quote)}</blockquote>
<div class="tst__who"><span class="tst__avatar" aria-hidden="true">${initials(str(it.name))}</span><div><p class="tst__name"${ctx.edit(`items.${i}.name`)}>${str(it.name)}</p><p class="muted tst__role"${ctx.edit(`items.${i}.role`)}>${str(it.role)}</p></div></div></li>`,
      )}</ul></div>`,
    },
    {
      id: 'spotlight',
      label: 'One big quote',
      render: (p, ctx) => {
        const it = list(p.items)[0];
        if (!it) return empty;
        return html`<div class="container-narrow tst--big reveal"${ctx.item('items.0')}><span class="tst__mark" aria-hidden="true">${ctx.icon('quote')}</span>
<blockquote class="h2"${ctx.edit('items.0.quote')}>${str(it.quote)}</blockquote>
<p class="tst__name"${ctx.edit('items.0.name')}>${str(it.name)}</p><p class="muted"${ctx.edit('items.0.role')}>${str(it.role)}</p></div>`;
      },
    },
    {
      id: 'wall',
      label: 'Wall of quotes',
      render: (p, ctx) => html`<div class="container">${head(ctx, p)}
<ul class="tst--wall">${list(p.items).map(
        (it, i) => html`<li class="card tst ${reveal(i % 3)}"${ctx.item(`items.${i}`)}><blockquote${ctx.edit(`items.${i}.quote`)}>${str(it.quote)}</blockquote>
<div class="tst__who"><span class="tst__avatar" aria-hidden="true">${initials(str(it.name))}</span><div><p class="tst__name"${ctx.edit(`items.${i}.name`)}>${str(it.name)}</p><p class="muted tst__role"${ctx.edit(`items.${i}.role`)}>${str(it.role)}</p></div></div></li>`,
      )}</ul></div>`,
    },
  ],
  css: `
.tst{display:flex;flex-direction:column;gap:1.25rem}
.tst blockquote{font-size:1.06rem;line-height:1.6}
.tst__stars{display:flex;gap:.15rem;color:var(--c-accent)}
.tst__stars .icon{width:1.05rem;height:1.05rem;fill:currentColor}
.tone-brand .tst__stars{color:var(--text)}
.tst__who{display:flex;align-items:center;gap:.8rem;margin-top:auto}
.tst__avatar{display:grid;place-items:center;width:2.6rem;height:2.6rem;border-radius:999px;background:var(--tint);color:var(--link);font-weight:700;font-size:.9rem;flex:none}
.tone-brand .tst__avatar{color:var(--text)}
.tst__name{font-weight:650}
.tst__role{font-size:.92rem}
.tst--big{text-align:center}
.tst--big blockquote{font-size:clamp(1.5rem,3.2vw,2.3rem);line-height:1.3;margin-bottom:2rem}
.tst__mark{display:inline-block;color:var(--link);margin-bottom:1.5rem}
.tst__mark .icon{width:2.5rem;height:2.5rem}
.tst--wall{columns:3 18rem;column-gap:clamp(1rem,2.2vw,1.75rem)}
.tst--wall li{break-inside:avoid;margin-bottom:clamp(1rem,2.2vw,1.75rem)}
`,
  sample: (s) => ({ eyebrow: s.line('testimonialsEyebrow'), title: s.line('testimonialsTitle'), text: '', items: s.list('testimonials', 3) }),
};

export const logos: SectionDef = {
  type: 'logos',
  label: 'Trusted by',
  description: 'A row of names of customers, partners or press.',
  category: 'proof',
  icon: 'badge-check',
  fields: [{ key: 'title', label: 'Line above', type: 'text' }, { key: 'items', label: 'Names', type: 'list', itemLabel: 'Name', max: 8, fields: [{ key: '', label: 'Name', type: 'text' }] }],
  variants: [
    {
      id: 'row',
      label: 'Row',
      render: (p, ctx) => html`<div class="container logos reveal"><p class="muted logos__title"${ctx.edit('title')}>${str(p.title)}</p>
<ul>${list<string>(p.items).map((n, i) => html`<li${ctx.edit(`items.${i}`)}>${str(n)}</li>`)}</ul></div>`,
    },
  ],
  css: `
.s-logos{padding-block:clamp(2rem,4vw,3rem)}
.logos{text-align:center}
.logos__title{font-size:.9rem;margin-bottom:1.25rem}
.logos ul{display:flex;flex-wrap:wrap;justify-content:center;gap:1rem 3rem}
.logos li{font-family:var(--font-head);font-weight:700;font-size:1.25rem;letter-spacing:-.02em;color:var(--muted);opacity:.85}
`,
  sample: (s) => ({ title: s.line('logosTitle'), items: s.list<string>('logos', 5) }),
};

export const team: SectionDef = {
  type: 'team',
  label: 'Team',
  description: 'The people behind the business.',
  category: 'proof',
  icon: 'users-round',
  fields: [
    ...HEAD_FIELDS,
    {
      key: 'items', label: 'People', type: 'list', itemLabel: 'Person', max: 12,
      fields: [{ key: 'image', label: 'Photo', type: 'image' }, { key: 'name', label: 'Name', type: 'text' }, { key: 'role', label: 'Role', type: 'text' }, { key: 'text', label: 'Short bio', type: 'textarea' }],
    },
  ],
  variants: [
    {
      id: 'grid',
      label: 'Portrait grid',
      render: (p, ctx) => html`<div class="container">${head(ctx, p)}
<ul class="grid cols-4">${list(p.items).map(
        (it, i) => html`<li class="${reveal(i % 4)}"${ctx.item(`items.${i}`)}>${ctx.image(it.image, { ratio: '4x5', path: `items.${i}.image` })}
<h3 class="h3 team__name"${ctx.edit(`items.${i}.name`)}>${str(it.name)}</h3><p class="team__role"${ctx.edit(`items.${i}.role`)}>${str(it.role)}</p>
${str(it.text).trim() ? html`<p class="muted feat__text"${ctx.edit(`items.${i}.text`)}>${str(it.text)}</p>` : empty}</li>`,
      )}</ul></div>`,
    },
  ],
  css: `.team__name{margin-top:1.1rem}.team__role{color:var(--link);font-weight:550;font-size:.95rem;margin-top:.2rem}`,
  sample: (s) => ({
    eyebrow: s.line('teamEyebrow'),
    title: s.line('teamTitle'),
    text: '',
    items: s.list('team', 4).map((m: any) => ({ ...m, image: s.img(`Portrait of ${m.name}`), text: '' })),
  }),
};

export const pricing: SectionDef = {
  type: 'pricing',
  label: 'Pricing',
  description: 'Plans or packages side by side.',
  category: 'offer',
  icon: 'tag',
  fields: [
    ...HEAD_FIELDS,
    {
      key: 'items', label: 'Plans', type: 'list', itemLabel: 'Plan', max: 4,
      fields: [
        { key: 'name', label: 'Name', type: 'text' },
        { key: 'price', label: 'Price', type: 'text' },
        { key: 'period', label: 'Per (month, session, ...)', type: 'text' },
        { key: 'text', label: 'Short description', type: 'text' },
        { key: 'features', label: 'Included', type: 'list', itemLabel: 'Line', max: 10, fields: [{ key: '', label: 'Text', type: 'text' }] },
        { key: 'featured', label: 'Highlight this plan', type: 'boolean' },
        { key: 'link', label: 'Button', type: 'link' },
      ],
    },
    { key: 'note', label: 'Small note below', type: 'text' },
  ],
  variants: [
    {
      id: 'cards',
      label: 'Cards',
      render: (p, ctx) => html`<div class="container">${head(ctx, p, { center: true })}
<ul class="grid cols-3 price">${list(p.items).map(
        (it, i) => html`<li class="card price__plan${it.featured ? ' is-featured' : ''} ${reveal(i % 3)}"${ctx.item(`items.${i}`)}>
${it.featured ? html`<p class="price__badge">Most popular</p>` : empty}
<h3 class="h3"${ctx.edit(`items.${i}.name`)}>${str(it.name)}</h3><p class="muted price__text"${ctx.edit(`items.${i}.text`)}>${str(it.text)}</p>
<p class="price__amount"><span${ctx.edit(`items.${i}.price`)}>${str(it.price)}</span>${str(it.period).trim() ? html`<small class="muted"> / <span${ctx.edit(`items.${i}.period`)}>${str(it.period)}</span></small>` : empty}</p>
<ul class="price__list">${list<string>(it.features).map((f, j) => html`<li>${ctx.icon('check')}<span${ctx.edit(`items.${i}.features.${j}`)}>${str(f)}</span></li>`)}</ul>
${button(ctx, it.link, `items.${i}.link`, it.featured ? 'primary' : 'ghost')}</li>`,
      )}</ul>${str(p.note).trim() ? html`<p class="muted price__note"${ctx.edit('note')}>${str(p.note)}</p>` : empty}</div>`,
    },
  ],
  css: `
.price{align-items:stretch}
.price__plan{display:flex;flex-direction:column;position:relative}
.price__plan.is-featured{border-color:var(--brand);box-shadow:0 0 0 1px var(--brand),0 30px 60px -30px color-mix(in srgb,var(--brand) 55%,transparent)}
.price__badge{position:absolute;top:-.85rem;left:1.5rem;background:var(--btn-bg);color:var(--btn-fg);font-size:.78rem;font-weight:700;letter-spacing:.05em;text-transform:uppercase;padding:.3rem .75rem;border-radius:999px}
.price__text{margin-top:.4rem;min-height:1.6em}
.price__amount{font-family:var(--font-head);font-weight:var(--head-weight);font-size:clamp(2.2rem,4vw,3rem);letter-spacing:var(--head-tracking);line-height:1;margin-block:1.5rem}
.price__amount small{font-family:var(--font-body);font-size:1rem;font-weight:400;letter-spacing:0}
.price__list{display:grid;gap:.7rem;margin-bottom:2rem}
.price__list li{display:flex;gap:.65rem;align-items:flex-start}
.price__list .icon{width:1.15rem;height:1.15rem;margin-top:.25rem;color:var(--link)}
.price__plan .btn{margin-top:auto}
.price__note{text-align:center;margin-top:2rem;font-size:.95rem}
`,
  sample: (s) => ({
    eyebrow: s.line('pricingEyebrow'),
    title: s.line('pricingTitle'),
    text: s.line('pricingText'),
    items: s.list('plans', 3).map((pl: any) => ({ ...pl, link: s.cta })),
    note: '',
  }),
};

export const menu: SectionDef = {
  type: 'menu',
  label: 'Menu / price list',
  description: 'Items with prices, grouped under headings.',
  category: 'offer',
  icon: 'utensils',
  fields: [
    ...HEAD_FIELDS,
    {
      key: 'groups', label: 'Groups', type: 'list', itemLabel: 'Group', max: 8,
      fields: [
        { key: 'title', label: 'Heading', type: 'text' },
        {
          key: 'items', label: 'Items', type: 'list', itemLabel: 'Item', max: 20,
          fields: [{ key: 'name', label: 'Name', type: 'text' }, { key: 'text', label: 'Description', type: 'text' }, { key: 'price', label: 'Price', type: 'text' }],
        },
      ],
    },
    { key: 'note', label: 'Small note below', type: 'text' },
  ],
  variants: [
    {
      id: 'columns',
      label: 'Two columns',
      render: (p, ctx) => html`<div class="container">${head(ctx, p, { center: true })}
<div class="menu">${list(p.groups).map(
        (g, i) => html`<div class="menu__group ${reveal(i % 2)}"${ctx.item(`groups.${i}`)}><h3 class="h3 menu__title"${ctx.edit(`groups.${i}.title`)}>${str(g.title)}</h3>
<ul>${list(g.items).map(
          (it, j) => html`<li${ctx.item(`groups.${i}.items.${j}`)}><div class="menu__line"><span class="menu__name"${ctx.edit(`groups.${i}.items.${j}.name`)}>${str(it.name)}</span><span class="menu__dots" aria-hidden="true"></span><span class="menu__price"${ctx.edit(`groups.${i}.items.${j}.price`)}>${str(it.price)}</span></div>
${str(it.text).trim() ? html`<p class="muted menu__text"${ctx.edit(`groups.${i}.items.${j}.text`)}>${str(it.text)}</p>` : empty}</li>`,
        )}</ul></div>`,
      )}</div>${str(p.note).trim() ? html`<p class="muted price__note"${ctx.edit('note')}>${str(p.note)}</p>` : empty}</div>`,
    },
  ],
  css: `
.menu{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,24rem),1fr));gap:clamp(2rem,5vw,4rem)}
.menu__title{padding-bottom:.9rem;margin-bottom:1.1rem;border-bottom:var(--border-w) solid var(--border);color:var(--link)}
.menu__group li + li{margin-top:1.15rem}
.menu__line{display:flex;align-items:baseline;gap:.75rem}
.menu__name{font-weight:650}
.menu__dots{flex:1;border-bottom:1px dotted var(--muted);opacity:.5;transform:translateY(-.25em)}
.menu__price{font-weight:650;white-space:nowrap}
.menu__text{font-size:.95rem;margin-top:.15rem;max-width:34ch}
.price__note{text-align:center;margin-top:2rem;font-size:.95rem}
`,
  sample: (s) => ({ eyebrow: s.line('menuEyebrow'), title: s.line('menuTitle'), text: '', groups: s.list('menu', 4), note: s.line('menuNote') }),
};

export const gallery: SectionDef = {
  type: 'gallery',
  label: 'Gallery',
  description: 'A set of pictures.',
  category: 'media',
  icon: 'images',
  fields: [...HEAD_FIELDS, { key: 'items', label: 'Pictures', type: 'list', itemLabel: 'Picture', max: 24, fields: [{ key: 'image', label: 'Image', type: 'image' }, { key: 'caption', label: 'Caption (optional)', type: 'text' }] }],
  variants: [
    {
      id: 'grid',
      label: 'Even grid',
      render: (p, ctx) => html`<div class="container">${head(ctx, p)}
<ul class="grid cols-3">${list(p.items).map(
        (it, i) => html`<li class="gal ${reveal(i % 3)}"${ctx.item(`items.${i}`)}><figure>${ctx.image(it.image, { ratio: '1x1', path: `items.${i}.image` })}
${str(it.caption).trim() ? html`<figcaption class="muted"${ctx.edit(`items.${i}.caption`)}>${str(it.caption)}</figcaption>` : empty}</figure></li>`,
      )}</ul></div>`,
    },
    {
      id: 'mosaic',
      label: 'Mosaic',
      render: (p, ctx) => html`<div class="container">${head(ctx, p)}
<ul class="gal--mosaic">${list(p.items).map(
        (it, i) => html`<li class="gal ${reveal(i % 3)}"${ctx.item(`items.${i}`)}>${ctx.image(it.image, { ratio: i % 6 === 0 ? '4x3' : '1x1', path: `items.${i}.image` })}</li>`,
      )}</ul></div>`,
    },
  ],
  css: `
.gal .media img{transition:transform .6s cubic-bezier(.2,.7,.2,1)}
.gal:hover .media img{transform:scale(1.05)}
.gal figcaption{font-size:.92rem;margin-top:.6rem}
.gal--mosaic{display:grid;grid-template-columns:repeat(3,1fr);grid-auto-flow:dense;gap:clamp(.6rem,1.4vw,1rem)}
.gal--mosaic li:nth-child(6n+1){grid-column:span 2;grid-row:span 2}
.gal--mosaic .media{height:100%;aspect-ratio:auto;min-height:9rem}
.gal--mosaic li:not(:nth-child(6n+1)) .media{aspect-ratio:1}
@media (max-width:40rem){.gal--mosaic{grid-template-columns:repeat(2,1fr)}}
`,
  sample: (s) => ({
    eyebrow: s.line('galleryEyebrow'),
    title: s.line('galleryTitle'),
    text: '',
    items: [0, 1, 2, 3, 4, 5].map((i) => ({ image: s.img(`${s.business.name} photo ${i + 1}`), caption: '' })),
  }),
};

export const faq: SectionDef = {
  type: 'faq',
  label: 'Questions & answers',
  description: 'Common questions that open when clicked.',
  category: 'content',
  icon: 'circle-help',
  fields: [...HEAD_FIELDS, { key: 'items', label: 'Questions', type: 'list', itemLabel: 'Question', max: 16, fields: [{ key: 'q', label: 'Question', type: 'text' }, { key: 'a', label: 'Answer', type: 'textarea' }] }],
  variants: [
    {
      id: 'centered',
      label: 'Centered',
      render: (p, ctx) => html`<div class="container-narrow">${head(ctx, p, { center: true })}${faqList(p, ctx)}</div>`,
    },
    {
      id: 'side',
      label: 'Title left, questions right',
      render: (p, ctx) => html`<div class="container faq--side"><div>${head(ctx, p)}</div>${faqList(p, ctx)}</div>`,
    },
  ],
  css: `
.faq details{border-top:var(--border-w) solid var(--border)}
.faq details:last-child{border-bottom:var(--border-w) solid var(--border)}
.faq summary{display:flex;justify-content:space-between;align-items:center;gap:1.5rem;padding-block:1.35rem;cursor:pointer;font-family:var(--font-head);font-weight:600;font-size:1.12rem;list-style:none}
.faq summary::-webkit-details-marker{display:none}
.faq summary .icon{width:1.25rem;height:1.25rem;color:var(--muted);transition:transform .25s ease}
.faq details[open] summary .icon{transform:rotate(45deg)}
.faq__a{padding-bottom:1.5rem;color:var(--muted);max-width:60ch}
.faq--side{display:grid;grid-template-columns:minmax(0,.8fr) minmax(0,1.2fr);gap:clamp(2rem,6vw,5rem)}
@media (max-width:56rem){.faq--side{grid-template-columns:1fr}}
`,
  sample: (s) => ({ eyebrow: s.line('faqEyebrow'), title: s.line('faqTitle'), text: '', items: s.list('faq', 5) }),
};

function faqList(p: any, ctx: Parameters<SectionDef['variants'][number]['render']>[1]) {
  return html`<div class="faq reveal reveal-d1">${list(p.items).map(
    (it, i) => html`<details${ctx.item(`items.${i}`)}><summary><span${ctx.edit(`items.${i}.q`)}>${str(it.q)}</span>${ctx.icon('plus')}</summary>
<p class="faq__a"${ctx.edit(`items.${i}.a`)}>${str(it.a)}</p></details>`,
  )}</div>`;
}

export const cta: SectionDef = {
  type: 'cta',
  label: 'Call to action',
  description: 'A strong closing line with a button.',
  category: 'action',
  icon: 'megaphone',
  fields: [{ key: 'title', label: 'Title', type: 'text' }, { key: 'text', label: 'Text', type: 'textarea' }, ...BUTTON_FIELDS],
  variants: [
    {
      id: 'center',
      label: 'Centered',
      render: (p, ctx) => html`<div class="container-narrow cta--center reveal"><h2 class="h2"${ctx.edit('title')}>${str(p.title)}</h2>
${str(p.text).trim() ? html`<p class="lead cta__text"${ctx.edit('text')}>${str(p.text)}</p>` : empty}${buttons(ctx, p)}</div>`,
    },
    {
      id: 'box',
      label: 'Coloured box',
      render: (p, ctx) => html`<div class="container"><div class="cta--box tone-brand reveal"><div><h2 class="h2"${ctx.edit('title')}>${str(p.title)}</h2>
${str(p.text).trim() ? html`<p class="lead cta__text"${ctx.edit('text')}>${str(p.text)}</p>` : empty}</div>${buttons(ctx, p)}</div></div>`,
    },
  ],
  css: `
.cta--center{text-align:center}
.cta--center .btn-row{justify-content:center}
.cta__text{margin-top:1rem}
.cta--box{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:2rem;padding:clamp(2rem,5vw,4rem);border-radius:calc(var(--radius-lg) * 1.4);position:relative;overflow:hidden}
.cta--box::before{content:"";position:absolute;inset:0;background:radial-gradient(60% 120% at 100% 0%,rgb(255 255 255 / .18),transparent 60%);pointer-events:none}
.cta--box > *{position:relative}
.cta--box .btn-row{margin-top:0}
.cta--box .h2{max-width:20ch}
`,
  sample: (s) => ({ title: s.line('ctaTitle'), text: s.line('ctaText'), primary: s.cta, secondary: null }),
};

export const contact: SectionDef = {
  type: 'contact',
  label: 'Contact',
  description: 'Your contact details, opening hours and a message form.',
  category: 'action',
  icon: 'mail',
  fields: [
    ...HEAD_FIELDS,
    { key: 'showForm', label: 'Show message form', type: 'boolean' },
    { key: 'showHours', label: 'Show opening hours', type: 'boolean' },
    { key: 'formButton', label: 'Form button text', type: 'text' },
  ],
  variants: [
    {
      id: 'split',
      label: 'Details and form',
      render: (p, ctx) => {
        const b = ctx.spec.business;
        const mapUrl = b.address ? `https://www.openstreetmap.org/search?query=${encodeURIComponent(`${b.address} ${b.city}`.trim())}` : '';
        const rows = [
          b.email && html`<li>${ctx.icon('mail')}<div><p class="ct__label">Email</p><a href="${ctx.href(`mailto:${b.email}`)}">${b.email}</a></div></li>`,
          b.phone && html`<li>${ctx.icon('phone')}<div><p class="ct__label">Phone</p><a href="${ctx.href(`tel:${b.phone.replace(/[^+\d]/g, '')}`)}">${b.phone}</a></div></li>`,
          b.address && html`<li>${ctx.icon('map-pin')}<div><p class="ct__label">Address</p><p>${b.address}${b.city && !b.address.includes(b.city) ? `, ${b.city}` : ''}</p><a class="ct__map" href="${ctx.href(mapUrl)}" target="_blank" rel="noopener noreferrer">Open map</a></div></li>`,
        ].filter(Boolean);
        const hours = p.showHours !== false && b.hours.length
          ? html`<div class="ct__hours"><p class="ct__label">Opening hours</p><dl>${b.hours.map((h) => html`<div><dt>${h.days}</dt><dd>${h.time}</dd></div>`)}</dl></div>`
          : empty;
        const mode = ctx.spec.features.contactForm;
        const showForm = p.showForm !== false && mode !== 'none' && (mode === 'cloudflare' || b.email);
        const form = showForm
          ? html`<form class="card ct__form" method="post" action="${mode === 'cloudflare' ? ctx.href('/api/contact') : ctx.href(`mailto:${b.email}`)}"${mode === 'cloudflare' ? html` data-sf-form` : html` enctype="text/plain"`}>
<div class="ct__field"><label for="ct-name">Name</label><input id="ct-name" name="name" type="text" autocomplete="name" required maxlength="100"></div>
<div class="ct__field"><label for="ct-email">Email</label><input id="ct-email" name="email" type="email" autocomplete="email" required maxlength="200"></div>
<div class="ct__field"><label for="ct-message">Message</label><textarea id="ct-message" name="message" rows="5" required maxlength="4000"></textarea></div>
${mode === 'cloudflare' ? html`<div class="ct__hp" aria-hidden="true"><label for="ct-website">Leave this empty</label><input id="ct-website" name="website" type="text" tabindex="-1" autocomplete="off"></div>` : empty}
<button class="btn btn-primary" type="submit"><span${ctx.edit('formButton')}>${str(p.formButton) || 'Send message'}</span>${ctx.icon('send')}</button>
<p class="ct__status muted" role="status" aria-live="polite"></p></form>`
          : empty;
        return html`<div class="container ct${showForm ? '' : ' ct--solo'}"><div>${head(ctx, p)}
<ul class="ct__rows reveal reveal-d1">${rows}</ul>${hours}</div>${form ? html`<div class="reveal reveal-d2">${form}</div>` : empty}</div>`;
      },
    },
  ],
  css: `
.ct{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:clamp(2rem,6vw,5rem);align-items:start}
.ct--solo{grid-template-columns:1fr}
.ct .head{margin-bottom:2rem}
.ct__rows{display:grid;gap:1.4rem}
.ct__rows li{display:flex;gap:1rem;align-items:flex-start}
.ct__rows .icon{color:var(--link);margin-top:.2rem}
.ct__label{font-size:.8125rem;font-weight:650;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);margin-bottom:.15rem}
.ct__map{display:inline-block;margin-top:.25rem;font-size:.95rem}
.ct__hours{margin-top:2rem;padding-top:1.75rem;border-top:var(--border-w) solid var(--border)}
.ct__hours dl{margin-top:.5rem;display:grid;gap:.35rem;max-width:22rem}
.ct__hours dl div{display:flex;justify-content:space-between;gap:2rem}
.ct__hours dd{color:var(--muted)}
.ct__form{display:grid;gap:1.1rem}
.ct__field{display:grid;gap:.4rem}
.ct__field label{font-weight:600;font-size:.95rem}
.ct__field input,.ct__field textarea{width:100%;padding:.8rem .95rem;background:var(--bg);border:var(--border-w) solid var(--border);border-radius:var(--radius);transition:border-color .15s ease,box-shadow .15s ease}
.ct__field textarea{resize:vertical;min-height:8rem}
.ct__field input:focus,.ct__field textarea:focus{outline:none;border-color:var(--link);box-shadow:0 0 0 3px color-mix(in srgb,var(--link) 25%,transparent)}
.ct__hp{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden}
.ct__status:empty{display:none}
@media (max-width:56rem){.ct{grid-template-columns:1fr}}
`,
  sample: (s) => ({ eyebrow: s.line('contactEyebrow'), title: s.line('contactTitle'), text: s.line('contactText'), showForm: true, showHours: true, formButton: 'Send message' }),
};

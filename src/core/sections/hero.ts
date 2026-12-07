import { empty, html } from '../html';
import { BUTTON_FIELDS, buttons, list, str, type RenderCtx, type SectionDef } from './types';

function copy(ctx: RenderCtx, p: any, big = true) {
  const eyebrow = str(p.eyebrow).trim();
  const text = str(p.text).trim();
  return html`${eyebrow ? html`<p class="eyebrow reveal"${ctx.edit('eyebrow')}>${eyebrow}</p>` : empty}
<h1 class="${big ? 'h1' : 'h2'} reveal reveal-d1"${ctx.edit('title')}>${str(p.title)}</h1>
${text ? html`<p class="lead hero__text reveal reveal-d2"${ctx.edit('text')}>${text}</p>` : empty}
<div class="reveal reveal-d3">${buttons(ctx, p)}</div>
${points(ctx, p)}`;
}

function points(ctx: RenderCtx, p: any) {
  const items = list<string>(p.points).filter((x) => str(x).trim());
  if (!items.length) return empty;
  return html`<ul class="hero__points reveal reveal-d4">${items.map(
    (x, i) => html`<li>${ctx.icon('check')}<span${ctx.edit(`points.${i}`)}>${str(x)}</span></li>`,
  )}</ul>`;
}

export const hero: SectionDef = {
  type: 'hero',
  label: 'Hero',
  description: 'The big opening of a page: headline, short text and buttons.',
  category: 'intro',
  icon: 'sparkles',
  fields: [
    { key: 'eyebrow', label: 'Small label above the headline', type: 'text' },
    { key: 'title', label: 'Headline', type: 'text' },
    { key: 'text', label: 'Text', type: 'textarea' },
    ...BUTTON_FIELDS,
    { key: 'points', label: 'Short selling points', type: 'list', itemLabel: 'Point', max: 4, fields: [{ key: '', label: 'Text', type: 'text' }] },
    { key: 'image', label: 'Image', type: 'image' },
  ],
  variants: [
    {
      id: 'split',
      label: 'Text left, image right',
      render: (p, ctx) => html`<div class="container hero__split">
<div class="hero__copy">${copy(ctx, p)}</div>
<div class="hero__visual reveal reveal-d2">${ctx.image(p.image, { ratio: '4x5', eager: true, path: 'image' })}</div>
</div>`,
    },
    {
      id: 'centered',
      label: 'Centered with glow',
      render: (p, ctx) => html`<div class="hero__glow" aria-hidden="true"></div>
<div class="container hero__center">${copy(ctx, p)}</div>`,
    },
    {
      id: 'cover',
      label: 'Full image background',
      render: (p, ctx) => html`<div class="hero__bg">${ctx.image(p.image, { ratio: '21x9', eager: true, path: 'image', cls: 'hero__bgimg' })}</div>
<div class="container hero__cover">${copy(ctx, p)}</div>`,
    },
    {
      id: 'stacked',
      label: 'Headline, then wide image',
      render: (p, ctx) => html`<div class="container">
<div class="hero__stack">${copy(ctx, p)}</div>
<div class="hero__wide reveal reveal-d3">${ctx.image(p.image, { ratio: '21x9', eager: true, path: 'image' })}</div>
</div>`,
    },
    {
      id: 'minimal',
      label: 'Large type only',
      render: (p, ctx) => html`<div class="container hero__minimal">${copy(ctx, p)}</div>`,
    },
  ],
  css: `
.s-hero{padding-block:clamp(3.5rem,8vw,7rem);overflow:hidden}
.hero__text{max-width:36rem;margin-top:1.5rem}
.hero__split{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,.9fr);gap:clamp(2rem,6vw,5rem);align-items:center}
.hero__visual .media{box-shadow:0 40px 80px -40px rgb(0 0 0 / .45);max-height:38rem}
.hero__points{display:flex;flex-wrap:wrap;gap:.6rem 1.5rem;margin-top:2rem;color:var(--muted);font-size:.97rem}
.hero__points li{display:flex;align-items:center;gap:.45rem}
.hero__points .icon{width:1.1rem;height:1.1rem;color:var(--link)}
.hero__center,.hero__minimal{text-align:center;position:relative}
.hero__center .hero__text,.hero__minimal .hero__text{margin-inline:auto}
.hero__center .btn-row,.hero__center .hero__points,.hero__minimal .btn-row,.hero__minimal .hero__points{justify-content:center}
.hero__center .h1,.hero__minimal .h1{max-width:18ch;margin-inline:auto}
.s-hero--centered{padding-block:clamp(5rem,12vw,10rem)}
.hero__glow{position:absolute;inset:-30% -10% auto;height:120%;background:radial-gradient(42% 46% at 50% 38%,color-mix(in srgb,var(--brand) 26%,transparent),transparent 70%),radial-gradient(30% 34% at 22% 30%,color-mix(in srgb,var(--c-accent) 16%,transparent),transparent 70%);pointer-events:none}
.s-hero--cover{padding-block:clamp(7rem,18vw,14rem);--text:#fff;--muted:rgb(255 255 255 / .86);--border:rgb(255 255 255 / .45);--link:#fff;color:#fff}
.hero__bg{position:absolute;inset:0}
.hero__bg .media{height:100%;border-radius:0;aspect-ratio:auto}
.hero__bg::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgb(0 0 0 / .78),rgb(0 0 0 / .45) 60%,rgb(0 0 0 / .3))}
.hero__cover{position:relative;max-width:72.5rem}
.hero__cover .h1{max-width:16ch}
.hero__stack{max-width:52rem}
.hero__wide{margin-top:clamp(2.5rem,6vw,4.5rem)}
.s-hero--minimal{padding-block:clamp(5rem,13vw,11rem)}
.s-hero--minimal .h1{font-size:clamp(2.8rem,8.5vw,6.4rem);max-width:15ch}
.style-tech .s-hero::before{content:"";position:absolute;inset:0;background-image:linear-gradient(var(--border) 1px,transparent 1px),linear-gradient(90deg,var(--border) 1px,transparent 1px);background-size:56px 56px;opacity:.35;-webkit-mask-image:radial-gradient(60% 60% at 50% 30%,#000,transparent);mask-image:radial-gradient(60% 60% at 50% 30%,#000,transparent);pointer-events:none}
.style-tech .s-hero--cover::before{display:none}
@media (max-width:56rem){.hero__split{grid-template-columns:1fr}.hero__visual .media{aspect-ratio:4/3}}
`,
  sample: (s) => ({
    eyebrow: s.line('eyebrow'),
    title: s.line('heroTitle'),
    text: s.line('heroText'),
    primary: s.cta,
    secondary: s.secondaryCta,
    points: s.list<string>('points', 3),
    image: s.img(`${s.business.name}`),
  }),
};

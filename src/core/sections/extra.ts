import { empty, html, safeUrl } from '../html';
import { formatDate, postSlugs, sortedPosts } from '../posts';
import { HEAD_FIELDS, head, list, reveal, str, type SectionDef } from './types';

export const blog: SectionDef = {
  type: 'blog',
  label: 'Blog posts',
  description: 'Shows your latest posts. Write them under Site, Blog posts.',
  category: 'content',
  icon: 'newspaper',
  fields: [
    ...HEAD_FIELDS,
    {
      key: 'count', label: 'How many posts to show', type: 'select',
      options: [{ value: '3', label: 'Latest 3' }, { value: '6', label: 'Latest 6' }, { value: 'all', label: 'All posts' }],
    },
  ],
  variants: [
    {
      id: 'grid',
      label: 'Cards',
      render: (p, ctx) => {
        const slugs = postSlugs(ctx.spec);
        const posts = sortedPosts(ctx.spec).slice(0, p.count === 'all' ? 300 : Number(p.count) || 3);
        return html`<div class="container">${head(ctx, p)}
${posts.length ? html`<ul class="grid cols-3">${posts.map(
          (post, i) => html`<li class="post-card ${reveal(i % 3)}"><a href="${ctx.href(`/blog/${slugs.get(post.id)}`)}">
${ctx.image(post.image, { ratio: '3x2', path: `posts.${i}.image`, fixed: true })}
${post.date ? html`<p class="post-card__date">${formatDate(post.date, ctx.spec.lang)}</p>` : empty}
<h3 class="h3">${post.title}</h3>${post.excerpt ? html`<p class="muted feat__text">${post.excerpt}</p>` : empty}
<span class="link-arrow post-card__more">Read more${ctx.icon('arrow-right')}</span></a></li>`,
        )}</ul>` : ctx.edit('x').value ? html`<p class="muted">Your posts will appear here. Add them in the editor under Site, then Blog posts.</p>` : empty}</div>`;
      },
    },
    {
      id: 'list',
      label: 'Simple list',
      render: (p, ctx) => {
        const slugs = postSlugs(ctx.spec);
        const posts = sortedPosts(ctx.spec).slice(0, p.count === 'all' ? 300 : Number(p.count) || 3);
        return html`<div class="container-narrow">${head(ctx, p)}
${posts.length ? html`<ul class="post-list">${posts.map(
          (post, i) => html`<li class="${reveal(Math.min(i, 3))}"><a href="${ctx.href(`/blog/${slugs.get(post.id)}`)}">
${post.date ? html`<p class="post-card__date">${formatDate(post.date, ctx.spec.lang)}</p>` : empty}
<h3 class="h3">${post.title}</h3>${post.excerpt ? html`<p class="muted feat__text">${post.excerpt}</p>` : empty}</a></li>`,
        )}</ul>` : ctx.edit('x').value ? html`<p class="muted">Your posts will appear here. Add them in the editor under Site, then Blog posts.</p>` : empty}</div>`;
      },
    },
  ],
  css: `
.feat__text{margin-top:.55rem}
.post-card a,.post-list a{display:block;color:inherit;text-decoration:none}
.post-card .media{margin-bottom:1.1rem}
.post-card .media img{transition:transform .5s cubic-bezier(.2,.7,.2,1)}
.post-card a:hover .media img{transform:scale(1.04)}
.post-card a:hover .h3,.post-list a:hover .h3{color:var(--link)}
.post-card__date{font-size:.85rem;color:var(--muted);margin-bottom:.4rem}
.post-card__more{margin-top:.9rem;color:var(--link)}
.post-list li{border-top:var(--border-w) solid var(--border)}
.post-list li:last-child{border-bottom:var(--border-w) solid var(--border)}
.post-list a{padding-block:1.6rem}
.post{padding-block:clamp(3rem,7vw,5.5rem)}
.post__back{display:inline-flex;align-items:center;gap:.4rem;font-weight:600;text-decoration:none;margin-bottom:2rem}
.post__back .icon{width:1em;height:1em}
.post__date{color:var(--muted);margin-bottom:.8rem}
.post__lead{margin-top:1.25rem}
.post__media{margin-block:2.5rem}
.post__body{font-size:1.125rem;line-height:1.8;margin-top:2.5rem}
.post__body > * + *{margin-top:1.3em}
.post__body h2{font-size:clamp(1.5rem,3vw,2rem);margin-top:2em}
.post__body h3{font-size:1.3rem;margin-top:1.8em}
.post__body ul{list-style:disc;padding-left:1.4em}
.post__body li + li{margin-top:.4em}
.post__body blockquote{border-left:3px solid var(--brand);padding-left:1.25rem;font-size:1.25rem;font-style:italic}
`,
  sample: (s) => ({ eyebrow: s.line('blogEyebrow'), title: s.line('blogTitle'), text: '', count: '3' }),
};

export const products: SectionDef = {
  type: 'products',
  label: 'Products',
  description: 'Things you sell, with prices and buy buttons that lead to your payment links.',
  category: 'offer',
  icon: 'shopping-bag',
  fields: [
    ...HEAD_FIELDS,
    {
      key: 'items', label: 'Products', type: 'list', itemLabel: 'Product', max: 24,
      fields: [
        { key: 'image', label: 'Picture', type: 'image' },
        { key: 'name', label: 'Name', type: 'text' },
        { key: 'price', label: 'Price', type: 'text' },
        { key: 'text', label: 'Description', type: 'textarea' },
        { key: 'badge', label: 'Badge (e.g. New, Sale)', type: 'text' },
        { key: 'buyUrl', label: 'Payment link (https://...) from Stripe, PayPal, etc.', type: 'text' },
        { key: 'buyLabel', label: 'Button text', type: 'text' },
      ],
    },
    { key: 'note', label: 'Small note below (shipping, returns)', type: 'text' },
  ],
  variants: ['grid', 'large'].map((id) => ({
    id,
    label: id === 'grid' ? 'Grid' : 'Large, two per row',
    render: (p: any, ctx) => html`<div class="container">${head(ctx, p)}
<ul class="grid ${id === 'grid' ? 'cols-3' : 'cols-2'}">${list(p.items).map((it, i) => {
      const url = safeUrl(str(it.buyUrl));
      const canBuy = /^https:/i.test(url);
      return html`<li class="prod ${reveal(i % 3)}"${ctx.item(`items.${i}`)}><div class="prod__media">${ctx.image(it.image, { ratio: id === 'grid' ? '1x1' : '4x3', path: `items.${i}.image` })}
${str(it.badge).trim() ? html`<span class="prod__badge"${ctx.edit(`items.${i}.badge`)}>${str(it.badge)}</span>` : empty}</div>
<div class="prod__row"><h3 class="h3"${ctx.edit(`items.${i}.name`)}>${str(it.name)}</h3><span class="prod__price"${ctx.edit(`items.${i}.price`)}>${str(it.price)}</span></div>
${str(it.text).trim() ? html`<p class="muted prod__text"${ctx.edit(`items.${i}.text`)}>${str(it.text)}</p>` : empty}
${canBuy ? html`<a class="btn btn-primary prod__buy" href="${url}" target="_blank" rel="noopener noreferrer">${str(it.buyLabel) || 'Buy now'}${ctx.icon('arrow-up-right')}</a>` : ctx.edit('x').value ? html`<p class="muted prod__hint">Add a payment link to show a buy button.</p>` : empty}</li>`;
    })}</ul>${str(p.note).trim() ? html`<p class="muted prod__note"${ctx.edit('note')}>${str(p.note)}</p>` : empty}</div>`,
  })),
  css: `
.prod{display:flex;flex-direction:column}
.prod__media{position:relative;margin-bottom:1.1rem}
.prod__media .media img{transition:transform .5s cubic-bezier(.2,.7,.2,1)}
.prod:hover .prod__media .media img{transform:scale(1.04)}
.prod__badge{position:absolute;top:.8rem;left:.8rem;background:var(--btn-bg);color:var(--btn-fg);font-size:.75rem;font-weight:700;letter-spacing:.05em;text-transform:uppercase;padding:.3rem .7rem;border-radius:999px}
.prod__row{display:flex;justify-content:space-between;align-items:baseline;gap:1rem}
.prod__price{font-weight:700;white-space:nowrap}
.prod__text{margin-top:.4rem;margin-bottom:1.1rem}
.prod__buy{margin-top:auto;align-self:flex-start}
.prod__hint{font-size:.9rem;margin-top:auto}
.prod__note{text-align:center;margin-top:2.5rem;font-size:.95rem}
`,
  sample: (s) => ({
    eyebrow: s.line('productsEyebrow'),
    title: s.line('productsTitle'),
    text: s.line('productsText'),
    items: s.list('products', 6).map((it: any) => ({ image: s.img(it.name), badge: '', buyUrl: '', buyLabel: 'Buy now', ...it })),
    note: s.line('productsNote'),
  }),
};

# Siteforge

Build a modern, secure website by answering a few questions. No AI, no account, no monthly fee.

Siteforge runs on your own computer. You describe your site, it builds one from a large library of hand-made sections and design rules, you change anything you like in a visual editor, and it puts the result online for free.

## Why it is different

- **No AI.** A rule engine and a built-in knowledge base do the work. It is free, instant, works offline, and the same answers always give the same site.
- **Secure by construction.** Sites are plain static files. All text is escaped, there are no inline scripts or styles, no third-party requests, and every site ships a strict Content-Security-Policy. A check-up runs before every publish and blocks anything unsafe.
- **Looks good by rule.** Colour schemes are generated from one colour and checked against WCAG contrast. Fonts, spacing and layout follow curated pairings and composition rules.
- **Yours.** Everything is saved in a folder on your computer. The output is ordinary HTML and CSS you can host anywhere.

## Quick start

You need [Node.js](https://nodejs.org) 20 or newer.

```bash
git clone https://github.com/realmisplaced/siteforge.git
cd siteforge
npm install
npm run build
npm start
```

Your browser opens with Siteforge. Click **Create my website** and follow the questions.

## How it works

1. **Interview.** One question per screen: what the site is for, its name, look, colour, contact details. You can type a free description such as *"dark modern site for my barber shop with prices and a gallery"*; Siteforge recognises the kind of site, the mood, colours and wanted sections from it.
2. **Build.** The brain picks pages, sections, layouts, a colour scheme and fonts that fit, and fills everything with sample text written for your kind of business.
3. **Edit.** Click any text or picture in the live preview to change it. Add, remove, reorder and restyle sections. Switch look, colours and fonts, or press **Shuffle** for a new design with the same content. Undo and redo work everywhere, and every change is saved automatically.
4. **Publish.** After the check-up, choose Cloudflare Pages, GitHub Pages, or a ZIP download.

## Blog, shop and contact form

- **Blog.** Write posts in the editor under **Site → Blog posts**. Each post gets its own page, the "Blog posts" section lists the latest ones, and an RSS feed is created once the site has an address. Posts use a tiny safe format: empty line between paragraphs, `##` for headings, `-` for lists, `>` for quotes.
- **Shop.** The "Products" section shows your products with prices. Paste a payment link from Stripe, PayPal or a similar service into a product and it gets a buy button. Payment happens on the payment service, so no card data ever touches your site.
- **Contact form.** By default the form opens the visitor's email app, which works on any host. On Cloudflare Pages you can switch to a form that sends messages from the website itself (Site → Contact form). That needs a free [Resend](https://resend.com) API key added to the Pages project as a secret named `RESEND_API_KEY`; the editor explains the steps.

## What it knows

- 42 kinds of site, among them restaurant, café, bakery, bar, barber, salon, tattoo studio, gym, yoga studio, medical practice, therapist, vet, law firm, accountant, architect, real estate, trades, garage, gardening, cleaning, consultant, school, hotel, travel, photographer, artist, musician, podcast, blog, portfolio, agency, software, shop, florist, event, wedding, nonprofit, church, sports club, gaming and creator, personal, and a general business type.
- 19 section types with 40 layouts: hero, benefits, about, services, steps, numbers, testimonials, logos, team, pricing, menu, products, gallery, blog, FAQ, call to action, contact, card grid, text.
- 8 looks (minimal, bold, elegant, playful, professional, dark tech, editorial, brutalist), 40 colour palettes, 14 font pairings.

### Teaching it more

The knowledge base is plain data, and adding to it is the best way to contribute. See [CONTRIBUTING.md](CONTRIBUTING.md).

- Site types: `src/core/brain/industries/`. Add an entry with keywords, recommended sections and sample text.
- Words it understands: `src/core/brain/lexicon.ts`.
- Sections: `src/core/sections/`. A section declares its editable fields, so the editor form is generated automatically.
- Palettes, looks and fonts: `src/core/themes/`.

## Security

Generated sites:

- Every value goes through an escaping template function (`src/core/html.ts`).
- Links may only use `https:`, `mailto:`, `tel:` or point inside the site.
- No inline scripts, inline styles, iframes or remote files. Fonts and icons are bundled.
- A `_headers` file sets Content-Security-Policy, HSTS, `nosniff`, frame blocking, a referrer policy and a permissions policy on Cloudflare Pages. A CSP `<meta>` tag covers hosts that ignore that file.
- Uploaded pictures are re-encoded to WebP, which removes location data and other hidden metadata.

The app itself:

- Listens only on `127.0.0.1`.
- Rejects requests with an unexpected `Host` or `Origin` header, and requires a random per-session token for its API.
- Cloudflare sign-in is handled by Cloudflare's own tool (Wrangler); Siteforge never sees your password. A GitHub token is used for one upload and never written to disk.

Found a problem? Please open an issue.

## Commands

| Command | What it does |
| --- | --- |
| `npm start` | Start the app (after `npm run build`) |
| `npm run dev` | Start the app from source |
| `npm run build` | Build the app into `dist/` |
| `npm test` | Unit tests: escaping, colour contrast, understanding, every site type |
| `npm run test:e2e` | Browser test of the whole flow (needs Microsoft Edge and a running app) |
| `node dist/cli.js build site.json out` | Build a saved site into a folder without the app |

Sites are saved in `~/siteforge-sites`. Set `SITEFORGE_HOME` to use another folder.

## Known limits

- It can only build what its library covers. Unusual requests fall back to the flexible card grid and text sections.
- The hosted contact form filters spam with a hidden field and input checks only; a captcha is not built in yet. It has been tested against simulated requests, not yet on a live Cloudflare project.
- The shop has no cart or stock keeping. Each product links to its own payment link.
- On GitHub Pages the security headers file is ignored by GitHub, so only the CSP `<meta>` tag applies, and the 404 page expects the site at the root of its address.
- Publishing to Cloudflare Pages and GitHub Pages has been written against their documented interfaces but needs more real-world testing.

## Roadmap

- Captcha option for the hosted contact form
- More site types, sections and layouts
- Members area with sign-in (Cloudflare only)
- Translations of the app and of generated sites

## Licence

MIT. Bundled fonts are under the SIL Open Font License; icons are from Lucide (ISC).

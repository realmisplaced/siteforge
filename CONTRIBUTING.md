# Contributing to Siteforge

Thank you for helping. The most valuable contributions are **knowledge**: new kinds of site, better sample text, more words the tool understands, new sections and palettes. None of that needs changes to the engine.

## Setup

```bash
npm install
npm run dev        # starts the app from source
npm test           # must pass before you open a pull request
npm run typecheck
```

After changing anything in `src/ui`, run `npm run build` so the app picks it up.

## Teach it a new kind of site

Add an entry to a file in `src/core/brain/industries/` (`more.ts` is a good place). Only a few fields are required:

```ts
{
  id: 'bikeshop',
  label: 'Bike shop',
  group: 'Shops',
  icon: 'bike',                       // any Lucide icon name
  keywords: ['bike shop', 'bicycle', 'cycling store'],
  styles: ['bold', 'minimal'],        // best fitting looks, best first
  palettes: ['orange', 'graphite'],   // palette ids from src/core/themes
  cta: { labels: ['Visit the shop'], href: '/#contact' },
  home: ['hero:split|cover', 'services:cards', 'products', 'faq', 'contact'],
}
```

- `home` lists the sections of the home page. `hero:split|cover` means "a hero section in the split or cover layout"; the seed picks one.
- `pages` (optional) lists extra pages for multi-page sites.
- `lines` and `lists` (optional) hold the sample text. Anything you leave out falls back to the general copy in `src/core/brain/generic.ts`. Use `{name}`, `{city}` and `{in_city}` as placeholders.
- A keyword should belong to one site type only. If you move one, remove it from the other type.

Then add a line to the detection cases in `tests/core.test.ts` (`['fix my bicycle', 'bikeshop']`) and run the tests. They build every site type in every layout and fail on broken links, unsafe markup or poor contrast.

## Teach it new words

`src/core/brain/lexicon.ts` maps words to looks, colours, light or dark mode, wanted sections and page layout.

## Add a section or a layout

Sections live in `src/core/sections/`. A section declares:

- `fields`: what can be edited. The editor form is generated from this.
- `variants`: one render function per layout.
- `css`: its styles, using the theme's CSS variables only (`--brand`, `--text`, `--border`, ...), so it works in every look and colour scheme.
- `sample`: its example content.

Register it in `src/core/sections/index.ts`.

Rules for render functions:

- Always use the `html` tagged template. It escapes every value. Never build markup with string concatenation.
- Links go through `ctx.href()` or `safeUrl()`.
- No inline styles, no inline scripts, no files from other websites.
- Mark editable text with `ctx.edit('path')` and list items with `ctx.item('path')`.

## Security

If you find a way to get unescaped content, a script or an outside request into a generated site, or a way around the local server's checks, please open an issue marked **security** (or report it privately through GitHub's "Report a vulnerability" button).

## Style

- TypeScript, no new dependencies without a good reason.
- Text shown to users is plain language: no jargon, say what happened and what to do next.

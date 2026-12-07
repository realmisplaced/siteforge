// End-to-end check: drives the real app in Edge. Usage: node scripts/e2e.mjs <base-url> <screenshot-dir>
import { chromium } from 'playwright-core';
const [base, shots] = process.argv.slice(2);
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.setDefaultTimeout(8000);
const errors = [];
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
page.on('pageerror', (e) => errors.push(String(e)));
const shot = (name) => page.screenshot({ path: `${shots}/${name}.png` });
const step = async (name, fn) => { try { await fn(); console.log('ok  ', name); } catch (e) { console.log('FAIL', name, '-', String(e).split('\n')[0]); await shot(`fail-${name.replace(/\W+/g, '-')}`); } };

await page.goto(`${base}/#/new`);
await step('interview: describe', async () => {
  await page.fill('textarea', 'A cosy cafe in Vienna, elegant, green, with a gallery');
  await page.waitForSelector('.understood');
  await shot('1-interview');
  await page.click('text=Continue');
});
await step('interview: kind preselected', async () => {
  await page.waitForSelector('.pick.on');
  const picked = await page.textContent('.pick.on strong');
  if (!/caf/i.test(picked)) throw new Error('picked ' + picked);
  await shot('2-kind');
  await page.click('text=Continue');
});
await step('interview: name', async () => { await page.fill('#iv-name', 'Kaffeehaus Lina'); await page.click('text=Continue'); });
await step('interview: style', async () => { await shot('3-style'); await page.click('text=Continue'); });
await step('interview: colour', async () => { await shot('4-colour'); await page.click('text=Continue'); });
await step('interview: contact', async () => { await page.fill('#iv-email', 'hallo@lina.example'); await page.fill('#iv-city', 'Vienna'); await page.click('text=Continue'); });
await step('interview: build', async () => { await page.click('text=Build my website'); await page.waitForSelector('.editor', { timeout: 15000 }); });

const frame = () => page.frameLocator('.frame iframe');
await step('editor: preview loads', async () => { await frame().locator('h1').waitFor({ timeout: 10000 }); await page.waitForTimeout(600); await shot('5-editor'); });
await step('editor: inline edit headline', async () => {
  const h1 = frame().locator('h1');
  await h1.click();
  await page.keyboard.press('Control+A');
  await page.keyboard.type('Coffee worth crossing town for');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(900);
  await page.waitForFunction(() => document.querySelector('.saved')?.textContent === 'All changes saved');
  const value = await page.inputValue('.side-body input.input >> nth=1').catch(() => '');
  await shot('6-inline-edit');
  const saved = await page.evaluate(async () => { const t = document.querySelector('meta[name=sf-token]').content; const id = location.hash.split('/').pop(); const s = await (await fetch('/api/sites/' + id, { headers: { 'X-SF-Token': t } })).json(); return s.pages[0].sections[0].props.title; });
  if (saved !== 'Coffee worth crossing town for') throw new Error('saved title: ' + saved + ' / panel: ' + value);
});
await step('editor: change variant from panel', async () => {
  const chips = page.locator('.side-body .chips .chip');
  await chips.nth((await chips.count()) - 1).click();
  await page.waitForFunction(() => document.querySelector('.saved')?.textContent === 'All changes saved');
  await page.waitForTimeout(700);
  await shot('7-variant');
});
await step('editor: back to list, reorder, add section', async () => {
  await page.click('text=All sections');
  const before = await page.locator('.sec-item .title').allTextContents();
  await page.locator('.sec-item').nth(2).hover();
  await page.locator('.sec-item').nth(2).locator('[aria-label="Move up"]').click();
  const after = await page.locator('.sec-item .title').allTextContents();
  if (before[2] !== after[1]) throw new Error('reorder failed');
  await page.click('text=Add a section');
  await page.click('.modal .pick:has-text("Pricing")');
  await page.waitForFunction(() => document.querySelector('.saved')?.textContent === 'All changes saved');
  await frame().locator('.s-pricing').waitFor({ timeout: 8000 });
});
await step('editor: undo', async () => {
  await page.click('[aria-label="Undo"]');
  await page.waitForFunction(() => document.querySelector('.saved')?.textContent === 'All changes saved');
  await page.waitForTimeout(500);
  if (await frame().locator('.s-pricing').count()) throw new Error('pricing still there');
});
await step('editor: design tab + shuffle', async () => {
  await page.click('[role=tab]:has-text("Design")');
  await page.click('.pick:has-text("Dark tech")');
  await page.waitForFunction(() => document.querySelector('.saved')?.textContent === 'All changes saved');
  await page.waitForTimeout(700);
  await shot('8-design-tech');
  await page.click('text=Shuffle');
  await page.click('.menu >> text=Everything');
  await page.waitForFunction(() => document.querySelector('.saved')?.textContent === 'All changes saved');
  await page.waitForTimeout(700);
  await shot('9-shuffled');
});
await step('editor: phone preview', async () => { await page.click('[aria-label="phone preview"]'); await page.waitForTimeout(600); await shot('10-phone'); await page.click('[aria-label="desktop preview"]'); });
await step('publish: check-up and zip', async () => {
  await page.click('.topbar >> text=Publish');
  await page.waitForSelector('.modal .issue');
  await shot('11-checkup');
  await page.click('.modal >> text=Continue');
  await shot('12-publish-choose');
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('.modal .pick:has-text("Download as ZIP")')]);
  const path = await download.path();
  const { statSync } = await import('node:fs');
  const size = statSync(path).size;
  if (size < 20000) throw new Error('zip too small: ' + size);
  console.log('     zip bytes:', size);
});
await step('home: lists the site', async () => {
  await page.keyboard.press('Escape');
  await page.click('[aria-label="Back to your sites"]');
  await page.waitForSelector('.site-card');
  await page.waitForTimeout(1200);
  await shot('13-home');
});
console.log(errors.length ? 'console errors:\n' + [...new Set(errors)].join('\n') : 'no console errors');
await browser.close();

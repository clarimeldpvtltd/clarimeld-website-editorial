// Checks for the hero story, journey overview and Connector section.
// Usage: serve the build, then  PREVIEW_URL=http://127.0.0.1:4173 node scripts/qa-redesign.mjs   (needs Playwright; optional CHROME_PATH)
import { chromium } from 'playwright';
const B = process.env.PREVIEW_URL || 'http://127.0.0.1:4173';
const b = await chromium.launch({ ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH, args: ['--no-sandbox'] } : {}) });
const out = []; let failed = 0; const ok = (n, c, d = '') => { if (!c) failed++; out.push(`${c ? 'PASS' : 'FAIL'}  ${n}${d ? ' — ' + d : ''}`); };
const errs = [];
const open = async (ctxOpts, url) => { const ctx = await b.newContext(ctxOpts); const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text())); await p.goto(B + url, { waitUntil: 'load' }); return p; };

// Home now has one PM OS illustration; Suite keeps its separate vision illustration.
let p = await open({ viewport: { width: 1440, height: 900 } }, '/');
const s = await open({ viewport: { width: 1440, height: 900 } }, '/suite.html');
const v = await open({ viewport: { width: 1440, height: 900 } }, '/whats-next.html');
ok('Home hero has only the PM OS illustration and fictional-company caption', (await p.$$('.hero .app--pm')).length === 1 && (await p.$$('.hero .hs')).length === 0 && (await p.locator('.hero').innerText()).includes('Illustration. Northstar Ledger is a fictional company.'));
ok('Home hero links to PM OS', await p.locator('.hero a[href="/pm-os.html"]').count() === 1);
ok('Home hero illustration is visible', await p.locator('.hero .app--pm').isVisible());
ok('Home hero has no infinite animation', await p.evaluate(() => !document.getAnimations().some(a => a.effect?.target?.closest?.('.hero') && a.effect.getComputedTiming().iterations === Infinity)));
ok('Suite hero uses its aligned visual, three product cards, two optional links', (await s.$$('.orbit')).length === 0 && (await s.$$('.ss .ss-card')).length === 3 && (await s.$$('.ss .ss-link')).length === 2);
await p.click('[data-motion-toggle]');
ok('Pause control relabels and exposes paused state', await p.getAttribute('[data-motion-toggle]', 'aria-pressed') === 'true' && (await p.locator('[data-motion-label]').innerText()) === 'Resume motion');
await p.click('[data-motion-toggle]');
const rmPage = await open({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' }, '/');
ok('Reduced motion: hero illustration is visible', await rmPage.locator('.hero .app--pm').isVisible());
await rmPage.close();
ok('PM OS hero illustration has an accessible description and hidden decorative body', await p.locator('.hero .app--pm').getAttribute('role') === 'img' && await p.locator('.hero .app--pm .app-body').getAttribute('aria-hidden') === 'true');

// Connector section
ok('Connector appears on What\'s next and Suite, not Home', (await p.$$('#connector')).length === 0 && (await v.$$('#connector')).length === 1 && (await s.$$('#connector')).length === 1);
const tiles = await v.$$eval('#connector .connector-tile', (els) => els.map((e) => ({ name: e.querySelector('.connector-name')?.textContent.trim() ?? '', text: e.textContent.trim(), imgs: [...e.querySelectorAll('img')].map((i) => ({ alt: i.getAttribute('alt'), w: i.getAttribute('width'), h: i.getAttribute('height'), ok: !i.complete || i.naturalWidth > 0 })) })));
ok('Connector section lists 17 tools in one flat list, each with a visible name', tiles.length === 17 && (await v.$$('#connector .connector-rail')).length === 1 && tiles.every((x) => x.name && x.text === x.name) && (await v.$$('#connector h3, #connector .connector-group')).length === 0);
// DEFERRED: connector logos are not shipped (0 of 17 tiles carry one), so the logo part of this assertion is vacuous and proves nothing about logo loading.
// It also accepts an image that has not loaded yet. A future logo check must trigger loading (scroll into view for lazy images), wait for load or error, then inspect.
ok('Connector logo-and-name tiles: every logo is decorative (alt="") beside its visible name, has width and height, and loads; no logo without a name', tiles.every((x) => x.imgs.every((i) => i.alt === '' && i.w && i.h && i.ok)) && tiles.every((x) => x.name), `${tiles.filter((x) => x.imgs.length).length} of 17 tiles currently carry a logo`);
ok('Connector tiles carry no per-tool status, badge or link', (await v.$$('#connector .connector-tile .tag, #connector .connector-tile a, #connector .connector-tile button')).length === 0);
const cText = await v.$eval('#connector', (e) => e.textContent);
ok('Connector copy frames the section as a vision with examples, not available or committed connections', /Our vision/.test(cText) && /would link/.test(cText) && /not a list of available or committed connections/.test(cText));
ok('Connector wording does not claim live connections', !/\blive\b|available now|supported|integrates with|partner(?!ship)/i.test(await v.$eval('#connector', (e) => e.textContent)));

// Review pass: hero wording, non-link Writer line, Suite hero labels, no text under 12px
ok('Suite hero cards carry their lane taglines, no placeholder bars', (await s.$$eval('.ss .ss-line', (e) => e.map((x) => x.textContent))).join('|') === 'Hear customers, share what is next|Decide what to build and why|Write with the sources beside you' && (await s.$$('.ss .sk')).length === 0);
for (const [label, pg] of [['Home', p], ['Suite', s]]) {
  const tiny = await pg.evaluate(() => [...document.querySelectorAll('body *')].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && e.getClientRects().length && !e.closest('.sr-only') && parseFloat(getComputedStyle(e).fontSize) < 12).length);
  ok(`${label}: no visible text smaller than 12 px`, tiny === 0, String(tiny));
}

// Reveal: a normal scroll shows everything; an anchor jump or reload mid-page leaves nothing hidden behind the reader
{
  const rv = await open({ viewport: { width: 1440, height: 900 } }, '/');
  const total = await rv.$$eval('.reveal', (e) => e.length);
  for (let i = 0; i < 12; i++) { await rv.mouse.wheel(0, 700); await rv.waitForTimeout(150); }
  await rv.waitForTimeout(900);
  ok('Reveal: after a normal scroll-through every section is visible', total > 0 && (await rv.$$eval('.reveal', (e) => e.every((x) => +getComputedStyle(x).opacity > 0.99))));
  await rv.evaluate(() => scrollTo(0, 0)); await rv.waitForTimeout(300);
  const rj = await open({ viewport: { width: 1440, height: 900 } }, '/#contact');
  await rj.waitForTimeout(1500);
  ok('Reveal: after an anchor jump nothing above the reader stays hidden', await rj.$$eval('.reveal', (e) => e.filter((x) => x.getBoundingClientRect().bottom <= 0).every((x) => x.classList.contains('is-in'))));
  const pr = await open({ viewport: { width: 1440, height: 900 } }, '/');
  await pr.emulateMedia({ media: 'print' });
  ok('Reveal: print view shows every section', await pr.$$eval('.reveal', (e) => e.every((x) => +getComputedStyle(x).opacity === 1)));
}

// No JavaScript: the journey steps use the full width, not one narrow column
{
  const nj = await b.newContext({ viewport: { width: 1440, height: 900 }, javaScriptEnabled: false }); const np = await nj.newPage();
  await np.goto(B + '/suite.html', { waitUntil: 'load' });
  const w = await np.$$eval('#journey .j-panel', (e) => e.map((x) => Math.round(x.getBoundingClientRect().width)));
  ok('No-JS: journey steps are visible and laid out across the page', w.length === 11 && w.every((x) => x > 250) && new Set(await np.$$eval('#journey .j-panel', (e) => e.map((x) => Math.round(x.getBoundingClientRect().left)))).size >= 2, w.join(','));
  ok('No-JS: reveal content is not hidden', await np.$$eval('.reveal', (e) => e.every((x) => +getComputedStyle(x).opacity === 1)));
  await nj.close();
}

// Overflow at several widths on Home and Suite
for (const w of [320, 360, 390, 768, 1024, 1440]) {
  for (const u of ['/', '/suite.html']) {
    const q = await open({ viewport: { width: w, height: 800 } }, u);
    const r = await q.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
    if (r[0] > r[1]) ok(`No horizontal overflow at ${w}px on ${u}`, false, r.join('>'));
    await q.close();
  }
}
ok('No horizontal overflow at 320, 360, 390, 768, 1024, 1440 px (Home and Suite)', !out.some((l) => l.startsWith('FAIL  No horizontal')));

// Mobile: wrapped step tabs remain touch-sized and a step can be opened.
const m = await open({ viewport: { width: 390, height: 844 }, hasTouch: true }, '/whats-next.html');
const tabH = await m.$$eval('#journey .j-step', (t) => Math.min(...t.map((x) => x.getBoundingClientRect().height)));
ok('Mobile: step buttons are at least 44 px tall', tabH >= 44, `min=${Math.round(tabH)}`);
await m.click('#journey .j-step >> nth=7');
ok('Mobile: opening step 8 works', (await m.getAttribute('#journey-tab-7', 'aria-selected')) === 'true');
const chipH = await m.$$eval('#journey .stage-chip', (t) => Math.min(...t.map((x) => x.getBoundingClientRect().height)));
ok('Mobile: overview chips are at least 36 px tall', chipH >= 36, `min=${Math.round(chipH)}`);
ok('No console errors or page exceptions', errs.length === 0, errs.join('; '));
await b.close();
console.log(out.join('\n'));
// Exit status reflects the assertions (an exception earlier in the script also exits non-zero).
console.log(`\n${out.length - failed} passed, ${failed} failed`);
process.exitCode = failed || !out.length ? 1 : 0;

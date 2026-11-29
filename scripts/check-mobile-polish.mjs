// Capture the requested 390px mobile evidence using installed Chrome and CDP.
import { spawn } from 'node:child_process';
import { existsSync, lstatSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import assert from 'node:assert/strict';

const chrome = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const profile = resolve('.tmp-polish-v3-chrome');
const shots = resolve('docs/screenshots/polish-v3');
assert.ok(existsSync(chrome), 'Chrome executable unavailable');
assert.equal(dirname(profile), resolve('.'), 'Chrome profile must be directly inside the workspace');
assert.ok(!existsSync(profile), 'temporary Chrome profile already exists');
mkdirSync(profile); mkdirSync(shots, { recursive: true });
const proc = spawn(chrome, ['--headless=new', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { windowsHide: true, stdio: 'ignore' });
let ws;
try {
  for (let i = 0; i < 100 && !existsSync(resolve(profile, 'DevToolsActivePort')); i++) await new Promise(r => setTimeout(r, 100));
  const [port] = readFileSync(resolve(profile, 'DevToolsActivePort'), 'utf8').split('\n');
  const version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
  ws = new WebSocket(version.webSocketDebuggerUrl);
  await new Promise((ok, fail) => { ws.onopen = ok; ws.onerror = fail; });
  let next = 0; const pending = new Map();
  ws.onmessage = event => { const msg = JSON.parse(event.data); if (!msg.id) return; const p = pending.get(msg.id); if (!p) return; pending.delete(msg.id); msg.error ? p.reject(new Error(JSON.stringify(msg.error))) : p.resolve(msg.result); };
  const call = (method, params = {}, sessionId) => new Promise((resolveCall, reject) => { const id = ++next; pending.set(id, { resolve: resolveCall, reject }); ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) })); });
  const target = await call('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await call('Target.attachToTarget', { targetId: target.targetId, flatten: true });
  const page = (method, params) => call(method, params, sessionId);
  await page('Page.enable'); await page('Runtime.enable'); await page('Accessibility.enable');
  await page('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await page('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
  await page('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  const evaluate = async expression => { const r = await page('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails)); return r.result.value; };
  const navigate = async path => {
    await page('Page.navigate', { url: `http://127.0.0.1:5173${path}` });
    let ready = false;
    for (let i = 0; i < 100; i++) {
      ready = await evaluate(`document.readyState === 'complete' && location.pathname === ${JSON.stringify(path)}`);
      if (ready) break;
      await new Promise(r => setTimeout(r, 50));
    }
    assert.ok(ready, `page failed to load: ${path}`);
    await evaluate('document.fonts.ready.then(() => { window.scrollTo(0, 0); return true; })');
  };
  const capture = async name => { const r = await page('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false }); writeFileSync(resolve(shots, name), Buffer.from(r.data, 'base64')); };
  const result = {};
  await navigate('/');
  result.emulation = await evaluate(`({width: innerWidth, height: innerHeight, dpr: devicePixelRatio, touch: navigator.maxTouchPoints, reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches, scrollWidth: document.documentElement.scrollWidth})`);
  assert.deepEqual(result.emulation, { width: 390, height: 844, dpr: 2, touch: 1, reducedMotion: true, scrollWidth: 390 });
  await capture('home-390.png');
  await evaluate("document.querySelector('#menu-btn').click()");
  await capture('home-menu-390.png');
  result.nav = await evaluate(`Array.from(document.querySelectorAll('.header-actions a, #menu-btn, #mobile-drawer a')).map(e => ({label: e.textContent.trim() || e.getAttribute('aria-label'), width: e.getBoundingClientRect().width, height: e.getBoundingClientRect().height}))`);
  assert.ok(result.nav.every(x => x.width >= 44 && x.height >= 44), JSON.stringify(result.nav));
  await evaluate("document.querySelector('#menu-btn').click(); document.querySelector('#home-flow-heading').scrollIntoView()");
  await capture('home-steps-390.png');
  await evaluate("document.querySelector('#contact').scrollIntoView()");
  await capture('contact-390.png');
  result.form = await evaluate(`Array.from(document.querySelectorAll('.contact-form input:not([name=website]), .contact-form select, .contact-form textarea, .contact-form button[type=submit]')).map(e => ({name: e.name || e.textContent.trim(), width: e.getBoundingClientRect().width, height: e.getBoundingClientRect().height}))`);
  assert.ok(result.form.every(x => x.width >= 44 && x.height >= 44), JSON.stringify(result.form));
  result.error = await evaluate(`(() => {const f = document.querySelector('.contact-form'); f.elements.name.value='Example'; f.elements.email.value='person@example.com'; f.elements.message.value='Hello'; f.elements.consent.reportValidity(); f.querySelector('.contact-status').scrollIntoView({block:'end'}); return f.querySelector('.contact-status').textContent;})()`);
  assert.equal(result.error, 'Please tick the box so we can reply to you.');
  await capture('consent-error-390.png');
  result.pageWidths = {};
  result.footers = {};
  result.journey = {};
  result.privacyTables = [];
  for (const [url, name] of [['/','home-390.png'], ['/pm-os.html','pm-os-390.png'], ['/writer-os.html','writer-os-390.png'], ['/public-os.html','public-os-390.png'], ['/whats-next.html','whats-next-390.png'], ['/suite.html','suite-390.png'], ['/404.html','404-390.png'], ['/privacy.html','privacy-390.png'], ['/terms.html','terms-390.png']]) {
    await navigate(url);
    result.pageWidths[url] = await evaluate('document.documentElement.scrollWidth');
    assert.equal(result.pageWidths[url], 390, `${url} overflows horizontally`);
    await capture(name);
    if (url === '/privacy.html') {
      result.privacyTables = await evaluate(`Array.from(document.querySelectorAll('.privacy-table-wrap')).map(w => ({scrollLeft: w.scrollLeft, cells: Array.from(w.querySelectorAll('tbody tr td:nth-child(2)')).map(e => { const r = e.getBoundingClientRect(); return {left:r.left,right:r.right,width:r.width,height:r.height,display:getComputedStyle(e).display}; })}))`);
      assert.deepEqual(result.privacyTables.map(t => t.cells.length), [5, 2], 'privacy second-column cells missing');
      assert.ok(result.privacyTables.every(t => t.scrollLeft === 0 && t.cells.every(c => c.left >= 0 && c.right <= 390 && c.width > 0 && c.height > 0 && c.display !== 'none')), JSON.stringify(result.privacyTables));
      const ax = await page('Accessibility.getFullAXTree');
      const count = role => ax.nodes.filter(n => !n.ignored && n.role?.value === role).length;
      assert.ok(count('table') >= 2 && count('row') >= 9 && count('columnheader') >= 6 && count('cell') >= 21, 'privacy table accessibility roles missing');
      for (const [selector, shot] of [['#privacy-collection','privacy-collection-390.png'], ['#privacy-processors','privacy-processors-390.png']]) {
        await evaluate(`document.querySelector(${JSON.stringify(selector)}).scrollIntoView({block:'start'})`);
        await capture(shot);
      }
    }
    result.footers[url] = await evaluate(`Array.from(document.querySelectorAll('footer a, footer button')).map(e => ({label: e.textContent.trim(), width: e.getBoundingClientRect().width, height: e.getBoundingClientRect().height}))`);
    assert.ok(result.footers[url].length >= (url === '/404.html' ? 3 : 9), `${url}: footer controls missing`);
    assert.ok(result.footers[url].every(x => x.width >= 44 && x.height >= 44), `${url}: ${JSON.stringify(result.footers[url])}`);
    if (url === '/whats-next.html' || url === '/suite.html') {
      result.journey[url] = await evaluate(`(() => { const s = document.querySelector('.j-steps'); const tabs = [...s.querySelectorAll('.j-step')]; return {count: tabs.length, width: s.clientWidth, scrollWidth: s.scrollWidth, allFit: tabs.every(t => t.scrollWidth <= t.clientWidth + 1 && t.querySelector('.j-label').scrollWidth <= t.querySelector('.j-label').clientWidth + 1)}; })()`);
      assert.ok(result.journey[url].count === 11 && result.journey[url].scrollWidth <= result.journey[url].width + 1 && result.journey[url].allFit, `${url}: ${JSON.stringify(result.journey[url])}`);
      await evaluate("document.querySelector('.j-steps').scrollIntoView({block:'start'})");
      await capture(url === '/suite.html' ? 'suite-steps-390.png' : 'whats-next-steps-390.png');
    }
    if (url === '/' || url === '/404.html') { await evaluate("document.querySelector('footer').scrollIntoView({block:'end'})"); await capture(url === '/' ? 'footer-390.png' : '404-footer-390.png'); }
  }
  await page('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await page('Emulation.setTouchEmulationEnabled', { enabled: false });
  await navigate('/privacy.html');
  result.privacyDesktop = await evaluate(`Array.from(document.querySelectorAll('.privacy-table-wrap table')).map(t => ({table:getComputedStyle(t).display,row:getComputedStyle(t.querySelector('tbody tr')).display,cell:getComputedStyle(t.querySelector('tbody td')).display,header:getComputedStyle(t.querySelector('thead')).position}))`);
  assert.equal(result.privacyDesktop.length, 2);
  assert.ok(result.privacyDesktop.every(t => t.table === 'table' && t.row === 'table-row' && t.cell === 'table-cell' && t.header !== 'absolute'), 'desktop privacy tables are not in table layout');
  writeFileSync(resolve(shots, 'mobile-metrics.json'), JSON.stringify({ browser: version.Browser, ...result }, null, 2) + '\n');
  console.log(JSON.stringify({ browser: version.Browser, ...result }, null, 2));
  await call('Browser.close');
} finally {
  if (ws) ws.close();
  if (proc.exitCode === null) proc.kill();
  await new Promise(r => setTimeout(r, 300));
  if (existsSync(profile)) {
    assert.ok(!lstatSync(profile).isSymbolicLink(), 'refusing to remove a linked profile');
    rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  }
}

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { chromium } from 'playwright';

const base = process.argv[2];
assert.ok(base, 'Usage: node scripts/check-webmcp-http.mjs http://127.0.0.1:PORT');
const html = execFileSync('curl', ['-fsS', base], { encoding: 'utf8' });
const form = html.match(/<form\b[^>]*class="contact-form"[^>]*>/)?.[0];
assert.ok(form, 'No contact form');
assert.match(form, /toolname="prepare_contact_message"/);
assert.match(form, /tooldescription="[^"]+"/);
assert.doesNotMatch(form, /\btoolautosubmit\b/);

const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
try {
  for (const mode of ['none', 'document', 'navigator', 'both', 'document rejects']) {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(mode => {
      window.tools = [];
      window.registrationCalls = [];
      const register = (surface, tool) => {
        window.registrationCalls.push([surface, tool.name]);
        if (mode === 'document rejects' && tool.name === 'get_products') return Promise.reject(new Error('registration failed'));
        window.tools.push(tool);
        return surface === 'document' ? Promise.resolve() : undefined;
      };
      Object.defineProperty(document, 'modelContext', {
        value: !['none', 'navigator'].includes(mode)
          ? Object.assign(new EventTarget(), { ontoolactivated: null, registerTool: tool => register('document', tool) })
          : undefined,
      });
      Object.defineProperty(navigator, 'modelContext', {
        value: ['navigator', 'both'].includes(mode) ? { registerTool: tool => register('navigator', tool) } : undefined,
      });
    }, mode);
    const posts = [];
    await page.route('**/api/contact.php', async route => {
      posts.push(route.request().postData());
      await route.fulfill({ json: { message: 'Received' } });
    });
    await page.goto(base);
    const registered = await page.evaluate(async () => ({
      calls: window.registrationCalls,
      results: await Promise.all(window.tools.map(async tool => [tool.name, tool.annotations, await tool.execute({})])),
    }));
    if (mode === 'none') {
      assert.deepEqual(registered.calls, []);
    } else {
      const surface = mode === 'navigator' ? 'navigator' : 'document';
      assert.deepEqual(registered.calls, [[surface, 'get_products'], [surface, 'get_contact_info']]);
      const contact = registered.results.find(([name]) => name === 'get_contact_info');
      assert.deepEqual(contact[1], { readOnlyHint: true });
      assert.equal(contact[2].email, 'info@clarimeld.com');
      if (mode !== 'document rejects') {
        const products = registered.results.find(([name]) => name === 'get_products')[2].products;
        assert.deepEqual(products.map(product => product.status), ['Available now', 'Coming soon', 'Coming soon', 'Coming soon']);
      }
    }
    assert.deepEqual(posts, []);
    const contactForm = page.locator('.contact-form');
    await contactForm.locator('[name=name]').fill('Example Reader');
    await contactForm.locator('[name=email]').fill('reader@example.com');
    await contactForm.locator('[name=message]').fill('A local form draft.');
    const consent = contactForm.locator('[name=consent]');
    if (mode !== 'none') {
      await consent.check();
      await page.evaluate(mode => {
        const event = new Event('toolactivated');
        Object.defineProperty(event, 'toolName', { value: 'prepare_contact_message' });
        (mode === 'navigator' ? window : document.modelContext).dispatchEvent(event);
      }, mode);
      assert.equal(await consent.isChecked(), false);
      assert.deepEqual(posts, []);
    }
    await consent.check();
    await contactForm.locator('[type=submit]').click();
    await contactForm.locator('.contact-status').filter({ hasText: "We've got your message" }).waitFor();
    assert.equal(posts.length, 1);
    assert.match(posts[0], /name="consent"\r\n\r\nyes/);
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser.close();
}
console.log('Read-only registration, API compatibility, absent API, and manual contact submission pass');

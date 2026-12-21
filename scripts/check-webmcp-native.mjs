import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const base = process.argv[2];
assert.ok(base, 'Usage: node scripts/check-webmcp-native.mjs http://127.0.0.1:PORT');
const decode = value => typeof value === 'string' ? JSON.parse(value) : value;
const browser = await chromium.launch({
  ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}),
  args: ['--enable-blink-features=WebMCP,DeclarativeWebMCP,WebMCPTesting'],
});
try {
  const page = await browser.newPage();
  const posts = [];
  await page.route('**/api/contact.php', async route => {
    posts.push(route.request().postData());
    await route.fulfill({ json: { message: 'Received' } });
  });
  await page.goto(base);
  const names = await page.evaluate(async () => (await document.modelContext.getTools()).map(tool => tool.name).sort());
  assert.deepEqual(names, ['get_contact_info', 'get_products', 'prepare_contact_message']);

  const read = async name => decode(await page.evaluate(async name => {
    const tool = (await document.modelContext.getTools()).find(tool => tool.name === name);
    return document.modelContext.executeTool(tool, {});
  }, name));
  assert.equal((await read('get_contact_info')).email, 'info@clarimeld.com');
  assert.deepEqual((await read('get_products')).products.map(product => product.status), [
    'Available now', 'Coming soon', 'Coming soon', 'Coming soon',
  ]);

  for (const shouldSend of [false, true]) {
    const invocation = await page.evaluateHandle(async () => {
      const tool = (await document.modelContext.getTools()).find(tool => tool.name === 'prepare_contact_message');
      const data = { name: 'Example Reader', email: 'reader@example.com', message: 'Local WebMCP draft', consent: true };
      const result = document.modelContext.executeTool(tool, data).then(
        value => ({ value }),
        error => ({ error: String(error) }),
      );
      return { result };
    });
    const form = page.locator('.contact-form');
    await page.waitForFunction(() => document.querySelector('input[name=name]').value === 'Example Reader');
    assert.equal(await form.locator('[name=consent]').isChecked(), false);
    assert.deepEqual(posts, []);

    if (!shouldSend) {
      await form.evaluate(element => element.reset());
      assert.match((await invocation.evaluate(({ result }) => result)).error, /AbortError/);
      continue;
    }

    const send = form.locator('[type=submit]');
    await send.click();
    assert.deepEqual(posts, []);
    await form.locator('[name=consent]').check();
    await send.click();
    const response = await invocation.evaluate(({ result }) => result);
    assert.equal(response.error, undefined, 'The browser aborted the successful contact response');
    assert.equal(decode(response.value).sent, true);
    assert.equal(posts.length, 1);
    await form.locator('.contact-status').filter({ hasText: "We've got your message" }).waitFor();
    await page.waitForFunction(() => document.querySelector('input[name=name]').value === '');
  }
  console.log('Native WebMCP discovery, read-only calls, draft cancellation, consent, and successful tool response pass');
} finally {
  await browser.close();
}

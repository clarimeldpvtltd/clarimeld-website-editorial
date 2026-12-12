import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

const base = process.argv[2];
assert.ok(base, 'Usage: node scripts/check-public-contact.mjs http://127.0.0.1:PORT');

function fetch(path) {
  const result = execFileSync('curl', ['-sS', '--max-time', '10', '--write-out', '\n%{http_code}',
    new URL(path, base).href], { encoding: 'utf8' });
  return { status: Number(result.slice(-3)), body: result.slice(0, -4) };
}

function check(path, html) {
  assert.ok(!/\btel\s*:|"(?:streetAddress|postalCode|telephone)"\s*:/i.test(html),
    path + ' includes a phone link or a disallowed structured contact field');
  const visible = html.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, '').replace(/<[^>]+>/g, ' ');
  assert.ok(!/\b\d{6}\b|\b\d+(?:st|nd|rd|th)\s+floor\b/i.test(visible),
    path + ' includes a postal code or street address');
  assert.ok(!/(?:\+91[\s-]*|\b0)(?:\d[\s-]*){10}\b|\b\d{3}[- ]\d{3}[- ]\d{4}\b/.test(visible),
    path + ' includes a phone number');
}

const pages = ['/', '/about.html', '/pm-os.html', '/writer-os.html', '/public-os.html',
  '/suite.html', '/whats-next', '/privacy', '/terms'];
for (const path of [...pages, '/missing-site-page-contact-check']) {
  const page = fetch(path);
  assert.equal(page.status, pages.includes(path) ? 200 : 404);
  check(path, page.body);
  assert.ok(page.body.includes('Bengaluru, Karnataka, IN'), path + ' is missing the approved location');
  assert.match(page.body, /href="mailto:info@clarimeld\.com"/i);
}

const index = fetch('/llms.txt');
if (index.status !== 404) {
  assert.equal(index.status, 200);
  check('/llms.txt', index.body);
  for (const path of pages.map(path => path === '/' ? '/index.md' : path.replace(/\.html$/, '') + '.md')) {
    const markdown = fetch(path);
    assert.equal(markdown.status, 200);
    check(path, markdown.body);
  }
}

console.log('Approved public contact details verified across the preview pages and any Markdown outputs');

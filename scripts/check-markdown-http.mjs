import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

const base = process.argv[2];
assert.ok(base, 'Usage: node scripts/check-markdown-http.mjs http://127.0.0.1:PORT');
function fetch(path, { accept, method, headers = [] } = {}) {
  const options = ['-sS', '--include', '--max-time', '10'];
  if (accept) options.push('-H', 'Accept: ' + accept);
  if (method === 'HEAD') options.push('--head');
  for (const header of headers) options.push('-H', header);
  const raw = execFileSync('curl', [...options, new URL(path, base).href], { encoding: 'utf8' });
  const split = raw.indexOf('\r\n\r\n');
  const [status, ...lines] = raw.slice(0, split).split('\r\n');
  const replyHeaders = new Headers();
  for (const line of lines) {
    const colon = line.indexOf(':');
    replyHeaders.append(line.slice(0, colon), line.slice(colon + 1).trim());
  }
  return { status: Number(status.split(' ')[1]), headers: replyHeaders, body: raw.slice(split + 4) };
}

const index = fetch('/llms.txt');
assert.equal(index.status, 200, 'Missing llms.txt');
assert.match(index.headers.get('content-type'), /^text\/plain\b/);
assert.match(index.body, /^# Clarimeld\n\n> /);
const routes = [...index.body.matchAll(/^\s*- \[[^\]]+\]\(https:\/\/clarimeld\.com(\/[^)]+\.md)\): \[HTML page\]\(https:\/\/clarimeld\.com(\/[^)]*)\)/gm)];
assert.ok(routes.length >= 8, 'llms.txt is missing site routes');
for (const [, direct, route] of routes) {
  const html = fetch(route, { accept: 'text/html' });
  const alternate = fetch(route, { accept: 'text/markdown' });
  const twin = fetch(direct);
  assert.equal(html.status, 200);
  assert.match(html.headers.get('content-type'), /^text\/html\b/);
  assert.equal(alternate.status, 200);
  assert.equal(twin.status, 200);
  assert.match(alternate.headers.get('content-type'), /^text\/markdown;\s*charset=utf-8$/i);
  assert.equal(alternate.body, twin.body);
  assert.match(alternate.body, /^# /m);
  assert.doesNotMatch(alternate.body, /<script|<form/i);
  for (const response of [html, alternate]) {
    assert.match(response.headers.get('vary'), /\bAccept\b/i);
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(response.headers.get('x-frame-options'), 'DENY');
    assert.match(response.headers.get('strict-transport-security'), /^max-age=31536000$/);
  }
}
const homeVariants = [fetch('/'), fetch('/', { accept: 'text/markdown' })];
for (const home of homeVariants) {
  assert.match(home.headers.get('link'), /<\/llms\.txt>;\s*rel="describedby";\s*type="text\/plain"/);
  assert.match(home.headers.get('link'), /<\/index\.md>;\s*rel="alternate";\s*type="text\/markdown"/);
}
const specific = fetch('/', { accept: 'text/markdown; charset=utf-8;q=0.5, text/markdown;q=0' });
assert.match(specific.headers.get('content-type'), /^text\/markdown\b/i);
const excluded = fetch('/', { accept: 'text/markdown;q=0.5, text/markdown; charset=utf-8;q=0' });
assert.match(excluded.headers.get('content-type'), /^text\/html\b/i);
for (const accept of ['text/markdown;q=0', '*/*', 'text/html;note="x, text/markdown"']) {
  assert.match(fetch('/', { accept }).headers.get('content-type'), /^text\/html\b/);
}
const head = fetch('/privacy', { accept: 'TEXT/MARKDOWN; q=0.001', method: 'HEAD' });
assert.equal(head.status, 200);
assert.match(head.headers.get('content-type'), /^text\/markdown;\s*charset=utf-8$/i);
assert.equal(head.body, '');
const cached = fetch('/privacy', { accept: 'text/markdown', headers: ['If-None-Match: ' + head.headers.get('etag')] });
assert.equal(cached.status, 304);
assert.match(cached.headers.get('vary'), /\bAccept\b/i);
assert.equal(fetch('/privacy.html?via=agent', { accept: 'text/markdown' }).status, 301);
const miss = fetch('/no-such-markdown-page', { accept: 'text/markdown' });
assert.equal(miss.status, 404);
assert.match(miss.body, /We couldn't find that page/);
assert.equal(miss.headers.get('x-content-type-options'), 'nosniff');
assert.equal(fetch('/api/contact-lib.php', { accept: 'text/markdown' }).status, 403);
assert.match(fetch('/site.webmanifest').headers.get('content-type'), /^application\/manifest\+json\b/);
console.log('LLM index, Markdown variants, Link and Vary, redirects, 404, security headers, manifest, and API lockdown pass');

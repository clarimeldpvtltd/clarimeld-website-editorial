import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

function check(html) {
  assert.match(html, /<a\b[^>]*\bhref\s*=\s*["']\/["']/i, 'missing home link');
  assert.doesNotMatch(html, /<script\b/i, 'script is forbidden');
  assert.doesNotMatch(html, /@import\b/i, 'imports are forbidden');
  assert.doesNotMatch(html, /url\s*\(/i, 'CSS URLs are forbidden');
  assert.doesNotMatch(html, /<(?:img|iframe|link)\b/i, 'external resource elements are forbidden');
  for (const match of html.matchAll(/(?:https?:)?\/\/[^\s"'<> )]+/gi)) {
    assert.equal(new URL(match[0].startsWith('//') ? `https:${match[0]}` : match[0]).hostname, 'clarimeld.com', 'external URL');
  }
}
const valid = '<a href="/">Home</a>';
check(valid);
assert.throws(() => check(valid + '<style>@font-face{src:url(https://fonts.example/a)}</style>'));
assert.throws(() => check(valid + '<script>alert(1)</script>'));
const page = readFileSync('dist/404.html', 'utf8');
check(page);
assert.match(page, /<header>\s*<svg\b[^>]*\bviewBox="66\.89 66\.93 1186\.52 1186\.52"/, 'missing inline Clarimeld logo');
assert.match(page, /<path\b[^>]*\bd="M706\.75,924\.95c/, 'missing Clarimeld mark geometry');
const directives = readFileSync('deploy/root.htaccess.proposed', 'utf8').split(/\r?\n/).filter(line => /^\s*ErrorDocument\s+404\b/i.test(line));
assert.deepEqual(directives, ['ErrorDocument 404 /404.html']);
if (process.argv[2]) {
  const missing = new URL('/missing-clarimeld-page', process.argv[2]);
  const reply = execFileSync('curl', ['-sS', '--include', missing.href], { encoding: 'utf8' });
  assert.match(reply, /^HTTP\/\S+ 404\b/);
  assert.match(reply, /^X-Content-Type-Options: nosniff\r?$/im);
  const actual = reply.slice(reply.indexOf('\r\n\r\n') + 4);
  assert.equal(actual, page, 'The custom error response differs from the built page');
}
console.log('404 check and negative fixtures passed');

import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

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
check(readFileSync('dist/404.html', 'utf8'));
const directives = readFileSync('deploy/root.htaccess.proposed', 'utf8').split(/\r?\n/).filter(line => /^\s*ErrorDocument\s+404\b/i.test(line));
assert.deepEqual(directives, ['ErrorDocument 404 /404.html']);
console.log('404 check and negative fixtures passed');

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

const base = process.argv[2];
assert.ok(base, 'Usage: node scripts/check-robots-http.mjs http://127.0.0.1:PORT');
const body = execFileSync('curl', ['-fsS', new URL('/robots.txt', base).href], { encoding: 'utf8' });
assert.deepEqual(body.trim().split(/\r?\n/).filter(line => line && !line.startsWith('#')), [
  'User-agent: *',
  'Allow: /',
  'Content-Signal: search=yes, ai-input=yes, ai-train=no',
  'Sitemap: https://clarimeld.com/sitemap.xml',
]);
console.log('robots.txt serves Content-Signal and retains the crawler rules and sitemap URL');

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { decodeHTMLAttribute, decodeXML } from 'entities';
import { sitemap } from './sitemap.mjs';

const base = process.argv[2];
assert.ok(base, 'Usage: node scripts/check-sitemap-http.mjs http://127.0.0.1:PORT');
const xml = execFileSync('curl', ['-fsS', new URL('/sitemap.xml', base).href], { encoding: 'utf8' });
assert.match(xml, /<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/);
const actual = [...xml.matchAll(/<url>\s*<loc>([^<]+)<\/loc>\s*<lastmod>(\d{4}-\d{2}-\d{2})<\/lastmod>\s*<\/url>/g)]
  .map(([, url, date]) => [decodeXML(url), date]);
const expected = readdirSync('.').filter(file => file.endsWith('.html')).map(file => {
  const page = readFileSync(file, 'utf8');
  const url = page.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
  assert.ok(url, `Missing canonical URL in ${file}`);
  const date = execFileSync('git', ['log', '-1', '--format=%cs', '--', file], { encoding: 'utf8' }).trim();
  assert.match(date, /^\d{4}-\d{2}-\d{2}$/, `Missing commit date for ${file}`);
  return [new URL(decodeHTMLAttribute(url)).href, date];
});
assert.equal((xml.match(/<url>/g) ?? []).length, actual.length, 'Every entry must have lastmod');
assert.deepEqual(actual.sort(), expected.sort());
assert.equal(new Set(actual.map(([url]) => url)).size, actual.length, 'Duplicate sitemap URL');
console.log(`Sitemap serves ${actual.length} canonical pages with their Git commit dates`);

for (const separator of ['&amp;', '&#38;', '&#x26;', '&AMP;', '&amp;amp;']) {
  let fixture;
  sitemap(process.cwd()).generateBundle.handler.call({
    emitFile: asset => { fixture = asset.source; },
  }, null, {
    'index.html': {
      type: 'asset', fileName: 'index.html',
      source: '<link rel="canonical" href="https://clarimeld.com/?a=1' + separator + 'b=2" />',
    },
  });
  const expected = separator === '&amp;amp;' ? '&amp;amp;' : '&amp;';
  assert.ok(fixture.includes('<loc>https://clarimeld.com/?a=1' + expected + 'b=2</loc>'),
    'Canonical query must round-trip from HTML to XML: ' + separator);
}

let priceFixture;
sitemap(process.cwd()).generateBundle.handler.call({
  emitFile: asset => { priceFixture = asset.source; },
}, null, {
  'index.html': {
    type: 'asset', fileName: 'index.html',
    source: '<link rel="canonical" href="https://clarimeld.com/?price=&#36;&amp;currency=USD" />',
  },
});
assert.ok(priceFixture.includes('<loc>https://clarimeld.com/?price=$&amp;currency=USD</loc>'),
  'Sitemap template must keep dollar sign before a query separator');

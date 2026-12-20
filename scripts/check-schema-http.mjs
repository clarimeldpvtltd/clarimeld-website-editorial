import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

const base = process.argv[2];
assert.ok(base, 'Usage: node scripts/check-schema-http.mjs http://127.0.0.1:PORT');

const products = new Map([
  ['/pm-os.html', ['PM OS', /in development/i]],
  ['/writer-os.html', ['Writer OS', /vision/i]],
  ['/public-os.html', ['Public OS', /vision/i]],
  ['/suite.html', ['Suite', /vision/i]],
]);
for (const route of ['/', '/about.html', '/whats-next', '/privacy', '/terms', ...products.keys()]) {
  const html = execFileSync('curl', ['-fsS', new URL(route, base).href], { encoding: 'utf8' });
  const url = 'https://clarimeld.com' + route;
  const json = html.match(/<script type="application\/ld\+json">([^]*?)<\/script>/)?.[1];
  assert.ok(json, 'Missing JSON-LD at ' + route);
  const data = JSON.parse(json);
  assert.equal(data['@context'], 'https://schema.org');
  const page = data['@graph'].find(entity => [].concat(entity['@type']).includes('WebPage'));
  assert.equal(page.url, url);
  assert.ok(html.includes('href="' + url + '"'));
  const org = data['@graph'].find(entity => entity['@type'] === 'Organization');
  assert.equal(org.legalName, 'Clarimeld Private Limited');
  assert.equal(org.url, 'https://clarimeld.com/');
  assert.equal(org.logo, 'https://clarimeld.com/brand/clarimeld-logo-512.png');
  assert.equal(org.email, 'info@clarimeld.com');
  assert.deepEqual(org.contactPoint, { '@type': 'ContactPoint', email: org.email });
  assert.equal(org.foundingDate, '2026-07-20');
  assert.deepEqual(org.address, {
    '@type': 'PostalAddress', addressLocality: 'Bengaluru', addressRegion: 'Karnataka', addressCountry: 'IN',
  });
  assert.equal(org.telephone, undefined);
  assert.deepEqual(org.sameAs, ['https://www.linkedin.com/company/clarimeld-pvt-ltd/', 'https://x.com/clarimeldpvtltd', 'https://www.producthunt.com/@super_admin8']); assert.equal(org.alternateName, 'Clarimeld Private Limited');
  assert.ok(!data['@graph'].some(entity => [].concat(entity['@type']).includes('FAQPage')));
  if (products.has(route)) {
    const [name, status] = products.get(route);
    const app = data['@graph'].find(entity => entity['@type'] === 'SoftwareApplication');
    assert.equal(app['@id'], page.mainEntity['@id']);
    assert.equal(app.name, name);
    assert.match(app.description, status);
    const visibleMain = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1] ?? '';
    assert.ok(visibleMain.includes(app.description), route + ' application description is absent from the visible copy');
  }
  if (products.has(route) || route === '/about.html') {
    const list = data['@graph'].find(entity => entity['@type'] === 'BreadcrumbList');
    assert.equal(list['@id'], page.breadcrumb['@id']);
    assert.deepEqual(list.itemListElement.map(({ position, item }) => [position, item]), [
      [1, 'https://clarimeld.com/'], [2, url],
    ]);
  }
  if (route === '/') {
    assert.match(html, /href="\/about\.html"[^>]*>About<\/a>/);
    assert.match(html, /href="\/#contact"[^>]*>Contact(?: us)?<\/a>/);
    assert.match(html, /href="mailto:info@clarimeld\.com">info@clarimeld\.com<\/a>/);
  }
  if (route === '/about.html') assert.match(html, /<h1[^>]*>About Clarimeld<\/h1>/);
}
console.log('All nine preview responses have valid JSON-LD syntax, canonical page data and matching public facts');

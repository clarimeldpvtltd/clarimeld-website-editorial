import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { resolve, relative, sep } from 'node:path';
import assert from 'node:assert/strict';
function check(s) {
  assert.match(s, /RewriteCond %\{HTTP_HOST\} \^www\\\.clarimeld\\\.com\$ \[NC\]\s+RewriteRule \^\(\.\*\)\$ https:\/\/clarimeld\.com\/\$1 \[R=301,L\]/);
  for (const name of ['privacy', 'terms', 'whats-next']) {
    assert.ok(s.includes(`RewriteCond %{THE_REQUEST} "\\s/+${name}\\.html[\\s?]" [NC]\nRewriteRule ^${name}\\.html$ /${name} [R=301,L]`));
    assert.ok(s.includes(`RewriteRule ^${name}$ /${name}.html [L]`));
  }
  assert.doesNotMatch(s, /^\s*RewriteRule\s+\^api\//im);
  assert.match(s, /^ErrorDocument 404 \/404\.html$/m);
}
const config = readFileSync('deploy/root.htaccess.proposed', 'utf8').replace(/\r\n/g, '\n');
check(config);
for (const bad of [config.replace('RewriteCond %{THE_REQUEST}', '# missing'), config.replace('RewriteRule ^terms$ /terms.html [L]', ''), config.replace('ErrorDocument 404 /404.html', ''), config + '\nRewriteRule ^api/ - [L]', config.replace('https://clarimeld.com/$1', 'https://example.com/$1')]) assert.throws(() => check(bad));
console.log('Route checks and negative fixtures passed');

// Check every built HTML href, including same-origin canonical links and static assets.
const dist = resolve('dist');
function checkLinks(html, page, fileExists = existsSync, readFile = readFileSync) {
  for (const match of html.matchAll(/\bhref\s*=\s*["']([^"']+)["']/gi)) {
    const url = new URL(match[1], `https://clarimeld.com/${page}`);
    if (url.origin !== 'https://clarimeld.com') continue;
    const clean = { '/privacy': '/privacy.html', '/terms': '/terms.html', '/whats-next': '/whats-next.html' };
    const path = clean[url.pathname] ?? (url.pathname === '/' ? '/index.html' : url.pathname);
    const file = resolve(dist, `.${decodeURIComponent(path)}`);
    const rel = relative(dist, file);
    assert.ok(rel && !rel.startsWith(`..${sep}`) && rel !== '..' && fileExists(file), `${page}: unresolved href ${match[1]}`);
    if (url.hash && file.endsWith('.html')) {
      const id = decodeURIComponent(url.hash.slice(1));
      const target = readFile(file, 'utf8');
      assert.ok([...target.matchAll(/\bid\s*=\s*["']([^"']+)["']/gi)].some(m => m[1] === id), `${page}: missing fragment ${match[1]}`);
    }
  }
}
function htmlFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => entry.isDirectory() ? htmlFiles(resolve(dir, entry.name)) : entry.name.endsWith('.html') ? [resolve(dir, entry.name)] : []);
}
for (const file of htmlFiles(dist)) checkLinks(readFileSync(file, 'utf8'), relative(dist, file).replaceAll('\\', '/'));
assert.throws(() => checkLinks('<a href="/missing-page">missing</a>', 'index.html', () => false));
assert.throws(() => checkLinks('<a href="/terms">terms</a>', 'index.html', () => false));
assert.throws(() => checkLinks('<a href="/privacy#missing">privacy</a>', 'index.html', () => true, () => '<h2 id="grievance-officer">'));
console.log('Built internal hrefs and fragments resolve, including /privacy#grievance-officer and /terms; negative fixtures passed');

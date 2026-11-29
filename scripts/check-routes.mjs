import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
function check(s) {
  assert.match(s, /RewriteCond %\{HTTP_HOST\} \^www\\\.clarimeld\\\.com\$ \[NC\]\s+RewriteRule \^\(\.\*\)\$ https:\/\/clarimeld\.com\/\$1 \[R=301,L\]/);
  for (const name of ['privacy', 'terms', 'whats-next']) {
    assert.ok(s.includes(`RewriteCond %{THE_REQUEST} "\\s/+${name}\\.html[\\s?]" [NC]\nRewriteRule ^${name}\\.html$ /${name} [R=301,L]`));
    assert.ok(s.includes(`RewriteRule ^${name}$ /${name}.html [END]`));
  }
  assert.doesNotMatch(s, /^\s*RewriteRule\s+\^api\//im);
  assert.match(s, /^ErrorDocument 404 \/404\.html$/m);
}
const config = readFileSync('deploy/root.htaccess.proposed', 'utf8').replace(/\r\n/g, '\n');
check(config);
for (const bad of [config.replace('RewriteCond %{THE_REQUEST}', '# missing'), config.replace('RewriteRule ^terms$ /terms.html [END]', ''), config.replace('ErrorDocument 404 /404.html', ''), config + '\nRewriteRule ^api/ - [L]', config.replace('https://clarimeld.com/$1', 'https://example.com/$1')]) assert.throws(() => check(bad));
console.log('Route checks and negative fixtures passed');

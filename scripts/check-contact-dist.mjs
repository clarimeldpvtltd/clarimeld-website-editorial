import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import assert from 'node:assert/strict';
for (const page of ['index.html', 'pm-os.html', 'writer-os.html', 'public-os.html', 'suite.html']) {
  const html = readFileSync(`dist/${page}`, 'utf8');
  assert.match(html, /<form[^>]*class="contact-form"[^>]*action="\/api\/contact.php"[^>]*method="post"/);
  assert.match(html, /info@clarimeld\.com/);
  const interest = html.match(/<select\s+name="interest"[^>]*>([\s\S]*?)<\/select>/i);
  assert.ok(interest, 'interest select present');
  assert.deepEqual([...interest[1].matchAll(/<option(?:\s+value="([^"]*)")?>([^<]*)<\/option>/gi)].map(m => [m[1] ?? m[2], m[2]]), [['', 'Choose an interest'], ['Partnership', 'Partnership'], ['Other', 'Other']]);
  assert.match(html, /href="\/privacy\.html#grievance-officer"/);
  assert.match(html, /form-action 'self'/);
}
const privacy = readFileSync('dist/privacy.html', 'utf8');
assert.match(privacy, /id="grievance-officer"/);
assert.ok(privacy.includes('Grievance Officer: Kumar Bhavana, Director, Clarimeld Private Limited. Contact: info@clarimeld.com.'));
for (const file of ['contact.php', 'contact-lib.php', 'vendor/phpmailer/src/SMTP.php', 'vendor/phpmailer/LICENSE']) assert.ok(existsSync(`dist/api/${file}`), file);
const apiHtaccess = readFileSync('dist/api/.htaccess', 'utf8');
assert.match(apiHtaccess, /<IfModule mod_authz_core\.c>[\s\S]*Require all denied[\s\S]*<Files "contact\.php">[\s\S]*Require all granted/, 'dist/api/.htaccess must deny all but contact.php (2.4 syntax)');
assert.match(apiHtaccess, /<IfModule !mod_authz_core\.c>[\s\S]*Deny from all[\s\S]*<Files "contact\.php">[\s\S]*Allow from all/, 'dist/api/.htaccess must deny all but contact.php (2.2 syntax)');
assert.ok(!existsSync('dist/.htaccess'), 'root .htaccess is a deploy-branch server file and must not come from the build');
console.log('Built contact markup, CSP, endpoint files and /api/ lockdown verified.');

// Bounded pattern scan: does not establish that all possible credentials are absent.
const patterns = [new RegExp('-----BEGIN (?:RSA |EC |OPENSSH )?' + 'PRIVATE KEY-----'), new RegExp('gh' + 'p_[A-Za-z0-9]{30,}'), new RegExp('AI' + 'za[0-9A-Za-z_-]{35}')];
const sourceFiles = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '-z']).toString().split('\0').filter(Boolean);
function files(dir) { return readdirSync(dir, { withFileTypes: true }).flatMap(entry => entry.isDirectory() ? files(join(dir, entry.name)) : [join(dir, entry.name)]); }
for (const file of [...sourceFiles, ...files('dist')]) {
  if (!existsSync(file)) continue;
  const data = readFileSync(file).toString('utf8');
  assert.ok(patterns.every(pattern => !pattern.test(data)), `Secret-like pattern detected in ${file}`);
}
console.log('Bounded secret-pattern scan passed.');

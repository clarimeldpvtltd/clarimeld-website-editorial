import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import assert from 'node:assert/strict';
const html = readFileSync('dist/index.html', 'utf8');
assert.match(html, /<form[^>]*class="contact-form"[^>]*action="\/api\/contact.php"[^>]*method="post"/);
const interest = html.match(/<select\s+name="interest"[^>]*>([\s\S]*?)<\/select>/i);
assert.ok(interest, 'interest select present');
assert.deepEqual([...interest[1].matchAll(/<option(?:\s+value="([^"]*)")?>([^<]*)<\/option>/gi)].map(m => [m[1] ?? m[2], m[2]]), [['', 'Choose an option'], ['PM OS', 'PM OS'], ['Partnership', 'Partnership'], ['Other', 'Other']]);
assert.match(html, /name="consent" value="yes" required/);
assert.ok(html.includes('<label class="consent"><input type="checkbox" name="consent" value="yes" required> I agree to Clarimeld using these details to reply to me, as explained in the <a href="/privacy">Privacy Policy</a>.</label>'), 'exact consent label');
assert.doesNotMatch(html, /name="role"/);
assert.match(html, /href="\/privacy"/);
assert.match(html, /form-action 'self'/);
for (const page of ['pm-os.html', 'writer-os.html', 'public-os.html', 'suite.html', 'whats-next.html']) assert.doesNotMatch(readFileSync(`dist/${page}`, 'utf8'), /<form\b/);
const privacy = readFileSync('dist/privacy.html', 'utf8');
assert.match(privacy, /<h1[^>]*>Privacy Policy<\/h1>/);
assert.match(privacy, /<meta name="description" content="How Clarimeld handles personal data on clarimeld\.com\."/);
assert.match(privacy, /<meta property="og:description" content="How Clarimeld handles personal data on clarimeld\.com\."/);
assert.match(privacy, /<link rel="canonical" href="https:\/\/clarimeld\.com\/privacy"/);
assert.match(privacy, /<meta property="og:url" content="https:\/\/clarimeld\.com\/privacy"/);
assert.equal((privacy.match(/<table\b/g) || []).length, 2, 'privacy tables present');
assert.equal((privacy.match(/<h2\b/g) || []).length, 13, 'privacy sections present');
assert.ok(privacy.includes("Our hosting provider's network may set one strictly necessary security cookie (<code>hcdn</code>) when it checks for automated traffic. It lasts only for your browser session and is not used for tracking or analytics. We set no other cookies and use no analytics, advertising or tracking tools. The site does not load scripts or fonts from other companies; our fonts are served from our own site."), 'draft 25 v0.6.3 cookie paragraph');
assert.ok(privacy.includes('If we ever add analytics or other cookies, we will update this policy first and, where the law needs it, ask for your consent before setting them.'), 'draft 25 v0.6.3 future cookies paragraph');
assert.match(privacy, /id="grievance-officer"/);
assert.match(privacy, /KUMAR BHAVANA, Director, Clarimeld Private Limited/);
assert.match(privacy, /within <strong>7 days<\/strong> and resolve it within <strong>30 days<\/strong>/);
const terms = readFileSync('dist/terms.html', 'utf8');
assert.match(terms, /<link rel="canonical" href="https:\/\/clarimeld\.com\/terms"/);
assert.match(terms, /<meta property="og:url" content="https:\/\/clarimeld\.com\/terms"/);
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

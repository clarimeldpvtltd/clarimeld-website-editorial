import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';

const expected = {
  'content-security-policy': "frame-ancestors 'none'; upgrade-insecure-requests",
  'x-frame-options': 'DENY',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'permissions-policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()',
  'x-content-type-options': 'nosniff',
};
function check(headers) {
  const errors = [];
  for (const [name, value] of Object.entries(expected)) {
    if (headers.get(name) !== value) errors.push(`${name}: expected ${value}; got ${headers.get(name) ?? 'MISSING'}`);
  }
  const hsts = headers.get('strict-transport-security');
  if (!hsts || !/^max-age=\d+$/i.test(hsts) || Number(hsts.split('=')[1]) < 31536000) errors.push(`strict-transport-security: expected max-age >= 31536000 without other directives; got ${hsts ?? 'MISSING'}`);
  return errors;
}
const good = new Headers({ ...expected, 'strict-transport-security': 'max-age=31536000' });
assert.equal(check(good).length, 0);
const missing = new Headers(good); missing.delete('x-frame-options');
assert.ok(check(missing).some(e => e.startsWith('x-frame-options:')));
const short = new Headers(good); short.set('strict-transport-security', 'max-age=300');
assert.ok(check(short).some(e => e.startsWith('strict-transport-security:')));
console.log('Negative fixtures: PASS (missing header and max-age=300 rejected)');
const errors = [];
if (process.env.SITE_URL) {
  for (const [path, status] of [['/', 200], ['/privacy.html', 200], ['/web-sec1-missing-page-827491', 404], ['/api/contact.php', 405]]) {
    try {
      const response = await fetch(new URL(path, process.env.SITE_URL), { method: 'GET', redirect: 'follow', signal: AbortSignal.timeout(15000) });
      if (response.status !== status) errors.push(`${path}: expected status ${status}, got ${response.status}`);
      for (const error of check(response.headers)) errors.push(`${path}: ${error}`);
    } catch (error) { errors.push(`${path}: ${error.message}`); }
  }
} else {
  const file = readFileSync('deploy/root.htaccess.proposed', 'utf8');
  const blocks = [...file.matchAll(/<IfModule\s+mod_headers\.c>\s*([\s\S]*?)<\/IfModule>/gi)];
  if (blocks.length !== 1) errors.push('Expected exactly one mod_headers block');
  const headers = new Headers();
  if (blocks.length === 1) {
    for (const line of blocks[0][1].split(/\r?\n/).map(s => s.trim()).filter(Boolean)) {
      const match = /^Header\s+always\s+set\s+([^\s]+)\s+"([^"]+)"$/i.exec(line);
      if (!match) errors.push(`Invalid directive: ${line}`);
      else if (headers.has(match[1])) errors.push(`Duplicate directive: ${match[1]}`);
      else headers.set(match[1], match[2]);
    }
  }
  errors.push(...check(headers));
  if (headers.get('strict-transport-security') !== 'max-age=31536000') errors.push('Proposed HSTS must equal max-age=31536000');
  try {
    const baseline = execFileSync('git', ['cat-file', '--filters', 'origin/main:public/api/.htaccess']);
    if (!baseline.equals(readFileSync('public/api/.htaccess'))) errors.push('public/api/.htaccess differs from origin/main');
  } catch (error) { errors.push(`Cannot compare api/.htaccess: ${error.message}`); }
}
if (errors.length) { console.error(errors.join('\n')); process.exitCode = 1; }
else console.log('Security headers: PASS');


import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';

const csp = "frame-ancestors 'none'; upgrade-insecure-requests";
const expected = {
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
  // Fetch Headers combines repeated CSP fields with commas. Each policy is independent.
  const policies = (headers.get('content-security-policy') ?? '').split(',');
  if (!policies.some(policy => policy.split(';').some(directive => /^\s*frame-ancestors\s+'none'\s*$/i.test(directive)))) {
    errors.push('content-security-policy: no policy contains frame-ancestors \'none\'');
  }
  const hsts = headers.get('strict-transport-security');
  if (!hsts || !/^max-age=\d+$/i.test(hsts) || Number(hsts.split('=')[1]) < 31536000) errors.push(`strict-transport-security: expected max-age >= 31536000 without other directives; got ${hsts ?? 'MISSING'}`);
  return errors;
}
function checkProposal(file) {
  const errors = [];
  const blocks = [...file.matchAll(/<IfModule\s+mod_headers\.c\s*>\s*([\s\S]*?)<\/IfModule\s*>/gi)];
  if (blocks.length !== 1) errors.push('Expected exactly one mod_headers block');
  const outside = file.replace(/<IfModule\s+mod_headers\.c\s*>\s*[\s\S]*?<\/IfModule\s*>/gi, '');
  if (/^\s*Header\b/im.test(outside)) errors.push('Header directive outside mod_headers block');
  const headers = new Headers();
  if (blocks.length === 1) {
    const lines = blocks[0][1].split(/\r?\n/).map(s => s.trim()).filter(s => s && !s.startsWith('#'));
    let unsetCount = 0;
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (/^Header\s+onsuccess\s+unset\s+X-Content-Type-Options$/i.test(line)) {
        unsetCount++;
        if (!/^Header\s+always\s+set\s+X-Content-Type-Options\s+"nosniff"$/i.test(lines[i + 1] ?? '')) errors.push('nosniff unset must immediately precede always set');
        continue;
      }
      const match = /^Header\s+always\s+set\s+([^\s]+)\s+"([^"]+)"$/i.exec(line);
      if (!match) errors.push(`Invalid directive: ${line}`);
      else if (headers.has(match[1])) errors.push(`Duplicate directive: ${match[1]}`);
      else headers.set(match[1], match[2]);
    }
    if (unsetCount !== 1) errors.push('Expected exactly one onsuccess unset for nosniff');
  }
  errors.push(...check(headers));
  if (headers.get('content-security-policy') !== csp) errors.push('Proposed CSP must match the requested value');
  if (headers.get('strict-transport-security') !== 'max-age=31536000') errors.push('Proposed HSTS must equal max-age=31536000');
  return errors;
}
const good = new Headers({ ...expected, 'content-security-policy': csp, 'strict-transport-security': 'max-age=31536000' });
assert.deepEqual(check(good), []);
const missing = new Headers(good); missing.delete('x-frame-options');
assert.ok(check(missing).some(e => e.startsWith('x-frame-options:')));
const short = new Headers(good); short.set('strict-transport-security', 'max-age=300');
assert.ok(check(short).some(e => e.startsWith('strict-transport-security:')));
const combined = new Headers(good); combined.set('content-security-policy', "upgrade-insecure-requests, frame-ancestors 'none'");
assert.deepEqual(check(combined), []);
const repeated = new Headers(good); repeated.set('content-security-policy', 'upgrade-insecure-requests'); repeated.append('content-security-policy', "frame-ancestors 'none'");
assert.deepEqual(check(repeated), []);
const noFrame = new Headers(good); noFrame.set('content-security-policy', 'upgrade-insecure-requests');
assert.ok(check(noFrame).some(e => e.startsWith('content-security-policy:')));
const fixture = `<IfModule mod_headers.c>\n${Object.entries({...expected, 'content-security-policy': csp, 'strict-transport-security': 'max-age=31536000'}).map(([k,v]) => `${k === 'x-content-type-options' ? 'Header onsuccess unset X-Content-Type-Options\n' : ''}Header always set ${k} "${v}"`).join('\n')}\n</IfModule>`;
assert.deepEqual(checkProposal(fixture), []);
assert.ok(checkProposal(fixture.replace(/Header always set x-content-type-options "nosniff"\n/i, '')).length);
assert.ok(checkProposal(fixture + '\nHeader always unset X-Frame-Options').some(e => e.includes('outside')));
assert.ok(checkProposal(fixture.replace('</IfModule>', 'Header always unset X-Frame-Options\n</IfModule>')).some(e => e.includes('Invalid directive')));
console.log('Fixtures: PASS (combined/repeated CSP accepted; missing headers, short HSTS, missing frame-ancestors, orphan unset and unexpected directives rejected)');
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
  errors.push(...checkProposal(readFileSync('deploy/root.htaccess.proposed', 'utf8')));
  try {
    const baseline = execFileSync('git', ['cat-file', '--filters', 'origin/main:public/api/.htaccess']);
    if (!baseline.equals(readFileSync('public/api/.htaccess'))) errors.push('public/api/.htaccess differs from origin/main');
  } catch (error) { errors.push(`Cannot compare api/.htaccess: ${error.message}`); }
}
if (errors.length) { console.error(errors.join('\n')); process.exitCode = 1; }
else console.log('Security headers: PASS');

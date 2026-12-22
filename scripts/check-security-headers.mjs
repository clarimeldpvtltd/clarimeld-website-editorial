import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import https from 'node:https';
import http from 'node:http';

const csp = "default-src 'self'; script-src 'self' https://*.googletagmanager.com; style-src 'self'; img-src 'self' data: https://*.google-analytics.com https://*.googletagmanager.com; font-src 'self' data:; connect-src 'self' https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com https://*.google.com; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests";
const expected = {
  'x-frame-options': 'DENY',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'permissions-policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()',
  'x-content-type-options': 'nosniff',
  'cross-origin-opener-policy': 'same-origin',
  'cross-origin-resource-policy': 'same-origin',
};
const allowed = new Set('date content-type content-length vary last-modified etag location platform panel server alt-svc age cache-control expires pragma accept-ranges content-encoding connection keep-alive transfer-encoding set-cookie link content-security-policy strict-transport-security x-frame-options referrer-policy permissions-policy x-content-type-options cross-origin-opener-policy cross-origin-resource-policy allow'.split(' '));
function checkRaw(raw) {
  const errors = [];
  const names = [];
  for (let i = 0; i < raw.length; i += 2) {
    const name = raw[i].toLowerCase();
    names.push(name);
    if (!allowed.has(name) && !name.startsWith('x-hcdn-')) errors.push(`unexpected header: ${name}${name.length <= 3 ? ' (unknown short name)' : ''}`);
    if (name === 'set-cookie' && !/^(?:hcdn|_hcdn)[^=]*=/i.test(raw[i + 1])) errors.push(`unexpected set-cookie: ${raw[i + 1].split('=')[0]}`);
  }
  if (names.filter(name => name === 'x-content-type-options').length !== 1) errors.push('x-content-type-options: expected exactly one header');
  return errors;
}
function request(url) {
  return new Promise((resolve, reject) => {
    const req = (url.protocol === 'https:' ? https : http).get(url, { timeout: 15000 }, res => {
      res.resume();
      res.on('end', () => resolve({ status: res.statusCode, raw: res.rawHeaders, headers: new Headers(res.rawHeaders.reduce((pairs, value, index, raw) => index % 2 ? pairs : [...pairs, [value, raw[index + 1]]], [])) }));
    });
    req.on('timeout', () => req.destroy(new Error('request timed out')));
    req.on('error', reject);
  });
}
function check(headers) {
  const errors = [];
  for (const [name, value] of Object.entries(expected)) {
    if (headers.get(name) !== value) errors.push(`${name}: expected ${value}; got ${headers.get(name) ?? 'MISSING'}`);
  }
  // Fetch Headers combines repeated CSP fields with commas. Each policy is independent.
  const policies = (headers.get('content-security-policy') ?? '').split(',');
  if (!policies.some(policy => policy.trim() === csp)) {
    errors.push(`content-security-policy: expected exact policy; got ${headers.get('content-security-policy') ?? 'MISSING'}`);
  }
  const hsts = headers.get('strict-transport-security');
  if (!hsts || !/^max-age=\d+(?:; includeSubDomains)?$/i.test(hsts) || Number(hsts.split('=')[1]) < 31536000) errors.push(`strict-transport-security: expected max-age >= 31536000 with optional includeSubDomains (no preload); got ${hsts ?? 'MISSING'}`);
  return errors;
}
function checkProposal(file) {
  const errors = [];
  const blocks = [...file.matchAll(/<IfModule\s+mod_headers\.c\s*>\s*([\s\S]*?)<\/IfModule\s*>/gi)];
  if (blocks.length < 1) errors.push('Expected at least one mod_headers block');
  const outside = file.replace(/<IfModule\s+mod_headers\.c\s*>\s*[\s\S]*?<\/IfModule\s*>/gi, '');
  if (/^\s*Header\b/im.test(outside)) errors.push('Header directive outside mod_headers block');
  const headers = new Headers();
  if (blocks.length >= 1) {
    const lines = blocks.map(b => b[1]).join('\n').split(/\r?\n/).map(s => s.trim()).filter(s => s && !s.startsWith('#'));
    let unsetCount = 0;
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (/^Header\s+onsuccess\b/i.test(line)) { errors.push('LiteSpeed-unsafe onsuccess condition: ' + line); continue; }
      if (/^Header\s+unset\s+X-Content-Type-Options$/i.test(line)) {
        unsetCount++;
        if (!/^Header\s+always\s+set\s+X-Content-Type-Options\s+"nosniff"$/i.test(lines[i + 1] ?? '')) errors.push('nosniff unset must immediately precede always set');
        continue;
      }
      if (/^Header always merge Vary "Accept" env=(?:REDIRECT_)?MD_STEM$/.test(line)) continue;
      if (/^Header\s+always\s+unset\s+X-Powered-By$/i.test(line)) continue;
      if (/^Header merge Link "<\/(?:llms\.txt|index\.md)>; [^"]+(?:\\"[^"]*)*" env=(?:REDIRECT_)?CLARIMELD_HOME$/.test(line)) continue;
      if (/^<\/?FilesMatch\b/i.test(line)) continue;
      if (/^Header\s+set\s+Cache-Control\s+"[^"]+"$/i.test(line)) continue;
      const match = /^Header\s+always\s+set\s+([^\s]+)\s+"([^"]+)"$/i.exec(line);
      if (!match) errors.push(`Invalid directive: ${line}`);
      else if (headers.has(match[1])) errors.push(`Duplicate directive: ${match[1]}`);
      else headers.set(match[1], match[2]);
    }
    if (unsetCount !== 1) errors.push('Expected exactly one plain unset for nosniff');
  }
  errors.push(...check(headers));
  if (headers.get('content-security-policy') !== csp) errors.push('Proposed CSP must match the requested value');
  if (headers.get('strict-transport-security') !== 'max-age=31536000; includeSubDomains') errors.push('Proposed HSTS must equal max-age=31536000; includeSubDomains');
  return errors;
}
const good = new Headers({ ...expected, 'content-security-policy': csp, 'strict-transport-security': 'max-age=31536000; includeSubDomains' });
assert.deepEqual(check(good), []);
const missing = new Headers(good); missing.delete('x-frame-options');
assert.ok(check(missing).some(e => e.startsWith('x-frame-options:')));
const short = new Headers(good); short.set('strict-transport-security', 'max-age=300');
assert.ok(check(short).some(e => e.startsWith('strict-transport-security:')));
const combined = new Headers(good); combined.set('content-security-policy', `upgrade-insecure-requests, ${csp}`);
assert.deepEqual(check(combined), []);
const repeated = new Headers(good); repeated.set('content-security-policy', 'upgrade-insecure-requests'); repeated.append('content-security-policy', csp);
assert.deepEqual(check(repeated), []);
const noFrame = new Headers(good); noFrame.set('content-security-policy', 'upgrade-insecure-requests');
assert.ok(check(noFrame).some(e => e.startsWith('content-security-policy:')));
const fixture = `<IfModule mod_headers.c>\n${Object.entries({...expected, 'content-security-policy': csp, 'strict-transport-security': 'max-age=31536000; includeSubDomains'}).map(([k,v]) => `${k === 'x-content-type-options' ? 'Header unset X-Content-Type-Options\n' : ''}Header always set ${k} "${v}"`).join('\n')}\n</IfModule>`;
assert.deepEqual(checkProposal(fixture), []);
assert.ok(checkProposal(fixture.replace(/Header always set x-content-type-options "nosniff"\n/i, '')).length);
assert.ok(checkProposal(fixture + '\nHeader always unset X-Frame-Options').some(e => e.includes('outside')));
assert.ok(checkProposal(fixture.replace('</IfModule>', 'Header always unset X-Frame-Options\n</IfModule>')).some(e => e.includes('Invalid directive')));
assert.ok(checkProposal(fixture.replace('Header unset', 'Header onsuccess unset')).some(e => e.includes('LiteSpeed-unsafe')));
const goodRaw = [...good.entries()].flat();
assert.deepEqual(checkRaw([...goodRaw, 'server', 'hcdn', 'x-hcdn-cache-status', 'HIT']), []);
assert.ok(checkRaw([...goodRaw, 'ss', 'unset X-Content-Type-Options']).some(e => e.includes('ss')));
assert.ok(checkRaw([...goodRaw, 'x-foo', 'bar']).some(e => e.includes('x-foo')));
assert.ok(checkRaw([...goodRaw, 'x-content-type-options', 'nosniff']).some(e => e.includes('exactly one')));
assert.ok(checkRaw([...goodRaw, 'set-cookie', 'session=abc']).some(e => e.includes('set-cookie')));
console.log('Fixtures: PASS (combined/repeated CSP accepted; missing headers, short HSTS, missing frame-ancestors, orphan unset and unexpected directives rejected)');
const errors = [];
if (process.env.SITE_URL) {
  const targets = [
    ...Array.from({ length: 4 }, () => [new URL('/', process.env.SITE_URL), 200, false]),
    ...[['/privacy', 200], ['/web-sec1-missing-page-827491', 404], ['/api/contact.php', 405]].map(([path, status]) => [new URL(path, process.env.SITE_URL), status, false]),
    [new URL('/privacy.html', process.env.SITE_URL), 301, false, new URL('/privacy', process.env.SITE_URL).href],
    ...Array.from({ length: 4 }, () => [new URL('https://www.clarimeld.com/'), 301, true]),
    [new URL(`https://www.clarimeld.com/?security-header-check=${Date.now()}`), 301, true],
  ];
  for (const [url, status, www, location] of targets) {
    try {
      const response = await request(url);
      const edge = response.headers.get('x-hcdn-request-id')?.split('-').at(-1) ?? 'UNKNOWN';
      const label = `${url.href} edge=${edge}`;
      console.log(`${label} status=${response.status} cache=${response.headers.get('x-hcdn-cache-status') ?? 'MISSING'} age=${response.headers.get('age') ?? 'MISSING'}`);
      if (response.status !== status) errors.push(`${label}: expected status ${status}, got ${response.status}`);
      if (www && response.headers.get('location') !== `https://clarimeld.com/${url.search}`) errors.push(`${label}: unexpected location ${response.headers.get('location') ?? 'MISSING'}`);
      if (location && response.headers.get('location') !== location) errors.push(`${label}: unexpected location ${response.headers.get('location') ?? 'MISSING'}`);
      for (const error of [...check(response.headers), ...checkRaw(response.raw)]) errors.push(`${label}: ${error}`);
    } catch (error) { errors.push(`${url.href}: ${error.message}`); }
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

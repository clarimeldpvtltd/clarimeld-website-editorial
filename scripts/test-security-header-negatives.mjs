// Independent negative fixtures against the unchanged checker functions, without network access.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, unlinkSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const temporary = resolve('scripts/.tmp-security-header-fixture.mjs');
const source = readFileSync('scripts/check-security-headers.mjs', 'utf8');
writeFileSync(temporary, source + '\nexport { check, checkRaw, checkProposal, good, fixture, goodRaw };\n', { flag: 'wx' });
try {
  delete process.env.SITE_URL;
  const { check, checkRaw, checkProposal, good, fixture, goodRaw } = await import(pathToFileURL(temporary).href);
  const changed = (name, value) => {
    const headers = new Headers(good);
    if (value === null) headers.delete(name); else headers.set(name, value);
    return check(headers);
  };
  const cases = [
    ['missing frame header', () => changed('x-frame-options', null)],
    ['wrong frame header', () => changed('x-frame-options', 'SAMEORIGIN')],
    ['missing referrer policy', () => changed('referrer-policy', null)],
    ['wrong referrer policy', () => changed('referrer-policy', 'unsafe-url')],
    ['missing permissions policy', () => changed('permissions-policy', null)],
    ['wrong permissions policy', () => changed('permissions-policy', 'camera=*')],
    ['missing nosniff value', () => changed('x-content-type-options', null)],
    ['wrong nosniff value', () => changed('x-content-type-options', 'sniff')],
    ['missing HSTS', () => changed('strict-transport-security', null)],
    ['short HSTS', () => changed('strict-transport-security', 'max-age=300')],
    ['unexpected HSTS directive', () => changed('strict-transport-security', 'max-age=31536000; preload')],
    ['missing CSP frame rule', () => changed('content-security-policy', 'upgrade-insecure-requests')],
    ['wrong CSP frame rule', () => changed('content-security-policy', "frame-ancestors 'self'")],
    ['junk short raw header', () => checkRaw([...goodRaw, 'ss', 'unset X-Content-Type-Options'])],
    ['unknown raw header', () => checkRaw([...goodRaw, 'x-foo', 'bar'])],
    ['duplicate raw nosniff', () => checkRaw([...goodRaw, 'x-content-type-options', 'nosniff'])],
    ['unexpected cookie', () => checkRaw([...goodRaw, 'set-cookie', 'session=abc'])],
    ['unsafe onsuccess proposal', () => checkProposal(fixture.replace('Header unset', 'Header onsuccess unset'))],
    ['header outside module', () => checkProposal(fixture + '\nHeader always unset X-Frame-Options')],
  ];
  assert.equal(cases.length, 19);
  for (const [name, run] of cases) {
    assert.ok(run().length, `${name} unexpectedly accepted`);
    console.log(`REJECTED ${name}`);
  }
  console.log('PASS 19 independently recreated negative fixtures');
} finally {
  unlinkSync(temporary);
}

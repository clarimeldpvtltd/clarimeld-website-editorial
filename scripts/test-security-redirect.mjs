import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';

for (const [location, expected] of [['https://evil.example/privacy', 1], ['https://site.example/privacy', 0]]) {
  test(`live checker returns ${expected} for ${location}`, () => {
    const result = spawnSync(process.execPath, ['--import', './scripts/test-security-redirect-mock.mjs', './scripts/check-security-headers.mjs'], {
      encoding: 'utf8', env: { ...process.env, SITE_URL: 'https://site.example', TEST_LOCATION: location },
    });
    assert.equal(result.status, expected, result.stderr || result.stdout);
  });
}

// Live /api/ lockdown probe for a deployed site (no form submission, no mail).
//   SITE_URL=https://clarimeld.com npm run check:api-lockdown
// Run it from outside the build box: the box's egress proxy can answer with its own errors.
import assert from 'node:assert/strict';

const base = (process.env.SITE_URL || 'https://clarimeld.com').replace(/\/$/, '');
const denied = ['/api/', '/api/vendor/', '/api/contact-lib.php', '/api/vendor/phpmailer/LICENSE', '/api/vendor/phpmailer/src/SMTP.php', '/api/.htaccess'];
let failed = 0;
async function status(path) {
  const r = await fetch(base + path, { redirect: 'manual', signal: AbortSignal.timeout(15000) });
  return r.status;
}
for (const path of denied) {
  const s = await status(path);
  const ok = s === 403 || s === 404;
  if (!ok) failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${path} -> ${s} (want 403 or 404)`);
}
const get = await status('/api/contact.php');
if (get !== 405) failed++;
console.log(`${get === 405 ? 'PASS' : 'FAIL'} GET /api/contact.php -> ${get} (want 405)`);
assert.equal(failed, 0, `${failed} /api/ lockdown check(s) failed at ${base}`);
console.log(`/api/ lockdown verified at ${base}.`);

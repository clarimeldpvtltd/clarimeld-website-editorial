import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { run } from './verify-contact-live.mjs';

const messages = {
  method: 'Please use the contact form.',
  field: 'Please check your name, email and message.',
  honeypot: 'Unable to submit.',
  consent: 'Please tick the box so we can reply to you.',
  sent: 'Thank you. Your message has been sent.',
  rate: 'Too many requests. Please try again later or email info@clarimeld.com.',
};
const rateArgs = ['--rate-test', '--sends', '1', '--confirm-sensei-go'];

async function withServer(responses, fn, { consentFirst = false, dropConsent = false } = {}) {
  const seen = [];
  const server = createServer(async (req, res) => {
    let body = ''; for await (const chunk of req) body += chunk;
    seen.push({ method: req.method, path: req.url, origin: req.headers.origin, accept: req.headers.accept, body });
    const fields = new URLSearchParams(body);
    if (dropConsent) fields.delete('consent');
    const consentRejected = consentFirst && req.method === 'POST' && !fields.get('website') && fields.get('consent') !== 'yes';
    const next = consentRejected ? { status: 400, message: messages.consent } : responses[seen.length - 1];
    if (!next) { res.writeHead(500).end(); return; }
    res.writeHead(next.status, { 'Content-Type': next.html ? 'text/html' : 'application/json' });
    res.end(next.html ?? JSON.stringify({ message: next.message }));
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  try { await fn(`http://127.0.0.1:${server.address().port}`, seen); }
  finally { await new Promise(resolve => server.close(resolve)); }
}
const options = url => ({ siteUrl: url, isTTY: true, ask: async () => 'yes', log: () => {} });

test('confirmation flag, TTY, yes and send cap each stop before network', async () => {
  await withServer([], async (url, seen) => {
    await assert.rejects(run(['--rate-test', '--sends', '1'], options(url)), /Sensei approval/);
    await assert.rejects(run(rateArgs, { ...options(url), isTTY: false }), /interactive terminal/);
    await assert.rejects(run(rateArgs, { ...options(url), ask: async () => 'no' }), /confirmation was not yes/);
    await assert.rejects(run(['--rate-test', '--sends', '6', '--confirm-sensei-go'], options(url)), /integer from 0 to 5/);
    assert.equal(seen.length, 0);
  });
});

for (const consentFirst of [false, true]) test(`all modes pass with ${consentFirst ? 'consent-first' : 'legacy'} mock and every POST includes consent`, async () => {
  const replies = [{ status: 405, message: messages.method }, { status: 400, message: messages.field }, { status: 400, message: messages.honeypot }, { status: 400, message: messages.field }, { status: 200, message: messages.sent }, { status: 429, message: messages.rate }];
  await withServer(replies, async (url, seen) => {
    await run(['--preflight'], options(url));
    await run(['--purge-trigger'], options(url));
    await run(rateArgs, options(url));
    assert.equal(seen.length, 6);
    for (const request of seen) {
      assert.equal(request.path, '/api/contact.php');
      assert.equal(request.origin, 'https://clarimeld.com');
      assert.equal(request.accept, 'application/json');
      if (request.method === 'POST') assert.equal(new URLSearchParams(request.body).get('consent'), 'yes');
    }
    assert.equal(new URLSearchParams(seen[2].body).get('website'), 'filled');
  }, { consentFirst });
});

test('missing consent at server produces clear UNKNOWN and stops', async () => {
  await withServer([], async (url, seen) => {
    await assert.rejects(run(['--purge-trigger'], options(url)), { message: 'UNKNOWN: server requires consent; script did not send consent=yes' });
    assert.equal(seen.length, 1);
  }, { consentFirst: true, dropConsent: true });
});

for (const [name, response] of [
  ['HTML', { status: 429, html: '<html>blocked</html>' }],
  ['wrong message', { status: 429, message: 'wrong' }],
  ['invalid JSON', { status: 429, html: '{bad json' }],
]) {
  test(`429 ${name} is UNKNOWN and stops`, async () => {
    await withServer([response], async (url, seen) => {
      const logs = [];
      await assert.rejects(run(['--rate-test', '--sends', '0', '--confirm-sensei-go'], { ...options(url), log: s => logs.push(s) }), /UNKNOWN/);
      assert.equal(seen.length, 1);
      assert.match(logs.at(-1), name === 'wrong message' ? /wrong/ : /non-JSON body/);
    });
  });
}

test('honeypot message for field failure is UNKNOWN and stops before honeypot request', async () => {
  await withServer([{ status: 405, message: messages.method }, { status: 400, message: messages.honeypot }], async (url, seen) => {
    await assert.rejects(run(['--preflight'], options(url)), /UNKNOWN/);
    assert.equal(seen.length, 2);
  });
});

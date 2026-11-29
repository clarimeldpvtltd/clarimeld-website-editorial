import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';

test('guards reject unsafe rate invocations before any request', async () => {
  let requests = 0;
  const server = createServer((req, res) => { requests++; res.writeHead(200).end(); });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const url = `http://127.0.0.1:${server.address().port}`;
  try {
    for (const args of [['--rate-test', '--sends', '1'], ['--rate-test', '--sends', '6', '--confirm-sensei-go'], ['--rate-test', '--confirm-sensei-go'], ['--rate-test', '--sends', '-1', '--confirm-sensei-go']]) {
      const child = spawn(process.execPath, ['scripts/verify-contact-live.mjs', ...args], { env: { ...process.env, SITE_URL: url }, stdio: ['pipe', 'pipe', 'pipe'] });
      let output = ''; child.stderr.on('data', chunk => { output += chunk; });
      child.stdin.end('yes\n');
      const code = await new Promise(resolve => child.on('close', resolve));
      assert.notEqual(code, 0, args.join(' '));
      assert.match(output, /Refusing:/);
    }
    assert.equal(requests, 0);
  } finally { await new Promise(resolve => server.close(resolve)); }
});

test('preflight sends only the three expected no-mail requests', async () => {
  const seen = [];
  const server = createServer(async (req, res) => {
    let body = ''; for await (const chunk of req) body += chunk;
    seen.push({ method: req.method, path: req.url, origin: req.headers.origin, body });
    res.writeHead(req.method === 'GET' ? 405 : 400).end();
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  try {
    const child = spawn(process.execPath, ['scripts/verify-contact-live.mjs', '--preflight'], { env: { ...process.env, SITE_URL: `http://127.0.0.1:${server.address().port}` }, stdio: 'ignore' });
    assert.equal(await new Promise(resolve => child.on('close', resolve)), 0);
    assert.deepEqual(seen.map(({ method, path, origin, body }) => [method, path, origin, body]), [
      ['GET', '/api/contact.php', 'https://clarimeld.com', ''],
      ['POST', '/api/contact.php', 'https://clarimeld.com', ''],
      ['POST', '/api/contact.php', 'https://clarimeld.com', 'website=filled'],
    ]);
  } finally { await new Promise(resolve => server.close(resolve)); }
});

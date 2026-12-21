import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

const base = process.argv[2];
assert.ok(base, 'Usage: node scripts/check-mcp-http.mjs http://127.0.0.1:PORT');
function curl(path, args = []) {
  const raw = execFileSync('curl', ['-sS', '--include', '--max-time', '10', ...args, new URL(path, base).href], { encoding: 'utf8' });
  const split = raw.indexOf('\r\n\r\n');
  const [line, ...headers] = raw.slice(0, split).split('\r\n');
  const body = raw.slice(split + 4);
  return { status: Number(line.split(' ')[1]), headers: headers.join('\n'), json: () => JSON.parse(body), body };
}

const card = curl('/.well-known/mcp/server-card.json', ['-H', 'Origin: https://example.org']);
assert.equal(card.status, 200, 'Missing server card');
assert.match(card.headers, /^Content-Type: application\/json\b/im);
assert.match(card.headers, /^Access-Control-Allow-Origin: \*$/im);
const path = '/.well-known/mcp/server-card.json';
const preflight = curl(path, ['-X', 'OPTIONS', '-H', 'Origin: https://example.org',
  '-H', 'Access-Control-Request-Method: GET', '-H', 'Access-Control-Request-Headers: Content-Type']);
assert.ok(preflight.status >= 200 && preflight.status < 300);
assert.match(preflight.headers, /^Access-Control-Allow-Origin: \*$/im);
assert.match(preflight.headers, /^Access-Control-Allow-Methods: GET$/im);
assert.match(preflight.headers, /^Access-Control-Allow-Headers: Content-Type$/im);
const discovery = card.json();
const schemaUrl = new URL(discovery.$schema);
assert.equal(schemaUrl.origin, 'https://clarimeld.com');
const schema = curl(schemaUrl.pathname);
assert.equal(schema.status, 200);
assert.equal(schema.json().$id, schemaUrl.href);
assert.equal(discovery.transport.type, 'streamable-http');
const endpoint = discovery.transport.endpoint;
assert.equal(endpoint, '/mcp.php');
const version = discovery.protocolVersion;

function rpc(method, params, id, headers = []) {
  return curl(endpoint, [
    '-H', 'Content-Type: application/json',
    '-H', 'Accept: application/json, text/event-stream',
    ...headers,
    '--data-binary', JSON.stringify({ jsonrpc: '2.0', method, params, id }),
  ]);
}
const greeting = rpc('initialize', {
  protocolVersion: version, capabilities: {}, clientInfo: { name: 'local-curl-test', version: '1' },
}, 1);
assert.equal(greeting.status, 200);
assert.match(greeting.headers, /^Cache-Control: no-store$/im);
assert.doesNotMatch(greeting.headers, /^(?:Mcp-Session-Id|Set-Cookie):/im);
assert.deepEqual(greeting.json(), {
  jsonrpc: '2.0', id: 1,
  result: { protocolVersion: version, capabilities: discovery.capabilities, serverInfo: discovery.serverInfo },
});
const previous = rpc('initialize', {
  protocolVersion: '2025-03-26', capabilities: {}, clientInfo: { name: 'local-curl-test', version: '1' },
}, 'version-check');
assert.equal(previous.json().result.protocolVersion, version);
assert.equal(rpc('ping', {}, 10, ['-H', 'MCP-Protocol-Version: 2025-03-26']).status, 400);
const protocol = ['-H', 'MCP-Protocol-Version: ' + version];
const notification = rpc('notifications/initialized', undefined, undefined, protocol);
assert.equal(notification.status, 202);
assert.equal(notification.body, '');
const list = rpc('resources/list', {}, 2, protocol).json();
assert.deepEqual(list.result.resources.map(resource => resource.uri), ['clarimeld://products', 'clarimeld://contact', 'clarimeld://docs']);
const required = [/PM OS \(Available now\)/, /info@clarimeld\.com/, /https:\/\/clarimeld\.com\/privacy/];
for (const [index, entry] of list.result.resources.entries()) {
  const read = rpc('resources/read', { uri: entry.uri }, index + 3, protocol).json();
  assert.equal(read.id, index + 3);
  assert.equal(read.result.contents[0].uri, entry.uri);
  assert.match(read.result.contents[0].text, required[index]);
}
assert.equal(rpc('resources/read', { uri: 'file:///etc/passwd' }, 6, protocol).json().error.code, -32002);
assert.equal(rpc('tools/call', { name: 'send_message' }, 7, protocol).json().error.code, -32601);
assert.equal(rpc('ping', {}, 8, ['-H', 'Origin: https://example.org']).status, 403);
assert.equal(rpc('ping', {}, 9, ['-H', 'MCP-Protocol-Version: 1900-01-01']).status, 400);
assert.equal(curl(endpoint).status, 405);
assert.equal(curl(endpoint, ['-X', 'DELETE']).status, 405);
assert.equal(curl('/api/contact-lib.php').status, 403);
console.log('Server card, MCP initialization, all three read-only resources, and transport boundaries pass');

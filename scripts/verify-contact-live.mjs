import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';

const args = process.argv.slice(2);
function refuse(reason) { console.error(`Refusing: ${reason}`); process.exit(1); }
const modes = ['--preflight', '--purge-trigger', '--rate-test'].filter(x => args.includes(x));
if (modes.length !== 1 || args.filter(x => modes.includes(x)).length !== 1) refuse('select exactly one mode');
const mode = modes[0];
let sends = 0;
if (mode === '--rate-test') {
  if (!args.includes('--confirm-sensei-go')) refuse('Sensei approval flag required');
  const index = args.indexOf('--sends');
  const value = args[index + 1];
  if (index < 0 || !/^[0-5]$/.test(value ?? '')) refuse('--sends must be an integer from 0 to 5');
  sends = Number(value);
  if (args.length !== 4 || args.filter(x => x === '--sends').length !== 1 || args.filter(x => x === '--confirm-sensei-go').length !== 1) refuse('invalid arguments');
} else if (args.length !== 1) refuse('invalid arguments');
if (!process.env.SITE_URL) refuse('SITE_URL is required');
let endpoint;
try {
  const url = new URL(process.env.SITE_URL);
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.pathname !== '/' || url.search || url.hash) throw new Error();
  endpoint = new URL('/api/contact.php', url);
} catch { refuse('SITE_URL must be an HTTP(S) site origin'); }

async function request(label, method, data, expected) {
  const response = await fetch(endpoint, { method, redirect: 'manual', headers: { Origin: 'https://clarimeld.com', Accept: 'application/json', ...(data ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}) }, ...(data ? { body: new URLSearchParams(data) } : {}), signal: AbortSignal.timeout(30000) });
  console.log(`${label}: HTTP ${response.status} (expected ${expected})`);
  if (response.status !== expected) throw new Error('Unexpected status; stopped. Check mailbox and rate window before retrying.');
}
try {
  if (mode === '--rate-test') {
    console.log(`Plan: up to ${sends} real sends, then one intended 429 request. An incorrect prior count can cause an extra email. Use one IP and obtain Sensei's go.`);
    if (!stdin.isTTY) refuse('interactive terminal required');
    const prompt = createInterface({ input: stdin, output: stdout });
    const answer = await prompt.question('Type yes to proceed: '); prompt.close();
    if (answer !== 'yes') refuse('confirmation was not yes');
    for (let i = 1; i <= sends + 1; i++) {
      const marker = `[QA rate test ${5 - sends + i}/5, Neji]`;
      await request(i <= sends ? `Send ${i}/${sends}` : 'Block probe', 'POST', { name: 'Neji QA', email: 'qa@example.com', interest: 'Other', message: marker }, i <= sends ? 200 : 429);
    }
  } else if (mode === '--purge-trigger') {
    await request('Validation failure', 'POST', { name: '' }, 400);
  } else {
    await request('GET', 'GET', null, 405);
    await request('Empty POST', 'POST', {}, 400);
    await request('Honeypot', 'POST', { website: 'filled' }, 400);
  }
} catch (error) { console.error(`Verification stopped: ${error.message}`); process.exitCode = 1; }

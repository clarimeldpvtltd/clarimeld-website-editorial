import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const messages = {
  method: 'Please use the contact form.',
  field: 'Please check your name, email and message.',
  honeypot: 'Unable to submit.',
  consent: 'Please tick the box so we can reply to you.',
  sent: 'Thank you. Your message has been sent.',
  rate: 'Too many requests. Please try again later or email info@clarimeld.com.',
};
function refuse(reason) { throw new Error(`Refusing: ${reason}`); }

export async function run(args, { siteUrl, isTTY, ask, log }) {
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
  if (!siteUrl) refuse('SITE_URL is required');
  let endpoint;
  try {
    const url = new URL(siteUrl);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.pathname !== '/' || url.search || url.hash) throw new Error();
    endpoint = new URL('/api/contact.php', url);
  } catch { refuse('SITE_URL must be an HTTP(S) site origin'); }

  async function request(label, method, data, expectedStatus, expectedMessage) {
    if (method === 'POST') data = { ...data, consent: 'yes' };
    const response = await fetch(endpoint, { method, redirect: 'manual', headers: { Origin: 'https://clarimeld.com', Accept: 'application/json', ...(data ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}) }, ...(data ? { body: new URLSearchParams(data) } : {}), signal: AbortSignal.timeout(30000) });
    let body;
    try { body = await response.json(); }
    catch {
      log(`${label}: HTTP ${response.status} — non-JSON body`);
      throw new Error('UNKNOWN: non-JSON body; stopped. Check mailbox and rate window before retrying.');
    }
    const message = body && typeof body.message === 'string' ? body.message : undefined;
    log(`${label}: HTTP ${response.status} — ${message === undefined ? 'missing message' : JSON.stringify(message)}`);
    if (response.status === 400 && message === messages.consent) throw new Error('UNKNOWN: server requires consent; script did not send consent=yes');
    if (response.status !== expectedStatus || message !== expectedMessage) throw new Error('UNKNOWN: unexpected status or message; stopped. Check mailbox and rate window before retrying.');
  }

  if (mode === '--rate-test') {
    log(`Plan: up to ${sends} real sends, then one intended 429 request. An incorrect prior count can cause an extra email. Use one IP and obtain Sensei's go.`);
    if (!isTTY) refuse('interactive terminal required');
    if (await ask() !== 'yes') refuse('confirmation was not yes');
    for (let i = 1; i <= sends + 1; i++) {
      const marker = `[QA rate test ${5 - sends + i}/5, Neji]`;
      await request(i <= sends ? `Send ${i}/${sends}` : 'Block probe', 'POST', { name: 'Neji QA', email: 'qa@example.com', interest: 'Other', message: marker }, i <= sends ? 200 : 429, i <= sends ? messages.sent : messages.rate);
    }
  } else if (mode === '--purge-trigger') {
    await request('Validation failure', 'POST', { name: '' }, 400, messages.field);
  } else {
    await request('GET', 'GET', null, 405, messages.method);
    await request('Empty POST', 'POST', {}, 400, messages.field);
    await request('Honeypot', 'POST', { website: 'filled' }, 400, messages.honeypot);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const ask = async () => {
    const prompt = createInterface({ input: stdin, output: stdout });
    try { return await prompt.question('Type yes to proceed: '); } finally { prompt.close(); }
  };
  try { await run(process.argv.slice(2), { siteUrl: process.env.SITE_URL, isTTY: Boolean(stdin.isTTY), ask, log: console.log }); }
  catch (error) { console.error(`Verification stopped: ${error.message.startsWith('Refusing:') || error.message.startsWith('UNKNOWN:') ? error.message : `UNKNOWN: ${error.message}`}`); process.exitCode = 1; }
}

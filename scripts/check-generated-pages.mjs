import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const temp = mkdtempSync(resolve(root, '.generated-check-'));
const files = ['index.html', 'about.html', 'pm-os.html', 'writer-os.html', 'public-os.html', 'suite.html', 'whats-next.html', 'privacy.html', 'terms.html', 'public/404.html'];
try {
  const generated = spawnSync(process.execPath, [resolve(root, 'scripts/generate-pages.mjs'), temp], { stdio: 'inherit' });
  if (generated.status !== 0) throw new Error('Generator failed');
  let drift = false;
  for (const file of files) {
    const actual = resolve(root, file);
    const expected = resolve(temp, file);
    if (!readFileSync(actual).equals(readFileSync(expected))) {
      drift = true;
      const diff = spawnSync('git', ['-c', 'core.autocrlf=false', 'diff', '--no-index', '--', actual, expected], { encoding: 'utf8' });
      if (diff.status !== 1) throw new Error(`Diff failed for ${file}: ${diff.stderr}`);
      console.error(diff.stdout.split('\n').slice(0, 80).join('\n'));
    }
  }
  if (drift) process.exitCode = 1;
  else console.log('Generated pages match.');
} finally {
  rmSync(temp, { recursive: true, force: true });
}

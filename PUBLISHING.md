# Publishing clarimeld.com

How the static marketing site goes from GitHub to the live server, and how to publish a verified build.

The site is static HTML/CSS/JS only. Nothing here deploys the Clarimeld platform.

## Repository and branches

- Repo: [clarimeldpvtltd/clarimeld-website-editorial](https://github.com/clarimeldpvtltd/clarimeld-website-editorial) (GitHub user `clarimeldpvtltd`, not the `Clarimeld-Private-Limited` org). Public. GitHub Pages is off (`has_pages: false`). There is no `CNAME` file and no publish workflow.
- `main` — editorial source.
- `build-output` — force-pushed by the **Build and verify release** GitHub Action. Contains `dist/` (the Vite production build) and `ci-logs/` (including `results.txt` and the SHA-256 manifest `dist-sha256.txt`). This branch is not served live.
- `deploy` — the published tree: flattened `dist/` files at the branch root, plus two server files the build does not produce, `.htaccess` and `robots.txt`. Pushing this branch is what makes the site live.

The Action comment in `.github/workflows/build-release.yml` is accurate: it "publishes the verified output to the `build-output` branch. It deploys nothing."

## What is live today

Checked 28 Nov 2026, 3:48:45 PM IST, after the publish of PRs #3 and #4.

The live site is the verified build of `main` at `aceb683d` (PR #3 PQ-3 PM OS copy fixes, and PR #4 Writer OS / Public OS / Suite labelled `(Vision)`).

| Check | Result |
|---|---|
| `https://clarimeld.com/index.html` SHA-256 | `ab64de15fbc44581d1d60e0a1038f3d91430123aef5174507297ffe49f8c91e9` |
| `https://www.clarimeld.com/index.html` | identical |
| `deploy` commit `7e392cdb69c60a4829b18c998ebb84764b551aba` `index.html` | identical |
| run 46134359129 manifest `./index.html` | identical |
| `pm-os.html` (apex and www) | `59e65291e3abc6f571b2dacb4df3b485628801fad66ec2a3e412aaf7b61cadc3`, matches the same commit and manifest |
| Live `Last-Modified` | 28 Nov 2026 3:47:18 PM IST (`10:17:18 GMT`) |
| `7e392cd` pushed to `origin/deploy` | 28 Nov 2026 3:47:14 PM IST — 4 seconds earlier |
| PR #4 `(Vision)` labels | present on live `pm-os.html`, `writer-os.html`, `public-os.html` and `suite.html` (apex) |

Rollback point for this live tree: `71c29acee555600150885e12870fc4fbf03f55c1` (the previous live publish, PR #2 brand rollout).

## Confirmed publish path

```
main (source)
  -> workflow_dispatch "Build and verify release" on the chosen main SHA
  -> Action runs npm ci, typecheck, vite build, licence check
  -> on completion, Action force-pushes dist/ + ci-logs/ to branch build-output
  -> a person copies the verified dist files onto branch deploy,
     leaving .htaccess and robots.txt unchanged,
     after checking each file against ci-logs/dist-sha256.txt
  -> git push of that deploy commit
  -> Hostinger serves the new files at clarimeld.com / www.clarimeld.com
     (observed delay: 36 seconds on the morning of 28 Nov; 4 seconds on the afternoon publish)
```

Evidence:

1. The only workflow is **Build and verify release**. Triggers: `push` to `release-candidate`, or **Run workflow** (`workflow_dispatch`) from any branch. It uses the built-in `github.token` only. It force-pushes `build-output`. It has no GitHub Pages, FTP, SFTP, rsync, Cloudflare Pages, Netlify, or Hostinger step.
2. Afternoon publish of PRs #3 and #4, all on 28 Nov 2026 IST, from a box clone (not SkullBreaker): `main` was confirmed at `aceb683d`; `clarimeldpvtltd` ran the workflow by hand on `main` at 3:46:05 PM (run [46134359129](https://github.com/clarimeldpvtltd/clarimeld-website-editorial/actions/runs/46134359129), green at 3:46:21 PM); `github-actions[bot]` wrote `build-output` `b54dca0`; a `deploy` commit `7e392cd` was created after every manifest hash matched and `.htaccess` / `robots.txt` were unchanged; `git push origin deploy` fast-forwarded `71c29ac..7e392cd` at 3:47:14 PM; live `Last-Modified` is 3:47:18 PM. Live bytes on both the apex and `www` match that commit and the run manifest. The `(Vision)` labels from PR #4 are on the live pages.
3. The morning publish the same day followed the same path for PR #2 (`e42fbfe`): run [46107139232](https://github.com/clarimeldpvtltd/clarimeld-website-editorial/actions/runs/46107139232) at 9:51:14 AM; `deploy` `71c29ace` at 9:53:56 AM; live `Last-Modified` 9:54:32 AM (36 seconds later).
4. The `deploy` commit message records the method, for example:

   > Deploy: verified build of aceb683d (build-output b54dca0, run 46134359129)
   >
   > Publishes the 26 files from the successful GitHub Actions run … each verified against the run's SHA-256 manifest. `.htaccess` and `robots.txt` are unchanged. Rollback point: `71c29ace`.

5. Live HTTP headers are Hostinger, not GitHub Pages, Vercel, Netlify, or Cloudflare: `platform: hostinger`, `panel: hpanel`, `server: hcdn`, `x-hcdn-request-id`, and no `x-github-request-id` / `cf-ray` / `x-vercel` / `x-nf`. `.htaccess` on `deploy` is labelled "Hostinger (LiteSpeed/Apache)".
6. Public DNS (Cloudflare DNS-over-HTTPS, 28 Nov 2026, about 3:40 PM IST): nameservers `ns1.dns-parking.com` / `ns2.dns-parking.com` (Hostinger). Apex A `88.222.222.228`, `84.32.84.19`. `www` CNAME `www.clarimeld.com.cdn.hstgr.net`.

### What is still unknown

- **The exact Hostinger pull setting.** Two successful publishes on 28 Nov updated the live files 36 seconds and 4 seconds after the `deploy` push. That is the behaviour of a Git auto-deploy (or equivalent webhook) from `clarimeldpvtltd/clarimeld-website-editorial`, branch `deploy`, into the site document root. The GitHub connector cannot list repo webhooks or installed apps, so that setting was not read in GitHub.
- **Which Hostinger account owns the site.** The Hostinger connectors used for this investigation (Shared/Cloud hosting, Agency hosting, domains, DNS) see **no websites, no hosting orders, and no domain portfolio**. Listing DNS for `clarimeld.com` returns `403` / `[DNS:4002] Customer does not own clarimeld.com domain`. That is why hPanel "shows no site for clarimeld.com" on the connected account. The live site is on a **different** Hostinger login. Until that account is connected, auto-deploy settings, the linked repo/branch, and file-manager history cannot be read from here.
- If a `deploy` push ever does not appear live, the fallback is to sign in to the owning Hostinger account and either run its Git deploy or upload the verified `dist/` files. Do not guess the account or change DNS to debug this.

## How to publish a new `main` SHA

Sensei approval is required for any step that can make the public site change. Those steps are marked **[Sensei]**.

Work in a clone on the box, not on SkullBreaker. Example path used on 28 Nov: `/workspace/clarimeld/engineering/website/publish-work`.

### 1. Confirm the source SHA (no approval)

```bash
git fetch origin
git rev-parse origin/main
# proceed only if this is the intended release SHA
```

### 2. Build and verify — does not go live

In the GitHub repo: **Actions → Build and verify release → Run workflow**. Branch: `main` (the intended tip).

Wait until the run is green. Then on `build-output` confirm:

- `ci-logs/results.txt` has `typecheck: success`, `vite build: success`, `licence check: success`
- `ci-logs/environment.txt` has `source branch: main` and `workflow commit:` equal to the intended SHA
- Note the run ID, the new `build-output` SHA, and keep `ci-logs/dist-sha256.txt`

A failed run must not be copied to `deploy`. The Action force-pushes `build-output` even when a check failed; only a green run is a release candidate.

### 3. Copy the verified files onto `deploy` — still not live until the push

In a clean clone of the repo:

```bash
git fetch origin
git checkout deploy
# Leave .htaccess and robots.txt in place. Replace everything else
# with the verified dist tree from build-output:
git rm -rf .
git checkout HEAD -- .htaccess robots.txt
git archive origin/build-output:dist | tar -x -C .
# Verify every built file against the run manifest:
sha256sum -c <(git show origin/build-output:ci-logs/dist-sha256.txt)
# Confirm the two server files were not replaced:
git diff -- .htaccess robots.txt   # must be empty
git add -A
git status   # review; .htaccess and robots.txt must not be in the commit
git commit -m "$(cat <<'MSG'
Deploy: verified build of <source-sha-short> (build-output <build-output-sha-short>, run <run-id>)

Publishes the files from the successful GitHub Actions run
https://github.com/clarimeldpvtltd/clarimeld-website-editorial/actions/runs/<run-id>
(source <full-source-sha>, build-output
<full-build-output-sha>), each verified against the run's
SHA-256 manifest. .htaccess and robots.txt are unchanged. Rollback point:
<current-origin-deploy-sha>.
MSG
)"
```

Fill in the placeholders from step 2. The rollback point is the `deploy` tip before this commit. Do not `git push` yet.

### 4. Push `deploy` — this is what goes live **[Sensei]**

```bash
git push origin deploy
```

This is the step that updates clarimeld.com (4 seconds after `7e392cd`; 36 seconds after `71c29ace`). Do not push without Sensei's go. Do not force-push unless Sensei has approved a recovery that needs it.

### 5. Confirm live, then Growth checks the pages

After about a minute, compare live bytes to the new manifest, on both the apex and `www`:

```bash
curl -sS https://clarimeld.com/index.html | sha256sum
# must match the ./index.html line in ci-logs/dist-sha256.txt
curl -sSI https://clarimeld.com/ | tr -d '\r' | grep -i last-modified
curl -sS https://www.clarimeld.com/index.html | sha256sum
```

Also fetch `pm-os.html`, `writer-os.html`, `public-os.html` and `suite.html`. If the hashes do not match after a few minutes, check Hostinger CDN cache on the owning account before republishing; do not push again as a first resort. On 28 Nov the CDN reported `x-hcdn-cache-status: DYNAMIC` and the new bytes were visible without a purge.

Tell Growth the site is ready to review.

## Rollback **[Sensei]**

The rollback point for the current live tree is `71c29acee555600150885e12870fc4fbf03f55c1`. Prefer a new `deploy` commit that restores those files (keeping `.htaccess` and `robots.txt`) over a force-push, then push. That push also goes live and needs Sensei's go.

## Do not

- Do not treat a merge to `main`, or a green Action run, as a publish. Neither updates the live site.
- Do not run the Action on a branch other than the intended release SHA. Historical publishes used `workflow_dispatch` on the source branch (`main` for both 28 Nov publishes; earlier, `review/approval-paths-value-story` or `release-candidate`).
- Do not overwrite `.htaccess` or `robots.txt` from the Vite build. They are Hostinger/Apache server files and are not in the manifest.
- Do not deploy the platform, change DNS, or sign in to a guessed Hostinger account to "fix" a publish.

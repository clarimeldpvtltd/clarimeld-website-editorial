# Publishing clarimeld.com

How the static marketing site goes from GitHub to the live server, and how to publish a verified build.

The site is static HTML/CSS/JS only. Nothing here deploys the Clarimeld platform.

### Clean routes at an authorized deployment

Review and apply the proposed root rewrite rules from `deploy/root.htaccess.proposed` to the deploy-only root `.htaccess`, preserving the existing headers, API lockdown and ErrorDocument. The internal rewrites use `[L]` with `THE_REQUEST` guards for external redirects. Run `npm run check:routes` before handoff and verify redirects and 404 on the deployed host. `/terms` internally serves the built `terms.html`; verify both clean and .html routes after an authorized deployment.

If the deploy slips past 30 Nov 2026, update scripts/terms-body.html line 4 and the privacy 'Last updated' line to the actual deploy date before building.

## Repository and branches

- Repo: [clarimeldpvtltd/clarimeld-website-editorial](https://github.com/clarimeldpvtltd/clarimeld-website-editorial) (GitHub user `clarimeldpvtltd`, not the `Clarimeld-Private-Limited` org). Public. GitHub Pages is off (`has_pages: false`). There is no `CNAME` file and no publish workflow.
- `main` — editorial source.
- `build-output` — force-pushed by the **Build and verify release** GitHub Action. Contains `dist/` (the Vite production build) and `ci-logs/` (including `results.txt` and the SHA-256 manifest `dist-sha256.txt`). This branch is not served live.
- `deploy` — the published tree: flattened `dist/` files at the branch root, plus two server files the build does not produce, `.htaccess` and `robots.txt`. Pushing this branch is what makes the site live.

The Action comment in `.github/workflows/build-release.yml` is accurate: it "publishes the verified output to the `build-output` branch. It deploys nothing."

## What is live today

Re-checked 29 Nov 2026, 7:03 PM IST. This file was first added on `main` by PR #5 (`a1f27150`, 28 Nov 2026, 3:53 PM IST). The facts below replace the previous “live today” snapshot, which described the 3:47 PM IST publish of PRs #3 and #4.

The live site is the verified build of `main` at `77f4fe8ea598f049aca0b005811a5739f4f13678` (PR #6, leftover PQ-3 wording on `suite.html`).

`deploy` commit: `14723fe2e6d9f746b1d2798a17badf96f220fab9` (“Deploy: verified build of 77f4fe8e (build-output 9fb7cd4, run 46135620562)”), pushed 28 Nov 2026, 4:03:04 PM IST. Live `Last-Modified` is 28 Nov 2026, 4:03:22 PM IST (`Sat, 28 Nov 2026 10:33:22 GMT`).

| Check | Result |
|---|---|
| `https://clarimeld.com/suite.html` SHA-256 | `ab991c75e07be2be437b8e3541d5d1c7bdc5b88c6370fb8cd9a7984618efa488` |
| `deploy` `14723fe` `suite.html` | identical |
| Previous publish `7e392cd` `suite.html` | different (`d70fc4a4976dcb14127461c929c46d0d3d48c436f2253c24bb38caf3127042f5`) |
| `https://clarimeld.com/index.html` and `https://www.clarimeld.com/index.html` SHA-256 | `ab64de15fbc44581d1d60e0a1038f3d91430123aef5174507297ffe49f8c91e9` (unchanged from the 3:47 PM IST publish; PR #6 did not change `index.html`) |
| `pm-os.html` (apex) | `59e65291e3abc6f571b2dacb4df3b485628801fad66ec2a3e412aaf7b61cadc3` (also unchanged; PR #6 was `suite.html` only) |
| PR #4 `(Vision)` labels | still present on the live product pages |
| PR #7 (`ce3bc09d97cd29a602d6fec2cea0043427f4d1a0`, 29 Nov 2026, 7:00 PM IST) | merged to `main`, **not deployed**. Live `/site.webmanifest` still has the pre-PR #7 description and is served as `content-type: text/plain` |

Rollback point for this live tree: `7e392cdb69c60a4829b18c998ebb84764b551aba` (the previous live publish, PRs #3 and #4).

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

This is the step that updates clarimeld.com (observed delays on 28 Nov: 18 seconds after `14723fe`, 4 seconds after `7e392cd`, 36 seconds after `71c29ace`). Do not push without Sensei's go. Do not force-push unless Sensei has approved a recovery that needs it.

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

The rollback point for the current live tree is `7e392cdb69c60a4829b18c998ebb84764b551aba`. Prefer a new `deploy` commit that restores those files (keeping `.htaccess` and `robots.txt`) over a force-push, then push. That push also goes live and needs Sensei's go. PR #7 is on `main` and is not live; rolling back the current `14723fe` tree does not involve PR #7.

## Monitoring

The live security headers workflow runs daily and can be started manually. It uses read-only GET requests and is non-blocking. A red run can mean live headers have drifted; inspect its summary and check the CDN/edge. The deploy push trigger requires the workflow file on the deploy branch, so it will not run on deploy pushes until that separate prerequisite is met.

## Do not

- Do not treat a merge to `main`, or a green Action run, as a publish. Neither updates the live site.
- Do not run the Action on a branch other than the intended release SHA. Historical publishes used `workflow_dispatch` on the source branch (`main` for both 28 Nov publishes; earlier, `review/approval-paths-value-story` or `release-candidate`).
- Do not overwrite `.htaccess` or `robots.txt` from the Vite build. They are Hostinger/Apache server files and are not in the manifest.
- `api/.htaccess` is different: it comes from `public/api/.htaccess`, ships in the build (`dist/api/.htaccess`, in the manifest) and is copied to `deploy` with the other built files. It denies everything under `/api/` except `contact.php`. Only the root `.htaccess` stays a deploy-branch file.
- Do not deploy the platform, change DNS, or sign in to a guessed Hostinger account to "fix" a publish.

## WEB-8 contact form setup (before authorized deployment)

The form requires PHP 8.0 or later with OpenSSL and outbound SMTP access. The built `dist/api/` includes PHPMailer 7.2.0. Copy `contact-mail.example.php` to `~/clarimeld-config/contact-mail.php` outside all webroots. The SMTP username, From and To address defaults to `info@clarimeld.com`; other address values are rejected. The PHP worker accepts the following environment variables (the app-password variable is required unless `smtp_app_password` is set in the config file; the others have defaults): `CONTACT_SMTP_HOST`, `CONTACT_SMTP_PORT`, `CONTACT_SMTP_ENCRYPTION`, `CONTACT_SMTP_USERNAME`, `CLARIMELD_SMTP_APP_PASSWORD`, `CONTACT_SMTP_FROM`, and `CONTACT_SMTP_TO`. The SMTP app password is read from `CLARIMELD_SMTP_APP_PASSWORD` first. Only when that variable is unset, empty or whitespace-only does `contact.php` fall back to the `smtp_app_password` key in `~/clarimeld-config/contact-mail.php` (shared hosting cannot always pass environment variables to PHP). The chosen value is trimmed. If both are set, the environment variable wins, so a stale or wrong value left in the hosting environment overrides the file. If neither is set, the form answers 503 and shows info@clarimeld.com. The value is never logged or returned. Never commit a real value; the example file holds an empty placeholder. Set the directory permissions to 700 and the config to 600. Create `~/clarimeld-config/contact-rate` with permissions 700, writable by PHP. The rate limiter stores one hashed-IP file per visitor there; `contact.php` deletes those files once they are older than 24 hours, checking at most once a day (marker file `.purge-marker`), so no cron job is needed. Ensure PHP's HOME resolves to the actual hosting-user home and that these locations are outside every webroot and inaccessible over HTTP. Do not place credentials in Git or build output.

Once separately authorized to deploy, confirm Hostinger supports PHP, outbound SMTP, and passing the environment to PHP, then submit a real form and verify inbox delivery, Reply-To, and visible success. Test missing configuration and errors in an isolated environment and confirm the fallback address appears. PHP uses REMOTE_ADDR for rate limiting; verify the CDN supplies each visitor's real IP to PHP before release, since an edge IP could otherwise share a limit among visitors. No live submission or delivery is established by local tests.

HTTP WEB-8: the earlier Pingora HTTP 500 on `http://` came from the build box's egress proxy, not the live site (QA finding recorded in PR #10 and in the QA re-verify at `0e3ad5f5`). No repository redirect change is needed. In the 19:30 IST probe, both HTTP hosts returned 301 and led to the HTTPS apex (200). Probes for this check must run from outside the build box, because the box's egress proxy can return its own 500.

### 404 server configuration

The header block uses `Header unset` because LiteSpeed does not parse `onsuccess`; after deploy, run the live security-header checker and confirm there is no junk header.

At the next authorized deploy, append exactly `ErrorDocument 404 /404.html` and replace the `mod_headers` block in the deploy branch's site-root `.htaccess` as a reviewed deploy-commit change. The outside-box HTTP-to-HTTPS precondition was confirmed for both hosts on 30 Nov 2026 at 00:17:16 IST; recheck if the hosting configuration changes. The headers apply to API responses too; the separate `api/.htaccess` deny rules remain unchanged. After deployment, run `SITE_URL=https://clarimeld.com npm run check:security-headers` from a suitable shell. Review `deploy/root.htaccess.proposed` against the then-current deploy root first. The build does not supply this root file because publishing retains the deploy branch's server configuration; do not put it in `public/`. Roll back to the previous deploy commit if needed.

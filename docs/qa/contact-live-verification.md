# Contact live verification — sheet 29 §6

Neji executes this plan only after Sensei explicitly approves the live requests and mailbox cleanup. The script makes real HTTP requests; even its no-mail modes can run the server's daily purge. Do not use the sending mode without approval, a known count and a stable egress IP. Record all times in IST and the deployed revision.

## What the code establishes

At main `20a91c0`, the handler checks method, origin, honeypot, fields and configuration before the limiter. `Pilot` is mapped to an empty interest. Rejected requests at those earlier checks do not consume a rate slot. An allowed limiter call immediately invokes the sender; a sender failure can consume a slot without producing mail, so count **allowed attempts**, not just delivered messages. There is no request that deliberately consumes an allowed slot without invoking the sender. The rate file retains timestamps strictly newer than one hour; each IP has its own window.

The script includes `consent=yes` in every POST, so it is compatible with the pre-#17 handler and the proposed #17 consent-first handler. Neji's rate test is planned before #17 deploys. If the server returns the consent-required message, the script stops with UNKNOWN; investigate before retrying.

The sender hard-codes the subject `Website contact`; the form cannot set a subject. Each test body contains `[QA rate test n/5, Neji]` (the probe has `6/5` if it unexpectedly sends). Filter by the fixed subject and body marker. A subject marker would require a production code change and is not available here.

## Preconditions and no-mail checks

1. Confirm deployed revision and approval. Before counting K, establish with server-side evidence that the endpoint sees the client IP in REMOTE_ADDR, rather than a shared CDN egress IP. If this is unknown, the rate result is UNKNOWN. Run every step from one machine on one stable network connection, and confirm that no other traffic from that IP will use the form during the test. Unknown traffic or sender failures make the count uncertain. G3 at 29 Nov 23:52:40 IST counts as one only while it is within the same rolling hour on the same IP and was an allowed attempt. Do not assume it is still in the window.
2. From the checked-out branch, with Node installed, set the target in PowerShell:

   ```powershell
   $env:SITE_URL = 'https://clarimeld.com'
   npm run verify:contact-live -- --preflight
   ```

   Expect GET 405 with “Please use the contact form.”, empty POST 400 with “Please check your name, email and message.”, and honeypot POST 400 with “Unable to submit.” These do not invoke mail or the limiter, but can trigger the daily purge. The script prints status and JSON message, stopping at the first mismatch.

## Sixth-send block

Within one rolling hour on one IP, determine the number `K` of **all** allowed attempts already in the window, including G3 if still eligible and any attempts where sending failed. Set `N = 5 - K`. If K is unknown, wait until a quiet full hour has elapsed and use N=5. If K=5 use N=0. Each of N allowed attempts invokes real mail; the following probe should return 429 and send no mail. The first five timestamps must still be within one hour at the probe; otherwise the result is invalid. Do not run parallel requests.

```powershell
npm run verify:contact-live -- --rate-test --sends N --confirm-sensei-go
```

Replace `N` with 0–5. Read the printed plan, then type `yes` interactively only after Sensei's go. Each allowed response must be 200 with “Thank you. Your message has been sent.”; the probe must be 429 with “Too many requests. Please try again later or email info@clarimeld.com.” The script stops on the first unexpected status or message. An incorrect count or a rolling-window expiry may cause the intended probe to send an additional email; stop and reconcile the mailbox and window rather than retrying blindly. Record timestamps, statuses and messages, IP identity without publishing it, K, N, and mailbox evidence. Filter `Website contact` for the body marker and, with Sensei's approval, clean up only the identified QA messages under mailbox policy. G3 lacks this marker; handle it separately if authorized.

## Daily purge

**With Sensei-granted SSH or File Manager read access:** At T0 list the directory and preserve the filename and full mtime metadata (do not open file contents):

```sh
ls -la --time-style=full-iso ~/clarimeld-config/contact-rate/
```

File Manager may be used if it exposes equivalent full timestamps and hidden files. After T0 + 24 hours and more than 24 hours after the marker's recorded mtime, with approval run:

```powershell
npm run verify:contact-live -- --purge-trigger
```

Expect 400 with “Please check your name, email and message.” and no mail. Re-list immediately with the same command and compare. The endpoint calls purge before validation. Eligible regular files have names matching `^[0-9a-f]{64}\.json$`, are not symlinks and have mtime strictly older than 24 hours at the trigger. An unchanged, eligible file should be gone and `.purge-marker` should have advanced. Files modified after T0 may no longer be eligible; do not infer failure from those. No eligible file means deletion is unproven. The marker can advance even if a later scan or deletion fails; marker advancement alone is insufficient proof of deletion.

**Without server access:** purge cannot be observed over HTTP. The one-hour filter hides old entries, so a 429 test cannot prove deletion. Record UNKNOWN and request read access; do not create or age server files for this test.

## Sheet 29 §6 result

- **Response UNKNOWN:** any unexpected status or message, missing message, invalid JSON, non-JSON body, or request error stops the run and is UNKNOWN, even when the status matches. Do not infer a product FAIL from an unverified response; reconcile the mailbox and investigate before any retry.
- **Rate PASS:** five known allowed attempts from the verified client IP remain in the rolling window, each required response has the exact status and message above, the next request returns the exact 429 response, and mailbox evidence shows no message from the probe. If count, IP, timing, configuration or mailbox evidence is uncertain, record UNKNOWN. Independently verified evidence that a sixth allowed message was sent within a valid window is FAIL.
- **Purge PASS:** the validation request returns the exact 400 response, the marker advances and at least one unchanged eligible file disappears, with before/after metadata and timing. An eligible unchanged file remaining after a valid trigger is FAIL. Missing access, no eligible file, ambiguous concurrent activity or insufficient timestamps is UNKNOWN. A 400 by itself proves no purge.
- Record evidence, exact deployment revision, approval and any discrepancies in sheet 29 §6; do not mark either check PASS from source inspection alone.

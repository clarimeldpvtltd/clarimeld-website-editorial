# Analytics and Search Console (free only)

Clarimeld uses free tools only. Do not start trials, paid add-ons or paid plans.

## Google Analytics 4

1. In Google Analytics, signed in as `superadmin@clarimeld.com`, create/select the Clarimeld account and a GA4 property for `clarimeld.com` (free tier; decline upsells).
2. Add a Web data stream for `https://clarimeld.com` and copy the Measurement ID (`G-...`).
3. Replace `REPLACE_WITH_OWNER_ANALYTICS_ID` in `src/redesign.ts` with that ID, then build, verify and publish using `PUBLISHING.md`.
4. The site loads GA4 only after a visitor accepts the analytics consent banner. Events already wired: CTA clicks, waitlist clicks, conversion intent, scroll depth, section views, blocked contact attempts and successful contact submissions. Event parameters must never contain names, email addresses, company names, roles, tools or message text.
5. Verify in GA4 Realtime/DebugView after accepting consent on the live site.

## Google Search Console

1. In Search Console, signed in as `superadmin@clarimeld.com`, add a Domain property for `clarimeld.com` (free).
2. Add the Google TXT verification record in Hostinger DNS for `clarimeld.com`, wait for propagation, then verify. Do not change existing MX/SPF/DKIM/DMARC records.
3. Submit `https://clarimeld.com/sitemap.xml`.
4. Check Pages/indexing and HTTPS reports; record any errors before changing URLs.
5. Link the Search Console property to the GA4 property if Google offers the free integration.

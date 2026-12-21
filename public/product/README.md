# PM OS product screenshots

Screenshots of PM OS in a fictional demo workspace (invented companies such as
Acme and GrowthCo, invented figures, "Demo PM"). They are not customers,
results or endorsements, and are labelled as fictional demo data wherever
they appear on the site.

Each `.svg` is a thin wrapper embedding an optimized 1920x1080 WebP
(quality 80, roughly 40-70 KB) as a data URI. The wrapper keeps the asset a
UTF-8 text file so it can travel through the same snapshot-push publishing
flow as the rest of the site (see PUBLISHING.md), which cannot push binary
files. To regenerate: resize the source PNG to 1920 wide, encode WebP
quality 80, base64-embed it in an `<image>` element as in the existing files.

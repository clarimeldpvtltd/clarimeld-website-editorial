# Markdown release verification

The build emits llms.txt and a Markdown twin for each canonical HTML page. The normal deploy copies those files from verified build output. For the authorized release, review deploy/root.htaccess.proposed against the current deploy root and include the Markdown MIME, headers, and rewrite changes in the same deploy commit.

Run `node scripts/check-markdown-http.mjs http://127.0.0.1:PORT` against a local Apache preview with the proposed root configuration. The script covers the public route map, direct twins, both response formats, cache revalidation, the homepage Link header, redirects, the existing custom 404 and the contact directory rules.

After authorized publishing, verify the exact HTML and Markdown URLs at the Hostinger edge. Request the same canonical page with HTML first and Markdown second, then in reverse order. Check status, Content-Type, Vary, and the response body on each request. Confirm that the existing security headers and custom 404 still apply.

- [llms.txt format](https://llmstxt.org/)
- [RFC 8288 Link header](https://www.rfc-editor.org/rfc/rfc8288)
- [RFC 9110 Accept and Vary](https://www.rfc-editor.org/rfc/rfc9110.html#section-12.5)
- [Apache rewrite directives](https://httpd.apache.org/docs/2.4/mod/mod_rewrite.html)

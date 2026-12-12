import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { decodeHTMLAttribute, escapeUTF8 } from 'entities';

const site = 'https://clarimeld.com';
const datePattern = /^\d{4}-\d{2}-\d{2}$/;

export function sitemap(root) {
  return {
    name: 'clarimeld-sitemap',
    apply: 'build',
    enforce: 'post',
    generateBundle: {
      order: 'post',
      handler(_options, bundle) {
        const entries = [];
        for (const asset of Object.values(bundle)) {
          if (asset.type !== 'asset' || !asset.fileName.endsWith('.html')) continue;
          const html = String(asset.source);
          const href = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
          const canonical = href && new URL(decodeHTMLAttribute(href));
          if (!canonical || canonical.origin !== site) {
            this.error(`Missing Clarimeld canonical URL in ${asset.fileName}`);
          }
          const date = execFileSync('git', ['log', '-1', '--format=%cs', '--', asset.fileName], {
            cwd: root,
            encoding: 'utf8',
          }).trim();
          if (!datePattern.test(date)) {
            this.error(`No Git commit date for ${asset.fileName}. Check out the source with full history.`);
          }
          const url = escapeUTF8(canonical.href);
          entries.push(`  <url><loc>${url}</loc><lastmod>${date}</lastmod></url>`);
        }
        if (!entries.length) this.error('No HTML pages found for the sitemap');
        this.emitFile({
          type: 'asset',
          fileName: 'sitemap.xml',
          source: readFileSync(new URL('./sitemap-template.xml', import.meta.url), 'utf8')
            .replace('{{URLS}}', () => entries.sort().join('\n')),
        });
      },
    },
  };
}

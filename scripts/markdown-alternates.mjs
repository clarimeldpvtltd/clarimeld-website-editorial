import Turndown from 'turndown';

const site = 'https://clarimeld.com';
const cleanRoutes = new Set(['/index.html', '/about.html', '/pm-os.html', '/writer-os.html', '/public-os.html', '/suite.html', '/whats-next.html', '/privacy.html', '/terms.html', '/product-decision-tracking.html', '/prd-scope-template.html']);
const groups = [
  ['Products', ['/pm-os', '/writer-os', '/public-os', '/suite', '/whats-next']],
  ['Resources', ['/product-decision-tracking', '/prd-scope-template']],
  ['Company', ['/', '/about']],
  ['Optional', ['/privacy', '/terms']],
];

function markdownConverter(base) {
  const converter = new Turndown({ headingStyle: 'atx', bulletListMarker: '-' });
  converter.addRule('omitInterface', {
    filter: node => ['BUTTON', 'FORM', 'INPUT', 'SCRIPT', 'STYLE', 'SVG'].includes(node.nodeName)
      || node.getAttribute('role') === 'img'
      || node.getAttribute('aria-hidden') === 'true'
      || node.classList.contains('sr-only'),
    replacement: () => '',
  });
  converter.addRule('separateBoldLabel', {
    filter: node => ['STRONG', 'B'].includes(node.nodeName) && node.nextSibling?.nodeType === 1,
    replacement: content => '**' + content + '** ',
  });
  converter.addRule('resolveLink', {
    filter: node => node.nodeName === 'A' && node.hasAttribute('href'),
    replacement: (content, node) => {
      const url = new URL(node.getAttribute('href'), base);
      if (url.origin === site && cleanRoutes.has(url.pathname)) url.pathname = url.pathname === '/index.html' ? '/' : url.pathname.slice(0, -5);
      return content ? '[' + content + '](' + url.href.replaceAll('(', '%28').replaceAll(')', '%29') + ')' : '';
    },
  });
  return converter;
}

export function markdownAlternates() {
  return {
    name: 'clarimeld-markdown-alternates',
    apply: 'build',
    enforce: 'post',
    generateBundle: {
      order: 'post',
      handler(_options, bundle) {
        const pages = new Map();
        for (const file of Object.values(bundle)) {
          if (file.type !== 'asset' || !file.fileName.endsWith('.html')) continue;
          const html = String(file.source);
          const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
          const title = html.match(/<title>([^<]+)<\/title>/)?.[1]?.replace(/ \| Clarimeld$/, '');
          const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1];
          if (!canonical || !title || !main) this.error('Missing page metadata or main content in ' + file.fileName);
          const url = new URL(canonical);
          if (url.origin !== site) this.error('Unexpected canonical URL ' + canonical);
          const fileName = file.fileName.replace(/\.html$/, '.md');
          const markdown = markdownConverter(url).turndown(main).trim();
          const contact = /<form\b[^>]*class="contact-form"/.test(main)
            ? '\n\n[Contact Clarimeld](' + site + '/#contact) · [info@clarimeld.com](mailto:info@clarimeld.com)'
            : '';
          this.emitFile({ type: 'asset', fileName, source: markdown + contact + '\n' });
          pages.set(url.pathname, { title, url: url.href, markdown: new URL('/' + fileName, site).href });
        }

        const index = [
          '# Clarimeld', '',
          '> Clarimeld builds product life-cycle software for SaaS companies. PM OS demos are now open. Writer OS, Public OS, Suite and Connector are coming soon.', '',
          'Contact: [info@clarimeld.com](mailto:info@clarimeld.com) or [use the contact form](https://clarimeld.com/#contact).',
        ];
        for (const [heading, routes] of groups) {
          const entries = routes.map(route => pages.get(route)).filter(Boolean);
          if (entries.length === 0) continue;
          index.push('', '## ' + heading, '');
          for (const page of entries) {
            index.push('- [' + page.title + '](' + page.markdown + '): [HTML page](' + page.url + ')');
          }
        }
        this.emitFile({ type: 'asset', fileName: 'llms.txt', source: index.join('\n') + '\n' });
      },
    },
  };
}

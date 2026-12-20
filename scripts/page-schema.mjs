const site = 'https://clarimeld.com';
const organization = {
  '@type': 'Organization',
  '@id': site + '/#organization',
  name: 'Clarimeld',
  alternateName: 'Clarimeld Private Limited',
  legalName: 'Clarimeld Private Limited',
  url: site + '/',
  logo: site + '/brand/clarimeld-logo-512.png',
  email: 'info@clarimeld.com',
  contactPoint: { '@type': 'ContactPoint', email: 'info@clarimeld.com' },
  foundingDate: '2026-07-20',
  address: {
    '@type': 'PostalAddress',
    addressLocality: 'Bengaluru',
    addressRegion: 'Karnataka',
    addressCountry: 'IN',
  },
  sameAs: ['https://www.linkedin.com/company/clarimeld-pvt-ltd/', 'https://x.com/clarimeldpvtltd', 'https://www.producthunt.com/@super_admin8'],
};

export function pageSchema({ title, description, path, product, breadcrumb }) {
  const url = site + path;
  const about = path === '/about.html';
  const page = {
    '@type': about ? ['WebPage', 'AboutPage'] : 'WebPage',
    '@id': url + '#webpage',
    url,
    name: title,
    description,
    publisher: { '@id': organization['@id'] },
  };
  const graph = [page, organization];
  if (about || path === '/') page.mainEntity = { '@id': organization['@id'] };
  if (product) {
    const app = {
      '@type': 'SoftwareApplication',
      '@id': url + '#application',
      name: product.name,
      description: product.description,
      url,
      publisher: { '@id': organization['@id'] },
    };
    page.mainEntity = { '@id': app['@id'] };
    graph.push(app);
  }
  if (breadcrumb) {
    const list = {
      '@type': 'BreadcrumbList',
      '@id': url + '#breadcrumb',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Clarimeld',
  alternateName: 'Clarimeld Private Limited', item: site + '/' },
        { '@type': 'ListItem', position: 2, name: breadcrumb, item: url },
      ],
    };
    page.breadcrumb = { '@id': list['@id'] };
    graph.push(list);
  }

  const json = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replaceAll('<', '\\u003c');
  return '<script type="application/ld+json">' + json + '</script>';
}

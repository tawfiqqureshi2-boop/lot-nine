import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SITE, formatPrice, getCategorySlug } from '../src/config/site.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const productsPath = path.join(rootDir, 'src', 'data', 'products.json');
const products = JSON.parse(fs.readFileSync(productsPath, 'utf-8'));

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildProductHtml(product) {
  const defaultColor = product.colors[0];
  const fullName = `${product.name}, ${defaultColor.name}`;
  const title = `${fullName} — ${SITE.BRAND_NAME}`;
  const canonical = `${SITE.SITE_URL}/products/${product.slug}/`;
  const ogImage = `${SITE.SITE_URL}${defaultColor.images[0].basePath}.jpg`;
  const catSlug = getCategorySlug(product.category);
  const totalStock = product.colors.reduce(
    (sum, c) => sum + c.sizes.reduce((s, sz) => s + Number(sz.stock || 0), 0),
    0
  );

  const productLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: fullName,
    description: product.description,
    sku: product.id,
    brand: {
      '@type': 'Brand',
      name: SITE.BRAND_NAME
    },
    image: ogImage,
    offers: {
      '@type': 'Offer',
      url: canonical,
      priceCurrency: SITE.CURRENCY,
      price: String(product.price),
      availability: totalStock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock'
    },
    aggregateRating: {
      '@type': 'AggregateRating',
      ratingValue: String(product.rating),
      reviewCount: String(product.reviewCount)
    }
  };

  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE.SITE_URL}/` },
      { '@type': 'ListItem', position: 2, name: 'Shop', item: `${SITE.SITE_URL}/shop/` },
      { '@type': 'ListItem', position: 3, name: product.category, item: `${SITE.SITE_URL}/collections/${catSlug}/` },
      { '@type': 'ListItem', position: 4, name: product.name, item: canonical }
    ]
  };

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
  <meta name="theme-color" content="#F6F5F1">
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(`${fullName}. ${product.descriptor}. ${product.description}`)}">
  <link rel="canonical" href="${escapeHtml(canonical)}">
  <meta property="og:title" content="${escapeHtml(title)}">
  <meta property="og:description" content="${escapeHtml(`${product.descriptor}. ${formatPrice(product.price)}.`)}">
  <meta property="og:type" content="product">
  <meta property="og:url" content="${escapeHtml(canonical)}">
  <meta property="og:image" content="${escapeHtml(ogImage)}">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Bitter:wght@500;600;700&family=Mulish:wght@400;500;600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/src/styles/tokens.css">
  <link rel="stylesheet" href="/src/styles/base.css">
  <link rel="stylesheet" href="/src/styles/layout.css">
  <link rel="stylesheet" href="/src/styles/shop.css">
  <link rel="stylesheet" href="/src/styles/product.css">
  <script type="application/ld+json">${JSON.stringify(productLd)}</script>
  <script type="application/ld+json">${JSON.stringify(breadcrumbLd)}</script>
</head>
<body>
  <div id="site-header-mount"></div>

  <main id="main-content">
    <div id="pdp-root" data-slug="${escapeHtml(product.slug)}">
      <div class="container pdp-page">
        <h1 class="reveal-heading">${escapeHtml(fullName)}</h1>
        <p>${escapeHtml(product.descriptor)} · ${escapeHtml(formatPrice(product.price))}</p>
      </div>
    </div>
  </main>

  <div id="site-footer-mount"></div>
  <script type="module" src="/src/pages/product.js"></script>
</body>
</html>
`;
}

function buildCollectionHtml(col) {
  const title = `${col.name} — ${SITE.BRAND_NAME}`;
  const canonical = `${SITE.SITE_URL}/collections/${col.slug}/`;
  const matchingCount = products.filter((p) =>
    col.filterType === 'season' ? p.season === col.filterValue : p.category === col.filterValue
  ).length;
  const ogImage = `${SITE.SITE_URL}${col.image}.jpg`;

  const collectionLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: col.name,
    description: col.description,
    url: canonical
  };

  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE.SITE_URL}/` },
      { '@type': 'ListItem', position: 2, name: 'Shop', item: `${SITE.SITE_URL}/shop/` },
      { '@type': 'ListItem', position: 3, name: col.name, item: canonical }
    ]
  };

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
  <meta name="theme-color" content="#F6F5F1">
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(col.description)}">
  <link rel="canonical" href="${escapeHtml(canonical)}">
  <meta property="og:title" content="${escapeHtml(title)}">
  <meta property="og:description" content="${escapeHtml(col.description)}">
  <meta property="og:type" content="website">
  <meta property="og:url" content="${escapeHtml(canonical)}">
  <meta property="og:image" content="${escapeHtml(ogImage)}">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Bitter:wght@500;600;700&family=Mulish:wght@400;500;600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/src/styles/tokens.css">
  <link rel="stylesheet" href="/src/styles/base.css">
  <link rel="stylesheet" href="/src/styles/layout.css">
  <link rel="stylesheet" href="/src/styles/category-menu.css">
  <link rel="stylesheet" href="/src/styles/shop.css">
  <script type="application/ld+json">${JSON.stringify(collectionLd)}</script>
  <script type="application/ld+json">${JSON.stringify(breadcrumbLd)}</script>
</head>
<body>
  <div id="site-header-mount"></div>

  <main
    id="main-content"
    data-catalog-root
    data-collection-slug="${escapeHtml(col.slug)}"
    data-filter-type="${escapeHtml(col.filterType)}"
    data-filter-value="${escapeHtml(col.filterValue)}"
  >
    <section id="category-menu-mount" class="cat-menu-section" aria-label="Denim categories"></section>

    <section class="catalog-header">
      <div class="container">
        <nav class="breadcrumb" aria-label="Breadcrumb">
          <a href="/">Home</a>
          <span aria-hidden="true">/</span>
          <a href="/shop/">Shop</a>
          <span aria-hidden="true">/</span>
          <span aria-current="page">${escapeHtml(col.name)}</span>
        </nav>
        <div class="catalog-header-row">
          <div>
            <h1 class="reveal-heading">${escapeHtml(col.name)}</h1>
            <p class="catalog-header-sub">${escapeHtml(col.description)}</p>
          </div>
        </div>
      </div>
    </section>

    <div id="shop-toolbar-section" class="shop-toolbar-bar">
      <div class="container">
        <div class="shop-toolbar-row">
          <div class="toolbar-left-group">
            <button type="button" class="filter-toggle-btn" id="filter-toggle-btn" aria-expanded="false" aria-controls="filters-sidebar">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true">
                <path d="M4 6h16M7 12h10M10 18h4"/>
              </svg>
              <span id="filter-toggle-label">Filters</span>
            </button>
            <span class="result-count" id="shop-result-count" aria-live="polite">${matchingCount} ${matchingCount === 1 ? 'item' : 'items'}</span>
            <span class="toolbar-vat-note">Incl. VAT</span>
          </div>

          <div class="toolbar-right-group">
            <div id="shop-sort-mount"></div>
          </div>
        </div>
      </div>
    </div>

    <div class="container">
      <div id="active-chips-bar" class="active-chips-bar" hidden aria-label="Active filters"></div>

      <div id="shop-layout" class="shop-layout">
        <aside id="filters-sidebar" class="filters-sidebar" aria-label="Product filters"></aside>

        <div>
          <div id="shop-product-grid" class="product-grid"></div>
          <div id="shop-pagination" class="shop-pagination"></div>
        </div>
      </div>
    </div>
  </main>

  <div id="filter-sheet-backdrop" class="filter-sheet-backdrop" hidden></div>
  <div id="filter-sheet" class="filter-sheet" role="dialog" aria-modal="true" aria-labelledby="filter-sheet-title" hidden>
    <div class="drawer-header">
      <h2 id="filter-sheet-title">Filters</h2>
      <button type="button" class="drawer-close-btn" id="filter-sheet-close" aria-label="Close filters">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true">
          <path d="M18 6L6 18M6 6l12 12"/>
        </svg>
      </button>
    </div>
    <div id="filter-sheet-body" class="filter-sheet-body"></div>
    <div class="filter-sheet-footer">
      <button type="button" class="clear-all-link" id="filter-sheet-clear">Clear all</button>
      <button type="button" class="btn" id="filter-sheet-apply">Apply</button>
    </div>
  </div>

  <div id="site-footer-mount"></div>
  <script type="module" src="/src/pages/shop.js"></script>
</body>
</html>
`;
}

// Generate /products/<slug>/index.html for every product
const productsDir = path.join(rootDir, 'products');
fs.mkdirSync(productsDir, { recursive: true });

for (const product of products) {
  const dir = path.join(productsDir, product.slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), buildProductHtml(product));
}

// Generate /collections/<slug>/index.html for every category & seasonal collection
const collectionsDir = path.join(rootDir, 'collections');
fs.mkdirSync(collectionsDir, { recursive: true });

for (const col of SITE.COLLECTIONS) {
  const dir = path.join(collectionsDir, col.slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), buildCollectionHtml(col));
}

// Generate /public/sitemap.xml & /public/robots.txt
const publicDir = path.join(rootDir, 'public');
fs.mkdirSync(publicDir, { recursive: true });

const staticRoutes = [
  '/',
  '/shop/',
  '/cart/',
  '/checkout/',
  '/wishlist/',
  '/size-guide/',
  '/shipping-returns/',
  '/about/',
  '/contact/'
];

const allRoutes = [
  ...staticRoutes,
  ...SITE.COLLECTIONS.map((c) => `/collections/${c.slug}/`),
  ...products.map((p) => `/products/${p.slug}/`)
];

const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${allRoutes.map((route) => `  <url><loc>${SITE.SITE_URL}${route}</loc></url>`).join('\n')}
</urlset>
`;

const robotsTxt = `User-agent: *
Allow: /
Disallow: /checkout/confirmation/

Sitemap: ${SITE.SITE_URL}/sitemap.xml
`;

fs.writeFileSync(path.join(publicDir, 'sitemap.xml'), sitemapXml);
fs.writeFileSync(path.join(publicDir, 'robots.txt'), robotsTxt);

console.log(`Generated ${products.length} product pages, ${SITE.COLLECTIONS.length} collection pages, sitemap.xml, and robots.txt.`);

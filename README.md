# Lot Nine — Multipage Denim Store

Static-first, mobile-first multipage denim storefront built with Vite, vanilla JavaScript modules, and modular CSS custom properties.

## Site Map

- `/` — Home page (hero, category menu, New arrivals row, "How our denim ages" comparison slider, Best sellers row, text customer reviews, footer)
- `/shop/` — Full filterable denim catalog (all products, filters, sort, URL state, pagination)
- `/collections/<slug>/` — Build-time generated category & seasonal collection pages (`summer`, `winter`, `jeans`, `jackets-coats`, `shirts`, `shorts`, `skirts`, `dresses-overalls`, `bags`, `hats-scarves`, `belts-small-goods`)
- `/products/<slug>/` — Build-time generated product detail pages with Product & BreadcrumbList JSON-LD
- `/cart/`, `/checkout/`, `/checkout/confirmation/`, `/wishlist/`, `/size-guide/`, `/shipping-returns/`, `/about/`, `/contact/`, `/404.html`

## Quick Start

1. Install dependencies:
   ```sh
   npm install
   ```
2. Start development server (automatically generates all 36 product pages, 11 collection pages, `sitemap.xml`, and `robots.txt` via `predev`):
   ```sh
   npm run dev
   ```
3. Build for production:
   ```sh
   npm run build
   ```
4. Preview the production build locally:
   ```sh
   npm run preview
   ```

## Regenerating Seed Data & Images

- Reseed `src/data/products.json` (Node) and regenerate WebP/JPEG plates in `public/images/` (Python + Pillow):
  ```sh
  npm run seed
  ```
- Regenerate static product & collection HTML entry points (`products/<slug>/index.html`, `collections/<slug>/index.html`), `public/sitemap.xml`, and `public/robots.txt`:
  ```sh
  npm run generate
  ```

## Editing Site Config & Data

- **Brand, categories & collections**: edit `src/config/site.js` (`BRAND_NAME`, `SITE_URL`, `CURRENCY`, `FREE_SHIPPING_THRESHOLD`, `SHIPPING_METHODS`, `CATEGORIES`, `COLLECTIONS`, `CONTACT`, `PAYMENT_METHODS`, `SIZE_CHARTS`).
- **Home page content**: edit `src/data/home.js` (`hero`, `banners`, `productRows`, `fadeCompare` pairs and wear labels).
- **Home customer reviews**: edit `src/data/reviews.js` (`REVIEWS_SUMMARY`, `REVIEWS_LIST`).
- **Catalog data**: edit `src/data/products.json` (or `scripts/seed-products.mjs` if regenerating). Every product object contains:
  - `id`, `slug`, `name`, `category`, `audience`, `season`, `fit` (jeans only), `rise`, `fabricWeightOz`, `composition`, `descriptor`, `description`, `details[]`, `care[]`
  - `price`, `compareAtPrice` (optional), `isBestseller`, `bestsellerRank`, `isNew`, `createdAt`
  - `colors[]`: `{ name, slug, hex, images: [{ view, alt, basePath }], sizes: [{ label, waist?, length?, stock }] }`
  - `sizeSystem`: `"waist-length"`, `"alpha"`, `"waist"`, `"S/M/L"`, or `"one-size"`
  - `rating`, `reviewCount`, `reviews[]`, `modelInfo`, `fitNote`, `isPlaceholder`

## MUST REPLACE BEFORE LAUNCH

All items below are currently placeholder values or local stubs:

1. **Product Catalog & Copy (`src/data/products.json`)**: Replace all 36 seeded product names, SKUs, prices, fabric weights, compositions, descriptions, fit notes, and model measurements with verified production inventory.
2. **Home Customer Reviews (`src/data/reviews.js`) & Product Reviews (`products[].reviews`, `rating`, `reviewCount`)**: Replace seeded placeholder reviews (`placeholder: true`), buyer names, sizes, ratings, and order counts with verified customer reviews or a live review provider.
3. **Before & After Comparison Claims & Photos (`src/data/home.js`, `public/images/compare/**`)**: Replace placeholder 12-month fade notes, wear counts, and processed comparison photos with real garment fade photography framed identically between unwashed and aged stages.
4. **Product, Home & Category Photography (`public/images/products/**`, `public/images/home/**`, `public/images/categories/**`)**: Replace all seeded photography with licensed production imagery.
5. **Domain, Contact & Legal Info (`src/config/site.js`)**: Update `SITE_URL` (`https://lotnine.example`), support email (`support@lotnine.example`), phone number, studio address, and payment methods list.
6. **Checkout & Payment Provider (`src/pages/checkout.js`)**: Connect the form submission (`TODO` comment) to a real order API and PCI-compliant payment processor.
7. **Backend Endpoints (`TODO` comments)**:
   - Newsletter signup (`src/components/header-footer.js`)
   - Back-in-stock "Notify me" email capture (`src/pages/product.js`)
   - Promo code validation (`src/lib/store.js`, currently checks `LOT10` locally)
   - Contact form submission (`src/pages/contact.js`)
   - Optional customer accounts (intentionally omitted; add auth provider if needed)
8. **Inventory Sync**: Replace static `stock` counts in `src/data/products.json` with live inventory checks at add-to-cart and checkout time.

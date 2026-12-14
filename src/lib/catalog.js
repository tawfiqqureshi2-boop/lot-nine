import productsData from '../data/products.json';
import { SITE } from '../config/site.js';

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function getAllProducts() {
  return productsData;
}

export function getProductTotalStock(product, colorSlug = null) {
  const colors = colorSlug
    ? product.colors.filter((c) => c.slug === colorSlug)
    : product.colors;
  return colors.reduce(
    (sum, color) => sum + color.sizes.reduce((sSum, sz) => sSum + Number(sz.stock || 0), 0),
    0
  );
}

export function getLowStockBadgeCount(color) {
  if (!color) return null;
  const availableSizes = color.sizes.filter((s) => s.stock > 0);
  if (availableSizes.length === 0) return null;
  const total = availableSizes.reduce((sum, s) => sum + s.stock, 0);
  if (total <= 3) return total;
  return null;
}

export function productMatchesFilters(product, filters) {
  // Season tab / collection filter: 'all', 'summer', 'winter'.
  // Collection pages set exactSeason: true to filter strictly by product.season.
  if (filters.season && filters.season !== 'all') {
    if (filters.exactSeason) {
      if (product.season !== filters.season) return false;
    } else if (product.season !== filters.season && product.season !== 'all-season') {
      return false;
    }
  }

  if (filters.categories?.length) {
    if (!filters.categories.includes(product.category)) return false;
  }

  if (filters.fits?.length) {
    if (!product.fit || !filters.fits.includes(product.fit)) return false;
  }

  if (filters.washes?.length) {
    const productWashes = product.colors.map((c) => c.name);
    if (!filters.washes.some((w) => productWashes.includes(w))) return false;
  }

  if (filters.sizes?.length) {
    const hasSize = product.colors.some((c) =>
      c.sizes.some((s) => {
        if (s.stock <= 0) return false;
        if (filters.sizes.includes(s.label)) return true;
        if (s.waist && filters.sizes.includes(`W${s.waist}`)) return true;
        if (s.length && filters.sizes.includes(`L${s.length}`)) return true;
        return false;
      })
    );
    if (!hasSize) return false;
  }

  if (filters.prices?.length) {
    const matchesPrice = filters.prices.some((rangeId) => {
      const range = SITE.PRICE_RANGES.find((r) => r.id === rangeId);
      if (!range) return false;
      return product.price >= range.min && product.price <= range.max;
    });
    if (!matchesPrice) return false;
  }

  if (filters.audiences?.length) {
    if (!filters.audiences.includes(product.audience)) return false;
  }

  if (filters.inStock) {
    if (getProductTotalStock(product) <= 0) return false;
  }

  if (filters.q) {
    const q = filters.q.trim().toLowerCase();
    const hay = [
      product.name,
      product.category,
      product.descriptor,
      product.description,
      product.fit || '',
      ...product.colors.map((c) => c.name)
    ]
      .join(' ')
      .toLowerCase();
    if (!hay.includes(q)) return false;
  }

  return true;
}

export function sortProducts(list, sortKey = 'featured') {
  const arr = [...list];
  if (sortKey === 'newest') {
    arr.sort((a, b) => (b.isNew - a.isNew) || b.createdAt.localeCompare(a.createdAt));
  } else if (sortKey === 'bestsellers') {
    arr.sort((a, b) => Number(a.bestsellerRank ?? 999) - Number(b.bestsellerRank ?? 999));
  } else if (sortKey === 'price-asc') {
    arr.sort((a, b) => a.price - b.price);
  } else if (sortKey === 'price-desc') {
    arr.sort((a, b) => b.price - a.price);
  } else {
    // featured: stable id order
    arr.sort((a, b) => a.id.localeCompare(b.id));
  }
  return arr;
}

export function buildProductPictureHtml({
  basePath,
  alt,
  sizes = '(min-width: 1200px) 23vw, (min-width: 768px) 31vw, 46vw',
  width = 800,
  height = 1000,
  eager = false,
  className = ''
}) {
  const safeAlt = escapeHtml(alt);
  const safeBase = escapeHtml(basePath);
  const loadingAttr = eager ? 'loading="eager" fetchpriority="high"' : 'loading="lazy"';
  return `
    <picture class="${escapeHtml(className)}">
      <source type="image/webp" srcset="${safeBase}-400.webp 400w, ${safeBase}-800.webp 800w" sizes="${escapeHtml(sizes)}">
      <img
        src="${safeBase}.jpg"
        alt="${safeAlt}"
        width="${width}"
        height="${height}"
        decoding="async"
        ${loadingAttr}
        onerror="this.closest('.img-frame')?.classList.remove('is-loading'); this.outerHTML='<div class=\\'img-placeholder-fallback\\'>${safeAlt}</div>'"
        onload="this.closest('.img-frame')?.classList.remove('is-loading')"
      >
    </picture>
  `.trim();
}

export function trapFocus(containerEl, event) {
  if (event.key !== 'Tab') return;
  const focusable = Array.from(
    containerEl.querySelectorAll(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )
  ).filter((el) => el.offsetParent !== null);
  if (!focusable.length) return;
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

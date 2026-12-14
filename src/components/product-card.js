import { formatPrice } from '../config/site.js';
import {
  buildProductPictureHtml,
  escapeHtml,
  getLowStockBadgeCount
} from '../lib/catalog.js';
import { isWishlisted, toggleWishlist } from '../lib/store.js';

export function renderProductCardHtml(product, { eager = false } = {}) {
  const defaultColor = product.colors[0];
  const lowStock = getLowStockBadgeCount(defaultColor);
  const isSale = Boolean(product.compareAtPrice && product.compareAtPrice > product.price);
  const wishlisted = isWishlisted(product.slug);

  const badges = [];
  if (product.isBestseller) badges.push(`<span class="badge badge-bestseller">Bestseller</span>`);
  if (product.isNew) badges.push(`<span class="badge">New</span>`);
  if (isSale) badges.push(`<span class="badge badge-sale">Sale</span>`);
  if (lowStock) badges.push(`<span class="badge badge-stock">Only ${lowStock} left</span>`);

  const shownSwatches = product.colors.slice(0, 3);
  const extraCount = product.colors.length - shownSwatches.length;

  const primaryImg = defaultColor.images[0];
  const href = `/products/${encodeURIComponent(product.slug)}/?color=${encodeURIComponent(defaultColor.slug)}`;

  return `
    <article class="product-card" data-slug="${escapeHtml(product.slug)}" data-selected-color="${escapeHtml(defaultColor.slug)}">
      <div class="card-media img-frame is-loading">
        <div class="card-badges" data-card-badges>${badges.join('')}</div>
        <button
          type="button"
          class="card-wishlist-btn"
          aria-pressed="${wishlisted ? 'true' : 'false'}"
          aria-label="${wishlisted ? 'Remove from wishlist' : 'Save to wishlist'}"
          data-card-wishlist
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="${wishlisted ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M12 20.5s-7.5-4.7-9.2-9.2C1.6 8 3.6 5 6.8 5c1.9 0 3.7 1 5.2 2.7C13.5 6 15.3 5 17.2 5c3.2 0 5.2 3 4 6.3-1.7 4.5-9.2 9.2-9.2 9.2z"/>
          </svg>
        </button>

        <a class="card-media-link" href="${href}" data-card-link aria-label="${escapeHtml(product.name)}, ${escapeHtml(defaultColor.name)}">
          <div class="card-img-primary" data-card-primary>
            ${buildProductPictureHtml({ basePath: primaryImg.basePath, alt: primaryImg.alt, eager })}
          </div>
        </a>
      </div>

      <div class="card-info">
        <a class="card-title" href="${href}" data-card-title-link>${escapeHtml(product.name)}</a>
        <div class="card-info-bottom">
          <div class="card-info-left">
            <div class="card-rating" aria-label="Rated ${product.rating.toFixed(1)} out of 5 from ${product.reviewCount} reviews">
              <span aria-hidden="true">&#9733;</span> ${product.rating.toFixed(1)} <span class="card-review-count">(${product.reviewCount})</span>
            </div>
            <div class="card-price-row">
              <span class="${isSale ? 'price-sale' : ''}">${formatPrice(product.price)}</span>
              ${isSale ? `<span class="price-compare" title="Lowest price in the past 30 days" aria-label="Prior 30-day price ${formatPrice(product.compareAtPrice)}">${formatPrice(product.compareAtPrice)}</span>` : ''}
            </div>
          </div>
          <div class="card-info-right">
            <div class="card-swatches" role="radiogroup" aria-label="Color options for ${escapeHtml(product.name)}">
              ${shownSwatches
                .map(
                  (color, idx) => `
                  <button
                    type="button"
                    class="swatch-btn"
                    role="radio"
                    aria-checked="${idx === 0 ? 'true' : 'false'}"
                    aria-label="${escapeHtml(color.name)}"
                    title="${escapeHtml(color.name)}"
                    data-card-swatch="${escapeHtml(color.slug)}"
                  >
                    <span class="swatch-fill" style="background-color:${escapeHtml(color.hex)}"></span>
                  </button>
                `
                )
                .join('')}
              ${extraCount > 0 ? `<span class="swatch-more">+${extraCount}</span>` : ''}
            </div>
          </div>
        </div>
      </div>
    </article>
  `;
}

export function bindProductGridInteractions(gridEl, productsList, { onProductLinkClick } = {}) {
  if (!gridEl) return;

  function applyColorToCard(card, colorSlug) {
    const slug = card.dataset.slug;
    const product = productsList.find((p) => p.slug === slug);
    if (!product) return;
    const color = product.colors.find((c) => c.slug === colorSlug);
    if (!color) return;

    card.dataset.selectedColor = color.slug;
    const href = `/products/${encodeURIComponent(product.slug)}/?color=${encodeURIComponent(color.slug)}`;
    card.querySelectorAll('[data-card-link], [data-card-title-link]').forEach((a) => {
      a.setAttribute('href', href);
    });
    const mediaLink = card.querySelector('[data-card-link]');
    if (mediaLink) mediaLink.setAttribute('aria-label', `${product.name}, ${color.name}`);

    const primaryWrap = card.querySelector('[data-card-primary]');
    const img1 = color.images[0];
    if (primaryWrap) primaryWrap.innerHTML = buildProductPictureHtml({ basePath: img1.basePath, alt: img1.alt, eager: true });

    card.querySelectorAll('[data-card-swatch]').forEach((btn) => {
      btn.setAttribute('aria-checked', btn.dataset.cardSwatch === color.slug ? 'true' : 'false');
    });

    const badgesWrap = card.querySelector('[data-card-badges]');
    if (badgesWrap) {
      const low = getLowStockBadgeCount(color);
      const isSale = Boolean(product.compareAtPrice && product.compareAtPrice > product.price);
      const badges = [];
      if (product.isBestseller) badges.push(`<span class="badge badge-bestseller">Bestseller</span>`);
      if (product.isNew) badges.push(`<span class="badge">New</span>`);
      if (isSale) badges.push(`<span class="badge badge-sale">Sale</span>`);
      if (low) badges.push(`<span class="badge badge-stock">Only ${low} left</span>`);
      badgesWrap.innerHTML = badges.join('');
    }
  }

  gridEl.addEventListener('click', (event) => {
    const productLink = event.target.closest('[data-card-link], [data-card-title-link]');
    if (productLink && onProductLinkClick) {
      onProductLinkClick();
      return;
    }

    const swatchBtn = event.target.closest('[data-card-swatch]');
    if (swatchBtn) {
      const card = swatchBtn.closest('.product-card');
      if (card) applyColorToCard(card, swatchBtn.dataset.cardSwatch);
      return;
    }

    const wishBtn = event.target.closest('[data-card-wishlist]');
    if (wishBtn) {
      const card = wishBtn.closest('.product-card');
      if (!card) return;
      const active = toggleWishlist(card.dataset.slug);
      wishBtn.setAttribute('aria-pressed', active ? 'true' : 'false');
      wishBtn.setAttribute('aria-label', active ? 'Remove from wishlist' : 'Save to wishlist');
      wishBtn.classList.remove('is-popping');
      void wishBtn.offsetWidth;
      wishBtn.classList.add('is-popping');
      const path = wishBtn.querySelector('svg');
      if (path) path.setAttribute('fill', active ? 'currentColor' : 'none');
    }
  });
}

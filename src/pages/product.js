import { SITE, formatPrice, getCategorySlug } from '../config/site.js';
import {
  buildProductPictureHtml,
  escapeHtml,
  getAllProducts,
  trapFocus
} from '../lib/catalog.js';
import {
  addToCart,
  getCartSubtotal,
  getProductBySlug,
  getRecentlyViewed,
  isWishlisted,
  pushRecentlyViewed,
  toggleWishlist
} from '../lib/store.js';
import { lockBodyScroll, unlockBodyScroll } from '../lib/scroll-lock.js';
import { initShell } from '../components/header-footer.js';
import { openCartDrawer } from '../components/cart-drawer.js';
import { bindProductGridInteractions, renderProductCardHtml } from '../components/product-card.js';
import { initRevealObserver } from '../lib/motion.js';

const ALL_PRODUCTS = getAllProducts();

function getSlugFromMount() {
  return document.getElementById('pdp-root')?.dataset.slug || '';
}

function buildSizeChartHtml(category, unit = 'in', { showFootnote = false } = {}) {
  const chart =
    category === 'Jeans' || category === 'Shorts'
      ? SITE.SIZE_CHARTS.jeans
      : category.includes('Bags') || category.includes('Hats') || category.includes('Belts')
      ? SITE.SIZE_CHARTS.accessories
      : SITE.SIZE_CHARTS.tops;

  const convertVal = (val) => {
    if (unit === 'in') return val;
    return val.replace(/\d+(\.\d+)?/g, (m) => (Number(m) * 2.54).toFixed(1));
  };

  return `
    <div class="size-table-wrap">
      <table class="size-table">
        <thead>
          <tr>
            ${chart.columns.map((col) => `<th>${escapeHtml(unit === 'cm' ? col.replace('(in)', '(cm)') : col)}</th>`).join('')}
          </tr>
        </thead>
        <tbody>
          ${chart.rows
            .map(
              (row) => `
              <tr>
                ${row.map((cell, idx) => `<td>${escapeHtml(idx === 0 ? cell : convertVal(cell))}</td>`).join('')}
              </tr>
            `
            )
            .join('')}
        </tbody>
      </table>
    </div>
    ${showFootnote ? `<p class="size-guide-footnote">${escapeHtml(chart.note)}</p>` : ''}
  `;
}

function main() {
  initShell();

  const root = document.getElementById('pdp-root');
  if (!root) return;
  const slug = getSlugFromMount();
  const product = getProductBySlug(slug);
  if (!product) {
    root.innerHTML = `<div class="container page-shell"><h1>Product not found</h1><p><a href="/shop/">Return to shop</a></p></div>`;
    return;
  }

  pushRecentlyViewed(product.slug);

  const sp = new URLSearchParams(window.location.search);
  let activeColor = product.colors.find((c) => c.slug === sp.get('color')) || product.colors[0];
  let selectedSizeLabel = sp.get('size') || null;
  let selectedWaist = null;
  let selectedLength = null;

  if (product.sizeSystem === 'one-size' && activeColor.sizes.length === 1 && activeColor.sizes[0].stock > 0) {
    selectedSizeLabel = activeColor.sizes[0].label;
  } else if (selectedSizeLabel) {
    const match = activeColor.sizes.find((s) => s.label === selectedSizeLabel && s.stock > 0);
    if (!match) {
      selectedSizeLabel = null;
    } else if (match.waist && match.length) {
      selectedWaist = match.waist;
      selectedLength = match.length;
    }
  }

  let activeImageIndex = 0;
  let qty = 1;
  let sizeUnit = 'in';
  let notifyOpen = false;
  let imageSwapToken = 0;

  function syncUrl() {
    const next = new URLSearchParams();
    next.set('color', activeColor.slug);
    if (selectedSizeLabel) next.set('size', selectedSizeLabel);
    window.history.replaceState(null, '', `${window.location.pathname}?${next.toString()}`);
  }

  function getSelectedSizeObj() {
    if (!selectedSizeLabel) return null;
    return activeColor.sizes.find((s) => s.label === selectedSizeLabel) || null;
  }

  function buildSizeButtonsHtml() {
    const hasSoldOut = activeColor.sizes.some((s) => s.stock <= 0);
    if (product.sizeSystem === 'waist-length') {
      const waists = [...new Set(activeColor.sizes.map((s) => s.waist))];
      const lengths = [...new Set(activeColor.sizes.map((s) => s.length))];
      const comboSoldOut =
        selectedWaist &&
        selectedLength &&
        (activeColor.sizes.find((s) => s.waist === selectedWaist && s.length === selectedLength)?.stock || 0) <= 0;

      return `
        <div>
          <div class="pdp-section-head">
            <span>Waist</span>
            <button type="button" class="size-guide-trigger" data-open-size-guide>Size guide</button>
          </div>
          <div class="size-buttons-grid" role="group" aria-label="Waist size" id="pdp-waist-grid">
            ${waists
              .map((w) => {
                const anyAvail = activeColor.sizes.some((s) => s.waist === w && s.stock > 0);
                const pressed = selectedWaist === w;
                return `<button type="button" class="size-btn ${!anyAvail ? 'is-sold-out' : ''}" data-waist="${w}" aria-pressed="${pressed}" ${!anyAvail ? 'disabled' : ''}>${w}${!anyAvail ? ' · Sold out' : ''}</button>`;
              })
              .join('')}
          </div>

          <div class="pdp-section-head" style="margin-top:12px;">
            <span>Length</span>
          </div>
          <div class="size-buttons-grid" role="group" aria-label="Inseam length" id="pdp-length-grid">
            ${lengths
              .map((len) => {
                const match = selectedWaist
                  ? activeColor.sizes.find((s) => s.waist === selectedWaist && s.length === len)
                  : null;
                const disabled = selectedWaist ? !match || match.stock <= 0 : false;
                const pressed = selectedLength === len && !disabled;
                return `<button type="button" class="size-btn ${disabled ? 'is-sold-out' : ''}" data-length="${len}" aria-pressed="${pressed}" ${disabled ? 'disabled' : ''}>${len}${disabled ? ' · Sold out' : ''}</button>`;
              })
              .join('')}
          </div>

          <div class="size-soldout-note" id="pdp-soldout-note" ${hasSoldOut || comboSoldOut ? '' : 'hidden'}>
            <span>Some waist/length pairs are sold out.</span>
            <button type="button" class="size-guide-trigger" data-toggle-notify aria-expanded="${notifyOpen}">Notify me</button>
          </div>
        </div>
      `;
    }

    return `
      <div>
        <div class="pdp-section-head">
          <span>Size</span>
          <button type="button" class="size-guide-trigger" data-open-size-guide>Size guide</button>
        </div>
        <div class="size-buttons-grid" role="group" aria-label="Select size" id="pdp-alpha-grid">
          ${activeColor.sizes
            .map((sz) => {
              const soldOut = sz.stock <= 0;
              const pressed = selectedSizeLabel === sz.label && !soldOut;
              return `
                <button
                  type="button"
                  class="size-btn ${soldOut ? 'is-sold-out' : ''}"
                  data-alpha-size="${escapeHtml(sz.label)}"
                  aria-pressed="${pressed ? 'true' : 'false'}"
                  ${soldOut ? 'disabled' : ''}
                >
                  ${escapeHtml(sz.label)}${soldOut ? ' · Sold out' : ''}
                </button>
              `;
            })
            .join('')}
        </div>
        <div class="size-soldout-note" id="pdp-soldout-note" ${hasSoldOut ? '' : 'hidden'}>
          <span>Need a sold-out size?</span>
          <button type="button" class="size-guide-trigger" data-toggle-notify aria-expanded="${notifyOpen}">Notify me</button>
        </div>
      </div>
    `;
  }

  function renderSameWashSectionHtml() {
    const sameWash = ALL_PRODUCTS.filter(
      (p) => p.slug !== product.slug && p.colors.some((c) => c.slug === activeColor.slug)
    ).slice(0, 4);
    if (!sameWash.length) return '';
    return `
      <h2 id="same-wash-heading" style="margin-bottom:16px;">More in ${escapeHtml(activeColor.name)}</h2>
      <div class="product-grid" data-cross-grid>
        ${sameWash.map((p) => renderProductCardHtml(p)).join('')}
      </div>
    `;
  }

  function getShippingLineText() {
    const subtotal = getCartSubtotal();
    const freeLeft = Math.max(0, SITE.FREE_SHIPPING_THRESHOLD - subtotal);
    return freeLeft > 0
      ? `Estimated delivery 3–5 days · ${formatPrice(freeLeft)} away from free shipping · ${SITE.RETURN_WINDOW_DAYS}-day returns.`
      : `Estimated delivery 3–5 days · Qualifies for free shipping · ${SITE.RETURN_WINDOW_DAYS}-day returns.`;
  }

  function mountPdp() {
    const imgs = activeColor.images;
    const isSale = Boolean(product.compareAtPrice && product.compareAtPrice > product.price);
    const selectedSizeObj = getSelectedSizeObj();
    const maxStock = selectedSizeObj ? selectedSizeObj.stock : 1;
    if (qty > maxStock) qty = Math.max(1, maxStock);

    const wishlisted = isWishlisted(product.slug);
    const addDisabled = !selectedSizeObj || selectedSizeObj.stock <= 0;
    const addLabel = addDisabled ? 'Select a size' : 'Add to cart';

    const counts = { small: 0, true: 0, large: 0 };
    product.reviews.forEach((r) => {
      if (counts[r.fitFeedback] !== undefined) counts[r.fitFeedback] += 1;
    });
    const totalR = product.reviews.length || 1;
    const fitPct = Math.round((counts.small * 10 + counts.true * 50 + counts.large * 90) / totalR);

    const completeLook = ALL_PRODUCTS.filter((p) => p.category !== product.category).slice(0, 4);
    const recentSlugs = getRecentlyViewed().filter((s) => s !== product.slug);
    const recentItems = recentSlugs.map((s) => ALL_PRODUCTS.find((p) => p.slug === s)).filter(Boolean).slice(0, 4);

    const categorySlug = getCategorySlug(product.category);

    root.innerHTML = `
      <div class="container pdp-page">
        <nav class="breadcrumb" aria-label="Breadcrumb">
          <a href="/">Home</a>
          <span aria-hidden="true">/</span>
          <a href="/shop/">Shop</a>
          <span aria-hidden="true">/</span>
          <a href="/collections/${escapeHtml(categorySlug)}/">${escapeHtml(product.category)}</a>
          <span aria-hidden="true">/</span>
          <span aria-current="page">${escapeHtml(product.name)}</span>
        </nav>

        <div class="pdp-grid">
          <div id="pdp-gallery-slot">
            <div class="pdp-gallery-desktop">
              <div class="pdp-thumbs" id="pdp-thumbs" role="list" aria-label="Product angles">
                ${imgs
                  .map(
                    (img, idx) => `
                    <button
                      type="button"
                      class="pdp-thumb-btn"
                      aria-current="${idx === activeImageIndex ? 'true' : 'false'}"
                      aria-label="View ${escapeHtml(img.view)} image"
                      data-pdp-thumb="${idx}"
                    >
                      ${buildProductPictureHtml({ basePath: img.basePath, alt: img.alt, sizes: '84px', eager: idx === 0 })}
                    </button>
                  `
                  )
                  .join('')}
              </div>
              <div class="pdp-main-stage" id="pdp-main-stage">
                <div class="pdp-main-track" id="pdp-main-track" style="transform: translateY(-${activeImageIndex * 100}%);">
                  ${imgs
                    .map(
                      (img, idx) => `
                      <button
                        type="button"
                        class="pdp-main-slide"
                        data-pdp-zoom
                        data-slide-idx="${idx}"
                        aria-label="Zoom ${escapeHtml(img.alt)}"
                      >
                        <picture>
                          <source type="image/webp" srcset="${escapeHtml(img.basePath)}-400.webp 400w, ${escapeHtml(img.basePath)}-800.webp 800w" sizes="(min-width: 960px) 48vw, 90vw">
                          <img
                            src="${escapeHtml(img.basePath)}.jpg"
                            alt="${escapeHtml(img.alt)}"
                            width="800"
                            height="1000"
                            loading="eager"
                            ${idx === 0 ? 'fetchpriority="high"' : ''}
                            decoding="async"
                          >
                        </picture>
                      </button>
                    `
                    )
                    .join('')}
                </div>
              </div>
            </div>

            <div class="pdp-gallery-mobile">
              <div class="pdp-mobile-track" id="pdp-mobile-track">
                ${imgs
                  .map(
                    (img, idx) => `
                    <div class="pdp-mobile-slide img-frame is-loading">
                      ${buildProductPictureHtml({
                        basePath: img.basePath,
                        alt: img.alt,
                        sizes: '100vw',
                        eager: idx === 0
                      })}
                    </div>
                  `
                  )
                  .join('')}
              </div>
              <div class="pdp-mobile-counter" id="pdp-mobile-counter">1/${imgs.length}</div>
              <div class="pdp-mobile-dots" id="pdp-mobile-dots" aria-hidden="true">
                ${imgs.map((_, idx) => `<span class="pdp-dot ${idx === 0 ? 'is-active' : ''}"></span>`).join('')}
              </div>
            </div>

            <p class="pdp-model-info">${escapeHtml(product.modelInfo)} · ${escapeHtml(product.fitNote)}</p>
          </div>

          <div class="pdp-panel">
            <div class="pdp-title-block">
              <h1 class="reveal-heading" id="pdp-heading">${escapeHtml(product.name)}, ${escapeHtml(activeColor.name)}</h1>
              <div class="pdp-price-row">
                <span class="${isSale ? 'price-sale' : ''}">${formatPrice(product.price)}</span>
                ${isSale ? `<span class="price-compare" title="Lowest price in the past 30 days">${formatPrice(product.compareAtPrice)}</span>` : ''}
                <span class="label-small">Incl. VAT</span>
              </div>
              <a class="pdp-rating-link" href="#pdp-reviews">${product.rating.toFixed(1)} &#9733; (${product.reviewCount} reviews)</a>
              <p class="pdp-descriptor">${escapeHtml(product.descriptor)}</p>
            </div>

            <div>
              <div class="pdp-section-head">
                <span>Wash: <strong id="pdp-wash-name">${escapeHtml(activeColor.name)}</strong></span>
              </div>
              <div class="pdp-swatches" id="pdp-swatches" role="radiogroup" aria-label="Select wash">
                ${product.colors
                  .map(
                    (c) => `
                    <button
                      type="button"
                      class="pdp-swatch-btn"
                      role="radio"
                      aria-checked="${c.slug === activeColor.slug ? 'true' : 'false'}"
                      aria-label="${escapeHtml(c.name)}"
                      data-pdp-color="${escapeHtml(c.slug)}"
                    >
                      <span class="pdp-swatch-fill" style="background-color:${escapeHtml(c.hex)}"></span>
                    </button>
                  `
                  )
                  .join('')}
              </div>
            </div>

            <div id="pdp-size-section">
              <div id="pdp-size-buttons-slot">${buildSizeButtonsHtml()}</div>
              <div class="notify-wrap is-collapsed" id="pdp-notify-wrap" aria-hidden="true">
                <div class="notify-wrap-inner">
                  <form class="notify-form" id="pdp-notify-form">
                    <label class="field-label" for="notify-email-input">Email for restock alert</label>
                    <div class="notify-row">
                      <input id="notify-email-input" class="input" type="email" placeholder="you@example.com" autocomplete="email" required>
                      <button type="submit" class="btn">Notify me</button>
                    </div>
                    <p class="label-small" id="notify-status" aria-live="polite"></p>
                  </form>
                </div>
              </div>
            </div>

            <div>
              <div class="pdp-section-head"><span>Quantity</span></div>
              <div class="qty-stepper" aria-label="Quantity">
                <button type="button" id="pdp-qty-dec" data-qty-dec ${qty <= 1 ? 'disabled' : ''} aria-label="Decrease quantity">&minus;</button>
                <span id="pdp-qty-val">${qty}</span>
                <button type="button" id="pdp-qty-inc" data-qty-inc ${qty >= maxStock ? 'disabled' : ''} aria-label="Increase quantity">+</button>
              </div>
            </div>

            <div class="pdp-purchase-actions" id="pdp-main-cta-sentinel">
              <button type="button" class="btn pdp-add-btn" id="pdp-add-btn" ${addDisabled ? 'disabled' : ''}>${addLabel}</button>
              <button
                type="button"
                class="pdp-heart-btn"
                id="pdp-heart-btn"
                aria-pressed="${wishlisted ? 'true' : 'false'}"
                aria-label="${wishlisted ? 'Remove from wishlist' : 'Save to wishlist'}"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="${wishlisted ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M12 20.5s-7.5-4.7-9.2-9.2C1.6 8 3.6 5 6.8 5c1.9 0 3.7 1 5.2 2.7C13.5 6 15.3 5 17.2 5c3.2 0 5.2 3 4 6.3-1.7 4.5-9.2 9.2-9.2 9.2z"/>
                </svg>
              </button>
            </div>
            <p class="field-error" id="pdp-add-error" aria-live="polite"></p>
            <p class="pdp-delivery-line" id="pdp-delivery-line">${escapeHtml(getShippingLineText())}</p>

            <div class="pdp-accordions">
              <div class="accordion-item">
                <button type="button" class="accordion-trigger" aria-expanded="true" data-acc-btn>
                  <span>Details and fabric</span>
                  <svg class="accordion-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>
                </button>
                <div class="accordion-panel-wrap">
                  <div class="accordion-panel">
                    <div class="accordion-panel-inner">
                      <p style="margin-bottom:8px;">${escapeHtml(product.description)}</p>
                      <p style="margin-bottom:8px;">Composition: ${escapeHtml(product.composition)}</p>
                      <ul class="accordion-list">
                        ${product.details.map((d) => `<li>${escapeHtml(d)}</li>`).join('')}
                      </ul>
                    </div>
                  </div>
                </div>
              </div>

              <div class="accordion-item">
                <button type="button" class="accordion-trigger" aria-expanded="false" data-acc-btn>
                  <span>Size and fit</span>
                  <svg class="accordion-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>
                </button>
                <div class="accordion-panel-wrap is-collapsed">
                  <div class="accordion-panel">
                    <div class="accordion-panel-inner">
                      <p>${escapeHtml(product.fitNote)} ${escapeHtml(product.modelInfo)}</p>
                    </div>
                  </div>
                </div>
              </div>

              <div class="accordion-item">
                <button type="button" class="accordion-trigger" aria-expanded="false" data-acc-btn>
                  <span>Care</span>
                  <svg class="accordion-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>
                </button>
                <div class="accordion-panel-wrap is-collapsed">
                  <div class="accordion-panel">
                    <div class="accordion-panel-inner">
                      <ul class="accordion-list">
                        ${product.care.map((c) => `<li>${escapeHtml(c)}</li>`).join('')}
                      </ul>
                    </div>
                  </div>
                </div>
              </div>

              <div class="accordion-item">
                <button type="button" class="accordion-trigger" aria-expanded="false" data-acc-btn>
                  <span>Shipping and returns</span>
                  <svg class="accordion-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>
                </button>
                <div class="accordion-panel-wrap is-collapsed">
                  <div class="accordion-panel">
                    <div class="accordion-panel-inner">
                      <p>${escapeHtml(SITE.RETURNS_SUMMARY)} Free standard shipping on orders over ${formatPrice(SITE.FREE_SHIPPING_THRESHOLD)}.</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <section id="pdp-reviews" class="pdp-section-block motion-reveal" aria-labelledby="reviews-heading">
          <div class="reviews-header">
            <div>
              <h2 id="reviews-heading">Reviews (${product.reviewCount})</h2>
              <p style="margin-top:8px;">Average ${product.rating.toFixed(1)} out of 5 · Placeholder customer feedback</p>
            </div>
            <div class="fit-scale-box">
              <div class="label-small">Fit scale</div>
              <div class="fit-scale-track" aria-hidden="true">
                <div class="fit-scale-marker" style="left:${fitPct}%"></div>
              </div>
              <div class="fit-scale-labels">
                <span>Runs small</span>
                <span>True to size</span>
                <span>Runs large</span>
              </div>
            </div>
          </div>
          <div class="reviews-list">
            ${product.reviews
              .map(
                (r) => `
                <article class="review-card">
                  <div class="review-meta">${escapeHtml(r.author)} · ${escapeHtml(r.date)} · ${r.rating}/5</div>
                  <h3>${escapeHtml(r.title)}</h3>
                  <p>${escapeHtml(r.body)}</p>
                </article>
              `
              )
              .join('')}
          </div>
        </section>

        <section class="pdp-section-block motion-reveal" aria-labelledby="complete-look-heading">
          <h2 id="complete-look-heading" style="margin-bottom:16px;">Complete the look</h2>
          <div class="product-grid" data-cross-grid>
            ${completeLook.map((p) => renderProductCardHtml(p)).join('')}
          </div>
        </section>

        <section class="pdp-section-block motion-reveal" id="pdp-same-wash-section" aria-labelledby="same-wash-heading">
          ${renderSameWashSectionHtml()}
        </section>

        ${
          recentItems.length
            ? `
          <section class="pdp-section-block motion-reveal" aria-labelledby="recent-heading">
            <h2 id="recent-heading" style="margin-bottom:16px;">Recently viewed</h2>
            <div class="product-grid" data-cross-grid>
              ${recentItems.map((p) => renderProductCardHtml(p)).join('')}
            </div>
          </section>
        `
            : ''
        }
      </div>

      <div class="pdp-sticky-mobile-bar" id="pdp-sticky-mobile-bar" hidden>
        <div>
          <div style="font-weight:600;">${formatPrice(product.price)}</div>
          <div class="label-small" id="pdp-sticky-meta">${escapeHtml(activeColor.name)}${selectedSizeLabel ? ` · ${escapeHtml(selectedSizeLabel)}` : ''}</div>
        </div>
        <button type="button" class="btn" id="pdp-sticky-add-btn" ${addDisabled ? 'disabled' : ''}>${addLabel}</button>
      </div>
    `;

    // Hide same-wash section cleanly if empty
    const sameWashSection = document.getElementById('pdp-same-wash-section');
    if (sameWashSection && !sameWashSection.innerHTML.trim()) {
      sameWashSection.hidden = true;
    }

    // Bind mobile gallery scroll counter ONCE
    const mobileTrack = document.getElementById('pdp-mobile-track');
    const mobileCounter = document.getElementById('pdp-mobile-counter');
    mobileTrack?.addEventListener(
      'scroll',
      () => {
        const dots = Array.from(root.querySelectorAll('#pdp-mobile-dots .pdp-dot'));
        const idx = Math.round(mobileTrack.scrollLeft / Math.max(1, mobileTrack.clientWidth));
        if (mobileCounter) mobileCounter.textContent = `${idx + 1}/${activeColor.images.length}`;
        dots.forEach((d, i) => d.classList.toggle('is-active', i === idx));
      },
      { passive: true }
    );

    // Sticky mobile bottom bar observer ONCE
    const sentinel = document.getElementById('pdp-main-cta-sentinel');
    const stickyBar = document.getElementById('pdp-sticky-mobile-bar');
    if (sentinel && stickyBar && 'IntersectionObserver' in window) {
      const obs = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (entry.isIntersecting) {
            stickyBar.classList.remove('is-visible');
            stickyBar.hidden = true;
          } else {
            stickyBar.hidden = false;
            requestAnimationFrame(() => stickyBar.classList.add('is-visible'));
          }
        },
        { threshold: 0.1 }
      );
      obs.observe(sentinel);
    }

    // Bind cross-sell cards & subtle scroll reveals ONCE
    root.querySelectorAll('[data-cross-grid]').forEach((grid) => {
      bindProductGridInteractions(grid, ALL_PRODUCTS);
    });
    initRevealObserver(root);
  }

  function slideDesktopGalleryTo(nextIdx) {
    const trackEl = document.getElementById('pdp-main-track');
    if (!trackEl) return;
    trackEl.style.transform = `translateY(-${nextIdx * 100}%)`;
  }

  function updateDesktopTrackForColor(imgs) {
    const trackEl = document.getElementById('pdp-main-track');
    if (!trackEl || !imgs.length) return;

    const token = ++imageSwapToken;
    trackEl.classList.add('is-swapping-color');

    const first = imgs[0];
    const preloader = new Image();
    let applied = false;

    const commitColorSlides = () => {
      if (applied || token !== imageSwapToken) return;
      applied = true;
      const slides = Array.from(trackEl.querySelectorAll('.pdp-main-slide'));
      if (slides.length !== imgs.length) {
        trackEl.innerHTML = imgs
          .map(
            (img, idx) => `
            <button
              type="button"
              class="pdp-main-slide"
              data-pdp-zoom
              data-slide-idx="${idx}"
              aria-label="Zoom ${escapeHtml(img.alt)}"
            >
              <picture>
                <source type="image/webp" srcset="${escapeHtml(img.basePath)}-400.webp 400w, ${escapeHtml(img.basePath)}-800.webp 800w" sizes="(min-width: 960px) 48vw, 90vw">
                <img src="${escapeHtml(img.basePath)}.jpg" alt="${escapeHtml(img.alt)}" width="800" height="1000" loading="eager" decoding="async">
              </picture>
            </button>
          `
          )
          .join('');
      } else {
        slides.forEach((slideBtn, idx) => {
          const imgObj = imgs[idx];
          slideBtn.setAttribute('aria-label', `Zoom ${imgObj.alt}`);
          const s = slideBtn.querySelector('source');
          const i = slideBtn.querySelector('img');
          if (s) s.srcset = `${imgObj.basePath}-400.webp 400w, ${imgObj.basePath}-800.webp 800w`;
          if (i) {
            i.src = `${imgObj.basePath}.jpg`;
            i.alt = imgObj.alt;
          }
        });
      }
      trackEl.style.transform = `translateY(-${activeImageIndex * 100}%)`;
      requestAnimationFrame(() => trackEl.classList.remove('is-swapping-color'));
    };

    preloader.onload = commitColorSlides;
    preloader.onerror = commitColorSlides;
    preloader.src = `${first.basePath}-800.webp`;
    if (preloader.complete) commitColorSlides();
    window.setTimeout(commitColorSlides, 220);
  }

  function updateThumbsInPlace() {
    const thumbsWrap = document.getElementById('pdp-thumbs');
    if (!thumbsWrap) return;
    const btns = Array.from(thumbsWrap.querySelectorAll('[data-pdp-thumb]'));
    const imgs = activeColor.images;

    if (btns.length !== imgs.length) {
      thumbsWrap.innerHTML = imgs
        .map(
          (img, idx) => `
          <button
            type="button"
            class="pdp-thumb-btn"
            aria-current="${idx === activeImageIndex ? 'true' : 'false'}"
            aria-label="View ${escapeHtml(img.view)} image"
            data-pdp-thumb="${idx}"
          >
            ${buildProductPictureHtml({ basePath: img.basePath, alt: img.alt, sizes: '84px', eager: true })}
          </button>
        `
        )
        .join('');
      return;
    }

    btns.forEach((btn, idx) => {
      const imgObj = imgs[idx];
      btn.setAttribute('aria-current', idx === activeImageIndex ? 'true' : 'false');
      btn.setAttribute('aria-label', `View ${imgObj.view} image`);
      const s = btn.querySelector('source');
      const i = btn.querySelector('img');
      if (s) s.srcset = `${imgObj.basePath}-400.webp 400w, ${imgObj.basePath}-800.webp 800w`;
      if (i && i.getAttribute('src') !== `${imgObj.basePath}.jpg`) {
        i.src = `${imgObj.basePath}.jpg`;
        i.alt = imgObj.alt;
      }
    });
  }

  function updateMobileGalleryInPlace() {
    const track = document.getElementById('pdp-mobile-track');
    const counter = document.getElementById('pdp-mobile-counter');
    const dotsWrap = document.getElementById('pdp-mobile-dots');
    if (!track) return;
    const imgs = activeColor.images;
    const slides = Array.from(track.querySelectorAll('.pdp-mobile-slide'));

    if (slides.length !== imgs.length) {
      track.innerHTML = imgs
        .map(
          (img, idx) => `
          <div class="pdp-mobile-slide">
            ${buildProductPictureHtml({ basePath: img.basePath, alt: img.alt, sizes: '100vw', eager: idx === 0 })}
          </div>
        `
        )
        .join('');
      if (dotsWrap) {
        dotsWrap.innerHTML = imgs.map((_, idx) => `<span class="pdp-dot ${idx === 0 ? 'is-active' : ''}"></span>`).join('');
      }
    } else {
      slides.forEach((slide, idx) => {
        const imgObj = imgs[idx];
        const s = slide.querySelector('source');
        const i = slide.querySelector('img');
        if (s) s.srcset = `${imgObj.basePath}-400.webp 400w, ${imgObj.basePath}-800.webp 800w`;
        if (i) {
          i.src = `${imgObj.basePath}.jpg`;
          i.alt = imgObj.alt;
        }
      });
      dotsWrap?.querySelectorAll('.pdp-dot').forEach((dot, idx) => dot.classList.toggle('is-active', idx === 0));
    }
    track.scrollLeft = 0;
    if (counter) counter.textContent = `1/${imgs.length}`;
  }

  function updateSizesInPlace() {
    const slot = document.getElementById('pdp-size-buttons-slot');
    if (!slot) return;

    if (product.sizeSystem === 'waist-length') {
      const waistBtns = Array.from(slot.querySelectorAll('[data-waist]'));
      const lengthBtns = Array.from(slot.querySelectorAll('[data-length]'));
      if (!waistBtns.length || !lengthBtns.length) {
        slot.innerHTML = buildSizeButtonsHtml();
        return;
      }

      waistBtns.forEach((btn) => {
        const w = Number(btn.dataset.waist);
        const anyAvail = activeColor.sizes.some((s) => s.waist === w && s.stock > 0);
        btn.disabled = !anyAvail;
        btn.classList.toggle('is-sold-out', !anyAvail);
        btn.setAttribute('aria-pressed', selectedWaist === w ? 'true' : 'false');
        btn.textContent = `${w}${!anyAvail ? ' · Sold out' : ''}`;
      });

      lengthBtns.forEach((btn) => {
        const len = Number(btn.dataset.length);
        const match = selectedWaist
          ? activeColor.sizes.find((s) => s.waist === selectedWaist && s.length === len)
          : null;
        const disabled = selectedWaist ? !match || match.stock <= 0 : false;
        const pressed = selectedLength === len && !disabled;
        btn.disabled = disabled;
        btn.classList.toggle('is-sold-out', disabled);
        btn.setAttribute('aria-pressed', pressed ? 'true' : 'false');
        btn.textContent = `${len}${disabled ? ' · Sold out' : ''}`;
      });

      const hasSoldOut = activeColor.sizes.some((s) => s.stock <= 0);
      const comboSoldOut =
        selectedWaist &&
        selectedLength &&
        (activeColor.sizes.find((s) => s.waist === selectedWaist && s.length === selectedLength)?.stock || 0) <= 0;
      const noteEl = document.getElementById('pdp-soldout-note');
      if (noteEl) noteEl.hidden = !(hasSoldOut || comboSoldOut);
      return;
    }

    const alphaBtns = Array.from(slot.querySelectorAll('[data-alpha-size]'));
    if (alphaBtns.length !== activeColor.sizes.length) {
      slot.innerHTML = buildSizeButtonsHtml();
      return;
    }

    alphaBtns.forEach((btn, idx) => {
      const sz = activeColor.sizes[idx];
      const soldOut = sz.stock <= 0;
      const pressed = selectedSizeLabel === sz.label && !soldOut;
      btn.disabled = soldOut;
      btn.classList.toggle('is-sold-out', soldOut);
      btn.setAttribute('aria-pressed', pressed ? 'true' : 'false');
      btn.dataset.alphaSize = sz.label;
      btn.textContent = `${sz.label}${soldOut ? ' · Sold out' : ''}`;
    });
    const hasSoldOut = activeColor.sizes.some((s) => s.stock <= 0);
    const noteEl = document.getElementById('pdp-soldout-note');
    if (noteEl) noteEl.hidden = !hasSoldOut;
  }

  function updatePurchaseState({ qtyChanged = false } = {}) {
    const selectedSizeObj = getSelectedSizeObj();
    const maxStock = selectedSizeObj ? selectedSizeObj.stock : 1;
    if (qty > maxStock) qty = Math.max(1, maxStock);
    if (qty < 1) qty = 1;

    const addDisabled = !selectedSizeObj || selectedSizeObj.stock <= 0;
    const addLabel = addDisabled ? 'Select a size' : 'Add to cart';

    const qtyDecBtn = document.getElementById('pdp-qty-dec');
    const qtyIncBtn = document.getElementById('pdp-qty-inc');
    const qtyValEl = document.getElementById('pdp-qty-val');
    if (qtyDecBtn) qtyDecBtn.disabled = qty <= 1;
    if (qtyIncBtn) qtyIncBtn.disabled = qty >= maxStock;
    if (qtyValEl) {
      qtyValEl.textContent = String(qty);
      if (qtyChanged) {
        qtyValEl.classList.remove('is-popping');
        void qtyValEl.offsetWidth;
        qtyValEl.classList.add('is-popping');
      }
    }

    const addBtn = document.getElementById('pdp-add-btn');
    const stickyAddBtn = document.getElementById('pdp-sticky-add-btn');
    const stickyMeta = document.getElementById('pdp-sticky-meta');
    if (addBtn && !addBtn.classList.contains('is-added')) {
      addBtn.disabled = addDisabled;
      addBtn.textContent = addLabel;
    }
    if (stickyAddBtn && !stickyAddBtn.classList.contains('is-added')) {
      stickyAddBtn.disabled = addDisabled;
      stickyAddBtn.textContent = addLabel;
    }
    if (stickyMeta) {
      stickyMeta.textContent = `${activeColor.name}${selectedSizeLabel ? ` · ${selectedSizeLabel}` : ''}`;
    }

    const deliveryEl = document.getElementById('pdp-delivery-line');
    if (deliveryEl) deliveryEl.textContent = getShippingLineText();

    const errEl = document.getElementById('pdp-add-error');
    if (errEl && !addDisabled) errEl.textContent = '';
  }

  function updateColorUi() {
    const headingEl = document.getElementById('pdp-heading');
    const washNameEl = document.getElementById('pdp-wash-name');
    if (headingEl) headingEl.textContent = `${product.name}, ${activeColor.name}`;
    if (washNameEl) washNameEl.textContent = activeColor.name;

    document.querySelectorAll('#pdp-swatches [data-pdp-color]').forEach((btn) => {
      btn.setAttribute('aria-checked', btn.dataset.pdpColor === activeColor.slug ? 'true' : 'false');
    });

    updateThumbsInPlace();
    updateDesktopTrackForColor(activeColor.images);
    updateMobileGalleryInPlace();
    updateSizesInPlace();
    updatePurchaseState();

    const sameWashSection = document.getElementById('pdp-same-wash-section');
    if (sameWashSection) {
      const html = renderSameWashSectionHtml();
      sameWashSection.hidden = !html.trim();
      sameWashSection.innerHTML = html;
      sameWashSection.querySelectorAll('[data-cross-grid]').forEach((grid) => {
        bindProductGridInteractions(grid, ALL_PRODUCTS);
      });
    }
  }

  // Size guide & Zoom modals
  const modalBackdrop = document.createElement('div');
  modalBackdrop.className = 'modal-backdrop';
  modalBackdrop.hidden = true;
  modalBackdrop.innerHTML = `<div class="modal-dialog" role="dialog" aria-modal="true" aria-labelledby="pdp-modal-title"></div>`;
  document.body.appendChild(modalBackdrop);
  const modalDialog = modalBackdrop.querySelector('.modal-dialog');
  let modalOpener = null;

  function forceResetModal() {
    modalBackdrop.classList.remove('is-open');
    modalBackdrop.hidden = true;
    modalDialog.innerHTML = '';
  }

  function openModalBackdrop() {
    modalBackdrop.hidden = false;
    requestAnimationFrame(() => modalBackdrop.classList.add('is-open'));
    lockBodyScroll('pdp-modal', forceResetModal);
  }

  function closeModal() {
    modalBackdrop.classList.remove('is-open');
    window.setTimeout(() => {
      modalBackdrop.hidden = true;
      modalDialog.innerHTML = '';
    }, 180);
    unlockBodyScroll('pdp-modal');
    modalOpener?.focus();
  }

  function openSizeGuide(opener) {
    modalOpener = opener || document.activeElement;
    modalDialog.innerHTML = `
      <div class="drawer-header">
        <h2 id="pdp-modal-title">Size guide · ${escapeHtml(product.category)}</h2>
        <button type="button" class="drawer-close-btn" data-modal-close aria-label="Close size guide">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true">
            <path d="M18 6L6 18M6 6l12 12"/>
          </svg>
        </button>
      </div>
      <div class="modal-body">
        <div class="size-guide-bar">
          <p class="size-guide-note">${escapeHtml(product.fitNote)} Flat garment measurements.</p>
          <div class="unit-toggle" role="group" aria-label="Measurement unit">
            <button type="button" data-unit="in" aria-pressed="${sizeUnit === 'in'}">in</button>
            <button type="button" data-unit="cm" aria-pressed="${sizeUnit === 'cm'}">cm</button>
          </div>
        </div>
        <div id="pdp-size-chart-slot">${buildSizeChartHtml(product.category, sizeUnit, { showFootnote: true })}</div>
      </div>
    `;
    openModalBackdrop();
    modalDialog.querySelector('[data-modal-close]')?.focus();

    modalDialog.onclick = (e) => {
      if (e.target.closest('[data-modal-close]')) {
        closeModal();
        return;
      }
      const unitBtn = e.target.closest('[data-unit]');
      if (unitBtn) {
        sizeUnit = unitBtn.dataset.unit;
        modalDialog.querySelectorAll('[data-unit]').forEach((b) => {
          b.setAttribute('aria-pressed', b.dataset.unit === sizeUnit ? 'true' : 'false');
        });
        const chartSlot = document.getElementById('pdp-size-chart-slot');
        if (chartSlot) chartSlot.innerHTML = buildSizeChartHtml(product.category, sizeUnit, { showFootnote: true });
      }
    };
  }

  function openZoomModal(opener) {
    modalOpener = opener || document.activeElement;
    const img = activeColor.images[activeImageIndex] || activeColor.images[0];
    modalDialog.innerHTML = `
      <div class="drawer-header">
        <h2 id="pdp-modal-title">${escapeHtml(product.name)}, ${escapeHtml(activeColor.name)}</h2>
        <button type="button" class="drawer-close-btn" data-modal-close aria-label="Close zoom view">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true">
            <path d="M18 6L6 18M6 6l12 12"/>
          </svg>
        </button>
      </div>
      <div class="modal-body zoom-img-wrap">
        ${buildProductPictureHtml({ basePath: img.basePath, alt: img.alt, sizes: '90vw', eager: true })}
      </div>
    `;
    openModalBackdrop();
    modalDialog.querySelector('[data-modal-close]')?.focus();
    modalDialog.onclick = (e) => {
      if (e.target.closest('[data-modal-close]')) closeModal();
    };
  }

  modalBackdrop.addEventListener('click', (e) => {
    if (e.target === modalBackdrop) closeModal();
  });
  modalBackdrop.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      closeModal();
      return;
    }
    trapFocus(modalDialog, e);
  });

  function handleAdd(triggerBtn) {
    const errEl = document.getElementById('pdp-add-error');
    if (!selectedSizeLabel) {
      if (errEl) errEl.textContent = 'Choose a size to add this to your cart.';
      return;
    }
    const res = addToCart({
      slug: product.slug,
      colorSlug: activeColor.slug,
      sizeLabel: selectedSizeLabel,
      qty
    });
    if (!res.ok) {
      if (errEl) errEl.textContent = res.reason;
      return;
    }
    if (errEl) errEl.textContent = '';
    const mainBtn = document.getElementById('pdp-add-btn');
    const stickyBtn = document.getElementById('pdp-sticky-add-btn');
    if (mainBtn) {
      mainBtn.textContent = 'Added \u2713';
      mainBtn.classList.add('is-added');
      window.setTimeout(() => {
        if (document.body.contains(mainBtn)) {
          mainBtn.classList.remove('is-added');
          updatePurchaseState();
        }
      }, 2000);
    }
    if (stickyBtn) {
      stickyBtn.textContent = 'Added \u2713';
      stickyBtn.classList.add('is-added');
      window.setTimeout(() => {
        if (document.body.contains(stickyBtn)) {
          stickyBtn.classList.remove('is-added');
          updatePurchaseState();
        }
      }, 2000);
    }
    openCartDrawer(triggerBtn);
  }

  root.addEventListener('click', (event) => {
    const thumbBtn = event.target.closest('[data-pdp-thumb]');
    if (thumbBtn) {
      const nextIdx = Number(thumbBtn.dataset.pdpThumb || 0);
      if (nextIdx === activeImageIndex) return;
      activeImageIndex = nextIdx;
      updateThumbsInPlace();
      slideDesktopGalleryTo(activeImageIndex);
      return;
    }

    const zoomBtn = event.target.closest('[data-pdp-zoom]');
    if (zoomBtn) {
      openZoomModal(zoomBtn);
      return;
    }

    const colorBtn = event.target.closest('[data-pdp-color]');
    if (colorBtn) {
      const nextColor = product.colors.find((c) => c.slug === colorBtn.dataset.pdpColor);
      if (!nextColor || nextColor.slug === activeColor.slug) return;
      activeColor = nextColor;
      activeImageIndex = 0;
      if (product.sizeSystem === 'one-size' && activeColor.sizes.length === 1) {
        selectedSizeLabel = activeColor.sizes[0].label;
      } else {
        const stillAvail = activeColor.sizes.find((s) => s.label === selectedSizeLabel && s.stock > 0);
        if (!stillAvail) {
          selectedSizeLabel = null;
          selectedWaist = null;
          selectedLength = null;
        }
      }
      syncUrl();
      updateColorUi();
      return;
    }

    const waistBtn = event.target.closest('[data-waist]');
    if (waistBtn) {
      selectedWaist = Number(waistBtn.dataset.waist);
      if (selectedLength) {
        const match = activeColor.sizes.find((s) => s.waist === selectedWaist && s.length === selectedLength && s.stock > 0);
        selectedSizeLabel = match ? match.label : null;
      } else {
        selectedSizeLabel = null;
      }
      syncUrl();
      updateSizesInPlace();
      updatePurchaseState();
      return;
    }

    const lengthBtn = event.target.closest('[data-length]');
    if (lengthBtn) {
      selectedLength = Number(lengthBtn.dataset.length);
      if (!selectedWaist) {
        const firstAvail = activeColor.sizes.find((s) => s.length === selectedLength && s.stock > 0);
        if (firstAvail) selectedWaist = firstAvail.waist;
      }
      if (selectedWaist) {
        const match = activeColor.sizes.find((s) => s.waist === selectedWaist && s.length === selectedLength && s.stock > 0);
        selectedSizeLabel = match ? match.label : null;
      }
      syncUrl();
      updateSizesInPlace();
      updatePurchaseState();
      return;
    }

    const alphaBtn = event.target.closest('[data-alpha-size]');
    if (alphaBtn) {
      selectedSizeLabel = alphaBtn.dataset.alphaSize;
      syncUrl();
      updateSizesInPlace();
      updatePurchaseState();
      return;
    }

    if (event.target.closest('[data-qty-dec]')) {
      if (qty > 1) {
        qty -= 1;
        updatePurchaseState({ qtyChanged: true });
      }
      return;
    }

    if (event.target.closest('[data-qty-inc]')) {
      const sz = getSelectedSizeObj();
      const maxS = sz ? sz.stock : 1;
      if (qty < maxS) {
        qty += 1;
        updatePurchaseState({ qtyChanged: true });
      }
      return;
    }

    const addBtn = event.target.closest('#pdp-add-btn, #pdp-sticky-add-btn');
    if (addBtn) {
      handleAdd(addBtn);
      return;
    }

    const heartBtn = event.target.closest('#pdp-heart-btn');
    if (heartBtn) {
      const active = toggleWishlist(product.slug);
      heartBtn.setAttribute('aria-pressed', active ? 'true' : 'false');
      heartBtn.setAttribute('aria-label', active ? 'Remove from wishlist' : 'Save to wishlist');
      heartBtn.classList.remove('is-popping');
      void heartBtn.offsetWidth;
      heartBtn.classList.add('is-popping');
      const svg = heartBtn.querySelector('svg');
      if (svg) svg.setAttribute('fill', active ? 'currentColor' : 'none');
      return;
    }

    const guideBtn = event.target.closest('[data-open-size-guide]');
    if (guideBtn) {
      openSizeGuide(guideBtn);
      return;
    }

    const notifyToggle = event.target.closest('[data-toggle-notify]');
    if (notifyToggle) {
      const nfWrap = document.getElementById('pdp-notify-wrap');
      if (nfWrap) {
        notifyOpen = !notifyOpen;
        nfWrap.classList.toggle('is-collapsed', !notifyOpen);
        nfWrap.setAttribute('aria-hidden', notifyOpen ? 'false' : 'true');
        notifyToggle.setAttribute('aria-expanded', notifyOpen ? 'true' : 'false');
        if (notifyOpen) nfWrap.querySelector('input')?.focus();
      }
      return;
    }

    const accBtn = event.target.closest('[data-acc-btn]');
    if (accBtn) {
      const expanded = accBtn.getAttribute('aria-expanded') === 'true';
      accBtn.setAttribute('aria-expanded', expanded ? 'false' : 'true');
      const wrap = accBtn.nextElementSibling;
      if (wrap) wrap.classList.toggle('is-collapsed', expanded);
    }
  });

  root.addEventListener('submit', (event) => {
    const nf = event.target.closest('#pdp-notify-form');
    if (!nf) return;
    event.preventDefault();
    const input = document.getElementById('notify-email-input');
    const status = document.getElementById('notify-status');
    const email = input?.value.trim() || '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      if (status) status.textContent = 'Enter a valid email address.';
      return;
    }
    // TODO: connect back-in-stock notification endpoint
    if (status) status.textContent = `Saved ${email}. We will email when this size returns.`;
    if (input) input.value = '';
  });

  window.addEventListener('lotnine:cart-updated', () => {
    const deliveryEl = document.getElementById('pdp-delivery-line');
    if (deliveryEl) deliveryEl.textContent = getShippingLineText();
  });

  mountPdp();
}

main();

import { escapeHtml } from '../lib/catalog.js';

function renderStarsSvg(rating, outOf = 5) {
  const fullCount = Math.round(Number(rating || 5));
  return `
    <span class="reviews-stars" aria-hidden="true">
      ${Array.from({ length: outOf }, (_, i) => {
        const filled = i < fullCount;
        return `
          <svg width="15" height="15" viewBox="0 0 24 24" fill="${filled ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.8">
            <path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z"/>
          </svg>
        `;
      }).join('')}
    </span>
    <span class="sr-only">${escapeHtml(String(rating))} out of 5</span>
  `;
}

export function mountReviewsSection(mountEl, summary, reviews, { onNavigate = null } = {}) {
  if (!mountEl || !reviews?.length) return;

  mountEl.innerHTML = `
    <div class="container">
      <div class="reviews-layout">
        <div class="reviews-summary-col">
          <h2 class="reveal-heading" id="home-reviews-heading">Customer reviews</h2>
          <div class="reviews-summary-score">
            <span class="reviews-avg-num">${escapeHtml(summary.average.toFixed(1))}</span>
            <div class="reviews-avg-meta">
              <div class="reviews-star-line">${renderStarsSvg(summary.average)}</div>
              <p class="label-small">${escapeHtml(summary.label)}</p>
            </div>
          </div>
          <p class="reviews-summary-note">Feedback on fabric weight, cut consistency, delivery, and long-term fades.</p>
        </div>

        <div class="reviews-cards-grid">
          ${reviews
            .map(
              (r) => `
            <article class="review-home-card motion-reveal">
              <div class="review-home-stars">${renderStarsSvg(r.rating)}</div>
              <h3 class="review-home-headline">${escapeHtml(r.headline)}</h3>
              <p class="review-home-body">${escapeHtml(r.body)}</p>
              <div class="review-home-author">
                <span>${escapeHtml(r.author)}</span>
                <span class="review-verified">${escapeHtml(r.verifiedLabel)}</span>
              </div>
              <div class="review-home-product">
                <a href="/products/${encodeURIComponent(r.productSlug)}/" data-review-product-link>${escapeHtml(r.productName)}</a>
                <span class="review-home-fit">${escapeHtml(r.sizeBought)} · ${escapeHtml(r.fitNote)}</span>
              </div>
            </article>
          `
            )
            .join('')}
        </div>
      </div>
    </div>
  `;

  if (onNavigate) {
    mountEl.querySelectorAll('[data-review-product-link]').forEach((a) => {
      a.addEventListener('click', () => onNavigate());
    });
  }
}

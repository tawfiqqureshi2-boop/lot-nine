import { escapeHtml } from '../lib/catalog.js';
import { bindProductGridInteractions, renderProductCardHtml } from './product-card.js';

export function renderProductRow(
  mountEl,
  { id = '', heading, viewAllLabel = 'View all', viewAllHref = '/shop/', products = [], allProducts = [], eager = false, onNavigate = null }
) {
  if (!mountEl) return;
  const shown = products.slice(0, 4);

  mountEl.innerHTML = `
    <div class="container">
      <div class="home-section-head">
        <h2 class="reveal-heading" id="${escapeHtml(id)}-heading">${escapeHtml(heading)}</h2>
        <a class="row-view-all" href="${escapeHtml(viewAllHref)}" data-row-view-all>${escapeHtml(viewAllLabel)}</a>
      </div>
      <div class="product-grid product-row-grid" id="${escapeHtml(id)}-grid">
        ${shown.map((p) => renderProductCardHtml(p, { eager })).join('')}
      </div>
    </div>
  `;

  if (onNavigate) {
    mountEl.querySelector('[data-row-view-all]')?.addEventListener('click', () => onNavigate());
  }

  const gridEl = mountEl.querySelector(`#${id}-grid`);
  bindProductGridInteractions(gridEl, allProducts.length ? allProducts : shown, {
    onProductLinkClick: onNavigate
  });
}

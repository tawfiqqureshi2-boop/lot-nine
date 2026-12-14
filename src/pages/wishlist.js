import { getAllProducts } from '../lib/catalog.js';
import { getWishlist } from '../lib/store.js';
import { initShell } from '../components/header-footer.js';
import { bindProductGridInteractions, renderProductCardHtml } from '../components/product-card.js';

const ALL_PRODUCTS = getAllProducts();

function main() {
  initShell();
  const root = document.getElementById('wishlist-root');
  if (!root) return;

  function render() {
    const slugs = getWishlist();
    const items = slugs.map((s) => ALL_PRODUCTS.find((p) => p.slug === s)).filter(Boolean);

    if (!items.length) {
      root.innerHTML = `
        <div class="cart-empty-state">
          <h2>No saved items yet.</h2>
          <p>Tap the heart on any piece to save it here for comparison.</p>
          <a class="btn" href="/shop/">Explore denim</a>
        </div>
      `;
      return;
    }

    root.innerHTML = `
      <div class="product-grid" id="wishlist-grid">
        ${items.map((p, idx) => renderProductCardHtml(p, { eager: idx < 4 })).join('')}
      </div>
    `;
    bindProductGridInteractions(document.getElementById('wishlist-grid'), ALL_PRODUCTS);
  }

  window.addEventListener('lotnine:wishlist-updated', render);
  render();
}

main();

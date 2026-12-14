import { SITE, formatPrice } from '../config/site.js';
import { buildProductPictureHtml, escapeHtml } from '../lib/catalog.js';
import {
  getCart,
  getCartSubtotal,
  getDiscountAmount,
  getMaxStock,
  getPromoCode,
  removeFromCart,
  setPromoCode,
  updateCartQty
} from '../lib/store.js';
import { initShell } from '../components/header-footer.js';

function main() {
  initShell();
  const root = document.getElementById('cart-page-root');
  if (!root) return;

  function render() {
    const cart = getCart();
    const subtotal = getCartSubtotal();
    const promo = getPromoCode();
    const discount = getDiscountAmount(subtotal);
    const afterDiscount = Math.max(0, subtotal - discount);
    const shipping = afterDiscount >= SITE.FREE_SHIPPING_THRESHOLD || afterDiscount === 0 ? 0 : SITE.SHIPPING_METHODS[0].price;
    const total = afterDiscount + shipping;
    const remaining = Math.max(0, SITE.FREE_SHIPPING_THRESHOLD - afterDiscount);

    if (!cart.length) {
      root.innerHTML = `
        <div class="cart-empty-state">
          <h2>Your bag is empty.</h2>
          <p>Browse jeans, jackets, shirts, and seasonal denim weights.</p>
          <a class="btn" href="/shop/">Shop denim</a>
        </div>
      `;
      return;
    }

    root.innerHTML = `
      <div class="two-col-layout">
        <div>
          <p style="margin-bottom:16px;font-size:var(--fs-small);color:var(--ink-muted);">
            ${remaining > 0 ? `Add ${formatPrice(remaining)} more for free standard shipping.` : 'Your order qualifies for free standard shipping.'}
          </p>
          <ul class="cart-items-list">
            ${cart
              .map((item) => {
                const maxStock = getMaxStock(item.slug, item.colorSlug, item.sizeLabel);
                return `
                  <li class="cart-item-row" data-slug="${escapeHtml(item.slug)}" data-color="${escapeHtml(item.colorSlug)}" data-size="${escapeHtml(item.sizeLabel)}">
                    <a class="cart-item-thumb img-frame" href="/products/${escapeHtml(item.slug)}/?color=${escapeHtml(item.colorSlug)}">
                      ${buildProductPictureHtml({ basePath: item.imageBase, alt: item.name, sizes: '80px', width: 400, height: 500, eager: true })}
                    </a>
                    <div class="cart-item-info">
                      <div class="cart-item-top">
                        <a class="cart-item-title" href="/products/${escapeHtml(item.slug)}/?color=${escapeHtml(item.colorSlug)}">${escapeHtml(item.name)}</a>
                        <span>${formatPrice(item.price * item.qty)}</span>
                      </div>
                      <div class="cart-item-meta">Wash: ${escapeHtml(item.colorName)} · Size: ${escapeHtml(item.sizeLabel)}</div>
                      <div class="cart-item-controls">
                        <div class="qty-stepper" aria-label="Quantity for ${escapeHtml(item.name)}">
                          <button type="button" data-cart-action="dec" aria-label="Decrease quantity">&minus;</button>
                          <span>${item.qty}</span>
                          <button type="button" data-cart-action="inc" ${item.qty >= maxStock ? 'disabled' : ''} aria-label="Increase quantity">+</button>
                        </div>
                        <button type="button" class="cart-remove-btn" data-cart-action="remove">Remove</button>
                      </div>
                    </div>
                  </li>
                `;
              })
              .join('')}
          </ul>
        </div>

        <aside class="summary-box summary-box-sticky" aria-label="Order summary">
          <h2>Order summary</h2>
          <div class="summary-row"><span>Subtotal</span><span>${formatPrice(subtotal)}</span></div>
          ${discount > 0 ? `<div class="summary-row"><span>Promo (${escapeHtml(promo)})</span><span>-${formatPrice(discount)}</span></div>` : ''}
          <div class="summary-row"><span>Estimated shipping</span><span>${shipping === 0 ? 'Free' : formatPrice(shipping)}</span></div>
          <div class="summary-row summary-total"><span>Estimated total</span><span>${formatPrice(total)}</span></div>

          <form class="promo-form" id="cart-promo-form">
            <label class="sr-only" for="promo-input">Promo code</label>
            <input id="promo-input" class="input" type="text" placeholder="Promo code (try LOT10)" value="${escapeHtml(promo)}">
            <button type="submit" class="btn btn-secondary">Apply</button>
          </form>
          <p class="label-small" id="promo-msg" aria-live="polite"></p>

          <a class="btn" href="/checkout/">Checkout</a>
          <a class="btn btn-secondary" href="/shop/">Continue shopping</a>
        </aside>
      </div>
    `;
  }

  root.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-cart-action]');
    if (!btn) return;
    const row = btn.closest('.cart-item-row');
    if (!row) return;
    const { slug, color, size } = row.dataset;
    const current = getCart().find((i) => i.slug === slug && i.colorSlug === color && i.sizeLabel === size);
    if (!current) return;
    const action = btn.dataset.cartAction;
    if (action === 'inc') updateCartQty(slug, color, size, current.qty + 1);
    else if (action === 'dec') updateCartQty(slug, color, size, current.qty - 1);
    else if (action === 'remove') removeFromCart(slug, color, size);
  });

  root.addEventListener('submit', (event) => {
    const form = event.target.closest('#cart-promo-form');
    if (!form) return;
    event.preventDefault();
    const input = document.getElementById('promo-input');
    const code = input?.value.trim().toUpperCase() || '';
    setPromoCode(code);
    const msg = document.getElementById('promo-msg');
    if (msg) {
      msg.textContent = code === 'LOT10' ? 'LOT10 applied (10% off).' : code ? 'Code not recognized. Try LOT10.' : 'Promo cleared.';
    }
  });

  window.addEventListener('lotnine:cart-updated', render);
  render();
}

main();

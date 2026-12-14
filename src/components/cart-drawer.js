import { SITE, formatPrice } from '../config/site.js';
import {
  getCart,
  getCartSubtotal,
  updateCartQty,
  removeFromCart,
  getMaxStock
} from '../lib/store.js';
import { buildProductPictureHtml, escapeHtml, trapFocus } from '../lib/catalog.js';
import { lockBodyScroll, unlockBodyScroll } from '../lib/scroll-lock.js';

let drawerEl = null;
let backdropEl = null;
let liveRegionEl = null;
let lastTriggerEl = null;

function renderDrawerContent() {
  if (!drawerEl) return;
  const cart = getCart();
  const subtotal = getCartSubtotal();
  const remaining = Math.max(0, SITE.FREE_SHIPPING_THRESHOLD - subtotal);
  const progressPct = Math.min(100, Math.round((subtotal / SITE.FREE_SHIPPING_THRESHOLD) * 100));

  const shippingMsg =
    remaining > 0
      ? `Add ${formatPrice(remaining)} more for free shipping.`
      : 'Your order qualifies for free standard shipping.';

  const bodyHtml = cart.length
    ? `
      <ul class="cart-items-list">
        ${cart
          .map((item) => {
            const maxStock = getMaxStock(item.slug, item.colorSlug, item.sizeLabel);
            const atMax = item.qty >= maxStock;
            return `
              <li class="cart-item-row" data-slug="${escapeHtml(item.slug)}" data-color="${escapeHtml(item.colorSlug)}" data-size="${escapeHtml(item.sizeLabel)}">
                <a class="cart-item-thumb img-frame" href="/products/${escapeHtml(item.slug)}/?color=${escapeHtml(item.colorSlug)}">
                  ${buildProductPictureHtml({
                    basePath: item.imageBase,
                    alt: item.name,
                    sizes: '80px',
                    width: 400,
                    height: 500,
                    eager: true
                  })}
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
                      <button type="button" data-cart-action="inc" ${atMax ? 'disabled' : ''} aria-label="Increase quantity">+</button>
                    </div>
                    <button type="button" class="cart-remove-btn" data-cart-action="remove">Remove</button>
                  </div>
                </div>
              </li>
            `;
          })
          .join('')}
      </ul>
    `
    : `
      <div class="cart-empty-state">
        <p>Your bag is empty.</p>
        <a class="btn" href="/shop/">Browse denim</a>
      </div>
    `;

  const footerHtml = cart.length
    ? `
      <div class="drawer-footer">
        <div class="drawer-subtotal-row">
          <span>Subtotal</span>
          <span>${formatPrice(subtotal)}</span>
        </div>
        <div class="drawer-actions">
          <a class="btn" href="/checkout/">Checkout</a>
          <a class="btn btn-secondary" href="/cart/">View cart</a>
        </div>
      </div>
    `
    : '';

  drawerEl.innerHTML = `
    <div class="drawer-header">
      <h2 id="cart-drawer-title">Bag (${cart.reduce((s, i) => s + i.qty, 0)})</h2>
      <button type="button" class="drawer-close-btn" data-drawer-close aria-label="Close bag">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true">
          <path d="M18 6L6 18M6 6l12 12"/>
        </svg>
      </button>
    </div>
    <div class="drawer-shipping-bar">
      <p>${escapeHtml(shippingMsg)}</p>
      <div class="shipping-progress-track" aria-hidden="true">
        <div class="shipping-progress-fill" style="width:${progressPct}%"></div>
      </div>
    </div>
    <div class="drawer-body">${bodyHtml}</div>
    ${footerHtml}
  `;
}

function forceResetCartDrawer() {
  if (!drawerEl || !backdropEl) return;
  backdropEl.classList.remove('is-open');
  drawerEl.classList.remove('is-open');
  backdropEl.hidden = true;
  drawerEl.hidden = true;
}

export function openCartDrawer(triggerEl = null) {
  if (!drawerEl || !backdropEl) return;
  lastTriggerEl = triggerEl || document.activeElement;
  renderDrawerContent();
  backdropEl.hidden = false;
  drawerEl.hidden = false;
  requestAnimationFrame(() => {
    backdropEl.classList.add('is-open');
    drawerEl.classList.add('is-open');
  });
  lockBodyScroll('cart-drawer', forceResetCartDrawer);
  const closeBtn = drawerEl.querySelector('[data-drawer-close]');
  closeBtn?.focus();
}

export function closeCartDrawer({ restoreFocus = true } = {}) {
  if (!drawerEl || !backdropEl) return;
  forceResetCartDrawer();
  unlockBodyScroll('cart-drawer');
  if (restoreFocus && lastTriggerEl && typeof lastTriggerEl.focus === 'function') {
    lastTriggerEl.focus();
  }
}

export function mountCartDrawer() {
  if (document.getElementById('cart-drawer')) return;

  backdropEl = document.createElement('div');
  backdropEl.className = 'drawer-backdrop';
  backdropEl.hidden = true;

  drawerEl = document.createElement('aside');
  drawerEl.id = 'cart-drawer';
  drawerEl.className = 'cart-drawer';
  drawerEl.setAttribute('role', 'dialog');
  drawerEl.setAttribute('aria-modal', 'true');
  drawerEl.setAttribute('aria-labelledby', 'cart-drawer-title');
  drawerEl.hidden = true;

  liveRegionEl = document.createElement('div');
  liveRegionEl.className = 'sr-only';
  liveRegionEl.setAttribute('aria-live', 'polite');

  document.body.append(backdropEl, drawerEl, liveRegionEl);

  backdropEl.addEventListener('click', closeCartDrawer);

  drawerEl.addEventListener('click', (event) => {
    if (event.target.closest('a[href]')) {
      closeCartDrawer({ restoreFocus: false });
      return;
    }
    if (event.target.closest('[data-drawer-close]')) {
      closeCartDrawer();
      return;
    }
    const actionBtn = event.target.closest('[data-cart-action]');
    if (!actionBtn) return;
    const row = actionBtn.closest('.cart-item-row');
    if (!row) return;
    const { slug, color, size } = row.dataset;
    const action = actionBtn.dataset.cartAction;
    const current = getCart().find((i) => i.slug === slug && i.colorSlug === color && i.sizeLabel === size);
    if (!current) return;

    if (action === 'inc') {
      updateCartQty(slug, color, size, current.qty + 1);
      liveRegionEl.textContent = `Increased ${current.name} quantity to ${current.qty + 1}.`;
    } else if (action === 'dec') {
      updateCartQty(slug, color, size, current.qty - 1);
      liveRegionEl.textContent = `Updated ${current.name} quantity.`;
    } else if (action === 'remove') {
      removeFromCart(slug, color, size);
      liveRegionEl.textContent = `Removed ${current.name} from your bag.`;
    }
  });

  drawerEl.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeCartDrawer();
      return;
    }
    trapFocus(drawerEl, event);
  });

  window.addEventListener('lotnine:cart-updated', (e) => {
    renderDrawerContent();
    if (e.detail?.added && liveRegionEl) {
      liveRegionEl.textContent = `Added ${e.detail.added.name}, size ${e.detail.added.sizeLabel} to your bag.`;
    }
  });
}

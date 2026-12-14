import { SITE, formatPrice } from '../config/site.js';
import { escapeHtml } from '../lib/catalog.js';
import {
  clearCart,
  getCart,
  getCartSubtotal,
  getDiscountAmount,
  saveLastOrder
} from '../lib/store.js';
import { initShell } from '../components/header-footer.js';

function main() {
  initShell();

  const root = document.getElementById('checkout-root');
  if (!root) return;

  const cart = getCart();
  if (!cart.length) {
    root.innerHTML = `
      <div class="cart-empty-state">
        <h2>Your bag is empty.</h2>
        <p>Add an item before checking out.</p>
        <a class="btn" href="/shop/">Shop denim</a>
      </div>
    `;
    return;
  }

  let selectedShippingId = SITE.SHIPPING_METHODS[0].id;
  let mobileCollapsed = true;

  function calcTotals() {
    const subtotal = getCartSubtotal();
    const discount = getDiscountAmount(subtotal);
    const afterDiscount = Math.max(0, subtotal - discount);
    const method = SITE.SHIPPING_METHODS.find((m) => m.id === selectedShippingId) || SITE.SHIPPING_METHODS[0];
    const shippingCost = method.freeOverThreshold && afterDiscount >= SITE.FREE_SHIPPING_THRESHOLD ? 0 : method.price;
    const total = afterDiscount + shippingCost;
    return { subtotal, discount, shippingCost, total, method };
  }

  function renderSummaryOnly() {
    const { subtotal, discount, shippingCost, total } = calcTotals();
    const sumBox = document.getElementById('checkout-summary-box');
    const toggleBtn = document.getElementById('mobile-summary-toggle');
    if (toggleBtn) {
      toggleBtn.innerHTML = `<span>Order summary (${cart.reduce((s, i) => s + i.qty, 0)} items)</span><span>${formatPrice(total)}</span>`;
    }
    if (!sumBox) return;
    sumBox.innerHTML = `
      <h2>Order summary</h2>
      <ul style="display:flex;flex-direction:column;gap:8px;padding-bottom:8px;border-bottom:1px solid var(--line);">
        ${cart
          .map(
            (i) => `
            <li class="summary-row">
              <span style="font-size:var(--fs-small);">${escapeHtml(i.name)} (${escapeHtml(i.sizeLabel)}) &times; ${i.qty}</span>
              <span style="font-size:var(--fs-small);">${formatPrice(i.price * i.qty)}</span>
            </li>
          `
          )
          .join('')}
      </ul>
      <div class="summary-row"><span>Subtotal</span><span>${formatPrice(subtotal)}</span></div>
      ${discount > 0 ? `<div class="summary-row"><span>Discount</span><span>-${formatPrice(discount)}</span></div>` : ''}
      <div class="summary-row"><span>Shipping</span><span>${shippingCost === 0 ? 'Free' : formatPrice(shippingCost)}</span></div>
      <div class="summary-row summary-total"><span>Total</span><span>${formatPrice(total)}</span></div>
    `;
  }

  const { subtotal } = calcTotals();

  root.innerHTML = `
    <div class="two-col-layout">
      <div>
        <button type="button" class="mobile-summary-toggle" id="mobile-summary-toggle" aria-expanded="false"></button>
        <div class="checkout-summary-content" id="checkout-summary-mobile-wrap" data-mobile-collapsed="true">
          <div id="checkout-summary-mobile-clone"></div>
        </div>

        <form class="checkout-form" id="checkout-form" novalidate>
          <section class="checkout-section" aria-labelledby="co-ship-h">
            <h2 id="co-ship-h">Shipping</h2>
            <div class="form-grid-2">
              <div class="field-group">
                <label class="field-label" for="co-fullname">Full name</label>
                <input id="co-fullname" name="fullName" class="input" type="text" autocomplete="name" required>
                <p class="field-error" id="err-fullName"></p>
              </div>
              <div class="field-group">
                <label class="field-label" for="co-email">Email</label>
                <input id="co-email" name="email" class="input" type="email" autocomplete="email" inputmode="email" required placeholder="you@example.com">
                <p class="field-error" id="err-email"></p>
              </div>
            </div>
            <div class="field-group">
              <label class="field-label" for="co-address">Street address</label>
              <input id="co-address" name="address" class="input" type="text" autocomplete="street-address" required>
              <p class="field-error" id="err-address"></p>
            </div>
            <div class="form-grid-2">
              <div class="field-group">
                <label class="field-label" for="co-city">City</label>
                <input id="co-city" name="city" class="input" type="text" autocomplete="address-level2" required>
                <p class="field-error" id="err-city"></p>
              </div>
              <div class="field-group">
                <label class="field-label" for="co-postal">Postal code</label>
                <input id="co-postal" name="postal" class="input" type="text" autocomplete="postal-code" inputmode="numeric" required>
                <p class="field-error" id="err-postal"></p>
              </div>
            </div>
          </section>

          <section class="checkout-section" aria-labelledby="co-method-h">
            <h2 id="co-method-h">Shipping method</h2>
            <div class="form-grid-2">
              ${SITE.SHIPPING_METHODS.map((m, idx) => {
                const priceLabel = m.freeOverThreshold && subtotal >= SITE.FREE_SHIPPING_THRESHOLD ? 'Free' : formatPrice(m.price);
                return `
                  <label class="radio-card">
                    <span class="radio-card-left">
                      <input type="radio" name="shippingMethod" value="${escapeHtml(m.id)}" ${idx === 0 ? 'checked' : ''}>
                      <span>${escapeHtml(m.label)}</span>
                    </span>
                    <span>${priceLabel}</span>
                  </label>
                `;
              }).join('')}
            </div>
          </section>

          <section class="checkout-section" aria-labelledby="co-pay-h">
            <h2 id="co-pay-h">Payment</h2>
            <p class="label-small">${SITE.PAYMENT_METHODS.join(' · ')} (placeholder — no charge is made)</p>
            <div class="field-group">
              <label class="field-label" for="co-card">Card number</label>
              <input id="co-card" name="cardNumber" class="input" type="text" autocomplete="cc-number" inputmode="numeric" placeholder="4242 4242 4242 4242" required>
              <p class="field-error" id="err-cardNumber"></p>
            </div>
            <div class="form-grid-2">
              <div class="field-group">
                <label class="field-label" for="co-exp">Expiry (MM/YY)</label>
                <input id="co-exp" name="cardExp" class="input" type="text" autocomplete="cc-exp" inputmode="numeric" placeholder="09/29" required>
                <p class="field-error" id="err-cardExp"></p>
              </div>
              <div class="field-group">
                <label class="field-label" for="co-cvc">CVC</label>
                <input id="co-cvc" name="cardCvc" class="input" type="text" autocomplete="cc-csc" inputmode="numeric" placeholder="123" required>
                <p class="field-error" id="err-cardCvc"></p>
              </div>
            </div>
          </section>

          <button type="submit" class="btn" id="place-order-btn">Place order</button>
        </form>
      </div>

      <aside class="summary-box summary-box-sticky" id="checkout-summary-box" aria-label="Order summary"></aside>
    </div>
  `;

  renderSummaryOnly();

  const mobileToggle = document.getElementById('mobile-summary-toggle');
  const mobileWrap = document.getElementById('checkout-summary-mobile-wrap');
  const mobileClone = document.getElementById('checkout-summary-mobile-clone');
  const desktopBox = document.getElementById('checkout-summary-box');

  mobileToggle?.addEventListener('click', () => {
    mobileCollapsed = !mobileCollapsed;
    mobileWrap.setAttribute('data-mobile-collapsed', mobileCollapsed ? 'true' : 'false');
    mobileToggle.setAttribute('aria-expanded', mobileCollapsed ? 'false' : 'true');
    if (!mobileCollapsed && mobileClone && desktopBox) {
      mobileClone.innerHTML = `<div class="summary-box" style="margin-bottom:24px;">${desktopBox.innerHTML}</div>`;
    }
  });

  const form = document.getElementById('checkout-form');
  form?.addEventListener('change', (e) => {
    if (e.target.name === 'shippingMethod') {
      selectedShippingId = e.target.value;
      renderSummaryOnly();
      if (!mobileCollapsed && mobileClone && desktopBox) {
        mobileClone.innerHTML = `<div class="summary-box" style="margin-bottom:24px;">${desktopBox.innerHTML}</div>`;
      }
    }
  });

  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    const data = new FormData(form);
    const errors = {};

    const email = String(data.get('email') || '').trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'Enter a valid email address.';

    const requiredFields = [
      ['fullName', 'Enter your full name.'],
      ['address', 'Enter a street address.'],
      ['city', 'Enter a city.'],
      ['postal', 'Enter a postal code.']
    ];
    requiredFields.forEach(([field, msg]) => {
      if (!String(data.get(field) || '').trim()) errors[field] = msg;
    });

    const digits = String(data.get('cardNumber') || '').replace(/\D/g, '');
    if (digits.length < 12) errors.cardNumber = 'Enter at least 12 card digits (placeholder).';
    if (!/^\d{2}\/\d{2}$/.test(String(data.get('cardExp') || '').trim())) errors.cardExp = 'Use MM/YY format.';
    if (!/^\d{3,4}$/.test(String(data.get('cardCvc') || '').trim())) errors.cardCvc = 'Enter 3 or 4 digits.';

    ['fullName', 'email', 'address', 'city', 'postal', 'cardNumber', 'cardExp', 'cardCvc'].forEach((f) => {
      const errEl = document.getElementById(`err-${f}`);
      const inputEl = form.elements[f];
      if (errEl) errEl.textContent = errors[f] || '';
      if (inputEl && inputEl.setAttribute) inputEl.setAttribute('aria-invalid', errors[f] ? 'true' : 'false');
    });

    if (Object.keys(errors).length) {
      const firstErrField = Object.keys(errors)[0];
      form.elements[firstErrField]?.focus();
      return;
    }

    const { subtotal: sub, discount, shippingCost, total, method } = calcTotals();
    // TODO: submit order to backend order API and payment provider
    const order = {
      orderId: `L9-${Math.floor(100000 + Math.random() * 900000)}`,
      placedAt: new Date().toISOString(),
      email,
      shippingName: String(data.get('fullName')).trim(),
      address: `${String(data.get('address')).trim()}, ${String(data.get('city')).trim()} ${String(data.get('postal')).trim()}`,
      shippingMethod: method.label,
      items: cart,
      subtotal: sub,
      discount,
      shippingCost,
      total
    };

    saveLastOrder(order);
    clearCart();
    window.location.href = '/checkout/confirmation/';
  });
}

main();

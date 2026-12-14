import { formatPrice } from '../config/site.js';
import { escapeHtml } from '../lib/catalog.js';
import { getLastOrder } from '../lib/store.js';
import { initShell } from '../components/header-footer.js';

function main() {
  initShell();
  const root = document.getElementById('confirmation-root');
  if (!root) return;

  const order = getLastOrder();
  if (!order) {
    root.innerHTML = `
      <div class="confirmation-box">
        <h2>No recent order found</h2>
        <p>Return to the shop to browse denim and place an order.</p>
        <a class="btn" href="/shop/">Back to shop</a>
      </div>
    `;
    return;
  }

  root.innerHTML = `
    <div class="confirmation-box">
      <p class="label-small">Order ${escapeHtml(order.orderId)}</p>
      <h2>Thank you, ${escapeHtml(order.shippingName)}</h2>
      <p>A placeholder confirmation summary is shown below for ${escapeHtml(order.email)}.</p>
      <div>
        <div class="label-small">Shipping to</div>
        <p>${escapeHtml(order.address)}</p>
        <p class="label-small" style="margin-top:4px;">${escapeHtml(order.shippingMethod)}</p>
      </div>
      <ul style="display:flex;flex-direction:column;gap:8px;padding:12px 0;border-top:1px solid var(--line);border-bottom:1px solid var(--line);">
        ${order.items
          .map(
            (i) => `
            <li class="summary-row">
              <span>${escapeHtml(i.name)} · Size ${escapeHtml(i.sizeLabel)} &times; ${i.qty}</span>
              <span>${formatPrice(i.price * i.qty)}</span>
            </li>
          `
          )
          .join('')}
      </ul>
      <div class="summary-row"><span>Subtotal</span><span>${formatPrice(order.subtotal)}</span></div>
      ${order.discount > 0 ? `<div class="summary-row"><span>Discount</span><span>-${formatPrice(order.discount)}</span></div>` : ''}
      <div class="summary-row"><span>Shipping</span><span>${order.shippingCost === 0 ? 'Free' : formatPrice(order.shippingCost)}</span></div>
      <div class="summary-row summary-total"><span>Total</span><span>${formatPrice(order.total)}</span></div>
      <div style="display:flex;flex-wrap:wrap;gap:12px;margin-top:8px;">
        <a class="btn" href="/shop/">Continue shopping</a>
        <button type="button" class="btn btn-secondary" onclick="window.print()">Print receipt</button>
      </div>
    </div>
  `;
}

main();

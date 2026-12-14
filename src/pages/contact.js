import { SITE } from '../config/site.js';
import { escapeHtml } from '../lib/catalog.js';
import { initShell } from '../components/header-footer.js';
import { mountCustomSelect } from '../components/custom-select.js';

function main() {
  initShell();
  const infoMount = document.getElementById('contact-details-mount');
  if (infoMount) {
    infoMount.innerHTML = `
      <div class="info-card">
        <h2>Studio &amp; Support</h2>
        <p>Email: <a href="mailto:${escapeHtml(SITE.CONTACT.email)}">${escapeHtml(SITE.CONTACT.email)}</a></p>
        <p>Phone: ${escapeHtml(SITE.CONTACT.phone)}</p>
        <p>Hours: ${escapeHtml(SITE.CONTACT.hours)}</p>
        <p>Address: ${escapeHtml(SITE.CONTACT.address)}</p>
      </div>
    `;
  }

  const topicMount = document.getElementById('ct-topic-mount');
  const topicSelect = mountCustomSelect(topicMount, {
    label: 'Topic',
    value: 'Sizing & fit',
    options: [
      { value: 'Sizing & fit', label: 'Sizing & fit' },
      { value: 'Order status', label: 'Order status' },
      { value: 'Returns & exchanges', label: 'Returns & exchanges' }
    ]
  });

  const form = document.getElementById('contact-form');
  const status = document.getElementById('contact-status');
  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    const email = form.elements.email.value.trim();
    const message = form.elements.message.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !message) {
      if (status) status.textContent = 'Enter a valid email and your message.';
      return;
    }
    const topic = topicSelect?.getValue() || 'Sizing & fit';
    // TODO: connect contact form endpoint
    if (status) status.textContent = `Message recorded under "${topic}" (placeholder). We reply within one business day.`;
    form.reset();
  });
}

main();

import { SITE, formatPrice } from '../config/site.js';
import { getAllProducts, escapeHtml, trapFocus } from '../lib/catalog.js';
import { getCartCount, getWishlist } from '../lib/store.js';
import { lockBodyScroll, unlockBodyScroll } from '../lib/scroll-lock.js';
import { mountCartDrawer, openCartDrawer } from './cart-drawer.js';

function updateBadges(bumpCart = false) {
  const cartCount = getCartCount();
  const wishCount = getWishlist().length;

  const cartPill = document.getElementById('header-cart-count');
  const wishPill = document.getElementById('header-wishlist-count');

  if (cartPill) {
    cartPill.textContent = String(cartCount);
    cartPill.classList.toggle('is-empty', cartCount === 0);
    if (bumpCart) {
      cartPill.classList.remove('is-bumping');
      void cartPill.offsetWidth;
      cartPill.classList.add('is-bumping');
    }
  }
  if (wishPill) {
    wishPill.textContent = String(wishCount);
    wishPill.classList.toggle('is-empty', wishCount === 0);
  }
}

function setupHeaderSearch() {
  const searchWrap = document.getElementById('header-search-wrap');
  const openMobileBtn = document.getElementById('header-search-trigger');
  const closeMobileBtn = document.getElementById('header-search-close');
  const form = document.getElementById('header-search-form');
  const input = document.getElementById('header-search-input');
  const clearBtn = document.getElementById('header-search-clear');
  const dropdown = document.getElementById('search-suggestions');
  if (!searchWrap || !form || !input || !dropdown) return;

  const currentQ = new URLSearchParams(window.location.search).get('q') || '';
  if (currentQ) {
    input.value = currentQ;
    if (clearBtn) clearBtn.hidden = false;
  }

  let activeIndex = -1;
  let items = [];

  function hideSuggestions() {
    dropdown.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    activeIndex = -1;
  }

  function renderSuggestions(query) {
    const q = query.trim().toLowerCase();
    if (!q) {
      hideSuggestions();
      return;
    }

    const products = getAllProducts();
    const matchingCategories = SITE.COLLECTIONS.filter((c) => c.name.toLowerCase().includes(q)).slice(0, 3);
    const matchingProducts = products
      .filter((p) => {
        const hay = `${p.name} ${p.category} ${p.descriptor} ${p.colors.map((c) => c.name).join(' ')}`.toLowerCase();
        return hay.includes(q);
      })
      .slice(0, 5);

    if (!matchingCategories.length && !matchingProducts.length) {
      dropdown.innerHTML = `<div class="search-group-label">No instant matches — press Enter to search all items</div>`;
      dropdown.hidden = false;
      input.setAttribute('aria-expanded', 'true');
      items = [];
      return;
    }

    let html = '';
    if (matchingCategories.length) {
      html += `<div class="search-group-label">Collections</div>`;
      html += matchingCategories
        .map(
          (c) => `
          <a class="search-suggestion-item" role="option" href="/collections/${escapeHtml(c.slug)}/">
            <span>${escapeHtml(c.name)}</span>
            <span class="search-suggestion-meta">Collection</span>
          </a>`
        )
        .join('');
    }
    if (matchingProducts.length) {
      html += `<div class="search-group-label">Products</div>`;
      html += matchingProducts
        .map(
          (p) => `
          <a class="search-suggestion-item" role="option" href="/products/${escapeHtml(p.slug)}/">
            <span>${escapeHtml(p.name)}, ${escapeHtml(p.colors[0].name)}</span>
            <span class="search-suggestion-meta">${formatPrice(p.price)}</span>
          </a>`
        )
        .join('');
    }

    dropdown.innerHTML = html;
    dropdown.hidden = false;
    input.setAttribute('aria-expanded', 'true');
    items = Array.from(dropdown.querySelectorAll('.search-suggestion-item'));
    activeIndex = -1;
  }

  input.addEventListener('input', () => {
    if (clearBtn) clearBtn.hidden = !input.value;
    renderSuggestions(input.value);
  });

  input.addEventListener('focus', () => {
    if (input.value.trim()) renderSuggestions(input.value);
  });

  input.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      hideSuggestions();
      searchWrap.classList.remove('is-open-mobile');
      return;
    }
    if (!items.length) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      activeIndex = (activeIndex + 1) % items.length;
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      activeIndex = (activeIndex - 1 + items.length) % items.length;
    } else if (event.key === 'Enter' && activeIndex >= 0) {
      event.preventDefault();
      items[activeIndex].click();
      return;
    } else {
      return;
    }
    items.forEach((el, idx) => el.classList.toggle('is-highlighted', idx === activeIndex));
  });

  const isShopPage = window.location.pathname === '/shop/' || window.location.pathname === '/shop/index.html';

  clearBtn?.addEventListener('click', () => {
    input.value = '';
    clearBtn.hidden = true;
    hideSuggestions();
    input.focus();
    if (isShopPage) {
      window.dispatchEvent(new CustomEvent('lotnine:search-submit', { detail: { q: '' } }));
    }
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const q = input.value.trim();
    hideSuggestions();
    searchWrap.classList.remove('is-open-mobile');
    if (isShopPage) {
      window.dispatchEvent(new CustomEvent('lotnine:search-submit', { detail: { q } }));
    } else {
      const target = q ? `/shop/?q=${encodeURIComponent(q)}` : '/shop/';
      window.location.href = target;
    }
  });

  openMobileBtn?.addEventListener('click', () => {
    searchWrap.classList.add('is-open-mobile');
    input.focus();
  });

  closeMobileBtn?.addEventListener('click', () => {
    searchWrap.classList.remove('is-open-mobile');
    hideSuggestions();
    openMobileBtn?.focus();
  });

  document.addEventListener('click', (event) => {
    if (!searchWrap.contains(event.target) && event.target !== openMobileBtn) {
      hideSuggestions();
    }
  });
}

function setupNewsletter() {
  const form = document.getElementById('footer-newsletter-form');
  const input = document.getElementById('footer-newsletter-email');
  const msg = document.getElementById('footer-newsletter-msg');
  if (!form || !input || !msg) return;

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const val = input.value.trim();
    const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
    if (!valid) {
      input.setAttribute('aria-invalid', 'true');
      msg.textContent = 'Enter a valid email address.';
      msg.classList.add('is-error');
      return;
    }
    input.setAttribute('aria-invalid', 'false');
    msg.classList.remove('is-error');
    // TODO: connect newsletter signup endpoint
    msg.textContent = `Subscribed ${val} for seasonal denim drops.`;
    input.value = '';
  });
}

function setupMobileNavDrawer() {
  const trigger = document.getElementById('header-menu-trigger');
  const drawer = document.getElementById('mobile-nav-drawer');
  const backdrop = document.getElementById('mobile-nav-backdrop');
  const closeBtn = document.getElementById('mobile-nav-close');
  if (!trigger || !drawer || !backdrop) return;

  function forceResetClosed() {
    backdrop.classList.remove('is-open');
    drawer.classList.remove('is-open');
    backdrop.hidden = true;
    drawer.hidden = true;
    trigger.setAttribute('aria-expanded', 'false');
  }

  function open() {
    backdrop.hidden = false;
    drawer.hidden = false;
    requestAnimationFrame(() => {
      backdrop.classList.add('is-open');
      drawer.classList.add('is-open');
    });
    trigger.setAttribute('aria-expanded', 'true');
    lockBodyScroll('mobile-nav', forceResetClosed);
    closeBtn?.focus();
  }

  function close({ restoreFocus = true } = {}) {
    forceResetClosed();
    unlockBodyScroll('mobile-nav');
    if (restoreFocus) trigger.focus();
  }

  trigger.addEventListener('click', open);
  closeBtn?.addEventListener('click', () => close());
  backdrop.addEventListener('click', () => close());
  drawer.addEventListener('click', (event) => {
    if (event.target.closest('.mobile-nav-links a[href]')) {
      close({ restoreFocus: false });
    }
  });
  window.addEventListener(
    'resize',
    () => {
      if (window.innerWidth >= 900 && !drawer.hidden) {
        close({ restoreFocus: false });
      }
    },
    { passive: true }
  );
  drawer.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
      return;
    }
    trapFocus(drawer, event);
  });
}

export function initShell() {
  const headerMount = document.getElementById('site-header-mount');
  const footerMount = document.getElementById('site-footer-mount');
  const currentPath = window.location.pathname;

  const navItems = [
    { label: 'Shop', href: '/shop/', match: currentPath === '/shop/' || currentPath === '/shop/index.html' },
    { label: 'Summer', href: '/collections/summer/', match: currentPath === '/collections/summer/' },
    { label: 'Winter', href: '/collections/winter/', match: currentPath === '/collections/winter/' },
    { label: 'About', href: '/about/', match: currentPath === '/about/' }
  ];

  if (headerMount) {
    headerMount.innerHTML = `
      <a class="skip-link" href="#main-content">Skip to content</a>
      <header class="site-header">
        <div class="container header-inner">
          <div class="header-left-cluster">
            <a class="header-brand" href="/" aria-label="${escapeHtml(SITE.BRAND_NAME)} Home">
              <svg class="brand-mark-svg" width="32" height="32" viewBox="0 0 256 256" aria-hidden="true">
                <path fill="currentColor" d="M184 32H72L32 72V176L72 136V88L88 72H144L184 32Z"/>
                <path fill="currentColor" d="M72 224H184L224 184V80L184 120V168L168 184H112L72 224Z"/>
                <polygon fill="var(--stitch)" points="128,88 168,128 128,168 88,128"/>
              </svg>
            </a>
            <nav class="header-nav" aria-label="Main navigation">
              ${navItems
                .map(
                  (item) => `
                <a class="header-nav-link" href="${item.href}" ${item.match ? 'aria-current="page"' : ''}>${escapeHtml(item.label)}</a>`
                )
                .join('')}
            </nav>
          </div>
          <div class="header-right-cluster">
            <div class="header-search-wrap" id="header-search-wrap">
              <form class="header-search-form" id="header-search-form" role="search">
                <div class="header-search-input-box">
                  <button type="submit" class="header-search-submit" aria-label="Search">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <circle cx="11" cy="11" r="7"/>
                      <path d="M20 20l-3.5-3.5"/>
                    </svg>
                  </button>
                  <label class="sr-only" for="header-search-input">Search</label>
                  <input
                    id="header-search-input"
                    class="header-search-input"
                    type="search"
                    placeholder="Search"
                    autocomplete="off"
                    aria-autocomplete="list"
                    aria-controls="search-suggestions"
                    aria-expanded="false"
                  >
                  <button type="button" class="header-search-clear" id="header-search-clear" aria-label="Clear search" hidden>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
                      <path d="M18 6L6 18M6 6l12 12"/>
                    </svg>
                  </button>
                </div>
                <button type="button" class="header-search-close-mobile" id="header-search-close">Cancel</button>
              </form>
              <div id="search-suggestions" class="search-suggestions" role="listbox" hidden></div>
            </div>
            <div class="header-actions">
              <button type="button" class="header-icon-btn header-search-trigger" id="header-search-trigger" aria-label="Open search">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <circle cx="11" cy="11" r="7"/>
                  <path d="M20 20l-3.5-3.5"/>
                </svg>
              </button>
              <a class="header-icon-btn" href="/wishlist/" aria-label="Wishlist">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M12 20.5s-7.5-4.7-9.2-9.2C1.6 8 3.6 5 6.8 5c1.9 0 3.7 1 5.2 2.7C13.5 6 15.3 5 17.2 5c3.2 0 5.2 3 4 6.3-1.7 4.5-9.2 9.2-9.2 9.2z"/>
                </svg>
                <span class="count-pill is-empty" id="header-wishlist-count">0</span>
              </a>
              <button type="button" class="header-icon-btn" id="header-cart-trigger" aria-label="Open shopping bag">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M4.5 8h15l-1 11.5H5.5L4.5 8z"/>
                  <path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>
                </svg>
                <span class="count-pill is-empty" id="header-cart-count">0</span>
              </button>
              <button type="button" class="header-icon-btn header-menu-trigger" id="header-menu-trigger" aria-label="Open menu" aria-expanded="false" aria-controls="mobile-nav-drawer">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true">
                  <path d="M4 7h16M4 12h16M4 17h16"/>
                </svg>
              </button>
            </div>
          </div>
        </div>
      </header>
      <div class="drawer-backdrop" id="mobile-nav-backdrop" hidden></div>
      <nav class="mobile-nav-drawer" id="mobile-nav-drawer" role="dialog" aria-modal="true" aria-label="Site navigation" hidden>
        <div class="drawer-header">
          <span class="footer-service-title">Menu</span>
          <button type="button" class="drawer-close-btn" id="mobile-nav-close" aria-label="Close menu">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true">
              <path d="M18 6L6 18M6 6l12 12"/>
            </svg>
          </button>
        </div>
        <div class="mobile-nav-links">
          <a href="/" ${currentPath === '/' ? 'aria-current="page"' : ''}>Home</a>
          ${navItems
            .map((item) => `<a href="${item.href}" ${item.match ? 'aria-current="page"' : ''}>${escapeHtml(item.label)}</a>`)
            .join('')}
          <a href="/size-guide/">Size guide</a>
          <a href="/shipping-returns/">Shipping &amp; returns</a>
          <a href="/contact/">Contact us</a>
        </div>
      </nav>
    `;
  }

  if (footerMount) {
    footerMount.innerHTML = `
      <div class="footer-service-strip">
        <div class="container footer-service-grid">
          <div class="footer-service-item">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M1 3h15v13H1z"/><path d="M16 8h4l3 3v5h-7V8z"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/>
            </svg>
            <div>
              <div class="footer-service-title">Free shipping</div>
              <div class="footer-service-sub">Orders over ${formatPrice(SITE.FREE_SHIPPING_THRESHOLD)}</div>
            </div>
          </div>
          <div class="footer-service-item">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/>
            </svg>
            <div>
              <div class="footer-service-title">${SITE.RETURN_WINDOW_DAYS}-day returns</div>
              <div class="footer-service-sub">Free size exchanges</div>
            </div>
          </div>
          <div class="footer-service-item">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18"/>
            </svg>
            <div>
              <div class="footer-service-title">Clear checkout</div>
              <div class="footer-service-sub">Upfront shipping totals</div>
            </div>
          </div>
          <div class="footer-service-item">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>
            </svg>
            <div>
              <div class="footer-service-title">Next-day dispatch</div>
              <div class="footer-service-sub">Ships in 1 business day</div>
            </div>
          </div>
        </div>
      </div>
      <footer class="site-footer">
        <div class="container">
          <div class="footer-grid">
            <div>
              <p class="footer-col-title">Help</p>
              <ul class="footer-links">
                <li><a href="/shipping-returns/">Shipping &amp; returns</a></li>
                <li><a href="/size-guide/">Size guide</a></li>
                <li><a href="/contact/">Contact us</a></li>
              </ul>
            </div>
            <div>
              <p class="footer-col-title">${escapeHtml(SITE.BRAND_NAME)}</p>
              <ul class="footer-links">
                <li><a href="/shop/">Shop all denim</a></li>
                <li><a href="/collections/summer/">Summer edit</a></li>
                <li><a href="/collections/winter/">Winter edit</a></li>
                <li><a href="/about/">About Lot Nine</a></li>
                <li><a href="/wishlist/">Saved wishlist</a></li>
                <li><a href="/cart/">Shopping bag</a></li>
              </ul>
            </div>
            <div>
              <p class="footer-col-title">New releases &amp; seasonal weights</p>
              <form class="footer-newsletter-form" id="footer-newsletter-form" novalidate>
                <label class="sr-only" for="footer-newsletter-email">Email address</label>
                <div class="footer-newsletter-row">
                  <input id="footer-newsletter-email" class="input" type="email" placeholder="you@example.com" autocomplete="email" required>
                  <button type="submit" class="btn footer-newsletter-btn">Join</button>
                </div>
                <p class="footer-newsletter-msg" id="footer-newsletter-msg" aria-live="polite"></p>
              </form>
            </div>
          </div>
          <div class="footer-bottom">
            <p>&copy; ${new Date().getFullYear()} ${escapeHtml(SITE.BRAND_NAME)}. Placeholder catalog for store preview.</p>
            <div class="payment-marks" aria-label="Accepted payment methods">
              ${SITE.PAYMENT_METHODS.map((m) => `<span class="payment-mark">${escapeHtml(m)}</span>`).join('')}
            </div>
          </div>
        </div>
      </footer>
    `;
  }

  mountCartDrawer();
  setupHeaderSearch();
  setupMobileNavDrawer();
  setupNewsletter();
  updateBadges(false);

  const cartTrigger = document.getElementById('header-cart-trigger');
  cartTrigger?.addEventListener('click', () => openCartDrawer(cartTrigger));

  const headerEl = document.querySelector('.site-header');
  if (headerEl) {
    const syncScrollHeader = () => {
      headerEl.classList.toggle('is-scrolled', window.scrollY > 12);
    };
    window.addEventListener('scroll', syncScrollHeader, { passive: true });
    syncScrollHeader();
  }

  window.addEventListener('lotnine:cart-updated', (e) => {
    updateBadges(Boolean(e.detail?.bump));
  });
  window.addEventListener('lotnine:wishlist-updated', () => {
    updateBadges(false);
  });

  return { openCartDrawer };
}

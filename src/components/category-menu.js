import { SITE } from '../config/site.js';
import { escapeHtml, trapFocus } from '../lib/catalog.js';
import { lockBodyScroll, unlockBodyScroll } from '../lib/scroll-lock.js';

let sheetEl = null;
let sheetBackdropEl = null;
let lastTriggerEl = null;

function ensureAllCategoriesSheet() {
  if (sheetEl) return;

  sheetBackdropEl = document.createElement('div');
  sheetBackdropEl.className = 'filter-sheet-backdrop';
  sheetBackdropEl.hidden = true;

  sheetEl = document.createElement('div');
  sheetEl.id = 'all-categories-sheet';
  sheetEl.className = 'category-sheet';
  sheetEl.setAttribute('role', 'dialog');
  sheetEl.setAttribute('aria-modal', 'true');
  sheetEl.setAttribute('aria-labelledby', 'category-sheet-title');
  sheetEl.hidden = true;

  document.body.append(sheetBackdropEl, sheetEl);

  sheetBackdropEl.addEventListener('click', closeSheet);
  sheetEl.addEventListener('click', (event) => {
    if (event.target.closest('[data-cat-sheet-close]')) {
      closeSheet();
    }
  });
  sheetEl.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeSheet();
      return;
    }
    trapFocus(sheetEl, event);
  });
}

function forceResetSheet() {
  if (!sheetEl || !sheetBackdropEl) return;
  sheetEl.classList.remove('is-open');
  sheetBackdropEl.hidden = true;
  sheetEl.hidden = true;
}

function closeSheet({ restoreFocus = true } = {}) {
  forceResetSheet();
  unlockBodyScroll('all-categories');
  if (restoreFocus && lastTriggerEl && typeof lastTriggerEl.focus === 'function') {
    lastTriggerEl.focus();
  }
}

function openSheet(triggerEl, activeSlug, onNavigate) {
  ensureAllCategoriesSheet();
  lastTriggerEl = triggerEl;

  sheetEl.innerHTML = `
    <div class="drawer-header">
      <h2 id="category-sheet-title">All categories</h2>
      <button type="button" class="drawer-close-btn" data-cat-sheet-close aria-label="Close categories">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true">
          <path d="M18 6L6 18M6 6l12 12"/>
        </svg>
      </button>
    </div>
    <div class="category-sheet-grid">
      ${SITE.COLLECTIONS.map((col) => {
        const isCurrent = col.slug === activeSlug;
        return `
          <a
            href="/collections/${escapeHtml(col.slug)}/"
            class="cat-sheet-card ${isCurrent ? 'is-active' : ''}"
            ${isCurrent ? 'aria-current="page"' : ''}
            data-cat-sheet-link
          >
            <span class="cat-sheet-ring">
              <span class="cat-tile-thumb">
                <picture>
                  <source type="image/webp" srcset="${escapeHtml(col.image)}-240.webp">
                  <img src="${escapeHtml(col.image)}.jpg" alt="" width="72" height="72" loading="eager">
                </picture>
              </span>
            </span>
            <span class="cat-sheet-label">${escapeHtml(col.name)}</span>
          </a>
        `;
      }).join('')}
    </div>
  `;

  sheetEl.querySelectorAll('[data-cat-sheet-link]').forEach((a) => {
    a.addEventListener('click', () => {
      onNavigate?.();
      closeSheet({ restoreFocus: false });
    });
  });

  sheetBackdropEl.hidden = false;
  sheetEl.hidden = false;
  requestAnimationFrame(() => sheetEl.classList.add('is-open'));
  lockBodyScroll('all-categories', forceResetSheet);
  sheetEl.querySelector('[data-cat-sheet-close]')?.focus();
}

export function mountCategoryMenu(mountEl, { activeSlug = null, onNavigate = null, eager = false } = {}) {
  if (!mountEl) return;

  mountEl.innerHTML = `
    <nav class="container" aria-label="Shop by category">
      <ul class="cat-menu-row">
        ${SITE.COLLECTIONS.map((col) => {
          const isCurrent = col.slug === activeSlug;
          return `
            <li class="cat-menu-item">
              <a
                href="/collections/${escapeHtml(col.slug)}/"
                class="cat-tile ${isCurrent ? 'is-active' : ''}"
                ${isCurrent ? 'aria-current="page"' : ''}
                data-cat-nav-link
              >
                <span class="cat-tile-ring">
                  <span class="cat-tile-thumb">
                    <picture>
                      <source type="image/webp" srcset="${escapeHtml(col.image)}-240.webp">
                      <img
                        src="${escapeHtml(col.image)}.jpg"
                        alt="${escapeHtml(col.name)}"
                        width="88"
                        height="88"
                        decoding="async"
                        loading="${eager ? 'eager' : 'lazy'}"
                      >
                    </picture>
                  </span>
                </span>
                <span class="cat-tile-label">${escapeHtml(col.name)}</span>
              </a>
            </li>
          `;
        }).join('')}
        <li class="cat-menu-item cat-all-item">
          <button
            type="button"
            class="cat-tile cat-all-btn"
            aria-label="Open all categories sheet"
            data-cat-all-trigger
          >
            <span class="cat-tile-ring">
              <span class="cat-tile-thumb cat-all-thumb">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <rect x="4" y="4" width="6.5" height="6.5" rx="1"/>
                  <rect x="13.5" y="4" width="6.5" height="6.5" rx="1"/>
                  <rect x="4" y="13.5" width="6.5" height="6.5" rx="1"/>
                  <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1"/>
                </svg>
              </span>
            </span>
            <span class="cat-tile-label">All categories</span>
          </button>
        </li>
      </ul>
    </nav>
  `;

  if (onNavigate) {
    mountEl.querySelectorAll('[data-cat-nav-link]').forEach((a) => {
      a.addEventListener('click', () => onNavigate());
    });
  }

  mountEl.querySelector('[data-cat-all-trigger]')?.addEventListener('click', (event) => {
    openSheet(event.currentTarget, activeSlug, onNavigate);
  });
}

import { SITE } from '../config/site.js';
import {
  escapeHtml,
  getAllProducts,
  productMatchesFilters,
  sortProducts,
  trapFocus
} from '../lib/catalog.js';
import { consumePageScroll, savePageScroll } from '../lib/store.js';
import { lockBodyScroll, unlockBodyScroll } from '../lib/scroll-lock.js';
import { initShell } from '../components/header-footer.js';
import { mountCategoryMenu } from '../components/category-menu.js';
import { bindProductGridInteractions, renderProductCardHtml } from '../components/product-card.js';
import { mountCustomSelect } from '../components/custom-select.js';
import { initRevealObserver } from '../lib/motion.js';

const PAGE_SIZE = 24;
const ALL_PRODUCTS = getAllProducts();

const JEANS_WAISTS = ['W26', 'W28', 'W30', 'W32', 'W34', 'W36'];
const JEANS_LENGTHS = ['L30', 'L32', 'L34'];
const ALPHA_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'S/M', 'M/L', 'L/XL', 'One Size'];

const SORT_OPTIONS = [
  { value: 'featured', label: 'Featured' },
  { value: 'newest', label: 'Newest' },
  { value: 'price-asc', label: 'Price low to high' },
  { value: 'price-desc', label: 'Price high to low' }
];

function getLockedContext() {
  const root = document.querySelector('[data-catalog-root]');
  const slug = root?.dataset.collectionSlug || '';
  const filterType = root?.dataset.filterType || '';
  const filterValue = root?.dataset.filterValue || '';
  return {
    collectionSlug: slug || null,
    filterType: filterType || null,
    filterValue: filterValue || null
  };
}

function readStateFromUrl(locked) {
  const sp = new URLSearchParams(window.location.search);
  const splitParam = (key) => {
    const val = sp.get(key);
    return val ? val.split(',').map((s) => s.trim()).filter(Boolean) : [];
  };
  const isSeasonLocked = locked.filterType === 'season';
  const isCategoryLocked = locked.filterType === 'category';
  return {
    season: isSeasonLocked ? locked.filterValue : sp.get('season') || 'all',
    exactSeason: isSeasonLocked,
    categories: isCategoryLocked ? [locked.filterValue] : splitParam('category'),
    fits: splitParam('fit'),
    washes: splitParam('wash'),
    sizes: splitParam('size'),
    prices: splitParam('price'),
    audiences: splitParam('audience'),
    inStock: sp.get('inStock') === '1',
    sort: sp.get('sort') || 'featured',
    q: sp.get('q') || '',
    show: Math.max(PAGE_SIZE, Number(sp.get('show') || PAGE_SIZE))
  };
}

function writeStateToUrl(state, locked, replace = false) {
  const sp = new URLSearchParams();
  if (locked.filterType !== 'season' && state.season && state.season !== 'all') {
    sp.set('season', state.season);
  }
  if (locked.filterType !== 'category' && state.categories.length) {
    sp.set('category', state.categories.join(','));
  }
  if (state.fits.length) sp.set('fit', state.fits.join(','));
  if (state.washes.length) sp.set('wash', state.washes.join(','));
  if (state.sizes.length) sp.set('size', state.sizes.join(','));
  if (state.prices.length) sp.set('price', state.prices.join(','));
  if (state.audiences.length) sp.set('audience', state.audiences.join(','));
  if (state.inStock) sp.set('inStock', '1');
  if (state.sort && state.sort !== 'featured') sp.set('sort', state.sort);
  if (state.q) sp.set('q', state.q);
  if (state.show > PAGE_SIZE) sp.set('show', String(state.show));

  const qs = sp.toString();
  const nextUrl = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
  if (replace) {
    window.history.replaceState(null, '', nextUrl);
  } else {
    window.history.pushState(null, '', nextUrl);
  }
}

const CHEVRON_SVG = `<svg class="filter-group-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>`;
const CHECK_SVG = `<span class="filter-pill-check" aria-hidden="true"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M5 13l4 4L19 7"/></svg></span>`;

function buildFilterGroupsHtml(state, locked, { showHead = true } = {}) {
  const hideSeason = locked.filterType === 'season';
  const hideCategory = locked.filterType === 'category';
  const hideFit = hideCategory && locked.filterValue !== 'Jeans';

  const headHtml = showHead
    ? `
    <div class="filter-panel-head">
      <span class="label-small">Filter catalog</span>
      <div class="filter-panel-actions">
        <button type="button" class="clear-all-link" data-sidebar-clear>Clear all</button>
        <button type="button" class="drawer-close-btn" data-sidebar-close aria-label="Close filters">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true">
            <path d="M18 6L6 18M6 6l12 12"/>
          </svg>
        </button>
      </div>
    </div>`
    : '';

  const seasonHtml = hideSeason
    ? ''
    : `
    <div class="filter-group filter-group-season">
      <div class="filter-season-label">Season</div>
      <div class="season-tabs season-tabs-full" role="group" aria-label="Season" data-season-tabs>
        <span class="season-pill-indicator" data-season-indicator aria-hidden="true"></span>
        <button type="button" class="season-tab-btn" data-season="all" aria-pressed="${state.season === 'all' ? 'true' : 'false'}">All</button>
        <button type="button" class="season-tab-btn" data-season="summer" aria-pressed="${state.season === 'summer' ? 'true' : 'false'}">Summer</button>
        <button type="button" class="season-tab-btn" data-season="winter" aria-pressed="${state.season === 'winter' ? 'true' : 'false'}">Winter</button>
      </div>
    </div>`;

  const categoryHtml = hideCategory
    ? ''
    : `
    <div class="filter-group">
      <button type="button" class="filter-group-toggle" aria-expanded="true" data-filter-toggle>
        <span>Category</span>
        ${CHEVRON_SVG}
      </button>
      <div class="filter-options-wrap">
        <div class="filter-options">
          <div class="filter-options-inner">
            <div class="filter-pill-group">
              ${SITE.CATEGORIES.map((c) => {
                const active = state.categories.includes(c.name);
                return `
                  <button type="button" class="filter-pill" aria-pressed="${active ? 'true' : 'false'}" data-filter-key="categories" data-filter-val="${escapeHtml(c.name)}">
                    ${CHECK_SVG}
                    <span>${escapeHtml(c.name)}</span>
                  </button>
                `;
              }).join('')}
            </div>
          </div>
        </div>
      </div>
    </div>`;

  const fitHtml = hideFit
    ? ''
    : `
    <div class="filter-group">
      <button type="button" class="filter-group-toggle" aria-expanded="true" data-filter-toggle>
        <span>Jean fit</span>
        ${CHEVRON_SVG}
      </button>
      <div class="filter-options-wrap">
        <div class="filter-options">
          <div class="filter-options-inner">
            <div class="filter-pill-group">
              ${SITE.FITS.map((f) => {
                const active = state.fits.includes(f.id);
                return `
                  <button type="button" class="filter-pill" aria-pressed="${active ? 'true' : 'false'}" data-filter-key="fits" data-filter-val="${escapeHtml(f.id)}">
                    ${CHECK_SVG}
                    <span>${escapeHtml(f.label)}</span>
                  </button>
                `;
              }).join('')}
            </div>
          </div>
        </div>
      </div>
    </div>`;

  return `
    ${headHtml}
    ${seasonHtml}
    ${categoryHtml}
    ${fitHtml}

    <div class="filter-group">
      <button type="button" class="filter-group-toggle" aria-expanded="true" data-filter-toggle>
        <span>Wash</span>
        ${CHEVRON_SVG}
      </button>
      <div class="filter-options-wrap">
        <div class="filter-options">
          <div class="filter-options-inner">
            <div class="filter-pill-group">
              ${SITE.WASHES.map((w) => {
                const active = state.washes.includes(w.name);
                return `
                  <button type="button" class="filter-pill" aria-pressed="${active ? 'true' : 'false'}" data-filter-key="washes" data-filter-val="${escapeHtml(w.name)}">
                    <span class="filter-wash-dot" style="background-color:${escapeHtml(w.hex)}"></span>
                    <span>${escapeHtml(w.name)}</span>
                    ${CHECK_SVG}
                  </button>
                `;
              }).join('')}
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="filter-group">
      <button type="button" class="filter-group-toggle" aria-expanded="true" data-filter-toggle>
        <span>Size</span>
        ${CHEVRON_SVG}
      </button>
      <div class="filter-options-wrap">
        <div class="filter-options">
          <div class="filter-options-inner">
            <div class="label-small">Waist &amp; length</div>
            <div class="filter-pill-group">
              ${[...JEANS_WAISTS, ...JEANS_LENGTHS]
                .map((sz) => {
                  const pressed = state.sizes.includes(sz) ? 'true' : 'false';
                  return `<button type="button" class="filter-pill" aria-pressed="${pressed}" data-filter-size="${escapeHtml(sz)}">${CHECK_SVG}<span>${escapeHtml(sz)}</span></button>`;
                })
                .join('')}
            </div>
            <div class="label-small" style="margin-top:4px;">Tops &amp; accessories</div>
            <div class="filter-pill-group">
              ${ALPHA_SIZES.map((sz) => {
                const pressed = state.sizes.includes(sz) ? 'true' : 'false';
                return `<button type="button" class="filter-pill" aria-pressed="${pressed}" data-filter-size="${escapeHtml(sz)}">${CHECK_SVG}<span>${escapeHtml(sz)}</span></button>`;
              }).join('')}
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="filter-group">
      <button type="button" class="filter-group-toggle" aria-expanded="true" data-filter-toggle>
        <span>Price</span>
        ${CHEVRON_SVG}
      </button>
      <div class="filter-options-wrap">
        <div class="filter-options">
          <div class="filter-options-inner">
            <div class="filter-pill-group">
              ${SITE.PRICE_RANGES.map((pr) => {
                const active = state.prices.includes(pr.id);
                return `
                  <button type="button" class="filter-pill" aria-pressed="${active ? 'true' : 'false'}" data-filter-key="prices" data-filter-val="${escapeHtml(pr.id)}">
                    ${CHECK_SVG}
                    <span>${escapeHtml(pr.label)}</span>
                  </button>
                `;
              }).join('')}
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="filter-group">
      <button type="button" class="filter-group-toggle" aria-expanded="true" data-filter-toggle>
        <span>Audience</span>
        ${CHEVRON_SVG}
      </button>
      <div class="filter-options-wrap">
        <div class="filter-options">
          <div class="filter-options-inner">
            <div class="filter-pill-group">
              ${SITE.AUDIENCES.map((aud) => {
                const active = state.audiences.includes(aud.id);
                return `
                  <button type="button" class="filter-pill" aria-pressed="${active ? 'true' : 'false'}" data-filter-key="audiences" data-filter-val="${escapeHtml(aud.id)}">
                    ${CHECK_SVG}
                    <span>${escapeHtml(aud.label)}</span>
                  </button>
                `;
              }).join('')}
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="filter-group">
      <div class="filter-options-inner">
        <div class="filter-pill-group">
          <button type="button" class="filter-pill" aria-pressed="${state.inStock ? 'true' : 'false'}" data-filter-instock>
            ${CHECK_SVG}
            <span>In stock only</span>
          </button>
        </div>
      </div>
    </div>
  `;
}

function countActiveFilters(state, locked) {
  return (
    (locked.filterType !== 'season' && state.season && state.season !== 'all' ? 1 : 0) +
    (locked.filterType !== 'category' ? state.categories.length : 0) +
    state.fits.length +
    state.washes.length +
    state.sizes.length +
    state.prices.length +
    state.audiences.length +
    (state.inStock ? 1 : 0)
  );
}

function main() {
  initShell();

  const locked = getLockedContext();
  const catMenuEl = document.getElementById('category-menu-mount');
  const resultCountEl = document.getElementById('shop-result-count');
  const sortMountEl = document.getElementById('shop-sort-mount');
  const chipsBarEl = document.getElementById('active-chips-bar');
  const shopLayoutEl = document.getElementById('shop-layout');
  const sidebarEl = document.getElementById('filters-sidebar');
  const gridEl = document.getElementById('shop-product-grid');
  const paginationEl = document.getElementById('shop-pagination');

  const filterToggleBtn = document.getElementById('filter-toggle-btn');
  const filterToggleLabel = document.getElementById('filter-toggle-label');
  const filterSheetBackdrop = document.getElementById('filter-sheet-backdrop');
  const filterSheet = document.getElementById('filter-sheet');
  const filterSheetBody = document.getElementById('filter-sheet-body');
  const filterSheetApply = document.getElementById('filter-sheet-apply');
  const filterSheetClear = document.getElementById('filter-sheet-clear');
  const filterSheetClose = document.getElementById('filter-sheet-close');

  const saveCurrentScroll = () => savePageScroll(window.location.pathname + window.location.search, window.scrollY);

  let state = readStateFromUrl(locked);
  let draftState = null;
  let desktopFiltersOpen = countActiveFilters(state, locked) > 0;

  mountCategoryMenu(catMenuEl, {
    activeSlug: locked.collectionSlug,
    onNavigate: saveCurrentScroll,
    eager: true
  });

  const sortSelect = mountCustomSelect(sortMountEl, {
    options: SORT_OPTIONS,
    value: state.sort,
    label: 'Sort products',
    onChange: (nextSort) => {
      state.sort = nextSort;
      applyAndSync();
    }
  });

  function positionAllSeasonPills(scope = document) {
    scope.querySelectorAll('[data-season-tabs]').forEach((tabsEl) => {
      const indicatorEl = tabsEl.querySelector('[data-season-indicator]');
      const activeBtn = tabsEl.querySelector('[aria-pressed="true"]');
      if (!indicatorEl || !activeBtn || !activeBtn.offsetWidth) return;
      indicatorEl.style.width = `${activeBtn.offsetWidth}px`;
      indicatorEl.style.transform = `translateX(${activeBtn.offsetLeft}px)`;
    });
  }

  function syncFilterToggleUi() {
    const activeCount = countActiveFilters(state, locked);
    if (filterToggleLabel) {
      filterToggleLabel.textContent = activeCount > 0 ? `Filters (${activeCount})` : 'Filters';
    }
    const isDesktop = window.innerWidth >= 1024;
    if (shopLayoutEl) {
      shopLayoutEl.classList.toggle('is-filters-open', isDesktop && desktopFiltersOpen);
    }
    if (filterToggleBtn) {
      filterToggleBtn.setAttribute('aria-expanded', isDesktop ? String(desktopFiltersOpen) : 'false');
    }
    if (isDesktop && desktopFiltersOpen && sidebarEl) {
      requestAnimationFrame(() => positionAllSeasonPills(sidebarEl));
    }
  }

  function renderActiveChips() {
    if (!chipsBarEl) return;
    const chips = [];
    if (state.q) {
      chips.push({ label: `Search: "${state.q}"`, key: 'q', value: '' });
    }
    if (locked.filterType !== 'season' && state.season && state.season !== 'all') {
      chips.push({ label: `Season: ${state.season}`, key: 'season', value: 'all' });
    }
    if (locked.filterType !== 'category') {
      state.categories.forEach((v) => chips.push({ label: v, key: 'categories', value: v }));
    }
    state.fits.forEach((v) => chips.push({ label: `Fit: ${v}`, key: 'fits', value: v }));
    state.washes.forEach((v) => chips.push({ label: v, key: 'washes', value: v }));
    state.sizes.forEach((v) => chips.push({ label: `Size: ${v}`, key: 'sizes', value: v }));
    state.prices.forEach((v) => {
      const pr = SITE.PRICE_RANGES.find((r) => r.id === v);
      chips.push({ label: pr ? pr.label : v, key: 'prices', value: v });
    });
    state.audiences.forEach((v) => chips.push({ label: `Audience: ${v}`, key: 'audiences', value: v }));
    if (state.inStock) {
      chips.push({ label: 'In stock only', key: 'inStock', value: false });
    }

    if (!chips.length) {
      chipsBarEl.hidden = true;
      chipsBarEl.innerHTML = '';
      return;
    }

    chipsBarEl.hidden = false;
    chipsBarEl.innerHTML = `
      ${chips
        .map(
          (ch) => `
          <button type="button" class="filter-chip" data-remove-key="${escapeHtml(ch.key)}" data-remove-val="${escapeHtml(String(ch.value))}">
            <span>${escapeHtml(ch.label)}</span>
            <span aria-hidden="true">&times;</span>
          </button>
        `
        )
        .join('')}
      <button type="button" class="clear-all-link" data-clear-all>Clear all</button>
    `;
  }

  function renderGrid({ animate = false, rebuildSidebar = true } = {}) {
    const filtered = sortProducts(
      ALL_PRODUCTS.filter((p) => productMatchesFilters(p, state)),
      state.sort
    );
    const total = filtered.length;
    const shownList = filtered.slice(0, state.show);

    if (resultCountEl) {
      resultCountEl.textContent = `${total} ${total === 1 ? 'item' : 'items'}`;
    }
    sortSelect?.setValue(state.sort);

    renderActiveChips();
    syncFilterToggleUi();

    if (sidebarEl && rebuildSidebar) {
      sidebarEl.innerHTML = buildFilterGroupsHtml(state, locked, { showHead: true });
      requestAnimationFrame(() => positionAllSeasonPills(sidebarEl));
    }

    if (animate && gridEl) {
      gridEl.classList.add('is-updating');
    }

    if (!total) {
      const hasUserFilters = countActiveFilters(state, locked) > 0 || Boolean(state.q);
      const emptyLabel = state.q
        ? `No denim matches "${state.q}".`
        : 'No denim matches these filters.';
      gridEl.innerHTML = `
        <div class="empty-grid-state">
          <h2>${escapeHtml(emptyLabel)}</h2>
          <p>Adjust your filters or explore the full Lot Nine catalog.</p>
          <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center;">
            ${hasUserFilters ? '<button type="button" class="btn" data-empty-clear>Clear all filters</button>' : ''}
            <a class="btn ${hasUserFilters ? 'btn-secondary' : ''}" href="/shop/">Shop all denim</a>
          </div>
        </div>
      `;
      paginationEl.innerHTML = '';
      gridEl.classList.remove('is-updating');
      return;
    }

    gridEl.innerHTML = shownList
      .map((product, idx) => renderProductCardHtml(product, { eager: idx < 4 }))
      .join('');
    gridEl.querySelectorAll('.product-card').forEach((card, idx) => {
      if (idx >= 4) card.classList.add('motion-reveal');
    });
    initRevealObserver(gridEl);

    if (animate && gridEl) {
      requestAnimationFrame(() => gridEl.classList.remove('is-updating'));
    }

    const remaining = total - shownList.length;
    paginationEl.innerHTML = `
      <p class="result-count">Showing ${shownList.length} of ${total}</p>
      ${
        remaining > 0
          ? `<button type="button" class="btn btn-secondary" id="show-more-btn">Show ${Math.min(PAGE_SIZE, remaining)} more</button>`
          : ''
      }
    `;
  }

  function applyAndSync(pushHistory = true, { rebuildSidebar = true } = {}) {
    writeStateToUrl(state, locked, !pushHistory);
    renderGrid({ animate: true, rebuildSidebar });
  }

  function clearAllFilters() {
    state = {
      ...state,
      season: locked.filterType === 'season' ? locked.filterValue : 'all',
      exactSeason: locked.filterType === 'season',
      categories: locked.filterType === 'category' ? [locked.filterValue] : [],
      fits: [],
      washes: [],
      sizes: [],
      prices: [],
      audiences: [],
      inStock: false,
      q: '',
      show: PAGE_SIZE
    };
    const searchInput = document.getElementById('header-search-input');
    const searchClear = document.getElementById('header-search-clear');
    if (searchInput) searchInput.value = '';
    if (searchClear) searchClear.hidden = true;
    applyAndSync();
  }

  function handleFilterClick(targetState, event) {
    const seasonBtn = event.target.closest('[data-season]');
    if (seasonBtn) {
      targetState.season = seasonBtn.dataset.season || 'all';
      const tabsEl = seasonBtn.closest('[data-season-tabs]');
      if (tabsEl) {
        tabsEl.querySelectorAll('[data-season]').forEach((btn) => {
          btn.setAttribute('aria-pressed', btn.dataset.season === targetState.season ? 'true' : 'false');
        });
        requestAnimationFrame(() => positionAllSeasonPills(tabsEl.parentElement || tabsEl));
      }
      return true;
    }

    const toggleBtn = event.target.closest('[data-filter-toggle]');
    if (toggleBtn) {
      const expanded = toggleBtn.getAttribute('aria-expanded') === 'true';
      toggleBtn.setAttribute('aria-expanded', expanded ? 'false' : 'true');
      const wrap = toggleBtn.nextElementSibling;
      if (wrap) wrap.classList.toggle('is-collapsed', expanded);
      return false;
    }

    const pillBtn = event.target.closest('[data-filter-key]');
    if (pillBtn) {
      const key = pillBtn.dataset.filterKey;
      const val = pillBtn.dataset.filterVal;
      const arr = targetState[key];
      const active = arr.includes(val);
      if (active) {
        targetState[key] = arr.filter((x) => x !== val);
      } else {
        targetState[key] = [...arr, val];
      }
      pillBtn.setAttribute('aria-pressed', active ? 'false' : 'true');
      return true;
    }

    const sizeChip = event.target.closest('[data-filter-size]');
    if (sizeChip) {
      const sz = sizeChip.dataset.filterSize;
      const active = targetState.sizes.includes(sz);
      if (active) {
        targetState.sizes = targetState.sizes.filter((s) => s !== sz);
      } else {
        targetState.sizes.push(sz);
      }
      sizeChip.setAttribute('aria-pressed', active ? 'false' : 'true');
      return true;
    }

    const stockBtn = event.target.closest('[data-filter-instock]');
    if (stockBtn) {
      targetState.inStock = !targetState.inStock;
      stockBtn.setAttribute('aria-pressed', targetState.inStock ? 'true' : 'false');
      return true;
    }

    return false;
  }

  window.addEventListener(
    'resize',
    () => {
      syncFilterToggleUi();
      positionAllSeasonPills(document);
    },
    { passive: true }
  );

  shopLayoutEl?.addEventListener('transitionend', (e) => {
    if (e.propertyName === 'grid-template-columns' && desktopFiltersOpen && sidebarEl) {
      positionAllSeasonPills(sidebarEl);
    }
  });

  sidebarEl?.addEventListener('click', (event) => {
    if (event.target.closest('[data-sidebar-close]')) {
      desktopFiltersOpen = false;
      syncFilterToggleUi();
      filterToggleBtn?.focus();
      return;
    }
    if (event.target.closest('[data-sidebar-clear]')) {
      clearAllFilters();
      return;
    }
    if (handleFilterClick(state, event)) {
      state.show = PAGE_SIZE;
      applyAndSync(true, { rebuildSidebar: false });
    }
  });

  chipsBarEl?.addEventListener('click', (event) => {
    if (event.target.closest('[data-clear-all]')) {
      clearAllFilters();
      return;
    }
    const chip = event.target.closest('[data-remove-key]');
    if (!chip) return;
    const key = chip.dataset.removeKey;
    const val = chip.dataset.removeVal;
    if (key === 'q') {
      state.q = '';
      const searchInput = document.getElementById('header-search-input');
      if (searchInput) searchInput.value = '';
    } else if (key === 'season') {
      state.season = 'all';
    } else if (key === 'inStock') {
      state.inStock = false;
    } else if (Array.isArray(state[key])) {
      state[key] = state[key].filter((x) => x !== val);
    }
    state.show = PAGE_SIZE;
    applyAndSync();
  });

  bindProductGridInteractions(gridEl, ALL_PRODUCTS, {
    onProductLinkClick: saveCurrentScroll
  });

  gridEl?.addEventListener('click', (event) => {
    if (event.target.closest('[data-empty-clear]')) {
      clearAllFilters();
    }
  });

  paginationEl?.addEventListener('click', (event) => {
    if (event.target.closest('#show-more-btn')) {
      state.show += PAGE_SIZE;
      applyAndSync(false);
    }
  });

  function updateMobileApplyLabel() {
    if (!draftState || !filterSheetApply) return;
    const count = ALL_PRODUCTS.filter((p) => productMatchesFilters(p, draftState)).length;
    filterSheetApply.textContent = `Apply (${count} ${count === 1 ? 'item' : 'items'})`;
  }

  function forceResetFilterSheet() {
    filterSheet.classList.remove('is-open');
    filterSheetBackdrop.hidden = true;
    filterSheet.hidden = true;
  }

  function openFilterSheet() {
    draftState = JSON.parse(JSON.stringify(state));
    filterSheetBody.innerHTML = buildFilterGroupsHtml(draftState, locked, { showHead: false });
    updateMobileApplyLabel();
    filterSheetBackdrop.hidden = false;
    filterSheet.hidden = false;
    requestAnimationFrame(() => {
      filterSheet.classList.add('is-open');
      positionAllSeasonPills(filterSheetBody);
    });
    lockBodyScroll('filter-sheet', forceResetFilterSheet);
    filterSheetClose?.focus();
  }

  function closeFilterSheet({ restoreFocus = true } = {}) {
    forceResetFilterSheet();
    unlockBodyScroll('filter-sheet');
    if (restoreFocus) filterToggleBtn?.focus();
  }

  filterToggleBtn?.addEventListener('click', () => {
    if (window.innerWidth >= 1024) {
      desktopFiltersOpen = !desktopFiltersOpen;
      syncFilterToggleUi();
    } else {
      openFilterSheet();
    }
  });

  window.addEventListener(
    'resize',
    () => {
      if (window.innerWidth >= 1024 && !filterSheet.hidden) {
        closeFilterSheet({ restoreFocus: false });
      }
    },
    { passive: true }
  );

  filterSheetClose?.addEventListener('click', () => closeFilterSheet());
  filterSheetBackdrop?.addEventListener('click', () => closeFilterSheet());

  filterSheetBody?.addEventListener('click', (event) => {
    if (draftState && handleFilterClick(draftState, event)) {
      updateMobileApplyLabel();
    }
  });

  filterSheetClear?.addEventListener('click', () => {
    if (!draftState) return;
    draftState = {
      ...draftState,
      season: locked.filterType === 'season' ? locked.filterValue : 'all',
      exactSeason: locked.filterType === 'season',
      categories: locked.filterType === 'category' ? [locked.filterValue] : [],
      fits: [],
      washes: [],
      sizes: [],
      prices: [],
      audiences: [],
      inStock: false
    };
    filterSheetBody.innerHTML = buildFilterGroupsHtml(draftState, locked, { showHead: false });
    requestAnimationFrame(() => positionAllSeasonPills(filterSheetBody));
    updateMobileApplyLabel();
  });

  filterSheetApply?.addEventListener('click', () => {
    if (draftState) {
      state = { ...draftState, show: PAGE_SIZE };
      closeFilterSheet();
      applyAndSync();
    }
  });

  filterSheet?.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeFilterSheet();
      return;
    }
    trapFocus(filterSheet, event);
  });

  window.addEventListener('lotnine:search-submit', (e) => {
    state.q = e.detail?.q || '';
    state.show = PAGE_SIZE;
    applyAndSync();
  });

  window.addEventListener('popstate', () => {
    state = readStateFromUrl(locked);
    renderGrid();
    const y = consumePageScroll(window.location.pathname + window.location.search);
    if (y !== null) {
      requestAnimationFrame(() => window.scrollTo(0, y));
    }
  });

  window.addEventListener('pagehide', saveCurrentScroll);

  renderGrid();
  document.fonts?.ready?.then(() => positionAllSeasonPills(document));

  const savedY = consumePageScroll(window.location.pathname + window.location.search);
  if (savedY !== null && savedY > 0) {
    requestAnimationFrame(() => window.scrollTo(0, savedY));
  }
}

main();

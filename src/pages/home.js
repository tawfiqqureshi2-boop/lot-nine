import { HOME_DATA } from '../data/home.js';
import { REVIEWS_LIST, REVIEWS_SUMMARY } from '../data/reviews.js';
import { getAllProducts, sortProducts } from '../lib/catalog.js';
import { consumePageScroll, savePageScroll } from '../lib/store.js';
import { initShell } from '../components/header-footer.js';
import { mountCategoryMenu } from '../components/category-menu.js';
import { renderProductRow } from '../components/product-row.js';
import { mountFadeCompare } from '../components/fade-compare.js';
import { mountReviewsSection } from '../components/reviews-section.js';
import { initRevealObserver } from '../lib/motion.js';

const ALL_PRODUCTS = getAllProducts();

function saveHomeScroll() {
  savePageScroll(window.location.pathname, window.scrollY);
}

function main() {
  initShell();

  document.querySelector('[data-home-hero-cta]')?.addEventListener('click', saveHomeScroll);

  mountCategoryMenu(document.getElementById('category-menu-mount'), {
    onNavigate: saveHomeScroll,
    eager: true
  });

  const newArrivalsCfg = HOME_DATA.productRows.newArrivals;
  const newArrivals = sortProducts(ALL_PRODUCTS, newArrivalsCfg.sort).slice(0, newArrivalsCfg.count);
  renderProductRow(document.getElementById('home-new-arrivals-mount'), {
    ...newArrivalsCfg,
    products: newArrivals,
    allProducts: ALL_PRODUCTS,
    onNavigate: saveHomeScroll
  });

  mountFadeCompare(document.getElementById('home-fade-compare-mount'), HOME_DATA.fadeCompare, {
    onNavigate: saveHomeScroll
  });

  const bestSellersCfg = HOME_DATA.productRows.bestSellers;
  const bestSellers = sortProducts(ALL_PRODUCTS, bestSellersCfg.sort).slice(0, bestSellersCfg.count);
  renderProductRow(document.getElementById('home-best-sellers-mount'), {
    ...bestSellersCfg,
    products: bestSellers,
    allProducts: ALL_PRODUCTS,
    onNavigate: saveHomeScroll
  });

  mountReviewsSection(document.getElementById('home-reviews-mount'), REVIEWS_SUMMARY, REVIEWS_LIST, {
    onNavigate: saveHomeScroll
  });

  initRevealObserver(document.getElementById('main-content'));

  window.addEventListener('pagehide', saveHomeScroll);

  const savedY = consumePageScroll(window.location.pathname);
  if (savedY !== null && savedY > 0) {
    requestAnimationFrame(() => window.scrollTo(0, savedY));
  }
}

main();

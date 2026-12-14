import productsData from '../data/products.json';

const KEYS = {
  CART: 'lotnine_cart_v1',
  WISHLIST: 'lotnine_wishlist_v1',
  RECENTLY_VIEWED: 'lotnine_recent_v1',
  PROMO: 'lotnine_promo_v1',
  LAST_ORDER: 'lotnine_last_order_v1',
  PAGE_SCROLL: 'lotnine_page_scroll_v1'
};

function safeRead(storage, key, fallback) {
  try {
    const raw = storage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function safeWrite(storage, key, value) {
  try {
    storage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private mode restrictions
  }
}

function emit(eventName, detail = {}) {
  window.dispatchEvent(new CustomEvent(eventName, { detail }));
}

export function getProductBySlug(slug) {
  return productsData.find((p) => p.slug === slug) || null;
}

export function getVariant(product, colorSlug, sizeLabel) {
  if (!product) return null;
  const color = product.colors.find((c) => c.slug === colorSlug) || product.colors[0];
  if (!color) return null;
  const size = color.sizes.find((s) => s.label === sizeLabel) || null;
  return { color, size };
}

export function getMaxStock(productSlug, colorSlug, sizeLabel) {
  const product = getProductBySlug(productSlug);
  const variant = getVariant(product, colorSlug, sizeLabel);
  if (!variant || !variant.size) return 0;
  return Number(variant.size.stock || 0);
}

/* Cart */
export function getCart() {
  return safeRead(window.localStorage, KEYS.CART, []);
}

export function getCartCount() {
  return getCart().reduce((sum, item) => sum + Number(item.qty || 0), 0);
}

export function getCartSubtotal() {
  return getCart().reduce((sum, item) => sum + Number(item.price || 0) * Number(item.qty || 0), 0);
}

export function addToCart({ slug, colorSlug, sizeLabel, qty = 1 }) {
  const product = getProductBySlug(slug);
  const variant = getVariant(product, colorSlug, sizeLabel);
  if (!product || !variant || !variant.size) {
    return { ok: false, reason: 'Choose a size to add this to your cart.' };
  }
  const available = Number(variant.size.stock || 0);
  if (available <= 0) {
    return { ok: false, reason: 'That size is sold out.' };
  }

  const cart = getCart();
  const idx = cart.findIndex(
    (item) => item.slug === slug && item.colorSlug === variant.color.slug && item.sizeLabel === variant.size.label
  );
  const currentQty = idx >= 0 ? Number(cart[idx].qty || 0) : 0;
  const nextQty = currentQty + Number(qty || 1);

  if (nextQty > available) {
    return { ok: false, reason: `Only ${available} left in ${variant.color.name}, size ${variant.size.label}.` };
  }

  const line = {
    slug: product.slug,
    name: `${product.name}, ${variant.color.name}`,
    baseName: product.name,
    colorName: variant.color.name,
    colorSlug: variant.color.slug,
    sizeLabel: variant.size.label,
    price: product.price,
    compareAtPrice: product.compareAtPrice || null,
    imageBase: variant.color.images[0]?.basePath || '',
    qty: nextQty
  };

  if (idx >= 0) {
    cart[idx] = line;
  } else {
    cart.push(line);
  }

  safeWrite(window.localStorage, KEYS.CART, cart);
  emit('lotnine:cart-updated', { added: line, bump: true });
  return { ok: true, line };
}

export function updateCartQty(slug, colorSlug, sizeLabel, qty) {
  const cart = getCart();
  const idx = cart.findIndex(
    (item) => item.slug === slug && item.colorSlug === colorSlug && item.sizeLabel === sizeLabel
  );
  if (idx < 0) return { ok: false };

  const nextQty = Number(qty);
  if (nextQty <= 0) {
    cart.splice(idx, 1);
    safeWrite(window.localStorage, KEYS.CART, cart);
    emit('lotnine:cart-updated', { bump: false });
    return { ok: true };
  }

  const maxStock = getMaxStock(slug, colorSlug, sizeLabel);
  if (maxStock <= 0) {
    cart.splice(idx, 1);
    safeWrite(window.localStorage, KEYS.CART, cart);
    emit('lotnine:cart-updated', { bump: false });
    return { ok: false, reason: 'This item is now sold out.' };
  }

  const clamped = Math.min(nextQty, maxStock);
  cart[idx].qty = clamped;
  safeWrite(window.localStorage, KEYS.CART, cart);
  emit('lotnine:cart-updated', { bump: false });
  return { ok: nextQty <= maxStock, clamped, maxStock };
}

export function removeFromCart(slug, colorSlug, sizeLabel) {
  const cart = getCart().filter(
    (item) => !(item.slug === slug && item.colorSlug === colorSlug && item.sizeLabel === sizeLabel)
  );
  safeWrite(window.localStorage, KEYS.CART, cart);
  emit('lotnine:cart-updated', { bump: false });
}

export function clearCart() {
  safeWrite(window.localStorage, KEYS.CART, []);
  emit('lotnine:cart-updated', { bump: false });
}

/* Promo Code */
export function getPromoCode() {
  return safeRead(window.localStorage, KEYS.PROMO, '');
}

export function setPromoCode(code) {
  safeWrite(window.localStorage, KEYS.PROMO, String(code || '').trim().toUpperCase());
  emit('lotnine:cart-updated', { bump: false });
}

export function getDiscountAmount(subtotal) {
  const code = getPromoCode();
  // TODO: validate promo codes via backend API
  if (code === 'LOT10') {
    return Math.round(subtotal * 0.1 * 100) / 100;
  }
  return 0;
}

/* Wishlist */
export function getWishlist() {
  return safeRead(window.localStorage, KEYS.WISHLIST, []);
}

export function isWishlisted(slug) {
  return getWishlist().includes(slug);
}

export function toggleWishlist(slug) {
  const list = getWishlist();
  const idx = list.indexOf(slug);
  let active = false;
  if (idx >= 0) {
    list.splice(idx, 1);
    active = false;
  } else {
    list.push(slug);
    active = true;
  }
  safeWrite(window.localStorage, KEYS.WISHLIST, list);
  emit('lotnine:wishlist-updated', { slug, active });
  return active;
}

/* Recently Viewed */
export function getRecentlyViewed() {
  return safeRead(window.localStorage, KEYS.RECENTLY_VIEWED, []);
}

export function pushRecentlyViewed(slug) {
  const list = getRecentlyViewed().filter((s) => s !== slug);
  list.unshift(slug);
  safeWrite(window.localStorage, KEYS.RECENTLY_VIEWED, list.slice(0, 8));
}

/* Last Order */
export function saveLastOrder(order) {
  safeWrite(window.localStorage, KEYS.LAST_ORDER, order);
}

export function getLastOrder() {
  return safeRead(window.localStorage, KEYS.LAST_ORDER, null);
}

/* Page Scroll Restoration (keyed by pathname + search) */
export function savePageScroll(pageKey, scrollY) {
  const store = safeRead(window.sessionStorage, KEYS.PAGE_SCROLL, {});
  store[pageKey] = { scrollY: Number(scrollY || 0), ts: Date.now() };
  const entries = Object.entries(store)
    .sort((a, b) => Number(b[1]?.ts || 0) - Number(a[1]?.ts || 0))
    .slice(0, 12);
  safeWrite(window.sessionStorage, KEYS.PAGE_SCROLL, Object.fromEntries(entries));
}

export function consumePageScroll(pageKey) {
  const store = safeRead(window.sessionStorage, KEYS.PAGE_SCROLL, {});
  const saved = store[pageKey];
  if (!saved) return null;
  delete store[pageKey];
  safeWrite(window.sessionStorage, KEYS.PAGE_SCROLL, store);
  if (Date.now() - Number(saved.ts || 0) < 1000 * 60 * 30) {
    return Number(saved.scrollY || 0);
  }
  return null;
}

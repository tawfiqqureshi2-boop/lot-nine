import { escapeHtml } from '../lib/catalog.js';

function buildComparePictureHtml({ desktopBase, mobileBase, alt, width = 1280, height = 800 }) {
  const safeAlt = escapeHtml(alt);
  return `
    <picture>
      <source media="(max-width: 767px)" type="image/webp" srcset="${escapeHtml(mobileBase)}.webp">
      <source media="(max-width: 767px)" srcset="${escapeHtml(mobileBase)}.jpg">
      <source type="image/webp" srcset="${escapeHtml(desktopBase)}.webp">
      <img
        src="${escapeHtml(desktopBase)}.jpg"
        alt="${safeAlt}"
        width="${width}"
        height="${height}"
        loading="lazy"
        decoding="async"
        onerror="this.closest('.img-frame')?.classList.remove('is-loading'); this.outerHTML='<div class=\\'img-placeholder-fallback\\'>${safeAlt}</div>'"
        onload="this.closest('.img-frame')?.classList.remove('is-loading')"
      >
    </picture>
  `.trim();
}

export function mountFadeCompare(mountEl, config, { onNavigate = null } = {}) {
  if (!mountEl || !config?.pairs?.length) return;

  let activePairIndex = 0;
  let position = 50;
  let hasInteracted = false;
  let nudged = false;
  let nudgeRaf = null;

  const pairs = config.pairs;

  mountEl.innerHTML = `
    <div class="container">
      <div class="compare-header">
        <div class="compare-title-col">
          <h2 class="reveal-heading" id="fade-compare-heading">${escapeHtml(config.heading)}</h2>
          <p class="compare-sub">${escapeHtml(config.subtitle)}</p>
        </div>
        <div class="compare-tabs" role="tablist" aria-label="Garment wear comparisons">
          ${pairs
            .map(
              (pair, idx) => `
            <button
              type="button"
              class="compare-tab-btn"
              role="tab"
              aria-selected="${idx === 0 ? 'true' : 'false'}"
              data-compare-tab="${idx}"
            >
              ${escapeHtml(pair.tabLabel)}
            </button>
          `
            )
            .join('')}
        </div>
      </div>

      <div class="compare-stage-card">
        <div class="compare-stage" id="compare-stage">
          <div class="compare-layer compare-layer-aged img-frame is-loading" id="compare-layer-aged"></div>
          <div class="compare-layer compare-layer-new img-frame is-loading" id="compare-layer-new"></div>

          <span class="compare-pill compare-pill-left">${escapeHtml(config.beforeLabel)}</span>
          <span class="compare-pill compare-pill-right">${escapeHtml(config.afterLabel)}</span>

          <div class="compare-divider" id="compare-divider" aria-hidden="true">
            <div class="compare-line"></div>
            <div class="compare-grip" id="compare-grip">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M9 17l-5-5 5-5"/>
                <path d="M15 7l5 5-5 5"/>
              </svg>
            </div>
          </div>

          <input
            type="range"
            id="compare-range-input"
            class="compare-range"
            min="0"
            max="100"
            step="1"
            value="50"
            aria-label="Compare new and aged denim"
            aria-valuetext="50% aged"
          >
        </div>

        <div class="compare-caption-bar" id="compare-caption-bar"></div>
      </div>
    </div>
  `;

  const stageEl = mountEl.querySelector('#compare-stage');
  const agedLayerEl = mountEl.querySelector('#compare-layer-aged');
  const newLayerEl = mountEl.querySelector('#compare-layer-new');
  const dividerEl = mountEl.querySelector('#compare-divider');
  const rangeEl = mountEl.querySelector('#compare-range-input');
  const captionBarEl = mountEl.querySelector('#compare-caption-bar');
  const tabBtns = Array.from(mountEl.querySelectorAll('[data-compare-tab]'));

  function applyPosition(nextPos) {
    position = Math.min(100, Math.max(0, Math.round(nextPos)));
    const agedPct = 100 - position;
    newLayerEl.style.clipPath = `inset(0 ${agedPct}% 0 0)`;
    dividerEl.style.left = `${position}%`;
    rangeEl.value = String(position);
    rangeEl.setAttribute('aria-valuetext', `${agedPct}% aged`);
  }

  function renderPair(idx) {
    activePairIndex = idx;
    const pair = pairs[idx];
    tabBtns.forEach((btn, i) => btn.setAttribute('aria-selected', i === idx ? 'true' : 'false'));

    stageEl.classList.add('is-swapping');
    agedLayerEl.innerHTML = buildComparePictureHtml({
      desktopBase: pair.afterDesktop,
      mobileBase: pair.afterMobile,
      alt: pair.afterAlt
    });
    newLayerEl.innerHTML = buildComparePictureHtml({
      desktopBase: pair.beforeDesktop,
      mobileBase: pair.beforeMobile,
      alt: pair.beforeAlt
    });

    captionBarEl.innerHTML = `
      <div class="compare-meta">
        <div class="compare-product-name">${escapeHtml(pair.productName)}</div>
        <p class="compare-note">${escapeHtml(pair.note)}</p>
      </div>
      <a class="btn btn-secondary btn-sm" href="/products/${encodeURIComponent(pair.productSlug)}/" data-compare-product-link>
        ${escapeHtml(pair.linkLabel)}
      </a>
    `;

    if (onNavigate) {
      captionBarEl.querySelector('[data-compare-product-link]')?.addEventListener('click', () => onNavigate());
    }

    applyPosition(50);
    requestAnimationFrame(() => stageEl.classList.remove('is-swapping'));
  }

  function cancelNudge() {
    hasInteracted = true;
    if (nudgeRaf !== null) {
      window.cancelAnimationFrame(nudgeRaf);
      nudgeRaf = null;
    }
  }

  function runFirstViewNudge() {
    if (nudged || hasInteracted) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    nudged = true;

    const start = performance.now();
    const totalMs = 900;
    const tick = (now) => {
      if (hasInteracted) {
        nudgeRaf = null;
        return;
      }
      const t = Math.min(1, (now - start) / totalMs);
      // Smooth sine wave +/- 8% (50 -> 42 -> 58 -> 50)
      const offset = Math.round(-8 * Math.sin(t * Math.PI * 2));
      applyPosition(50 + offset);
      if (t < 1) {
        nudgeRaf = window.requestAnimationFrame(tick);
      } else {
        applyPosition(50);
        nudgeRaf = null;
      }
    };
    nudgeRaf = window.requestAnimationFrame(tick);
  }

  // Native input (keyboard ArrowLeft/ArrowRight, screen readers, direct click/scrub)
  rangeEl.addEventListener('input', () => {
    cancelNudge();
    applyPosition(Number(rangeEl.value));
  });

  rangeEl.addEventListener('focus', () => stageEl.classList.add('is-range-focused'));
  rangeEl.addEventListener('blur', () => stageEl.classList.remove('is-range-focused'));

  // Direct X-axis pointer drag with vertical scroll passthrough for touch devices
  let intent = 'idle'; // 'idle' | 'pending' | 'drag' | 'scroll'
  let startX = 0;
  let startY = 0;
  let activePointerId = null;

  function updateFromClientX(clientX) {
    const rect = stageEl.getBoundingClientRect();
    if (!rect.width) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    applyPosition(pct);
  }

  stageEl.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    cancelNudge();
    activePointerId = event.pointerId;
    startX = event.clientX;
    startY = event.clientY;
    if (event.pointerType === 'touch') {
      // Wait for movement direction before capturing so vertical page scrolling stays native
      intent = 'pending';
    } else {
      intent = 'drag';
      stageEl.setPointerCapture?.(event.pointerId);
      updateFromClientX(event.clientX);
    }
  });

  stageEl.addEventListener('pointermove', (event) => {
    if (intent === 'idle' || intent === 'scroll') return;
    if (activePointerId !== null && event.pointerId !== activePointerId) return;

    if (intent === 'pending') {
      const dx = Math.abs(event.clientX - startX);
      const dy = Math.abs(event.clientY - startY);
      if (dx < 8 && dy < 8) return;
      if (dy >= dx) {
        intent = 'scroll';
        return;
      }
      intent = 'drag';
      stageEl.setPointerCapture?.(event.pointerId);
    }

    if (intent === 'drag') {
      updateFromClientX(event.clientX);
    }
  });

  const endDrag = (event) => {
    if (intent === 'idle') return;
    if (intent === 'drag') {
      stageEl.releasePointerCapture?.(event.pointerId);
    }
    intent = 'idle';
    activePointerId = null;
  };
  stageEl.addEventListener('pointerup', endDrag);
  stageEl.addEventListener('pointercancel', endDrag);

  tabBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      cancelNudge();
      const idx = Number(btn.dataset.compareTab || 0);
      if (idx !== activePairIndex) {
        renderPair(idx);
      }
    });
  });

  renderPair(0);

  if ('IntersectionObserver' in window) {
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            obs.unobserve(entry.target);
            runFirstViewNudge();
          }
        });
      },
      { threshold: 0.45 }
    );
    obs.observe(stageEl);
  }
}

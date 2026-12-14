import { escapeHtml } from '../lib/catalog.js';

let uid = 0;

export function mountCustomSelect(mountEl, { options = [], value = '', label = 'Select option', onChange } = {}) {
  if (!mountEl) return null;
  uid += 1;
  const listboxId = `custom-select-list-${uid}`;
  let currentValue = value || (options[0]?.value ?? '');
  let isOpen = false;
  let highlightedIndex = Math.max(0, options.findIndex((o) => o.value === currentValue));

  function getSelectedOption() {
    return options.find((o) => o.value === currentValue) || options[0] || { value: '', label: '' };
  }

  const selectedInit = getSelectedOption();
  mountEl.innerHTML = `
    <div class="custom-select" data-open="false">
      <button
        type="button"
        class="custom-select-trigger"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded="false"
        aria-controls="${listboxId}"
        aria-label="${escapeHtml(label)}: ${escapeHtml(selectedInit.label)}"
      >
        <span class="custom-select-value">${escapeHtml(selectedInit.label)}</span>
        <svg class="custom-select-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <path d="M6 9l6 6 6-6"/>
        </svg>
      </button>
      <ul
        id="${listboxId}"
        class="custom-select-menu"
        role="listbox"
        aria-label="${escapeHtml(label)}"
        hidden
      >
        ${options
          .map(
            (opt) => `
            <li
              role="option"
              class="custom-select-option"
              data-value="${escapeHtml(opt.value)}"
              aria-selected="false"
              tabindex="-1"
            >
              <span>${escapeHtml(opt.label)}</span>
              <svg class="custom-select-check" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
                <path d="M5 13l4 4L19 7"/>
              </svg>
            </li>
          `
          )
          .join('')}
      </ul>
    </div>
  `;

  const rootEl = mountEl.querySelector('.custom-select');
  const triggerEl = mountEl.querySelector('.custom-select-trigger');
  const valueEl = mountEl.querySelector('.custom-select-value');
  const menuEl = mountEl.querySelector('.custom-select-menu');
  const optionEls = Array.from(mountEl.querySelectorAll('.custom-select-option'));

  function syncUi() {
    const selected = getSelectedOption();
    rootEl.setAttribute('data-open', isOpen ? 'true' : 'false');
    triggerEl.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    triggerEl.setAttribute('aria-label', `${label}: ${selected.label}`);
    valueEl.textContent = selected.label;
    menuEl.hidden = !isOpen;

    optionEls.forEach((optEl, idx) => {
      const isSelected = optEl.dataset.value === currentValue;
      const isHighlighted = idx === highlightedIndex;
      optEl.classList.toggle('is-selected', isSelected);
      optEl.classList.toggle('is-highlighted', isHighlighted);
      optEl.setAttribute('aria-selected', isSelected ? 'true' : 'false');
    });
  }

  function openMenu() {
    isOpen = true;
    highlightedIndex = Math.max(0, options.findIndex((o) => o.value === currentValue));
    syncUi();
  }

  function closeMenu({ restoreFocus = false } = {}) {
    if (!isOpen) return;
    isOpen = false;
    syncUi();
    if (restoreFocus) triggerEl.focus();
  }

  function selectByIndex(idx) {
    const opt = options[idx];
    if (!opt) return;
    const changed = opt.value !== currentValue;
    currentValue = opt.value;
    highlightedIndex = idx;
    isOpen = false;
    syncUi();
    triggerEl.focus();
    if (changed && onChange) {
      onChange(currentValue);
    }
  }

  triggerEl.addEventListener('click', (event) => {
    event.stopPropagation();
    if (isOpen) closeMenu();
    else openMenu();
  });

  menuEl.addEventListener('click', (event) => {
    event.stopPropagation();
    const optEl = event.target.closest('.custom-select-option');
    if (!optEl) return;
    const idx = options.findIndex((o) => o.value === optEl.dataset.value);
    if (idx >= 0) selectByIndex(idx);
  });

  mountEl.addEventListener('keydown', (event) => {
    if (!isOpen) {
      if (['Enter', ' ', 'ArrowDown', 'ArrowUp'].includes(event.key)) {
        event.preventDefault();
        openMenu();
      }
      return;
    }

    if (event.key === 'Escape') {
      event.preventDefault();
      closeMenu({ restoreFocus: true });
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      highlightedIndex = (highlightedIndex + 1) % options.length;
      syncUi();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      highlightedIndex = (highlightedIndex - 1 + options.length) % options.length;
      syncUi();
    } else if (event.key === 'Home') {
      event.preventDefault();
      highlightedIndex = 0;
      syncUi();
    } else if (event.key === 'End') {
      event.preventDefault();
      highlightedIndex = options.length - 1;
      syncUi();
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      selectByIndex(highlightedIndex);
    } else if (event.key === 'Tab') {
      closeMenu();
    }
  });

  document.addEventListener('click', (event) => {
    if (isOpen && !mountEl.contains(event.target)) {
      closeMenu();
    }
  });

  syncUi();

  return {
    getValue() {
      return currentValue;
    },
    setValue(nextVal) {
      if (options.some((o) => o.value === nextVal)) {
        currentValue = nextVal;
        highlightedIndex = options.findIndex((o) => o.value === nextVal);
        syncUi();
      }
    }
  };
}

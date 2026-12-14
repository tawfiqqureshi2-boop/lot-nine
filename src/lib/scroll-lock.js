const activeLocks = new Map();

function syncBodyScrollLock() {
  if (activeLocks.size > 0) {
    document.body.style.overflow = 'hidden';
  } else {
    document.body.style.overflow = '';
    document.documentElement.style.overflow = '';
  }
}

export function lockBodyScroll(id, onForceClose = null) {
  if (!id) return;
  activeLocks.set(id, typeof onForceClose === 'function' ? onForceClose : null);
  syncBodyScrollLock();
}

export function unlockBodyScroll(id) {
  if (!id) return;
  activeLocks.delete(id);
  syncBodyScrollLock();
}

export function forceUnlockBodyScroll() {
  const callbacks = Array.from(activeLocks.values());
  activeLocks.clear();
  syncBodyScrollLock();
  callbacks.forEach((cb) => {
    try {
      cb?.();
    } catch {
      // Ignore cleanup errors during navigation teardown
    }
  });
}

if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', forceUnlockBodyScroll);
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) {
      forceUnlockBodyScroll();
    } else if (activeLocks.size === 0) {
      syncBodyScrollLock();
    }
  });
  window.addEventListener('beforeunload', forceUnlockBodyScroll);
  window.addEventListener('popstate', forceUnlockBodyScroll);
}

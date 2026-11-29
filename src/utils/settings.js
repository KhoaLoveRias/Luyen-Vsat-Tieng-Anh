const SEONGHYEON_STORAGE_KEY = 'vsat_seonghyeon_enabled';
const DARK_MODE_STORAGE_KEY = 'vsat_dark_mode';

export function loadSeonghyeonEnabled() {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(SEONGHYEON_STORAGE_KEY);
    if (raw === null) return true;
    return raw !== 'false';
  } catch {
    return true;
  }
}

export function saveSeonghyeonEnabled(enabled) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SEONGHYEON_STORAGE_KEY, enabled ? 'true' : 'false');
  } catch {
    // Ignore storage errors
  }
}

export function loadDarkMode() {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(DARK_MODE_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveDarkMode(enabled) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DARK_MODE_STORAGE_KEY, enabled ? 'true' : 'false');
  } catch {
    // Ignore storage errors
  }
}

export function applyDarkModeClass(enabled) {
  if (typeof document === 'undefined') return;
  const isDark = Boolean(enabled);
  document.documentElement.classList.toggle('dark', isDark);
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  if (themeMeta) {
    themeMeta.setAttribute('content', isDark ? '#020617' : '#ffffff');
  }
}

const ASSISTANT_STORAGE_KEY = 'vsat_assistant_enabled';
const LEGACY_ASSISTANT_STORAGE_KEY = 'vsat_seonghyeon_enabled';
const DARK_MODE_STORAGE_KEY = 'vsat_dark_mode';

/**
 * Resolve assistantEnabled with backward-compatible fallback to legacy seonghyeonEnabled.
 */
export function resolveAssistantEnabled(preferences) {
  const raw = preferences?.assistantEnabled ?? preferences?.seonghyeonEnabled ?? true;
  return raw !== false;
}

function collectLegacyAssistantStorageKeys(storage) {
  const keys = [];
  if (!storage) return keys;
  try {
    for (let i = 0; i < storage.length; i += 1) {
      const key = storage.key(i);
      if (key && key.toLowerCase().includes('seonghyeon')) {
        keys.push(key);
      }
    }
  } catch {
    // Ignore storage iteration errors
  }
  return keys;
}

function removeLegacyAssistantStorageKeys(storage, keys) {
  if (!storage) return;
  const targets = new Set([LEGACY_ASSISTANT_STORAGE_KEY, ...(keys || [])]);
  for (const key of targets) {
    try {
      storage.removeItem(key);
    } catch {
      // Ignore storage errors
    }
  }
}

export function loadAssistantEnabled() {
  if (typeof window === 'undefined' || !window.localStorage) return true;
  try {
    const storage = window.localStorage;
    const newRaw = storage.getItem(ASSISTANT_STORAGE_KEY);
    const legacyKeys = collectLegacyAssistantStorageKeys(storage);

    let legacyRaw = storage.getItem(LEGACY_ASSISTANT_STORAGE_KEY);
    if (legacyRaw === null && legacyKeys.length > 0) {
      for (const key of legacyKeys) {
        const val = storage.getItem(key);
        if (val !== null) {
          legacyRaw = val;
          break;
        }
      }
    }

    if (newRaw === null && legacyRaw !== null) {
      const migratedValue = legacyRaw !== 'false';
      storage.setItem(ASSISTANT_STORAGE_KEY, migratedValue ? 'true' : 'false');
    }

    if (legacyKeys.length > 0 || legacyRaw !== null) {
      removeLegacyAssistantStorageKeys(storage, legacyKeys);
    }

    if (newRaw !== null) return newRaw !== 'false';
    if (legacyRaw !== null) return legacyRaw !== 'false';
    return true;
  } catch {
    return true;
  }
}

export function saveAssistantEnabled(enabled) {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const storage = window.localStorage;
    storage.setItem(ASSISTANT_STORAGE_KEY, enabled ? 'true' : 'false');
    const legacyKeys = collectLegacyAssistantStorageKeys(storage);
    removeLegacyAssistantStorageKeys(storage, legacyKeys);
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

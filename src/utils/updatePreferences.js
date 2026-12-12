import { useCallback, useSyncExternalStore } from 'react';

export const LAST_SEEN_VERSION_KEY = 'vsat_last_seen_version';
export const HIDE_UPDATE_POPUP_KEY = 'vsat_hide_update_popup';
const UPDATE_PREFS_EVENT = 'vsat:update-prefs-change';

/**
 * Format a numeric or string version (e.g. "1", "1.00", "v1.1") as "V1.00".
 */
export function formatVersionLabel(version) {
  const cleaned = String(version ?? '')
    .trim()
    .replace(/^[vV]/, '');
  const parsed = Number.parseFloat(cleaned);
  if (!Number.isFinite(parsed) || parsed < 0) {
    return 'V1.00';
  }
  const cents = Math.round(parsed * 100);
  return `V${(cents / 100).toFixed(2)}`;
}

/**
 * Format an ISO date string ("YYYY-MM-DD") to Vietnamese "DD/MM/YYYY".
 */
export function formatReleaseDateVi(isoDate) {
  const raw = String(isoDate ?? '').trim();
  const match = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return raw;
  return `${match[3]}/${match[2]}/${match[1]}`;
}

export function loadHideUpdatePopup() {
  if (typeof window === 'undefined' || !window.localStorage) return false;
  try {
    return window.localStorage.getItem(HIDE_UPDATE_POPUP_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveHideUpdatePopup(hidden) {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(HIDE_UPDATE_POPUP_KEY, hidden ? 'true' : 'false');
    window.dispatchEvent(new CustomEvent(UPDATE_PREFS_EVENT));
  } catch {
    // Ignore storage errors
  }
}

export function loadLastSeenVersion() {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  try {
    const val = window.localStorage.getItem(LAST_SEEN_VERSION_KEY);
    return val ? val : null;
  } catch {
    return null;
  }
}

export function saveLastSeenVersion(version) {
  if (typeof window === 'undefined' || !window.localStorage || !version) return;
  try {
    window.localStorage.setItem(LAST_SEEN_VERSION_KEY, String(version));
    window.dispatchEvent(new CustomEvent(UPDATE_PREFS_EVENT));
  } catch {
    // Ignore storage errors
  }
}

export function shouldAutoShowUpdatePopup(currentVersion) {
  if (!currentVersion) return false;
  if (loadHideUpdatePopup()) return false;
  return loadLastSeenVersion() !== String(currentVersion);
}

function subscribeUpdatePrefs(callback) {
  if (typeof window === 'undefined') return () => {};
  const handleStorage = (event) => {
    if (
      !event.key ||
      event.key === HIDE_UPDATE_POPUP_KEY ||
      event.key === LAST_SEEN_VERSION_KEY
    ) {
      callback();
    }
  };
  const handleLocalChange = () => callback();

  window.addEventListener('storage', handleStorage);
  window.addEventListener(UPDATE_PREFS_EVENT, handleLocalChange);
  return () => {
    window.removeEventListener('storage', handleStorage);
    window.removeEventListener(UPDATE_PREFS_EVENT, handleLocalChange);
  };
}

function getHidePopupSnapshot() {
  return loadHideUpdatePopup();
}

function getLastSeenSnapshot() {
  return loadLastSeenVersion();
}

/**
 * Shared reactive store for update popup preferences backed by localStorage (0 Firestore reads).
 */
export function useUpdatePreferences() {
  const hideUpdatePopup = useSyncExternalStore(
    subscribeUpdatePrefs,
    getHidePopupSnapshot,
    () => false
  );
  const lastSeenVersion = useSyncExternalStore(
    subscribeUpdatePrefs,
    getLastSeenSnapshot,
    () => null
  );

  const setHideUpdatePopup = useCallback((hidden) => {
    saveHideUpdatePopup(Boolean(hidden));
  }, []);

  const toggleHideUpdatePopup = useCallback(() => {
    saveHideUpdatePopup(!loadHideUpdatePopup());
  }, []);

  const markVersionSeen = useCallback((version) => {
    saveLastSeenVersion(version);
  }, []);

  return {
    hideUpdatePopup,
    setHideUpdatePopup,
    toggleHideUpdatePopup,
    lastSeenVersion,
    markVersionSeen,
  };
}

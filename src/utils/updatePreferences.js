import { useCallback, useSyncExternalStore } from 'react';

export const LAST_SEEN_VERSION_KEY = 'vsat_last_seen_version';
export const HIDE_UPDATE_POPUP_KEY = 'vsat_hide_update_popup';
const CLOUD_OWNER_STORAGE_KEY = 'vsat_cloud_owner_uid';
const UPDATE_PREFS_EVENT = 'vsat:update-prefs-change';

let activeUpdateUserId = null;

/**
 * Normalize a version string by trimming whitespace and stripping leading "V"/"v" prefixes.
 * Example: "V1.01" -> "1.01", " v1.03 " -> "1.03".
 */
export function normalizeVersion(version) {
  if (version === null || version === undefined) return '';
  return String(version)
    .trim()
    .replace(/^[vV]+/, '')
    .trim();
}

/**
 * Read the single canonical latest version from changelog data.
 */
export function getLatestChangelogVersion(changelog) {
  return normalizeVersion(changelog?.currentVersion || changelog?.releases?.[0]?.version || '');
}

/**
 * Format a numeric or string version (e.g. "1", "1.00", "v1.1") as "V1.00".
 */
export function formatVersionLabel(version) {
  const cleaned = normalizeVersion(version);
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

function emitUpdatePrefsChange() {
  if (
    typeof window !== 'undefined' &&
    typeof window.dispatchEvent === 'function' &&
    typeof CustomEvent === 'function'
  ) {
    window.dispatchEvent(new CustomEvent(UPDATE_PREFS_EVENT));
  }
}

function resolveUid(uid) {
  if (uid !== undefined) {
    return uid ? String(uid).trim() : null;
  }
  return activeUpdateUserId;
}

export function setUpdatePreferencesUser(uid) {
  const nextUid = uid ? String(uid).trim() : null;
  if (nextUid === activeUpdateUserId) return;
  activeUpdateUserId = nextUid;
  emitUpdatePrefsChange();
}

export function getLastSeenVersionKey(uid) {
  const targetUid = resolveUid(uid);
  return targetUid ? `${LAST_SEEN_VERSION_KEY}_${targetUid}` : LAST_SEEN_VERSION_KEY;
}

export function getHideUpdatePopupKey(uid) {
  const targetUid = resolveUid(uid);
  return targetUid ? `${HIDE_UPDATE_POPUP_KEY}_${targetUid}` : HIDE_UPDATE_POPUP_KEY;
}

/**
 * Keys preserved across cloudSync localStorage resets so update notice state survives tab restarts.
 */
export function isPreservedUpdatePrefKey(key) {
  if (!key || typeof key !== 'string') return false;
  return (
    key === HIDE_UPDATE_POPUP_KEY ||
    key.startsWith(`${HIDE_UPDATE_POPUP_KEY}_`) ||
    key.startsWith(`${LAST_SEEN_VERSION_KEY}_`)
  );
}

/**
 * Remove all `vsat_` localStorage keys except preserved update preferences.
 */
export function purgeNonPreservedVsatKeys(
  storage = typeof window !== 'undefined' ? window.localStorage : null
) {
  if (!storage) return;
  try {
    const keysToRemove = [];
    for (let i = 0; i < storage.length; i += 1) {
      const key = storage.key(i);
      if (key && key.startsWith('vsat_') && !isPreservedUpdatePrefKey(key)) {
        keysToRemove.push(key);
      }
    }
    for (const key of keysToRemove) {
      storage.removeItem(key);
    }
  } catch {
    // Ignore storage errors in restricted modes
  }
}

export function loadHideUpdatePopup(uid) {
  if (typeof window === 'undefined' || !window.localStorage) return false;
  try {
    const targetUid = resolveUid(uid);
    if (targetUid) {
      const scopedVal = window.localStorage.getItem(getHideUpdatePopupKey(targetUid));
      if (scopedVal === 'true' || scopedVal === 'false') {
        return scopedVal === 'true';
      }
      return window.localStorage.getItem(HIDE_UPDATE_POPUP_KEY) === 'true';
    }
    return window.localStorage.getItem(HIDE_UPDATE_POPUP_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveHideUpdatePopup(hidden, uid) {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const targetUid = resolveUid(uid);
    window.localStorage.setItem(getHideUpdatePopupKey(targetUid), hidden ? 'true' : 'false');
    emitUpdatePrefsChange();
  } catch {
    // Ignore storage errors
  }
}

export function loadLastSeenVersion(uid) {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  try {
    const targetUid = resolveUid(uid);
    const val = window.localStorage.getItem(getLastSeenVersionKey(targetUid));
    if (val) {
      return normalizeVersion(val) || null;
    }
    if (targetUid && window.localStorage.getItem(CLOUD_OWNER_STORAGE_KEY) === targetUid) {
      const legacyVal = window.localStorage.getItem(LAST_SEEN_VERSION_KEY);
      return normalizeVersion(legacyVal) || null;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveLastSeenVersion(version, uid) {
  const normalized = normalizeVersion(version);
  if (typeof window === 'undefined' || !window.localStorage || !normalized) return;
  try {
    const targetUid = resolveUid(uid);
    window.localStorage.setItem(getLastSeenVersionKey(targetUid), normalized);
    emitUpdatePrefsChange();
  } catch {
    // Ignore storage errors
  }
}

export function shouldAutoShowUpdatePopup(currentVersion, uid) {
  const normalizedCurrent = normalizeVersion(currentVersion);
  const targetUid = resolveUid(uid);
  if (!normalizedCurrent || !targetUid) return false;
  if (loadHideUpdatePopup(targetUid)) return false;
  return loadLastSeenVersion(targetUid) !== normalizedCurrent;
}

function subscribeUpdatePrefs(callback) {
  if (typeof window === 'undefined') return () => {};
  const handleStorage = (event) => {
    const key = event?.key;
    if (
      !key ||
      key === HIDE_UPDATE_POPUP_KEY ||
      key === LAST_SEEN_VERSION_KEY ||
      key.startsWith(`${HIDE_UPDATE_POPUP_KEY}_`) ||
      key.startsWith(`${LAST_SEEN_VERSION_KEY}_`)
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

/**
 * Shared reactive store for update popup preferences backed by localStorage (0 Firestore reads).
 */
export function useUpdatePreferences(uid) {
  const targetUid = resolveUid(uid);

  const hideUpdatePopup = useSyncExternalStore(
    subscribeUpdatePrefs,
    () => loadHideUpdatePopup(targetUid),
    () => false
  );
  const lastSeenVersion = useSyncExternalStore(
    subscribeUpdatePrefs,
    () => loadLastSeenVersion(targetUid),
    () => null
  );

  const setHideUpdatePopup = useCallback(
    (hidden) => {
      saveHideUpdatePopup(Boolean(hidden), targetUid);
    },
    [targetUid]
  );

  const toggleHideUpdatePopup = useCallback(() => {
    saveHideUpdatePopup(!loadHideUpdatePopup(targetUid), targetUid);
  }, [targetUid]);

  const markVersionSeen = useCallback(
    (version) => {
      saveLastSeenVersion(version, targetUid);
    },
    [targetUid]
  );

  return {
    hideUpdatePopup,
    setHideUpdatePopup,
    toggleHideUpdatePopup,
    lastSeenVersion,
    markVersionSeen,
  };
}

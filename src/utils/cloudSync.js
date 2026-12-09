import { deleteField, doc, getDoc, setDoc } from 'firebase/firestore';
import { DEFAULT_AVATAR_ID } from '../config/avatars';
import { SYNCABLE_SUBJECTS } from '../config/subjects';
import { db as firestoreDb, isFirebaseConfigured } from '../firebase';
import {
  getDailyBankStats,
  loadDailyTask,
  loadLearnedDailyIds,
  saveDailyTask,
  saveLearnedDailyIds,
} from './dailyTask';
import { loadDatabase, saveDatabase } from './database';
import { loadSoundEnabled, saveSoundEnabled } from './sound';
import {
  loadDarkMode,
  loadAssistantEnabled,
  resolveAssistantEnabled,
  saveDarkMode,
  saveAssistantEnabled,
} from './settings';
import {
  createEmptyPartAccuracy,
  getLocalDateKey,
  getStatsKeys,
  loadDailyStudy,
  loadLifetimeExercisesCount,
  loadLifetimePvCount,
  loadLifetimeVocabCount,
  loadMockHistory,
  loadPartAccuracy,
  loadProctoredHistory,
  loadSubjectAccuracy,
  loadTotalStudySeconds,
  normalizeProctoredSessionEntry,
  saveDailyStudy,
  saveLifetimeExercisesCount,
  saveLifetimePvCount,
  saveLifetimeVocabCount,
  savePartAccuracy,
  saveProctoredHistory,
  saveTotalStudySeconds,
} from './stats';
import {
  deriveStreakFromHistory,
  isStreakEmpty,
  loadStreak,
  mergeStreakData,
  normalizeStreakData,
  saveStreak,
} from './streak';
import { loadWrongIds, saveWrongIds } from './wrongQueue';

export const CLOUD_OWNER_KEY = 'vsat_cloud_owner_uid';

const pendingLegacyAssistantCleanupUids = new Set();
const lastOnlinePresenceWriteByUid = new Map();
const PRESENCE_DEDUPE_MS = 15_000;

export async function updateUserPresence(
  uid,
  { isOnline = true, email = '', displayName = '', force = false } = {}
) {
  if (!uid || !isFirebaseConfigured) return false;

  const nowMs = Date.now();
  if (isOnline === true && !force) {
    const lastTs = lastOnlinePresenceWriteByUid.get(uid) || 0;
    if (nowMs - lastTs < PRESENCE_DEDUPE_MS) {
      return true;
    }
  }

  const payload = {
    isOnline: Boolean(isOnline),
    lastActiveAt: nowMs,
    ...(email ? { email: String(email).trim() } : {}),
    ...(displayName ? { displayName: String(displayName).trim() } : {}),
  };

  try {
    await setDoc(doc(firestoreDb, 'users', uid), payload, { merge: true });
    if (isOnline) {
      lastOnlinePresenceWriteByUid.set(uid, nowMs);
    } else {
      lastOnlinePresenceWriteByUid.delete(uid);
    }
    return true;
  } catch (err) {
    console.debug('[Presence] Failed to update user presence:', err?.message);
    return false;
  }
}

export async function markUserOffline(uid) {
  return updateUserPresence(uid, { isOnline: false, force: true });
}

function hasLegacyAssistantPreference(preferences) {
  return Boolean(preferences && preferences.seonghyeonEnabled !== undefined);
}

export function clearAllVsatLocalStorage() {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const keysToRemove = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (key && key.startsWith('vsat_')) {
        keysToRemove.push(key);
      }
    }
    for (const key of keysToRemove) {
      window.localStorage.removeItem(key);
    }
  } catch {
    // Ignore storage errors in restricted modes
  }
}

export function collectSubjectFromLocalStorage(subjectId) {
  const exerciseDb = loadDatabase(subjectId);
  const dailyStats = getDailyBankStats(subjectId);
  const dailyLearned = loadLearnedDailyIds(subjectId);

  return {
    db: {
      version: 2,
      completedCodes: Array.isArray(exerciseDb.completedCodes) ? exerciseDb.completedCodes : [],
      savedCodes: Array.isArray(exerciseDb.savedCodes) ? exerciseDb.savedCodes : [],
      savedItems:
        exerciseDb.savedItems && typeof exerciseDb.savedItems === 'object'
          ? exerciseDb.savedItems
          : {},
      updatedAt: exerciseDb.updatedAt || new Date().toISOString(),
    },
    lifetime_done: loadLifetimeExercisesCount(exerciseDb.completedCodes, subjectId),
    lifetime_vocab_count: loadLifetimeVocabCount(dailyStats.vocabLearned, subjectId),
    lifetime_pv_count: loadLifetimePvCount(dailyStats.phrasalLearned, subjectId),
    accuracy: loadSubjectAccuracy(subjectId),
    part_accuracy: loadPartAccuracy(subjectId),
    wrong_ids: loadWrongIds(subjectId),
    mock_history: loadMockHistory(subjectId),
    daily_study: loadDailyStudy(subjectId),
    total_study_seconds: loadTotalStudySeconds(subjectId),
    daily_task: loadDailyTask(subjectId),
    daily_learned: dailyLearned,
  };
}

export function collectAllSubjectsFromLocalStorage() {
  const subjects = {};
  for (const subject of SYNCABLE_SUBJECTS) {
    subjects[subject.id] = collectSubjectFromLocalStorage(subject.id);
  }
  return {
    preferences: {
      soundEnabled: loadSoundEnabled(),
      assistantEnabled: loadAssistantEnabled(),
      darkMode: loadDarkMode(),
    },
    subjects,
    proctored_mock_history: loadProctoredHistory(),
    streak: loadStreak(),
  };
}

export function hasAnyLearningData(snapshot) {
  if (snapshot?.streak && !isStreakEmpty(snapshot.streak)) {
    return true;
  }
  if (Array.isArray(snapshot?.proctored_mock_history) && snapshot.proctored_mock_history.length > 0) {
    return true;
  }
  const subjects = snapshot?.subjects || {};
  return Object.values(subjects).some((subj) => {
    if (!subj || typeof subj !== 'object') return false;
    if (Array.isArray(subj.db?.completedCodes) && subj.db.completedCodes.length > 0) return true;
    if (Array.isArray(subj.db?.savedCodes) && subj.db.savedCodes.length > 0) return true;
    if (Array.isArray(subj.wrong_ids) && subj.wrong_ids.length > 0) return true;
    if (Array.isArray(subj.mock_history) && subj.mock_history.length > 0) return true;
    if (subj.daily_task) return true;
    if ((subj.lifetime_done || 0) > 0) return true;
    if ((subj.lifetime_vocab_count || 0) > 0) return true;
    if ((subj.lifetime_pv_count || 0) > 0) return true;
    if ((subj.total_study_seconds || 0) > 0) return true;
    if ((subj.accuracy?.total || 0) > 0) return true;
    if (
      subj.daily_learned &&
      Object.values(subj.daily_learned).some((arr) => Array.isArray(arr) && arr.length > 0)
    ) {
      return true;
    }
    return false;
  });
}

function mergeMockHistories(cloudList = [], localList = []) {
  const map = new Map();
  const addAll = (list) => {
    if (!Array.isArray(list)) return;
    for (const entry of list) {
      if (
        !entry ||
        entry.score === null ||
        entry.score === undefined ||
        entry.score === '' ||
        typeof entry.score === 'boolean' ||
        Array.isArray(entry.score) ||
        !Number.isFinite(Number(entry.score))
      ) {
        continue;
      }
      const key = entry.id || `${entry.submittedAt || ''}_${entry.score}`;
      const existing = map.get(key);
      const hasDetails = Boolean(entry.userAnswers && entry.examId);
      const existingHasDetails = Boolean(existing?.userAnswers && existing?.examId);
      if (!existing || (hasDetails && !existingHasDetails)) {
        map.set(key, {
          ...entry,
          score: Number(entry.score),
          maxScore: Number.isFinite(Number(entry.maxScore)) ? Number(entry.maxScore) : 150,
          submittedAt:
            typeof entry.submittedAt === 'string' ? entry.submittedAt : new Date().toISOString(),
          autoSubmitted: Boolean(entry.autoSubmitted),
        });
      }
    }
  };
  addAll(cloudList);
  addAll(localList);
  return [...map.values()].sort((a, b) =>
    String(a.submittedAt).localeCompare(String(b.submittedAt))
  );
}

function mergeProctoredHistories(cloudList = [], localList = []) {
  const map = new Map();
  const addAll = (list) => {
    if (!Array.isArray(list)) return;
    for (const raw of list) {
      const normalized = normalizeProctoredSessionEntry(raw);
      if (!normalized) continue;
      if (!map.has(normalized.id)) {
        map.set(normalized.id, normalized);
      }
    }
  };
  addAll(cloudList);
  addAll(localList);
  return [...map.values()]
    .sort((a, b) => String(b.completedAt).localeCompare(String(a.completedAt)))
    .slice(0, 40);
}

function mergeAccuracyPair(cloudAcc, localAcc) {
  const cTotal = Math.max(0, Math.floor(Number(cloudAcc?.total) || 0));
  const cCorrect = Math.max(0, Math.min(cTotal, Math.floor(Number(cloudAcc?.correct) || 0)));
  const lTotal = Math.max(0, Math.floor(Number(localAcc?.total) || 0));
  const lCorrect = Math.max(0, Math.min(lTotal, Math.floor(Number(localAcc?.correct) || 0)));

  if (cTotal === 0) return { correct: lCorrect, total: lTotal };
  if (lTotal > cTotal) return { correct: lCorrect, total: lTotal };
  return { correct: cCorrect, total: cTotal };
}

function mergeDailyLearned(cloudLearned = {}, localLearned = {}) {
  const keys = new Set([...Object.keys(cloudLearned || {}), ...Object.keys(localLearned || {})]);
  const merged = {};
  for (const key of keys) {
    const cArr = Array.isArray(cloudLearned?.[key]) ? cloudLearned[key] : [];
    const lArr = Array.isArray(localLearned?.[key]) ? localLearned[key] : [];
    merged[key] = [...new Set([...cArr, ...lArr])];
  }
  return merged;
}

function mergeDailyStudy(cloudDaily, localDaily) {
  const today = getLocalDateKey();
  const cValid = cloudDaily && cloudDaily.date === today ? Math.max(0, Number(cloudDaily.seconds) || 0) : 0;
  const lValid = localDaily && localDaily.date === today ? Math.max(0, Number(localDaily.seconds) || 0) : 0;
  return {
    date: today,
    seconds: Math.max(cValid, lValid),
  };
}

export function mergeSnapshots(cloudSubjects = {}, localSubjects = {}) {
  const merged = {};

  for (const subject of SYNCABLE_SUBJECTS) {
    const sid = subject.id;
    const c = cloudSubjects?.[sid] || {};
    const l = localSubjects?.[sid] || {};

    const cCompleted = Array.isArray(c.db?.completedCodes) ? c.db.completedCodes : [];
    const lCompleted = Array.isArray(l.db?.completedCodes) ? l.db.completedCodes : [];
    const cSaved = Array.isArray(c.db?.savedCodes) ? c.db.savedCodes : [];
    const lSaved = Array.isArray(l.db?.savedCodes) ? l.db.savedCodes : [];
    const cSavedItems = c.db?.savedItems && typeof c.db.savedItems === 'object' ? c.db.savedItems : {};
    const lSavedItems = l.db?.savedItems && typeof l.db.savedItems === 'object' ? l.db.savedItems : {};

    const cWrong = Array.isArray(c.wrong_ids) ? c.wrong_ids : [];
    const lWrong = Array.isArray(l.wrong_ids) ? l.wrong_ids : [];

    const baseParts = createEmptyPartAccuracy();
    const mergedParts = {};
    for (const partKey of Object.keys(baseParts)) {
      mergedParts[partKey] = mergeAccuracyPair(c.part_accuracy?.[partKey], l.part_accuracy?.[partKey]);
    }

    const completedCodes = [...new Set([...cCompleted, ...lCompleted])];
    const savedCodes = [...new Set([...cSaved, ...lSaved])];
    const savedItems = { ...cSavedItems, ...lSavedItems };

    merged[sid] = {
      db: {
        version: 2,
        completedCodes,
        savedCodes,
        savedItems,
        updatedAt: new Date().toISOString(),
      },
      lifetime_done: Math.max(
        Number(c.lifetime_done) || 0,
        Number(l.lifetime_done) || 0,
        completedCodes.length
      ),
      lifetime_vocab_count: Math.max(
        Number(c.lifetime_vocab_count) || 0,
        Number(l.lifetime_vocab_count) || 0
      ),
      lifetime_pv_count: Math.max(
        Number(c.lifetime_pv_count) || 0,
        Number(l.lifetime_pv_count) || 0
      ),
      accuracy: mergeAccuracyPair(c.accuracy, l.accuracy),
      part_accuracy: mergedParts,
      wrong_ids: [...new Set([...cWrong, ...lWrong])],
      mock_history: mergeMockHistories(c.mock_history, l.mock_history),
      daily_study: mergeDailyStudy(c.daily_study, l.daily_study),
      total_study_seconds: Math.max(
        Number(c.total_study_seconds) || 0,
        Number(l.total_study_seconds) || 0
      ),
      daily_task: c.daily_task || l.daily_task || null,
      daily_learned: mergeDailyLearned(c.daily_learned, l.daily_learned),
    };
  }

  return merged;
}

export function hydrateLocalStorageFromCloud(uid, cloudData = {}) {
  clearAllVsatLocalStorage();

  const soundEnabled = cloudData?.preferences?.soundEnabled !== false;
  saveSoundEnabled(soundEnabled);
  const assistantEnabled = resolveAssistantEnabled(cloudData?.preferences);
  saveAssistantEnabled(assistantEnabled);
  const darkMode = cloudData?.preferences?.darkMode === true;
  saveDarkMode(darkMode);

  const subjects = cloudData?.subjects || {};
  for (const subject of SYNCABLE_SUBJECTS) {
    const sid = subject.id;
    const s = subjects[sid] || {};

    const savedDb = saveDatabase(
      {
        version: 2,
        completedCodes: Array.isArray(s.db?.completedCodes) ? s.db.completedCodes : [],
        savedCodes: Array.isArray(s.db?.savedCodes) ? s.db.savedCodes : [],
        savedItems:
          s.db?.savedItems && typeof s.db.savedItems === 'object' ? s.db.savedItems : {},
      },
      sid
    );

    if (s.daily_learned && typeof s.daily_learned === 'object') {
      saveLearnedDailyIds(s.daily_learned, sid);
    }

    saveLifetimeExercisesCount(
      Math.max(Number(s.lifetime_done) || 0, savedDb.completedCodes.length),
      sid
    );
    saveLifetimeVocabCount(Number(s.lifetime_vocab_count) || 0, sid);
    saveLifetimePvCount(Number(s.lifetime_pv_count) || 0, sid);

    const statsKeys = getStatsKeys(sid);
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        const acc = s.accuracy || { correct: 0, total: 0 };
        const total = Math.max(0, Math.floor(Number(acc.total) || 0));
        const correct = Math.max(0, Math.min(total, Math.floor(Number(acc.correct) || 0)));
        window.localStorage.setItem(statsKeys.accuracy, JSON.stringify({ correct, total }));

        const history = Array.isArray(s.mock_history) ? s.mock_history : [];
        window.localStorage.setItem(statsKeys.mockHistory, JSON.stringify(history));
      } catch {
        // Ignore storage errors
      }
    }

    savePartAccuracy(s.part_accuracy || createEmptyPartAccuracy(), sid);
    saveWrongIds(Array.isArray(s.wrong_ids) ? s.wrong_ids : [], sid);
    saveDailyStudy(s.daily_study || { date: getLocalDateKey(), seconds: 0 }, sid);
    saveTotalStudySeconds(Number(s.total_study_seconds) || 0, sid);
    saveDailyTask(s.daily_task || null, sid);
  }

  const resolvedProctoredHistory = Array.isArray(cloudData?.proctored_mock_history)
    ? cloudData.proctored_mock_history
    : [];
  saveProctoredHistory(resolvedProctoredHistory);

  const cloudStreak = cloudData?.streak ? normalizeStreakData(cloudData.streak) : null;
  const resolvedStreak =
    cloudStreak && !isStreakEmpty(cloudStreak)
      ? cloudStreak
      : deriveStreakFromHistory({
          subjects,
          proctoredHistory: resolvedProctoredHistory,
        });
  saveStreak(resolvedStreak);

  if (typeof window !== 'undefined' && window.localStorage && uid) {
    try {
      window.localStorage.setItem(CLOUD_OWNER_KEY, uid);
    } catch {
      // Ignore storage errors
    }
  }
}

function resolveProfile(firebaseUser, cloudProfile = {}, fallbackProfile = {}, rootData = {}) {
  const emailName = firebaseUser?.email ? firebaseUser.email.split('@')[0] : '';
  const displayName =
    String(
      cloudProfile?.displayName ||
        fallbackProfile?.displayName ||
        firebaseUser?.displayName ||
        emailName ||
        'Bạn học V-SAT'
    ).trim() || 'Bạn học V-SAT';

  const username = String(
    cloudProfile?.username || fallbackProfile?.username || emailName || ''
  )
    .trim()
    .toLowerCase();

  const avatar = String(
    cloudProfile?.avatar || fallbackProfile?.avatar || DEFAULT_AVATAR_ID
  ).trim();

  const isAdmin = Boolean(
    rootData?.isAdmin === true ||
      cloudProfile?.isAdmin === true ||
      fallbackProfile?.isAdmin === true
  );

  return {
    displayName,
    username,
    avatar: avatar || DEFAULT_AVATAR_ID,
    isAdmin,
  };
}

export async function loadAndMigrateUserCloudData(firebaseUser, fallbackProfile = {}) {
  const uid = firebaseUser?.uid;
  if (!uid) {
    return {
      profile: resolveProfile(firebaseUser, {}, fallbackProfile),
      migrated: false,
    };
  }

  let existingOwner = null;
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      existingOwner = window.localStorage.getItem(CLOUD_OWNER_KEY);
    } catch {
      existingOwner = null;
    }
  }

  // Only migrate unowned legacy localStorage data (from before cloud accounts existed)
  let unownedLocal = null;
  if (!existingOwner) {
    const collected = collectAllSubjectsFromLocalStorage();
    if (hasAnyLearningData(collected)) {
      unownedLocal = collected;
    }
  } else if (existingOwner !== uid) {
    // Different user was cached previously — wipe immediately so data never leaks
    clearAllVsatLocalStorage();
  }

  if (!isFirebaseConfigured) {
    const profile = resolveProfile(firebaseUser, {}, fallbackProfile);
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        window.localStorage.setItem(CLOUD_OWNER_KEY, uid);
      } catch {
        // Ignore storage quota / private mode failures
      }
    }
    return { profile, migrated: false };
  }

  const userDocRef = doc(firestoreDb, 'users', uid);
  const snap = await getDoc(userDocRef);

  if (!snap.exists()) {
    const nowMs = Date.now();
    const profile = resolveProfile(firebaseUser, {}, fallbackProfile);
    const initialSubjects = unownedLocal
      ? unownedLocal.subjects
      : mergeSnapshots({}, {});
    const initialProctored = unownedLocal?.proctored_mock_history || [];
    const initialStreak =
      unownedLocal?.streak && !isStreakEmpty(unownedLocal.streak)
        ? normalizeStreakData(unownedLocal.streak)
        : deriveStreakFromHistory({
            subjects: initialSubjects,
            proctoredHistory: initialProctored,
          });
    const initialDoc = {
      profile,
      email: firebaseUser?.email || '',
      displayName: profile.displayName,
      isOnline: true,
      lastActiveAt: nowMs,
      preferences: unownedLocal?.preferences || {
        soundEnabled: true,
        assistantEnabled: true,
        darkMode: false,
      },
      subjects: initialSubjects,
      proctored_mock_history: initialProctored,
      streak: initialStreak,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await setDoc(userDocRef, initialDoc, { merge: true });
    lastOnlinePresenceWriteByUid.set(uid, nowMs);
    hydrateLocalStorageFromCloud(uid, initialDoc);
    return { profile, migrated: Boolean(unownedLocal) };
  }

  const cloudData = snap.data() || {};
  const profile = resolveProfile(firebaseUser, cloudData.profile, fallbackProfile, cloudData);
  let finalSubjects = cloudData.subjects || {};
  let finalProctoredHistory = Array.isArray(cloudData.proctored_mock_history)
    ? cloudData.proctored_mock_history
    : [];
  let finalStreak = cloudData.streak ? normalizeStreakData(cloudData.streak) : null;
  let migrated = false;

  const hasLegacyPassword = Boolean(
    cloudData.profile && Object.prototype.hasOwnProperty.call(cloudData.profile, 'password')
  );
  const hasLegacyAssistantPref = hasLegacyAssistantPreference(cloudData.preferences);
  const resolvedAssistantEnabled = resolveAssistantEnabled(cloudData.preferences);
  const normalizedPreferences = {
    soundEnabled: cloudData.preferences?.soundEnabled !== false,
    assistantEnabled: resolvedAssistantEnabled,
    darkMode: cloudData.preferences?.darkMode === true,
  };
  if (hasLegacyAssistantPref) {
    pendingLegacyAssistantCleanupUids.add(uid);
  } else {
    pendingLegacyAssistantCleanupUids.delete(uid);
  }

  const needsProfileWrite =
    !cloudData.profile?.displayName ||
    !cloudData.profile?.avatar ||
    hasLegacyPassword;

  const nowMs = Date.now();
  const presencePatch = {
    email: firebaseUser?.email || cloudData.email || '',
    displayName: profile.displayName,
    isOnline: true,
    lastActiveAt: nowMs,
    ...(!cloudData.createdAt ? { createdAt: new Date().toISOString() } : {}),
  };

  if (unownedLocal) {
    finalSubjects = mergeSnapshots(cloudData.subjects || {}, unownedLocal.subjects || {});
    finalProctoredHistory = mergeProctoredHistories(
      finalProctoredHistory,
      unownedLocal.proctored_mock_history || []
    );
    finalStreak = mergeStreakData(finalStreak, unownedLocal.streak);
    if (isStreakEmpty(finalStreak)) {
      finalStreak = deriveStreakFromHistory({
        subjects: finalSubjects,
        proctoredHistory: finalProctoredHistory,
      });
    }
    migrated = true;
    await setDoc(
      userDocRef,
      {
        profile: {
          ...profile,
          ...(hasLegacyPassword ? { password: deleteField() } : {}),
        },
        ...(hasLegacyAssistantPref
          ? {
              preferences: {
                assistantEnabled: resolvedAssistantEnabled,
                seonghyeonEnabled: deleteField(),
              },
            }
          : {}),
        ...presencePatch,
        subjects: finalSubjects,
        proctored_mock_history: finalProctoredHistory,
        streak: finalStreak,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
    lastOnlinePresenceWriteByUid.set(uid, nowMs);
    if (hasLegacyAssistantPref) {
      pendingLegacyAssistantCleanupUids.delete(uid);
    }
  } else {
    const needsStreakBackfill = !finalStreak || isStreakEmpty(finalStreak);
    if (needsStreakBackfill) {
      finalStreak = deriveStreakFromHistory({
        subjects: finalSubjects,
        proctoredHistory: finalProctoredHistory,
      });
    }
    const shouldWriteDerivedStreak = needsStreakBackfill && !isStreakEmpty(finalStreak);

    if (needsProfileWrite || hasLegacyAssistantPref || shouldWriteDerivedStreak) {
      await setDoc(
        userDocRef,
        {
          ...(needsProfileWrite
            ? {
                profile: {
                  ...profile,
                  ...(hasLegacyPassword ? { password: deleteField() } : {}),
                },
              }
            : {}),
          ...(hasLegacyAssistantPref
            ? {
                preferences: {
                  assistantEnabled: resolvedAssistantEnabled,
                  seonghyeonEnabled: deleteField(),
                },
              }
            : {}),
          ...(shouldWriteDerivedStreak ? { streak: finalStreak } : {}),
          ...presencePatch,
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
      lastOnlinePresenceWriteByUid.set(uid, nowMs);
      if (hasLegacyAssistantPref) {
        pendingLegacyAssistantCleanupUids.delete(uid);
      }
    } else {
      await setDoc(userDocRef, presencePatch, { merge: true });
      lastOnlinePresenceWriteByUid.set(uid, nowMs);
    }
  }

  const finalDoc = {
    profile,
    preferences: normalizedPreferences,
    subjects: finalSubjects,
    proctored_mock_history: finalProctoredHistory,
    streak: finalStreak,
  };
  hydrateLocalStorageFromCloud(uid, finalDoc);

  return { profile, migrated };
}

export async function saveUserCloudData(uid, profile) {
  if (!uid || !isFirebaseConfigured) return false;
  try {
    const snapshot = collectAllSubjectsFromLocalStorage();
    const userDocRef = doc(firestoreDb, 'users', uid);
    const shouldCleanupLegacyAssistant = pendingLegacyAssistantCleanupUids.has(uid);
    await setDoc(
      userDocRef,
      {
        profile: {
          displayName: profile?.displayName || 'Bạn học V-SAT',
          username: profile?.username || '',
          avatar: profile?.avatar || DEFAULT_AVATAR_ID,
          password: deleteField(),
          ...(profile?.isAdmin === true ? { isAdmin: true } : {}),
        },
        preferences: {
          ...snapshot.preferences,
          ...(shouldCleanupLegacyAssistant ? { seonghyeonEnabled: deleteField() } : {}),
        },
        subjects: snapshot.subjects,
        proctored_mock_history: snapshot.proctored_mock_history,
        streak: snapshot.streak,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
    if (shouldCleanupLegacyAssistant) {
      pendingLegacyAssistantCleanupUids.delete(uid);
    }
    return true;
  } catch (err) {
    console.debug('[CloudSync] Failed to sync user data to Firestore:', err?.message);
    return false;
  }
}

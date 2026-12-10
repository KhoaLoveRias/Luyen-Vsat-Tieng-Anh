import { doc, increment, serverTimestamp, setDoc } from 'firebase/firestore';
import { db as firestoreDb, isFirebaseConfigured } from '../firebase';
import {
  DAILY_VISITS_COLLECTION,
  VISIT_SESSION_KEY_PREFIX,
  getTodayVisitDateKey,
  getVisitSessionStorageKey,
  parseDailyVisitCount,
  runSessionVisitTrack,
} from './adminAnalytics';

export {
  DAILY_VISITS_COLLECTION,
  VISIT_SESSION_KEY_PREFIX,
  getTodayVisitDateKey,
  getVisitSessionStorageKey,
  parseDailyVisitCount,
};

/**
 * Tăng bộ đếm lượt truy cập hôm nay (+1) theo ngày lịch Việt Nam (UTC+7),
 * chống đếm trùng khi người dùng bấm F5 trong cùng phiên trình duyệt.
 */
export async function trackDailyVisit({
  nowMs = Date.now(),
  storage = typeof window !== 'undefined' ? window.sessionStorage : null,
  writeVisit,
} = {}) {
  if (!writeVisit && !isFirebaseConfigured) {
    const dateKey = getTodayVisitDateKey(nowMs);
    return { counted: false, skipped: true, dateKey, reason: 'firebase-unconfigured' };
  }

  const writer =
    writeVisit ||
    (async (dateKey) => {
      await setDoc(
        doc(firestoreDb, DAILY_VISITS_COLLECTION, dateKey),
        {
          dateKey,
          count: increment(1),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    });

  const result = await runSessionVisitTrack({
    nowMs,
    storage,
    writeVisit: writer,
  });

  if (result.error) {
    console.debug('[VisitTracker] Failed to record daily visit:', result.error);
  }
  return result;
}

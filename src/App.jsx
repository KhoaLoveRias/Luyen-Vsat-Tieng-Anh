import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  EmailAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  signOut,
  updatePassword,
  updateProfile,
} from 'firebase/auth';
import { doc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore';
import { Award, CheckCircle2, RotateCcw, AlertCircle, LogOut, Loader2, Sparkles, Wrench } from 'lucide-react';
import { auth, db as firestoreDb, isFirebaseConfigured } from './firebase';
import { DEFAULT_MAINTENANCE_MESSAGE, isAdminUser } from './config/admin';
import { DEFAULT_AVATAR_ID } from './config/avatars';
import {
  clearAllVsatLocalStorage,
  loadAndMigrateUserCloudData,
  saveUserCloudData,
} from './utils/cloudSync';
import {
  DEFAULT_SUBJECT_ID,
  SUBJECTS,
  getSubjectById,
} from './config/subjects';
import AuthView from './components/AuthView';
import Header, { PARTS } from './components/Header';
import MainHubView from './components/MainHubView';
import VsatInfoView from './components/VsatInfoView';
import SubjectHubView from './components/SubjectHubView';
import ExerciseToolbar from './components/ExerciseToolbar';
import ActionFooter from './components/ActionFooter';
import Part1View from './components/Part1View';
import Part2View from './components/Part2View';
import Part3View from './components/Part3View';
import Part4View from './components/Part4View';
import SavedView from './components/SavedView';
import DailyTaskView from './components/DailyTaskView';
import StatsView from './components/StatsView';
import MockExamView from './components/MockExamView';
import WrongReviewView from './components/WrongReviewView';
import SettingsView from './components/SettingsView';
import MaintenanceOverlay from './components/MaintenanceOverlay';
import SeonghyeonChatbox from './components/SeonghyeonChatbox';
import {
  findExerciseByCode,
  getCompletedCodesForPart,
  isPartFullyCompleted,
  loadDatabase,
  markCodeCompleted,
  pickNextUncompletedExercise,
  removeSavedCode,
  resetPartCompletedCodes,
  toggleSavedCode,
} from './utils/database';
import { SOLO_PART_KEYS } from './utils/exerciseLookup';
import { PART_THEMES } from './utils/theme';
import {
  createDailyTask,
  getDailyBankStats,
  loadDailyTask,
  markDailyItemsLearned,
  saveDailyTask,
  unmarkDailyItemLearned,
} from './utils/dailyTask';
import {
  getLocalDateKey,
  getMockStats,
  loadDailyStudy,
  loadLifetimeExercisesCount,
  loadLifetimePvCount,
  loadLifetimeVocabCount,
  loadMockHistory,
  loadPartAccuracy,
  loadSubjectAccuracy,
  loadTotalStudySeconds,
  recordMockAttempt,
  recordMultiPartAccuracy,
  recordPartAccuracy,
  recordSubjectAccuracy,
  saveDailyStudy,
  saveLifetimeExercisesCount,
  saveLifetimePvCount,
  saveLifetimeVocabCount,
  saveTotalStudySeconds,
} from './utils/stats';
import {
  addWrongId,
  addWrongIds,
  loadWrongIds,
  removeWrongId,
} from './utils/wrongQueue';
import {
  installGlobalButtonSoundListener,
  loadSoundEnabled,
  playCorrectSound,
  playDailyCompleteSound,
  playLockThudSound,
  playSwitchSnapSound,
  playTickSound,
  playWrongSound,
  saveSoundEnabled,
} from './utils/sound';
import {
  applyDarkModeClass,
  loadDarkMode,
  loadSeonghyeonEnabled,
  saveDarkMode,
  saveSeonghyeonEnabled,
} from './utils/settings';
import { launchConfetti } from './utils/confetti';
import { applyPracticeAnswerShortcut, isTypingElement } from './utils/keyboardPractice';
import {
  countAnswered,
  gradePart1,
  gradePart2,
  gradePart3,
  gradePart4,
} from './utils/grading';
import {
  MOCK_DURATION_SECONDS,
  createEmptyMockAnswers,
  generateMockExam,
  gradeMockExam,
} from './utils/mockExam';
import {
  DEFAULT_VSAT_ROUNDS,
  normalizeVsatRounds,
} from './utils/vsatSchedule';

function mapPasswordUpdateError(error) {
  const code = error?.code || '';
  switch (code) {
    case 'auth/weak-password':
      return 'Mật khẩu mới cần có ít nhất 6 ký tự.';
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Xác thực mật khẩu cũ không thành công. Vui lòng đăng xuất và đăng nhập lại rồi thử đổi mật khẩu.';
    case 'auth/requires-recent-login':
      return 'Phiên đăng nhập đã lâu. Vui lòng đăng xuất và đăng nhập lại để đổi mật khẩu.';
    case 'auth/too-many-requests':
      return 'Bạn thao tác quá nhiều lần. Vui lòng đợi một lát rồi thử lại.';
    case 'auth/network-request-failed':
      return 'Không có kết nối mạng. Vui lòng kiểm tra Internet rồi thử lại.';
    default:
      return error?.message || 'Không thể cập nhật mật khẩu. Vui lòng thử lại.';
  }
}

function createInitialPartState(bank, db, subjectId = DEFAULT_SUBJECT_ID) {
  const state = {};
  for (const key of SOLO_PART_KEYS) {
    const { item, allCompleted, isLastRemaining } = pickNextUncompletedExercise(
      key,
      bank[key],
      null,
      db,
      subjectId
    );
    state[key] = {
      item,
      allCompleted,
      isLastRemaining,
      answers: {},
      isRevealed: false,
      gradeResult: null,
    };
  }
  return state;
}

export default function App() {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [userProfile, setUserProfile] = useState({
    displayName: 'Bạn học V-SAT',
    username: '',
    avatar: DEFAULT_AVATAR_ID,
    password: '',
    isAdmin: false,
  });
  const [maintenanceConfig, setMaintenanceConfig] = useState({
    isMaintenance: false,
    maintenanceMessage: DEFAULT_MAINTENANCE_MESSAGE,
    updatedAt: null,
  });
  const [vsatRounds, setVsatRounds] = useState(DEFAULT_VSAT_ROUNDS);

  const [activeSubjectId, setActiveSubjectId] = useState(null); // null = Main Hub (Menu tổng)
  const [isSubjectHubOpen, setIsSubjectHubOpen] = useState(false);
  const [showVsatInfo, setShowVsatInfo] = useState(false);
  const [hubSettingsView, setHubSettingsView] = useState(null); // null | 'main' | 'exam-bank' | 'admin'
  const [hubSettingsNonce, setHubSettingsNonce] = useState(0);
  const isMainHubView = activeSubjectId === null;
  const isSubjectHubView = activeSubjectId !== null && isSubjectHubOpen;
  const isAnyHubView = isMainHubView || isSubjectHubView;
  const effectiveSubjectId = activeSubjectId || DEFAULT_SUBJECT_ID;
  const activeSubject = useMemo(() => getSubjectById(effectiveSubjectId), [effectiveSubjectId]);
  const activeBank = activeSubject.bank;

  const [activePart, setActivePart] = useState('part1');
  const [db, setDb] = useState(() => loadDatabase(DEFAULT_SUBJECT_ID));
  const [partStates, setPartStates] = useState(() =>
    createInitialPartState(
      getSubjectById(DEFAULT_SUBJECT_ID).bank,
      loadDatabase(DEFAULT_SUBJECT_ID),
      DEFAULT_SUBJECT_ID
    )
  );
  const [toast, setToast] = useState(null); // { type: 'success' | 'error', text: string }
  const [chatOpen, setChatOpen] = useState(false);
  const [chatRequest, setChatRequest] = useState(null); // { code, nonce }
  const toastTimerRef = useRef(null);
  const loadedSubjectRef = useRef(DEFAULT_SUBJECT_ID);
  const pendingProfileRef = useRef(null);
  const isHydratedRef = useRef(false);
  const syncTimerRef = useRef(null);
  const studySyncCounterRef = useRef(0);
  const userRef = useRef(null);
  const userProfileRef = useRef(userProfile);
  userRef.current = user;
  userProfileRef.current = userProfile;

  // Daily Task state (persisted per subject in localStorage)
  const [dailyTask, setDailyTask] = useState(() => loadDailyTask(DEFAULT_SUBJECT_ID));
  const [dailyStats, setDailyStats] = useState(() => getDailyBankStats(DEFAULT_SUBJECT_ID));
  const [isDailyCompleting, setIsDailyCompleting] = useState(false);
  const [dailyPopoverOpen, setDailyPopoverOpen] = useState(false);
  const dailyClearTimerRef = useRef(null);

  // Sound feedback, Settings & Wrong answers queue
  const [soundEnabled, setSoundEnabled] = useState(() => loadSoundEnabled());
  const [seonghyeonEnabled, setSeonghyeonEnabled] = useState(() => loadSeonghyeonEnabled());
  const [darkMode, setDarkMode] = useState(() => loadDarkMode());
  const [wrongIds, setWrongIds] = useState(() => loadWrongIds(DEFAULT_SUBJECT_ID));

  // Study Stats & Real-Time Timer state (persisted per subject in localStorage)
  const [dailyStudy, setDailyStudy] = useState(() => loadDailyStudy(DEFAULT_SUBJECT_ID));
  const [totalStudySeconds, setTotalStudySeconds] = useState(() =>
    loadTotalStudySeconds(DEFAULT_SUBJECT_ID)
  );
  const [lifetimeExercisesCount, setLifetimeExercisesCount] = useState(() =>
    loadLifetimeExercisesCount(loadDatabase(DEFAULT_SUBJECT_ID).completedCodes, DEFAULT_SUBJECT_ID)
  );
  const [lifetimeVocabCount, setLifetimeVocabCount] = useState(() =>
    loadLifetimeVocabCount(getDailyBankStats(DEFAULT_SUBJECT_ID).vocabLearned, DEFAULT_SUBJECT_ID)
  );
  const [lifetimePvCount, setLifetimePvCount] = useState(() =>
    loadLifetimePvCount(getDailyBankStats(DEFAULT_SUBJECT_ID).phrasalLearned, DEFAULT_SUBJECT_ID)
  );
  const [mockHistory, setMockHistory] = useState(() => loadMockHistory(DEFAULT_SUBJECT_ID));
  const [subjectAccuracy, setSubjectAccuracy] = useState(() =>
    loadSubjectAccuracy(DEFAULT_SUBJECT_ID)
  );
  const [partAccuracy, setPartAccuracy] = useState(() =>
    loadPartAccuracy(DEFAULT_SUBJECT_ID)
  );
  const recordedMockAttemptRef = useRef(0);

  // Mock Exam state (lifted so 60-min timer keeps running cleanly across tab switches)
  const [isExamStarted, setIsExamStarted] = useState(false);
  const [mockStatus, setMockStatus] = useState('idle'); // 'idle' | 'running' | 'submitted'
  const [mockExam, setMockExam] = useState(null);
  const [mockAttempt, setMockAttempt] = useState(0);
  const [mockAnswers, setMockAnswers] = useState(() => createEmptyMockAnswers());
  const [mockSecondsLeft, setMockSecondsLeft] = useState(MOCK_DURATION_SECONDS);
  const [mockResult, setMockResult] = useState(null);
  const [mockAutoSubmitted, setMockAutoSubmitted] = useState(false);
  const [confirmExitToSubjectHub, setConfirmExitToSubjectHub] = useState(false);

  const showToast = useCallback((type, text) => {
    setToast({ type, text });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 3200);
  }, []);

  useEffect(() => installGlobalButtonSoundListener(), []);

  // Real-time Maintenance Mode listener on Firestore system/config
  useEffect(() => {
    if (!isFirebaseConfigured) return undefined;

    const configRef = doc(firestoreDb, 'system', 'config');
    const unsubscribe = onSnapshot(
      configRef,
      (snap) => {
        if (!snap.exists()) {
          setMaintenanceConfig({
            isMaintenance: false,
            maintenanceMessage: DEFAULT_MAINTENANCE_MESSAGE,
            updatedAt: null,
          });
          setVsatRounds(DEFAULT_VSAT_ROUNDS);
          return;
        }
        const data = snap.data() || {};
        const message =
          typeof data.maintenanceMessage === 'string' && data.maintenanceMessage.trim()
            ? data.maintenanceMessage
            : DEFAULT_MAINTENANCE_MESSAGE;
        setMaintenanceConfig({
          isMaintenance: Boolean(data.isMaintenance),
          maintenanceMessage: message,
          updatedAt: data.updatedAt || null,
        });
        setVsatRounds(normalizeVsatRounds(data.vsatRounds));
      },
      (err) => {
        console.debug('[Maintenance] listener error:', err?.message);
      }
    );

    return () => unsubscribe();
  }, [user?.uid]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (dailyClearTimerRef.current) clearTimeout(dailyClearTimerRef.current);
      if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    };
  }, []);

  const reloadSubjectStateFromStorage = useCallback((subjectId = DEFAULT_SUBJECT_ID) => {
    const subj = getSubjectById(subjectId);
    const nextDb = loadDatabase(subj.id);
    const nextDailyStats = getDailyBankStats(subj.id);

    loadedSubjectRef.current = subj.id;
    setDb(nextDb);
    setPartStates(createInitialPartState(subj.bank, nextDb, subj.id));
    setDailyTask(loadDailyTask(subj.id));
    setDailyStats(nextDailyStats);
    setIsDailyCompleting(false);
    setWrongIds(loadWrongIds(subj.id));
    setDailyStudy(loadDailyStudy(subj.id));
    setTotalStudySeconds(loadTotalStudySeconds(subj.id));
    setLifetimeExercisesCount(loadLifetimeExercisesCount(nextDb.completedCodes, subj.id));
    setLifetimeVocabCount(loadLifetimeVocabCount(nextDailyStats.vocabLearned, subj.id));
    setLifetimePvCount(loadLifetimePvCount(nextDailyStats.phrasalLearned, subj.id));
    setMockHistory(loadMockHistory(subj.id));
    setSubjectAccuracy(loadSubjectAccuracy(subj.id));
    setPartAccuracy(loadPartAccuracy(subj.id));
    setSoundEnabled(loadSoundEnabled());
    setSeonghyeonEnabled(loadSeonghyeonEnabled());
    setDarkMode(loadDarkMode());
  }, []);

  const scheduleCloudSync = useCallback(({ immediate = false } = {}) => {
    const currentUser = userRef.current;
    if (!currentUser || !isHydratedRef.current) return;

    if (syncTimerRef.current) {
      clearTimeout(syncTimerRef.current);
      syncTimerRef.current = null;
    }

    if (immediate) {
      saveUserCloudData(currentUser.uid, userProfileRef.current);
      return;
    }

    syncTimerRef.current = setTimeout(() => {
      syncTimerRef.current = null;
      if (userRef.current && isHydratedRef.current) {
        saveUserCloudData(userRef.current.uid, userProfileRef.current);
      }
    }, 900);
  }, []);

  // Auto-login & Cloud Firestore hydration + legacy localStorage migration
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        isHydratedRef.current = false;
        if (syncTimerRef.current) {
          clearTimeout(syncTimerRef.current);
          syncTimerRef.current = null;
        }
        setUser(null);
        setUserProfile({
          displayName: 'Bạn học V-SAT',
          username: '',
          avatar: DEFAULT_AVATAR_ID,
          password: '',
          isAdmin: false,
        });
        setActiveSubjectId(null);
        setIsSubjectHubOpen(false);
        setChatOpen(false);
        setDailyPopoverOpen(false);
        setIsExamStarted(false);
        setMockStatus('idle');
        setMockExam(null);
        setMockResult(null);
        setAuthLoading(false);
        return;
      }

      setAuthLoading(true);
      isHydratedRef.current = false;

      try {
        const pending = pendingProfileRef.current || {};
        pendingProfileRef.current = null;
        const { profile, migrated } = await loadAndMigrateUserCloudData(firebaseUser, pending);

        setUserProfile(profile);
        setUser(firebaseUser);
        setActiveSubjectId(null);
        setIsSubjectHubOpen(false);
        setActivePart('part1');
        setChatOpen(false);
        setDailyPopoverOpen(false);
        setIsExamStarted(false);
        setMockStatus('idle');
        setMockExam(null);
        setMockResult(null);

        reloadSubjectStateFromStorage(DEFAULT_SUBJECT_ID);
        isHydratedRef.current = true;

        if (migrated) {
          showToast('success', 'Đã tự động gộp và đồng bộ dữ liệu cũ lên tài khoản!');
        }
      } catch (err) {
        console.error('[Auth] Failed to load cloud profile:', err);
        const fallbackName =
          firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Bạn học V-SAT';
        setUserProfile({
          displayName: fallbackName,
          username: firebaseUser.email?.split('@')[0] || '',
          avatar: DEFAULT_AVATAR_ID,
          password: '',
          isAdmin: false,
        });
        setUser(firebaseUser);
        reloadSubjectStateFromStorage(DEFAULT_SUBJECT_ID);
        isHydratedRef.current = true;
      } finally {
        setAuthLoading(false);
      }
    });

    return () => unsubscribe();
  }, [reloadSubjectStateFromStorage, showToast]);

  // Real-time background study timer (ticks every 1 second when actively practicing inside a subject)
  useEffect(() => {
    if (!user || isAnyHubView) return undefined;
    const timer = window.setInterval(() => {
      const today = getLocalDateKey();
      setDailyStudy((prev) =>
        prev.date !== today ? { date: today, seconds: 1 } : { date: today, seconds: prev.seconds + 1 }
      );
      setTotalStudySeconds((prev) => prev + 1);
      studySyncCounterRef.current += 1;
      if (studySyncCounterRef.current >= 20) {
        studySyncCounterRef.current = 0;
        scheduleCloudSync();
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [user, isAnyHubView, scheduleCloudSync]);

  // Flush study time & progress when tab is hidden
  useEffect(() => {
    if (!user) return undefined;
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden' && isHydratedRef.current) {
        scheduleCloudSync({ immediate: true });
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [user, scheduleCloudSync]);

  // Debounced cloud sync whenever learning state updates
  useEffect(() => {
    if (!user || !isHydratedRef.current) return;
    scheduleCloudSync();
  }, [
    user,
    db,
    wrongIds,
    dailyTask,
    dailyStats,
    mockHistory,
    subjectAccuracy,
    partAccuracy,
    lifetimeExercisesCount,
    lifetimeVocabCount,
    lifetimePvCount,
    soundEnabled,
    seonghyeonEnabled,
    darkMode,
    scheduleCloudSync,
  ]);

  useEffect(() => {
    if (!isMainHubView && loadedSubjectRef.current === effectiveSubjectId) {
      saveDailyStudy(dailyStudy, effectiveSubjectId);
    }
  }, [dailyStudy, isMainHubView, effectiveSubjectId]);

  useEffect(() => {
    if (!isMainHubView && loadedSubjectRef.current === effectiveSubjectId) {
      saveTotalStudySeconds(totalStudySeconds, effectiveSubjectId);
    }
  }, [totalStudySeconds, isMainHubView, effectiveSubjectId]);

  useEffect(() => {
    if (!isMainHubView && loadedSubjectRef.current === effectiveSubjectId) {
      saveLifetimeExercisesCount(lifetimeExercisesCount, effectiveSubjectId);
    }
  }, [lifetimeExercisesCount, isMainHubView, effectiveSubjectId]);

  useEffect(() => {
    if (!isMainHubView && loadedSubjectRef.current === effectiveSubjectId) {
      saveLifetimeVocabCount(lifetimeVocabCount, effectiveSubjectId);
    }
  }, [lifetimeVocabCount, isMainHubView, effectiveSubjectId]);

  useEffect(() => {
    if (!isMainHubView && loadedSubjectRef.current === effectiveSubjectId) {
      saveLifetimePvCount(lifetimePvCount, effectiveSubjectId);
    }
  }, [lifetimePvCount, isMainHubView, effectiveSubjectId]);

  useEffect(() => {
    applyDarkModeClass(darkMode);
  }, [darkMode]);

  const handleToggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      if (next) {
        saveSoundEnabled(true);
        playSwitchSnapSound(true, { force: true });
      } else {
        playSwitchSnapSound(false);
        saveSoundEnabled(false);
      }
      return next;
    });
  }, []);

  const handleToggleSeonghyeon = useCallback(() => {
    setSeonghyeonEnabled((prev) => {
      const next = !prev;
      saveSeonghyeonEnabled(next);
      playSwitchSnapSound(next);
      if (!next) {
        setChatOpen(false);
        setChatRequest(null);
      }
      return next;
    });
  }, []);

  const handleSetDarkMode = useCallback(
    (nextValue) => {
      const next = Boolean(nextValue);
      if (next !== darkMode) {
        playSwitchSnapSound(next);
      }
      setDarkMode(next);
      saveDarkMode(next);
    },
    [darkMode]
  );

  const handleUpdateUserProfile = useCallback(
    async ({ displayName, avatar, password }) => {
      const cleanDisplayName = String(displayName || '').trim();
      if (!cleanDisplayName) {
        const msg = 'Tên hiển thị không được để trống.';
        showToast('error', msg);
        return { ok: false, error: msg };
      }

      const oldPassword =
        typeof userProfileRef.current?.password === 'string' ? userProfileRef.current.password : '';
      const newPassword = typeof password === 'string' ? password : oldPassword;
      const isPasswordChanged = newPassword !== oldPassword;

      if (isPasswordChanged) {
        if (newPassword.length < 6) {
          const msg = 'Mật khẩu mới phải có ít nhất 6 ký tự.';
          showToast('error', msg);
          return { ok: false, error: msg };
        }

        if (userRef.current) {
          try {
            if (oldPassword && userRef.current.email) {
              const credential = EmailAuthProvider.credential(userRef.current.email, oldPassword);
              await reauthenticateWithCredential(userRef.current, credential);
            }
            await updatePassword(userRef.current, newPassword);
          } catch (err) {
            const msg = mapPasswordUpdateError(err);
            showToast('error', msg);
            return { ok: false, error: msg };
          }
        }
      }

      const nextProfile = {
        ...userProfileRef.current,
        displayName: cleanDisplayName,
        avatar: avatar || DEFAULT_AVATAR_ID,
        password: newPassword,
      };

      userProfileRef.current = nextProfile;
      setUserProfile(nextProfile);

      if (syncTimerRef.current) {
        clearTimeout(syncTimerRef.current);
        syncTimerRef.current = null;
      }

      if (userRef.current) {
        updateProfile(userRef.current, { displayName: cleanDisplayName }).catch(() => {});
        const ok = await saveUserCloudData(userRef.current.uid, nextProfile);
        if (!ok) {
          const msg = 'Không thể lưu lên đám mây. Vui lòng thử lại.';
          showToast('error', msg);
          return { ok: false, error: msg };
        }
      }

      showToast(
        'success',
        isPasswordChanged ? 'Đã cập nhật thông tin và mật khẩu mới!' : 'Đã lưu thông tin tài khoản!'
      );
      return { ok: true };
    },
    [showToast]
  );

  const handlePinDailyTask = useCallback(
    (type) => {
      if (dailyClearTimerRef.current) {
        clearTimeout(dailyClearTimerRef.current);
        dailyClearTimerRef.current = null;
      }
      if (dailyTask?.checkedIds?.length > 0) {
        markDailyItemsLearned(dailyTask.type, dailyTask.checkedIds, effectiveSubjectId);
      }
      setIsDailyCompleting(false);
      const nextTask = createDailyTask(type, effectiveSubjectId);
      setDailyTask(nextTask);
      saveDailyTask(nextTask, effectiveSubjectId);
      setDailyStats(getDailyBankStats(effectiveSubjectId));
      const matchedOpt = activeSubject?.dailyTaskMeta?.options?.find((o) => o.type === type);
      showToast(
        'success',
        matchedOpt?.toastText || `Đã ghim Daily Task: ${nextTask.title}!`
      );
    },
    [dailyTask, effectiveSubjectId, activeSubject, showToast]
  );

  const handleToggleDailyItem = useCallback(
    (itemId) => {
      if (!dailyTask || isDailyCompleting) return;

      const primaryType = activeSubject?.dailyTaskMeta?.options?.[0]?.type || 'vocab';
      const isPrimary = dailyTask.type === primaryType;
      const exists = dailyTask.checkedIds.includes(itemId);
      const nextCheckedIds = exists
        ? dailyTask.checkedIds.filter((id) => id !== itemId)
        : [...dailyTask.checkedIds, itemId];

      const nextTask = {
        ...dailyTask,
        checkedIds: nextCheckedIds,
      };

      setDailyTask(nextTask);
      saveDailyTask(nextTask, effectiveSubjectId);

      if (!exists) {
        markDailyItemsLearned(dailyTask.type, [itemId], effectiveSubjectId);
        setDailyStats(getDailyBankStats(effectiveSubjectId));
        if (isPrimary) {
          setLifetimeVocabCount((prev) => prev + 1);
        } else {
          setLifetimePvCount((prev) => prev + 1);
        }
        if (nextCheckedIds.length < nextTask.items.length) {
          playCorrectSound(soundEnabled);
        }
      } else {
        playTickSound();
        if (!(dailyTask.preLearnedIds || []).includes(itemId)) {
          unmarkDailyItemLearned(dailyTask.type, itemId, effectiveSubjectId);
          setDailyStats(getDailyBankStats(effectiveSubjectId));
        }
        if (isPrimary) {
          setLifetimeVocabCount((prev) => Math.max(0, prev - 1));
        } else {
          setLifetimePvCount((prev) => Math.max(0, prev - 1));
        }
      }

      if (nextCheckedIds.length >= nextTask.items.length) {
        markDailyItemsLearned(
          nextTask.type,
          nextTask.items.map((item) => item.id),
          effectiveSubjectId
        );
        setDailyStats(getDailyBankStats(effectiveSubjectId));
        playDailyCompleteSound(soundEnabled);
        launchConfetti({ intensity: 'high' });
        setIsDailyCompleting(true);
        if (dailyClearTimerRef.current) clearTimeout(dailyClearTimerRef.current);
        dailyClearTimerRef.current = setTimeout(() => {
          setDailyTask(null);
          saveDailyTask(null, effectiveSubjectId);
          setIsDailyCompleting(false);
          dailyClearTimerRef.current = null;
        }, 1200);
      }
    },
    [dailyTask, isDailyCompleting, effectiveSubjectId, activeSubject, soundEnabled]
  );

  const handleCancelDailyTask = useCallback(() => {
    if (isDailyCompleting) return;
    if (dailyClearTimerRef.current) {
      clearTimeout(dailyClearTimerRef.current);
      dailyClearTimerRef.current = null;
    }
    setIsDailyCompleting(false);
    setDailyTask(null);
    saveDailyTask(null, effectiveSubjectId);
  }, [isDailyCompleting, effectiveSubjectId]);

  const completedMap = useMemo(
    () => ({
      part1: getCompletedCodesForPart('part1', db, effectiveSubjectId),
      part2: getCompletedCodesForPart('part2', db, effectiveSubjectId),
      part3: getCompletedCodesForPart('part3', db, effectiveSubjectId),
      part4: getCompletedCodesForPart('part4', db, effectiveSubjectId),
    }),
    [db, effectiveSubjectId]
  );

  const activePartsList = useMemo(() => {
    const pm = activeSubject.partMeta || {};
    return PARTS.filter((p) => activeSubject.hasDailyTask || p.key !== 'daily').map((p) => {
      const meta = pm[p.key];
      if (!meta) return p;
      return {
        ...p,
        shortTitle: meta.shortTitle || p.shortTitle,
        label: meta.label || p.label,
        subtitle: meta.subtitle || p.subtitle,
      };
    });
  }, [activeSubject]);

  const activeMeta = useMemo(
    () => activePartsList.find((p) => p.key === activePart) || activePartsList[0],
    [activePartsList, activePart]
  );
  const activeTheme = PART_THEMES[activePart] || PART_THEMES.part1;

  const isMockTab = activePart === 'mock';
  const isSavedTab = activePart === 'saved';
  const isWrongTab = activePart === 'wrong';
  const isDailyTab = activePart === 'daily' && activeSubject.hasDailyTask;
  const isStatsTab = activePart === 'stats';
  const isSettingsTab = activePart === 'settings';
  const isSoloPart = SOLO_PART_KEYS.includes(activePart);
  const mockStats = useMemo(() => getMockStats(mockHistory), [mockHistory]);
  const isExamLocked = !isAnyHubView && isMockTab && mockStatus === 'running';

  const currentState = isSoloPart ? partStates[activePart] : null;
  const currentItem = currentState?.item || null;

  const doneCount = isSoloPart ? completedMap[activePart]?.length || 0 : 0;
  const allCompletedInPart = isSoloPart
    ? isPartFullyCompleted(activePart, activeBank[activePart], db, effectiveSubjectId)
    : false;
  const isCompletedCurrent = Boolean(
    isSoloPart && currentItem?.code && db.completedCodes.includes(currentItem.code)
  );
  const isSavedCurrent = Boolean(
    isSoloPart && currentItem?.code && db.savedCodes.includes(currentItem.code)
  );

  const { answered: answeredCount, total: totalSubQuestions } = useMemo(
    () =>
      isSoloPart
        ? countAnswered(activePart, currentItem, currentState?.answers)
        : { answered: 0, total: 0 },
    [isSoloPart, activePart, currentItem, currentState?.answers]
  );

  const handleSubmitMock = useCallback(
    (isAuto = false) => {
      if (!mockExam) return;
      const graded = gradeMockExam(mockExam, mockAnswers);
      setMockResult(graded);
      setMockAutoSubmitted(Boolean(isAuto));
      setMockStatus('submitted');
      if (recordedMockAttemptRef.current !== mockAttempt) {
        recordedMockAttemptRef.current = mockAttempt;
        setMockHistory((prev) =>
          recordMockAttempt(graded.totalScore, prev, {
            maxScore: graded.maxScore || 150,
            autoSubmitted: Boolean(isAuto),
            subjectId: effectiveSubjectId,
          })
        );
        let mockCorrect = 0;
        let mockTotal = 0;
        let p1Correct = 0;
        let p1Total = 0;
        let p2Correct = 0;
        let p2Total = 0;
        let p3Correct = 0;
        let p3Total = 0;
        let p4Correct = 0;
        let p4Total = 0;
        const missedCodes = [];

        (graded.part1Grades || []).forEach((g, idx) => {
          const c = g?.correct || 0;
          const t = g?.total || 0;
          p1Correct += c;
          p1Total += t;
          mockCorrect += c;
          mockTotal += t;
          if (t > 0 && c < t && mockExam.part1Items?.[idx]?.code) {
            missedCodes.push(mockExam.part1Items[idx].code);
          }
        });
        if (graded.part2Grade) {
          p2Correct = graded.part2Grade.correct || 0;
          p2Total = graded.part2Grade.total || 0;
          mockCorrect += p2Correct;
          mockTotal += p2Total;
          if (p2Total > 0 && p2Correct < p2Total && mockExam.part2Item?.code) {
            missedCodes.push(mockExam.part2Item.code);
          }
        }
        (graded.part3Grades || []).forEach((g, idx) => {
          const c = g?.correct || 0;
          const t = g?.total || 0;
          p3Correct += c;
          p3Total += t;
          mockCorrect += c;
          mockTotal += t;
          if (t > 0 && c < t && mockExam.part3Items?.[idx]?.code) {
            missedCodes.push(mockExam.part3Items[idx].code);
          }
        });
        if (graded.part4Grade) {
          p4Correct = graded.part4Grade.correct || 0;
          p4Total = graded.part4Grade.total || 0;
          mockCorrect += p4Correct;
          mockTotal += p4Total;
          if (p4Total > 0 && p4Correct < p4Total && mockExam.part4Item?.code) {
            missedCodes.push(mockExam.part4Item.code);
          }
        }

        if (mockTotal > 0) {
          setSubjectAccuracy((prev) =>
            recordSubjectAccuracy(mockCorrect, mockTotal, prev, effectiveSubjectId)
          );
          setPartAccuracy((prev) =>
            recordMultiPartAccuracy(
              {
                part1: { correct: p1Correct, total: p1Total },
                part2: { correct: p2Correct, total: p2Total },
                part3: { correct: p3Correct, total: p3Total },
                part4: { correct: p4Correct, total: p4Total },
              },
              prev,
              effectiveSubjectId
            )
          );
        }
        if (missedCodes.length > 0) {
          setWrongIds((prev) => addWrongIds(missedCodes, prev, effectiveSubjectId));
        }
        if (graded.totalScore >= (graded.maxScore || 150) / 2) {
          playDailyCompleteSound(soundEnabled);
        } else {
          playWrongSound(soundEnabled);
        }
        launchConfetti({ intensity: 'high' });
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [mockExam, mockAnswers, mockAttempt, effectiveSubjectId, soundEnabled]
  );

  useEffect(() => {
    if (mockStatus !== 'running') return undefined;
    const timer = window.setInterval(() => {
      setMockSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [mockStatus]);

  useEffect(() => {
    if (mockStatus === 'running' && mockSecondsLeft === 0) {
      handleSubmitMock(true);
    }
  }, [mockStatus, mockSecondsLeft, handleSubmitMock]);

  useEffect(() => {
    if (activePart !== 'mock' && isExamStarted) {
      setIsExamStarted(false);
    }
  }, [activePart, isExamStarted]);

  const handleStartNewMock = () => {
    const newExam = generateMockExam(activeBank);
    setMockExam(newExam);
    setMockAttempt((a) => a + 1);
    setMockAnswers(createEmptyMockAnswers());
    setMockSecondsLeft(MOCK_DURATION_SECONDS);
    setMockResult(null);
    setMockAutoSubmitted(false);
    setMockStatus('running');
    setIsExamStarted(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRetrySameMock = () => {
    if (!mockExam) return;
    setMockAttempt((a) => a + 1);
    setMockAnswers(createEmptyMockAnswers());
    setMockSecondsLeft(MOCK_DURATION_SECONDS);
    setMockResult(null);
    setMockAutoSubmitted(false);
    setMockStatus('running');
    setIsExamStarted(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectSubject = useCallback(
    (nextSubjectId, { openSubjectHub = true } = {}) => {
      if (isExamLocked) {
        playLockThudSound();
        showToast('error', 'Không thể đổi môn khi đang trong giờ làm bài thi!');
        return;
      }

      const nextSubject = getSubjectById(nextSubjectId);
      if (nextSubject?.locked) {
        return;
      }
      const nextDb = loadDatabase(nextSubject.id);

      loadedSubjectRef.current = nextSubject.id;
      setDailyPopoverOpen(false);
      setIsExamStarted(false);
      setMockStatus('idle');
      setMockExam(null);
      setMockResult(null);
      setMockAutoSubmitted(false);
      setMockAnswers(createEmptyMockAnswers());
      setMockSecondsLeft(MOCK_DURATION_SECONDS);

      const nextDailyStats = getDailyBankStats(nextSubject.id);
      setDb(nextDb);
      setPartStates(createInitialPartState(nextSubject.bank, nextDb, nextSubject.id));
      setDailyTask(loadDailyTask(nextSubject.id));
      setDailyStats(nextDailyStats);
      setIsDailyCompleting(false);
      setWrongIds(loadWrongIds(nextSubject.id));
      setDailyStudy(loadDailyStudy(nextSubject.id));
      setTotalStudySeconds(loadTotalStudySeconds(nextSubject.id));
      setLifetimeExercisesCount(loadLifetimeExercisesCount(nextDb.completedCodes, nextSubject.id));
      setLifetimeVocabCount(loadLifetimeVocabCount(nextDailyStats.vocabLearned, nextSubject.id));
      setLifetimePvCount(loadLifetimePvCount(nextDailyStats.phrasalLearned, nextSubject.id));
      setMockHistory(loadMockHistory(nextSubject.id));
      setSubjectAccuracy(loadSubjectAccuracy(nextSubject.id));
      setPartAccuracy(loadPartAccuracy(nextSubject.id));

      if (!nextSubject.hasDailyTask && activePart === 'daily') {
        setActivePart('part1');
      }

      setActiveSubjectId(nextSubject.id);
      setIsSubjectHubOpen(Boolean(openSubjectHub));
      setShowVsatInfo(false);
      setHubSettingsView(null);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [isExamLocked, activePart, showToast]
  );

  const handleOpenHub = useCallback(() => {
    if (isExamLocked) {
      playLockThudSound();
      showToast('error', 'Không thể rời phòng thi khi đang làm bài!');
      return;
    }
    setDailyPopoverOpen(false);
    setChatOpen(false);
    setIsExamStarted(false);
    if (mockStatus === 'submitted') {
      setMockStatus('idle');
    }
    setIsSubjectHubOpen(false);
    setActiveSubjectId(null);
    setShowVsatInfo(false);
    setHubSettingsView(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [isExamLocked, mockStatus, showToast]);

  const handleOpenHubSettings = useCallback(
    (subView = 'main') => {
      if (isExamLocked) {
        playLockThudSound();
        showToast('error', 'Không thể rời phòng thi khi đang làm bài!');
        return;
      }
      setDailyPopoverOpen(false);
      setChatOpen(false);
      setIsExamStarted(false);
      if (mockStatus === 'submitted') {
        setMockStatus('idle');
      }
      setIsSubjectHubOpen(false);
      setActiveSubjectId(null);
      setShowVsatInfo(false);
      setHubSettingsView(subView);
      setHubSettingsNonce((n) => n + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [isExamLocked, mockStatus, showToast]
  );

  useEffect(() => {
    if (!isExamLocked && confirmExitToSubjectHub) {
      setConfirmExitToSubjectHub(false);
    }
  }, [isExamLocked, confirmExitToSubjectHub]);

  useEffect(() => {
    if (!confirmExitToSubjectHub) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setConfirmExitToSubjectHub(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [confirmExitToSubjectHub]);

  const handleOpenSubjectHub = useCallback(() => {
    if (isExamLocked) {
      playLockThudSound();
      setConfirmExitToSubjectHub(true);
      return;
    }
    setDailyPopoverOpen(false);
    setIsExamStarted(false);
    if (mockStatus === 'submitted') {
      setMockStatus('idle');
    }
    setIsSubjectHubOpen(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [isExamLocked, mockStatus]);

  const handleConfirmExitToSubjectHub = useCallback(() => {
    setConfirmExitToSubjectHub(false);
    setDailyPopoverOpen(false);
    setIsExamStarted(false);
    setMockStatus('idle');
    setIsSubjectHubOpen(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleSelectPart = useCallback(
    (key) => {
      if (key !== 'mock') {
        setIsExamStarted(false);
        if (mockStatus === 'submitted') {
          setMockStatus('idle');
        }
      }
      if (key === 'settings') {
        setChatOpen(false);
      }
      setActivePart(key);
      setIsSubjectHubOpen(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [mockStatus]
  );

  const handleAnswerChange = (nextAnswers) => {
    if (!isSoloPart) return;
    setPartStates((prev) => ({
      ...prev,
      [activePart]: {
        ...prev[activePart],
        answers: nextAnswers,
      },
    }));
  };

  const handleReveal = useCallback(() => {
    if (!currentItem || !isSoloPart || currentState?.isRevealed) return;

    let result = null;
    if (activePart === 'part1') result = gradePart1(currentItem, currentState.answers);
    else if (activePart === 'part2') result = gradePart2(currentItem, currentState.answers);
    else if (activePart === 'part3') result = gradePart3(currentItem, currentState.answers);
    else if (activePart === 'part4') result = gradePart4(currentItem, currentState.answers);

    setDb((prevDb) => markCodeCompleted(currentItem.code, prevDb, effectiveSubjectId));
    setLifetimeExercisesCount((prev) => prev + 1);
    if (result && result.total > 0) {
      setSubjectAccuracy((prev) =>
        recordSubjectAccuracy(result.correct, result.total, prev, effectiveSubjectId)
      );
      setPartAccuracy((prev) =>
        recordPartAccuracy(activePart, result.correct, result.total, prev, effectiveSubjectId)
      );
      if (result.correct < result.total) {
        setWrongIds((prev) => addWrongId(currentItem.code, prev, effectiveSubjectId));
      } else {
        setWrongIds((prev) => removeWrongId(currentItem.code, prev, effectiveSubjectId));
      }
      if (result.correct / result.total >= 0.5) {
        playCorrectSound(soundEnabled);
      } else {
        playWrongSound(soundEnabled);
      }
    }
    setPartStates((prev) => ({
      ...prev,
      [activePart]: {
        ...prev[activePart],
        isRevealed: true,
        gradeResult: result,
      },
    }));
  }, [currentItem, isSoloPart, currentState, activePart, effectiveSubjectId, soundEnabled]);

  const handleRevealWrong = useCallback(
    (entry, result) => {
      if (!entry || !result) return;
      setDb((prevDb) => markCodeCompleted(entry.code, prevDb, effectiveSubjectId));
      setLifetimeExercisesCount((prev) => prev + 1);
      if (result.total > 0) {
        setSubjectAccuracy((prev) =>
          recordSubjectAccuracy(result.correct, result.total, prev, effectiveSubjectId)
        );
        setPartAccuracy((prev) =>
          recordPartAccuracy(entry.partKey, result.correct, result.total, prev, effectiveSubjectId)
        );
      }
      if (result.total > 0 && result.correct === result.total) {
        setWrongIds((prev) => removeWrongId(entry.code, prev, effectiveSubjectId));
        playCorrectSound(soundEnabled);
        showToast('success', `Chính xác 100%! Đã gỡ ${entry.code} khỏi danh sách câu sai.`);
      } else {
        playWrongSound(soundEnabled);
      }
    },
    [effectiveSubjectId, soundEnabled, showToast]
  );

  const handleRetry = () => {
    if (!isSoloPart) return;
    setPartStates((prev) => ({
      ...prev,
      [activePart]: {
        ...prev[activePart],
        answers: {},
        isRevealed: false,
        gradeResult: null,
      },
    }));
  };

  const handleRollNew = useCallback(() => {
    if (!isSoloPart) return;
    const { item: nextItem, allCompleted, isLastRemaining } = pickNextUncompletedExercise(
      activePart,
      activeBank[activePart],
      currentItem?.code ?? null,
      db,
      effectiveSubjectId
    );

    setPartStates((prev) => ({
      ...prev,
      [activePart]: {
        item: nextItem,
        allCompleted,
        isLastRemaining,
        answers: {},
        isRevealed: false,
        gradeResult: null,
      },
    }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [isSoloPart, activePart, activeBank, currentItem?.code, db, effectiveSubjectId]);

  // High-speed keyboard shortcuts for Solo Part 1–4 on Laptop/PC
  useEffect(() => {
    if (
      isAnyHubView ||
      !isSoloPart ||
      !currentItem ||
      chatOpen ||
      dailyPopoverOpen ||
      confirmExitToSubjectHub
    ) {
      return undefined;
    }

    const handleKeyDown = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (isTypingElement(document.activeElement)) return;

      if (e.key === 'ArrowRight') {
        if (!allCompletedInPart) {
          e.preventDefault();
          handleRollNew();
        }
        return;
      }

      if (e.key === 'Enter') {
        if (!currentState?.isRevealed) {
          e.preventDefault();
          handleReveal();
        }
        return;
      }

      if (!currentState?.isRevealed) {
        const nextAnswers = applyPracticeAnswerShortcut(
          activePart,
          currentItem,
          currentState?.answers,
          e.key
        );
        if (nextAnswers) {
          e.preventDefault();
          setPartStates((prev) => ({
            ...prev,
            [activePart]: {
              ...prev[activePart],
              answers: nextAnswers,
            },
          }));
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    isAnyHubView,
    isSoloPart,
    currentItem,
    chatOpen,
    dailyPopoverOpen,
    confirmExitToSubjectHub,
    allCompletedInPart,
    currentState,
    activePart,
    handleRollNew,
    handleReveal,
  ]);

  const handleResetHistory = () => {
    if (!isSoloPart) return;
    const nextDb = resetPartCompletedCodes(activePart, db, effectiveSubjectId);
    setDb(nextDb);

    const { item: nextItem, allCompleted, isLastRemaining } = pickNextUncompletedExercise(
      activePart,
      activeBank[activePart],
      currentItem?.code ?? null,
      nextDb,
      effectiveSubjectId
    );

    setPartStates((prev) => ({
      ...prev,
      [activePart]: {
        item: nextItem,
        allCompleted,
        isLastRemaining,
        answers: {},
        isRevealed: false,
        gradeResult: null,
      },
    }));
    showToast('success', `Đã đặt lại tiến độ ${activeMeta?.shortTitle || activePart}.`);
  };

  const handleToggleSave = (code) => {
    setDb((prevDb) => toggleSavedCode(code, prevDb, effectiveSubjectId));
  };

  const handleRemoveSaved = (code) => {
    setDb((prevDb) => removeSavedCode(code, prevDb, effectiveSubjectId));
  };

  const handleOpenSavedExercise = (rawCode) => {
    const found = findExerciseByCode(rawCode, effectiveSubjectId);
    if (!found) return;

    const completedSet = new Set(getCompletedCodesForPart(found.partKey, db, effectiveSubjectId));
    const totalInPart = activeBank[found.partKey]?.length || 0;
    const remainingCount = Math.max(0, totalInPart - completedSet.size);

    setPartStates((prev) => ({
      ...prev,
      [found.partKey]: {
        item: found.item,
        allCompleted: isPartFullyCompleted(
          found.partKey,
          activeBank[found.partKey],
          db,
          effectiveSubjectId
        ),
        isLastRemaining: remainingCount === 1 && !completedSet.has(found.code),
        answers: {},
        isRevealed: false,
        gradeResult: null,
      },
    }));
    setActivePart(found.partKey);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogout = useCallback(async (options) => {
    const force = Boolean(options && typeof options === 'object' && options.force === true);
    if (!force && isExamLocked) {
      playLockThudSound();
      showToast('error', 'Không thể đăng xuất khi đang trong giờ làm bài thi!');
      return;
    }

    if (syncTimerRef.current) {
      clearTimeout(syncTimerRef.current);
      syncTimerRef.current = null;
    }

    if (userRef.current && isHydratedRef.current) {
      await saveUserCloudData(userRef.current.uid, userProfileRef.current);
    }

    isHydratedRef.current = false;
    clearAllVsatLocalStorage();
    reloadSubjectStateFromStorage(DEFAULT_SUBJECT_ID);
    setActiveSubjectId(null);
    setIsSubjectHubOpen(false);
    setShowVsatInfo(false);
    setHubSettingsView(null);
    setActivePart('part1');
    setChatOpen(false);
    setChatRequest(null);
    setDailyPopoverOpen(false);
    setIsExamStarted(false);
    setMockStatus('idle');
    setMockExam(null);
    setMockResult(null);

    try {
      await signOut(auth);
    } catch (err) {
      showToast('error', err?.message || 'Không thể đăng xuất. Vui lòng thử lại.');
    }
  }, [isExamLocked, reloadSubjectStateFromStorage, showToast]);

  const handleExitMock = useCallback(() => {
    setIsExamStarted(false);
    setMockStatus('idle');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const isAdmin = useMemo(
    () => Boolean(user) && isAdminUser(userProfile, user),
    [user, userProfile]
  );

  const showMaintenanceOverlay =
    Boolean(user) && !authLoading && maintenanceConfig.isMaintenance && !isAdmin;

  const handleUpdateMaintenance = useCallback(
    async ({ isMaintenance, maintenanceMessage }) => {
      if (!isAdmin || !isFirebaseConfigured) {
        return { ok: false, error: 'Bạn không có quyền quản trị hoặc Firebase chưa được cấu hình.' };
      }
      const cleanMessage =
        typeof maintenanceMessage === 'string' && maintenanceMessage.trim()
          ? maintenanceMessage.trim()
          : DEFAULT_MAINTENANCE_MESSAGE;

      try {
        const nextFlag = Boolean(isMaintenance);
        await setDoc(
          doc(firestoreDb, 'system', 'config'),
          {
            isMaintenance: nextFlag,
            maintenanceMessage: cleanMessage,
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
        setMaintenanceConfig((prev) => ({
          ...prev,
          isMaintenance: nextFlag,
          maintenanceMessage: cleanMessage,
        }));
        return { ok: true };
      } catch (err) {
        const msg = err?.message || 'Không thể ghi cấu hình bảo trì lên Firestore.';
        showToast('error', msg);
        return { ok: false, error: msg };
      }
    },
    [isAdmin, showToast]
  );

  const handleUpdateVsatRounds = useCallback(
    async (nextRounds) => {
      if (!isAdmin || !isFirebaseConfigured) {
        return { ok: false, error: 'Bạn không có quyền quản trị hoặc Firebase chưa được cấu hình.' };
      }
      const sanitized = normalizeVsatRounds(nextRounds);
      try {
        await setDoc(
          doc(firestoreDb, 'system', 'config'),
          {
            vsatRounds: sanitized,
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
        setVsatRounds(sanitized);
        return { ok: true };
      } catch (err) {
        const msg = err?.message || 'Không thể lưu lịch thi V-SAT lên Firestore.';
        showToast('error', msg);
        return { ok: false, error: msg };
      }
    },
    [isAdmin, showToast]
  );

  const canvasClass = isMainHubView
    ? 'bg-study-canvas'
    : activeSubject?.accent?.canvasClass || 'bg-study-canvas';
  const viewKey = isMainHubView
    ? hubSettingsView
      ? 'hub-settings'
      : showVsatInfo
        ? 'vsat-info'
        : 'main-hub'
    : isSubjectHubView
      ? `subject-hub-${activeSubjectId}`
      : `${activeSubjectId}-${activePart}`;

  const canShowSeonghyeon =
    seonghyeonEnabled && !isMainHubView && (isSubjectHubView || activePart !== 'settings');

  if (authLoading) {
    return (
      <div className="bg-study-canvas flex min-h-screen items-center justify-center p-4">
        <div className="card-3d flex w-full max-w-xs flex-col items-center gap-3 rounded-3xl p-6 text-center">
          <div className="icon-3d flex h-12 w-12 items-center justify-center rounded-2xl border-[#84D8FF] bg-[#DDF4FF] text-[#1899D6]">
            <Loader2 className="h-6 w-6 animate-spin" strokeWidth={2.5} />
          </div>
          <div>
            <p className="text-sm font-black text-[#3C3C3C]">Đang tải dữ liệu tài khoản...</p>
            <p className="mt-0.5 flex items-center justify-center gap-1 text-xs font-bold text-[#777777]">
              <Sparkles className="h-3.5 w-3.5 text-[#1CB0F6]" />
              <span>Đồng bộ tiến độ từ đám mây</span>
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <AuthView
        onPendingProfile={(profile) => {
          pendingProfileRef.current = profile;
        }}
      />
    );
  }

  return (
    <div className={`min-h-screen flex flex-col overflow-x-clip ${canvasClass}`}>
      {isAdmin && maintenanceConfig.isMaintenance && (
        <div
          role="status"
          className="safe-area-top pointer-events-none select-none relative z-30 flex w-full items-center justify-center gap-2 border-b-2 border-[#E58600] bg-[#FF9600] px-3 py-1.5 text-center text-xs font-black text-white shadow-sm dark:border-[#B45309] dark:bg-[#D97706]"
        >
          <Wrench className="h-3.5 w-3.5 shrink-0" strokeWidth={2.5} />
          <span>Chế độ bảo trì đang BẬT (Đang chặn người dùng thường)</span>
        </div>
      )}
      <Header
        activeSubject={activeSubject}
        isHubView={isMainHubView}
        isSubjectHubView={isSubjectHubView}
        onOpenHub={handleOpenHub}
        onOpenSubjectHub={handleOpenSubjectHub}
        partsList={activePartsList}
        activePart={activePart}
        onSelectPart={handleSelectPart}
        mockStatus={mockStatus}
        mockSecondsLeft={mockSecondsLeft}
        canResetCurrentPart={isSoloPart && doneCount > 0}
        onResetCurrentPart={handleResetHistory}
        chatOpen={chatOpen}
        onToggleChat={() => {
          setChatOpen((prev) => {
            const next = !prev;
            if (next) setDailyPopoverOpen(false);
            return next;
          });
        }}
        dailyTask={dailyTask}
        isDailyCompleting={isDailyCompleting}
        dailyPopoverOpen={dailyPopoverOpen}
        onToggleDailyPopover={() => {
          setDailyPopoverOpen((prev) => {
            const next = !prev;
            if (next) setChatOpen(false);
            return next;
          });
        }}
        onCloseDailyPopover={() => setDailyPopoverOpen(false)}
        onToggleDailyItem={handleToggleDailyItem}
        wrongCount={wrongIds.length}
        seonghyeonEnabled={seonghyeonEnabled}
        displayName={userProfile.displayName}
        isVsatInfoOpen={isMainHubView && showVsatInfo}
        hubSettingsView={isMainHubView ? hubSettingsView : null}
        onOpenVsatInfo={() => {
          setChatOpen(false);
          setActiveSubjectId(null);
          setIsSubjectHubOpen(false);
          setHubSettingsView(null);
          setShowVsatInfo(true);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenHubSettings={handleOpenHubSettings}
        isAdmin={isAdmin}
        darkMode={darkMode}
        onSetDarkMode={handleSetDarkMode}
        soundEnabled={soundEnabled}
        onToggleSound={handleToggleSound}
      />

      <div className="flex flex-1 flex-col">
        <main
          className={
            !isAnyHubView && isMockTab && isExamStarted
              ? 'mx-auto w-full max-w-none flex-1 px-2.5 py-3 sm:px-4 sm:py-4 md:px-6 lg:px-6 xl:px-10 lg:py-6'
              : 'mx-auto w-full max-w-7xl flex-1 px-2.5 py-3 sm:px-4 sm:py-4 md:px-6 lg:px-8 xl:px-10 lg:py-5'
          }
        >
        <div key={viewKey} className="animate-view-enter space-y-3">
        {isMainHubView ? (
          hubSettingsView ? (
            <SettingsView
              soundEnabled={soundEnabled}
              onToggleSound={handleToggleSound}
              seonghyeonEnabled={seonghyeonEnabled}
              onToggleSeonghyeon={handleToggleSeonghyeon}
              darkMode={darkMode}
              onSetDarkMode={handleSetDarkMode}
              subjectConfig={activeSubject}
              userProfile={userProfile}
              onSaveProfile={handleUpdateUserProfile}
              isAdmin={isAdmin}
              maintenanceConfig={maintenanceConfig}
              onUpdateMaintenance={handleUpdateMaintenance}
              vsatRounds={vsatRounds}
              onUpdateVsatRounds={handleUpdateVsatRounds}
              initialSubView={hubSettingsView}
              initialSubViewNonce={hubSettingsNonce}
            />
          ) : showVsatInfo ? (
            <VsatInfoView
              vsatRounds={vsatRounds}
              onBack={() => {
                setShowVsatInfo(false);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          ) : (
            <MainHubView
              subjects={SUBJECTS}
              vsatRounds={vsatRounds}
              onSelectSubject={(id) => handleSelectSubject(id, { openSubjectHub: true })}
              onOpenVsatInfo={() => {
                setHubSettingsView(null);
                setShowVsatInfo(true);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              displayName={userProfile.displayName}
              avatarId={userProfile.avatar}
              onLogout={handleLogout}
            />
          )
        ) : isSubjectHubView ? (
          <SubjectHubView
            subject={activeSubject}
            partsList={activePartsList}
            lifetimeDoneCount={lifetimeExercisesCount}
            accuracy={subjectAccuracy}
            mockStats={mockStats}
            dailyStudySeconds={dailyStudy.seconds}
            dailyTask={dailyTask}
            dailyStats={dailyStats}
            wrongCount={wrongIds.length}
            onSelectPart={handleSelectPart}
            displayName={userProfile.displayName}
            avatarId={userProfile.avatar}
          />
        ) : isMockTab ? (
          <MockExamView
            isExamStarted={isExamStarted}
            status={mockStatus}
            exam={mockExam}
            attempt={mockAttempt}
            answers={mockAnswers}
            secondsLeft={mockSecondsLeft}
            result={mockResult}
            autoSubmitted={mockAutoSubmitted}
            onStart={handleStartNewMock}
            onRetrySame={handleRetrySameMock}
            onNewExam={handleStartNewMock}
            onExit={handleExitMock}
            onBack={handleOpenSubjectHub}
            onChangeAnswers={setMockAnswers}
            onSubmit={handleSubmitMock}
            subjectConfig={activeSubject}
            displayName={userProfile.displayName}
          />
        ) : isDailyTab ? (
          <DailyTaskView
            dailyTask={dailyTask}
            dailyStats={dailyStats}
            isCompleting={isDailyCompleting}
            subjectConfig={activeSubject}
            shortcutsBlocked={chatOpen || dailyPopoverOpen}
            onPinTask={handlePinDailyTask}
            onToggleItem={handleToggleDailyItem}
            onCancelTask={handleCancelDailyTask}
            displayName={userProfile.displayName}
          />
        ) : isWrongTab ? (
          <WrongReviewView
            wrongIds={wrongIds}
            subject={activeSubject}
            db={db}
            onToggleSave={handleToggleSave}
            onAskSeonghyeon={(code) => {
              setChatRequest({ code, nonce: Date.now() });
              setChatOpen(true);
            }}
            onRevealWrong={handleRevealWrong}
            onSelectPart={handleSelectPart}
            shortcutsBlocked={chatOpen || dailyPopoverOpen}
            seonghyeonEnabled={seonghyeonEnabled}
          />
        ) : isSettingsTab ? (
          <SettingsView
            soundEnabled={soundEnabled}
            onToggleSound={handleToggleSound}
            seonghyeonEnabled={seonghyeonEnabled}
            onToggleSeonghyeon={handleToggleSeonghyeon}
            darkMode={darkMode}
            onSetDarkMode={handleSetDarkMode}
            subjectConfig={activeSubject}
            userProfile={userProfile}
            onSaveProfile={handleUpdateUserProfile}
            isAdmin={isAdmin}
            maintenanceConfig={maintenanceConfig}
            onUpdateMaintenance={handleUpdateMaintenance}
            vsatRounds={vsatRounds}
            onUpdateVsatRounds={handleUpdateVsatRounds}
          />
        ) : isStatsTab ? (
          <StatsView
            vocabLearnedCount={lifetimeVocabCount}
            vocabTotal={dailyStats.vocabTotal}
            pvLearnedCount={lifetimePvCount}
            pvTotal={dailyStats.phrasalTotal}
            mockCount={mockStats.count}
            mockAverageScore={mockStats.averageScore}
            mockAverageLabel={mockStats.averageLabel}
            mockBestScore={mockStats.bestScore}
            dailyStudySeconds={dailyStudy.seconds}
            totalStudySeconds={totalStudySeconds}
            completedExercisesCount={lifetimeExercisesCount}
            showDailyTaskStats={activeSubject.hasDailyTask}
            subjectName={activeSubject.name}
            subjectConfig={activeSubject}
            partAccuracy={partAccuracy}
            mockHistory={mockHistory}
            onSelectPart={handleSelectPart}
            displayName={userProfile.displayName}
            avatarId={userProfile.avatar}
            onLogout={handleLogout}
          />
        ) : isSavedTab ? (
          <SavedView
            db={db}
            onOpenExercise={handleOpenSavedExercise}
            onRemoveSaved={handleRemoveSaved}
            subjectId={effectiveSubjectId}
            subjectConfig={activeSubject}
          />
        ) : (
          <>
            {/* Single Unified Exercise Frame immediately beneath slim Top Bar */}
            <section
              className={`overflow-visible rounded-2xl card-3d ${activeTheme.headerStripe}`}
            >
              <ExerciseToolbar
                partKey={activePart}
                partMeta={activeMeta}
                item={currentItem}
                isCompletedCurrent={isCompletedCurrent}
                allCompletedInPart={allCompletedInPart}
                isLastRemaining={Boolean(currentState?.isLastRemaining)}
                isSaved={isSavedCurrent}
                onToggleSave={handleToggleSave}
                onRollNew={handleRollNew}
                onResetHistory={handleResetHistory}
                onAskSeonghyeon={(code) => {
                  setChatRequest({ code, nonce: Date.now() });
                  setChatOpen(true);
                }}
                seonghyeonEnabled={seonghyeonEnabled}
              />

              {!currentItem ? (
                <div className="p-6 text-center sm:p-8">
                  <div className="mx-auto mb-2.5 flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-[#89E219] bg-[#D7FFB8] text-[#46A302]">
                    <Award className="h-6 w-6" />
                  </div>
                  <h2 className="text-sm font-black text-[#3C3C3C] sm:text-base">
                    Bạn đã hoàn thành tất cả bài tập của phần này!
                  </h2>
                  <p className="mx-auto mt-1 max-w-md text-xs font-semibold leading-relaxed text-[#777777] sm:text-sm">
                    Bấm <strong>&apos;Reset lịch sử&apos;</strong> nếu muốn luyện lại từ đầu (danh
                    sách bài đã lưu vẫn được giữ nguyên).
                  </p>
                  <button
                    type="button"
                    onClick={handleResetHistory}
                    className="mt-4 inline-flex h-10 items-center gap-1.5 rounded-xl btn-3d btn-3d-green px-4 text-xs cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset lịch sử phần này
                  </button>
                </div>
              ) : (
                <div key={`${activePart}-${currentItem?.code || 'empty'}`} className="animate-question-slide p-3 sm:p-4">
                  {activePart === 'part1' && (
                    <Part1View
                      embedded
                      item={currentItem}
                      answers={currentState.answers}
                      isRevealed={currentState.isRevealed}
                      gradeResult={currentState.gradeResult}
                      onChange={handleAnswerChange}
                      subjectConfig={activeSubject}
                    />
                  )}

                  {activePart === 'part2' && (
                    <Part2View
                      embedded
                      item={currentItem}
                      answers={currentState.answers}
                      isRevealed={currentState.isRevealed}
                      gradeResult={currentState.gradeResult}
                      onChange={handleAnswerChange}
                      subjectConfig={activeSubject}
                    />
                  )}

                  {activePart === 'part3' && (
                    <Part3View
                      embedded
                      item={currentItem}
                      answers={currentState.answers}
                      isRevealed={currentState.isRevealed}
                      gradeResult={currentState.gradeResult}
                      onChange={handleAnswerChange}
                    />
                  )}

                  {activePart === 'part4' && (
                    <Part4View
                      embedded
                      item={currentItem}
                      answers={currentState.answers}
                      isRevealed={currentState.isRevealed}
                      gradeResult={currentState.gradeResult}
                      onChange={handleAnswerChange}
                      subjectConfig={activeSubject}
                    />
                  )}
                </div>
              )}
            </section>

            {currentItem && (
              <ActionFooter
                partKey={activePart}
                answeredCount={answeredCount}
                totalCount={totalSubQuestions}
                isRevealed={Boolean(currentState?.isRevealed)}
                gradeResult={currentState?.gradeResult}
                allCompletedInPart={allCompletedInPart}
                onReveal={handleReveal}
                onRetry={handleRetry}
                onRollNew={handleRollNew}
              />
            )}
          </>
        )}
        </div>
        </main>
      </div>

      {confirmExitToSubjectHub && isExamLocked && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Xác nhận thoát bài thi thử"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={() => setConfirmExitToSubjectHub(false)}
            className="animate-drawer-backdrop-in fixed inset-0 bg-slate-900/40 backdrop-blur-sm"
          />
          <div className="animate-modal-pop-in relative z-10 w-full max-w-sm rounded-2xl border-2 border-[#E5E5E5] bg-white p-5 shadow-2xl">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[#FF9E9E] bg-[#FFDFE0] text-[#EA2B2B]">
                <LogOut className="h-5 w-5" strokeWidth={2.5} />
              </span>
              <div>
                <h2 className="text-base font-black text-[#3C3C3C]">Thoát bài thi thử?</h2>
                <p className="mt-1 text-xs font-semibold leading-relaxed text-[#777777]">
                  Đồng hồ đang tính giờ. Nếu quay về Menu mục lúc này, bài thi đang làm dở sẽ bị hủy.
                </p>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                data-sound="back"
                onClick={() => setConfirmExitToSubjectHub(false)}
                className="h-10 rounded-xl btn-3d btn-3d-white px-3 text-xs cursor-pointer"
              >
                Ở lại làm tiếp
              </button>
              <button
                type="button"
                data-sound="back"
                onClick={handleConfirmExitToSubjectHub}
                className="h-10 rounded-xl btn-3d btn-3d-coral px-3 text-xs cursor-pointer"
              >
                Thoát về Menu mục
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div
          key={toast.text}
          role="status"
          aria-live="polite"
          className={`animate-toast-in fixed top-16 right-4 z-50 flex items-center gap-2 rounded-2xl border-2 border-b-4 px-3.5 py-2.5 text-xs font-extrabold shadow-lg sm:top-20 ${
            toast.type === 'success'
              ? 'border-[#46A302] bg-[#58CC02] text-white'
              : 'border-[#EA2B2B] bg-[#FF4B4B] text-white'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 text-white" />
          ) : (
            <AlertCircle className="h-4 w-4 text-white" />
          )}
          <span>{toast.text}</span>
        </div>
      )}

      {canShowSeonghyeon && (
        <SeonghyeonChatbox
          key={user.uid}
          isOpen={chatOpen}
          onOpen={() => {
            setDailyPopoverOpen(false);
            setChatOpen(true);
          }}
          onClose={() => setChatOpen(false)}
          isExamLocked={isExamLocked}
          requestedExercise={chatRequest}
          subjectId={effectiveSubjectId}
          subjectName={activeSubject.name}
          displayName={userProfile.displayName}
        />
      )}

      {showMaintenanceOverlay && (
        <MaintenanceOverlay
          message={maintenanceConfig.maintenanceMessage}
          onLogout={() => handleLogout({ force: true })}
        />
      )}
    </div>
  );
}

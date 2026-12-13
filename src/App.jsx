import { Suspense, lazy, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  EmailAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  signOut,
  updatePassword,
  updateProfile,
} from 'firebase/auth';
import { doc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore';
import { CheckCircle2, AlertCircle, FileText, ArrowLeft, LogOut, Loader2, Sparkles, Wrench } from 'lucide-react';
import { auth, db as firestoreDb, isFirebaseConfigured } from './firebase';
import { DEFAULT_MAINTENANCE_MESSAGE, isAdminUser } from './config/admin';
import { DEFAULT_AVATAR_ID } from './config/avatars';
import {
  clearAllVsatLocalStorage,
  loadAndMigrateUserCloudData,
  markUserOffline,
  saveUserCloudData,
  updateUserPresence,
} from './utils/cloudSync';
import { trackDailyVisit } from './utils/visitTracker';
import {
  DEFAULT_SUBJECT_ID,
  SUBJECTS,
  SYNCABLE_SUBJECTS,
  getSubjectById,
  getSubjectMockDurationMinutes,
} from './config/subjects';
import AuthView from './components/AuthView';
import Header, { PARTS } from './components/Header';
import MobileBottomNav from './components/MobileBottomNav';
import ExerciseToolbar from './components/ExerciseToolbar';
import ActionFooter from './components/ActionFooter';
import ExamConstantsBanner from './components/ExamConstantsBanner';
import changelogData from './data/changelog.json';
import {
  formatVersionLabel,
  getLatestChangelogVersion,
  saveLastSeenVersion,
  setUpdatePreferencesUser,
  shouldAutoShowUpdatePopup,
} from './utils/updatePreferences';

const MainHubView = lazy(() => import('./components/MainHubView'));
const VsatInfoView = lazy(() => import('./components/VsatInfoView'));
const SubjectHubView = lazy(() => import('./components/SubjectHubView'));
const ExamBankView = lazy(() => import('./components/ExamBankView'));
const Part1View = lazy(() => import('./components/Part1View'));
const Part2View = lazy(() => import('./components/Part2View'));
const Part3View = lazy(() => import('./components/Part3View'));
const Part4View = lazy(() => import('./components/Part4View'));
const SavedView = lazy(() => import('./components/SavedView'));
const DailyTaskView = lazy(() => import('./components/DailyTaskView'));
const StatsView = lazy(() => import('./components/StatsView'));
const MockExamView = lazy(() => import('./components/MockExamView'));
const MockExamReport = lazy(() => import('./components/MockExamReport'));
const MockExamSetupModal = lazy(() => import('./components/MockExamSetupModal'));
const ProctoredMockRunner = lazy(() => import('./components/ProctoredMockRunner'));
const ExamHistoryView = lazy(() => import('./components/ExamHistoryView'));
const WrongReviewView = lazy(() => import('./components/WrongReviewView'));
const SettingsView = lazy(() => import('./components/SettingsView'));
const IosInstallGuideModal = lazy(() => import('./components/IosInstallGuideModal'));
const LicenseGateView = lazy(() => import('./components/LicenseGateView'));
const MaintenanceOverlay = lazy(() => import('./components/MaintenanceOverlay'));
const OnboardingTour = lazy(() => import('./components/OnboardingTour'));
const AssistantChatbox = lazy(() => import('./components/AssistantChatbox'));
const UpdateNoticeModal = lazy(() => import('./components/UpdateNoticeModal'));
const LiteratureEvidenceView = lazy(() => import('./components/LiteratureEvidenceView'));
import { usePwaInstall } from './utils/usePwaInstall';
import {
  findExerciseByCode,
  loadDatabase,
  markCodeCompleted,
  normalizeExerciseCode,
  pickRandomExercise,
  removeSavedCode,
  toggleSavedCode,
} from './utils/database';
import { isSubjectCatalogLoaded, SOLO_PART_KEYS } from './utils/exerciseLookup';
import { PART_THEMES } from './utils/theme';
import {
  loadSubjectDailyTasks,
  markSubjectDailyTasksEmpty,
  subscribeDailyTasksUpdated,
} from './utils/dailyTaskStore';
import {
  buildDailyTaskForDate,
  getDailyBankStats,
  loadDailyTask,
  markDailyItemsLearned,
  saveDailyTask,
  unmarkDailyItemLearned,
} from './utils/dailyTask';
import {
  getLocalDateKey,
  getMockStats,
  loadAllSelfStudyHistory,
  loadDailyStudy,
  loadLifetimeExercisesCount,
  loadLifetimePvCount,
  loadLifetimeVocabCount,
  loadMockHistory,
  loadPartAccuracy,
  loadProctoredHistory,
  loadSubjectAccuracy,
  loadTotalStudySeconds,
  recordMockAttempt,
  recordProctoredSession,
  updateLatestMockAttemptScore,
  updateProctoredSessionSubject,
  updateSelfStudyAttemptById,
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
  loadAssistantEnabled,
  saveDarkMode,
  saveAssistantEnabled,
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
  LITERATURE_MOCK_DURATION_SECONDS,
  MOCK_DURATION_SECONDS,
  createEmptyMockAnswers,
  gradeMockExam,
  pickFullMockExam,
} from './utils/mockExam';
import { buildMockExamFromRecipe } from './utils/mockExamAssembler';
import { countVietnameseWords, gradeEssay } from './utils/essayGrader';
import {
  EMPTY_PRACTICE_BANK,
  hasSubjectExamDataLoaded,
  loadExamManifest,
  loadSubjectExamData,
  subscribeExamsUpdated,
} from './utils/examStore';
import {
  DEFAULT_VSAT_ROUNDS,
  normalizeVsatRounds,
} from './utils/vsatSchedule';
import { getLicenseStatus, redeemLicenseKey } from './utils/license';
import {
  createEmptyStreak,
  loadStreak,
  recordAndSaveStreakActivity,
} from './utils/streak';

const ONBOARDING_UNLICENSED_SESSION_PREFIX = 'vsat_onboarding_unlicensed_seen_';
const MOBILE_ONBOARDING_MEDIA_QUERY = '(max-width: 767px)';

function getUnlicensedOnboardingStorageKey(uid) {
  return `${ONBOARDING_UNLICENSED_SESSION_PREFIX}${uid}`;
}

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

const VALID_SUBJECT_PARTS = new Set([
  'part1',
  'part2',
  'part3',
  'part4',
  'mock',
  'saved',
  'wrong',
  'daily',
  'stats',
  'exam-bank',
  'evidence',
  'settings',
]);

const BOTTOM_NAV_VIEWS = new Set([
  'subject-hub',
  'exam-bank',
  'evidence',
  'settings',
  'saved',
  'daily',
  'stats',
]);

function isValidSubjectPart(part, subject) {
  if (!part || !VALID_SUBJECT_PARTS.has(part)) return false;
  if (part === 'daily' && !subject?.hasDailyTask) return false;
  if (part === 'evidence' && (subject?.id !== 'literature' || !subject?.hasEvidenceBank)) return false;
  return true;
}

function createInitialPartState(bank) {
  const state = {};
  for (const key of SOLO_PART_KEYS) {
    state[key] = {
      item: pickRandomExercise(bank[key], null),
      answers: {},
      isRevealed: false,
      gradeResult: null,
    };
  }
  return state;
}

function ViewLoadingFallback({ label = 'Đang tải...' }) {
  return (
    <div className="mx-auto flex w-full max-w-4xl items-center justify-center rounded-2xl border border-slate-200 bg-white py-14 text-sm font-semibold text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
      <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#2563EB]" />
      <span>{label}</span>
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [userProfile, setUserProfile] = useState({
    displayName: 'Bạn học V-SAT',
    username: '',
    avatar: DEFAULT_AVATAR_ID,
    isAdmin: false,
  });
  const [maintenanceConfig, setMaintenanceConfig] = useState({
    isMaintenance: false,
    maintenanceMessage: DEFAULT_MAINTENANCE_MESSAGE,
    updatedAt: null,
  });
  const [maintenanceConfigLoaded, setMaintenanceConfigLoaded] = useState(!isFirebaseConfigured);
  const [vsatRounds, setVsatRounds] = useState(DEFAULT_VSAT_ROUNDS);
  const [userLicense, setUserLicense] = useState(null);
  const [licenseLoaded, setLicenseLoaded] = useState(!isFirebaseConfigured);
  const [licenseClock, setLicenseClock] = useState(() => Date.now());
  const [isActivatingTransition, setIsActivatingTransition] = useState(false);

  const isAdminUserFlag = useMemo(
    () => Boolean(user) && isAdminUser(userProfile, user),
    [user, userProfile]
  );
  const isAdmin = isAdminUserFlag;
  const isMaintenanceBlocked =
    Boolean(user) && !authLoading && maintenanceConfig.isMaintenance && !isAdminUserFlag;
  const showMaintenanceOverlay = isMaintenanceBlocked;
  const licenseStatus = useMemo(
    () => getLicenseStatus(userLicense, new Date(licenseClock)),
    [userLicense, licenseClock]
  );
  const isAppUnlocked =
    Boolean(user?.uid) &&
    !authLoading &&
    (isAdminUserFlag || (maintenanceConfigLoaded && licenseLoaded)) &&
    !isMaintenanceBlocked &&
    (!isFirebaseConfigured ||
      isAdminUserFlag ||
      (licenseStatus.isActive && !isActivatingTransition));

  const [activeSubjectId, setActiveSubjectId] = useState(null); // null = Main Hub (Menu tổng)
  const [proctoredModalOpen, setProctoredModalOpen] = useState(false);
  const [proctoredSession, setProctoredSession] = useState(null); // { id, subjectIds }
  const [showHistoryView, setShowHistoryView] = useState(false);
  const [proctoredHistory, setProctoredHistory] = useState(() => loadProctoredHistory());
  const [studyStreak, setStudyStreak] = useState(() => loadStreak());
  const [historyRevision, setHistoryRevision] = useState(0);
  const [historyReviewState, setHistoryReviewState] = useState(null);
  const [reviewRetryingEssay, setReviewRetryingEssay] = useState(false);
  const [reviewEssayStatus, setReviewEssayStatus] = useState('');
  const [isSubjectHubOpen, setIsSubjectHubOpen] = useState(false);
  const [activePart, setActivePart] = useState(null);
  const [showVsatInfo, setShowVsatInfo] = useState(false);
  const [hubSettingsView, setHubSettingsView] = useState(null); // null | 'main' | 'exam-bank' | 'admin'
  const [hubSettingsNonce, setHubSettingsNonce] = useState(0);
  const [subjectNavHistory, setSubjectNavHistory] = useState([]);
  const [subjectSettingsSubView, setSubjectSettingsSubView] = useState('main');
  const [subjectSettingsNonce, setSubjectSettingsNonce] = useState(0);
  const [updateModalOpen, setUpdateModalOpen] = useState(false);
  const autoCheckedVersionRef = useRef(null);
  const pwa = usePwaInstall();
  const effectiveSubjectId = activeSubjectId || DEFAULT_SUBJECT_ID;
  const activeSubject = useMemo(() => getSubjectById(effectiveSubjectId), [effectiveSubjectId]);
  const currentView = useMemo(() => {
    if (activeSubjectId === null) {
      if (hubSettingsView) return 'hub-settings';
      if (showVsatInfo) return 'vsat-info';
      if (showHistoryView) return 'exam-history';
      return 'main-hub';
    }
    if (isSubjectHubOpen) return 'subject-hub';
    if (activePart === 'exam-bank') return 'exam-bank';
    if (
      activePart === 'evidence' &&
      activeSubject.id === 'literature' &&
      activeSubject.hasEvidenceBank
    ) {
      return 'evidence';
    }
    if (activePart === 'mock') return 'mock';
    if (activePart === 'daily' && activeSubject.hasDailyTask) return 'daily';
    if (activePart === 'wrong') return 'wrong';
    if (activePart === 'settings') return 'settings';
    if (activePart === 'stats') return 'stats';
    if (activePart === 'saved') return 'saved';
    if (SOLO_PART_KEYS.includes(activePart)) return activePart;
    return 'subject-hub';
  }, [
    activeSubjectId,
    hubSettingsView,
    showVsatInfo,
    showHistoryView,
    isSubjectHubOpen,
    activePart,
    activeSubject.id,
    activeSubject.hasDailyTask,
    activeSubject.hasEvidenceBank,
  ]);
  const isMainHubView = activeSubjectId === null;
  const isInSubject = activeSubjectId !== null;
  const isSubjectHubView = currentView === 'subject-hub';
  const isAnyHubView = isMainHubView || isSubjectHubView;
  const isMockTab = currentView === 'mock';
  const isSavedTab = currentView === 'saved';
  const isWrongTab = currentView === 'wrong';
  const isDailyTab = currentView === 'daily';
  const isStatsTab = currentView === 'stats';
  const isExamBankTab = currentView === 'exam-bank';
  const isEvidenceTab = currentView === 'evidence';
  const isSettingsTab = currentView === 'settings';
  const isSoloPart = SOLO_PART_KEYS.includes(currentView);
  const [examManifest, setExamManifest] = useState(null);
  const [manifestLoaded, setManifestLoaded] = useState(false);
  const [examDataBySubject, setExamDataBySubject] = useState({});
  const [loadingExamSubjects, setLoadingExamSubjects] = useState({});
  const [dailyBankBySubject, setDailyBankBySubject] = useState({});
  const [dailyLoadedBySubject, setDailyLoadedBySubject] = useState({});
  const [chatMounted, setChatMounted] = useState(false);
  const [selectedMockExamId, setSelectedMockExamId] = useState('');
  const [isGradingEssay, setIsGradingEssay] = useState(false);
  const [essayGradingStatus, setEssayGradingStatus] = useState('');
  const [isSubmittingMock, setIsSubmittingMock] = useState(false);
  const [mockEssayGradingStatus, setMockEssayGradingStatus] = useState('');
  const [isRetryingMockEssay, setIsRetryingMockEssay] = useState(false);

  const activeSubjectData = examDataBySubject[effectiveSubjectId] || null;
  const activeBank = activeSubjectData?.practice || EMPTY_PRACTICE_BANK;
  const activeSubjectExams = activeSubjectData?.exams || [];
  const isActiveSubjectExamsLoading = Boolean(
    activeSubjectId &&
      !examDataBySubject[activeSubjectId] &&
      (!manifestLoaded || loadingExamSubjects[activeSubjectId])
  );
  const isActiveDailyLoaded = Boolean(dailyLoadedBySubject[effectiveSubjectId]);

  const [db, setDb] = useState(() => loadDatabase(DEFAULT_SUBJECT_ID));
  const [partStates, setPartStates] = useState(() =>
    createInitialPartState(EMPTY_PRACTICE_BANK)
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
  const [dailyTask, setDailyTask] = useState(null);
  const [dailyStats, setDailyStats] = useState(() => getDailyBankStats(DEFAULT_SUBJECT_ID));
  const [isDailyCompleting, setIsDailyCompleting] = useState(false);
  const [dailyPopoverOpen, setDailyPopoverOpen] = useState(false);
  const dailyClearTimerRef = useRef(null);

  // Sound feedback, Settings & Wrong answers queue
  const [soundEnabled, setSoundEnabled] = useState(() => loadSoundEnabled());
  const [assistantEnabled, setAssistantEnabled] = useState(() => loadAssistantEnabled());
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

  const activeSubjectRef = useRef(effectiveSubjectId);
  activeSubjectRef.current = effectiveSubjectId;
  const mockAttemptRef = useRef(mockAttempt);
  mockAttemptRef.current = mockAttempt;
  const mockStatusRef = useRef(mockStatus);
  mockStatusRef.current = mockStatus;
  const mockExamIdRef = useRef(mockExam?.id || null);
  mockExamIdRef.current = mockExam?.id || null;
  const mockSecondsLeftRef = useRef(mockSecondsLeft);
  mockSecondsLeftRef.current = mockSecondsLeft;
  const mockEndAtRef = useRef(null);
  const soloGradingTokenRef = useRef(0);
  const isSubmittingMockRef = useRef(false);
  const autoSubmittedAttemptRef = useRef(-1);
  const [todayKey, setTodayKey] = useState(() => getLocalDateKey());

  const showToast = useCallback((type, text) => {
    setToast({ type, text });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 3200);
  }, []);

  useEffect(() => installGlobalButtonSoundListener(), []);

  useEffect(() => {
    trackDailyVisit();
  }, []);

  const examDataBySubjectRef = useRef(examDataBySubject);
  examDataBySubjectRef.current = examDataBySubject;
  const dailyBankBySubjectRef = useRef(dailyBankBySubject);
  dailyBankBySubjectRef.current = dailyBankBySubject;
  const dailyLoadedBySubjectRef = useRef(dailyLoadedBySubject);
  dailyLoadedBySubjectRef.current = dailyLoadedBySubject;
  const examManifestRef = useRef(examManifest);
  examManifestRef.current = examManifest;
  const activeSubjectIdRef = useRef(activeSubjectId);
  activeSubjectIdRef.current = activeSubjectId;
  const lastAuthedUidRef = useRef(null);

  const ensureSubjectExamLoaded = useCallback(async (subjectId, { force = false } = {}) => {
    if (!subjectId) return null;
    if (!force && hasSubjectExamDataLoaded(subjectId) && examDataBySubjectRef.current[subjectId]) {
      return examDataBySubjectRef.current[subjectId];
    }

    setLoadingExamSubjects((prev) => (prev[subjectId] ? prev : { ...prev, [subjectId]: true }));
    try {
      const data = await loadSubjectExamData(subjectId, { force });
      setExamDataBySubject((prev) => ({
        ...prev,
        [subjectId]: data,
      }));
      return data;
    } finally {
      setLoadingExamSubjects((prev) => {
        if (!prev[subjectId]) return prev;
        const next = { ...prev };
        delete next[subjectId];
        return next;
      });
    }
  }, []);

  const ensureSubjectDailyLoaded = useCallback(
    async (subjectId, { force = false, manifestOverride = null } = {}) => {
      if (!subjectId) return null;
      const subj = getSubjectById(subjectId);
      const manifest = manifestOverride ?? examManifestRef.current;
      const manifestEntry = manifest?.subjects?.[subjectId];
      const knownEmpty =
        !subj?.hasDailyTask ||
        (!force && Boolean(manifestEntry) && !manifestEntry.hasDailyTasks);

      if (knownEmpty) {
        const empty = markSubjectDailyTasksEmpty(subjectId);
        setDailyBankBySubject((prev) => ({ ...prev, [subjectId]: empty }));
        setDailyLoadedBySubject((prev) =>
          prev[subjectId] ? prev : { ...prev, [subjectId]: true }
        );
        return empty;
      }

      const data = await loadSubjectDailyTasks(subjectId, { force });
      setDailyBankBySubject((prev) => ({ ...prev, [subjectId]: data }));
      setDailyLoadedBySubject((prev) =>
        prev[subjectId] ? prev : { ...prev, [subjectId]: true }
      );
      return data;
    },
    []
  );

  useEffect(() => {
    if (chatOpen) {
      setChatMounted(true);
    }
  }, [chatOpen]);

  // Hydrate ultra-lightweight manifest ONLY after auth & license unlock
  useEffect(() => {
    if (!isAppUnlocked) return undefined;
    let active = true;

    const refreshManifest = async (force = false) => {
      const manifest = await loadExamManifest({ force });
      if (!active) return null;
      setExamManifest(manifest);
      setManifestLoaded(true);
      return manifest;
    };

    refreshManifest(false);

    const unsubExams = subscribeExamsUpdated(async () => {
      await refreshManifest(true);
      const currentSid = activeSubjectIdRef.current;
      if (active && currentSid) {
        await ensureSubjectExamLoaded(currentSid, { force: true });
      }
    });

    const unsubDaily = subscribeDailyTasksUpdated(async () => {
      const nextManifest = await refreshManifest(true);
      const currentSid = activeSubjectIdRef.current;
      if (active && currentSid) {
        await ensureSubjectDailyLoaded(currentSid, {
          force: true,
          manifestOverride: nextManifest,
        });
      }
    });

    return () => {
      active = false;
      unsubExams();
      unsubDaily();
    };
  }, [isAppUnlocked, ensureSubjectExamLoaded, ensureSubjectDailyLoaded]);

  // Lazy-load exam JSON strictly for the currently opened subject
  useEffect(() => {
    if (!isAppUnlocked || !activeSubjectId || !manifestLoaded) return;
    ensureSubjectExamLoaded(activeSubjectId);
  }, [isAppUnlocked, activeSubjectId, manifestLoaded, ensureSubjectExamLoaded]);

  // Lazy-load daily-tasks JSON strictly for the currently opened subject (skipping empty ones)
  useEffect(() => {
    if (!isAppUnlocked || !activeSubjectId || !manifestLoaded) return;
    ensureSubjectDailyLoaded(activeSubjectId, { manifestOverride: examManifest });
  }, [isAppUnlocked, activeSubjectId, manifestLoaded, examManifest, ensureSubjectDailyLoaded]);

  // Roll over todayKey automatically at midnight
  useEffect(() => {
    const checkDate = () => {
      const next = getLocalDateKey();
      setTodayKey((prev) => (prev === next ? prev : next));
    };
    const timer = window.setInterval(checkDate, 60000);
    document.addEventListener('visibilitychange', checkDate);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', checkDate);
    };
  }, []);

  // Synchronize today's Daily Task batch from dynamic PDF bank
  useEffect(() => {
    if (!isAppUnlocked || !activeSubjectId || !isActiveDailyLoaded) return;
    if (!activeSubject?.hasDailyTask) {
      setDailyTask(null);
      setDailyStats(getDailyBankStats(effectiveSubjectId, []));
      return;
    }

    const activeDailyItems = dailyBankBySubject[effectiveSubjectId]?.items || [];
    const nextStats = getDailyBankStats(effectiveSubjectId, activeDailyItems);
    setDailyStats(nextStats);

    if (activeDailyItems.length === 0) {
      setDailyTask(null);
      saveDailyTask(null, effectiveSubjectId);
      return;
    }

    const previousTask = loadDailyTask(effectiveSubjectId);
    const nextTask = buildDailyTaskForDate(activeDailyItems, activeSubject, {
      dateKey: todayKey,
      previousTask,
    });
    setDailyTask(nextTask);
    saveDailyTask(nextTask, effectiveSubjectId);
  }, [
    isAppUnlocked,
    activeSubjectId,
    isActiveDailyLoaded,
    dailyBankBySubject,
    effectiveSubjectId,
    activeSubject,
    todayKey,
  ]);

  // Keep practice partStates synchronized when exam catalog loads or updates
  useEffect(() => {
    setPartStates((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const key of SOLO_PART_KEYS) {
        const list = Array.isArray(activeBank[key]) ? activeBank[key] : [];
        const prevItem = prev[key]?.item || null;
        if (list.length === 0) {
          if (prevItem !== null) {
            next[key] = {
              item: null,
              answers: {},
              isRevealed: false,
              gradeResult: null,
            };
            changed = true;
          }
        } else {
          const stillExists = prevItem?.code && list.some((it) => it?.code === prevItem.code);
          if (!stillExists) {
            next[key] = {
              item: pickRandomExercise(list, null),
              answers: {},
              isRevealed: false,
              gradeResult: null,
            };
            changed = true;
          }
        }
      }
      return changed ? next : prev;
    });
  }, [activeBank]);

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
          setMaintenanceConfigLoaded(true);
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
        setMaintenanceConfigLoaded(true);
      },
      (err) => {
        console.debug('[Maintenance] listener error:', err?.message);
        setMaintenanceConfigLoaded(true);
      }
    );

    return () => unsubscribe();
  }, [user?.uid]);

  // Real-time Firestore listener for current user's License Key status
  useEffect(() => {
    if (!isFirebaseConfigured || !user?.uid) {
      setUserLicense(null);
      setLicenseLoaded(!isFirebaseConfigured);
      return undefined;
    }

    setLicenseLoaded(false);
    const userDocRef = doc(firestoreDb, 'users', user.uid);
    const unsubscribe = onSnapshot(
      userDocRef,
      (snap) => {
        const data = snap.exists() ? snap.data() || {} : {};
        setUserLicense(data.license || null);
        setLicenseLoaded(true);
      },
      (err) => {
        console.debug('[License] listener error:', err?.message);
        setLicenseLoaded(true);
      }
    );

    return () => unsubscribe();
  }, [user?.uid]);

  // Refresh license remaining clock every 60s for timed licenses
  useEffect(() => {
    if (!userLicense || userLicense.isLifetime || userLicense.plan === 'lifetime') {
      return undefined;
    }
    const timer = window.setInterval(() => {
      setLicenseClock(Date.now());
    }, 60000);
    return () => window.clearInterval(timer);
  }, [userLicense]);

  // Lightweight online presence heartbeat (every 2.5 minutes, only when tab is visible)
  useEffect(() => {
    if (!user?.uid || !isFirebaseConfigured) {
      return undefined;
    }

    const HEARTBEAT_INTERVAL_MS = 150_000;
    const VISIBILITY_MIN_GAP_MS = 30_000;
    let lastBeatMs = 0;

    const sendHeartbeat = (force = false) => {
      if (
        !force &&
        typeof document !== 'undefined' &&
        document.visibilityState !== 'visible'
      ) {
        return;
      }
      const now = Date.now();
      if (!force && now - lastBeatMs < VISIBILITY_MIN_GAP_MS) {
        return;
      }
      lastBeatMs = now;
      updateUserPresence(user.uid, {
        isOnline: true,
        email: user.email || '',
        displayName: userProfileRef.current?.displayName || user.displayName || '',
      });
    };

    sendHeartbeat(true);

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        sendHeartbeat(false);
      }
    };

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', onVisibilityChange);
    }
    const timer = window.setInterval(() => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        sendHeartbeat(false);
      }
    }, HEARTBEAT_INTERVAL_MS);

    return () => {
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', onVisibilityChange);
      }
      window.clearInterval(timer);
    };
  }, [user?.uid, user?.email, user?.displayName]);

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
    const bankItems = dailyBankBySubjectRef.current[subj.id]?.items || [];
    const nextDailyStats = getDailyBankStats(subj.id, bankItems);
    const bankForSubject = examDataBySubjectRef.current[subj.id]?.practice || EMPTY_PRACTICE_BANK;

    loadedSubjectRef.current = subj.id;
    setDb(nextDb);
    setPartStates(createInitialPartState(bankForSubject));
    if (dailyLoadedBySubjectRef.current[subj.id] && subj.hasDailyTask) {
      const nextTask = buildDailyTaskForDate(bankItems, subj, {
        dateKey: getLocalDateKey(),
        previousTask: loadDailyTask(subj.id),
      });
      setDailyTask(nextTask);
    } else {
      setDailyTask(null);
    }
    setDailyStats(nextDailyStats);
    setIsDailyCompleting(false);
    setWrongIds(loadWrongIds(subj.id));
    setDailyStudy(loadDailyStudy(subj.id));
    setTotalStudySeconds(loadTotalStudySeconds(subj.id));
    setLifetimeExercisesCount(loadLifetimeExercisesCount(nextDb.completedCodes, subj.id));
    setLifetimeVocabCount(loadLifetimeVocabCount(nextDailyStats.vocabLearned, subj.id));
    setLifetimePvCount(loadLifetimePvCount(nextDailyStats.phrasalLearned, subj.id));
    setMockHistory(loadMockHistory(subj.id));
    setProctoredHistory(loadProctoredHistory());
    setStudyStreak(loadStreak());
    setHistoryRevision((r) => r + 1);
    setSubjectAccuracy(loadSubjectAccuracy(subj.id));
    setPartAccuracy(loadPartAccuracy(subj.id));
    setSoundEnabled(loadSoundEnabled());
    setAssistantEnabled(loadAssistantEnabled());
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
    let active = true;

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!active) return;

      if (!firebaseUser) {
        lastAuthedUidRef.current = null;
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
          isAdmin: false,
        });
        setSelectedMockExamId('');
        setShowVsatInfo(false);
        setShowHistoryView(false);
        setHistoryReviewState(null);
        setProctoredHistory([]);
        setStudyStreak(createEmptyStreak());
        setHistoryRevision((r) => r + 1);
        setHubSettingsView(null);
        setSubjectSettingsSubView('main');
        setChatRequest(null);
        setActiveSubjectId(null);
        setIsSubjectHubOpen(false);
        setActivePart(null);
        setSubjectNavHistory([]);
        setConfirmExitToSubjectHub(false);
        setChatOpen(false);
        setChatMounted(false);
        setDailyPopoverOpen(false);
        setUpdateModalOpen(false);
        setIsExamStarted(false);
        setMockStatus('idle');
        setMockExam(null);
        setMockResult(null);
        setAuthLoading(false);
        return;
      }

      if (lastAuthedUidRef.current === firebaseUser.uid && isHydratedRef.current) {
        setUser(firebaseUser);
        return;
      }

      setAuthLoading(true);
      isHydratedRef.current = false;

      try {
        const pending = pendingProfileRef.current || {};
        pendingProfileRef.current = null;
        const { profile, migrated } = await loadAndMigrateUserCloudData(firebaseUser, pending);
        if (!active) return;

        lastAuthedUidRef.current = firebaseUser.uid;
        setUserProfile(profile);
        setUser(firebaseUser);
        setActiveSubjectId(null);
        setIsSubjectHubOpen(false);
        setActivePart(null);
        setSubjectNavHistory([]);
        setConfirmExitToSubjectHub(false);
        setChatOpen(false);
        setChatMounted(false);
        setDailyPopoverOpen(false);
        setUpdateModalOpen(false);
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
        if (!active) return;
        console.error('[Auth] Failed to load cloud profile:', err);
        const fallbackName =
          firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Bạn học V-SAT';
        lastAuthedUidRef.current = firebaseUser.uid;
        setUserProfile({
          displayName: fallbackName,
          username: firebaseUser.email?.split('@')[0] || '',
          avatar: DEFAULT_AVATAR_ID,
          isAdmin: false,
        });
        setUser(firebaseUser);
        reloadSubjectStateFromStorage(DEFAULT_SUBJECT_ID);
        isHydratedRef.current = true;
      } finally {
        if (active) {
          setAuthLoading(false);
        }
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [reloadSubjectStateFromStorage, showToast]);

  // Canonicalize persisted wrongIds & db once the subject exam catalog finishes loading
  useEffect(() => {
    if (!isSubjectCatalogLoaded(effectiveSubjectId)) return;
    setWrongIds(loadWrongIds(effectiveSubjectId));
    setDb(loadDatabase(effectiveSubjectId));
  }, [examDataBySubject, effectiveSubjectId]);

  // Real-time background study timer (batched every 10s on active study/exam views to avoid 1Hz full-App re-renders)
  const isActiveStudyView =
    isInSubject && (isSoloPart || isMockTab || isDailyTab || isWrongTab);
  useEffect(() => {
    if (!user || !isActiveStudyView || isMaintenanceBlocked) return undefined;
    let lastFlushAt = Date.now();

    const flushElapsed = () => {
      const now = Date.now();
      const delta = Math.floor((now - lastFlushAt) / 1000);
      if (delta <= 0) return;
      lastFlushAt += delta * 1000;
      const today = getLocalDateKey();
      setDailyStudy((prev) =>
        prev.date !== today
          ? { date: today, seconds: delta }
          : { date: today, seconds: prev.seconds + delta }
      );
      setTotalStudySeconds((prev) => prev + delta);
      studySyncCounterRef.current += delta;
      if (studySyncCounterRef.current >= 20) {
        studySyncCounterRef.current = 0;
        scheduleCloudSync();
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        flushElapsed();
      }
    };

    const timer = window.setInterval(flushElapsed, 10000);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVisibility);
      flushElapsed();
    };
  }, [user, isActiveStudyView, isMaintenanceBlocked, scheduleCloudSync]);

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
    proctoredHistory,
    studyStreak,
    subjectAccuracy,
    partAccuracy,
    lifetimeExercisesCount,
    lifetimeVocabCount,
    lifetimePvCount,
    soundEnabled,
    assistantEnabled,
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

  const handleToggleAssistant = useCallback(() => {
    setAssistantEnabled((prev) => {
      const next = !prev;
      saveAssistantEnabled(next);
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
    async ({ displayName, avatar, currentPassword = '', newPassword = '', password = '' }) => {
      const cleanDisplayName = String(displayName || '').trim();
      if (!cleanDisplayName) {
        const msg = 'Tên hiển thị không được để trống.';
        showToast('error', msg);
        return { ok: false, error: msg };
      }

      const targetPassword = String(newPassword || password || '');
      const isPasswordChanged = targetPassword.length > 0;

      if (isPasswordChanged) {
        if (targetPassword.length < 6) {
          const msg = 'Mật khẩu mới phải có ít nhất 6 ký tự.';
          showToast('error', msg);
          return { ok: false, error: msg };
        }

        if (userRef.current) {
          try {
            if (currentPassword && userRef.current.email) {
              const credential = EmailAuthProvider.credential(
                userRef.current.email,
                currentPassword
              );
              await reauthenticateWithCredential(userRef.current, credential);
            }
            await updatePassword(userRef.current, targetPassword);
          } catch (err) {
            const msg = mapPasswordUpdateError(err);
            showToast('error', msg);
            return { ok: false, error: msg };
          }
        }
      }

      const { password: _removedPassword, ...restProfile } = userProfileRef.current || {};
      const nextProfile = {
        ...restProfile,
        displayName: cleanDisplayName,
        avatar: avatar || DEFAULT_AVATAR_ID,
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

      const activeDailyItems = dailyBankBySubject[effectiveSubjectId]?.items || [];

      setDailyTask(nextTask);
      saveDailyTask(nextTask, effectiveSubjectId);

      if (!exists) {
        markDailyItemsLearned(dailyTask.type, [itemId], effectiveSubjectId);
        setDailyStats(getDailyBankStats(effectiveSubjectId, activeDailyItems));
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
          setDailyStats(getDailyBankStats(effectiveSubjectId, activeDailyItems));
          if (isPrimary) {
            setLifetimeVocabCount((prev) => Math.max(0, prev - 1));
          } else {
            setLifetimePvCount((prev) => Math.max(0, prev - 1));
          }
        }
      }

      if (nextCheckedIds.length >= nextTask.items.length) {
        markDailyItemsLearned(
          nextTask.type,
          nextTask.items.map((item) => item.id),
          effectiveSubjectId
        );
        setDailyStats(getDailyBankStats(effectiveSubjectId, activeDailyItems));
        playDailyCompleteSound(soundEnabled);
        launchConfetti({ intensity: 'high' });
        setIsDailyCompleting(true);
        if (dailyClearTimerRef.current) clearTimeout(dailyClearTimerRef.current);
        dailyClearTimerRef.current = setTimeout(() => {
          setIsDailyCompleting(false);
          dailyClearTimerRef.current = null;
        }, 1200);
      }
    },
    [dailyTask, isDailyCompleting, effectiveSubjectId, activeSubject, soundEnabled, dailyBankBySubject]
  );

  const activePartsList = useMemo(() => {
    const pm = activeSubject.partMeta || {};
    const mockMinutes = getSubjectMockDurationMinutes(activeSubject);
    return PARTS.filter((p) => activeSubject.hasDailyTask || p.key !== 'daily').map((p) => {
      if (p.key === 'mock') {
        const meta = pm.mock;
        return {
          ...p,
          label: `Tự luyện (${mockMinutes}p)`,
          subtitle:
            meta?.subtitle ||
            `Tự luyện ${activeSubject.mockQuestionCount || 25} câu • ${mockMinutes} phút • 150đ`,
        };
      }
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
  const mockStats = useMemo(() => getMockStats(mockHistory), [mockHistory]);
  const isExamLocked = !isAnyHubView && isMockTab && mockStatus === 'running';
  const hasActiveWrongExercise = useMemo(() => {
    if (!Array.isArray(wrongIds) || wrongIds.length === 0) return false;
    const hasCatalog = Boolean(activeBank);
    return (
      hasCatalog &&
      wrongIds.some((code) => Boolean(findExerciseByCode(code, effectiveSubjectId)))
    );
  }, [wrongIds, effectiveSubjectId, activeBank]);
  const isPracticeMode =
    isInSubject && (isSoloPart || isMockTab || (isWrongTab && hasActiveWrongExercise));
  const showMobileBottomBar =
    isInSubject &&
    (BOTTOM_NAV_VIEWS.has(currentView) || (currentView === 'wrong' && !hasActiveWrongExercise));

  const currentState = isSoloPart ? partStates[activePart] : null;
  const currentItem = currentState?.item || null;

  const isCompletedCurrent = Boolean(
    isSoloPart && currentItem?.code && db.completedCodes.includes(currentItem.code)
  );
  const isSavedCurrent = Boolean(
    isSoloPart &&
      currentItem?.code &&
      db.savedCodes.some(
        (c) => normalizeExerciseCode(c) === normalizeExerciseCode(currentItem.code)
      )
  );

  const { answered: answeredCount, total: totalSubQuestions } = useMemo(
    () =>
      isSoloPart
        ? countAnswered(activePart, currentItem, currentState?.answers)
        : { answered: 0, total: 0 },
    [isSoloPart, activePart, currentItem, currentState?.answers]
  );

  const handleRecordStreakActivity = useCallback(() => {
    const res = recordAndSaveStreakActivity(new Date());
    setStudyStreak(res.streak);
    if (res.justUnlocked) {
      showToast('success', 'Đã mở khóa Kim cương Streak — Chuỗi 3 ngày liên tiếp!');
    } else if (res.tierUpgraded && res.nextTier) {
      showToast(
        'success',
        `Thăng hạng Kim cương Streak: ${res.nextTier.name} (${res.streak.currentStreak} ngày)!`
      );
    }
  }, [showToast]);

  const handleSubmitMock = useCallback(
    async (isAuto = false) => {
      if (!mockExam || isSubmittingMockRef.current) return;
      const reqSubjectId = effectiveSubjectId;
      const reqAttempt = mockAttempt;
      const reqExamId = mockExam.id;
      mockEndAtRef.current = null;
      isSubmittingMockRef.current = true;
      setIsSubmittingMock(true);

      try {
        let essayGradeResult = null;
        if (mockExam.subjectId === 'literature' && mockExam.part4Item) {
          essayGradeResult = await gradeEssay({
            prompt: mockExam.part4Item.prompt || '',
            rubric: mockExam.part4Item.rubric,
            keywords: mockExam.part4Item.keywords || [],
            outlineHint: mockExam.part4Item.outlineHint || '',
            essayText: mockAnswers?.part4?.text || '',
            onStatusChange: setMockEssayGradingStatus,
          });
        }

        if (
          activeSubjectRef.current !== reqSubjectId ||
          mockAttemptRef.current !== reqAttempt ||
          mockExamIdRef.current !== reqExamId ||
          mockStatusRef.current !== 'running'
        ) {
          return;
        }

        const graded = gradeMockExam(mockExam, mockAnswers, { essayGradeResult });
        setMockResult(graded);
        setMockAutoSubmitted(Boolean(isAuto));
        setMockStatus('submitted');
        if (recordedMockAttemptRef.current !== mockAttempt) {
          recordedMockAttemptRef.current = mockAttempt;
          const totalDur =
            mockExam.durationSeconds ||
            activeSubject?.mockDurationSeconds ||
            (mockExam.subjectId === 'literature'
              ? LITERATURE_MOCK_DURATION_SECONDS
              : MOCK_DURATION_SECONDS);
          const timeSpent = Math.max(1, totalDur - Math.max(0, mockSecondsLeftRef.current));
          setMockHistory((prev) =>
            recordMockAttempt(graded.totalScore, prev, {
              maxScore: graded.maxScore || 150,
              autoSubmitted: Boolean(isAuto),
              subjectId: effectiveSubjectId,
              examId: mockExam.sourceExamId || '',
              examCode: mockExam.sourceExamCode || '',
              examTitle: mockExam.sourceExamTitle || '',
              timeSpent,
              durationSeconds: totalDur,
              userAnswers: mockAnswers,
              essayGradeResult: mockExam.subjectId === 'literature' ? graded.part4Grade : null,
            })
          );
          handleRecordStreakActivity();
          setHistoryRevision((r) => r + 1);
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
          } else if (Array.isArray(graded.part2ClusterGrades)) {
            graded.part2ClusterGrades.forEach((cg, idx) => {
              const c = cg?.correct || 0;
              const t = cg?.total || 0;
              p2Correct += c;
              p2Total += t;
              mockCorrect += c;
              mockTotal += t;
              if (t > 0 && c < t && mockExam.part2Clusters?.[idx]?.code) {
                missedCodes.push(mockExam.part2Clusters[idx].code);
              }
            });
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
            if (mockExam.subjectId === 'literature') {
              p4Correct = graded.part4Grade.totalScore || 0;
              p4Total = graded.part4Grade.maxScore || 30;
            } else {
              p4Correct = graded.part4Grade.correct || 0;
              p4Total = graded.part4Grade.total || 0;
              if (p4Total > 0 && p4Correct < p4Total && mockExam.part4Item?.code) {
                missedCodes.push(mockExam.part4Item.code);
              }
            }
            mockCorrect += p4Correct;
            mockTotal += p4Total;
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
      } catch (err) {
        console.error('[MockSubmit] Failed to submit mock exam:', err);
        showToast('error', 'Có lỗi xảy ra khi nộp bài. Vui lòng thử lại.');
      } finally {
        isSubmittingMockRef.current = false;
        setIsSubmittingMock(false);
        setMockEssayGradingStatus('');
      }
    },
    [mockExam, mockAnswers, mockAttempt, effectiveSubjectId, soundEnabled, showToast]
  );

  const handleRetryAiMockEssay = useCallback(async () => {
    if (
      !mockExam ||
      mockExam.subjectId !== 'literature' ||
      !mockExam.part4Item ||
      mockStatus !== 'submitted' ||
      isRetryingMockEssay
    ) {
      return;
    }

    const reqSubjectId = effectiveSubjectId;
    const reqAttempt = mockAttempt;
    const reqExamId = mockExam.id;
    setIsRetryingMockEssay(true);
    setMockEssayGradingStatus('grading');
    try {
      const essayGradeResult = await gradeEssay({
        prompt: mockExam.part4Item.prompt || '',
        rubric: mockExam.part4Item.rubric,
        keywords: mockExam.part4Item.keywords || [],
        outlineHint: mockExam.part4Item.outlineHint || '',
        essayText: mockAnswers?.part4?.text || '',
        onStatusChange: setMockEssayGradingStatus,
      });

      if (
        activeSubjectRef.current !== reqSubjectId ||
        mockAttemptRef.current !== reqAttempt ||
        mockExamIdRef.current !== reqExamId ||
        mockStatusRef.current !== 'submitted'
      ) {
        return;
      }

      const updatedGraded = gradeMockExam(mockExam, mockAnswers, { essayGradeResult });
      setMockResult(updatedGraded);
      if (recordedMockAttemptRef.current === mockAttempt) {
        setMockHistory((prev) =>
          updateLatestMockAttemptScore(updatedGraded.totalScore, prev, effectiveSubjectId, {
            essayGradeResult: updatedGraded.part4Grade,
          })
        );
        setHistoryRevision((r) => r + 1);
      }

      if (essayGradeResult?.gradingSource === 'ai') {
        if (updatedGraded.totalScore >= (updatedGraded.maxScore || 150) / 2) {
          playDailyCompleteSound(soundEnabled);
        } else {
          playWrongSound(soundEnabled);
        }
        showToast('success', 'Giám khảo AI đã chấm lại Câu 21 và cập nhật tổng điểm!');
      } else {
        showToast(
          'error',
          essayGradeResult?.fallbackReasonVi || 'Vẫn chưa kết nối được giám khảo AI, vui lòng thử lại sau.'
        );
      }
    } finally {
      setIsRetryingMockEssay(false);
      setMockEssayGradingStatus('');
    }
  }, [
    mockExam,
    mockAnswers,
    mockStatus,
    mockAttempt,
    isRetryingMockEssay,
    effectiveSubjectId,
    soundEnabled,
    showToast,
  ]);

  useEffect(() => {
    if (mockStatus !== 'running' || isSubmittingMock || isMaintenanceBlocked) {
      mockEndAtRef.current = null;
      return undefined;
    }

    if (!mockEndAtRef.current) {
      mockEndAtRef.current = Date.now() + Math.max(0, mockSecondsLeftRef.current) * 1000;
    }

    const syncRemaining = () => {
      if (!mockEndAtRef.current) return;
      const next = Math.max(0, Math.ceil((mockEndAtRef.current - Date.now()) / 1000));
      setMockSecondsLeft((prev) => (prev === next ? prev : next));
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        syncRemaining();
      }
    };

    syncRemaining();
    const timer = window.setInterval(syncRemaining, 500);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [mockStatus, isSubmittingMock, isMaintenanceBlocked]);

  useEffect(() => {
    if (
      mockStatus === 'running' &&
      mockSecondsLeft === 0 &&
      !isMaintenanceBlocked &&
      autoSubmittedAttemptRef.current !== mockAttempt
    ) {
      autoSubmittedAttemptRef.current = mockAttempt;
      handleSubmitMock(true);
    }
  }, [mockStatus, mockSecondsLeft, isMaintenanceBlocked, mockAttempt, handleSubmitMock]);

  useEffect(() => {
    if (activePart !== 'mock' && isExamStarted) {
      setIsExamStarted(false);
    }
  }, [activePart, isExamStarted]);

  const startMockWithExam = (newExam) => {
    if (!newExam) {
      showToast('error', `Hiện chưa có đề thi cho môn ${activeSubject.name}.`);
      return;
    }
    const duration =
      newExam.durationSeconds ||
      activeSubject?.mockDurationSeconds ||
      (effectiveSubjectId === 'literature' ? LITERATURE_MOCK_DURATION_SECONDS : MOCK_DURATION_SECONDS);

    mockEndAtRef.current = Date.now() + duration * 1000;
    setMockExam(newExam);
    setMockAttempt((a) => a + 1);
    setMockAnswers(createEmptyMockAnswers(effectiveSubjectId, newExam));
    setMockSecondsLeft(duration);
    setMockResult(null);
    setMockAutoSubmitted(false);
    setMockStatus('running');
    setIsExamStarted(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartNewMock = (options = {}) => {
    const newExam = pickFullMockExam(
      activeSubjectExams,
      selectedMockExamId || null,
      mockExam,
      activeSubject,
      {
        onlyUnattempted: Boolean(options?.onlyUnattempted),
        history: mockHistory,
      }
    );
    startMockWithExam(newExam);
  };

  const handleStartRandomNewMock = () => {
    setSelectedMockExamId('');
    const newExam = pickFullMockExam(activeSubjectExams, null, mockExam, activeSubject);
    startMockWithExam(newExam);
  };

  const handleRetrySameMock = () => {
    if (!mockExam) return;
    const isLit = mockExam.subjectId === 'literature';
    const duration =
      mockExam.durationSeconds ||
      activeSubject?.mockDurationSeconds ||
      (isLit ? LITERATURE_MOCK_DURATION_SECONDS : MOCK_DURATION_SECONDS);
    mockEndAtRef.current = Date.now() + duration * 1000;
    setMockAttempt((a) => a + 1);
    setMockAnswers(createEmptyMockAnswers(mockExam.subjectId || (isLit ? 'literature' : 'english'), mockExam));
    setMockSecondsLeft(duration);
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
        showToast('error', 'Không thể đổi môn khi đang trong giờ tự luyện đề!');
        return;
      }

      const nextSubject = getSubjectById(nextSubjectId);
      if (nextSubject?.locked) {
        return;
      }
      const nextDb = loadDatabase(nextSubject.id);

      loadedSubjectRef.current = nextSubject.id;
      soloGradingTokenRef.current += 1;
      mockEndAtRef.current = null;
      if (dailyClearTimerRef.current) {
        clearTimeout(dailyClearTimerRef.current);
        dailyClearTimerRef.current = null;
      }
      setIsGradingEssay(false);
      setEssayGradingStatus('');
      setIsRetryingMockEssay(false);
      setMockEssayGradingStatus('');
      setChatOpen(false);
      setChatRequest(null);
      setDailyPopoverOpen(false);
      setIsExamStarted(false);
      setMockStatus('idle');
      setMockExam(null);
      setMockResult(null);
      setMockAutoSubmitted(false);
      setMockAnswers(createEmptyMockAnswers());
      setMockSecondsLeft(nextSubject.mockDurationSeconds || MOCK_DURATION_SECONDS);
      setSelectedMockExamId('');
      setSubjectNavHistory([]);

      const bankItems = dailyBankBySubject[nextSubject.id]?.items || [];
      const nextDailyStats = getDailyBankStats(nextSubject.id, bankItems);
      const bankForSubject = examDataBySubject[nextSubject.id]?.practice || EMPTY_PRACTICE_BANK;
      setDb(nextDb);
      setPartStates(createInitialPartState(bankForSubject));
      if (dailyLoadedBySubject[nextSubject.id]) {
        const nextTask = nextSubject.hasDailyTask
          ? buildDailyTaskForDate(bankItems, nextSubject, {
              dateKey: getLocalDateKey(),
              previousTask: loadDailyTask(nextSubject.id),
            })
          : null;
        setDailyTask(nextTask);
      } else {
        setDailyTask(null);
      }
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

      setActivePart(openSubjectHub ? null : 'part1');
      setSubjectSettingsSubView('main');
      setConfirmExitToSubjectHub(false);
      setActiveSubjectId(nextSubject.id);
      setIsSubjectHubOpen(Boolean(openSubjectHub));
      setShowVsatInfo(false);
      setShowHistoryView(false);
      setHistoryReviewState(null);
      setHubSettingsView(null);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [isExamLocked, examDataBySubject, dailyBankBySubject, dailyLoadedBySubject, showToast]
  );

  const handleOpenHub = useCallback(() => {
    if (isExamLocked) {
      playLockThudSound();
      showToast('error', 'Không thể rời phòng thi khi đang làm bài!');
      return;
    }
    setDailyPopoverOpen(false);
    setChatOpen(false);
    setChatMounted(false);
    setChatRequest(null);
    soloGradingTokenRef.current += 1;
    mockEndAtRef.current = null;
    setIsGradingEssay(false);
    setEssayGradingStatus('');
    setIsRetryingMockEssay(false);
    setMockEssayGradingStatus('');
    setSubjectNavHistory([]);
    setConfirmExitToSubjectHub(false);
    setSubjectSettingsSubView('main');
    setIsExamStarted(false);
    if (mockStatus === 'submitted') {
      setMockStatus('idle');
    }
    setIsSubjectHubOpen(false);
    setActivePart(null);
    setActiveSubjectId(null);
    setShowVsatInfo(false);
    setShowHistoryView(false);
    setHistoryReviewState(null);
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
      setChatRequest(null);
      soloGradingTokenRef.current += 1;
      mockEndAtRef.current = null;
      setIsGradingEssay(false);
      setEssayGradingStatus('');
      setIsRetryingMockEssay(false);
      setMockEssayGradingStatus('');
      setSubjectNavHistory([]);
      setConfirmExitToSubjectHub(false);
      setSubjectSettingsSubView('main');
      setIsExamStarted(false);
      if (mockStatus === 'submitted') {
        setMockStatus('idle');
      }
      setIsSubjectHubOpen(false);
      setActivePart(null);
      setActiveSubjectId(null);
      setShowVsatInfo(false);
      setShowHistoryView(false);
      setHistoryReviewState(null);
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
    setConfirmExitToSubjectHub(false);
    setIsExamStarted(false);
    if (mockStatus === 'submitted') {
      setMockStatus('idle');
    }
    setSubjectNavHistory([]);
    setSubjectSettingsSubView('main');
    setActivePart(null);
    setIsSubjectHubOpen(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [isExamLocked, mockStatus]);

  const handleConfirmExitToSubjectHub = useCallback(() => {
    soloGradingTokenRef.current += 1;
    mockEndAtRef.current = null;
    setIsGradingEssay(false);
    setEssayGradingStatus('');
    setIsRetryingMockEssay(false);
    setMockEssayGradingStatus('');
    setConfirmExitToSubjectHub(false);
    setDailyPopoverOpen(false);
    setIsExamStarted(false);
    setMockStatus('idle');
    setSubjectNavHistory([]);
    setSubjectSettingsSubView('main');
    setActivePart(null);
    setIsSubjectHubOpen(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const pushSubjectHistory = useCallback(
    (entry) => {
      if (!entry) return;
      const normalized = entry.isSubjectHub
        ? { isSubjectHub: true, part: null }
        : isValidSubjectPart(entry.part, activeSubject)
          ? { isSubjectHub: false, part: entry.part }
          : null;
      if (!normalized) return;
      setSubjectNavHistory((prev) => {
        const last = prev[prev.length - 1];
        if (last && last.isSubjectHub === normalized.isSubjectHub && last.part === normalized.part) {
          return prev;
        }
        const next = [...prev, normalized];
        return next.length > 20 ? next.slice(next.length - 20) : next;
      });
    },
    [activeSubject]
  );

  const handleSelectPart = useCallback(
    (key) => {
      if (isExamLocked && key !== 'mock') {
        playLockThudSound();
        showToast('error', 'Không thể rời phòng thi khi đang làm bài!');
        return;
      }
      if (!isValidSubjectPart(key, activeSubject)) {
        return;
      }
      setDailyPopoverOpen(false);
      setConfirmExitToSubjectHub(false);
      if (isInSubject && (isSubjectHubView || currentView !== key)) {
        pushSubjectHistory(
          isSubjectHubView
            ? { isSubjectHub: true, part: null }
            : { isSubjectHub: false, part: currentView }
        );
      }
      if (key !== 'mock') {
        setIsExamStarted(false);
        if (mockStatus === 'submitted') {
          setMockStatus('idle');
        }
      }
      if (key === 'settings') {
        setChatOpen(false);
        setChatRequest(null);
        setSubjectSettingsSubView('main');
        setSubjectSettingsNonce((n) => n + 1);
      }
      setActivePart(key);
      setIsSubjectHubOpen(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [
      isExamLocked,
      showToast,
      activeSubject,
      isInSubject,
      isSubjectHubView,
      currentView,
      mockStatus,
      pushSubjectHistory,
    ]
  );

  const handleOpenAccountView = useCallback(() => {
    setDailyPopoverOpen(false);
    setConfirmExitToSubjectHub(false);
    if (isInSubject && (isSubjectHubView || currentView !== 'settings')) {
      pushSubjectHistory(
        isSubjectHubView
          ? { isSubjectHub: true, part: null }
          : { isSubjectHub: false, part: currentView }
      );
    }
    setChatOpen(false);
    setSubjectSettingsSubView('account');
    setSubjectSettingsNonce((n) => n + 1);
    setActivePart('settings');
    setIsSubjectHubOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [isInSubject, isSubjectHubView, currentView, pushSubjectHistory]);

  const handleGoBack = useCallback(() => {
    if (isExamLocked) {
      playLockThudSound();
      setConfirmExitToSubjectHub(true);
      return;
    }
    setDailyPopoverOpen(false);
    setConfirmExitToSubjectHub(false);
    setIsExamStarted(false);
    if (mockStatus === 'submitted') {
      setMockStatus('idle');
    }

    let nextHistory = [...subjectNavHistory];
    let targetEntry = null;
    while (nextHistory.length > 0) {
      const candidate = nextHistory.pop();
      if (!candidate) continue;
      if (candidate.isSubjectHub) {
        if (!isSubjectHubView) {
          targetEntry = { isSubjectHub: true, part: null };
          break;
        }
        continue;
      }
      if (isValidSubjectPart(candidate.part, activeSubject) && candidate.part !== currentView) {
        targetEntry = { isSubjectHub: false, part: candidate.part };
        break;
      }
    }

    setSubjectNavHistory(nextHistory);

    if (!targetEntry || targetEntry.isSubjectHub) {
      setIsSubjectHubOpen(true);
      setActivePart(null);
      setSubjectSettingsSubView('main');
    } else {
      setIsSubjectHubOpen(false);
      setActivePart(targetEntry.part);
      if (targetEntry.part === 'settings') {
        setChatOpen(false);
        setSubjectSettingsSubView('main');
        setSubjectSettingsNonce((n) => n + 1);
      }
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [isExamLocked, mockStatus, subjectNavHistory, isSubjectHubView, activeSubject, currentView]);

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

  const handleReveal = useCallback(async () => {
    if (!currentItem || !isSoloPart || currentState?.isRevealed || isGradingEssay) return;

    if (activePart === 'part4' && currentItem?.type === 'essay') {
      const reqToken = ++soloGradingTokenRef.current;
      const reqSubjectId = effectiveSubjectId;
      const reqCode = currentItem.code;
      setIsGradingEssay(true);
      setEssayGradingStatus('grading');
      try {
        const essayRes = await gradeEssay({
          prompt: currentItem.prompt || '',
          rubric: currentItem.rubric,
          keywords: currentItem.keywords || [],
          outlineHint: currentItem.outlineHint || '',
          essayText: currentState?.answers?.text || '',
          onStatusChange: setEssayGradingStatus,
        });
        if (soloGradingTokenRef.current !== reqToken || activeSubjectRef.current !== reqSubjectId) {
          return;
        }
        const result = {
          ...essayRes,
          correct: essayRes.totalScore,
          total: essayRes.maxScore || 30,
        };
        setDb((prevDb) => markCodeCompleted(reqCode, prevDb, reqSubjectId));
        setLifetimeExercisesCount((prev) => prev + 1);
        handleRecordStreakActivity();
        setSubjectAccuracy((prev) =>
          recordSubjectAccuracy(result.correct, result.total, prev, reqSubjectId)
        );
        setPartAccuracy((prev) =>
          recordPartAccuracy('part4', result.correct, result.total, prev, reqSubjectId)
        );
        if (result.totalScore >= 15) {
          playCorrectSound(soundEnabled);
        } else {
          playWrongSound(soundEnabled);
        }
        setPartStates((prev) => ({
          ...prev,
          part4: {
            ...prev.part4,
            isRevealed: true,
            gradeResult: result,
          },
        }));
      } finally {
        if (soloGradingTokenRef.current === reqToken) {
          setIsGradingEssay(false);
          setEssayGradingStatus('');
        }
      }
      return;
    }

    let result = null;
    if (activePart === 'part1') result = gradePart1(currentItem, currentState.answers);
    else if (activePart === 'part2') result = gradePart2(currentItem, currentState.answers);
    else if (activePart === 'part3') result = gradePart3(currentItem, currentState.answers);
    else if (activePart === 'part4') result = gradePart4(currentItem, currentState.answers);

    setDb((prevDb) => markCodeCompleted(currentItem.code, prevDb, effectiveSubjectId));
    setLifetimeExercisesCount((prev) => prev + 1);
    handleRecordStreakActivity();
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
  }, [currentItem, isSoloPart, currentState, activePart, effectiveSubjectId, soundEnabled, isGradingEssay]);

  const handleRetryAiEssay = useCallback(async () => {
    if (
      !currentItem ||
      !isSoloPart ||
      activePart !== 'part4' ||
      currentItem?.type !== 'essay' ||
      !currentState?.isRevealed ||
      isGradingEssay
    ) {
      return;
    }

    const reqToken = ++soloGradingTokenRef.current;
    const reqSubjectId = effectiveSubjectId;
    setIsGradingEssay(true);
    setEssayGradingStatus('grading');
    try {
      const essayRes = await gradeEssay({
        prompt: currentItem.prompt || '',
        rubric: currentItem.rubric,
        keywords: currentItem.keywords || [],
        outlineHint: currentItem.outlineHint || '',
        essayText: currentState?.answers?.text || '',
        onStatusChange: setEssayGradingStatus,
      });
      if (soloGradingTokenRef.current !== reqToken || activeSubjectRef.current !== reqSubjectId) {
        return;
      }
      const result = {
        ...essayRes,
        correct: essayRes.totalScore,
        total: essayRes.maxScore || 30,
      };
      setPartStates((prev) => ({
        ...prev,
        part4: {
          ...prev.part4,
          isRevealed: true,
          gradeResult: result,
        },
      }));
      if (essayRes?.gradingSource === 'ai') {
        if (result.totalScore >= 15) {
          playCorrectSound(soundEnabled);
        } else {
          playWrongSound(soundEnabled);
        }
        showToast('success', 'Giám khảo AI đã chấm lại bài thành công!');
      } else {
        showToast(
          'error',
          essayRes?.fallbackReasonVi || 'Vẫn chưa kết nối được giám khảo AI, vui lòng thử lại sau.'
        );
      }
    } finally {
      if (soloGradingTokenRef.current === reqToken) {
        setIsGradingEssay(false);
        setEssayGradingStatus('');
      }
    }
  }, [currentItem, isSoloPart, activePart, currentState, isGradingEssay, effectiveSubjectId, soundEnabled, showToast]);

  const handleRevealWrong = useCallback(
    (entry, result) => {
      if (!entry || !result) return;
      setDb((prevDb) => markCodeCompleted(entry.code, prevDb, effectiveSubjectId));
      setLifetimeExercisesCount((prev) => prev + 1);
      handleRecordStreakActivity();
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
    if (!isSoloPart || isGradingEssay) return;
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
    if (!isSoloPart || isGradingEssay) return;
    const nextItem = pickRandomExercise(activeBank[activePart], currentItem?.code ?? null);

    setPartStates((prev) => ({
      ...prev,
      [activePart]: {
        item: nextItem,
        answers: {},
        isRevealed: false,
        gradeResult: null,
      },
    }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [isSoloPart, isGradingEssay, activePart, activeBank, currentItem?.code]);

  // High-speed keyboard shortcuts for Solo Part 1–4 on Laptop/PC
  useEffect(() => {
    if (
      isAnyHubView ||
      !isSoloPart ||
      !currentItem ||
      isGradingEssay ||
      isMaintenanceBlocked ||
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
        e.preventDefault();
        handleRollNew();
        return;
      }

      if (e.key === 'Enter') {
        if (!currentState?.isRevealed && currentItem?.type !== 'essay') {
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
    isGradingEssay,
    isMaintenanceBlocked,
    chatOpen,
    dailyPopoverOpen,
    confirmExitToSubjectHub,
    currentState,
    activePart,
    handleRollNew,
    handleReveal,
  ]);

  const handleToggleSave = (code, itemOverride = null, partKeyOverride = null) => {
    const resolvedItem = itemOverride || (currentItem?.code === code ? currentItem : null);
    const resolvedPartKey = partKeyOverride || (isSoloPart ? activePart : null);
    const normCode = normalizeExerciseCode(code);
    const wasSaved = db.savedCodes.some((c) => normalizeExerciseCode(c) === normCode);

    setDb((prevDb) =>
      toggleSavedCode(
        code,
        prevDb,
        effectiveSubjectId,
        resolvedItem ? { item: resolvedItem, partKey: resolvedPartKey } : null
      )
    );
    showToast(
      'success',
      wasSaved ? 'Đã bỏ lưu câu hỏi.' : 'Đã lưu câu hỏi vào mục Đã lưu!'
    );
  };

  const handleRemoveSaved = (code) => {
    setDb((prevDb) => removeSavedCode(code, prevDb, effectiveSubjectId));
    showToast('success', 'Đã bỏ lưu câu hỏi.');
  };

  const handleOpenSavedExercise = (rawCode) => {
    const found = findExerciseByCode(rawCode, effectiveSubjectId);
    let targetItem = found?.item || null;
    let targetPartKey = found?.partKey || null;

    if (!targetItem) {
      const norm = normalizeExerciseCode(rawCode);
      const savedItems = db?.savedItems || {};
      const snapshot =
        savedItems[rawCode] ||
        Object.values(savedItems).find((s) => normalizeExerciseCode(s?.code) === norm);
      if (snapshot?.item) {
        targetItem = snapshot.item;
        targetPartKey = snapshot.partKey || 'part1';
      }
    }

    if (!targetItem || !targetPartKey) return;

    if (isInSubject && (isSubjectHubView || currentView !== targetPartKey)) {
      pushSubjectHistory(
        isSubjectHubView
          ? { isSubjectHub: true, part: null }
          : { isSubjectHub: false, part: currentView }
      );
    }
    setIsSubjectHubOpen(false);
    setPartStates((prev) => ({
      ...prev,
      [targetPartKey]: {
        item: targetItem,
        answers: {},
        isRevealed: false,
        gradeResult: null,
      },
    }));
    setActivePart(targetPartKey);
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

    if (userRef.current?.uid) {
      if (isHydratedRef.current) {
        await saveUserCloudData(userRef.current.uid, userProfileRef.current);
      }
      await markUserOffline(userRef.current.uid);
    }

    try {
      await signOut(auth);
    } catch (err) {
      if (!force) {
        showToast('error', err?.message || 'Không thể đăng xuất. Vui lòng thử lại.');
        return;
      }
    }

    isHydratedRef.current = false;
    soloGradingTokenRef.current += 1;
    mockEndAtRef.current = null;
    if (dailyClearTimerRef.current) {
      clearTimeout(dailyClearTimerRef.current);
      dailyClearTimerRef.current = null;
    }
    setIsGradingEssay(false);
    setEssayGradingStatus('');
    setIsRetryingMockEssay(false);
    setMockEssayGradingStatus('');
    clearAllVsatLocalStorage();
    reloadSubjectStateFromStorage(DEFAULT_SUBJECT_ID);
    setSelectedMockExamId('');
    setMockAnswers(createEmptyMockAnswers());
    setMockSecondsLeft(MOCK_DURATION_SECONDS);
    setMockAutoSubmitted(false);
    setActiveSubjectId(null);
    setIsSubjectHubOpen(false);
    setShowVsatInfo(false);
    setShowHistoryView(false);
    setHistoryReviewState(null);
    setProctoredHistory([]);
    setStudyStreak(createEmptyStreak());
    setHistoryRevision((r) => r + 1);
    setHubSettingsView(null);
    setActivePart(null);
    setSubjectSettingsSubView('main');
    setConfirmExitToSubjectHub(false);
    setChatOpen(false);
    setChatMounted(false);
    setChatRequest(null);
    setDailyPopoverOpen(false);
    setUpdateModalOpen(false);
    setSubjectNavHistory([]);
    setIsExamStarted(false);
    setMockStatus('idle');
    setMockExam(null);
    setMockResult(null);
    setShowOnboarding(false);
    setIsActivatingTransition(false);
    setProctoredModalOpen(false);
    setProctoredSession(null);
  }, [isExamLocked, reloadSubjectStateFromStorage, showToast]);

  const handleStartProctoredSession = useCallback((subjectIds) => {
    if (!Array.isArray(subjectIds) || subjectIds.length === 0) return;
    // Trigger Fullscreen synchronously inside user click gesture (safe fallback on iOS Safari)
    try {
      const el = document.documentElement;
      if (typeof el?.requestFullscreen === 'function') {
        el.requestFullscreen().catch(() => {});
      } else if (typeof el?.webkitRequestFullscreen === 'function') {
        el.webkitRequestFullscreen();
      }
    } catch {
      // Fallback cleanly on unsupported browsers
    }
    setProctoredModalOpen(false);
    setHistoryReviewState(null);
    setChatOpen(false);
    setDailyPopoverOpen(false);
    setProctoredSession({
      id: `proctored-${Date.now()}-${Math.floor(Math.random() * 1e5).toString(36)}`,
      subjectIds,
    });
  }, []);

  const handleProctoredSessionCompleted = useCallback((completedList, meta = {}) => {
    if (!Array.isArray(completedList) || completedList.length === 0) return;
    const subjectsPayload = completedList.map((item) => ({
      subjectId: item?.subjectConfig?.id || item?.exam?.subjectId || 'english',
      assembledCode: item?.exam?.assembledCode || item?.exam?.sourceExamCode || '',
      assemblyRecipe: item?.exam?.assemblyRecipe || null,
      score: Number(item?.result?.totalScore) || 0,
      maxScore: Number(item?.result?.maxScore) || 150,
      timeSpent: Math.max(0, Math.round(Number(item?.elapsedSeconds) || 0)),
      durationSeconds: Number(item?.exam?.durationSeconds) || 3600,
      autoSubmitted: Boolean(item?.autoSubmitted),
      submittedAt: item?.submittedAt || new Date().toISOString(),
      userAnswers: item?.answers || {},
      essayGradeResult:
        item?.subjectConfig?.id === 'literature' ? item?.result?.part4Grade || null : null,
    }));

    const totalScore =
      Math.round(subjectsPayload.reduce((sum, s) => sum + s.score, 0) * 10) / 10;
    const maxScore = subjectsPayload.reduce((sum, s) => sum + s.maxScore, 0);
    const totalTimeSpent = subjectsPayload.reduce((sum, s) => sum + s.timeSpent, 0);

    setProctoredHistory((prev) =>
      recordProctoredSession(
        {
          id: meta?.sessionId || `proctored-${Date.now()}`,
          status: 'completed',
          completedAt: new Date().toISOString(),
          subjectIds: subjectsPayload.map((s) => s.subjectId),
          totalScore,
          maxScore,
          totalTimeSpent,
          subjects: subjectsPayload,
        },
        prev
      )
    );
    handleRecordStreakActivity();
  }, [handleRecordStreakActivity]);

  const handleProctoredSessionDisqualified = useCallback((payload = {}) => {
    const subjectIds = Array.isArray(payload.subjectIds) ? payload.subjectIds : [];
    if (subjectIds.length === 0) return;
    setProctoredHistory((prev) =>
      recordProctoredSession(
        {
          id: payload.id || `proctored-${Date.now()}`,
          status: 'disqualified',
          completedAt: new Date().toISOString(),
          subjectIds,
          totalScore: 0,
          maxScore: subjectIds.length * 150,
          totalTimeSpent: Math.max(0, Math.round(Number(payload.totalTimeSpent) || 0)),
          violations: Array.isArray(payload.violations) ? payload.violations : [],
          subjects: [],
        },
        prev
      )
    );
    handleRecordStreakActivity();
  }, [handleRecordStreakActivity]);

  const handleProctoredSessionEssayUpdated = useCallback((sessionId, subjectIndex, patch) => {
    setProctoredHistory((prev) =>
      updateProctoredSessionSubject(sessionId, subjectIndex, patch, prev)
    );
  }, []);

  const allSelfStudyHistory = useMemo(
    () => loadAllSelfStudyHistory(SYNCABLE_SUBJECTS.map((s) => s.id)),
    [mockHistory, historyRevision, user?.uid]
  );

  const handleOpenHistory = useCallback(() => {
    setActiveSubjectId(null);
    setIsSubjectHubOpen(false);
    setActivePart(null);
    setHubSettingsView(null);
    setShowVsatInfo(false);
    setHistoryReviewState(null);
    setShowHistoryView(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleReviewSelfStudyEntry = useCallback(
    async (entry) => {
      if (!entry?.examId || !entry?.userAnswers) {
        showToast('error', 'Bản ghi cũ chỉ lưu điểm số, chưa có chi tiết đáp án.');
        return;
      }
      const subjectConfig = getSubjectById(entry.subjectId || effectiveSubjectId);
      let bankExams = examDataBySubjectRef.current?.[subjectConfig.id]?.exams;
      if (!Array.isArray(bankExams)) {
        const loaded = await ensureSubjectExamLoaded(subjectConfig.id);
        bankExams = loaded?.exams || [];
      }
      const matched = bankExams.find((e) => e.id === entry.examId);
      if (!matched) {
        showToast('error', 'Không tìm thấy đề gốc trong kho đề để mở lại bài làm này.');
        return;
      }
      const rebuiltExam = pickFullMockExam([matched], matched.id, null, subjectConfig);
      if (!rebuiltExam) {
        showToast('error', 'Không thể tái dựng đề tự luyện để xem lại.');
        return;
      }
      const graded = gradeMockExam(rebuiltExam, entry.userAnswers, {
        essayGradeResult: entry.essayGradeResult || null,
      });
      if (activeSubjectId === null) {
        setHistoryInitialTab('self-study');
      }
      setHistoryReviewState({
        type: 'self-study',
        entry,
        subjectConfig,
        exam: rebuiltExam,
        answers: entry.userAnswers,
        result: graded,
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [activeSubjectId, effectiveSubjectId, ensureSubjectExamLoaded, showToast]
  );

  const handleReviewProctoredSession = useCallback(
    async (session) => {
      if (!session || session.status !== 'completed' || !Array.isArray(session.subjects) || session.subjects.length === 0) {
        showToast('error', 'Phiên thi này không có dữ liệu chi tiết để xem lại.');
        return;
      }
      const missingIds = [
        ...new Set(
          session.subjects
            .map((s) => s.subjectId)
            .filter((id) => id && !Array.isArray(examDataBySubjectRef.current?.[id]?.exams))
        ),
      ];
      const loadedMap = { ...(examDataBySubjectRef.current || {}) };
      if (missingIds.length > 0) {
        const results = await Promise.all(missingIds.map((id) => ensureSubjectExamLoaded(id)));
        for (const data of results) {
          if (data?.subjectId) {
            loadedMap[data.subjectId] = data;
          }
        }
      }

      const rebuiltSubjects = [];
      for (const subjEntry of session.subjects) {
        const subjectConfig = getSubjectById(subjEntry.subjectId);
        const bankExams = loadedMap?.[subjectConfig.id]?.exams || [];
        const rebuiltExam = buildMockExamFromRecipe(
          bankExams,
          subjectConfig,
          subjEntry.assemblyRecipe
        );
        if (!rebuiltExam) {
          showToast(
            'error',
            `Không thể tái dựng đề môn ${subjectConfig.name} từ kho đề hiện tại.`
          );
          return;
        }
        const graded = gradeMockExam(rebuiltExam, subjEntry.userAnswers || {}, {
          essayGradeResult: subjEntry.essayGradeResult || null,
        });
        rebuiltSubjects.push({
          subjectConfig,
          exam: rebuiltExam,
          answers: subjEntry.userAnswers || {},
          result: graded,
          elapsedSeconds: subjEntry.timeSpent || 0,
          autoSubmitted: Boolean(subjEntry.autoSubmitted),
          submittedAt: subjEntry.submittedAt || session.completedAt,
        });
      }

      setHistoryInitialTab('proctored');
      setHistoryReviewState({
        type: 'proctored',
        session,
        completedSubjects: rebuiltSubjects,
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [ensureSubjectExamLoaded, showToast]
  );

  const handleRetryReviewAiEssay = useCallback(
    async (subjectIndex = 0) => {
      if (!historyReviewState || reviewRetryingEssay) return;
      setReviewRetryingEssay(true);
      setReviewEssayStatus('grading');
      try {
        if (historyReviewState.type === 'self-study') {
          const { exam, answers, entry, subjectConfig } = historyReviewState;
          if (!exam?.part4Item || subjectConfig?.id !== 'literature') return;
          const essayGradeResult = await gradeEssay({
            prompt: exam.part4Item.prompt || '',
            rubric: exam.part4Item.rubric,
            keywords: exam.part4Item.keywords || [],
            outlineHint: exam.part4Item.outlineHint || '',
            essayText: answers?.part4?.text || '',
            onStatusChange: setReviewEssayStatus,
          });
          const updatedResult = gradeMockExam(exam, answers, { essayGradeResult });
          setHistoryReviewState((prev) =>
            prev && prev.type === 'self-study' ? { ...prev, result: updatedResult } : prev
          );
          const updatedList = updateSelfStudyAttemptById(
            entry.id,
            { score: updatedResult.totalScore, essayGradeResult: updatedResult.part4Grade },
            subjectConfig.id
          );
          if (subjectConfig.id === activeSubjectRef.current) {
            setMockHistory(updatedList);
          }
          setHistoryRevision((r) => r + 1);
          showToast('success', 'Đã chấm lại Câu 21 bằng AI và cập nhật lịch sử!');
        } else if (historyReviewState.type === 'proctored') {
          const target = historyReviewState.completedSubjects?.[subjectIndex];
          if (!target || target.subjectConfig?.id !== 'literature' || !target.exam?.part4Item) {
            return;
          }
          const essayGradeResult = await gradeEssay({
            prompt: target.exam.part4Item.prompt || '',
            rubric: target.exam.part4Item.rubric,
            keywords: target.exam.part4Item.keywords || [],
            outlineHint: target.exam.part4Item.outlineHint || '',
            essayText: target.answers?.part4?.text || '',
            onStatusChange: setReviewEssayStatus,
          });
          const updatedResult = gradeMockExam(target.exam, target.answers, { essayGradeResult });
          setHistoryReviewState((prev) => {
            if (!prev || prev.type !== 'proctored') return prev;
            return {
              ...prev,
              completedSubjects: prev.completedSubjects.map((item, idx) =>
                idx === subjectIndex ? { ...item, result: updatedResult } : item
              ),
            };
          });
          setProctoredHistory((prev) =>
            updateProctoredSessionSubject(
              historyReviewState.session.id,
              subjectIndex,
              {
                score: updatedResult.totalScore,
                essayGradeResult: updatedResult.part4Grade,
              },
              prev
            )
          );
          showToast('success', 'Đã chấm lại Câu 21 bằng AI và cập nhật lịch sử thi thử!');
        }
      } finally {
        setReviewRetryingEssay(false);
        setReviewEssayStatus('');
      }
    },
    [historyReviewState, reviewRetryingEssay, showToast]
  );

  const handleExitMock = useCallback(() => {
    mockEndAtRef.current = null;
    setIsRetryingMockEssay(false);
    setMockEssayGradingStatus('');
    setIsExamStarted(false);
    setMockStatus('idle');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleRedeemLicense = useCallback(
    async (rawCode) => {
      const currentUser = userRef.current;
      if (!currentUser?.uid) {
        return { ok: false, error: 'Bạn cần đăng nhập để kích hoạt mã bản quyền.' };
      }
      const result = await redeemLicenseKey(currentUser.uid, rawCode);
      if (result.ok && result.license) {
        setUserLicense(result.license);
        setLicenseClock(Date.now());
        showToast('success', `Đã kích hoạt gói ${result.license.planLabel} thành công!`);
      }
      return result;
    },
    [showToast]
  );

  const handleGateRedeemLicense = useCallback(async (rawCode) => {
    const currentUser = userRef.current;
    if (!currentUser?.uid) {
      return { ok: false, error: 'Bạn cần đăng nhập để kích hoạt mã bản quyền.' };
    }
    setIsActivatingTransition(true);
    try {
      const result = await redeemLicenseKey(currentUser.uid, rawCode);
      if (result.ok && result.license) {
        setUserLicense(result.license);
        setLicenseClock(Date.now());
      } else {
        setIsActivatingTransition(false);
      }
      return result;
    } catch (err) {
      setIsActivatingTransition(false);
      throw err;
    }
  }, []);

  const [showOnboarding, setShowOnboarding] = useState(false);
  const [isMobileViewport, setIsMobileViewport] = useState(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return false;
    }
    return window.matchMedia(MOBILE_ONBOARDING_MEDIA_QUERY).matches;
  });
  const seenUnlicensedUidsRef = useRef(new Set());

  const hasSeenUnlicensedOnboarding = useCallback((uid) => {
    if (!uid) return true;
    if (seenUnlicensedUidsRef.current.has(uid)) return true;
    try {
      return window.sessionStorage.getItem(getUnlicensedOnboardingStorageKey(uid)) === 'true';
    } catch {
      return false;
    }
  }, []);

  const isUnlicensedAccount =
    Boolean(user?.uid) &&
    isFirebaseConfigured &&
    !isAdmin &&
    !authLoading &&
    maintenanceConfigLoaded &&
    licenseLoaded &&
    !licenseStatus.isActive;

  // Track mobile-only viewport (< 768px) and auto-close tour if resized to desktop
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return undefined;
    }
    const mediaQuery = window.matchMedia(MOBILE_ONBOARDING_MEDIA_QUERY);
    const handleMediaChange = (event) => {
      setIsMobileViewport(event.matches);
      if (!event.matches) {
        setShowOnboarding(false);
      }
    };

    setIsMobileViewport(mediaQuery.matches);
    if (!mediaQuery.matches) {
      setShowOnboarding(false);
    }

    if (typeof mediaQuery.addEventListener === 'function') {
      mediaQuery.addEventListener('change', handleMediaChange);
      return () => mediaQuery.removeEventListener('change', handleMediaChange);
    }
    mediaQuery.addListener(handleMediaChange);
    return () => mediaQuery.removeListener(handleMediaChange);
  }, []);

  // Trigger onboarding once per session+uid after login when account has no valid license (mobile-only)
  useLayoutEffect(() => {
    if (!isUnlicensedAccount || !isMobileViewport || showMaintenanceOverlay) return;
    if (!hasSeenUnlicensedOnboarding(user.uid)) {
      setShowOnboarding(true);
    }
  }, [
    isUnlicensedAccount,
    isMobileViewport,
    showMaintenanceOverlay,
    user?.uid,
    hasSeenUnlicensedOnboarding,
  ]);

  useEffect(() => {
    if (showMaintenanceOverlay || !user) {
      setShowOnboarding(false);
    }
  }, [showMaintenanceOverlay, user]);

  const handleCloseOnboarding = useCallback(() => {
    const currentUser = userRef.current;
    if (currentUser?.uid && isFirebaseConfigured && !isAdmin && !licenseStatus.isActive) {
      seenUnlicensedUidsRef.current.add(currentUser.uid);
      try {
        window.sessionStorage.setItem(getUnlicensedOnboardingStorageKey(currentUser.uid), 'true');
      } catch {
        // Ignore storage errors in restricted modes
      }
    }
    setShowOnboarding(false);
  }, [isAdmin, licenseStatus.isActive]);

  const handleOpenOnboarding = useCallback(() => {
    if (!isMobileViewport || showMaintenanceOverlay) return;
    setShowOnboarding(true);
  }, [isMobileViewport, showMaintenanceOverlay]);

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

  const latestChangelogVersion = getLatestChangelogVersion(changelogData);

  useEffect(() => {
    setUpdatePreferencesUser(user?.uid || null);
  }, [user?.uid]);

  const isMainAppReadyForUpdatePopup =
    !authLoading &&
    Boolean(user?.uid) &&
    (isAdmin || (maintenanceConfigLoaded && licenseLoaded)) &&
    !showMaintenanceOverlay &&
    (!isFirebaseConfigured || isAdmin || (licenseStatus.isActive && !isActivatingTransition)) &&
    !proctoredSession &&
    !historyReviewState &&
    !isExamLocked &&
    !(isMobileViewport && showOnboarding);

  useEffect(() => {
    if (!isMainAppReadyForUpdatePopup) return;
    const uid = user?.uid;
    if (!uid || !latestChangelogVersion) return;
    const checkKey = `${uid}:${latestChangelogVersion}`;
    if (autoCheckedVersionRef.current === checkKey) return;
    autoCheckedVersionRef.current = checkKey;
    if (shouldAutoShowUpdatePopup(latestChangelogVersion, uid)) {
      saveLastSeenVersion(latestChangelogVersion, uid);
      setUpdateModalOpen(true);
    }
  }, [isMainAppReadyForUpdatePopup, user?.uid, latestChangelogVersion]);

  const handleOpenUpdateNotice = useCallback(() => {
    setUpdateModalOpen(true);
  }, []);

  const handleCloseUpdateNotice = useCallback(() => {
    if (userRef.current?.uid && latestChangelogVersion) {
      saveLastSeenVersion(latestChangelogVersion, userRef.current.uid);
    }
    setUpdateModalOpen(false);
  }, [latestChangelogVersion]);

  const canvasClass = isMainHubView
    ? 'bg-study-canvas'
    : activeSubject?.accent?.canvasClass || 'bg-study-canvas';
  const viewKey = isMainHubView ? currentView : `${activeSubjectId}-${currentView}`;

  const canShowAssistant = assistantEnabled && isInSubject && !isSettingsTab;

  if (
    authLoading ||
    (Boolean(user) && !isAdmin && (!maintenanceConfigLoaded || !licenseLoaded))
  ) {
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

  if (showMaintenanceOverlay) {
    return (
      <Suspense fallback={<ViewLoadingFallback label="Đang tải..." />}>
        <MaintenanceOverlay
          message={maintenanceConfig.maintenanceMessage}
          onLogout={() => handleLogout({ force: true })}
        />
      </Suspense>
    );
  }

  if (isFirebaseConfigured && !isAdmin && (!licenseStatus.isActive || isActivatingTransition)) {
    const shouldShowUnlicensedTour =
      !isActivatingTransition &&
      isMobileViewport &&
      !showMaintenanceOverlay &&
      (showOnboarding || !hasSeenUnlicensedOnboarding(user.uid));

    if (shouldShowUnlicensedTour) {
      return (
        <div className="min-h-screen bg-study-canvas dark:bg-slate-950">
          {showOnboarding && (
            <Suspense fallback={null}>
              <OnboardingTour
                key={`unlicensed-${user.uid}`}
                onClose={handleCloseOnboarding}
              />
            </Suspense>
          )}
        </div>
      );
    }

    return (
      <Suspense fallback={<ViewLoadingFallback label="Đang tải..." />}>
        <LicenseGateView
          userProfile={userProfile}
          licenseStatus={licenseStatus}
          onRedeemKey={handleGateRedeemLicense}
          onLogout={() => handleLogout({ force: true })}
        />
      </Suspense>
    );
  }

  if (proctoredSession) {
    return (
      <Suspense fallback={<ViewLoadingFallback label="Đang mở phòng thi thử..." />}>
        <ProctoredMockRunner
          key={proctoredSession.id}
          sessionId={proctoredSession.id}
          subjectIds={proctoredSession.subjectIds}
          examDataBySubject={examDataBySubject}
          onSubjectsLoaded={(loadedMap) =>
            setExamDataBySubject((prev) => ({ ...prev, ...loadedMap }))
          }
          displayName={userProfile.displayName}
          soundEnabled={soundEnabled}
          onSessionCompleted={handleProctoredSessionCompleted}
          onSessionDisqualified={handleProctoredSessionDisqualified}
          onSessionEssayUpdated={handleProctoredSessionEssayUpdated}
          onGoToSelfStudy={(subjId) => {
            setProctoredSession(null);
            handleSelectSubject(subjId, { openSubjectHub: true });
          }}
          onStartNewSession={() => {
            setProctoredSession(null);
            setActiveSubjectId(null);
            setProctoredModalOpen(true);
          }}
          onCloseSession={() => {
            setProctoredSession(null);
            setActiveSubjectId(null);
          }}
        />
      </Suspense>
    );
  }

  if (historyReviewState?.type === 'proctored') {
    return (
      <div className="min-h-screen bg-[#F8FAFC] dark:bg-slate-950">
        <Suspense fallback={<ViewLoadingFallback label="Đang tải báo cáo..." />}>
          <MockExamReport
            completedSubjects={historyReviewState.completedSubjects}
            displayName={userProfile.displayName}
            isHistoryReview
            completedAt={historyReviewState.session?.completedAt || ''}
            retryingSubjectId={
              reviewRetryingEssay
                ? historyReviewState.completedSubjects?.find(
                    (c) => c.subjectConfig?.id === 'literature'
                  )?.subjectConfig?.id || null
                : null
            }
            essayGradingStatus={reviewEssayStatus}
            onRetryAiEssay={handleRetryReviewAiEssay}
            onBackToHistory={() => {
              setHistoryReviewState(null);
              setActiveSubjectId(null);
              setIsSubjectHubOpen(false);
              setActivePart(null);
              setHistoryInitialTab('proctored');
              setShowHistoryView(true);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onGoToSelfStudy={(subjId) => {
              setHistoryReviewState(null);
              handleSelectSubject(subjId, { openSubjectHub: true });
            }}
            onStartNewSession={() => {
              setHistoryReviewState(null);
              setActiveSubjectId(null);
              setShowHistoryView(false);
              setProctoredModalOpen(true);
            }}
            onGoHome={() => {
              setHistoryReviewState(null);
              handleOpenHub();
            }}
          />
        </Suspense>
      </div>
    );
  }

  if (historyReviewState?.type === 'self-study') {
    return (
      <div className="min-h-screen bg-[#F8FAFC] dark:bg-slate-950">
        <div className="mx-auto w-full max-w-none px-2.5 py-4 sm:px-4 md:px-6 lg:px-6 xl:px-10 lg:py-6">
          <Suspense fallback={<ViewLoadingFallback label="Đang tải bài làm..." />}>
            <MockExamView
              isHistoryReview
              isExamStarted
              status="submitted"
              exam={historyReviewState.exam}
              attempt={0}
              answers={historyReviewState.answers}
              secondsLeft={0}
              result={historyReviewState.result}
              autoSubmitted={Boolean(historyReviewState.entry?.autoSubmitted)}
              isRetryingEssay={reviewRetryingEssay}
              essayGradingStatus={reviewEssayStatus}
              onRetryAiEssay={() => handleRetryReviewAiEssay(0)}
              historyElapsedSeconds={historyReviewState.entry?.timeSpent ?? null}
              historyCompletedAt={
                historyReviewState.entry?.completedAt ||
                historyReviewState.entry?.submittedAt ||
                ''
              }
              onBackToHistory={() => {
                setHistoryReviewState(null);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              subjectConfig={historyReviewState.subjectConfig}
              displayName={userProfile.displayName}
            />
          </Suspense>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen flex flex-col overflow-x-clip ${canvasClass}`}>
      {isAdmin && maintenanceConfig.isMaintenance && (
        <div
          role="status"
          className="safe-area-top pointer-events-none select-none relative z-30 flex w-full items-center justify-center gap-2 border-b border-amber-700 bg-amber-600 px-3 py-1.5 text-center text-xs font-semibold text-white shadow-xs dark:border-amber-800 dark:bg-amber-700"
        >
          <Wrench className="h-3.5 w-3.5 shrink-0" strokeWidth={2.2} />
          <span>Chế độ bảo trì đang BẬT (Đang chặn người dùng thường)</span>
        </div>
      )}
      <Header
        activeSubject={activeSubject}
        isHubView={isMainHubView}
        isSubjectHubView={isSubjectHubView}
        isPracticeMode={isPracticeMode}
        onOpenHub={handleOpenHub}
        onOpenSubjectHub={handleOpenSubjectHub}
        onGoBack={handleGoBack}
        partsList={activePartsList}
        activePart={activePart}
        onSelectPart={handleSelectPart}
        mockStatus={mockStatus}
        mockSecondsLeft={mockSecondsLeft}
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
        assistantEnabled={assistantEnabled}
        displayName={userProfile.displayName}
        avatarId={userProfile.avatar}
        isVsatInfoOpen={isMainHubView && showVsatInfo}
        isHistoryOpen={isMainHubView && showHistoryView}
        hubSettingsView={isMainHubView ? hubSettingsView : null}
        onOpenHubSettings={handleOpenHubSettings}
        onOpenAccountView={handleOpenAccountView}
        isStandalone={pwa.isStandalone}
        onInstallApp={pwa.handleInstallAppClick}
        versionLabel={formatVersionLabel(latestChangelogVersion)}
        onOpenUpdateNotice={handleOpenUpdateNotice}
      />

      <div className="flex flex-1 flex-col">
        <main
          className={
            !isAnyHubView && isMockTab && isExamStarted
              ? 'mx-auto w-full max-w-none flex-1 px-2.5 py-3 sm:px-4 sm:py-4 md:px-6 lg:px-6 xl:px-10 lg:py-6'
              : `mx-auto w-full max-w-7xl flex-1 px-2.5 sm:px-4 md:px-6 lg:px-8 xl:px-10 ${
                  showMobileBottomBar
                    ? 'pt-3 sm:pt-4 pb-[calc(6rem+env(safe-area-inset-bottom))] md:pb-5 lg:py-5'
                    : 'py-3 sm:py-4 lg:py-5'
                }`
          }
        >
        <div key={viewKey} className="animate-view-enter space-y-3">
        <Suspense fallback={<ViewLoadingFallback label="Đang tải giao diện..." />}>
        {isMainHubView ? (
          hubSettingsView ? (
            <SettingsView
              soundEnabled={soundEnabled}
              onToggleSound={handleToggleSound}
              assistantEnabled={assistantEnabled}
              onToggleAssistant={handleToggleAssistant}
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
              onOpenOnboarding={handleOpenOnboarding}
              licenseStatus={licenseStatus}
              onRedeemLicense={handleRedeemLicense}
              onOpenUpdateNotice={handleOpenUpdateNotice}
              userId={user?.uid}
            />
          ) : showVsatInfo ? (
            <VsatInfoView
              vsatRounds={vsatRounds}
              onBack={() => {
                setShowVsatInfo(false);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          ) : showHistoryView ? (
            <ExamHistoryView
              proctoredHistory={proctoredHistory}
              onBack={() => {
                setShowHistoryView(false);
                setActiveSubjectId(null);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onReviewProctored={handleReviewProctoredSession}
            />
          ) : (
            <MainHubView
              subjects={SUBJECTS}
              examDataBySubject={examDataBySubject}
              examManifest={examManifest}
              vsatRounds={vsatRounds}
              proctoredHistoryCount={proctoredHistory.length}
              onSelectSubject={(id) => handleSelectSubject(id, { openSubjectHub: true })}
              onOpenProctoredMock={() => setProctoredModalOpen(true)}
              onOpenHistory={handleOpenHistory}
              onLockedSubjectAttempt={() => showToast('error', 'Môn này sắp mở khóa')}
              onOpenVsatInfo={() => {
                setHubSettingsView(null);
                setShowHistoryView(false);
                setShowVsatInfo(true);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              displayName={userProfile.displayName}
              avatarId={userProfile.avatar}
              streakData={studyStreak}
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
            savedCount={db.savedCodes.length}
            mockHistory={mockHistory}
            onSelectPart={handleSelectPart}
            displayName={userProfile.displayName}
            avatarId={userProfile.avatar}
          />
        ) : isExamBankTab ? (
          <ExamBankView
            initialSubjectId={activeSubject.id}
            lockToSubject
            onBack={handleOpenSubjectHub}
            subjectConfig={activeSubject}
          />
        ) : isEvidenceTab ? (
          <LiteratureEvidenceView shortcutsBlocked={chatOpen || dailyPopoverOpen} />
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
            isSubmittingMock={isSubmittingMock}
            essayGradingStatus={mockEssayGradingStatus}
            isRetryingEssay={isRetryingMockEssay}
            availableExams={activeSubjectExams}
            isLoadingExams={isActiveSubjectExamsLoading}
            selectedExamId={selectedMockExamId}
            onSelectExamId={setSelectedMockExamId}
            onStart={handleStartNewMock}
            onRetrySame={handleRetrySameMock}
            onNewExam={handleStartRandomNewMock}
            onExit={handleExitMock}
            onBack={handleOpenSubjectHub}
            onChangeAnswers={setMockAnswers}
            onSubmit={handleSubmitMock}
            onRetryAiEssay={handleRetryAiMockEssay}
            subjectConfig={activeSubject}
            mockHistory={mockHistory}
            displayName={userProfile.displayName}
          />
        ) : isDailyTab ? (
          <DailyTaskView
            dailyTask={dailyTask}
            dailyBanksLoaded={isActiveDailyLoaded}
            isCompleting={isDailyCompleting}
            subjectConfig={activeSubject}
            shortcutsBlocked={chatOpen || dailyPopoverOpen}
            onToggleItem={handleToggleDailyItem}
            displayName={userProfile.displayName}
          />
        ) : isWrongTab ? (
          <WrongReviewView
            wrongIds={wrongIds}
            subject={activeSubject}
            db={db}
            activeBank={activeBank}
            isLoadingExams={isActiveSubjectExamsLoading}
            onToggleSave={handleToggleSave}
            onAskAssistant={(code) => {
              setChatRequest({ code, nonce: Date.now() });
              setChatOpen(true);
            }}
            onRevealWrong={handleRevealWrong}
            onSelectPart={handleSelectPart}
            shortcutsBlocked={chatOpen || dailyPopoverOpen}
            assistantEnabled={assistantEnabled}
          />
        ) : isSettingsTab ? (
          <SettingsView
            soundEnabled={soundEnabled}
            onToggleSound={handleToggleSound}
            assistantEnabled={assistantEnabled}
            onToggleAssistant={handleToggleAssistant}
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
            initialSubView={subjectSettingsSubView}
            initialSubViewNonce={subjectSettingsNonce}
            onOpenExamBank={() => handleSelectPart('exam-bank')}
            onOpenOnboarding={handleOpenOnboarding}
            licenseStatus={licenseStatus}
            onRedeemLicense={handleRedeemLicense}
            onOpenUpdateNotice={handleOpenUpdateNotice}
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
            onReviewSelfStudy={handleReviewSelfStudyEntry}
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
            activeBank={activeBank}
            isLoadingExams={isActiveSubjectExamsLoading}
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
                disableRollNew={!currentItem || isGradingEssay}
                isSaved={isSavedCurrent}
                onToggleSave={handleToggleSave}
                onRollNew={handleRollNew}
                onAskAssistant={(code) => {
                  setChatRequest({ code, nonce: Date.now() });
                  setChatOpen(true);
                }}
                assistantEnabled={assistantEnabled}
              />

              {!currentItem ? (
                isActiveSubjectExamsLoading ? (
                  <div className="flex flex-col items-center justify-center px-4 py-12 text-center sm:px-8 sm:py-16">
                    <div className="mb-3.5 flex h-12 w-12 items-center justify-center rounded-xl border border-blue-200 bg-blue-50 text-blue-600 dark:border-blue-800/70 dark:bg-blue-950/60 dark:text-blue-400">
                      <Loader2 className="h-6 w-6 animate-spin" strokeWidth={2.2} />
                    </div>
                    <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 sm:text-base">
                      Đang tải kho bài tập môn {activeSubject.name}...
                    </h2>
                    <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                      Vui lòng đợi trong giây lát
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center px-4 py-10 text-center sm:px-8 sm:py-14">
                    <div className="mb-3.5 flex h-14 w-14 items-center justify-center rounded-2xl border border-blue-200 bg-blue-50 text-blue-600 dark:border-blue-800/70 dark:bg-blue-950/60 dark:text-blue-400">
                      <FileText className="h-7 w-7" strokeWidth={2.2} />
                    </div>
                    <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 sm:text-lg">
                      Hiện chưa có đề thi cho môn {activeSubject.name}
                    </h2>
                    <p className="mx-auto mt-1.5 max-w-md text-xs font-medium leading-relaxed text-slate-600 dark:text-slate-400 sm:text-sm">
                      Bộ đề mới sẽ sớm được cập nhật. Bạn hãy quay lại sau nhé!
                    </p>
                    <button
                      type="button"
                      data-sound="back"
                      onClick={handleOpenSubjectHub}
                      className="mt-5 inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 shadow-2xs transition-all hover:bg-slate-50 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
                    >
                      <ArrowLeft className="h-4 w-4" strokeWidth={2.2} />
                      <span>Quay lại</span>
                    </button>
                  </div>
                )
              ) : (
                <div key={`${activePart}-${currentItem?.code || 'empty'}`} className="animate-question-slide p-3 sm:p-4">
                  {activeSubject?.examConstantsNote && (
                    <ExamConstantsBanner note={activeSubject.examConstantsNote} className="mb-3" />
                  )}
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
                      isGrading={isGradingEssay}
                      gradingStatus={essayGradingStatus}
                      isRetryingAi={isGradingEssay}
                      onChange={handleAnswerChange}
                      onGradeEssay={handleReveal}
                      onRetryAiGrade={handleRetryAiEssay}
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
                isEssay={activePart === 'part4' && currentItem?.type === 'essay'}
                isGrading={isGradingEssay}
                gradingStatus={essayGradingStatus}
                wordCount={
                  activePart === 'part4' && currentItem?.type === 'essay'
                    ? countVietnameseWords(currentState?.answers?.text || '')
                    : 0
                }
                onReveal={handleReveal}
                onRetry={handleRetry}
                onRollNew={handleRollNew}
              />
            )}
          </>
        )}
        </Suspense>
        </div>
        </main>
      </div>

      {confirmExitToSubjectHub && isExamLocked && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Xác nhận thoát bài tự luyện"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={() => setConfirmExitToSubjectHub(false)}
            className="animate-drawer-backdrop-in fixed inset-0 bg-slate-900/40 backdrop-blur-sm"
          />
          <div className="animate-modal-pop-in relative z-10 w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-700 dark:bg-slate-900">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-600 dark:border-rose-800/70 dark:bg-rose-950/60 dark:text-rose-400">
                <LogOut className="h-5 w-5" strokeWidth={2.2} />
              </span>
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">Thoát bài tự luyện?</h2>
                <p className="mt-1 text-xs font-medium leading-relaxed text-slate-600 dark:text-slate-400">
                  Đồng hồ đang tính giờ. Nếu quay về Menu mục lúc này, bài tự luyện đang làm dở sẽ bị hủy.
                </p>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                data-sound="back"
                onClick={() => setConfirmExitToSubjectHub(false)}
                className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition-all hover:bg-slate-50 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
              >
                Ở lại làm tiếp
              </button>
              <button
                type="button"
                data-sound="back"
                onClick={handleConfirmExitToSubjectHub}
                className="h-10 rounded-xl bg-rose-600 px-3 text-xs font-semibold text-white shadow-xs transition-all hover:bg-rose-700 active:scale-[0.98] cursor-pointer"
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
          className={`animate-toast-in fixed top-16 right-4 z-[70] flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold shadow-lg sm:top-20 ${
            toast.type === 'success'
              ? 'border-emerald-700 bg-emerald-600 text-white'
              : 'border-rose-700 bg-rose-600 text-white'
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

      {canShowAssistant && (chatMounted || chatOpen) && (
        <Suspense fallback={null}>
          <AssistantChatbox
            key={user.uid}
            isOpen={chatOpen}
            onClose={() => setChatOpen(false)}
            isExamLocked={isExamLocked}
            requestedExercise={chatRequest}
            onConsumeRequest={() => setChatRequest(null)}
            subjectId={effectiveSubjectId}
            subjectName={activeSubject.name}
            displayName={userProfile.displayName}
          />
        </Suspense>
      )}

      <MobileBottomNav
        visible={showMobileBottomBar}
        activeSubject={activeSubject}
        partsList={activePartsList}
        activePart={activePart}
        isSubjectHubView={isSubjectHubView}
        onSelectPart={handleSelectPart}
        onOpenHub={handleOpenHub}
      />

      {proctoredModalOpen && (
        <Suspense fallback={null}>
          <MockExamSetupModal
            isOpen={proctoredModalOpen}
            subjects={SUBJECTS}
            examDataBySubject={examDataBySubject}
            examManifest={examManifest}
            onClose={() => setProctoredModalOpen(false)}
            onStartSession={handleStartProctoredSession}
          />
        </Suspense>
      )}

      {pwa.showIosInstallGuide && !pwa.isStandalone && !isExamLocked && (
        <Suspense fallback={null}>
          <IosInstallGuideModal
            isOpen={pwa.showIosInstallGuide && !pwa.isStandalone && !isExamLocked}
            onClose={pwa.closeIosInstallGuide}
          />
        </Suspense>
      )}

      {isMobileViewport && showOnboarding && !showMaintenanceOverlay && (
        <Suspense fallback={null}>
          <OnboardingTour onClose={handleCloseOnboarding} />
        </Suspense>
      )}

      {updateModalOpen && !isExamLocked && (
        <Suspense fallback={null}>
          <UpdateNoticeModal
            isOpen={updateModalOpen && !isExamLocked}
            onClose={handleCloseUpdateNotice}
            changelog={changelogData}
            userId={user?.uid}
          />
        </Suspense>
      )}
    </div>
  );
}

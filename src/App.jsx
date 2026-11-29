import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Award, CheckCircle2, RotateCcw, AlertCircle, LogOut } from 'lucide-react';
import {
  DEFAULT_SUBJECT_ID,
  SUBJECTS,
  getSubjectById,
} from './config/subjects';
import Header, { PARTS } from './components/Header';
import MainHubView from './components/MainHubView';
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
import SeonghyeonChatbox from './components/SeonghyeonChatbox';
import {
  exportDatabaseJSON,
  findExerciseByCode,
  getCompletedCodesForPart,
  importDatabaseJSON,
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
  loadSubjectAccuracy,
  loadTotalStudySeconds,
  recordMockAttempt,
  recordSubjectAccuracy,
  saveDailyStudy,
  saveLifetimeExercisesCount,
  saveLifetimePvCount,
  saveLifetimeVocabCount,
  saveTotalStudySeconds,
} from './utils/stats';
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
  const [activeSubjectId, setActiveSubjectId] = useState(null); // null = Main Hub (Menu tổng)
  const [isSubjectHubOpen, setIsSubjectHubOpen] = useState(false);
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

  // Daily Task state (persisted in localStorage, English only)
  const [dailyTask, setDailyTask] = useState(() => loadDailyTask());
  const [dailyStats, setDailyStats] = useState(() => getDailyBankStats());
  const [isDailyCompleting, setIsDailyCompleting] = useState(false);
  const [dailyPopoverOpen, setDailyPopoverOpen] = useState(false);
  const dailyClearTimerRef = useRef(null);

  // Study Stats & Real-Time Timer state (persisted per subject in localStorage)
  const [dailyStudy, setDailyStudy] = useState(() => loadDailyStudy(DEFAULT_SUBJECT_ID));
  const [totalStudySeconds, setTotalStudySeconds] = useState(() =>
    loadTotalStudySeconds(DEFAULT_SUBJECT_ID)
  );
  const [lifetimeExercisesCount, setLifetimeExercisesCount] = useState(() =>
    loadLifetimeExercisesCount(loadDatabase(DEFAULT_SUBJECT_ID).completedCodes, DEFAULT_SUBJECT_ID)
  );
  const [lifetimeVocabCount, setLifetimeVocabCount] = useState(() =>
    loadLifetimeVocabCount(getDailyBankStats().vocabLearned, DEFAULT_SUBJECT_ID)
  );
  const [lifetimePvCount, setLifetimePvCount] = useState(() =>
    loadLifetimePvCount(getDailyBankStats().phrasalLearned, DEFAULT_SUBJECT_ID)
  );
  const [mockHistory, setMockHistory] = useState(() => loadMockHistory(DEFAULT_SUBJECT_ID));
  const [subjectAccuracy, setSubjectAccuracy] = useState(() =>
    loadSubjectAccuracy(DEFAULT_SUBJECT_ID)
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

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (dailyClearTimerRef.current) clearTimeout(dailyClearTimerRef.current);
    };
  }, []);

  // Real-time background study timer (ticks every 1 second when actively practicing inside a subject)
  useEffect(() => {
    if (isAnyHubView) return undefined;
    const timer = window.setInterval(() => {
      const today = getLocalDateKey();
      setDailyStudy((prev) =>
        prev.date !== today ? { date: today, seconds: 1 } : { date: today, seconds: prev.seconds + 1 }
      );
      setTotalStudySeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isAnyHubView]);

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
    if (effectiveSubjectId === 'english') {
      saveLifetimeVocabCount(lifetimeVocabCount, 'english');
    }
  }, [lifetimeVocabCount, effectiveSubjectId]);

  useEffect(() => {
    if (effectiveSubjectId === 'english') {
      saveLifetimePvCount(lifetimePvCount, 'english');
    }
  }, [lifetimePvCount, effectiveSubjectId]);

  const handlePinDailyTask = useCallback(
    (type) => {
      if (dailyClearTimerRef.current) {
        clearTimeout(dailyClearTimerRef.current);
        dailyClearTimerRef.current = null;
      }
      if (dailyTask?.checkedIds?.length > 0) {
        markDailyItemsLearned(dailyTask.type, dailyTask.checkedIds);
      }
      setIsDailyCompleting(false);
      const nextTask = createDailyTask(type);
      setDailyTask(nextTask);
      saveDailyTask(nextTask);
      setDailyStats(getDailyBankStats());
      showToast(
        'success',
        type === 'vocab'
          ? 'Đã ghim Daily Task: Từ Vựng (10 từ)!'
          : 'Đã ghim Daily Task: Phrasal Verb (5 cụm)!'
      );
    },
    [dailyTask, showToast]
  );

  const handleToggleDailyItem = useCallback(
    (itemId) => {
      if (!dailyTask || isDailyCompleting) return;

      const exists = dailyTask.checkedIds.includes(itemId);
      const nextCheckedIds = exists
        ? dailyTask.checkedIds.filter((id) => id !== itemId)
        : [...dailyTask.checkedIds, itemId];

      const nextTask = {
        ...dailyTask,
        checkedIds: nextCheckedIds,
      };

      setDailyTask(nextTask);
      saveDailyTask(nextTask);

      if (!exists) {
        markDailyItemsLearned(dailyTask.type, [itemId]);
        setDailyStats(getDailyBankStats());
        if (dailyTask.type === 'vocab') {
          setLifetimeVocabCount((prev) => prev + 1);
        } else {
          setLifetimePvCount((prev) => prev + 1);
        }
      } else {
        if (!(dailyTask.preLearnedIds || []).includes(itemId)) {
          unmarkDailyItemLearned(dailyTask.type, itemId);
          setDailyStats(getDailyBankStats());
        }
        if (dailyTask.type === 'vocab') {
          setLifetimeVocabCount((prev) => Math.max(0, prev - 1));
        } else {
          setLifetimePvCount((prev) => Math.max(0, prev - 1));
        }
      }

      if (nextCheckedIds.length >= nextTask.items.length) {
        markDailyItemsLearned(
          nextTask.type,
          nextTask.items.map((item) => item.id)
        );
        setDailyStats(getDailyBankStats());
        setIsDailyCompleting(true);
        if (dailyClearTimerRef.current) clearTimeout(dailyClearTimerRef.current);
        dailyClearTimerRef.current = setTimeout(() => {
          setDailyTask(null);
          saveDailyTask(null);
          setIsDailyCompleting(false);
          dailyClearTimerRef.current = null;
        }, 1200);
      }
    },
    [dailyTask, isDailyCompleting]
  );

  const handleCancelDailyTask = useCallback(() => {
    if (isDailyCompleting) return;
    if (dailyClearTimerRef.current) {
      clearTimeout(dailyClearTimerRef.current);
      dailyClearTimerRef.current = null;
    }
    setIsDailyCompleting(false);
    setDailyTask(null);
    saveDailyTask(null);
  }, [isDailyCompleting]);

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
  const isDailyTab = activePart === 'daily' && activeSubject.hasDailyTask;
  const isStatsTab = activePart === 'stats';
  const isSoloPart = SOLO_PART_KEYS.includes(activePart);
  const mockStats = useMemo(() => getMockStats(mockHistory), [mockHistory]);
  const isExamLocked = !isAnyHubView && isMockTab && mockStatus === 'running';
  const showDesktopSidebar = !isAnyHubView && !(isMockTab && isExamStarted);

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
        for (const g of graded.part1Grades || []) {
          mockCorrect += g?.correct || 0;
          mockTotal += g?.total || 0;
        }
        if (graded.part2Grade) {
          mockCorrect += graded.part2Grade.correct || 0;
          mockTotal += graded.part2Grade.total || 0;
        }
        for (const g of graded.part3Grades || []) {
          mockCorrect += g?.correct || 0;
          mockTotal += g?.total || 0;
        }
        if (graded.part4Grade) {
          mockCorrect += graded.part4Grade.correct || 0;
          mockTotal += graded.part4Grade.total || 0;
        }
        if (mockTotal > 0) {
          setSubjectAccuracy((prev) =>
            recordSubjectAccuracy(mockCorrect, mockTotal, prev, effectiveSubjectId)
          );
        }
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [mockExam, mockAnswers, mockAttempt, effectiveSubjectId]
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
        showToast('error', 'Không thể đổi môn khi đang trong giờ làm bài thi!');
        return;
      }

      const nextSubject = getSubjectById(nextSubjectId);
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

      setDb(nextDb);
      setPartStates(createInitialPartState(nextSubject.bank, nextDb, nextSubject.id));
      setDailyStudy(loadDailyStudy(nextSubject.id));
      setTotalStudySeconds(loadTotalStudySeconds(nextSubject.id));
      setLifetimeExercisesCount(loadLifetimeExercisesCount(nextDb.completedCodes, nextSubject.id));
      setMockHistory(loadMockHistory(nextSubject.id));
      setSubjectAccuracy(loadSubjectAccuracy(nextSubject.id));

      if (!nextSubject.hasDailyTask && activePart === 'daily') {
        setActivePart('part1');
      }

      setActiveSubjectId(nextSubject.id);
      setIsSubjectHubOpen(Boolean(openSubjectHub));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [isExamLocked, activePart, showToast]
  );

  const handleOpenHub = useCallback(() => {
    if (isExamLocked) {
      showToast('error', 'Không thể rời phòng thi khi đang làm bài!');
      return;
    }
    setDailyPopoverOpen(false);
    setIsExamStarted(false);
    if (mockStatus === 'submitted') {
      setMockStatus('idle');
    }
    setIsSubjectHubOpen(false);
    setActiveSubjectId(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [isExamLocked, mockStatus, showToast]);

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

  const handleReveal = () => {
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
    }
    setPartStates((prev) => ({
      ...prev,
      [activePart]: {
        ...prev[activePart],
        isRevealed: true,
        gradeResult: result,
      },
    }));
  };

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

  const handleRollNew = () => {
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
  };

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

  const applyImportedDatabase = (nextDb) => {
    setDb(nextDb);
    setLifetimeExercisesCount((prev) => Math.max(prev, nextDb.completedCodes.length));
    setPartStates((prev) => {
      const updated = { ...prev };
      for (const key of SOLO_PART_KEYS) {
        const cur = prev[key];
        const stillNeedsFresh =
          !cur?.item ||
          (!cur.isRevealed && nextDb.completedCodes.includes(cur.item.code));

        if (stillNeedsFresh) {
          const { item, allCompleted, isLastRemaining } = pickNextUncompletedExercise(
            key,
            activeBank[key],
            cur?.item?.code ?? null,
            nextDb,
            effectiveSubjectId
          );
          updated[key] = {
            item,
            allCompleted,
            isLastRemaining,
            answers: {},
            isRevealed: false,
            gradeResult: null,
          };
        } else {
          updated[key] = {
            ...cur,
            allCompleted: isPartFullyCompleted(key, activeBank[key], nextDb, effectiveSubjectId),
          };
        }
      }
      return updated;
    });
  };

  const handleExportDatabase = () => {
    try {
      const { filename, jsonString, payload } = exportDatabaseJSON(db, effectiveSubjectId);
      const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      showToast(
        'success',
        `Đã sao lưu ${payload.completedCodes.length} bài đã làm & ${payload.savedCodes.length} bài đã lưu.`
      );
    } catch {
      showToast('error', 'Không thể tạo file sao lưu. Vui lòng thử lại.');
    }
  };

  const handleImportDatabaseFile = async (file) => {
    if (!file) return;
    try {
      const text = await file.text();
      const result = importDatabaseJSON(text, 'replace', effectiveSubjectId);
      applyImportedDatabase(result.db);
      showToast(
        'success',
        `Đã khôi phục ${result.importedCompletedCount} bài đã làm & ${result.importedSavedCount} bài đã lưu.`
      );
    } catch (err) {
      showToast('error', err?.message || 'File sao lưu không hợp lệ.');
    }
  };

  const handleExitMock = useCallback(() => {
    setIsExamStarted(false);
    setMockStatus('idle');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return (
    <div className="min-h-screen flex flex-col overflow-x-clip">
      <Header
        activeSubject={activeSubject}
        isHubView={isMainHubView}
        isSubjectHubView={isSubjectHubView}
        onOpenHub={handleOpenHub}
        onOpenSubjectHub={handleOpenSubjectHub}
        partsList={activePartsList}
        activePart={activePart}
        onSelectPart={handleSelectPart}
        isExamStarted={isExamStarted}
        mockStatus={mockStatus}
        mockSecondsLeft={mockSecondsLeft}
        canResetCurrentPart={isSoloPart && doneCount > 0}
        onResetCurrentPart={handleResetHistory}
        onExportDatabase={handleExportDatabase}
        onImportDatabaseFile={handleImportDatabaseFile}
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
      />

      <div className={`flex flex-1 flex-col ${showDesktopSidebar ? 'lg:pl-64 xl:pl-72' : ''}`}>
        <main
          className={
            !isAnyHubView && isMockTab && isExamStarted
              ? 'mx-auto w-full max-w-none flex-1 space-y-3 px-2.5 py-3 sm:px-4 sm:py-4 md:px-6 lg:px-6 xl:px-10 lg:py-6'
              : 'mx-auto w-full max-w-7xl flex-1 space-y-3 px-2.5 py-3 sm:px-4 sm:py-4 md:px-6 lg:px-8 xl:px-10 lg:py-5'
          }
        >
        {isMainHubView ? (
          <MainHubView
            subjects={SUBJECTS}
            onSelectSubject={(id) => handleSelectSubject(id, { openSubjectHub: true })}
          />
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
            onSelectPart={handleSelectPart}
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
            onChangeAnswers={setMockAnswers}
            onSubmit={handleSubmitMock}
            subjectConfig={activeSubject}
          />
        ) : isDailyTab ? (
          <DailyTaskView
            dailyTask={dailyTask}
            dailyStats={dailyStats}
            isCompleting={isDailyCompleting}
            onPinTask={handlePinDailyTask}
            onToggleItem={handleToggleDailyItem}
            onCancelTask={handleCancelDailyTask}
          />
        ) : isStatsTab ? (
          <StatsView
            vocabLearnedCount={lifetimeVocabCount}
            vocabTotal={dailyStats.vocabTotal}
            pvLearnedCount={lifetimePvCount}
            pvTotal={dailyStats.phrasalTotal}
            mockCount={mockStats.count}
            mockAverageLabel={mockStats.averageLabel}
            mockBestScore={mockStats.bestScore}
            dailyStudySeconds={dailyStudy.seconds}
            totalStudySeconds={totalStudySeconds}
            completedExercisesCount={lifetimeExercisesCount}
            showDailyTaskStats={activeSubject.hasDailyTask}
            subjectName={activeSubject.name}
          />
        ) : isSavedTab ? (
          <SavedView
            db={db}
            onOpenExercise={handleOpenSavedExercise}
            onRemoveSaved={handleRemoveSaved}
            onExportDatabase={handleExportDatabase}
            onImportDatabaseFile={handleImportDatabaseFile}
            subjectId={effectiveSubjectId}
            subjectConfig={activeSubject}
          />
        ) : (
          <>
            {/* Single Unified Exercise Frame immediately beneath slim Top Bar */}
            <section
              className={`overflow-visible rounded-2xl border-2 border-[#E5E5E5] bg-white ${activeTheme.headerStripe}`}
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
                <div className="p-3 sm:p-4">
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
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[2px]"
          />
          <div className="relative z-10 w-full max-w-sm rounded-2xl border-2 border-[#E5E5E5] bg-white p-5 shadow-2xl">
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
                onClick={() => setConfirmExitToSubjectHub(false)}
                className="h-10 rounded-xl btn-3d btn-3d-white px-3 text-xs cursor-pointer"
              >
                Ở lại làm tiếp
              </button>
              <button
                type="button"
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
          role="status"
          aria-live="polite"
          className={`fixed bottom-16 right-4 z-50 flex items-center gap-2 rounded-xl border-2 px-3.5 py-2 text-xs font-extrabold shadow-lg ${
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

      <SeonghyeonChatbox
        isOpen={chatOpen}
        onOpen={() => {
          setDailyPopoverOpen(false);
          setChatOpen(true);
        }}
        onClose={() => setChatOpen(false)}
        isExamLocked={isExamLocked}
        requestedExercise={chatRequest}
      />
    </div>
  );
}

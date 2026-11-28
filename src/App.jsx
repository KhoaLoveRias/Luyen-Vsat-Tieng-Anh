import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Award, CheckCircle2, RotateCcw, AlertCircle } from 'lucide-react';
import vsatBank from './data/vsatBank.json';
import Header, { PARTS } from './components/Header';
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
  loadTotalStudySeconds,
  recordMockAttempt,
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

function createInitialPartState(db) {
  const state = {};
  for (const key of SOLO_PART_KEYS) {
    const { item, allCompleted, isLastRemaining } = pickNextUncompletedExercise(
      key,
      vsatBank[key],
      null,
      db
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
  const [activePart, setActivePart] = useState('part1');
  const [db, setDb] = useState(() => loadDatabase());
  const [partStates, setPartStates] = useState(() => createInitialPartState(loadDatabase()));
  const [toast, setToast] = useState(null); // { type: 'success' | 'error', text: string }
  const [chatOpen, setChatOpen] = useState(false);
  const [chatRequest, setChatRequest] = useState(null); // { code, nonce }
  const toastTimerRef = useRef(null);

  // Daily Task state (persisted in localStorage)
  const [dailyTask, setDailyTask] = useState(() => loadDailyTask());
  const [dailyStats, setDailyStats] = useState(() => getDailyBankStats());
  const [isDailyCompleting, setIsDailyCompleting] = useState(false);
  const [dailyPopoverOpen, setDailyPopoverOpen] = useState(false);
  const dailyClearTimerRef = useRef(null);

  // Study Stats & Real-Time Timer state (persisted in localStorage)
  const [dailyStudy, setDailyStudy] = useState(() => loadDailyStudy());
  const [totalStudySeconds, setTotalStudySeconds] = useState(() => loadTotalStudySeconds());
  const [lifetimeExercisesCount, setLifetimeExercisesCount] = useState(() =>
    loadLifetimeExercisesCount(loadDatabase().completedCodes)
  );
  const [lifetimeVocabCount, setLifetimeVocabCount] = useState(() =>
    loadLifetimeVocabCount(getDailyBankStats().vocabLearned)
  );
  const [lifetimePvCount, setLifetimePvCount] = useState(() =>
    loadLifetimePvCount(getDailyBankStats().phrasalLearned)
  );
  const [mockHistory, setMockHistory] = useState(() => loadMockHistory());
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

  // Real-time background study timer (ticks every 1 second)
  useEffect(() => {
    const timer = window.setInterval(() => {
      const today = getLocalDateKey();
      setDailyStudy((prev) =>
        prev.date !== today ? { date: today, seconds: 1 } : { date: today, seconds: prev.seconds + 1 }
      );
      setTotalStudySeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    saveDailyStudy(dailyStudy);
  }, [dailyStudy]);

  useEffect(() => {
    saveTotalStudySeconds(totalStudySeconds);
  }, [totalStudySeconds]);

  useEffect(() => {
    saveLifetimeExercisesCount(lifetimeExercisesCount);
  }, [lifetimeExercisesCount]);

  useEffect(() => {
    saveLifetimeVocabCount(lifetimeVocabCount);
  }, [lifetimeVocabCount]);

  useEffect(() => {
    saveLifetimePvCount(lifetimePvCount);
  }, [lifetimePvCount]);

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

  const counts = vsatBank.meta.counts;
  const totalBankCount =
    (counts.part1 || 0) + (counts.part2 || 0) + (counts.part3 || 0) + (counts.part4 || 0);

  const completedMap = useMemo(
    () => ({
      part1: getCompletedCodesForPart('part1', db),
      part2: getCompletedCodesForPart('part2', db),
      part3: getCompletedCodesForPart('part3', db),
      part4: getCompletedCodesForPart('part4', db),
    }),
    [db]
  );

  const activeMeta = useMemo(
    () => PARTS.find((p) => p.key === activePart),
    [activePart]
  );
  const activeTheme = PART_THEMES[activePart] || PART_THEMES.part1;

  const isMockTab = activePart === 'mock';
  const isSavedTab = activePart === 'saved';
  const isDailyTab = activePart === 'daily';
  const isStatsTab = activePart === 'stats';
  const isSoloPart = SOLO_PART_KEYS.includes(activePart);
  const mockStats = useMemo(() => getMockStats(mockHistory), [mockHistory]);
  const isExamLocked = isMockTab && mockStatus === 'running';
  const showDesktopSidebar = !(isMockTab && isExamStarted);

  const currentState = isSoloPart ? partStates[activePart] : null;
  const currentItem = currentState?.item || null;

  const doneCount = isSoloPart ? completedMap[activePart]?.length || 0 : 0;
  const allCompletedInPart = isSoloPart
    ? isPartFullyCompleted(activePart, vsatBank[activePart], db)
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
          })
        );
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [mockExam, mockAnswers, mockAttempt]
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
    const newExam = generateMockExam(vsatBank);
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

  const handleExitMock = useCallback(() => {
    setIsExamStarted(false);
    setMockStatus('idle');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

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

    setDb((prevDb) => markCodeCompleted(currentItem.code, prevDb));
    setLifetimeExercisesCount((prev) => prev + 1);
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
      vsatBank[activePart],
      currentItem?.code ?? null,
      db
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
    const nextDb = resetPartCompletedCodes(activePart, db);
    setDb(nextDb);

    const { item: nextItem, allCompleted, isLastRemaining } = pickNextUncompletedExercise(
      activePart,
      vsatBank[activePart],
      currentItem?.code ?? null,
      nextDb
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
    setDb((prevDb) => toggleSavedCode(code, prevDb));
  };

  const handleRemoveSaved = (code) => {
    setDb((prevDb) => removeSavedCode(code, prevDb));
  };

  const handleOpenSavedExercise = (rawCode) => {
    const found = findExerciseByCode(rawCode);
    if (!found) return;

    const completedSet = new Set(getCompletedCodesForPart(found.partKey, db));
    const totalInPart = vsatBank[found.partKey]?.length || 0;
    const remainingCount = Math.max(0, totalInPart - completedSet.size);

    setPartStates((prev) => ({
      ...prev,
      [found.partKey]: {
        item: found.item,
        allCompleted: isPartFullyCompleted(found.partKey, vsatBank[found.partKey], db),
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
            vsatBank[key],
            cur?.item?.code ?? null,
            nextDb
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
            allCompleted: isPartFullyCompleted(key, vsatBank[key], nextDb),
          };
        }
      }
      return updated;
    });
  };

  const handleExportDatabase = () => {
    try {
      const { filename, jsonString, payload } = exportDatabaseJSON(db);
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
      const result = importDatabaseJSON(text, 'replace');
      applyImportedDatabase(result.db);
      showToast(
        'success',
        `Đã khôi phục ${result.importedCompletedCount} bài đã làm & ${result.importedSavedCount} bài đã lưu.`
      );
    } catch (err) {
      showToast('error', err?.message || 'File sao lưu không hợp lệ.');
    }
  };

  return (
    <div className="min-h-screen flex flex-col overflow-x-clip">
      <Header
        activePart={activePart}
        onSelectPart={(key) => {
          if (key !== 'mock') {
            setIsExamStarted(false);
            if (mockStatus === 'submitted') {
              setMockStatus('idle');
            }
          }
          setActivePart(key);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        counts={counts}
        completedMap={completedMap}
        savedCount={db.savedCodes.length}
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

      <div className={`flex flex-1 flex-col ${showDesktopSidebar ? 'lg:pl-72' : ''}`}>
        <main
          className={
            isMockTab && isExamStarted
              ? 'mx-auto w-full max-w-none flex-1 space-y-3 px-2.5 py-3 sm:px-4 sm:py-4 md:px-6 lg:px-6 xl:px-10 lg:py-6'
              : 'mx-auto w-full max-w-7xl flex-1 space-y-3 px-2.5 py-3 sm:px-4 sm:py-4 md:px-6 lg:px-10'
          }
        >
        {isMockTab ? (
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
          />
        ) : isSavedTab ? (
          <SavedView
            db={db}
            totalBankCount={totalBankCount}
            onOpenExercise={handleOpenSavedExercise}
            onRemoveSaved={handleRemoveSaved}
            onExportDatabase={handleExportDatabase}
            onImportDatabaseFile={handleImportDatabaseFile}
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

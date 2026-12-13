import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Coffee,
  Home,
  Loader2,
  Maximize2,
  Send,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import { getSubjectById, getSubjectMockDurationMinutes } from '../config/subjects';
import { gradeEssay } from '../utils/essayGrader';
import { loadSubjectExamData } from '../utils/examStore';
import {
  MOCK_DURATION_SECONDS,
  createEmptyMockAnswers,
  getMockQuestionAnswerStatus,
  gradeMockExam,
} from '../utils/mockExam';
import { assembleUniqueMockExam } from '../utils/mockExamAssembler';
import { playDailyCompleteSound, playLockThudSound, playWrongSound } from '../utils/sound';
import { launchConfetti } from '../utils/confetti';
import ExamConstantsBanner from './ExamConstantsBanner';
import { formatTimeMMSS } from './Header';
import MockExamReport from './MockExamReport';
import Part1View from './Part1View';
import Part2View from './Part2View';
import Part3View from './Part3View';
import Part4View from './Part4View';

const BREAK_DURATION_SECONDS = 45 * 60; // 45 phút = 2700 giây
const VIOLATION_COOLDOWN_MS = 1500; // Chống đếm đúp trong 1.5 giây
const FULLSCREEN_GRACE_MS = 1200;

function isFullscreenActive() {
  if (typeof document === 'undefined') return false;
  return Boolean(
    document.fullscreenElement ||
      document.webkitFullscreenElement ||
      document.mozFullScreenElement ||
      document.msFullscreenElement
  );
}

function isFullscreenSupported() {
  if (typeof document === 'undefined') return false;
  const el = document.documentElement;
  return Boolean(
    el &&
      (typeof el.requestFullscreen === 'function' ||
        typeof el.webkitRequestFullscreen === 'function')
  );
}

async function requestExamFullscreen() {
  if (typeof document === 'undefined') return false;
  if (isFullscreenActive()) return true;
  const el = document.documentElement;
  try {
    if (typeof el?.requestFullscreen === 'function') {
      await el.requestFullscreen();
      return true;
    }
    if (typeof el?.webkitRequestFullscreen === 'function') {
      el.webkitRequestFullscreen();
      return true;
    }
  } catch {
    // Fallback cleanly (e.g., iOS Safari or permission restriction)
  }
  return false;
}

async function exitExamFullscreen() {
  if (typeof document === 'undefined') return;
  if (!isFullscreenActive()) return;
  try {
    if (typeof document.exitFullscreen === 'function') {
      await document.exitFullscreen();
    } else if (typeof document.webkitExitFullscreen === 'function') {
      document.webkitExitFullscreen();
    }
  } catch {
    // Ignore exit failures
  }
}

function formatViolationTime(date) {
  try {
    return date.toLocaleTimeString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return '';
  }
}

export default function ProctoredMockRunner({
  sessionId = '',
  subjectIds = [],
  examDataBySubject = {},
  onSubjectsLoaded = null,
  displayName = 'Bạn',
  soundEnabled = true,
  onSessionCompleted,
  onSessionDisqualified,
  onSessionEssayUpdated,
  onGoToSelfStudy,
  onStartNewSession,
  onCloseSession,
}) {
  const orderedSubjects = useMemo(
    () => subjectIds.map((id) => getSubjectById(id)).filter(Boolean),
    [subjectIds]
  );

  const loadedDataRef = useRef({ ...(examDataBySubject || {}) });
  useEffect(() => {
    loadedDataRef.current = { ...loadedDataRef.current, ...(examDataBySubject || {}) };
  }, [examDataBySubject]);

  // Build first subject's unique 4-part exam synchronously on mount if already cached
  const initialExam = useMemo(() => {
    const first = orderedSubjects[0];
    if (!first) return null;
    const bankExams = examDataBySubject?.[first.id]?.exams;
    if (!Array.isArray(bankExams) || bankExams.length === 0) return null;
    return assembleUniqueMockExam(bankExams, first);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [phase, setPhase] = useState(() => {
    if (initialExam) return 'exam';
    const first = orderedSubjects[0];
    const hasLoadedFirst = first && Array.isArray(examDataBySubject?.[first.id]?.exams);
    return hasLoadedFirst ? 'disqualified' : 'loading';
  }); // 'loading' | 'exam' | 'grading' | 'break' | 'disqualified' | 'report'
  const [currentIndex, setCurrentIndex] = useState(0);
  const [currentExam, setCurrentExam] = useState(initialExam);
  const [answers, setAnswers] = useState(() =>
    initialExam ? createEmptyMockAnswers(initialExam.subjectId, initialExam) : {}
  );
  const [secondsLeft, setSecondsLeft] = useState(
    () => initialExam?.durationSeconds || MOCK_DURATION_SECONDS
  );
  const [breakSecondsLeft, setBreakSecondsLeft] = useState(BREAK_DURATION_SECONDS);
  const [completedSubjects, setCompletedSubjects] = useState([]);
  const [activeQuestion, setActiveQuestion] = useState(1);
  const [isMobileBarOpen, setIsMobileBarOpen] = useState(false);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [essayGradingStatus, setEssayGradingStatus] = useState('');
  const [retryingSubjectId, setRetryingSubjectId] = useState(null);

  // Anti-cheat violation tracking
  const [violations, setViolations] = useState([]); // [{ strike, reason, time }]
  const [warningModalOpen, setWarningModalOpen] = useState(false);
  const [latestViolationReason, setLatestViolationReason] = useState('');

  // Refs for stable event listeners & anti-double-count
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const violationsCountRef = useRef(0);
  const violationsListRef = useRef([]);
  const warningModalOpenRef = useRef(false);
  warningModalOpenRef.current = warningModalOpen;
  const lastViolationAtRef = useRef(0);
  const graceUntilRef = useRef(Date.now() + FULLSCREEN_GRACE_MS);
  const enteredFullscreenRef = useRef(isFullscreenActive());
  const isSubmittingRef = useRef(false);
  const examEndAtRef = useRef(
    initialExam ? Date.now() + (initialExam.durationSeconds || MOCK_DURATION_SECONDS) * 1000 : null
  );
  const breakEndAtRef = useRef(null);
  const autoSubmittedIndexRef = useRef(-1);
  const scrollContainerRef = useRef(null);
  const sessionCompletedReportedRef = useRef(false);
  const sessionStartedAtRef = useRef(Date.now());
  const sessionRecordIdRef = useRef(
    sessionId || `proctored-${Date.now()}-${Math.floor(Math.random() * 1e5).toString(36)}`
  );

  const currentSubject = orderedSubjects[currentIndex] || null;
  const nextSubject = orderedSubjects[currentIndex + 1] || null;
  const totalSubjects = orderedSubjects.length;
  const isLiterature = currentSubject?.id === 'literature';
  const totalQuestions =
    currentExam?.totalQuestions || currentSubject?.mockQuestionCount || (isLiterature ? 21 : 25);
  const totalDurationSeconds =
    currentExam?.durationSeconds || currentSubject?.mockDurationSeconds || MOCK_DURATION_SECONDS;
  const questionNumbers = useMemo(
    () => Array.from({ length: totalQuestions }, (_, i) => i + 1),
    [totalQuestions]
  );

  // Lazy-load missing subject exam catalogs on mount (both first subject and preloading subsequent ones)
  useEffect(() => {
    let active = true;
    const missingIds = orderedSubjects
      .map((s) => s.id)
      .filter((id) => !Array.isArray(loadedDataRef.current?.[id]?.exams));

    if (missingIds.length === 0) {
      return undefined;
    }

    Promise.all(missingIds.map((id) => loadSubjectExamData(id)))
      .then((results) => {
        if (!active) return;
        const newlyLoaded = {};
        for (const data of results) {
          if (data?.subjectId) {
            newlyLoaded[data.subjectId] = data;
          }
        }
        loadedDataRef.current = { ...loadedDataRef.current, ...newlyLoaded };
        onSubjectsLoaded?.(newlyLoaded);

        if (phaseRef.current === 'loading') {
          const first = orderedSubjects[0];
          const bankExams = first ? loadedDataRef.current?.[first.id]?.exams || [] : [];
          const assembled = first ? assembleUniqueMockExam(bankExams, first) : null;
          if (!assembled) {
            phaseRef.current = 'disqualified';
            setPhase('disqualified');
            return;
          }
          const dur = assembled.durationSeconds || first.mockDurationSeconds || MOCK_DURATION_SECONDS;
          graceUntilRef.current = Date.now() + FULLSCREEN_GRACE_MS;
          examEndAtRef.current = Date.now() + dur * 1000;
          setCurrentExam(assembled);
          setAnswers(createEmptyMockAnswers(assembled.subjectId, assembled));
          setSecondsLeft(dur);
          phaseRef.current = 'exam';
          setPhase('exam');
        }
      })
      .catch(() => {
        if (active && phaseRef.current === 'loading') {
          phaseRef.current = 'disqualified';
          setPhase('disqualified');
        }
      });

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Request Fullscreen immediately on entering exam
  useEffect(() => {
    let active = true;
    if (phase === 'exam' && isFullscreenSupported()) {
      graceUntilRef.current = Date.now() + FULLSCREEN_GRACE_MS;
      requestExamFullscreen().then((ok) => {
        if (active && (ok || isFullscreenActive())) {
          enteredFullscreenRef.current = true;
        }
      });
    }
    return () => {
      active = false;
    };
  }, [phase, currentIndex]);

  // Ensure Fullscreen is exited on unmount
  useEffect(() => {
    return () => {
      exitExamFullscreen();
    };
  }, []);

  // Exam countdown timer (real-time via target timestamp; keeps ticking during Strike 1 modal)
  useEffect(() => {
    if (phase !== 'exam') {
      return undefined;
    }
    if (!examEndAtRef.current) {
      examEndAtRef.current = Date.now() + Math.max(0, secondsLeft) * 1000;
    }

    const syncExamTimer = () => {
      if (!examEndAtRef.current) return;
      const next = Math.max(0, Math.ceil((examEndAtRef.current - Date.now()) / 1000));
      setSecondsLeft((prev) => (prev === next ? prev : next));
    };

    syncExamTimer();
    const interval = window.setInterval(syncExamTimer, 500);
    return () => window.clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, currentIndex]);

  // 45-minute Break countdown timer
  useEffect(() => {
    if (phase !== 'break') {
      breakEndAtRef.current = null;
      return undefined;
    }
    if (!breakEndAtRef.current) {
      breakEndAtRef.current = Date.now() + BREAK_DURATION_SECONDS * 1000;
    }

    const syncBreakTimer = () => {
      if (!breakEndAtRef.current) return;
      const next = Math.max(0, Math.ceil((breakEndAtRef.current - Date.now()) / 1000));
      setBreakSecondsLeft((prev) => (prev === next ? prev : next));
    };

    syncBreakTimer();
    const interval = window.setInterval(syncBreakTimer, 500);
    return () => window.clearInterval(interval);
  }, [phase]);

  // Core violation handler with 1.5s debounce + modal mute + 2-strike disqualification
  const recordViolation = useCallback(
    (reason) => {
      if (phaseRef.current !== 'exam') return;
      if (isSubmittingRef.current) return;
      if (warningModalOpenRef.current) return;

      const now = Date.now();
      if (now < graceUntilRef.current) return;
      if (now - lastViolationAtRef.current < VIOLATION_COOLDOWN_MS) return;

      lastViolationAtRef.current = now;
      const nextCount = violationsCountRef.current + 1;
      violationsCountRef.current = nextCount;

      const entry = {
        strike: nextCount,
        reason,
        subjectName: currentSubject?.name || '',
        time: formatViolationTime(new Date(now)),
      };
      const nextViolations = [...violationsListRef.current, entry];
      violationsListRef.current = nextViolations;
      setViolations(nextViolations);
      setLatestViolationReason(reason);
      playLockThudSound();

      if (nextCount >= 2) {
        // Strike 2/2: immediately disqualify and discard ALL results
        const totalElapsed = Math.max(
          1,
          Math.round((Date.now() - sessionStartedAtRef.current) / 1000)
        );
        examEndAtRef.current = null;
        warningModalOpenRef.current = false;
        setWarningModalOpen(false);
        setConfirmSubmitOpen(false);
        setIsMobileBarOpen(false);
        setCompletedSubjects([]);
        phaseRef.current = 'disqualified';
        setPhase('disqualified');
        exitExamFullscreen();
        if (!sessionCompletedReportedRef.current) {
          sessionCompletedReportedRef.current = true;
          onSessionDisqualified?.({
            id: sessionRecordIdRef.current,
            subjectIds: orderedSubjects.map((s) => s.id),
            totalTimeSpent: totalElapsed,
            violations: nextViolations,
          });
        }
      } else {
        // Strike 1/2: show warning modal while timer continues running
        warningModalOpenRef.current = true;
        setWarningModalOpen(true);
      }
    },
    [currentSubject?.name, onSessionDisqualified, orderedSubjects]
  );

  // Proctoring listeners: visibilitychange, window.blur, fullscreenchange (active ONLY during 'exam')
  useEffect(() => {
    if (phase !== 'exam') return undefined;

    const handleVisibilityChange = () => {
      if (document.hidden) {
        recordViolation('Chuyển sang tab khác hoặc thu nhỏ trình duyệt');
      }
    };

    const handleWindowBlur = () => {
      // Short micro-delay avoids false trigger if blur fires simultaneously with visibilitychange
      recordViolation('Rời khỏi cửa sổ phòng thi (chuyển sang ứng dụng/cửa sổ khác)');
    };

    const handleFullscreenChange = () => {
      if (isFullscreenActive()) {
        enteredFullscreenRef.current = true;
      } else if (enteredFullscreenRef.current) {
        recordViolation('Thoát chế độ toàn màn hình (nhấn phím Esc)');
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
    };
  }, [phase, recordViolation]);

  // Block beforeunload & browser Back button during 'exam'
  useEffect(() => {
    if (phase !== 'exam') return undefined;

    const handleBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = '';
      return '';
    };

    try {
      window.history.pushState({ vsatProctoredExam: true }, '');
    } catch {
      // Ignore history API restrictions
    }

    const handlePopState = () => {
      if (phaseRef.current === 'exam') {
        try {
          window.history.pushState({ vsatProctoredExam: true }, '');
        } catch {
          // Ignore
        }
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('popstate', handlePopState);
    };
  }, [phase]);

  // Resume from Strike 1 warning modal
  const handleResumeAfterWarning = async () => {
    graceUntilRef.current = Date.now() + FULLSCREEN_GRACE_MS;
    lastViolationAtRef.current = Date.now();
    if (isFullscreenSupported()) {
      const ok = await requestExamFullscreen();
      if (ok || isFullscreenActive()) {
        enteredFullscreenRef.current = true;
      }
    }
    warningModalOpenRef.current = false;
    setWarningModalOpen(false);
  };

  // Submit current subject
  const handleSubmitCurrentSubject = useCallback(
    async (isAuto = false) => {
      if (!currentExam || !currentSubject || isSubmittingRef.current) return;
      if (phaseRef.current !== 'exam') return;

      isSubmittingRef.current = true;
      setConfirmSubmitOpen(false);
      setIsMobileBarOpen(false);
      setWarningModalOpen(false);
      warningModalOpenRef.current = false;

      const remaining = examEndAtRef.current
        ? Math.max(0, Math.ceil((examEndAtRef.current - Date.now()) / 1000))
        : secondsLeft;
      const elapsedSeconds = Math.max(1, totalDurationSeconds - remaining);
      examEndAtRef.current = null;

      phaseRef.current = 'grading';
      setPhase('grading');

      try {
        let essayGradeResult = null;
        if (currentExam.subjectId === 'literature' && currentExam.part4Item) {
          setEssayGradingStatus('grading');
          essayGradeResult = await gradeEssay({
            prompt: currentExam.part4Item.prompt || '',
            rubric: currentExam.part4Item.rubric,
            keywords: currentExam.part4Item.keywords || [],
            outlineHint: currentExam.part4Item.outlineHint || '',
            essayText: answers?.part4?.text || '',
            onStatusChange: setEssayGradingStatus,
          });
        }

        const graded = gradeMockExam(currentExam, answers, { essayGradeResult });
        const finishedRecord = {
          subjectConfig: currentSubject,
          exam: currentExam,
          answers,
          result: graded,
          elapsedSeconds,
          autoSubmitted: Boolean(isAuto),
          submittedAt: new Date().toISOString(),
        };

        const nextCompleted = [...completedSubjects, finishedRecord];
        setCompletedSubjects(nextCompleted);

        const hasNext = currentIndex + 1 < orderedSubjects.length;
        if (hasNext) {
          // Enter 45-minute break (proctoring paused)
          breakEndAtRef.current = Date.now() + BREAK_DURATION_SECONDS * 1000;
          setBreakSecondsLeft(BREAK_DURATION_SECONDS);
          phaseRef.current = 'break';
          setPhase('break');
        } else {
          // Final subject finished -> Exit fullscreen & show comprehensive report
          await exitExamFullscreen();
          phaseRef.current = 'report';
          setPhase('report');
          if (!sessionCompletedReportedRef.current) {
            sessionCompletedReportedRef.current = true;
            onSessionCompleted?.(nextCompleted, { sessionId: sessionRecordIdRef.current });
          }
          const avgPct =
            nextCompleted.reduce((s, r) => s + (r.result?.overallPct || 0), 0) /
            Math.max(1, nextCompleted.length);
          if (avgPct >= 50) {
            playDailyCompleteSound(soundEnabled);
            launchConfetti({ intensity: 'high' });
          } else {
            playWrongSound(soundEnabled);
          }
        }
      } finally {
        isSubmittingRef.current = false;
        setEssayGradingStatus('');
      }
    },
    [
      currentExam,
      currentSubject,
      secondsLeft,
      totalDurationSeconds,
      answers,
      completedSubjects,
      currentIndex,
      orderedSubjects.length,
      onSessionCompleted,
      soundEnabled,
    ]
  );

  // Auto-submit when countdown reaches 0
  useEffect(() => {
    if (
      phase === 'exam' &&
      secondsLeft === 0 &&
      !isSubmittingRef.current &&
      autoSubmittedIndexRef.current !== currentIndex
    ) {
      autoSubmittedIndexRef.current = currentIndex;
      handleSubmitCurrentSubject(true);
    }
  }, [phase, secondsLeft, currentIndex, handleSubmitCurrentSubject]);

  // Start next subject from 45-minute break screen
  const handleStartNextSubject = async () => {
    const nextIdx = currentIndex + 1;
    const targetSubject = orderedSubjects[nextIdx];
    if (!targetSubject) return;

    let bankExams = loadedDataRef.current?.[targetSubject.id]?.exams;
    if (!Array.isArray(bankExams)) {
      const data = await loadSubjectExamData(targetSubject.id);
      if (data?.subjectId) {
        loadedDataRef.current = { ...loadedDataRef.current, [data.subjectId]: data };
        onSubjectsLoaded?.({ [data.subjectId]: data });
      }
      bankExams = data?.exams || [];
    }
    const assembled = assembleUniqueMockExam(bankExams, targetSubject);
    if (!assembled) return;

    graceUntilRef.current = Date.now() + FULLSCREEN_GRACE_MS;
    lastViolationAtRef.current = Date.now();
    if (isFullscreenSupported()) {
      const ok = await requestExamFullscreen();
      if (ok || isFullscreenActive()) {
        enteredFullscreenRef.current = true;
      }
    }

    const dur = assembled.durationSeconds || targetSubject.mockDurationSeconds || MOCK_DURATION_SECONDS;
    examEndAtRef.current = Date.now() + dur * 1000;
    breakEndAtRef.current = null;
    setCurrentIndex(nextIdx);
    setCurrentExam(assembled);
    setAnswers(createEmptyMockAnswers(assembled.subjectId, assembled));
    setSecondsLeft(dur);
    setActiveQuestion(1);
    setConfirmSubmitOpen(false);
    setIsMobileBarOpen(false);
    phaseRef.current = 'exam';
    setPhase('exam');

    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({ top: 0, behavior: 'auto' });
    }
  };

  // Retry AI essay grading from within the final report
  const handleRetryReportAiEssay = async (entryIndex) => {
    const target = completedSubjects[entryIndex];
    if (!target || target.subjectConfig?.id !== 'literature' || !target.exam?.part4Item) return;
    if (retryingSubjectId) return;

    setRetryingSubjectId(target.subjectConfig.id);
    setEssayGradingStatus('grading');
    try {
      const essayGradeResult = await gradeEssay({
        prompt: target.exam.part4Item.prompt || '',
        rubric: target.exam.part4Item.rubric,
        keywords: target.exam.part4Item.keywords || [],
        outlineHint: target.exam.part4Item.outlineHint || '',
        essayText: target.answers?.part4?.text || '',
        onStatusChange: setEssayGradingStatus,
      });
      const updatedResult = gradeMockExam(target.exam, target.answers, { essayGradeResult });
      setCompletedSubjects((prev) =>
        prev.map((item, idx) => (idx === entryIndex ? { ...item, result: updatedResult } : item))
      );
      onSessionEssayUpdated?.(sessionRecordIdRef.current, entryIndex, {
        score: updatedResult.totalScore,
        essayGradeResult: updatedResult.part4Grade,
      });
    } finally {
      setRetryingSubjectId(null);
      setEssayGradingStatus('');
    }
  };

  // =========================================================================
  // RENDER: LOADING EXAM DATA
  // =========================================================================
  if (phase === 'loading') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#F8FAFC] p-4 dark:bg-slate-950">
        <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-lg dark:border-slate-800 dark:bg-slate-900">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-blue-200 bg-blue-50 text-blue-600 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-400">
            <Loader2 className="h-6 w-6 animate-spin" strokeWidth={2.5} />
          </div>
          <h2 className="mt-3 text-base font-bold text-slate-900 dark:text-slate-100">
            Đang chuẩn bị đề thi thử V-SAT...
          </h2>
          <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
            Đang tải dữ liệu môn {orderedSubjects[0]?.name || 'đầu tiên'}
          </p>
          <button
            type="button"
            data-sound="back"
            onClick={() => onCloseSession?.()}
            className="mt-4 inline-flex h-9 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 cursor-pointer"
          >
            Thoát về Trang chủ
          </button>
        </div>
      </div>
    );
  }

  // =========================================================================
  // RENDER: FINAL REPORT
  // =========================================================================
  if (phase === 'report') {
    return (
      <div className="fixed inset-0 z-50 overflow-y-auto bg-[#F8FAFC] dark:bg-slate-950">
        <MockExamReport
          completedSubjects={completedSubjects}
          displayName={displayName}
          retryingSubjectId={retryingSubjectId}
          essayGradingStatus={essayGradingStatus}
          onRetryAiEssay={handleRetryReportAiEssay}
          onGoToSelfStudy={(subjId) => onGoToSelfStudy?.(subjId)}
          onStartNewSession={() => onStartNewSession?.()}
          onGoHome={() => onCloseSession?.()}
        />
      </div>
    );
  }

  // =========================================================================
  // RENDER: DISQUALIFIED (2nd VIOLATION)
  // =========================================================================
  if (phase === 'disqualified') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#F8FAFC] p-4 dark:bg-slate-950">
        <div className="w-full max-w-lg rounded-2xl border border-rose-200 bg-white p-6 shadow-lg dark:border-rose-900/70 dark:bg-slate-900 sm:p-7">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-rose-200 bg-rose-50 text-rose-600 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-400">
            <ShieldAlert className="h-7 w-7" strokeWidth={2.2} />
          </div>

          <div className="mt-4 text-center">
            <span className="inline-flex items-center rounded-full border border-rose-200 bg-rose-50 px-3 py-0.5 text-xs font-bold text-rose-600 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-400">
              Vi phạm quy chế 2/2 lần
            </span>
            <h1 className="mt-2.5 text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-xl">
              Kỳ thi thử đã bị hủy do vi phạm quy chế 2 lần
            </h1>
            <p className="mt-1.5 text-xs font-medium leading-relaxed text-slate-600 dark:text-slate-400 sm:text-sm">
              Toàn bộ kết quả của phiên thi thử này đã bị hủy bỏ (không chấm điểm và ghi nhận trạng thái Đã hủy do vi phạm trong lịch sử).
            </p>
          </div>

          {violations.length > 0 && (
            <div className="mt-5 space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Nhật ký vi phạm được ghi nhận
              </p>
              {violations.map((v, idx) => (
                <div
                  key={idx}
                  className="flex items-start justify-between gap-2 rounded-lg border border-rose-100 bg-white px-3 py-2 text-xs dark:border-rose-900/40 dark:bg-slate-900"
                >
                  <div className="min-w-0">
                    <span className="font-bold text-rose-600 dark:text-rose-400">
                      Lần {v.strike}/2
                    </span>
                    {v.subjectName && (
                      <span className="ml-1.5 text-slate-500">({v.subjectName})</span>
                    )}
                    <p className="mt-0.5 font-medium text-slate-700 dark:text-slate-200">
                      {v.reason}
                    </p>
                  </div>
                  <span className="shrink-0 font-mono text-[11px] font-semibold tabular-nums text-slate-500">
                    {v.time}
                  </span>
                </div>
              ))}
            </div>
          )}

          <div className="mt-6 flex justify-center">
            <button
              type="button"
              data-sound="back"
              onClick={() => onCloseSession?.()}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-blue-700 cursor-pointer"
            >
              <Home className="h-4 w-4" strokeWidth={2.2} />
              <span>Quay về trang chủ</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // RENDER: 45-MINUTE BREAK BETWEEN SUBJECTS (Cobalt timer, NEVER red!)
  // =========================================================================
  if (phase === 'break') {
    const breakFinished = breakSecondsLeft <= 0;
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#F8FAFC] p-4 dark:bg-slate-950">
        <div className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-lg dark:border-slate-800 dark:bg-slate-900 sm:p-8">
          <div className="flex flex-col items-center text-center">
            <div className="flex h-13 w-13 items-center justify-center rounded-2xl border border-blue-200 bg-blue-50 text-blue-600 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-400">
              <Coffee className="h-6 w-6" strokeWidth={2.2} />
            </div>

            <span className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3 py-0.5 text-xs font-bold text-blue-700 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              Nghỉ giải lao giữa ca thi · Tạm dừng giám sát
            </span>

            <h1 className="mt-2.5 text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              {breakFinished
                ? 'Đã hết thời gian nghỉ giải lao!'
                : 'Thời gian nghỉ giữa các môn thi'}
            </h1>
            <p className="mt-1 text-xs font-medium text-slate-600 dark:text-slate-400 sm:text-sm">
              Bạn vừa nộp xong môn <strong className="text-slate-900 dark:text-slate-100">{currentSubject?.name}</strong>. Hãy thư giãn hoặc bắt đầu ngay môn tiếp theo.
            </p>

            {/* Cobalt 45:00 Countdown — explicitly NO red styling */}
            <div className="mt-5 w-full rounded-2xl border border-blue-200 bg-blue-50/50 px-5 py-5 dark:border-blue-900/70 dark:bg-blue-950/30">
              <p className="text-[11px] font-bold uppercase tracking-wider text-blue-700 dark:text-blue-300">
                Đồng hồ nghỉ giải lao
              </p>
              <p className="mt-1 text-4xl font-bold tabular-nums tracking-tight text-blue-600 dark:text-blue-400 sm:text-5xl">
                {formatTimeMMSS(breakSecondsLeft)}
              </p>
            </div>

            {/* Subject Itinerary Progress */}
            <div className="mt-5 w-full space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-left dark:border-slate-800 dark:bg-slate-800/40">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Tiến độ kỳ thi ({completedSubjects.length}/{totalSubjects} môn đã hoàn thành)
              </p>
              <div className="flex flex-wrap items-center gap-2">
                {orderedSubjects.map((subj, idx) => {
                  const isDone = idx <= currentIndex;
                  const isNext = idx === currentIndex + 1;
                  return (
                    <span
                      key={subj.id}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                        isDone
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                          : isNext
                            ? 'border-blue-300 bg-blue-50 text-blue-700 dark:border-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                            : 'border-slate-200 bg-white text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400'
                      }`}
                    >
                      {isDone ? (
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                      ) : (
                        <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-blue-600 text-[10px] font-bold text-white">
                          {idx + 1}
                        </span>
                      )}
                      <span>
                        {subj.name} ({getSubjectMockDurationMinutes(subj)}p)
                      </span>
                    </span>
                  );
                })}
              </div>
              {nextSubject && (
                <p className="pt-1 text-xs font-medium text-slate-600 dark:text-slate-300">
                  Môn tiếp theo:{' '}
                  <strong className="font-bold text-slate-900 dark:text-slate-100">
                    {nextSubject.name} — {getSubjectMockDurationMinutes(nextSubject)} phút
                  </strong>{' '}
                  (Đề ghép ngẫu nhiên 4 phần độc nhất).
                </p>
              )}
            </div>

            <button
              type="button"
              data-sound="magic"
              onClick={handleStartNextSubject}
              className="mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-700 active:bg-blue-800 cursor-pointer"
            >
              <Maximize2 className="h-4 w-4" strokeWidth={2.2} />
              <span>
                {breakFinished
                  ? `Vào thi môn tiếp theo ngay (${nextSubject?.name || ''})`
                  : `Bỏ qua thời gian nghỉ — Thi ${nextSubject?.name || 'môn tiếp theo'} ngay`}
              </span>
              <ArrowRight className="h-4 w-4" strokeWidth={2.3} />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // RENDER: GRADING OVERLAY
  // =========================================================================
  if (phase === 'grading') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#F8FAFC] p-4 dark:bg-slate-950">
        <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-lg dark:border-slate-800 dark:bg-slate-900">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-blue-200 bg-blue-50 text-blue-600 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-400">
            <Loader2 className="h-6 w-6 animate-spin" strokeWidth={2.3} />
          </div>
          <h2 className="mt-3 text-base font-bold text-slate-900 dark:text-slate-100">
            Đang thu bài &amp; chấm điểm {currentSubject?.name}
          </h2>
          <p className="mt-1 text-xs font-medium text-slate-600 dark:text-slate-400">
            {isLiterature
              ? essayGradingStatus === 'retrying'
                ? 'Đang tự động kết nối lại với giám khảo AI cho Câu 21...'
                : 'Giám khảo AI đang chấm đoạn văn Nghị luận xã hội Câu 21...'
              : 'Hệ thống đang tổng hợp kết quả và phân tích chi tiết...'}
          </p>
        </div>
      </div>
    );
  }

  // =========================================================================
  // RENDER: ACTIVE PROCTORED EXAM ('exam') — ZERO EXIT BUTTONS
  // =========================================================================
  const { statuses, answeredQuestions } = getMockQuestionAnswerStatus(currentExam, answers);
  const isLowTime = secondsLeft < 300;
  const partMeta = currentSubject?.partMeta;
  const part1Items = currentExam?.part1Items || [];
  const part2Clusters = currentExam?.part2Clusters || [];
  const part3Items = currentExam?.part3Items || [];

  const jumpToQuestion = (qNum) => {
    setActiveQuestion(qNum);
    setIsMobileBarOpen(false);
    const el = document.getElementById(`proctored-q-${qNum}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const getQuestionBtnClass = (qNum) => {
    if (qNum === activeQuestion) {
      return 'border-blue-600 bg-blue-50 text-blue-700 dark:border-blue-500 dark:bg-blue-950/70 dark:text-blue-300';
    }
    if (statuses[qNum] === 'done') {
      return 'border-blue-600 bg-blue-600 text-white';
    }
    if (statuses[qNum] === 'partial') {
      return 'border-amber-400 bg-amber-50 text-amber-800 dark:border-amber-600 dark:bg-amber-950/50 dark:text-amber-300';
    }
    return 'border-slate-200 bg-white text-slate-600 hover:border-blue-300 hover:bg-blue-50/40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300';
  };

  return (
    <div
      ref={scrollContainerRef}
      className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-[#F8FAFC] dark:bg-slate-950"
    >
      {/* Locked Minimal Exam Header — NO Home, NO Back, NO Exit */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/95">
        <div className="h-[2px] w-full bg-blue-600" />
        <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-2 px-3 sm:h-16 sm:px-5 lg:px-8">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1 text-[11px] font-bold tabular-nums text-white">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>
                Môn {currentIndex + 1}/{totalSubjects}
              </span>
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-slate-900 dark:text-slate-100 sm:text-base">
                Thi thử {currentSubject?.name}
              </p>
              <p className="hidden truncate font-mono text-[11px] font-medium text-slate-500 dark:text-slate-400 sm:block">
                Mã đề: {currentExam?.assembledCode} · Đề ghép 4 phần độc nhất
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            {/* Violation Counter Pill */}
            <span
              className={`hidden items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-bold tabular-nums sm:inline-flex ${
                violations.length > 0
                  ? 'border-rose-200 bg-rose-50 text-rose-600 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-400'
                  : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              <ShieldAlert className="h-3.5 w-3.5" />
              <span>Vi phạm: {violations.length}/2</span>
            </span>

            {/* Countdown Timer */}
            <div
              className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-sm font-bold tabular-nums ${
                isLowTime
                  ? 'border-rose-300 bg-rose-50 text-rose-600 animate-pulse dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-400'
                  : 'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300'
              }`}
            >
              <Clock className="h-4 w-4 shrink-0" strokeWidth={2.2} />
              <span>{formatTimeMMSS(secondsLeft)}</span>
            </div>

            {/* Mobile Question Palette Toggle */}
            <button
              type="button"
              data-sound="tick"
              onClick={() => setIsMobileBarOpen((prev) => !prev)}
              aria-expanded={isMobileBarOpen}
              className="inline-flex h-9 items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-bold tabular-nums text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 lg:hidden cursor-pointer"
            >
              <span>
                {answeredQuestions}/{totalQuestions}
              </span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-200 ${
                  isMobileBarOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {/* Primary Submit Button (ONLY exit path from exam) */}
            <button
              type="button"
              data-sound="none"
              onClick={() => setConfirmSubmitOpen(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-blue-700 sm:h-10 sm:px-4 sm:text-sm cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" strokeWidth={2.2} />
              <span>Nộp bài</span>
            </button>
          </div>
        </div>

        {/* Mobile/Tablet Collapsible Question Palette */}
        {isMobileBarOpen && (
          <div className="border-t border-slate-200 bg-white px-3 py-3 shadow-md dark:border-slate-800 dark:bg-slate-900 lg:hidden">
            <div className="mb-2 flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-400">
              <span>Bảng câu hỏi (1–{totalQuestions})</span>
              <span className={violations.length > 0 ? 'font-bold text-rose-600' : ''}>
                Vi phạm: {violations.length}/2
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {questionNumbers.map((qNum) => (
                <button
                  key={`m-pq-${qNum}`}
                  type="button"
                  data-sound="tick"
                  onClick={() => jumpToQuestion(qNum)}
                  className={`flex h-8 w-8 items-center justify-center rounded-lg border text-xs font-bold tabular-nums transition-colors cursor-pointer ${getQuestionBtnClass(
                    qNum
                  )}`}
                >
                  {qNum}
                </button>
              ))}
            </div>
          </div>
        )}
      </header>

      {/* Exam Body */}
      <main className="mx-auto w-full max-w-[1440px] flex-1 px-3 py-4 sm:px-5 sm:py-6 lg:px-8">
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          {/* Left: Full 4-Part Exam Paper */}
          <div className="space-y-6 lg:col-span-9">
            {currentSubject?.examConstantsNote && (
              <ExamConstantsBanner note={currentSubject.examConstantsNote} />
            )}

            {/* PART 1 */}
            <section className="space-y-4">
              <div className="rounded-2xl border border-blue-200 bg-blue-50/70 px-4 py-3 dark:border-blue-900 dark:bg-blue-950/30">
                <h2 className="text-sm font-bold text-blue-900 dark:text-blue-200 sm:text-base">
                  {partMeta?.part1?.mockTitle || 'PHẦN I – Đúng / Sai'}
                </h2>
                <p className="mt-0.5 text-xs font-medium text-blue-700 dark:text-blue-300">
                  {partMeta?.part1?.mockSub ||
                    'Thang điểm V-SAT: 1 ý = 1đ, 2 ý = 2đ, 3 ý = 3đ, 4 ý = 6đ.'}
                </p>
              </div>

              {part1Items.map((item, idx) => (
                <Part1View
                  key={`${currentExam.id}-p1-${idx}`}
                  item={item}
                  answers={answers?.part1?.[idx] || {}}
                  isRevealed={false}
                  gradeResult={null}
                  onChange={(nextAns) =>
                    setAnswers((prev) => ({
                      ...(prev || {}),
                      part1: { ...(prev?.part1 || {}), [idx]: nextAns },
                    }))
                  }
                  questionNumber={item.number ?? idx + 1}
                  anchorId={`proctored-q-${item.number ?? idx + 1}`}
                  examLargeDesktop
                  subjectConfig={currentSubject}
                />
              ))}
            </section>

            {/* PART 2 */}
            <section className="space-y-4">
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 dark:border-emerald-900 dark:bg-emerald-950/30">
                <h2 className="text-sm font-bold text-emerald-900 dark:text-emerald-200 sm:text-base">
                  {partMeta?.part2?.mockTitle || 'PHẦN II – Trắc nghiệm / Đọc hiểu'}
                </h2>
                <p className="mt-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                  {partMeta?.part2?.mockSub || 'Mỗi câu trắc nghiệm đúng = 6đ.'}
                </p>
              </div>

              {part2Clusters.length > 0 ? (
                <div className="space-y-5">
                  {part2Clusters.map((cluster, cIdx) => (
                    <Part2View
                      key={`${currentExam.id}-p2-c${cIdx}`}
                      item={cluster}
                      answers={answers?.part2Clusters?.[cIdx] || { tf: {}, mcq: {} }}
                      isRevealed={false}
                      gradeResult={null}
                      onChange={(nextAns) =>
                        setAnswers((prev) => {
                          const prevClusters = Array.isArray(prev?.part2Clusters)
                            ? prev.part2Clusters
                            : [{ tf: {}, mcq: {} }, { tf: {}, mcq: {} }];
                          const nextClusters = [...prevClusters];
                          nextClusters[cIdx] = nextAns;
                          return { ...(prev || {}), part2Clusters: nextClusters };
                        })
                      }
                      anchorPrefix="proctored-q-"
                      examLargeDesktop
                      subjectConfig={currentSubject}
                    />
                  ))}
                </div>
              ) : (
                currentExam?.part2Item && (
                  <Part2View
                    key={`${currentExam.id}-p2`}
                    item={currentExam.part2Item}
                    answers={answers?.part2 || { tf: {}, mcq: {} }}
                    isRevealed={false}
                    gradeResult={null}
                    onChange={(nextAns) =>
                      setAnswers((prev) => ({ ...(prev || {}), part2: nextAns }))
                    }
                    anchorPrefix="proctored-q-"
                    examLargeDesktop
                    subjectConfig={currentSubject}
                  />
                )
              )}
            </section>

            {/* PART 3 */}
            <section className="space-y-4">
              <div className="rounded-2xl border border-amber-200 bg-amber-50/70 px-4 py-3 dark:border-amber-900 dark:bg-amber-950/30">
                <h2 className="text-sm font-bold text-amber-900 dark:text-amber-200 sm:text-base">
                  {partMeta?.part3?.mockTitle || 'PHẦN III – Ghép nối 4×6'}
                </h2>
                <p className="mt-0.5 text-xs font-medium text-amber-800 dark:text-amber-300">
                  {partMeta?.part3?.mockSub || 'Mỗi cặp ghép đúng = 1.5đ, tối đa 6đ/câu (tổng 30đ).'}
                </p>
              </div>

              {part3Items.map((item, idx) => (
                <Part3View
                  key={`${currentExam.id}-p3-${idx}`}
                  item={item}
                  answers={answers?.part3?.[idx] || {}}
                  isRevealed={false}
                  gradeResult={null}
                  onChange={(nextAns) =>
                    setAnswers((prev) => ({
                      ...(prev || {}),
                      part3: { ...(prev?.part3 || {}), [idx]: nextAns },
                    }))
                  }
                  questionNumber={item.number ?? 16 + idx}
                  anchorId={`proctored-q-${item.number ?? 16 + idx}`}
                  examLargeDesktop
                />
              ))}
            </section>

            {/* PART 4 */}
            {currentExam?.part4Item && (
              <section className="space-y-4">
                <div className="rounded-2xl border border-slate-300 bg-slate-100 px-4 py-3 dark:border-slate-700 dark:bg-slate-800/80">
                  <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 sm:text-base">
                    {partMeta?.part4?.mockTitle || 'PHẦN IV'}
                  </h2>
                  <p className="mt-0.5 text-xs font-medium text-slate-600 dark:text-slate-400">
                    {partMeta?.part4?.mockSub || 'Tổng 30 điểm.'}
                  </p>
                </div>

                <Part4View
                  key={`${currentExam.id}-p4`}
                  item={currentExam.part4Item}
                  answers={answers?.part4 || {}}
                  isRevealed={false}
                  gradeResult={null}
                  onChange={(nextAns) =>
                    setAnswers((prev) => ({ ...(prev || {}), part4: nextAns }))
                  }
                  startNumber={21}
                  anchorPrefix="proctored-q-"
                  embeddedInMock
                  examLargeDesktop
                  subjectConfig={currentSubject}
                />
              </section>
            )}
          </div>

          {/* Right Sticky Sidebar (Desktop lg+) — NO Exit button */}
          <aside className="hidden lg:sticky lg:top-20 lg:col-span-3 lg:block">
            <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
                <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Phiếu làm bài
                </span>
                <span className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold text-blue-700 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300">
                  Đang giám sát
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/50">
                  <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    Tiến độ
                  </p>
                  <p className="mt-0.5 text-lg font-bold tabular-nums text-slate-900 dark:text-slate-100">
                    {answeredQuestions}/{totalQuestions}
                  </p>
                </div>
                <div
                  className={`rounded-xl border p-3 ${
                    violations.length > 0
                      ? 'border-rose-200 bg-rose-50 dark:border-rose-900/60 dark:bg-rose-950/40'
                      : 'border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-800/50'
                  }`}
                >
                  <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    Vi phạm
                  </p>
                  <p
                    className={`mt-0.5 text-lg font-bold tabular-nums ${
                      violations.length > 0
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {violations.length}/2
                  </p>
                </div>
              </div>

              <div>
                <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Danh sách câu (1–{totalQuestions})
                </p>
                <div className="grid grid-cols-5 gap-1.5">
                  {questionNumbers.map((qNum) => (
                    <button
                      key={`d-pq-${qNum}`}
                      type="button"
                      data-sound="tick"
                      onClick={() => jumpToQuestion(qNum)}
                      className={`flex aspect-square items-center justify-center rounded-lg border text-xs font-bold tabular-nums transition-colors cursor-pointer ${getQuestionBtnClass(
                        qNum
                      )}`}
                    >
                      {qNum}
                    </button>
                  ))}
                </div>
              </div>

              <div className="border-t border-slate-200 pt-3 dark:border-slate-800">
                <button
                  type="button"
                  data-sound="none"
                  onClick={() => setConfirmSubmitOpen(true)}
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-blue-700 cursor-pointer"
                >
                  <Send className="h-4 w-4" strokeWidth={2.2} />
                  <span>Nộp bài {currentSubject?.name}</span>
                </button>
                <p className="mt-2 text-center text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Không thể rời phòng thi khi chưa nộp bài.
                </p>
              </div>
            </div>
          </aside>
        </div>
      </main>

      {/* Confirm Submit Modal */}
      {confirmSubmitOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="proctored-confirm-submit-title"
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]"
        >
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-blue-200 bg-blue-50 text-blue-600 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-400">
                <Send className="h-5 w-5" strokeWidth={2.2} />
              </span>
              <div>
                <h3
                  id="proctored-confirm-submit-title"
                  className="text-base font-bold text-slate-900 dark:text-slate-100"
                >
                  Xác nhận nộp bài {currentSubject?.name}?
                </h3>
                <p className="mt-1 text-xs font-medium leading-relaxed text-slate-600 dark:text-slate-400">
                  {answeredQuestions < totalQuestions ? (
                    <>
                      Bạn mới hoàn thành{' '}
                      <strong className="font-bold text-rose-600 dark:text-rose-400">
                        {answeredQuestions}/{totalQuestions} câu
                      </strong>{' '}
                      (còn {totalQuestions - answeredQuestions} câu chưa làm đủ). Sau khi nộp không thể chỉnh sửa.
                    </>
                  ) : (
                    <>
                      Bạn đã hoàn thành đủ{' '}
                      <strong className="font-bold text-emerald-600 dark:text-emerald-400">
                        {answeredQuestions}/{totalQuestions} câu
                      </strong>
                      . Xác nhận nộp bài ngay?
                    </>
                  )}
                </p>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                data-sound="back"
                onClick={() => setConfirmSubmitOpen(false)}
                className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
              >
                Tiếp tục làm bài
              </button>
              <button
                type="button"
                data-sound="none"
                onClick={() => handleSubmitCurrentSubject(false)}
                className="h-10 rounded-xl bg-blue-600 px-3 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
              >
                Xác nhận nộp bài
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Strike 1/2 Proctoring Warning Modal (rose-600 accent, timer keeps running) */}
      {warningModalOpen && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="proctored-warning-title"
          className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/70 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-md rounded-2xl border border-rose-200 bg-white p-6 shadow-2xl dark:border-rose-900/70 dark:bg-slate-900">
            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-600 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-400">
                <AlertTriangle className="h-6 w-6" strokeWidth={2.2} />
              </span>
              <div className="min-w-0">
                <span className="inline-flex items-center rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-[11px] font-bold text-rose-600 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-400">
                  Cảnh báo vi phạm lần 1/2
                </span>
                <h3
                  id="proctored-warning-title"
                  className="mt-1.5 text-base font-bold text-slate-900 dark:text-slate-100"
                >
                  Phát hiện rời khỏi phòng thi!
                </h3>
                <p className="mt-1 text-xs font-semibold text-rose-600 dark:text-rose-400">
                  Lý do: {latestViolationReason}
                </p>
                <p className="mt-2 text-xs font-medium leading-relaxed text-slate-600 dark:text-slate-300">
                  Đồng hồ bài thi vẫn đang chạy thực tế ({formatTimeMMSS(secondsLeft)}).{' '}
                  <strong className="font-bold text-rose-600 dark:text-rose-400">
                    Còn 1 lần vi phạm nữa toàn bộ kết quả kỳ thi thử sẽ bị hủy.
                  </strong>
                </p>
              </div>
            </div>

            <button
              type="button"
              data-sound="magic"
              onClick={handleResumeAfterWarning}
              className="mt-5 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-blue-700 cursor-pointer"
            >
              <Maximize2 className="h-4 w-4" strokeWidth={2.2} />
              <span>Quay lại toàn màn hình &amp; Tiếp tục thi</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

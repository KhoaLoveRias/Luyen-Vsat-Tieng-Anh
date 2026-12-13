import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Check,
  ChevronDown,
  ClipboardCheck,
  Clock,
  Eye,
  Lightbulb,
  Loader2,
  LogOut,
  RefreshCw,
  Rocket,
  RotateCcw,
  Send,
  ShieldAlert,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import { getSubjectMockDurationMinutes } from '../config/subjects';
import { playLockThudSound } from '../utils/sound';
import { sanitizeEssayFeedbackText } from '../utils/essayGrader';
import Part1View from './Part1View';
import Part2View from './Part2View';
import Part3View from './Part3View';
import Part4View from './Part4View';
import ExamConstantsBanner from './ExamConstantsBanner';
import CircularScoreGauge from './CircularScoreGauge';
import { formatTimeMMSS } from './Header';
import {
  MOCK_DURATION_SECONDS,
  formatScore,
  getCompletedExamMatchers,
  getMockQuestionAnswerStatus,
  isExamCompletedInHistory,
} from '../utils/mockExam';

const DEFAULT_QUESTION_NUMBERS = Array.from({ length: 25 }, (_, i) => i + 1);

function formatDurationVietnamese(seconds) {
  const s = Math.max(0, Math.round(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${mins} phút ${String(secs).padStart(2, '0')} giây`;
}

function formatCompactMinutes(seconds) {
  const num = Number(seconds);
  if (!Number.isFinite(num) || num <= 0) return '';
  if (num < 60) return '<1p';
  return `${Math.round(num / 60)}p`;
}

export default function MockExamView({
  isExamStarted = false,
  status = 'idle',
  exam = null,
  attempt = 0,
  answers = {},
  secondsLeft = MOCK_DURATION_SECONDS,
  result = null,
  autoSubmitted = false,
  isSubmittingMock = false,
  essayGradingStatus = '',
  isRetryingEssay = false,
  availableExams = [],
  isLoadingExams = false,
  selectedExamId = '',
  onSelectExamId = null,
  onStart,
  onRetrySame,
  onNewExam,
  onExit,
  onBack = null,
  onChangeAnswers,
  onSubmit,
  onRetryAiEssay = null,
  subjectConfig = null,
  mockHistory = [],
  displayName = 'Bạn',
  isHistoryReview = false,
  historyElapsedSeconds = null,
  historyCompletedAt = '',
  onBackToHistory = null,
}) {
  const partMeta = subjectConfig?.partMeta;
  const subjectName = subjectConfig?.name || 'V-SAT';
  const isLiterature = subjectConfig?.id === 'literature' || exam?.subjectId === 'literature';
  const totalQuestions = exam?.totalQuestions || subjectConfig?.mockQuestionCount || (isLiterature ? 21 : 25);
  const totalDurationSeconds = exam?.durationSeconds || subjectConfig?.mockDurationSeconds || MOCK_DURATION_SECONDS;
  const durationMinutes = Math.round(totalDurationSeconds / 60);
  const waitingDurationMinutes = getSubjectMockDurationMinutes(subjectConfig);
  const questionNumbers = Array.from({ length: totalQuestions }, (_, i) => i + 1);
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [confirmExit, setConfirmExit] = useState(false);
  const [activeQuestion, setActiveQuestion] = useState(1);
  const [isMobileBarOpen, setIsMobileBarOpen] = useState(false);
  const [onlyUnattempted, setOnlyUnattempted] = useState(false);

  const {
    unattemptedExams,
    totalExams,
    completedExamsCount,
    bestScore,
    averageScore,
    recentAttempts,
  } = useMemo(() => {
    const subjectId = subjectConfig?.id || null;
    const list = (Array.isArray(mockHistory) ? mockHistory : []).filter(
      (entry) =>
        entry &&
        Number.isFinite(Number(entry.score)) &&
        (!subjectId || !entry.subjectId || entry.subjectId === subjectId)
    );
    const matchers = getCompletedExamMatchers(list, subjectId);
    const total = Array.isArray(availableExams) ? availableExams.length : 0;
    const unattempted = (Array.isArray(availableExams) ? availableExams : []).filter(
      (ex) => !isExamCompletedInHistory(ex, matchers)
    );
    const matchedCompleted = total - unattempted.length;
    const completed =
      matchedCompleted === 0 &&
      list.length > 0 &&
      matchers.ids.size === 0 &&
      matchers.codes.size === 0
        ? Math.min(list.length, total)
        : matchedCompleted;

    const best = list.length > 0 ? Math.max(...list.map((e) => Number(e.score) || 0)) : null;
    const avg =
      list.length > 0
        ? Math.round(list.reduce((acc, e) => acc + (Number(e.score) || 0), 0) / list.length)
        : null;

    const recent = list
      .map((entry, idx) => ({ entry, idx }))
      .sort((a, b) => {
        const ta = String(a.entry.completedAt || a.entry.submittedAt || '');
        const tb = String(b.entry.completedAt || b.entry.submittedAt || '');
        const cmp = tb.localeCompare(ta);
        return cmp !== 0 ? cmp : b.idx - a.idx;
      })
      .slice(0, 3)
      .map((item) => item.entry);

    return {
      unattemptedExams: unattempted,
      totalExams: total,
      completedExamsCount: completed,
      bestScore: best,
      averageScore: avg,
      recentAttempts: recent,
    };
  }, [mockHistory, availableExams, subjectConfig?.id]);

  useEffect(() => {
    setConfirmExit(false);
    setConfirmSubmit(false);
    setIsMobileBarOpen(false);
  }, [status, exam?.id, attempt]);

  useEffect(() => {
    setActiveQuestion(1);
  }, [exam?.id, attempt]);

  useEffect(() => {
    if (!isMobileBarOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsMobileBarOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMobileBarOpen]);

  const safeSecondsLeft = Number.isFinite(secondsLeft) ? secondsLeft : totalDurationSeconds;
  const { statuses, answeredQuestions } = getMockQuestionAnswerStatus(exam, answers);
  const isLowTime = status === 'running' && safeSecondsLeft < 300;
  const elapsedSeconds =
    isHistoryReview && Number.isFinite(Number(historyElapsedSeconds))
      ? Math.max(0, Number(historyElapsedSeconds))
      : Math.max(0, totalDurationSeconds - safeSecondsLeft);

  const isSubmitted = status === 'submitted' || isHistoryReview;

  const hasBankData = isHistoryReview || (Array.isArray(availableExams) && availableExams.length > 0);

  const part1Items = exam?.part1Items || [];
  const part2Clusters = exam?.part2Clusters || [];
  const part3Items = exam?.part3Items || [];
  const hasExamItems = Boolean(
    exam &&
      (part1Items.length > 0 ||
        exam.part2Item ||
        part2Clusters.length > 0 ||
        part3Items.length > 0 ||
        exam.part4Item)
  );

  const jumpToQuestion = (qNum) => {
    setActiveQuestion(qNum);
    setIsMobileBarOpen(false);
    const el = document.getElementById(`mock-q-${qNum}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const renderScoreBadge = (qNum) => {
    if (status !== 'submitted' || !result) return null;
    const pts = result?.questionScores?.[qNum] ?? 0;
    const maxPts = isLiterature && qNum === 21 ? 30 : 6;
    const cls =
      pts >= maxPts * 0.8
        ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/70'
        : pts > 0
          ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70'
          : 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/70';
    return (
      <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${cls}`}>
        +{formatScore(pts)}/{maxPts}đ
      </span>
    );
  };

  if (isLoadingExams && !hasBankData) {
    return (
      <div className="card-3d mx-auto flex max-w-xl flex-col items-center justify-center rounded-2xl p-8 text-center sm:p-10">
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-blue-200 bg-blue-50 text-blue-600 dark:border-blue-800/70 dark:bg-blue-950/60 dark:text-blue-400">
          <Loader2 className="h-6 w-6 animate-spin" strokeWidth={2.2} />
        </div>
        <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
          Đang tải danh sách đề tự luyện môn {subjectName}...
        </p>
        <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
          Vui lòng đợi trong giây lát
        </p>
      </div>
    );
  }

  if (!hasBankData || (isExamStarted && status !== 'idle' && !hasExamItems)) {
    const handleFallbackBack = onBack || onExit;
    return (
      <div className="card-3d mx-auto max-w-xl rounded-2xl p-6 text-center sm:p-8">
        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-200 bg-amber-50 text-amber-600 dark:border-amber-800/70 dark:bg-amber-950/60 dark:text-amber-400">
          <AlertCircle className="h-7 w-7" strokeWidth={2.2} />
        </div>
        <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 sm:text-lg">
          Hiện chưa có đề thi cho môn {subjectName}
        </h2>
        <p className="mx-auto mt-1.5 max-w-md text-xs font-medium leading-relaxed text-slate-600 dark:text-slate-400 sm:text-sm">
          Bộ đề mới sẽ sớm được cập nhật. Bạn hãy quay lại sau nhé!
        </p>
        {handleFallbackBack && (
          <button
            type="button"
            data-sound="back"
            onClick={handleFallbackBack}
            className="mt-5 inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 shadow-2xs transition-all hover:bg-slate-50 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={2.2} />
            <span>Quay lại</span>
          </button>
        )}
      </div>
    );
  }

  // Waiting Screen before starting exam
  if (!isHistoryReview && (!isExamStarted || status === 'idle' || !exam)) {
    const allCompleted = onlyUnattempted && totalExams > 0 && unattemptedExams.length === 0;
    return (
      <div className="mx-auto max-w-xl space-y-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-2xl">
            Tự luyện {subjectName}
          </h1>
          <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 dark:text-slate-400">
            <Clock className="h-3.5 w-3.5 shrink-0" strokeWidth={2.2} />
            <span>{waitingDurationMinutes} phút</span>
          </p>
        </div>

        <div className="card-3d space-y-4 rounded-2xl p-4 sm:p-5">
          {availableExams.length > 0 && onSelectExamId && (
            <div>
              <label
                htmlFor="mock-exam-select"
                className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                Chọn đề tự luyện
              </label>
              <select
                id="mock-exam-select"
                value={selectedExamId}
                onChange={(e) => onSelectExamId(e.target.value)}
                aria-label={`Chọn đề tự luyện ${subjectName}`}
                className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-base font-semibold text-slate-900 transition-colors focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 sm:text-sm"
              >
                <option value="">Ngẫu nhiên trong {availableExams.length} đề</option>
                {availableExams.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.code} — {ex.title}
                  </option>
                ))}
              </select>

              {!selectedExamId && (
                <div className="mt-2.5">
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={onlyUnattempted}
                      onChange={(e) => setOnlyUnattempted(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 accent-blue-600 dark:border-slate-600 cursor-pointer"
                    />
                    <span>Chỉ chọn đề chưa làm</span>
                  </label>
                  {allCompleted && (
                    <p className="mt-1.5 text-[11px] font-medium text-amber-600 dark:text-amber-400">
                      Bạn đã làm hết các đề môn này, hệ thống sẽ chọn ngẫu nhiên lại.
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={() => onStart?.({ onlyUnattempted: !selectedExamId && onlyUnattempted })}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-semibold text-white shadow-xs transition-all hover:bg-blue-700 active:bg-blue-800 active:scale-[0.98] cursor-pointer"
          >
            <Rocket className="h-4 w-4" strokeWidth={2.2} />
            <span>Bắt đầu tự luyện</span>
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <div className="card-3d rounded-2xl px-3 py-3 text-center">
            <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Đã làm</p>
            <p className="mt-0.5 text-sm font-bold tabular-nums text-slate-900 dark:text-slate-100 sm:text-base">
              {completedExamsCount}/{totalExams} đề
            </p>
          </div>
          <div className="card-3d rounded-2xl px-3 py-3 text-center">
            <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Cao nhất</p>
            <p className="mt-0.5 text-sm font-bold tabular-nums text-slate-900 dark:text-slate-100 sm:text-base">
              {bestScore !== null ? `${formatScore(bestScore)}/150` : '—'}
            </p>
          </div>
          <div className="card-3d rounded-2xl px-3 py-3 text-center">
            <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Trung bình</p>
            <p className="mt-0.5 text-sm font-bold tabular-nums text-slate-900 dark:text-slate-100 sm:text-base">
              {averageScore !== null ? `${averageScore}/150` : '—'}
            </p>
          </div>
        </div>

        {recentAttempts.length > 0 && (
          <div className="card-3d rounded-2xl p-4">
            <p className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Gần đây
            </p>
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {recentAttempts.map((entry, idx) => {
                const durationText = formatCompactMinutes(entry.timeSpent);
                return (
                  <li
                    key={entry.id || `${entry.completedAt || entry.submittedAt}-${idx}`}
                    className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0"
                  >
                    <span className="min-w-0 truncate text-xs font-semibold text-slate-800 dark:text-slate-200 sm:text-sm">
                      {entry.examCode || entry.examTitle || 'Đề tự luyện'}
                    </span>
                    <span className="shrink-0 text-xs font-bold tabular-nums text-slate-900 dark:text-slate-100 sm:text-sm">
                      {formatScore(entry.score)}/{entry.maxScore || 150}
                      {durationText && (
                        <span className="ml-1.5 font-medium text-slate-500 dark:text-slate-400">
                          {durationText}
                        </span>
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    );
  }

  const getQuestionBtnVisual = (qNum) => {
    const isActive = qNum === activeQuestion;
    let btnCls =
      'border-slate-200 bg-white text-slate-600 hover:border-blue-300 hover:bg-blue-50/60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300';
    let badgeType = null;

    if (!isSubmitted) {
      if (isActive) {
        btnCls = 'border-blue-500 bg-blue-50 text-blue-700 dark:border-blue-500 dark:bg-blue-950/60 dark:text-blue-300';
      } else if (statuses[qNum] === 'done') {
        btnCls = 'border-blue-600 bg-blue-600 text-white';
      } else if (statuses[qNum] === 'partial') {
        btnCls = 'border-amber-400 bg-amber-50 text-amber-800 dark:border-amber-600 dark:bg-amber-950/60 dark:text-amber-300';
      }
    } else if (result) {
      const pts = result.questionScores[qNum] ?? 0;
      const maxPts = isLiterature && qNum === 21 ? 30 : 6;
      if (pts >= maxPts * 0.8) {
        btnCls = 'border-emerald-600 bg-emerald-600 text-white';
        badgeType = 'check';
      } else if (pts > 0) {
        btnCls = 'border-amber-500 bg-amber-500 text-white';
      } else {
        btnCls = 'border-rose-600 bg-rose-600 text-white';
        badgeType = 'cross';
      }
    }

    return { btnCls, badgeType };
  };

  const mobileControlBarContent = (
    <>
      {/* Top Metrics Strip: Điểm số, Tiến độ, Thời gian + Nút Nộp bài */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="grid flex-1 grid-cols-3 gap-2">
          {/* Điểm số */}
          <div className="flex flex-col justify-center gap-0.5 rounded-xl border border-slate-200 bg-white px-2 py-1.5 dark:border-slate-700 dark:bg-slate-800 sm:flex-row sm:items-center sm:justify-between sm:gap-1 sm:px-2.5 sm:py-2">
            <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase text-amber-700 dark:text-amber-400">
              <Trophy className="h-3 w-3 shrink-0 text-amber-600 dark:text-amber-400" />
              <span className="truncate">Điểm số</span>
            </span>
            <span className="text-[11px] font-bold tabular-nums text-slate-900 dark:text-slate-100">
              {isSubmitted ? `${formatScore(result?.totalScore ?? 0)}/150` : '0/150'}
            </span>
          </div>

          {/* Tiến độ */}
          <div className="flex flex-col justify-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-800">
            <div className="flex items-center justify-between gap-1">
              <span className="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-400">Tiến độ</span>
              <span className="text-[11px] font-bold tabular-nums text-slate-900 dark:text-slate-100">
                {answeredQuestions}/{totalQuestions}
              </span>
            </div>
            <div className="h-1 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-700">
              <div
                className="h-full rounded-full bg-emerald-600 transition-all duration-300 ease-out"
                style={{ width: `${Math.min(100, Math.round((answeredQuestions / totalQuestions) * 100))}%` }}
              />
            </div>
          </div>

          {/* Thời gian */}
          <div
            className={`flex items-center justify-between gap-1 rounded-xl border px-2.5 py-2 ${
              isLowTime
                ? 'border-rose-300 bg-rose-50 animate-pulse dark:border-rose-700 dark:bg-rose-950/40'
                : 'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800'
            }`}
          >
            <span
              className={`inline-flex items-center gap-0.5 text-[10px] font-bold uppercase ${
                isLowTime ? 'text-rose-600 dark:text-rose-400' : 'text-blue-600 dark:text-blue-400'
              }`}
            >
              <Clock className="h-3 w-3" />
              Thời gian
            </span>
            <span
              className={`text-[11px] font-bold tabular-nums ${
                isLowTime ? 'text-rose-600 dark:text-rose-400' : 'text-slate-900 dark:text-slate-100'
              }`}
            >
              {isSubmitted ? 'Đã nộp' : formatTimeMMSS(safeSecondsLeft)}
            </span>
          </div>
        </div>

        {!isSubmitted && (
          <div className="flex shrink-0 items-center justify-end gap-1.5">
            {confirmSubmit ? (
              <div className="flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-1.5 dark:border-rose-800/70 dark:bg-rose-950/40">
                <span className="text-[11px] font-semibold text-rose-700 dark:text-rose-300">
                  Còn {totalQuestions - answeredQuestions} câu, nộp?
                </span>
                <button
                  type="button"
                  data-sound="none"
                  onClick={() => {
                    setConfirmSubmit(false);
                    setIsMobileBarOpen(false);
                    onSubmit(false);
                  }}
                  className="h-7 rounded-lg bg-rose-600 px-2.5 text-xs font-semibold text-white transition-all hover:bg-rose-700 active:scale-[0.98] cursor-pointer"
                >
                  Nộp ngay
                </button>
                <button
                  type="button"
                  data-sound="back"
                  onClick={() => setConfirmSubmit(false)}
                  className="h-7 rounded-lg border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-700 transition-all hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
                >
                  Hủy
                </button>
              </div>
            ) : (
              <button
                type="button"
                data-sound="none"
                disabled={isSubmittingMock}
                onClick={() => {
                  if (answeredQuestions < totalQuestions) {
                    playLockThudSound();
                    setConfirmSubmit(true);
                  } else {
                    setIsMobileBarOpen(false);
                    onSubmit(false);
                  }
                }}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-xs font-semibold text-white shadow-xs transition-all hover:bg-emerald-700 active:scale-[0.98] sm:text-[13px] cursor-pointer disabled:cursor-wait disabled:opacity-65"
              >
                {isSubmittingMock ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Đang chấm...</span>
                  </>
                ) : (
                  <>
                    <Send className="h-3.5 w-3.5" />
                    <span>Nộp bài</span>
                  </>
                )}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Question Strip (Mobile/Tablet) */}
      <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-2.5 dark:border-slate-800">
        {questionNumbers.map((qNum) => {
          const { btnCls, badgeType } = getQuestionBtnVisual(qNum);

          return (
            <button
              key={qNum}
              type="button"
              data-sound="tick"
              onClick={() => jumpToQuestion(qNum)}
              title={`Đi tới Câu ${qNum}`}
              className={`relative flex h-8 w-8 items-center justify-center rounded-xl border text-xs font-bold transition-all active:scale-[0.96] cursor-pointer ${btnCls}`}
            >
              <span>{qNum}</span>
              {badgeType === 'check' && (
                <span
                  aria-hidden="true"
                  className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full border-2 border-white bg-emerald-600 text-white dark:border-slate-900"
                >
                  <Check className="h-2.5 w-2.5 stroke-[3]" />
                </span>
              )}
              {badgeType === 'cross' && (
                <span
                  aria-hidden="true"
                  className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full border-2 border-white bg-rose-600 text-white dark:border-slate-900"
                >
                  <X className="h-2.5 w-2.5 stroke-[3]" />
                </span>
              )}
            </button>
          );
        })}
      </div>
    </>
  );

  return (
    <div className="space-y-4">
      {/* Mobile (< 768px) Backdrop when Collapsible Exam Control Bar is open */}
      {isMobileBarOpen && (
        <div
          aria-hidden="true"
          onClick={() => setIsMobileBarOpen(false)}
          className={`fixed inset-0 z-20 bg-slate-900/25 backdrop-blur-[1.5px] md:hidden ${
            isHistoryReview
              ? 'top-[env(safe-area-inset-top)]'
              : 'top-[calc(61px+env(safe-area-inset-top))] sm:top-[calc(69px+env(safe-area-inset-top))]'
          }`}
        />
      )}

      {/* Mobile (< 768px) Collapsible Slide-Down Exam Control Bar with Pill Arrow Handle */}
      <div
        className={`pointer-events-none fixed inset-x-0 z-30 md:hidden ${
          isHistoryReview
            ? 'top-[env(safe-area-inset-top)]'
            : 'top-[calc(61px+env(safe-area-inset-top))] sm:top-[calc(69px+env(safe-area-inset-top))]'
        }`}
      >
        <div
          className={`pointer-events-auto grid transition-[grid-template-rows,opacity] duration-300 ease-in-out ${
            isMobileBarOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
          }`}
        >
          <div className="overflow-hidden">
            <div className="max-h-[calc(100dvh-115px)] overflow-y-auto rounded-b-2xl border-x border-b border-slate-200 bg-white/95 p-3 shadow-lg backdrop-blur-md dark:border-slate-700 dark:bg-slate-900/95">
              {mobileControlBarContent}
            </div>
          </div>
        </div>

        <div className="pointer-events-none flex justify-center">
          <button
            type="button"
            data-sound="tick"
            onClick={() => setIsMobileBarOpen((prev) => !prev)}
            aria-expanded={isMobileBarOpen}
            aria-label={isMobileBarOpen ? 'Thu gọn bảng điều khiển thi' : 'Mở bảng điều khiển thi'}
            className="pointer-events-auto inline-flex min-h-[28px] min-w-[52px] items-center justify-center rounded-b-xl border border-t-0 border-slate-200 bg-white/95 px-4 py-1 text-slate-600 shadow-sm backdrop-blur-md transition-colors hover:bg-slate-50 active:bg-blue-50 dark:border-slate-700 dark:bg-slate-900/95 dark:text-slate-200 cursor-pointer"
          >
            <ChevronDown
              className={`h-4 w-4 stroke-[2.5] transition-transform duration-300 ease-in-out ${
                isMobileBarOpen ? 'rotate-180' : 'rotate-0'
              }`}
            />
          </button>
        </div>
      </div>

      {/* Tablet (768px - 1023px) Sticky Top Exam Control Bar */}
      <div
        className={`hidden md:block lg:hidden sticky z-20 rounded-2xl border border-slate-200 bg-white/95 p-3 shadow-xs backdrop-blur-md dark:border-slate-700 dark:bg-slate-900/95 ${
          isHistoryReview ? 'top-3' : 'top-[68px]'
        }`}
      >
        {mobileControlBarContent}
      </div>

      {/* Main 2-Area Grid on PC/Laptop: Left = Full Exam, Right = Sticky Control Card */}
      <div className="grid grid-cols-1 gap-6 pt-7 md:pt-0 items-start lg:grid-cols-12 lg:items-start lg:gap-7">
        <div className="space-y-4 lg:space-y-7 lg:col-span-9 xl:col-span-9">

      {isSubmittingMock && isLiterature && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-blue-200 bg-blue-50/70 px-4 py-3 text-xs font-semibold text-blue-800 shadow-2xs dark:border-blue-800/60 dark:bg-blue-950/50 dark:text-blue-200 sm:text-sm">
          <Loader2 className="h-4 w-4 shrink-0 animate-spin text-blue-600 dark:text-blue-400" />
          <span>
            {essayGradingStatus === 'retrying'
              ? 'Đang tự động thử kết nối lại với giám khảo AI...'
              : 'Giám khảo AI đang đọc và chấm bài...'}
          </span>
        </div>
      )}

      {/* Post-submission Summary Dashboard */}
      {isSubmitted && result && (
        <section className="card-3d animate-result-pop space-y-4 rounded-2xl p-4 sm:p-5 lg:space-y-5 lg:p-6 xl:p-7">
          {autoSubmitted && (
            <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-300">
              <ShieldAlert className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              Đã hết {durationMinutes} phút làm bài — Hệ thống đã tự động thu bài và chấm điểm.
            </div>
          )}

          {isLiterature &&
            result.part4Grade &&
            (result.part4Grade.mode === 'offline-fallback' ||
              result.part4Grade.gradingSource === 'fallback') && (
              <div className="flex flex-col gap-2.5 rounded-xl border border-amber-200 bg-amber-50/80 p-3 text-xs font-semibold text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-200 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-2 min-w-0">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-bold text-amber-900 dark:text-amber-100">
                        Câu 21 đang dùng bộ chấm dự phòng offline
                      </span>
                      {result.part4Grade.fallbackReasonCode && (
                        <span className="rounded-md border border-amber-200 bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-700 dark:border-amber-700 dark:bg-slate-900 dark:text-amber-300">
                          {result.part4Grade.fallbackReasonCode}
                        </span>
                      )}
                    </div>
                    <p className="font-medium">
                      Nguyên nhân:{' '}
                      {sanitizeEssayFeedbackText(
                        result.part4Grade.fallbackReasonVi || result.part4Grade.fallbackNotice
                      )}
                    </p>
                  </div>
                </div>
                {onRetryAiEssay && (
                  <button
                    type="button"
                    data-sound="nav"
                    disabled={isRetryingEssay}
                    onClick={onRetryAiEssay}
                    className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3.5 text-xs font-semibold text-white shadow-xs transition-all hover:bg-blue-700 active:scale-[0.98] cursor-pointer disabled:cursor-wait disabled:opacity-65"
                  >
                    {isRetryingEssay ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        <span>
                          {essayGradingStatus === 'retrying'
                            ? 'Đang kết nối lại AI...'
                            : 'Đang chấm lại bằng AI...'}
                        </span>
                      </>
                    ) : (
                      <>
                        <RefreshCw className="h-3.5 w-3.5" />
                        <span>Thử chấm lại bằng AI</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            )}

          {isHistoryReview && onBackToHistory && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
              <button
                type="button"
                data-sound="back"
                onClick={onBackToHistory}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" strokeWidth={2.2} />
                <span>Quay lại lịch sử</span>
              </button>
              <span className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold text-blue-700 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300">
                Chế độ xem lại bài làm
              </span>
            </div>
          )}

          <div className="space-y-4 border-b border-slate-200 pb-5 dark:border-slate-800">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3 py-0.5 text-[11px] font-bold text-blue-700 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300">
                <ClipboardCheck className="h-3.5 w-3.5" strokeWidth={2.3} />
                <span>
                  {isHistoryReview
                    ? `Xem lại bài Tự luyện ${subjectName}`
                    : `Kết quả Tự luyện ${subjectName}`}
                </span>
              </div>

              {exam?.sourceExamCode && (
                <span className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  {exam.sourceExamCode}
                </span>
              )}
            </div>

            <div className="flex flex-col items-center gap-4 text-center">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 sm:text-xl">
                  {isHistoryReview
                    ? exam?.sourceExamTitle || `Bài tự luyện ${subjectName}`
                    : `Hoàn thành bài tự luyện, ${displayName}!`}
                </h2>
                <p className="mt-1 text-xs font-medium text-slate-600 dark:text-slate-400">
                  Bảng Tổng Kết Thang 150 V-SAT
                  {elapsedSeconds > 0 && (
                    <>
                      {' '}• Thời gian làm bài:{' '}
                      <strong className="font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                        {formatDurationVietnamese(elapsedSeconds)}
                      </strong>
                    </>
                  )}
                  {isHistoryReview && historyCompletedAt && (
                    <>
                      {' '}•{' '}
                      <span className="tabular-nums">
                        {new Date(historyCompletedAt).toLocaleString('vi-VN', {
                          day: '2-digit',
                          month: '2-digit',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </>
                  )}
                </p>
              </div>

              <CircularScoreGauge
                score={result.totalScore}
                maxScore={result.maxScore || 150}
                label="Tổng điểm"
              />
            </div>
          </div>

          <div>
            <h3 className="mb-2.5 flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-slate-100 sm:text-sm">
              <ClipboardCheck className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              Chi tiết 4 Phần
            </h3>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {(result.partBreakdown || []).map((part) => {
                const badgeCls =
                  part.tier === 'good'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/70'
                    : part.tier === 'fair'
                      ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70'
                      : 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/70';

                return (
                  <div
                    key={part.key}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-700/80 dark:bg-slate-800/60"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold text-slate-900 dark:text-slate-100 sm:text-sm">{part.title}</p>
                        <p className="mt-0.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                          <strong className="font-bold tabular-nums text-slate-900 dark:text-slate-100">
                            {formatScore(part.score)}/{part.maxScore}
                          </strong>{' '}
                          điểm ({part.pct}%)
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badgeCls}`}
                      >
                        {part.label}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 dark:border-amber-800/60 dark:bg-amber-950/30">
            <h3 className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-amber-900 dark:text-amber-200 sm:text-sm">
              <Lightbulb className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              Gợi ý cải thiện
            </h3>
            <ul className="space-y-1.5 text-xs font-medium leading-relaxed text-amber-900 dark:text-amber-200 sm:text-[13px]">
              {(result.adviceList || []).map((tip, idx) => (
                <li key={idx} className="flex items-start gap-1.5">
                  <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-slate-200 pt-3 dark:border-slate-800">
            {isHistoryReview && onBackToHistory && (
              <button
                type="button"
                data-sound="back"
                onClick={onBackToHistory}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-blue-700 cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" strokeWidth={2.2} />
                <span>Quay lại lịch sử</span>
              </button>
            )}

            <button
              type="button"
              data-sound="tick"
              onClick={() => jumpToQuestion(1)}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
            >
              <Eye className="h-4 w-4" strokeWidth={2.2} />
              <span>Xem chi tiết câu hỏi</span>
            </button>

            {!isHistoryReview && (
              <>
                <button
                  type="button"
                  disabled={isRetryingEssay}
                  onClick={onRetrySame}
                  className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 sm:ml-auto sm:flex-none sm:px-3.5 cursor-pointer disabled:cursor-wait disabled:opacity-65"
                >
                  <RotateCcw className="h-3.5 w-3.5 shrink-0" strokeWidth={2.2} />
                  <span>Làm lại đề này</span>
                </button>

                <button
                  type="button"
                  disabled={isRetryingEssay}
                  onClick={onNewExam}
                  className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-blue-600 px-3.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-blue-700 sm:flex-none sm:px-4 cursor-pointer disabled:cursor-wait disabled:opacity-65"
                >
                  <Sparkles className="h-3.5 w-3.5 shrink-0" strokeWidth={2.2} />
                  <span>Làm đề khác</span>
                </button>

                {onExit && (
                  <button
                    type="button"
                    disabled={isRetryingEssay}
                    onClick={onExit}
                    title="Quay lại chọn đề"
                    aria-label="Quay lại chọn đề"
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 cursor-pointer disabled:cursor-wait disabled:opacity-65"
                  >
                    <LogOut className="h-4 w-4" strokeWidth={2.2} />
                  </button>
                )}
              </>
            )}
          </div>
        </section>
      )}

      {/* Chemistry Atomic Mass & Standard Molar Volume Banner */}
      {subjectConfig?.examConstantsNote && (
        <ExamConstantsBanner note={subjectConfig.examConstantsNote} />
      )}

      {/* PART 1: Questions 1–7 */}
      <section className={`space-y-3 overflow-visible lg:space-y-5 ${isSubmittingMock && !isSubmitted ? 'pointer-events-none opacity-80' : ''}`}>
        <div className="rounded-2xl border border-blue-200/80 bg-blue-50/60 px-4 py-3 dark:border-blue-800/60 dark:bg-blue-950/30 lg:px-6 lg:py-4">
          <h3 className="text-xs font-bold text-blue-900 dark:text-blue-200 sm:text-sm lg:text-base xl:text-[17px]">
            {partMeta?.part1?.mockTitle || 'PART 1 – Câu 1–7: Đọc thông báo / tin nhắn (True / False)'}
          </h3>
          <p className="text-[11px] font-medium text-blue-700 dark:text-blue-300 lg:text-sm">
            {partMeta?.part1?.mockSub || 'Thang điểm: 1 ý = 1đ, 2 ý = 2đ, 3 ý = 3đ, 4 ý = 6đ (tối đa 42đ).'}
          </p>
        </div>

        {part1Items.map((item, idx) => (
          <Part1View
            key={`${exam.id}-${attempt}-p1-${idx}`}
            item={item}
            answers={answers?.part1?.[idx] || {}}
            isRevealed={isSubmitted}
            gradeResult={result?.part1Grades?.[idx] ?? null}
            onChange={(nextAns) => {
              if (isHistoryReview || !onChangeAnswers) return;
              onChangeAnswers({
                ...(answers || {}),
                part1: { ...(answers?.part1 || {}), [idx]: nextAns },
              });
            }}
            questionNumber={idx + 1}
            anchorId={`mock-q-${idx + 1}`}
            scoreBadge={renderScoreBadge(idx + 1)}
            examLargeDesktop
            subjectConfig={subjectConfig}
          />
        ))}
      </section>

      {/* PART 2: Questions 8–15 */}
      <section className={`space-y-3 overflow-visible lg:space-y-5 ${isSubmittingMock && !isSubmitted ? 'pointer-events-none opacity-80' : ''}`}>
        <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/60 px-4 py-3 dark:border-emerald-800/60 dark:bg-emerald-950/30 lg:px-6 lg:py-4">
          <h3 className="text-xs font-bold text-emerald-900 dark:text-emerald-200 sm:text-sm lg:text-base xl:text-[17px]">
            {partMeta?.part2?.mockTitle ||
              'PART 2 – Câu 8–15: Đọc hiểu học thuật (T/F & Trắc nghiệm A/B/C/D)'}
          </h3>
          <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300 lg:text-sm">
            {partMeta?.part2?.mockSub ||
              'Câu 8–9 theo thang 1/2/3/6đ; Câu 10–15 mỗi câu 6đ (tối đa 48đ).'}
          </p>
        </div>

        {part2Clusters.length > 0 ? (
          <div className="space-y-4 lg:space-y-6">
            {part2Clusters.map((cluster, cIdx) => (
              <Part2View
                key={`${exam.id}-${attempt}-p2-c${cIdx}`}
                item={cluster}
                answers={answers?.part2Clusters?.[cIdx] || { tf: {}, mcq: {} }}
                isRevealed={isSubmitted}
                gradeResult={result?.part2ClusterGrades?.[cIdx] ?? null}
                onChange={(nextAns) => {
                  if (isHistoryReview || !onChangeAnswers) return;
                  const prevClusters = Array.isArray(answers?.part2Clusters)
                    ? answers.part2Clusters
                    : [{ mcq: {} }, { mcq: {} }];
                  const nextClusters = [...prevClusters];
                  nextClusters[cIdx] = nextAns;
                  onChangeAnswers({
                    ...(answers || {}),
                    part2Clusters: nextClusters,
                  });
                }}
                anchorPrefix="mock-q-"
                questionScores={result?.questionScores ?? null}
                examLargeDesktop
                subjectConfig={subjectConfig}
              />
            ))}
          </div>
        ) : (
          exam?.part2Item && (
            <Part2View
              key={`${exam.id}-${attempt}-p2`}
              item={exam.part2Item}
              answers={answers?.part2 || { tf: {}, mcq: {} }}
              isRevealed={isSubmitted}
              gradeResult={result?.part2Grade ?? null}
              onChange={(nextAns) => {
                if (isHistoryReview || !onChangeAnswers) return;
                onChangeAnswers({
                  ...(answers || {}),
                  part2: nextAns,
                });
              }}
              anchorPrefix="mock-q-"
              questionScores={result?.questionScores ?? null}
              examLargeDesktop
              subjectConfig={subjectConfig}
            />
          )
        )}
      </section>

      {/* PART 3: Questions 16–20 */}
      <section className={`space-y-3 overflow-visible lg:space-y-5 ${isSubmittingMock && !isSubmitted ? 'pointer-events-none opacity-80' : ''}`}>
        <div className="rounded-2xl border border-amber-200/80 bg-amber-50/60 px-4 py-3 dark:border-amber-800/60 dark:bg-amber-950/30 lg:px-6 lg:py-4">
          <h3 className="text-xs font-bold text-amber-900 dark:text-amber-200 sm:text-sm lg:text-base xl:text-[17px]">
            {partMeta?.part3?.mockTitle || 'PART 3 – Câu 16–20: Nối cột Matching 4×6'}
          </h3>
          <p className="text-[11px] font-medium text-amber-700 dark:text-amber-300 lg:text-sm">
            {partMeta?.part3?.mockSub || 'Mỗi cặp ghép đúng = 1.5đ, tối đa 6đ/câu (tổng 30đ).'}
          </p>
        </div>

        {part3Items.map((item, idx) => (
          <Part3View
            key={`${exam.id}-${attempt}-p3-${idx}`}
            item={item}
            answers={answers?.part3?.[idx] || {}}
            isRevealed={isSubmitted}
            gradeResult={result?.part3Grades?.[idx] ?? null}
            onChange={(nextAns) => {
              if (isHistoryReview || !onChangeAnswers) return;
              onChangeAnswers({
                ...(answers || {}),
                part3: { ...(answers?.part3 || {}), [idx]: nextAns },
              });
            }}
            questionNumber={16 + idx}
            anchorId={`mock-q-${16 + idx}`}
            scoreBadge={renderScoreBadge(16 + idx)}
            examLargeDesktop
          />
        ))}
      </section>

      {/* PART 4: Questions 21–25 */}
      <section className="space-y-3 overflow-visible lg:space-y-5">
        <div className="rounded-2xl border border-indigo-200/80 bg-indigo-50/60 px-4 py-3 dark:border-indigo-800/60 dark:bg-indigo-950/30 lg:px-6 lg:py-4">
          <h3 className="text-xs font-bold text-indigo-900 dark:text-indigo-200 sm:text-sm lg:text-base xl:text-[17px]">
            {partMeta?.part4?.mockTitle ||
              'PART 4 – Câu 21–25: Điền từ đoạn văn Open Cloze (ONE word)'}
          </h3>
          <p className="text-[11px] font-medium text-indigo-700 dark:text-indigo-300 lg:text-sm">
            {partMeta?.part4?.mockSub || 'Mỗi ô đúng = 6đ (tổng 30đ).'}
          </p>
        </div>

        {exam?.part4Item && (
          <Part4View
            key={`${exam.id}-${attempt}-p4`}
            item={exam.part4Item}
            answers={answers?.part4 || {}}
            isRevealed={isSubmitted}
            gradeResult={result?.part4Grade ?? null}
            isGrading={isSubmittingMock}
            gradingStatus={essayGradingStatus}
            isRetryingAi={isRetryingEssay}
            onChange={(nextAns) => {
              if (isHistoryReview || !onChangeAnswers) return;
              onChangeAnswers({
                ...(answers || {}),
                part4: nextAns,
              });
            }}
            onRetryAiGrade={onRetryAiEssay}
            startNumber={21}
            anchorPrefix="mock-q-"
            questionScores={result?.questionScores ?? null}
            embeddedInMock
            examLargeDesktop
            subjectConfig={subjectConfig}
          />
        )}
      </section>
        </div>

        {/* Right Area (PC/Laptop lg+): Sticky Control Card */}
        <aside className="hidden lg:block lg:col-span-3 xl:col-span-3 lg:sticky lg:top-20 self-start">
          <div className="card-3d rounded-2xl p-4 xl:p-5 space-y-4 xl:space-y-5">
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
              <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {isSubmitted ? 'Tổng quan kết quả' : 'Bảng điều khiển thi'}
              </span>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                  isSubmitted
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300'
                    : 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/60 dark:text-rose-300'
                }`}
              >
                {isSubmitted ? 'Đã nộp bài' : 'Đang làm bài'}
              </span>
            </div>

            {/* Metrics Grid: Thời gian full-width + Điểm số & Tiến độ side-by-side */}
            <div className="grid grid-cols-2 gap-3">
              <div
                className={`col-span-2 rounded-xl border p-3.5 ${
                  isLowTime
                    ? 'border-rose-300 bg-rose-50 animate-pulse dark:border-rose-700 dark:bg-rose-950/40'
                    : 'border-blue-200 bg-blue-50/60 dark:border-blue-800/60 dark:bg-blue-950/30'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 text-xs font-bold uppercase ${
                      isLowTime ? 'text-rose-600 dark:text-rose-400' : 'text-blue-600 dark:text-blue-400'
                    }`}
                  >
                    <Clock className="h-4 w-4" strokeWidth={2.2} />
                    Thời gian
                  </span>
                  <span
                    className={`text-2xl font-bold tabular-nums tracking-tight ${
                      isLowTime ? 'text-rose-600 dark:text-rose-400' : 'text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {isSubmitted ? 'Đã nộp' : formatTimeMMSS(safeSecondsLeft)}
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-amber-200/80 bg-amber-50/60 p-2.5 dark:border-amber-800/60 dark:bg-amber-950/30 xl:p-3">
                <div className="flex items-center justify-between gap-1">
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase text-amber-700 dark:text-amber-400">
                    <Trophy className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" strokeWidth={2.2} />
                    Điểm số
                  </span>
                </div>
                <p className="mt-1 text-base xl:text-lg font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                  {isSubmitted ? `${formatScore(result?.totalScore ?? 0)}/150` : '0/150'}
                </p>
              </div>

              <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/60 p-2.5 dark:border-emerald-800/60 dark:bg-emerald-950/30 xl:p-3">
                <span className="text-[11px] font-bold uppercase text-emerald-700 dark:text-emerald-400">Tiến độ</span>
                <p className="mt-1 text-base xl:text-lg font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                  {answeredQuestions}/{totalQuestions}
                </p>
              </div>
            </div>

            {/* Question Palette */}
            <div>
              <p className="mb-2.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Bảng câu hỏi (1–{totalQuestions})
              </p>
              <div className="grid grid-cols-5 gap-1.5 xl:gap-2">
                {questionNumbers.map((qNum) => {
                  const { btnCls, badgeType } = getQuestionBtnVisual(qNum);

                  return (
                    <button
                      key={`desktop-q-${qNum}`}
                      type="button"
                      data-sound="tick"
                      onClick={() => jumpToQuestion(qNum)}
                      title={`Đi tới Câu ${qNum}`}
                      className={`relative flex aspect-square w-full items-center justify-center rounded-xl border text-xs font-bold transition-all active:scale-[0.96] cursor-pointer ${btnCls}`}
                    >
                      <span>{qNum}</span>
                      {badgeType === 'check' && (
                        <span
                          aria-hidden="true"
                          className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full border-2 border-white bg-emerald-600 text-white dark:border-slate-900"
                        >
                          <Check className="h-2.5 w-2.5 stroke-[3]" />
                        </span>
                      )}
                      {badgeType === 'cross' && (
                        <span
                          aria-hidden="true"
                          className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full border-2 border-white bg-rose-600 text-white dark:border-slate-900"
                        >
                          <X className="h-2.5 w-2.5 stroke-[3]" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Bottom Primary Action Area */}
            {!isSubmitted ? (
              <div className="space-y-2.5 border-t border-slate-100 pt-4 dark:border-slate-800">
                {confirmSubmit ? (
                  <div className="space-y-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-center dark:border-rose-800/70 dark:bg-rose-950/40">
                    <p className="text-xs font-semibold text-rose-700 dark:text-rose-300">
                      Còn {totalQuestions - answeredQuestions} câu chưa làm. Nộp bài ngay?
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        data-sound="back"
                        onClick={() => setConfirmSubmit(false)}
                        className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition-all hover:bg-slate-50 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
                      >
                        Hủy
                      </button>
                      <button
                        type="button"
                        data-sound="none"
                        onClick={() => {
                          setConfirmSubmit(false);
                          onSubmit(false);
                        }}
                        className="h-10 rounded-xl bg-rose-600 px-3 text-xs font-semibold text-white shadow-xs transition-all hover:bg-rose-700 active:scale-[0.98] cursor-pointer"
                      >
                        Nộp ngay
                      </button>
                    </div>
                  </div>
                ) : onExit && confirmExit ? (
                  <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-center dark:border-slate-700 dark:bg-slate-800/60">
                    <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      Thoát phòng thi và hiện lại Sidebar?
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        data-sound="back"
                        onClick={() => setConfirmExit(false)}
                        className="h-9 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 transition-all hover:bg-slate-50 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
                      >
                        Làm tiếp
                      </button>
                      <button
                        type="button"
                        data-sound="back"
                        onClick={() => {
                          setConfirmExit(false);
                          onExit();
                        }}
                        className="h-9 rounded-xl bg-rose-600 px-2.5 text-xs font-semibold text-white shadow-xs transition-all hover:bg-rose-700 active:scale-[0.98] cursor-pointer"
                      >
                        Thoát
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      data-sound="none"
                      disabled={isSubmittingMock}
                      onClick={() => {
                        setConfirmExit(false);
                        if (answeredQuestions < totalQuestions) {
                          playLockThudSound();
                          setConfirmSubmit(true);
                        } else {
                          onSubmit(false);
                        }
                      }}
                      className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 text-sm font-semibold text-white shadow-xs transition-all hover:bg-emerald-700 active:scale-[0.98] cursor-pointer disabled:cursor-wait disabled:opacity-65"
                    >
                      {isSubmittingMock ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>Đang chấm bài...</span>
                        </>
                      ) : (
                        <>
                          <Send className="h-4 w-4" strokeWidth={2.2} />
                          <span>Nộp bài</span>
                        </>
                      )}
                    </button>

                    {onExit && (
                      <button
                        type="button"
                        data-sound="back"
                        onClick={() => {
                          setConfirmSubmit(false);
                          setConfirmExit(true);
                        }}
                        title="Thoát bài thi"
                        aria-label="Thoát bài thi"
                        className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-2xs transition-all hover:bg-slate-50 active:scale-[0.96] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 cursor-pointer"
                      >
                        <LogOut className="h-4 w-4" strokeWidth={2.2} />
                      </button>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-2.5 border-t border-slate-200 pt-4 dark:border-slate-800">
                {isHistoryReview && onBackToHistory ? (
                  <>
                    <button
                      type="button"
                      data-sound="tick"
                      onClick={() => jumpToQuestion(1)}
                      className="flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
                    >
                      <Eye className="h-3.5 w-3.5" strokeWidth={2.2} />
                      <span>Tới Câu 1</span>
                    </button>
                    <button
                      type="button"
                      data-sound="back"
                      onClick={onBackToHistory}
                      className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-700 cursor-pointer"
                    >
                      <ArrowLeft className="h-4 w-4" strokeWidth={2.2} />
                      <span>Quay lại lịch sử</span>
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      data-sound="tick"
                      onClick={() => jumpToQuestion(1)}
                      className="flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
                    >
                      <Eye className="h-3.5 w-3.5" strokeWidth={2.2} />
                      <span>Xem lại bài làm</span>
                    </button>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={isRetryingEssay}
                        onClick={onNewExam}
                        className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-blue-600 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-700 cursor-pointer disabled:cursor-wait disabled:opacity-65"
                      >
                        <Sparkles className="h-4 w-4" strokeWidth={2.2} />
                        <span>Làm đề khác</span>
                      </button>

                      {onExit && (
                        <button
                          type="button"
                          data-sound="back"
                          disabled={isRetryingEssay}
                          onClick={onExit}
                          title="Quay lại chọn đề"
                          aria-label="Quay lại chọn đề"
                          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 cursor-pointer disabled:cursor-wait disabled:opacity-65"
                        >
                          <LogOut className="h-4 w-4" strokeWidth={2.2} />
                        </button>
                      )}
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Clock,
  Eye,
  Home,
  Lightbulb,
  Loader2,
  RefreshCw,
  RotateCcw,
  Target,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { analyzeSubjectMockPerformance } from '../utils/examAnalyzer';
import { sanitizeEssayFeedbackText } from '../utils/essayGrader';
import { formatScore } from '../utils/mockExam';
import CircularScoreGauge from './CircularScoreGauge';
import ExamConstantsBanner from './ExamConstantsBanner';
import Part1View from './Part1View';
import Part2View from './Part2View';
import Part3View from './Part3View';
import Part4View from './Part4View';

function formatDurationVi(seconds) {
  const s = Math.max(0, Math.round(Number(seconds) || 0));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${mins} phút ${String(secs).padStart(2, '0')} giây`;
}

function formatDateTimeVi(iso) {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export default function MockExamReport({
  completedSubjects = [],
  displayName = 'Bạn',
  retryingSubjectId = null,
  essayGradingStatus = '',
  onRetryAiEssay = null,
  onGoToSelfStudy,
  onStartNewSession,
  onGoHome,
  isHistoryReview = false,
  completedAt = '',
  onBackToHistory = null,
}) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [reviewOpenBySubject, setReviewOpenBySubject] = useState(() =>
    isHistoryReview && completedSubjects[0]?.subjectConfig?.id
      ? { [completedSubjects[0].subjectConfig.id]: true }
      : {}
  );

  const safeIdx = Math.min(activeIdx, Math.max(0, completedSubjects.length - 1));
  const activeEntry = completedSubjects[safeIdx] || null;

  const analyzedList = useMemo(
    () =>
      completedSubjects.map((entry) => ({
        entry,
        analysis: analyzeSubjectMockPerformance({
          exam: entry.exam,
          answers: entry.answers,
          result: entry.result,
          subjectConfig: entry.subjectConfig,
          elapsedSeconds: entry.elapsedSeconds,
          durationSeconds: entry.exam?.durationSeconds,
        }),
      })),
    [completedSubjects]
  );

  const activeData = analyzedList[safeIdx] || null;
  const analysis = activeData?.analysis || null;

  const totalEarned = useMemo(
    () =>
      Math.round(
        completedSubjects.reduce((sum, item) => sum + (Number(item?.result?.totalScore) || 0), 0) *
          10
      ) / 10,
    [completedSubjects]
  );
  const totalMax = useMemo(
    () =>
      completedSubjects.reduce((sum, item) => sum + (Number(item?.result?.maxScore) || 150), 0),
    [completedSubjects]
  );
  const totalElapsedSeconds = useMemo(
    () => completedSubjects.reduce((sum, item) => sum + (Number(item?.elapsedSeconds) || 0), 0),
    [completedSubjects]
  );
  const totalAllottedSeconds = useMemo(
    () =>
      completedSubjects.reduce(
        (sum, item) => sum + (Number(item?.exam?.durationSeconds) || 3600),
        0
      ),
    [completedSubjects]
  );

  if (!activeEntry || !analysis) {
    return null;
  }

  const isReviewOpen = Boolean(reviewOpenBySubject[activeEntry.subjectConfig.id]);
  const isLiterature = activeEntry.subjectConfig?.id === 'literature';
  const isFallbackEssay =
    isLiterature &&
    activeEntry.result?.part4Grade &&
    (activeEntry.result.part4Grade.mode === 'offline-fallback' ||
      activeEntry.result.part4Grade.gradingSource === 'fallback');
  const isRetryingThis = retryingSubjectId === activeEntry.subjectConfig.id;

  const renderQuestionScoreBadge = (qNum) => {
    const pts = activeEntry.result?.questionScores?.[qNum] ?? 0;
    const maxPts = isLiterature && qNum === 21 ? 30 : 6;
    const cls =
      pts >= maxPts * 0.8
        ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
        : pts > 0
          ? 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
          : 'border-rose-200 bg-rose-50 text-rose-600 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-400';
    return (
      <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold tabular-nums ${cls}`}>
        +{formatScore(pts)}/{maxPts}đ
      </span>
    );
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] px-3 py-5 dark:bg-slate-950 sm:px-6 sm:py-8">
      <div className="mx-auto w-full max-w-5xl space-y-5">
        {/* Top History Review Back Bar */}
        {isHistoryReview && onBackToHistory && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <button
              type="button"
              data-sound="back"
              onClick={onBackToHistory}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" strokeWidth={2.2} />
              <span>Quay lại lịch sử</span>
            </button>
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
              <span className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold text-blue-700 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300">
                Chế độ xem lại
              </span>
              {completedAt && <span className="tabular-nums">{formatDateTimeVi(completedAt)}</span>}
            </div>
          </div>
        )}

        {/* 1. Overall Session Summary Header */}
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6">
          <div className="flex flex-col items-center gap-5 border-b border-slate-200 pb-5 text-center dark:border-slate-800">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3 py-0.5 text-xs font-bold text-blue-700 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300">
                <Award className="h-3.5 w-3.5" strokeWidth={2.3} />
                <span>
                  {isHistoryReview
                    ? 'Xem lại kết quả Thi thử V-SAT'
                    : 'Báo cáo kết quả Thi thử V-SAT'}
                </span>
              </div>
              <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-2xl">
                {isHistoryReview
                  ? `Báo cáo phiên thi của ${displayName}`
                  : `Chúc mừng ${displayName} đã hoàn thành phiên thi!`}
              </h1>
              <p className="text-xs font-medium text-slate-600 dark:text-slate-400 sm:text-sm">
                Đã hoàn thành <strong className="font-semibold text-slate-900 dark:text-slate-100">{completedSubjects.length} môn</strong> · Thời gian thực tế:{' '}
                <strong className="font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {formatDurationVi(totalElapsedSeconds)}
                </strong>{' '}
                / {Math.round(totalAllottedSeconds / 60)} phút quy định.
              </p>
            </div>

            <CircularScoreGauge
              score={totalEarned}
              maxScore={totalMax}
              label={completedSubjects.length > 1 ? 'Tổng điểm tổ hợp' : 'Tổng điểm'}
            />
          </div>

          {/* Per-subject summary grid (acts as clickable selector tabs) */}
          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {analyzedList.map(({ entry, analysis: subjAnalysis }, idx) => {
              const isSelected = idx === safeIdx;
              return (
                <button
                  key={`${entry.subjectConfig.id}-${idx}`}
                  type="button"
                  data-sound="tick"
                  onClick={() => setActiveIdx(idx)}
                  className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                    isSelected
                      ? 'border-blue-600 bg-blue-50/70 ring-1 ring-blue-600/20 dark:border-blue-500 dark:bg-blue-950/40'
                      : 'border-slate-200 bg-slate-50/60 hover:border-blue-300 hover:bg-white dark:border-slate-800 dark:bg-slate-800/40 dark:hover:border-blue-700'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-600 text-[10px] font-bold tabular-nums text-white">
                        {idx + 1}
                      </span>
                      <p className="truncate text-sm font-bold text-slate-900 dark:text-slate-100">
                        {entry.subjectConfig.name}
                      </p>
                    </div>
                    <p className="mt-1 text-[11px] font-medium tabular-nums text-slate-500 dark:text-slate-400">
                      {formatDurationVi(entry.elapsedSeconds)} · {subjAnalysis.totalFullScoreQuestions}/{subjAnalysis.totalQuestions} câu trọn điểm
                    </p>
                  </div>

                  <div className="shrink-0 text-right">
                    <p className="text-base font-bold tabular-nums text-slate-900 dark:text-slate-100">
                      {formatScore(subjAnalysis.totalScore)}
                      <span className="text-xs font-medium text-slate-500">/150</span>
                    </p>
                    <span
                      className={`inline-block rounded-md px-1.5 py-0.5 text-[11px] font-bold tabular-nums ${
                        subjAnalysis.overallPct >= 80
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : subjAnalysis.overallPct >= 50
                            ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                            : 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400'
                      }`}
                    >
                      {subjAnalysis.overallPct}%
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* 2. In-Depth Analysis Card for Active Subject */}
        <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6">
          {/* Active Subject Title Bar */}
          <div className="flex flex-col gap-3 border-b border-slate-200 pb-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100">
                  Phân tích chi tiết: {activeEntry.subjectConfig.name}
                </h2>
                {activeEntry.exam?.assembledCode && (
                  <span className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    {activeEntry.exam.assembledCode}
                  </span>
                )}
              </div>
              <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-slate-600 dark:text-slate-400">
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Target className="h-3.5 w-3.5 text-blue-600" />
                  Điểm: <strong className="text-slate-900 dark:text-slate-100">{formatScore(analysis.totalScore)}/{analysis.maxScore} điểm ({analysis.overallPct}%)</strong>
                </span>
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Clock className="h-3.5 w-3.5 text-slate-500" />
                  Thời gian: {formatDurationVi(analysis.elapsedSeconds)} / {Math.round(analysis.durationSeconds / 60)}p
                </span>
              </p>
            </div>

            <button
              type="button"
              data-sound="nav"
              onClick={() => onGoToSelfStudy?.(activeEntry.subjectConfig.id)}
              className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-blue-700 cursor-pointer"
            >
              <BookOpen className="h-3.5 w-3.5" strokeWidth={2.2} />
              <span>Vào Tự luyện {activeEntry.subjectConfig.name}</span>
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.3} />
            </button>
          </div>

          {/* Literature Offline AI Retry Banner */}
          {isFallbackEssay && (
            <div className="flex flex-col gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-200 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2 min-w-0">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <div className="min-w-0">
                  <p className="font-bold">
                    Câu 21 Tự luận đang tạm dùng bộ chấm dự phòng offline
                  </p>
                  <p className="mt-0.5 font-medium opacity-90">
                    {sanitizeEssayFeedbackText(
                      activeEntry.result.part4Grade.fallbackReasonVi ||
                        activeEntry.result.part4Grade.fallbackNotice ||
                        'Bạn có thể bấm chấm lại bằng AI để cập nhật điểm 30đ chính xác hơn.'
                    )}
                  </p>
                </div>
              </div>
              {onRetryAiEssay && (
                <button
                  type="button"
                  disabled={isRetryingThis}
                  onClick={() => onRetryAiEssay(safeIdx)}
                  className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60 cursor-pointer"
                >
                  {isRetryingThis ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>
                        {essayGradingStatus === 'retrying' ? 'Đang kết nối lại...' : 'Đang chấm AI...'}
                      </span>
                    </>
                  ) : (
                    <>
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>Chấm lại Câu 21 bằng AI</span>
                    </>
                  )}
                </button>
              )}
            </div>
          )}

          {/* 2A. Performance Across 4 Parts + Part I Granular Distribution */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              1. Hiệu suất chi tiết 4 Phần (Thang 150 điểm)
            </h3>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {analysis.partBreakdown.map((part) => {
                const barCls =
                  part.pct >= 80
                    ? 'bg-emerald-500'
                    : part.pct >= 55
                      ? 'bg-blue-600'
                      : 'bg-rose-500';
                const badgeCls =
                  part.pct >= 80
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                    : part.pct >= 55
                      ? 'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300'
                      : 'border-rose-200 bg-rose-50 text-rose-600 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-400';

                return (
                  <div
                    key={part.key}
                    className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 dark:border-slate-800 dark:bg-slate-800/40"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 dark:text-slate-100 sm:text-sm">
                          {part.title}
                        </p>
                        <p className="mt-0.5 text-xs font-medium tabular-nums text-slate-600 dark:text-slate-400">
                          Đạt <strong className="text-slate-900 dark:text-slate-100">{formatScore(part.score)}/{part.maxScore}đ</strong>
                          {part.lostPoints > 0 && (
                            <span className="text-rose-600 dark:text-rose-400">
                              {' '}· mất {formatScore(part.lostPoints)}đ
                            </span>
                          )}
                        </p>
                      </div>
                      <span className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-bold tabular-nums ${badgeCls}`}>
                        {part.pct}%
                      </span>
                    </div>

                    <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${barCls}`}
                        style={{ width: `${Math.min(100, Math.max(0, part.pct))}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Part I Granular Distribution (4/4, 3/4, 2/4, <=1/4) */}
            <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900/60">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  Phân bổ độ chính xác Phần I — Đúng/Sai ({analysis.part1Distribution.totalQuestions} câu · thang 1/2/3/6đ)
                </p>
                {analysis.part1Distribution.threeOf4 > 0 && (
                  <span className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                    Sai đúng 1 ý ở {analysis.part1Distribution.threeOf4} câu → rụng {analysis.part1Distribution.threeOf4 * 3} điểm
                  </span>
                )}
              </div>
              <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                <div className="rounded-lg border border-emerald-200/80 bg-emerald-50/60 px-3 py-2 dark:border-emerald-900/60 dark:bg-emerald-950/30">
                  <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">Trọn 4/4 ý (6đ)</p>
                  <p className="mt-0.5 text-lg font-bold tabular-nums text-emerald-800 dark:text-emerald-200">
                    {analysis.part1Distribution.full4} <span className="text-xs font-medium">câu</span>
                  </p>
                </div>
                <div className="rounded-lg border border-amber-200/80 bg-amber-50/60 px-3 py-2 dark:border-amber-900/60 dark:bg-amber-950/30">
                  <p className="text-[11px] font-semibold text-amber-800 dark:text-amber-300">Đúng 3/4 ý (3đ)</p>
                  <p className="mt-0.5 text-lg font-bold tabular-nums text-amber-900 dark:text-amber-200">
                    {analysis.part1Distribution.threeOf4} <span className="text-xs font-medium">câu</span>
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-800/60">
                  <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">Đúng 2/4 ý (2đ)</p>
                  <p className="mt-0.5 text-lg font-bold tabular-nums text-slate-800 dark:text-slate-100">
                    {analysis.part1Distribution.twoOf4} <span className="text-xs font-medium">câu</span>
                  </p>
                </div>
                <div className="rounded-lg border border-rose-200/80 bg-rose-50/60 px-3 py-2 dark:border-rose-900/60 dark:bg-rose-950/30">
                  <p className="text-[11px] font-semibold text-rose-700 dark:text-rose-300">Đúng ≤1/4 ý (0–1đ)</p>
                  <p className="mt-0.5 text-lg font-bold tabular-nums text-rose-700 dark:text-rose-200">
                    {analysis.part1Distribution.oneOrZero} <span className="text-xs font-medium">câu</span>
                  </p>
                </div>
              </div>
            </div>

            {Array.isArray(analysis.topicStats) && analysis.topicStats.length > 0 && (
              <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900/60">
                <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  Phân bổ hiệu suất theo chuyên đề ({analysis.topicStats.length} chuyên đề)
                </p>
                <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {analysis.topicStats.map((t) => {
                    const topicBarCls =
                      t.pct >= 75
                        ? 'bg-emerald-500'
                        : t.pct >= 60
                          ? 'bg-blue-600'
                          : 'bg-rose-500';
                    const topicBadgeCls =
                      t.pct >= 75
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : t.pct >= 60
                          ? 'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300'
                          : 'border-rose-200 bg-rose-50 text-rose-600 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-400';
                    return (
                      <div
                        key={t.topic}
                        className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-2.5 dark:border-slate-800 dark:bg-slate-800/40"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-slate-900 dark:text-slate-100">
                              {t.topic}
                            </p>
                            <p className="mt-0.5 text-[11px] font-medium tabular-nums text-slate-500 dark:text-slate-400">
                              {formatScore(t.earned)}/{formatScore(t.max)}đ · Câu {t.questionNumbers.join(', ')}
                            </p>
                          </div>
                          <span
                            className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-bold tabular-nums ${topicBadgeCls}`}
                          >
                            {t.pct}%
                          </span>
                        </div>
                        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${topicBarCls}`}
                            style={{ width: `${Math.min(100, Math.max(0, t.pct))}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* 2B. Strengths & Weaknesses Side-by-Side */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {/* Strengths */}
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/20">
              <h3 className="flex items-center gap-2 text-sm font-bold text-emerald-800 dark:text-emerald-300">
                <TrendingUp className="h-4 w-4 shrink-0" strokeWidth={2.4} />
                <span>2. Điểm mạnh cụ thể</span>
              </h3>
              <ul className="mt-3 space-y-2 text-xs font-medium leading-relaxed text-slate-700 dark:text-slate-200 sm:text-[13px]">
                {analysis.strengths.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Weaknesses */}
            <div className="rounded-xl border border-rose-200 bg-rose-50/40 p-4 dark:border-rose-900/60 dark:bg-rose-950/20">
              <h3 className="flex items-center gap-2 text-sm font-bold text-rose-700 dark:text-rose-300">
                <TrendingDown className="h-4 w-4 shrink-0" strokeWidth={2.4} />
                <span>3. Điểm yếu cần khắc phục ngay</span>
              </h3>
              <ul className="mt-3 space-y-2 text-xs font-medium leading-relaxed text-slate-700 dark:text-slate-200 sm:text-[13px]">
                {analysis.weaknesses.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600 dark:text-rose-400" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* 2C. Concrete Actionable Study Plan */}
          <div className="rounded-xl border border-blue-200 bg-blue-50/40 p-4 dark:border-blue-900/60 dark:bg-blue-950/20">
            <h3 className="flex items-center gap-2 text-sm font-bold text-blue-800 dark:text-blue-300">
              <Lightbulb className="h-4 w-4 shrink-0" strokeWidth={2.4} />
              <span>4. Lời khuyên &amp; Lộ trình ôn tập hành động</span>
            </h3>
            <ol className="mt-3 space-y-2 text-xs font-medium leading-relaxed text-slate-700 dark:text-slate-200 sm:text-[13px]">
              {analysis.recommendations.map((step, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-600 text-[11px] font-bold tabular-nums text-white">
                    {idx + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>

          {/* 2D. Detailed Question-by-Question Review Toggle */}
          <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
            <button
              type="button"
              data-sound="tick"
              aria-expanded={isReviewOpen}
              onClick={() =>
                setReviewOpenBySubject((prev) => ({
                  ...prev,
                  [activeEntry.subjectConfig.id]: !prev[activeEntry.subjectConfig.id],
                }))
              }
              className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-left transition-colors hover:border-blue-300 hover:bg-blue-50/40 dark:border-slate-700 dark:bg-slate-800/60 dark:hover:border-blue-700 cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <Eye className="h-4 w-4 text-blue-600 dark:text-blue-400" strokeWidth={2.2} />
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    Xem lại chi tiết từng câu hỏi &amp; lời giải ({activeEntry.subjectConfig.name})
                  </p>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Đối chiếu đáp án đã chọn, đáp án chuẩn và giải thích đầy đủ của cả {analysis.totalQuestions} câu
                  </p>
                </div>
              </div>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-slate-500 transition-transform duration-200 ${
                  isReviewOpen ? 'rotate-180' : ''
                }`}
                strokeWidth={2.4}
              />
            </button>

            {isReviewOpen && (
              <div className="mt-4 space-y-5">
                {activeEntry.subjectConfig?.examConstantsNote && (
                  <ExamConstantsBanner note={activeEntry.subjectConfig.examConstantsNote} />
                )}

                {/* Part 1 Review */}
                <div className="space-y-3">
                  <div className="rounded-xl border border-blue-200 bg-blue-50/60 px-4 py-2.5 dark:border-blue-900 dark:bg-blue-950/30">
                    <h4 className="text-xs font-bold text-blue-900 dark:text-blue-200 sm:text-sm">
                      {activeEntry.subjectConfig?.partMeta?.part1?.mockTitle || 'PHẦN I – Đúng / Sai'}
                    </h4>
                  </div>
                  {(activeEntry.exam?.part1Items || []).map((item, idx) => (
                    <Part1View
                      key={`review-${activeEntry.exam.id}-p1-${idx}`}
                      item={item}
                      answers={activeEntry.answers?.part1?.[idx] || {}}
                      isRevealed
                      gradeResult={activeEntry.result?.part1Grades?.[idx] ?? null}
                      onChange={() => {}}
                      questionNumber={item.number ?? idx + 1}
                      scoreBadge={renderQuestionScoreBadge(item.number ?? idx + 1)}
                      subjectConfig={activeEntry.subjectConfig}
                    />
                  ))}
                </div>

                {/* Part 2 Review */}
                <div className="space-y-3">
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 px-4 py-2.5 dark:border-emerald-900 dark:bg-emerald-950/30">
                    <h4 className="text-xs font-bold text-emerald-900 dark:text-emerald-200 sm:text-sm">
                      {activeEntry.subjectConfig?.partMeta?.part2?.mockTitle || 'PHẦN II – Trắc nghiệm / Đọc hiểu'}
                    </h4>
                  </div>
                  {Array.isArray(activeEntry.exam?.part2Clusters) &&
                  activeEntry.exam.part2Clusters.length > 0 ? (
                    activeEntry.exam.part2Clusters.map((cluster, cIdx) => (
                      <Part2View
                        key={`review-${activeEntry.exam.id}-p2-c${cIdx}`}
                        item={cluster}
                        answers={activeEntry.answers?.part2Clusters?.[cIdx] || { tf: {}, mcq: {} }}
                        isRevealed
                        gradeResult={activeEntry.result?.part2ClusterGrades?.[cIdx] ?? null}
                        onChange={() => {}}
                        questionScores={activeEntry.result?.questionScores ?? null}
                        subjectConfig={activeEntry.subjectConfig}
                      />
                    ))
                  ) : (
                    activeEntry.exam?.part2Item && (
                      <Part2View
                        key={`review-${activeEntry.exam.id}-p2`}
                        item={activeEntry.exam.part2Item}
                        answers={activeEntry.answers?.part2 || { tf: {}, mcq: {} }}
                        isRevealed
                        gradeResult={activeEntry.result?.part2Grade ?? null}
                        onChange={() => {}}
                        questionScores={activeEntry.result?.questionScores ?? null}
                        subjectConfig={activeEntry.subjectConfig}
                      />
                    )
                  )}
                </div>

                {/* Part 3 Review */}
                <div className="space-y-3">
                  <div className="rounded-xl border border-amber-200 bg-amber-50/60 px-4 py-2.5 dark:border-amber-900 dark:bg-amber-950/30">
                    <h4 className="text-xs font-bold text-amber-900 dark:text-amber-200 sm:text-sm">
                      {activeEntry.subjectConfig?.partMeta?.part3?.mockTitle || 'PHẦN III – Ghép nối 4×6'}
                    </h4>
                  </div>
                  {(activeEntry.exam?.part3Items || []).map((item, idx) => (
                    <Part3View
                      key={`review-${activeEntry.exam.id}-p3-${idx}`}
                      item={item}
                      answers={activeEntry.answers?.part3?.[idx] || {}}
                      isRevealed
                      gradeResult={activeEntry.result?.part3Grades?.[idx] ?? null}
                      onChange={() => {}}
                      questionNumber={item.number ?? 16 + idx}
                      scoreBadge={renderQuestionScoreBadge(item.number ?? 16 + idx)}
                    />
                  ))}
                </div>

                {/* Part 4 Review */}
                {activeEntry.exam?.part4Item && (
                  <div className="space-y-3">
                    <div className="rounded-xl border border-slate-300 bg-slate-100/80 px-4 py-2.5 dark:border-slate-700 dark:bg-slate-800/80">
                      <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 sm:text-sm">
                        {activeEntry.subjectConfig?.partMeta?.part4?.mockTitle || 'PHẦN IV'}
                      </h4>
                    </div>
                    <Part4View
                      key={`review-${activeEntry.exam.id}-p4`}
                      item={activeEntry.exam.part4Item}
                      answers={activeEntry.answers?.part4 || {}}
                      isRevealed
                      gradeResult={activeEntry.result?.part4Grade ?? null}
                      isRetryingAi={isRetryingThis}
                      onChange={() => {}}
                      onRetryAiGrade={onRetryAiEssay ? () => onRetryAiEssay(safeIdx) : null}
                      startNumber={21}
                      questionScores={activeEntry.result?.questionScores ?? null}
                      embeddedInMock
                      subjectConfig={activeEntry.subjectConfig}
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* 3. Bottom Navigation Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          {isHistoryReview && onBackToHistory ? (
            <button
              type="button"
              data-sound="back"
              onClick={onBackToHistory}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 sm:text-sm cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" strokeWidth={2.2} />
              <span>Quay lại lịch sử</span>
            </button>
          ) : (
            <button
              type="button"
              data-sound="back"
              onClick={onGoHome}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 sm:text-sm cursor-pointer"
            >
              <Home className="h-4 w-4" strokeWidth={2.2} />
              <span>Về trang chủ</span>
            </button>
          )}

          {onStartNewSession && (
            <button
              type="button"
              data-sound="magic"
              onClick={onStartNewSession}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-blue-700 sm:text-sm cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" strokeWidth={2.2} />
              <span>Thi thử đợt mới</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
